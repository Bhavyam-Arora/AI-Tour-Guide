# AI Tour Guide App

A full-stack conversational AI application that plans complete, personalised trips through a chat interface — no forms. Built with Claude API, React + TypeScript, and FastAPI.

**Live Demo:** _[Add your Vercel URL here]_  
**Backend:** _[Add your Railway/Render URL here]_

---

## What It Does

The entire interaction happens through a single chat window. The app has two distinct internal phases the user moves through naturally:

**Phase 1 — Collection**  
Claude gathers trip details conversationally (one field at a time): departure city, destination, number of travellers, number of days, budget, and vibe. When all six fields are confirmed, the backend detects a machine-readable `<TRIP_READY>` signal and transitions automatically.

**Phase 2 — Generation**  
Claude calls `web_search` 3–5 times for live visa rules, entry requirements, currency tips, health advisories, and safety. It then generates a structured JSON plan grounded in retrieved data — never hallucinating visa or entry facts.

**Phase 3 — Refinement**  
The same chat interface continues. Users can ask Claude to modify specific days, add or remove days, or ask questions. Modified days are wrapped in `<itinerary_update>` tags and merged into the frontend store. Any itinerary field can also be edited inline.

---

## Architecture

```
User Message
    │
    ▼
POST /message  (single endpoint, all three phases)
    │
    ▼
AppMode State Machine
    ├── COLLECTING  →  Collection Agent (no tools, max_tokens=400)
    │                  Asks one question per response
    │                  Detects <TRIP_READY> → validates TripData → transitions
    │
    ├── GENERATING  →  Generation Agent (web_search tool, max_tokens=8000)
    │                  3–5 live web searches for factual grounding
    │                  Returns structured JSON → validated by Pydantic
    │                  → PlanResponse returned to frontend
    │
    └── PLAN_READY  →  Refinement Agent (web_search optional)
                       Full plan in context
                       Wraps changes in <itinerary_update> tags
                       Frontend merges into Zustand store
```

### Key Design Decisions

| Decision | Rationale |
|---|---|
| Two separate Claude calls with separate prompts | Prevents Collection Agent from generating itineraries and Generation Agent from asking questions. Mixing them is the most common bug in this architecture. |
| `<TRIP_READY>` embedded signal | Lets Claude return a natural language message to the user and machine-readable JSON to the backend in one response, with no extra API round trip. |
| Web search over vector DB | Visa rules and entry requirements change frequently. Search grounding gives live data on every request. RAG with static embeddings would go stale within days for this use case. |
| Single `POST /message` endpoint | All three phases share one endpoint. The `mode` field in each request and response is the only routing mechanism. Simpler to test and simpler to extend. |
| Pydantic validation on all LLM outputs | Claude occasionally returns malformed JSON or misses a required field. Pydantic catches this before it reaches the frontend. On failure, the backend retries with a stricter prompt (max 2 retries). |

---

## Tech Stack

**Frontend** (Vercel)

| Library | Purpose |
|---|---|
| React 18 + TypeScript (Vite) | Frontend framework |
| Zustand | Global state: `mode`, `messages[]`, `tripData`, `planResponse` |
| Axios | `POST /message` calls, base URL from `VITE_API_URL` env var |
| Leaflet.js + React-Leaflet | Interactive map rendering `highlights[]` as pins |
| TanStack Query | Loading, error, and caching for API calls |
| Tailwind CSS | Utility-first styling |

No React Hook Form — input is a plain `<textarea>`. Claude handles all input validation conversationally.

**Backend** (Railway or Render)

| Library | Purpose |
|---|---|
| FastAPI | Web framework, single `POST /message` route |
| Anthropic Python SDK | Claude API calls, tool use loop, retry logic |
| Pydantic v2 | Validates all request/response models and LLM outputs |
| Uvicorn | ASGI server |
| python-dotenv | Loads `.env` locally |

**AI**

- Model: `claude-sonnet-4-20250514`
- `web_search` tool enabled only for Generation Agent and Refinement Agent
- No paid third-party APIs

---

## Folder Structure

```
/
├── frontend/
│   └── src/
│       ├── pages/          # ChatPage — single page for entire app
│       ├── components/     # ChatBubble, ChatInput, ItineraryView,
│       │                   # DayCard, PreTripCard, MapView,
│       │                   # EditableText, LoadingState
│       ├── services/       # api.ts (Axios), types.ts (all interfaces)
│       └── store/          # Zustand store
│
├── backend/
│   ├── main.py             # FastAPI app init, CORS, router registration
│   ├── api/                # POST /message route handler
│   ├── services/           # claude_service.py, conversation_manager.py
│   ├── core/               # prompt_builder.py, response_parser.py
│   ├── models/             # Pydantic models: MessageRequest,
│   │                       # MessageResponse, TripData, PlanResponse,
│   │                       # AppMode, ChatMessage
│   └── utils/              # web_search.py, trip_ready_parser.py
│
├── .env.example
└── README.md
```

---

## Local Setup

### Prerequisites

- Python 3.11+
- Node.js 18+
- Anthropic API key — [console.anthropic.com](https://console.anthropic.com)

### Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install fastapi anthropic uvicorn python-dotenv pydantic httpx
```

Create `backend/.env`:

```env
ANTHROPIC_API_KEY=sk-ant-...
ALLOWED_ORIGIN=http://localhost:5173
```

Start the backend:

```bash
uvicorn main:app --reload --port 8000
```

Verify: `GET http://localhost:8000/health` → `{ "status": "ok" }`

### Frontend

```bash
cd frontend
npm install
```

Create `frontend/.env.local`:

```env
VITE_API_URL=http://localhost:8000
```

Start the frontend:

```bash
npm run dev
```

App runs at `http://localhost:5173`.

The Vite dev proxy in `vite.config.ts` routes `/api` to `localhost:8000` to avoid CORS issues locally.

---

## Environment Variables

### Backend

| Variable | Description |
|---|---|
| `ANTHROPIC_API_KEY` | Your Anthropic API key. Never commit this. |
| `ALLOWED_ORIGIN` | Exact frontend URL (e.g. `https://your-app.vercel.app`). Must match including `https://`. |

### Frontend

| Variable | Description |
|---|---|
| `VITE_API_URL` | Full URL of the deployed backend (e.g. `https://your-backend.railway.app`). |

---

## Deployment

### Backend — Railway or Render

1. Push `/backend` to GitHub
2. Create a new service from the GitHub repo
3. Set start command: `uvicorn main:app --host 0.0.0.0 --port $PORT`
4. Add environment variables:
   - `ANTHROPIC_API_KEY` — your key
   - `ALLOWED_ORIGIN` — your Vercel URL (set this after frontend is deployed)
5. Deploy. Note the public URL (e.g. `https://your-backend.railway.app`).

### Frontend — Vercel

1. Push `/frontend` to GitHub (or use the monorepo root with root directory set to `frontend`)
2. Import the repo in Vercel
3. Framework preset: **Vite**
4. Build command: `npm run build`
5. Output directory: `dist`
6. Add environment variable:
   - `VITE_API_URL` — your Railway/Render backend URL
7. Deploy. Note the Vercel URL.
8. Go back to Railway/Render and update `ALLOWED_ORIGIN` to the exact Vercel URL.

> **CORS is the most common deployment bug.** `ALLOWED_ORIGIN` must be the exact Vercel URL including `https://` with no trailing slash.

---

## API Reference

### `POST /message`

Single endpoint for all three phases.

**Request body:**

```json
{
  "message": "I want to go to Bhutan from Delhi",
  "history": [],
  "mode": "collecting"
}
```

**Response — collecting phase:**

```json
{
  "mode": "collecting",
  "message": "How many people are travelling?",
  "plan": null
}
```

**Response — plan_ready phase:**

```json
{
  "mode": "plan_ready",
  "message": "Here's your Bhutan itinerary!",
  "plan": {
    "pre_trip": {
      "visa": "...",
      "documents": ["..."],
      "currency": "...",
      "health": "...",
      "best_time": "..."
    },
    "itinerary": [
      {
        "day": 1,
        "title": "Arrival in Paro",
        "places": ["Paro Taktsang", "Drukgyel Dzong"],
        "food": "...",
        "stay": "...",
        "notes": "..."
      }
    ],
    "highlights": [
      {
        "name": "Paro Taktsang",
        "lat": 27.4924,
        "lng": 89.3634,
        "description": "..."
      }
    ]
  }
}
```

---

## Signals Reference

| Signal | Direction | Purpose |
|---|---|---|
| `<TRIP_READY>{json}</TRIP_READY>` | Claude → Backend | Collection complete. Backend strips it before sending message to frontend. |
| `<itinerary_update>[{...}]</itinerary_update>` | Claude → Frontend | Updated day objects. Frontend merges into Zustand store by day number. |

---

## Cost Reference

| Phase | Approx. cost per trip |
|---|---|
| Collection (3–4 exchanges, max_tokens=400) | ~$0.001 |
| Generation (1 call, 3–5 searches, max_tokens=8000) | ~$0.04–0.07 |
| Refinement (per follow-up) | ~$0.005–0.01 |

Set a spend limit on [console.anthropic.com](https://console.anthropic.com) before testing.

---

## Common Gotchas

- **Leaflet CSS** — import `leaflet/dist/leaflet.css` in `main.tsx`. Default marker icons break in Vite; use `L.icon` with imported marker images.
- **Tool use loop** — Claude may call `web_search` 3–5 times before `stop_reason` is `end_turn`. Loop until no `tool_use` blocks remain. Stopping after one call produces incomplete output.
- **`<TRIP_READY>` stripping** — always extract the text before the opening tag as the user-facing message. Never show the JSON payload to the user.
- **Pydantic retry** — if `PlanResponse` validation fails, retry Claude with a stricter JSON-only prompt. Max 2 retries, then return an error.
- **API key on GitHub** — add `.env` to `.gitignore` before the first commit. Rotate any key that is accidentally pushed immediately.

---

## License

MIT
