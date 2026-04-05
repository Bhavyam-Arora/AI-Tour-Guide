# CLAUDE.md — AI Tour Guide App

This file gives Claude Code full context about this project. Read it before touching any file.

---

## Developer Profile

Full-stack developer (1.5 years), transitioning into GenAI / LLM Application Development.

**Strong:** Angular, React, TypeScript, JavaScript, FastAPI basics, REST APIs, component-based architecture.  
**Prior GenAI experience:** RAG pipeline (chunking, embedding, Pinecone, OpenAI), LangGraph, LangChain, structured LLM outputs, prompt engineering basics. Built an AI Legal Document Analyst.  
**Learning on this project:** Claude API, Anthropic tool use, two-phase conversational AI, web search grounding.

**Teaching style:** Dense and direct. Skip basics. Connect Claude/Anthropic patterns to familiar software patterns. Flag gotchas explicitly. Give real code.

---

## What This App Does

A conversational travel planning app. No forms. One chat interface. Two internal phases.

**Phase 1 — COLLECTING:** Lightweight Claude call (no tools, max_tokens=400) gathers 6 required fields through natural conversation, one at a time. When complete, embeds `<TRIP_READY>{json}</TRIP_READY>` in its response.

**Phase 2 — GENERATING:** Full Claude call (web_search tool, max_tokens=8000). Retrieves live visa/entry/currency/health/safety data. Returns structured JSON plan. Validated by Pydantic.

**Phase 3 — PLAN_READY:** Same chat interface for refinement. Full plan in context. Modified days returned in `<itinerary_update>` tags. Inline editing is local state only (no backend call).

---

## Architecture — The Critical Concepts

### State Machine

```
COLLECTING → (TRIP_READY detected) → GENERATING → (PlanResponse validated) → PLAN_READY
```

Every `POST /message` request routes to a different Claude agent based on `AppMode`:

```python
class AppMode(str, Enum):
    COLLECTING = "collecting"
    GENERATING = "generating"
    PLAN_READY = "plan_ready"
```

### The Two Claude Agents Are Completely Separate

This is the most important constraint in this codebase. Never merge them.

| | Collection Agent | Generation Agent |
|---|---|---|
| System prompt | `build_collection_prompt()` | `build_generation_prompt(trip_data)` |
| Tools | None | `[web_search]` |
| max_tokens | 400 | 8000 |
| Job | Ask questions, output `<TRIP_READY>` | Search web, return JSON plan |
| Called from | `run_collection_agent()` | `run_generation_agent()` |

The Refinement Agent is a third separate call with its own prompt — it receives the existing plan in context and can call `web_search` for updated info.

### Signal Detection

Two machine-readable signals embedded in Claude's natural language responses:

**`<TRIP_READY>`** — detected by `trip_ready_parser.py`. Backend strips it before returning the message to the frontend. Never show the raw tag or JSON to the user.

**`<itinerary_update>`** — detected by the frontend after every PLAN_READY response. Updated day objects are merged into Zustand by day number.

---

## Folder Structure

```
/
├── frontend/
│   └── src/
│       ├── pages/
│       │   └── ChatPage.tsx           # Single page — collection + plan display
│       ├── components/
│       │   ├── ChatBubble.tsx
│       │   ├── ChatInput.tsx          # Plain textarea, disabled during GENERATING
│       │   ├── ItineraryView.tsx
│       │   ├── DayCard.tsx
│       │   ├── PreTripCard.tsx
│       │   ├── MapView.tsx            # React-Leaflet, renders highlights[]
│       │   ├── EditableText.tsx       # Click-to-edit, saves to Zustand
│       │   └── LoadingState.tsx       # Animated status messages, not a spinner
│       ├── services/
│       │   ├── api.ts                 # All Axios calls, base URL = VITE_API_URL
│       │   └── types.ts               # All TypeScript interfaces
│       └── store/
│           └── index.ts               # Zustand: mode, messages[], tripData, planResponse
│
├── backend/
│   ├── main.py                        # FastAPI init, CORS, router registration
│   ├── api/
│   │   └── routes.py                  # POST /message — routes by AppMode
│   ├── services/
│   │   ├── claude_service.py          # run_collection_agent(), run_generation_agent(),
│   │   │                              # run_refinement_agent()
│   │   └── conversation_manager.py    # AppMode tracking, history list
│   ├── core/
│   │   ├── prompt_builder.py          # build_collection_prompt(), build_generation_prompt(),
│   │   │                              # build_refinement_prompt()
│   │   └── response_parser.py         # validate_plan_response() — Pydantic + retry logic
│   ├── models/
│   │   └── schemas.py                 # MessageRequest, MessageResponse, TripData,
│   │                                  # PlanResponse, AppMode, ChatMessage
│   └── utils/
│       ├── web_search.py              # web_search tool definition for Claude tools array
│       └── trip_ready_parser.py       # extract_trip_ready() — regex detect + Pydantic validate
│
├── .env.example
├── README.md
└── CLAUDE.md
```

---

## Pydantic Models — Source of Truth

### TripData

```python
class TripData(BaseModel):
    departure_city: str
    destination: str
    num_travellers: int
    num_days: int
    budget: Literal["backpacker", "mid-range", "luxury"]
    vibe: Literal["adventure", "cultural", "relaxation", "romantic", "family"]
    interests: list[str] = []
```

All six required fields have no defaults. If any field is missing, Pydantic raises — backend treats this as still collecting.

### PlanResponse

```python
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
```

---

## TypeScript Interfaces — Frontend

All in `services/types.ts`. Must mirror the Pydantic models exactly.

```typescript
export type AppMode = "collecting" | "generating" | "plan_ready";

export interface TripData {
  departure_city: string;
  destination: string;
  num_travellers: number;
  num_days: number;
  budget: "backpacker" | "mid-range" | "luxury";
  vibe: "adventure" | "cultural" | "relaxation" | "romantic" | "family";
  interests: string[];
}

export interface DayItinerary {
  day: number;
  title: string;
  places: string[];
  food: string;
  stay: string;
  notes: string;
}

export interface Highlight {
  name: string;
  lat: number;
  lng: number;
  description: string;
}

export interface PreTrip {
  visa: string | null;
  documents: string[];
  currency: string | null;
  health: string | null;
  best_time: string | null;
}

export interface PlanResponse {
  pre_trip: PreTrip;
  itinerary: DayItinerary[];
  highlights: Highlight[];
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export interface MessageRequest {
  message: string;
  history: ChatMessage[];
  mode: AppMode;
}

export interface MessageResponse {
  mode: AppMode;
  message: string;
  plan: PlanResponse | null;
}
```

---

## Zustand Store Shape

```typescript
interface AppStore {
  mode: AppMode;
  messages: ChatMessage[];
  tripData: TripData | null;
  planResponse: PlanResponse | null;
  isGenerating: boolean;

  // Actions
  setMode: (mode: AppMode) => void;
  addMessage: (msg: ChatMessage) => void;
  setTripData: (data: TripData) => void;
  setPlanResponse: (plan: PlanResponse) => void;
  updateItineraryDays: (days: DayItinerary[]) => void;  // merge by day number
  setIsGenerating: (val: boolean) => void;
}
```

`updateItineraryDays` replaces matching days by `day` number — it does not replace the entire array.

---

## Key Implementation Patterns

### Tool Use Loop (Generation Agent)

Claude may call `web_search` 3–5 times. Loop until `stop_reason` is `end_turn` with no `tool_use` blocks.

```python
async def run_generation_agent(trip_data: TripData, history: list) -> str:
    messages = build_messages_with_trip_context(trip_data, history)
    
    while True:
        response = client.messages.create(
            model="claude-sonnet-4-20250514",
            max_tokens=8000,
            system=build_generation_prompt(trip_data),
            tools=[WEB_SEARCH_TOOL],
            messages=messages,
        )
        
        if response.stop_reason == "end_turn":
            return extract_text_content(response)
        
        # Process tool calls, inject results, continue loop
        tool_results = execute_tool_calls(response.content)
        messages.append({"role": "assistant", "content": response.content})
        messages.append({"role": "user", "content": tool_results})
```

Stopping after one iteration is the most common Generation Agent bug.

### `<TRIP_READY>` Extraction

```python
import re, json
from models.schemas import TripData

def extract_trip_ready(response: str) -> tuple[str, TripData | None]:
    match = re.search(r'<TRIP_READY>(.*?)</TRIP_READY>', response, re.DOTALL)
    if not match:
        return response, None
    clean_message = response[:match.start()].strip()
    try:
        raw = json.loads(match.group(1))
        trip_data = TripData(**raw)   # Pydantic validates — raises if any field missing
        return clean_message, trip_data
    except Exception:
        return response, None   # Parse failure → still collecting
```

### `<itinerary_update>` Merging (Frontend)

```typescript
const ITINERARY_UPDATE_REGEX = /<itinerary_update>(.*?)<\/itinerary_update>/s;

function handleChatResponse(response: string) {
  const match = response.match(ITINERARY_UPDATE_REGEX);
  if (match) {
    const updatedDays: DayItinerary[] = JSON.parse(match[1]);
    updateItineraryDays(updatedDays);  // Zustand action — merges by day number
  }
  const chatText = response.replace(ITINERARY_UPDATE_REGEX, "").trim();
  addMessage({ role: "assistant", content: chatText });
}
```

### Pydantic Validation with Retry

```python
async def validate_plan_response(raw: str, trip_data: TripData, history: list, retries=0) -> PlanResponse:
    try:
        data = json.loads(raw)
        return PlanResponse(**data)
    except Exception:
        if retries >= 2:
            raise ValueError("Generation Agent failed to return valid JSON after 2 retries")
        # Retry with stricter prompt
        stricter_response = await run_generation_agent(trip_data, history, strict_mode=True)
        return await validate_plan_response(stricter_response, trip_data, history, retries + 1)
```

---

## System Prompts — Summary

Three prompts. Kept in `core/prompt_builder.py`. Never combine their responsibilities.

**Collection Agent**
- Collects 6 required fields, one question per response
- Extracts multiple fields if user provides them in one message
- Outputs `<TRIP_READY>` only when all 6 are confirmed
- Never searches, never generates content, never describes destinations

**Generation Agent**
- Receives TripData as context in the system prompt
- Calls `web_search` first (5 specific queries) — before generating anything
- Returns ONLY valid JSON matching PlanResponse schema
- No natural language outside the JSON
- `null` for any factual field not found in search results — never invented values

**Refinement Agent**
- Receives full plan JSON in context
- Modifies specific days on request, wraps in `<itinerary_update>` tags
- Answers questions conversationally outside the tags
- Can call `web_search` for updated info
- Always names specific places, restaurants, hotels — never generic categories

---

## Environment Variables

### Backend

```env
ANTHROPIC_API_KEY=sk-ant-...
ALLOWED_ORIGIN=https://your-app.vercel.app   # exact Vercel URL, no trailing slash
```

### Frontend

```env
VITE_API_URL=https://your-backend.railway.app   # exact Railway/Render URL
```

Local development:
- Backend `.env`: `ALLOWED_ORIGIN=http://localhost:5173`
- Frontend `.env.local`: `VITE_API_URL=http://localhost:8000`

---

## CORS Configuration

```python
# main.py
from fastapi.middleware.cors import CORSMiddleware
import os

app.add_middleware(
    CORSMiddleware,
    allow_origins=[os.getenv("ALLOWED_ORIGIN", "http://localhost:5173")],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
```

`ALLOWED_ORIGIN` must be the exact deployed Vercel URL including `https://` with no trailing slash. This is the most common deployment failure.

---

## Deployment

### Backend (Railway or Render)

Start command: `uvicorn main:app --host 0.0.0.0 --port $PORT`  
Environment variables: `ANTHROPIC_API_KEY`, `ALLOWED_ORIGIN`  
Set `ALLOWED_ORIGIN` after frontend is deployed.

### Frontend (Vercel)

Build: `npm run build` / Output: `dist` / Framework: Vite  
Environment variable: `VITE_API_URL` pointing to deployed backend URL.

---

## Build Order — Do Not Skip Steps

| Phase | Deliverable | Validation |
|---|---|---|
| 1 — Foundation | Python + Node setup, Claude API test scripts, `GET /health` | Collection Agent asks follow-up question. Generation Agent returns JSON with `pre_trip`, `itinerary`, `highlights`. |
| 2 — Collection Agent | Pydantic models, `prompt_builder`, `conversation_manager`, `trip_ready_parser`, `POST /message` for COLLECTING | Postman: 5–6 messages → `<TRIP_READY>` with valid JSON. Multi-field input extracted correctly. |
| 3 — Generation Agent | `web_search.py`, tool use loop, `response_parser`, refinement agent, full `POST /message` | Postman: full conversation → valid `PlanResponse`. Follow-up modifies correct day. |
| 4 — Frontend | TypeScript types, Zustand, ChatBubble, ChatInput, ItineraryView, DayCard, MapView | Full conversation in browser. Map pins render. Inline edit works. Refinement updates re-render DayCard. |
| 5 — Polish | Edge case testing, validation, README, demo recording | 5 destinations tested. All edge cases handled. Deployed and publicly accessible. |

---

## Gotchas Reference

| Gotcha | Fix |
|---|---|
| Using one prompt for both agents | Two separate system prompts. Never merge. |
| Tool use loop stops after one iteration | Loop until `stop_reason == "end_turn"` with no `tool_use` blocks. |
| `<TRIP_READY>` shown to user | Strip everything inside (and including) the tags. Return only `clean_message`. |
| Pydantic TripData fields have defaults | Remove all defaults. If any field is absent, treat as still collecting. |
| No Pydantic validation on LLM output | Always validate `PlanResponse`. Retry with stricter prompt on failure (max 2). |
| No loading state during generation | 15–25 seconds with no feedback feels broken. Cycle realistic status messages. |
| Leaflet CSS missing in Vite | `import 'leaflet/dist/leaflet.css'` in `main.tsx`. Fix default marker icons with `L.icon`. |
| API key committed to GitHub | `.env` in `.gitignore` before first commit. Rotate immediately if leaked. |
| CORS mismatch on deployment | `ALLOWED_ORIGIN` must be the exact Vercel URL with `https://` and no trailing slash. |
| `VITE_API_URL` not set on Vercel | Axios base URL is `undefined` in production. Add the env var in Vercel project settings. |

---

## Model

Always use `claude-sonnet-4-20250514` for both agents.

Do not use Haiku for the Generation Agent — it struggles with multi-step tool use and structured JSON output at this complexity level. Haiku is acceptable for the Collection Agent only if cost is a concern, but Sonnet is preferred for consistency.

---

## What "Production-Level" Means Here

- Clean module boundaries: routes, services, AI logic, utilities, frontend services — all separate
- Error handling at every layer: API, LLM calls, tool use execution, tag detection, frontend
- All LLM outputs validated with Pydantic before use downstream
- All secrets in environment variables — never hardcoded
- CORS configured for both local and deployed environments
- Code readable and reviewable by a senior engineer

Not needed: Docker, CI/CD beyond platform auto-deploy, Kubernetes, monitoring stacks.
