import re
import json
from models.schemas import TripData


def extract_trip_ready(response: str) -> tuple[str, TripData | None]:
    """
    Scans Claude's response for <TRIP_READY>{json}</TRIP_READY>.
    Returns (clean_message, TripData) on success or (original_response, None) on miss/failure.
    The clean_message is everything before the opening tag — the part shown to the user.
    """
    match = re.search(r"<TRIP_READY>(.*?)</TRIP_READY>", response, re.DOTALL)
    if not match:
        return response, None

    clean_message = response[: match.start()].strip()
    try:
        raw = json.loads(match.group(1))
        trip_data = TripData(**raw)
        return clean_message, trip_data
    except Exception:
        # Malformed JSON or missing required field — still collecting
        return response, None
