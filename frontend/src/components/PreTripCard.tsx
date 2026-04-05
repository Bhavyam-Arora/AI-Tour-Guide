import type { PreTrip } from '../services/types'

interface Props {
  preTrip: PreTrip
}

const SECTIONS = [
  { key: 'visa',      label: 'Visa & Entry',           icon: '✈️',  color: 'bg-blue-50 border-blue-100' },
  { key: 'currency',  label: 'Currency & Payments',     icon: '💱',  color: 'bg-emerald-50 border-emerald-100' },
  { key: 'health',    label: 'Health & Vaccinations',   icon: '💉',  color: 'bg-rose-50 border-rose-100' },
  { key: 'best_time', label: 'Best Time to Visit',      icon: '🌤️', color: 'bg-amber-50 border-amber-100' },
] as const

export default function PreTripCard({ preTrip }: Props) {
  const hasAny = SECTIONS.some((s) => preTrip[s.key] !== null)

  return (
    <div className="space-y-3">
      {/* Info cards */}
      {SECTIONS.map((section) => {
        const value = preTrip[section.key]
        if (!value) return null
        return (
          <div key={section.key} className={`${section.color} border rounded-2xl p-4`}>
            <div className="flex items-start gap-3">
              <span className="text-xl mt-0.5 shrink-0">{section.icon}</span>
              <div>
                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">
                  {section.label}
                </p>
                <p className="text-sm text-slate-700 leading-relaxed">{value}</p>
              </div>
            </div>
          </div>
        )
      })}

      {/* Documents */}
      {preTrip.documents.length > 0 && (
        <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4">
          <div className="flex items-start gap-3">
            <span className="text-xl mt-0.5 shrink-0">📄</span>
            <div>
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2">
                Documents Needed
              </p>
              <div className="flex flex-wrap gap-2">
                {preTrip.documents.map((doc) => (
                  <span key={doc} className="bg-white border border-slate-200 text-slate-700 text-xs font-medium px-3 py-1 rounded-full shadow-sm">
                    {doc}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {!hasAny && preTrip.documents.length === 0 && (
        <p className="text-sm text-slate-400 text-center py-4">No pre-trip information available.</p>
      )}
    </div>
  )
}
