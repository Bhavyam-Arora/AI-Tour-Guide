"""
Phase 3 validation — Generation Agent end-to-end test.

Sends a hardcoded TripData through run_generation_agent() and validates
the output against PlanResponse. Prints a summary of what was generated.

Run: python scripts/test_generation_agent.py
Expected: PASS with pre_trip, 7-day itinerary, and 5-8 highlights printed.
Takes 15–25 seconds (web searches run during this time).
"""

import os
import sys
import asyncio

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "backend"))

from dotenv import load_dotenv

load_dotenv(os.path.join(os.path.dirname(__file__), "..", "backend", ".env"))

from models.schemas import TripData
from services.claude_service import run_generation_agent
from core.response_parser import validate_plan_response


TRIP = TripData(
    departure_city="London",
    destination="Japan",
    num_travellers=2,
    num_days=7,
    budget="mid-range",
    vibe="cultural",
    interests=["temples", "street food", "tea ceremonies"],
)


async def main() -> None:
    print(f"Trip: {TRIP.num_days} days in {TRIP.destination} ({TRIP.budget}, {TRIP.vibe})")
    print("Running generation agent — web searches in progress...\n")

    raw = await run_generation_agent(TRIP, [])

    print(f"Raw output length: {len(raw)} chars")
    print(f"Starts with: {raw[:80]!r}")
    print()

    print("Validating against PlanResponse schema...")
    plan = await validate_plan_response(raw, TRIP, [])

    # --- Pre-trip ---
    print(f"\npre_trip.visa:      {plan.pre_trip.visa}")
    print(f"pre_trip.currency:  {plan.pre_trip.currency}")
    print(f"pre_trip.health:    {plan.pre_trip.health}")
    print(f"pre_trip.best_time: {plan.pre_trip.best_time}")
    print(f"pre_trip.documents: {plan.pre_trip.documents}")

    # --- Itinerary ---
    print(f"\nItinerary ({len(plan.itinerary)} days):")
    assert len(plan.itinerary) == TRIP.num_days, (
        f"Expected {TRIP.num_days} days, got {len(plan.itinerary)}"
    )
    for day in plan.itinerary:
        print(f"  Day {day.day}: {day.title}")
        assert day.places, f"Day {day.day} has no places"
        assert day.food, f"Day {day.day} has no food recommendation"
        assert day.stay, f"Day {day.day} has no stay recommendation"

    # --- Highlights ---
    print(f"\nHighlights ({len(plan.highlights)}):")
    assert 5 <= len(plan.highlights) <= 8, (
        f"Expected 5–8 highlights, got {len(plan.highlights)}"
    )
    for h in plan.highlights:
        print(f"  {h.name} ({h.lat:.4f}, {h.lng:.4f})")
        assert h.lat != 0.0 or h.lng != 0.0, f"Highlight {h.name!r} has zero coordinates"

    print("\nGeneration Agent: PASS")


if __name__ == "__main__":
    asyncio.run(main())
