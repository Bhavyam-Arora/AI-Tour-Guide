import asyncio
import json
import re
from models.schemas import PlanResponse, TripData


def _strip_fences(raw: str) -> str:
    """
    Remove markdown code fences regardless of language tag.
    Handles: ```json ... ```, ```  ... ```, ``` ... ```
    """
    stripped = raw.strip()
    # Match opening fence with optional language tag, capture body, match closing fence
    match = re.match(r"^```[a-zA-Z]*\n?([\s\S]*?)```$", stripped)
    if match:
        return match.group(1).strip()
    return stripped


async def validate_plan_response(
    raw: str,
    trip_data: TripData,
    history: list,
    retries: int = 0,
) -> PlanResponse:
    """
    Parse and Pydantic-validate the Generation Agent's output.
    Retries up to 2 times with a stricter prompt if parsing or validation fails.
    Each failure is logged so debugging is straightforward.
    """
    cleaned = _strip_fences(raw)

    try:
        data = json.loads(cleaned)
        return PlanResponse(**data)
    except json.JSONDecodeError as exc:
        error_detail = f"JSON parse error at position {exc.pos}: {exc.msg}"
    except Exception as exc:
        error_detail = f"Schema validation error: {exc}"

    if retries >= 2:
        raise ValueError(
            f"Generation Agent returned invalid JSON after {retries} retries. "
            f"Last error: {error_detail}\n"
            f"Raw output (first 500 chars): {raw[:500]}"
        )

    print(f"[response_parser] Retry {retries + 1}/2 — {error_detail}")

    # Wait 65 seconds to clear the 1-minute rate limit window before retrying
    await asyncio.sleep(65)

    # Avoid circular import — import only on the retry path
    from services.claude_service import run_generation_agent

    retry_response = await run_generation_agent(trip_data, history, strict_mode=True)
    return await validate_plan_response(retry_response, trip_data, history, retries + 1)
