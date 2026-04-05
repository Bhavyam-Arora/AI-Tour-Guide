import { useState } from 'react'
import type { DayItinerary } from '../services/types'
import { useAppStore } from '../store'
import EditableText from './EditableText'

interface Props {
  day: DayItinerary
  defaultOpen?: boolean
}

// Each day gets a colour from this palette, cycling by (day - 1) % length
const PALETTE = [
  { grad: 'from-blue-500 to-indigo-600',    chip: 'bg-blue-100 text-blue-700',    dot: 'bg-blue-500' },
  { grad: 'from-violet-500 to-purple-600',  chip: 'bg-violet-100 text-violet-700', dot: 'bg-violet-500' },
  { grad: 'from-rose-500 to-pink-600',      chip: 'bg-rose-100 text-rose-700',    dot: 'bg-rose-500' },
  { grad: 'from-amber-500 to-orange-500',   chip: 'bg-amber-100 text-amber-700',  dot: 'bg-amber-500' },
  { grad: 'from-emerald-500 to-teal-600',   chip: 'bg-emerald-100 text-emerald-700', dot: 'bg-emerald-500' },
  { grad: 'from-cyan-500 to-blue-500',      chip: 'bg-cyan-100 text-cyan-700',    dot: 'bg-cyan-500' },
  { grad: 'from-purple-500 to-violet-600',  chip: 'bg-purple-100 text-purple-700', dot: 'bg-purple-500' },
]

export default function DayCard({ day, defaultOpen = false }: Props) {
  const [open, setOpen] = useState(defaultOpen || day.day === 1)
  const updateItineraryDays = useAppStore((s) => s.updateItineraryDays)

  const color = PALETTE[(day.day - 1) % PALETTE.length]
  const patch  = (fields: Partial<DayItinerary>) => updateItineraryDays([{ ...day, ...fields }])

  return (
    <div className="bg-white rounded-2xl overflow-hidden shadow-sm border border-slate-100 hover:shadow-md transition-shadow duration-200">

      {/* Gradient header ─────────────────────────────────────────────── */}
      <button
        onClick={() => setOpen((o) => !o)}
        className={`w-full bg-gradient-to-r ${color.grad} px-5 py-4 flex items-center justify-between text-left`}
      >
        <div className="flex items-center gap-3">
          <span className="shrink-0 w-9 h-9 rounded-full bg-white/20 text-white text-sm font-bold flex items-center justify-center">
            {day.day}
          </span>
          <div>
            <p className="text-white/70 text-[10px] font-semibold uppercase tracking-widest leading-none mb-0.5">
              Day {day.day}
            </p>
            <p className="text-white font-semibold text-sm leading-tight">{day.title}</p>
          </div>
        </div>
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 20 20"
          fill="currentColor"
          className={`w-4 h-4 text-white/70 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
        >
          <path fillRule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z" clipRule="evenodd" />
        </svg>
      </button>

      {/* Body ─────────────────────────────────────────────────────────── */}
      {open && (
        <div className="px-5 py-4 space-y-4 animate-fade-in">

          {/* Places — chip tags */}
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">📍 Places</p>
            <div className="flex flex-wrap gap-1.5">
              {day.places.map((place, i) => (
                <span
                  key={i}
                  className={`inline-flex items-center ${color.chip} text-xs font-medium px-2.5 py-1 rounded-full cursor-text`}
                  onClick={() => {/* EditableText handles editing */}}
                >
                  <EditableText
                    value={place}
                    onSave={(v) => {
                      const updated = [...day.places]
                      updated[i] = v
                      patch({ places: updated })
                    }}
                    className={`text-xs font-medium`}
                  />
                </span>
              ))}
            </div>
          </div>

          <div className="border-t border-slate-100" />

          {/* Food */}
          <div className="flex gap-3">
            <span className="text-base mt-0.5">🍜</span>
            <div className="flex-1">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Food</p>
              <EditableText
                value={day.food}
                onSave={(v) => patch({ food: v })}
                multiline
                className="text-sm text-slate-700 leading-relaxed"
              />
            </div>
          </div>

          {/* Stay */}
          <div className="flex gap-3">
            <span className="text-base mt-0.5">🏨</span>
            <div className="flex-1">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Stay</p>
              <EditableText
                value={day.stay}
                onSave={(v) => patch({ stay: v })}
                className="text-sm text-slate-700"
              />
            </div>
          </div>

          {/* Notes */}
          <div className="flex gap-3">
            <span className="text-base mt-0.5">💡</span>
            <div className="flex-1">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Tip</p>
              <EditableText
                value={day.notes}
                onSave={(v) => patch({ notes: v })}
                multiline
                className="text-sm text-slate-500 italic leading-relaxed"
              />
            </div>
          </div>

          <p className="text-[10px] text-slate-300 text-right">Click any field to edit</p>
        </div>
      )}
    </div>
  )
}
