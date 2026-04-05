from fastapi import APIRouter, HTTPException

from models.schemas import AppMode, MessageRequest, MessageResponse
from services.claude_service import (
    run_collection_agent,
    run_generation_agent,
    run_refinement_agent,
)
from core.response_parser import validate_plan_response
from utils.trip_ready_parser import extract_trip_ready

router = APIRouter()


@router.post("/message", response_model=MessageResponse)
async def post_message(req: MessageRequest) -> MessageResponse:
    history = [{"role": m.role, "content": m.content} for m in req.history]

    # ------------------------------------------------------------------ #
    # COLLECTING — ask one question at a time, detect <TRIP_READY>        #
    # ------------------------------------------------------------------ #
    if req.mode == AppMode.COLLECTING:
        history.append({"role": "user", "content": req.message})
        raw = await run_collection_agent(history)
        clean_message, trip_data = extract_trip_ready(raw)

        if trip_data:
            # Signal detected — tell the frontend to transition.
            # Generation happens on the next request (mode == generating),
            # keeping this HTTP call fast and separating concerns.
            return MessageResponse(
                mode=AppMode.GENERATING,
                message=clean_message or "Perfect, I have everything I need. Building your plan now...",
                trip_data=trip_data,
            )

        return MessageResponse(mode=AppMode.COLLECTING, message=clean_message)

    # ------------------------------------------------------------------ #
    # GENERATING — run the full tool-use loop, validate, return plan      #
    # ------------------------------------------------------------------ #
    if req.mode == AppMode.GENERATING:
        if not req.trip_data:
            raise HTTPException(
                status_code=400,
                detail="trip_data is required for generating mode",
            )

        raw = await run_generation_agent(req.trip_data, history)
        try:
            plan_response = await validate_plan_response(raw, req.trip_data, history)
        except ValueError as exc:
            raise HTTPException(status_code=500, detail=str(exc))

        return MessageResponse(
            mode=AppMode.PLAN_READY,
            message="Here's your personalised trip plan!",
            plan=plan_response,
        )

    # ------------------------------------------------------------------ #
    # PLAN_READY — refinement, answers, day updates via <itinerary_update>#
    # ------------------------------------------------------------------ #
    if req.mode == AppMode.PLAN_READY:
        if not req.trip_data or not req.plan_json:
            raise HTTPException(
                status_code=400,
                detail="trip_data and plan_json are required for plan_ready mode",
            )

        history.append({"role": "user", "content": req.message})
        raw = await run_refinement_agent(
            trip_data=req.trip_data,
            plan_json=req.plan_json,
            history=history,
        )
        return MessageResponse(mode=AppMode.PLAN_READY, message=raw)

    raise HTTPException(status_code=400, detail=f"Unexpected mode: {req.mode}")
