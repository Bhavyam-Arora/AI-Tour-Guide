import { create } from 'zustand'
import type { AppMode, ChatMessage, DayItinerary, PlanResponse, TripData } from '../services/types'

interface AppStore {
  mode: AppMode
  messages: ChatMessage[]
  tripData: TripData | null
  planResponse: PlanResponse | null
  isGenerating: boolean

  setMode: (mode: AppMode) => void
  addMessage: (msg: ChatMessage) => void
  setTripData: (data: TripData) => void
  setPlanResponse: (plan: PlanResponse) => void
  updateItineraryDays: (days: DayItinerary[]) => void
  setIsGenerating: (val: boolean) => void
  reset: () => void
}

export const useAppStore = create<AppStore>((set) => ({
  mode: 'collecting',
  messages: [],
  tripData: null,
  planResponse: null,
  isGenerating: false,

  setMode: (mode) => set({ mode }),

  addMessage: (msg) =>
    set((state) => ({ messages: [...state.messages, msg] })),

  setTripData: (data) => set({ tripData: data }),

  setPlanResponse: (plan) => set({ planResponse: plan }),

  // Merge updated days by day number — does not replace the whole array
  updateItineraryDays: (days) =>
    set((state) => {
      if (!state.planResponse) return state
      const updated = state.planResponse.itinerary.map((existing) => {
        const replacement = days.find((d) => d.day === existing.day)
        return replacement ?? existing
      })
      return {
        planResponse: { ...state.planResponse, itinerary: updated },
      }
    }),

  setIsGenerating: (val) => set({ isGenerating: val }),

  reset: () =>
    set({
      mode: 'collecting',
      messages: [],
      tripData: null,
      planResponse: null,
      isGenerating: false,
    }),
}))
