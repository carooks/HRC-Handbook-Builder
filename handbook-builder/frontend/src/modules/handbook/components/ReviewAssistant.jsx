import { useEffect, useRef, useState } from 'react'
import Icon from '../../../components/Icons'

// Read-only advisory side chat. It NEVER edits the handbook or templates —
// it posts distilled draft context + the conversation to /api/review-assistant
// and renders text replies. All actual selections stay in the wizard's controls.

const QUICK_ACTIONS = [
  {
    id: 'explain',
    label: 'Explain an item',
    prompt:
      'Explain the outstanding decisions that are most likely to confuse a consultant. ' +
      'For each, describe in plain English the practical difference between the options ' +
      '(or what the fill-in is asking for), using the descriptions in the context. Keep it short.',
  },
  {
    id: 'prioritize',
    label: 'Prioritize the checklist',
    prompt:
      'Rank the outstanding decisions for this client from most to least important. ' +
      'Prioritize the ones this client profile most commonly gets wrong or that carry the ' +
      'most compliance risk. Give a one-line reason for each. Focus on what is still undecided.',
  },
  {
    id: 'consistency',
    label: 'Consistency check',
    prompt:
      'Scan my current selections for combinations that look contradictory or inconsistent ' +
      '(for example a national accrual method that conflicts with a state section, or ' +
      'mismatched fill-ins). Flag anything I should double-check. If nothing looks off, say so.',
  },
]

export default function ReviewAssistant({ buildContext }) {
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const scrollRef = useRef(null)

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight
  }, [messages, busy])

  async function send(text) {
    const content = (text ?? input).trim()
    if (!content || busy) return
    setError('')
    setInput('')
    const nextMessages = [...messages, { role: 'user', content }]
    setMessages(nextMessages)
    setBusy(true)
    try {
      const context = buildContext()
      const res = await fetch('/api/review-assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          context,
          messages: nextMessages.map((m) => ({ role: m.role, content: m.content })),
        }),
      })
      if (!res.ok) {
        let msg = `Request failed (${res.status}).`
        try {
          const j = await res.json()
          if (j.detail) msg = j.detail
        } catch { /* ignore */ }
        throw new Error(msg)
      }
      const data = await res.json()
      setMessages((m) => [...m, { role: 'assistant', content: data.reply || '(no response)' }])
    } catch (e) {
      setError(e.message || 'Something went wrong.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      {/* Launch button — lives at the bottom of the Review step */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex w-full items-center gap-3 rounded-lg border border-brand-200 bg-brand-50 px-4 py-3 text-left transition hover:bg-brand-100"
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-600 text-white">
          <Icon name="sparkles" className="h-5 w-5" />
        </span>
        <span className="min-w-0">
          <span className="block text-sm font-semibold text-brand-800">Ask the Review Assistant</span>
          <span className="block text-xs text-brand-700">
            Read-only help: explain items, prioritize the checklist, catch inconsistencies.
          </span>
        </span>
      </button>

      {open && (
        <div className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col border-l border-slate-200 bg-white shadow-2xl">
          {/* Header */}
          <div className="flex items-center gap-2 border-b border-slate-200 px-4 py-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-600 text-white">
              <Icon name="sparkles" className="h-4 w-4" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-slate-900">Review Assistant</p>
              <p className="flex items-center gap-1 text-[11px] text-slate-500">
                <Icon name="lock" className="h-3 w-3" /> Advisory only — can't edit your handbook or templates
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              aria-label="Close review assistant"
            >
              <Icon name="x" className="h-4 w-4" />
            </button>
          </div>

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
            {messages.length === 0 && (
              <div className="space-y-3">
                <p className="text-xs leading-relaxed text-slate-500">
                  I look at your current selections and outstanding decisions to help you review.
                  I can't change anything — every selection stays in your hands. Pick a starting point:
                </p>
                <div className="flex flex-col gap-2">
                  {QUICK_ACTIONS.map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => send(a.prompt)}
                      className="rounded-lg border border-slate-200 px-3 py-2 text-left text-sm font-medium text-slate-700 transition hover:border-brand-300 hover:bg-brand-50"
                    >
                      {a.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {messages.map((m, i) => (
              <div key={i} className={m.role === 'user' ? 'flex justify-end' : 'flex justify-start'}>
                <div
                  className={
                    m.role === 'user'
                      ? 'max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-sm bg-brand-600 px-3 py-2 text-sm text-white'
                      : 'max-w-[90%] whitespace-pre-wrap rounded-2xl rounded-bl-sm bg-slate-100 px-3 py-2 text-sm leading-relaxed text-slate-800'
                  }
                >
                  {m.content}
                </div>
              </div>
            ))}
            {busy && (
              <div className="flex justify-start">
                <div className="rounded-2xl rounded-bl-sm bg-slate-100 px-3 py-2 text-sm text-slate-500">Thinking…</div>
              </div>
            )}
            {error && (
              <div className="flex items-start gap-2 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700 ring-1 ring-inset ring-rose-200">
                <Icon name="alert" className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}
          </div>

          {/* Composer */}
          <div className="border-t border-slate-200 px-3 py-3">
            {messages.length > 0 && (
              <div className="mb-2 flex flex-wrap gap-1.5">
                {QUICK_ACTIONS.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    disabled={busy}
                    onClick={() => send(a.prompt)}
                    className="rounded-full border border-slate-200 px-2.5 py-1 text-[11px] font-medium text-slate-600 transition hover:border-brand-300 hover:bg-brand-50 disabled:opacity-50"
                  >
                    {a.label}
                  </button>
                ))}
              </div>
            )}
            <div className="flex items-end gap-2">
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault()
                    send()
                  }
                }}
                rows={1}
                placeholder="Ask about a decision, or type your own question…"
                className="max-h-28 flex-1 resize-none rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-brand-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => send()}
                disabled={busy || !input.trim()}
                className="rounded-lg bg-brand-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-brand-700 disabled:opacity-40"
              >
                Send
              </button>
            </div>
            <p className="mt-1.5 text-[10px] leading-snug text-slate-400">
              Suggestions only — verify against the generated draft. The renderer and export gate remain the source of truth.
            </p>
          </div>
        </div>
      )}
    </>
  )
}
