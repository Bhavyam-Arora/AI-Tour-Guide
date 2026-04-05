import { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAppStore } from '../store'
import { sendMessage } from '../services/api'
import type { ChatMessage, DayItinerary } from '../services/types'
import ChatBubble from '../components/ChatBubble'
import ChatInput from '../components/ChatInput'
import LoadingState from '../components/LoadingState'

const ITINERARY_UPDATE_REGEX = /<itinerary_update>([\s\S]*?)<\/itinerary_update>/

const WELCOME_MESSAGE: ChatMessage = {
  role: 'assistant',
  content:
    "Hi! I'm your AI travel planner. Tell me where you want to go and I'll build a personalised trip — with live visa info, a day-by-day itinerary, and an interactive map.\n\nWhere are you dreaming of going?",
}

function ThinkingDots() {
  return (
    <div className="flex justify-start animate-fade-in">
      <div className="bg-white border border-slate-200 rounded-2xl rounded-bl-sm px-5 py-3.5 shadow-sm">
        <div className="flex gap-1.5">
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className="w-2 h-2 rounded-full bg-slate-300 animate-bounce"
              style={{ animationDelay: `${i * 0.15}s` }}
            />
          ))}
        </div>
      </div>
    </div>
  )
}

export default function ChatPage() {
  const navigate  = useNavigate()
  const store     = useAppStore()
  const { mode, messages, tripData, planResponse, isGenerating } = store

  const [input, setInput]   = useState('')
  const [error, setError]   = useState<string | null>(null)
  const chatEndRef           = useRef<HTMLDivElement>(null)

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isGenerating])

  const isPlanReady = mode === 'plan_ready' && planResponse !== null

  const handleSend = async () => {
    const text = input.trim()
    if (!text || isGenerating) return

    setInput('')
    setError(null)

    const userMsg: ChatMessage = { role: 'user', content: text }
    store.addMessage(userMsg)
    const historyBeforeThis = store.messages

    try {
      // ── COLLECTING ─────────────────────────────────────────────────────
      if (mode === 'collecting') {
        store.setIsGenerating(true)

        const res = await sendMessage({
          message: text,
          history: historyBeforeThis,
          mode: 'collecting',
        })

        if (res.mode === 'generating' && res.trip_data) {
          store.setTripData(res.trip_data)
          store.setMode('generating')
          store.addMessage({ role: 'assistant', content: res.message })

          const planRes = await sendMessage({
            message: '',
            history: historyBeforeThis,
            mode: 'generating',
            trip_data: res.trip_data,
          })

          if (planRes.plan) {
            store.setPlanResponse(planRes.plan)
            store.setMode('plan_ready')
            store.addMessage({ role: 'assistant', content: planRes.message })
          }
        } else {
          store.setMode('collecting')
          store.addMessage({ role: 'assistant', content: res.message })
        }

        store.setIsGenerating(false)

      // ── PLAN_READY (refinement) ─────────────────────────────────────────
      } else if (mode === 'plan_ready' && tripData && planResponse) {
        store.setIsGenerating(true)

        const res = await sendMessage({
          message: text,
          history: historyBeforeThis,
          mode: 'plan_ready',
          trip_data: tripData,
          plan_json: JSON.stringify(planResponse),
        })

        const match = ITINERARY_UPDATE_REGEX.exec(res.message)
        if (match) {
          try {
            const updatedDays: DayItinerary[] = JSON.parse(match[1])
            store.updateItineraryDays(updatedDays)
          } catch { /* malformed tag — ignore */ }
        }

        store.addMessage({ role: 'assistant', content: res.message.replace(ITINERARY_UPDATE_REGEX, '').trim() })
        store.setIsGenerating(false)
      }
    } catch (err) {
      store.setIsGenerating(false)
      setError('Something went wrong. Please try again.')
      console.error(err)
    }
  }

  const displayMessages = messages.length === 0 ? [WELCOME_MESSAGE] : messages

  return (
    <div className="h-screen flex flex-col bg-slate-50">
      {/* ── Header ───────────────────────────────────────────────────────── */}
      <header className="shrink-0 bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <button
            onClick={() => navigate('/')}
            className="text-slate-400 hover:text-slate-600 transition-colors p-1"
            aria-label="Home"
          >
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
              <path fillRule="evenodd" d="M9.293 2.293a1 1 0 011.414 0l7 7A1 1 0 0117 11h-1v6a1 1 0 01-1 1h-2a1 1 0 01-1-1v-3a1 1 0 00-1-1H9a1 1 0 00-1 1v3a1 1 0 01-1 1H5a1 1 0 01-1-1v-6H3a1 1 0 01-.707-1.707l7-7z" clipRule="evenodd" />
            </svg>
          </button>
          <span className="font-semibold text-slate-800 text-sm">AI Tour Guide</span>
          {tripData && (
            <span className="hidden sm:inline text-xs text-slate-400">
              · {tripData.destination}
            </span>
          )}
        </div>

        {isPlanReady && (
          <button
            onClick={() => navigate('/plan')}
            className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold px-3.5 py-2 rounded-xl transition-colors shadow-sm shadow-indigo-200"
          >
            View Itinerary
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" className="w-3.5 h-3.5">
              <path fillRule="evenodd" d="M6.22 4.22a.75.75 0 011.06 0l3.25 3.25a.75.75 0 010 1.06l-3.25 3.25a.75.75 0 01-1.06-1.06L8.94 8 6.22 5.28a.75.75 0 010-1.06z" clipRule="evenodd" />
            </svg>
          </button>
        )}
      </header>

      {/* ── Mode badge ────────────────────────────────────────────────────── */}
      {mode === 'generating' && (
        <div className="shrink-0 bg-indigo-50 border-b border-indigo-100 px-4 py-2 flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-pulse-soft" />
          <span className="text-xs text-indigo-700 font-medium">Researching and building your plan…</span>
        </div>
      )}
      {isPlanReady && (
        <div className="shrink-0 bg-emerald-50 border-b border-emerald-100 px-4 py-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-emerald-500">✓</span>
            <span className="text-xs text-emerald-700 font-medium">
              Your plan is ready — refine it here or{' '}
              <button onClick={() => navigate('/plan')} className="underline font-semibold">view the full itinerary</button>.
            </span>
          </div>
        </div>
      )}

      {/* ── Messages ─────────────────────────────────────────────────────── */}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-2xl mx-auto px-4 py-5 space-y-3">
          {displayMessages.map((msg, i) => (
            <ChatBubble key={i} message={msg} />
          ))}

          {isGenerating && mode === 'generating' && (
            <div className="flex justify-start animate-fade-in">
              <div className="bg-white border border-slate-200 rounded-2xl rounded-bl-sm px-5 py-2 shadow-sm w-72">
                <LoadingState />
              </div>
            </div>
          )}

          {isGenerating && mode !== 'generating' && <ThinkingDots />}

          {error && (
            <p className="text-center text-xs text-red-500 animate-fade-in bg-red-50 rounded-xl py-2 px-4">
              {error}
            </p>
          )}
          <div ref={chatEndRef} />
        </div>
      </div>

      {/* ── Input ────────────────────────────────────────────────────────── */}
      <div className="shrink-0 bg-white border-t border-slate-100 px-4 py-3">
        <div className="max-w-2xl mx-auto">
          <ChatInput
            value={input}
            onChange={setInput}
            onSend={handleSend}
            disabled={isGenerating}
            placeholder={
              mode === 'plan_ready'
                ? 'Ask to change a day, add an activity, or ask a question…'
                : 'Tell me about your trip…'
            }
          />
          <p className="text-center text-xs text-slate-400 mt-2">
            Enter to send · Shift + Enter for new line
          </p>
        </div>
      </div>
    </div>
  )
}
