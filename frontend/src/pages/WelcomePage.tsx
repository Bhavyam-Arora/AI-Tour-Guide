import { useNavigate } from 'react-router-dom'

const FEATURES = [
  { icon: '🔍', label: 'Live visa & entry data' },
  { icon: '🗺️', label: 'Interactive map' },
  { icon: '📅', label: 'Day-by-day itinerary' },
  { icon: '✏️', label: 'Fully editable plan' },
]

const FLOAT_CARDS = [
  { emoji: '🗼', destination: 'Paris, France', meta: '5 days · Cultural', pos: 'top-16 left-6 md:top-20 md:left-16', anim: 'animate-float' },
  { emoji: '🌸', destination: 'Kyoto, Japan',  meta: '7 days · Cultural', pos: 'top-24 right-4 md:top-16 md:right-20', anim: 'animate-float-slow' },
  { emoji: '🏔️', destination: 'Nepal Trek',    meta: '10 days · Adventure', pos: 'bottom-32 left-4 md:bottom-24 md:left-14', anim: 'animate-float-slower' },
  { emoji: '🌊', destination: 'Bali, Indonesia', meta: '6 days · Relaxation', pos: 'bottom-20 right-6 md:bottom-20 md:right-16', anim: 'animate-float' },
]

export default function WelcomePage() {
  const navigate = useNavigate()

  return (
    <div className="relative min-h-screen bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 flex flex-col items-center justify-center overflow-hidden px-6">
      {/* Dot grid texture */}
      <div className="absolute inset-0 bg-dot-grid pointer-events-none" />

      {/* Radial glow behind the content */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div className="w-[600px] h-[600px] rounded-full bg-indigo-600/20 blur-3xl" />
      </div>

      {/* Floating destination preview cards */}
      {FLOAT_CARDS.map((card) => (
        <div
          key={card.destination}
          className={`absolute ${card.pos} ${card.anim} hidden sm:flex items-center gap-3 bg-white/8 backdrop-blur-md border border-white/10 rounded-2xl px-4 py-3 pointer-events-none select-none`}
        >
          <span className="text-2xl">{card.emoji}</span>
          <div>
            <p className="text-white text-sm font-semibold leading-tight">{card.destination}</p>
            <p className="text-white/50 text-xs">{card.meta}</p>
          </div>
        </div>
      ))}

      {/* Main content */}
      <div className="relative z-10 flex flex-col items-center text-center max-w-xl w-full">
        {/* Badge */}
        <div className="animate-fade-up inline-flex items-center gap-2 bg-indigo-500/20 border border-indigo-400/30 text-indigo-300 text-xs font-medium px-4 py-1.5 rounded-full mb-8">
          <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-pulse-soft" />
          Powered by Claude AI · Live web search
        </div>

        {/* Headline */}
        <h1
          className="animate-fade-up text-5xl md:text-6xl font-extrabold text-white leading-tight tracking-tight mb-4"
          style={{ animationDelay: '80ms' }}
        >
          Plan Your
          <br />
          <span className="bg-gradient-to-r from-indigo-400 to-violet-400 bg-clip-text text-transparent">
            Dream Trip
          </span>
        </h1>

        {/* Sub-headline */}
        <p
          className="animate-fade-up text-slate-400 text-lg leading-relaxed mb-10 max-w-sm"
          style={{ animationDelay: '160ms' }}
        >
          One conversation. A full personalised itinerary with live visa rules, curated stays, and an interactive map.
        </p>

        {/* Feature pills */}
        <div
          className="animate-fade-up flex flex-wrap justify-center gap-2 mb-10"
          style={{ animationDelay: '240ms' }}
        >
          {FEATURES.map((f) => (
            <span
              key={f.label}
              className="flex items-center gap-1.5 bg-white/8 border border-white/10 text-white/70 text-sm px-3.5 py-1.5 rounded-full"
            >
              <span>{f.icon}</span>
              {f.label}
            </span>
          ))}
        </div>

        {/* CTA */}
        <div
          className="animate-fade-up flex flex-col items-center gap-3"
          style={{ animationDelay: '320ms' }}
        >
          <button
            onClick={() => navigate('/chat')}
            className="group flex items-center gap-2 bg-gradient-to-r from-indigo-500 to-violet-600 hover:from-indigo-400 hover:to-violet-500 text-white font-semibold text-base px-8 py-4 rounded-2xl shadow-lg shadow-indigo-900/50 transition-all duration-200 hover:scale-105 hover:shadow-indigo-800/60"
          >
            Start Planning
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 20 20"
              fill="currentColor"
              className="w-5 h-5 transition-transform group-hover:translate-x-0.5"
            >
              <path
                fillRule="evenodd"
                d="M3 10a.75.75 0 01.75-.75h10.638L10.23 5.29a.75.75 0 111.04-1.08l5.5 5.25a.75.75 0 010 1.08l-5.5 5.25a.75.75 0 11-1.04-1.08l4.158-3.96H3.75A.75.75 0 013 10z"
                clipRule="evenodd"
              />
            </svg>
          </button>
          <p className="text-white/30 text-xs">No forms. Just conversation.</p>
        </div>
      </div>
    </div>
  )
}
