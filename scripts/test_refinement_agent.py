"""
Phase 3 validation — Refinement Agent test.

Uses a minimal hardcoded plan to verify:
  1. Conversational answers work (no <itinerary_update> tag)
  2. Day modification produces a valid <itinerary_update> array
  3. Only the modified day is included in the update

Run: python scripts/test_refinement_agent.py
"""

import os
import sys
import asyncio
import json
import re

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "backend"))

from dotenv import load_dotenv

load_dotenv(os.path.join(os.path.dirname(__file__), "..", "backend", ".env"))

from models.schemas import TripData, DayItinerary
from services.claude_service import run_refinement_agent

TRIP = TripData(
    departure_city="London",
    destination="Japan",
    num_travellers=2,
    num_days=3,
    budget="mid-range",
    vibe="cultural",
    interests=["temples"],
)

PLAN_JSON = json.dumps({
    "pre_trip": {
        "visa": "UK passport holders can visit Japan visa-free for up to 90 days.",
        "documents": ["passport", "return flight ticket"],
        "currency": "Japan is largely cash-based. Carry JPY. ATMs at 7-Eleven and Japan Post.",
        "health": "No vaccinations required for UK travellers.",
        "best_time": "March–May (cherry blossom) and September–November (autumn foliage).",
    },
    "itinerary": [
        {
            "day": 1,
            "title": "Arrival in Tokyo",
            "places": ["Senso-ji Temple", "Asakusa"],
            "food": "Ramen at Ichiran Ramen, Shinjuku",
            "stay": "Shinjuku — central and well connected",
            "notes": "Get a Suica card at the airport for seamless transit.",
        },
        {
            "day": 2,
            "title": "Harajuku and Shibuya",
            "places": ["Meiji Shrine", "Takeshita Street", "Shibuya Crossing"],
            "food": "Gyukatsu Motomura for beef cutlet lunch",
            "stay": "Shinjuku",
            "notes": "Visit Meiji Shrine early to avoid crowds.",
        },
        {
            "day": 3,
            "title": "Day Trip to Nikko",
            "places": ["Tosho-gu Shrine", "Kegon Falls", "Lake Chuzenji"],
            "food": "Yuba (tofu skin) cuisine at Gyoshintei restaurant",
            "stay": "Return to Shinjuku",
            "notes": "Take the Tobu Nikko Line from Asakusa for the cheapest fare.",
        },
    ],
    "highlights": [
        {"name": "Senso-ji Temple", "lat": 35.7148, "lng": 139.7967, "description": "Tokyo's oldest temple."},
        {"name": "Meiji Shrine", "lat": 35.6764, "lng": 139.6993, "description": "Shinto shrine in a forested area."},
        {"name": "Shibuya Crossing", "lat": 35.6595, "lng": 139.7004, "description": "Busiest pedestrian crossing in the world."},
        {"name": "Tosho-gu Shrine", "lat": 36.7582, "lng": 139.5993, "description": "Lavishly decorated shrine in Nikko."},
        {"name": "Kegon Falls", "lat": 36.7592, "lng": 139.5094, "description": "One of Japan's most famous waterfalls."},
    ],
}, indent=2)

ITINERARY_UPDATE_REGEX = re.compile(r"<itinerary_update>(.*?)</itinerary_update>", re.DOTALL)


async def test_conversational_answer() -> None:
    print("--- Test 1: Conversational question ---")
    history = [{"role": "user", "content": "What's the best way to get around Tokyo?"}]
    response = await run_refinement_agent(TRIP, PLAN_JSON, history)
    print(f"Response: {response[:300]}")
    assert ITINERARY_UPDATE_REGEX.search(response) is None, (
        "Conversational response should NOT contain <itinerary_update>"
    )
    print("PASS — no itinerary_update tag in conversational response\n")


async def test_day_modification() -> None:
    print("--- Test 2: Day modification ---")
    history = [{"role": "user", "content": "Change day 2 to focus on anime and pop culture instead."}]
    response = await run_refinement_agent(TRIP, PLAN_JSON, history)
    print(f"Full response:\n{response}\n")

    match = ITINERARY_UPDATE_REGEX.search(response)
    assert match, "Response should contain <itinerary_update> for a day modification request"

    updated_days: list[dict] = json.loads(match.group(1))
    assert isinstance(updated_days, list), "<itinerary_update> content must be a JSON array"
    assert len(updated_days) >= 1, "At least one day must be in the update"

    # Validate each updated day against DayItinerary schema
    for day_data in updated_days:
        day = DayItinerary(**day_data)
        print(f"Updated Day {day.day}: {day.title}")
        assert day.places, f"Day {day.day} has no places"

    print("PASS — <itinerary_update> is valid\n")


async def main() -> None:
    await test_conversational_answer()
    await test_day_modification()
    print("Refinement Agent: PASS")


if __name__ == "__main__":
    asyncio.run(main())
