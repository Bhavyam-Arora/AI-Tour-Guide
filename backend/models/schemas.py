from __future__ import annotations
from enum import Enum
from typing import Literal
from pydantic import BaseModel


class AppMode(str, Enum):
    COLLECTING = "collecting"
    GENERATING = "generating"
    PLAN_READY = "plan_ready"


class TripData(BaseModel):
    departure_city: str
    destination: str
    num_travellers: int
    num_days: int
    budget: Literal["backpacker", "mid-range", "luxury"]
    vibe: Literal["adventure", "cultural", "relaxation", "romantic", "family"]
    interests: list[str] = []


class ChatMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str


class MessageRequest(BaseModel):
    message: str
    history: list[ChatMessage]
    mode: AppMode
    trip_data: TripData | None = None       # required when mode == generating
    plan: PlanResponse | None = None        # required when mode == plan_ready


class PreTrip(BaseModel):
    visa: str | None
    documents: list[str]
    currency: str | None
    health: str | None
    best_time: str | None


class DayItinerary(BaseModel):
    day: int
    title: str
    places: list[str]
    food: str
    stay: str
    notes: str


class Highlight(BaseModel):
    name: str
    lat: float
    lng: float
    description: str


class PlanResponse(BaseModel):
    pre_trip: PreTrip
    itinerary: list[DayItinerary]
    highlights: list[Highlight]


class MessageResponse(BaseModel):
    mode: AppMode
    message: str
    plan: PlanResponse | None = None
    trip_data: TripData | None = None           # populated when transitioning COLLECTING → GENERATING
    updated_itinerary: list[DayItinerary] | None = None  # populated on refinement day changes
