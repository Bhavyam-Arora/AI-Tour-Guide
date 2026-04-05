// Mirror of backend Pydantic models — must stay in sync with schemas.py

export type AppMode = 'collecting' | 'generating' | 'plan_ready'

export interface TripData {
  departure_city: string
  destination: string
  num_travellers: number
  num_days: number
  budget: 'backpacker' | 'mid-range' | 'luxury'
  vibe: 'adventure' | 'cultural' | 'relaxation' | 'romantic' | 'family'
  interests: string[]
}

export interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
}

export interface PreTrip {
  visa: string | null
  documents: string[]
  currency: string | null
  health: string | null
  best_time: string | null
}

export interface DayItinerary {
  day: number
  title: string
  places: string[]
  food: string
  stay: string
  notes: string
}

export interface Highlight {
  name: string
  lat: number
  lng: number
  description: string
}

export interface PlanResponse {
  pre_trip: PreTrip
  itinerary: DayItinerary[]
  highlights: Highlight[]
}

export interface MessageRequest {
  message: string
  history: ChatMessage[]
  mode: AppMode
  trip_data?: TripData        // required for generating
  plan?: PlanResponse | null  // required for plan_ready
}

export interface MessageResponse {
  mode: AppMode
  message: string
  plan: PlanResponse | null
  trip_data: TripData | null
  updated_itinerary: DayItinerary[] | null  // populated on refinement day changes
}
