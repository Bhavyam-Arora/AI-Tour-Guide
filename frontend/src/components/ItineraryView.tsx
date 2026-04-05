import type { PlanResponse } from '../services/types'
import PreTripCard from './PreTripCard'
import DayCard from './DayCard'
import MapView from './MapView'

interface Props {
  plan: PlanResponse
  destination: string
}

export default function ItineraryView({ plan, destination }: Props) {
  return (
    <div className="space-y-4">
      {/* Destination header */}
      <div className="px-1">
        <h1 className="text-xl font-bold text-slate-900">{destination}</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          {plan.itinerary.length}-day itinerary · {plan.highlights.length} highlights
        </p>
      </div>

      {/* Map */}
      <MapView highlights={plan.highlights} />

      {/* Pre-trip info */}
      <PreTripCard preTrip={plan.pre_trip} />

      {/* Day cards */}
      <div className="space-y-3">
        {plan.itinerary.map((day) => (
          <DayCard key={day.day} day={day} />
        ))}
      </div>
    </div>
  )
}
