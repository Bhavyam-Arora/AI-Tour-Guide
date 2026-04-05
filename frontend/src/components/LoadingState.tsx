import { useState, useEffect } from 'react'

const MESSAGES = [
  'Searching for visa and entry requirements...',
  'Checking currency and payment tips...',
  'Looking up health advisories...',
  'Reviewing safety information...',
  'Finding the best time to visit...',
  'Building your day-by-day itinerary...',
  'Selecting specific restaurants and stays...',
  'Placing map pins for key highlights...',
  'Finalising your personalised plan...',
]

const INTERVAL_MS = 3200

export default function LoadingState() {
  const [index, setIndex] = useState(0)
  const [visible, setVisible] = useState(true)

  useEffect(() => {
    const timer = setInterval(() => {
      setVisible(false)
      setTimeout(() => {
        setIndex((i) => (i + 1) % MESSAGES.length)
        setVisible(true)
      }, 300)
    }, INTERVAL_MS)
    return () => clearInterval(timer)
  }, [])

  return (
    <div className="flex flex-col items-center justify-center gap-6 py-16 text-center">
      {/* Animated dots */}
      <div className="flex gap-1.5">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="w-2 h-2 rounded-full bg-slate-600 animate-bounce"
            style={{ animationDelay: `${i * 0.15}s` }}
          />
        ))}
      </div>

      <p
        className="text-sm text-slate-500 transition-opacity duration-300 max-w-xs"
        style={{ opacity: visible ? 1 : 0 }}
      >
        {MESSAGES[index]}
      </p>
    </div>
  )
}
