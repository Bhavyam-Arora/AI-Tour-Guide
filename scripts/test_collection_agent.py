"""
Phase 2 validation — Collection Agent conversation test.
Simulates the POST /message COLLECTING flow, including:
  - Multi-field extraction in one message
  - Single-question-per-response behaviour
  - <TRIP_READY> detection and TripData validation

Run: python scripts/test_collection_agent.py
Expected outcome: TripData printed to stdout, "PASS" at the end.
"""

import os
import sys
import asyncio

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "backend"))

from dotenv import load_dotenv

load_dotenv(os.path.join(os.path.dirname(__file__), "..", "backend", ".env"))

from services.claude_service import run_collection_agent
from utils.trip_ready_parser import extract_trip_ready

# -------------------------------------------------------------------
# Test scenario — intentionally uses natural language, not enum values,
# to verify normalization (e.g. "moderate" → mid-range, "cultural" ✓)
# -------------------------------------------------------------------
CONVERSATION = [
    "I want to plan a trip to Japan",            # gives destination only
    "Flying from New York",                       # gives departure_city
    "Solo trip, just me",                         # gives num_travellers=1
    "About a week",                              # gives num_days=7 (natural language)
    "Moderate budget, cultural vibes — I love temples and street food",  # budget+vibe+interests in one
]


async def main() -> None:
    history: list[dict] = []
    trip_data = None

    for user_msg in CONVERSATION:
        print(f"\nUser: {user_msg}")
        history.append({"role": "user", "content": user_msg})

        raw = await run_collection_agent(history)
        clean, trip_data = extract_trip_ready(raw)

        print(f"Claude: {clean}")

        if trip_data:
            print("\n--- <TRIP_READY> detected ---")
            print(trip_data.model_dump_json(indent=2))
            assert trip_data.budget in ("backpacker", "mid-range", "luxury"), "budget not normalized"
            assert trip_data.vibe in ("adventure", "cultural", "relaxation", "romantic", "family"), "vibe not normalized"
            assert trip_data.num_days > 0, "num_days must be positive"
            print("\nCollection Agent: PASS")
            return

        history.append({"role": "assistant", "content": clean})

    print("\nFAIL: <TRIP_READY> not detected after all messages — check collection prompt.")
    sys.exit(1)


if __name__ == "__main__":
    asyncio.run(main())
