from models.schemas import AppMode, TripData, ChatMessage


class ConversationManager:
    """
    Tracks the current AppMode and conversation history for a single session.
    In production this would be backed by a session store; for now it lives in-process.
    """

    def __init__(self) -> None:
        self.mode: AppMode = AppMode.COLLECTING
        self.history: list[ChatMessage] = []
        self.trip_data: TripData | None = None

    def add_message(self, role: str, content: str) -> None:
        self.history.append(ChatMessage(role=role, content=content))

    def set_trip_data(self, trip_data: TripData) -> None:
        self.trip_data = trip_data
        self.mode = AppMode.GENERATING

    def set_plan_ready(self) -> None:
        self.mode = AppMode.PLAN_READY

    def to_anthropic_messages(self) -> list[dict]:
        """Convert ChatMessage list to the format Anthropic SDK expects."""
        return [{"role": msg.role, "content": msg.content} for msg in self.history]
