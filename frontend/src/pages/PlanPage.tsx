import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAppStore } from '../store'
import type { TripData } from '../services/types'
import DayCard from '../components/DayCard'
import PreTripCard from '../components/PreTripCard'
import MapView from '../components/MapView'

// ── Vibe → gradient & label ───────────────────────────────────────────────────
const VIBE_STYLE: Record<string, { grad: string; badge: string; label: string }> = {
  adventure:  { grad: 'from-emerald-500 via-teal-600 to-slate-800',  badge: 'bg-emerald-400/20 text-emerald-200', label: '🏔️ Adventure' },
  cultural:   { grad: 'from-violet-500 via-indigo-600 to-slate-800', badge: 'bg-violet-400/20 text-violet-200',  label: '🏛️ Cultural' },
  relaxation: { grad: 'from-sky-400 via-blue-600 to-slate-800',      badge: 'bg-sky-400/20 text-sky-200',        label: '🌊 Relaxation' },
  romantic:   { grad: 'from-rose-400 via-pink-600 to-slate-800',     badge: 'bg-rose-400/20 text-rose-200',      label: '💕 Romantic' },
  family:     { grad: 'from-amber-400 via-orange-500 to-slate-800',  badge: 'bg-amber-400/20 text-amber-200',    label: '👨‍👩‍👧 Family' },
}

const BUDGET_LABEL: Record<string, string> = {
  backpacker: '🎒 Backpacker',
  'mid-range': '💼 Mid-range',
  luxury: '✨ Luxury',
}

function StatChip({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center bg-white/15 backdrop-blur-sm border border-white/20 text-white/90 text-xs font-medium px-3 py-1.5 rounded-full">
      {children}
    </span>
  )
}

function HeroSection({ tripData }: { tripData: TripData }) {
  const style = VIBE_STYLE[tripData.vibe] ?? VIBE_STYLE.cultural
  return (
    <div className={`bg-gradient-to-br ${style.grad} px-6 pt-8 pb-10`}>
      {/* Destination */}
      <h1 className="text-4xl md:text-5xl font-extrabold text-white tracking-tight leading-none mb-2 animate-fade-up">
        {tripData.destination}
      </h1>
      <p className="text-white/60 text-sm mb-5 animate-fade-up" style={{ animationDelay: '60ms' }}>
        ✈️ {tripData.departure_city} → {tripData.destination}
      </p>

      {/* Stat chips */}
      <div className="flex flex-wrap gap-2 animate-fade-up" style={{ animationDelay: '120ms' }}>
        <StatChip>📅 {tripData.num_days} days</StatChip>
        <StatChip>{VIBE_STYLE[tripData.vibe]?.label ?? tripData.vibe}</StatChip>
        <StatChip>{BUDGET_LABEL[tripData.budget] ?? tripData.budget}</StatChip>
        <StatChip>👤 {tripData.num_travellers} {tripData.num_travellers === 1 ? 'traveller' : 'travellers'}</StatChip>
        {tripData.interests.slice(0, 2).map((i) => (
          <StatChip key={i}>{i}</StatChip>
        ))}
      </div>
    </div>
  )
}

type Tab = 'itinerary' | 'before-you-go'

export default function PlanPage() {
  const navigate = useNavigate()
  const { planResponse, tripData, mode } = useAppStore()
  const [activeTab, setActiveTab] = useState<Tab>('itinerary')

  // Redirect if there's no plan to show
  useEffect(() => {
    if (!planResponse || !tripData) navigate('/chat', { replace: true })
  }, [planResponse, tripData, navigate])

  if (!planResponse || !tripData) return null

  return (
    <div className="min-h-screen bg-slate-50">
      {/* ── Sticky nav ────────────────────────────────────────────────────── */}
      <nav className="sticky top-0 z-50 bg-slate-900/95 backdrop-blur-sm border-b border-slate-700 px-4 py-3 flex items-center justify-between gap-3">
        <button
          onClick={() => navigate('/chat')}
          className="flex items-center gap-1.5 text-slate-300 hover:text-white text-sm font-medium transition-colors"
        >
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
            <path fillRule="evenodd" d="M17 10a.75.75 0 01-.75.75H5.612l4.158 3.96a.75.75 0 11-1.04 1.08l-5.5-5.25a.75.75 0 010-1.08l5.5-5.25a.75.75 0 111.04 1.08L5.612 9.25H16.25A.75.75 0 0117 10z" clipRule="evenodd" />
          </svg>
          <span className="hidden sm:inline">Back to Chat</span>
          <span className="sm:hidden">Chat</span>
        </button>

        <span className="text-white font-semibold text-sm truncate">{tripData.destination}</span>

        <button
          onClick={() => navigate('/chat')}
          className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold px-3 py-2 rounded-xl transition-colors"
        >
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-3.5 h-3.5">
            <path fillRule="evenodd" d="M10 3a.75.75 0 01.75.75v10.638l3.96-4.158a.75.75 0 111.08 1.04l-5.25 5.5a.75.75 0 01-1.08 0l-5.25-5.5a.75.75 0 111.08-1.04l3.96 4.158V3.75A.75.75 0 0110 3z" clipRule="evenodd" />
          </svg>
          {mode === 'plan_ready' ? 'Refine Plan' : 'Back to Chat'}
        </button>
      </nav>

      {/* ── Hero ──────────────────────────────────────────────────────────── */}
      <HeroSection tripData={tripData} />

      {/* ── Map ───────────────────────────────────────────────────────────── */}
      <div className="mx-4 -mt-4 rounded-2xl overflow-hidden shadow-xl border border-white/50 ring-1 ring-slate-900/5">
        <MapView highlights={planResponse.highlights} height={320} />
      </div>

      {/* ── Tab bar ───────────────────────────────────────────────────────── */}
      <div className="sticky top-[57px] z-40 bg-white border-b border-slate-200 px-4 flex gap-1 shadow-sm">
        {(['itinerary', 'before-you-go'] as Tab[]).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`py-3.5 px-4 text-sm font-semibold border-b-2 transition-colors capitalize ${
              activeTab === tab
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            {tab === 'itinerary' ? '📅 Itinerary' : '📋 Before You Go'}
          </button>
        ))}

        <div className="ml-auto flex items-center">
          <span className="text-xs text-slate-400 pr-1">
            {planResponse.itinerary.length} days · {planResponse.highlights.length} highlights
          </span>
        </div>
      </div>

      {/* ── Tab content ───────────────────────────────────────────────────── */}
      <div className="max-w-2xl mx-auto px-4 py-6">
        {activeTab === 'itinerary' && (
          <div className="space-y-4">
            {/* Summary row */}
            <div className="flex items-center gap-3 mb-2">
              <h2 className="text-base font-bold text-slate-800">Day-by-Day Plan</h2>
              <span className="text-xs text-slate-400">· click any field to edit inline</span>
            </div>

            {planResponse.itinerary.map((day, idx) => (
              <div
                key={day.day}
                className="animate-fade-up"
                style={{ animationDelay: `${idx * 60}ms` }}
              >
                <DayCard day={day} defaultOpen={idx === 0} />
              </div>
            ))}
          </div>
        )}

        {activeTab === 'before-you-go' && (
          <div className="animate-fade-in">
            <div className="flex items-center gap-3 mb-4">
              <h2 className="text-base font-bold text-slate-800">Before You Go</h2>
              <span className="text-xs text-slate-400">· sourced from live web search</span>
            </div>
            <PreTripCard preTrip={planResponse.pre_trip} />
          </div>
        )}
      </div>

      {/* ── Bottom refine CTA ─────────────────────────────────────────────── */}
      <div className="max-w-2xl mx-auto px-4 pb-10">
        <div className="bg-gradient-to-r from-indigo-600 to-violet-600 rounded-2xl px-6 py-5 flex items-center justify-between gap-4 shadow-lg shadow-indigo-200">
          <div>
            <p className="text-white font-semibold text-sm">Want to change something?</p>
            <p className="text-white/70 text-xs mt-0.5">Ask Claude to modify days, add activities, or answer questions.</p>
          </div>
          <button
            onClick={() => navigate('/chat')}
            className="shrink-0 bg-white text-indigo-700 font-semibold text-sm px-4 py-2 rounded-xl hover:bg-indigo-50 transition-colors"
          >
            Refine →
          </button>
        </div>
      </div>
    </div>
  )
}
