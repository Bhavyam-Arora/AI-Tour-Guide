import os
import anthropic
from dotenv import load_dotenv

from models.schemas import TripData
from core.prompt_builder import (
    build_collection_prompt,
    build_generation_prompt,
    build_refinement_prompt,
)
from utils.web_search import WEB_SEARCH_TOOL

load_dotenv()

client = anthropic.AsyncAnthropic(api_key=os.getenv("ANTHROPIC_API_KEY"))
MODEL = "claude-sonnet-4-20250514"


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
    history: list[dict],  # not used to seed messages — forwarded on retry calls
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
        response = await client.messages.create(
            model=MODEL,
            max_tokens=8000,
            system=system,
            tools=[WEB_SEARCH_TOOL],
            messages=messages,
        )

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


async def run_refinement_agent(
    trip_data: TripData,
    plan_json: str,
    history: list[dict],
) -> str:
    """
    Refinement call — receives the full plan in context via system prompt.
    May call web_search for updated info.
    Wraps any day modifications in <itinerary_update> tags.
    """
    system = build_refinement_prompt(trip_data, plan_json)
    messages = list(history)

    while True:
        response = await client.messages.create(
            model=MODEL,
            max_tokens=4000,
            system=system,
            tools=[WEB_SEARCH_TOOL],
            messages=messages,
        )

        if response.stop_reason != "tool_use":
            return _extract_text(response.content)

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
