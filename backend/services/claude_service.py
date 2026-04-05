import asyncio
import json
import os
import re
import anthropic
from dotenv import load_dotenv

from models.schemas import TripData, PlanResponse
from core.prompt_builder import (
    build_collection_prompt,
    build_generation_prompt,
    build_refinement_prompt,
)
from utils.web_search import WEB_SEARCH_TOOL

load_dotenv()

client = anthropic.AsyncAnthropic(api_key=os.getenv("ANTHROPIC_API_KEY"))
MODEL = "claude-sonnet-4-20250514"


def _trim_history(history: list[dict], max_messages: int = 10) -> list[dict]:
    """
    Keep only the last N messages to limit input tokens.
    Always preserves an even count (user/assistant pairs) so the
    messages array never starts with an assistant turn.
    """
    trimmed = history[-max_messages:]
    # Ensure the list starts with a user turn
    if trimmed and trimmed[0].get("role") != "user":
        trimmed = trimmed[1:]
    return trimmed


def _extract_text(content: list) -> str:
    """
    Pull plain text out of a Claude response content block list.
    Only TextBlock objects have a .text attribute; all other block types
    (ToolUseBlock, web_search_result, etc.) are intentionally skipped.
    """
    parts = []
    for block in content:
        block_type = getattr(block, "type", None)
        if block_type == "text" and hasattr(block, "text"):
            parts.append(block.text)
    return "\n".join(parts).strip()


async def run_collection_agent(history: list[dict]) -> str:
    """
    Lightweight call — no tools, max_tokens=400.
    Returns Claude's natural language response (which may contain <TRIP_READY>).
    """
    response = await client.messages.create(
        model=MODEL,
        max_tokens=400,
        system=build_collection_prompt(),
        messages=history,
    )
    return _extract_text(response.content)


async def run_generation_agent(
    trip_data: TripData,
    strict_mode: bool = False,
) -> str:
    """
    Full call with web_search tool. Loops until stop_reason != 'tool_use'.
    Claude typically searches 3–5 times before generating the final JSON.

    web_search_20250305 is an Anthropic built-in server-side tool:
    - Anthropic executes searches automatically when Claude issues a tool_use block
    - We append Claude's response as the assistant turn and send empty tool_results
      to satisfy the message structure and continue the loop
    - The actual search content is injected by Anthropic's infrastructure
    """
    system = build_generation_prompt(trip_data)
    if strict_mode:
        system += (
            "\n\nCRITICAL: Your previous response could not be parsed as valid JSON. "
            "Output ONLY the raw JSON object. No markdown fences, no explanation, "
            "no text before or after the JSON."
        )

    messages: list[dict] = [
        {
            "role": "user",
            "content": (
                f"Plan a {trip_data.num_days}-day {trip_data.vibe} trip from "
                f"{trip_data.departure_city} to {trip_data.destination} for "
                f"{trip_data.num_travellers} traveller(s) on a {trip_data.budget} budget."
            ),
        }
    ]

    while True:
        try:
            response = await client.messages.create(
                model=MODEL,
                max_tokens=4000,
                system=system,
                tools=[WEB_SEARCH_TOOL],
                messages=messages,
            )
        except anthropic.RateLimitError:
            print("[generation_agent] Rate limit hit — waiting 65s before retry")
            await asyncio.sleep(65)
            continue

        # Exit as soon as Claude is done using tools.
        # Handles: end_turn, max_tokens, stop_sequence — anything that isn't tool_use.
        if response.stop_reason != "tool_use":
            return _extract_text(response.content)

        # Claude wants to search — append its full response as the assistant turn
        messages.append({"role": "assistant", "content": response.content})

        # Acknowledge each tool_use block so the conversation can continue.
        # For Anthropic's built-in web_search, the actual results are injected
        # server-side; our tool_result content is structural, not substantive.
        tool_use_blocks = [b for b in response.content if getattr(b, "type", None) == "tool_use"]
        tool_results = [
            {
                "type": "tool_result",
                "tool_use_id": block.id,
                "content": "",
            }
            for block in tool_use_blocks
        ]
        messages.append({"role": "user", "content": tool_results})


def _parse_refinement_response(raw: str) -> tuple[str, list[dict] | None]:
    """
    Extract <itinerary_update> tag from Claude's response.
    Returns (chat_message, updated_itinerary_or_None).
    The tag is stripped from the chat message shown to the user.
    """
    match = re.search(r'<itinerary_update>(.*?)</itinerary_update>', raw, re.DOTALL)
    if not match:
        return raw, None

    chat_message = raw.replace(match.group(0), '').strip()
    try:
        updated_itinerary = json.loads(match.group(1).strip())
        return chat_message, updated_itinerary
    except json.JSONDecodeError:
        # Tag present but JSON malformed — return full raw text, no update
        return raw, None


async def run_refinement_agent(
    message: str,
    history: list[dict],
    plan: PlanResponse,
) -> tuple[str, list[dict] | None]:
    """
    Refinement call — receives the full plan in context via system prompt.
    May call web_search for updated info.
    Returns (chat_message, updated_itinerary_or_None).
    updated_itinerary is the FULL itinerary array when Claude changes any days.
    """
    system = build_refinement_prompt(plan)
    messages = _trim_history(history) + [{"role": "user", "content": message}]

    while True:
        try:
            response = await client.messages.create(
                model=MODEL,
                max_tokens=4000,
                system=system,
                tools=[WEB_SEARCH_TOOL],
                messages=messages,
            )
        except anthropic.RateLimitError:
            print("[refinement_agent] Rate limit hit — waiting 65s before retry")
            await asyncio.sleep(65)
            continue

        if response.stop_reason != "tool_use":
            raw = _extract_text(response.content)
            return _parse_refinement_response(raw)

        messages.append({"role": "assistant", "content": response.content})

        tool_use_blocks = [b for b in response.content if getattr(b, "type", None) == "tool_use"]
        tool_results = [
            {
                "type": "tool_result",
                "tool_use_id": block.id,
                "content": "",
            }
            for block in tool_use_blocks
        ]
        messages.append({"role": "user", "content": tool_results})
