import { useMemo, useState } from 'react'
import { Bot, Send, Loader2, Sparkles } from 'lucide-react'
import Input from './ui/Input'
import Button from './ui/Button'
import { Card, CardContent } from './ui/Card'
import { apiFetch } from '../lib/api'

type ChatMsg = { role: 'user' | 'assistant'; content: string }

export default function BuyerAiChatWidget({ product }: { product: any }) {
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      role: 'assistant',
      content:
        'Hi! I’m your GrowGreen AI assistant. Ask me about suitability, watering schedule, soil, season, yield, and best practices.',
    },
  ])
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)

  const quickPrompts = useMemo(
    () => [
      'Is this suitable for terrace farming?',
      'What soil and watering schedule is best?',
      'How long until harvest and expected yield?',
      'Any organic usage tips?',
    ],
    []
  )

  async function send(text: string) {
    const trimmed = text.trim()
    if (!trimmed || sending) return
    setInput('')
    setSending(true)
    const next = [...messages, { role: 'user', content: trimmed }] as ChatMsg[]
    setMessages(next)
    try {
      const res = await apiFetch<{ reply: string }>(`/api/ai/buyer-chat`, {
        method: 'POST',
        json: {
          product: {
            id: product?.id,
            name: product?.name,
            type: product?.type,
            description: product?.description,
            price: product?.price,
            tags: product?.tags,
            plantInfo: product?.plantInfo,
          },
          messages: next,
        },
      })
      setMessages([...next, { role: 'assistant', content: res.reply }])
    } catch (e: any) {
      setMessages([
        ...next,
        {
          role: 'assistant',
          content: `Sorry — I couldn’t answer right now (${e?.message || 'error'}).`,
        },
      ])
    } finally {
      setSending(false)
    }
  }

  return (
    <Card className="hover:shadow-neon">
      <CardContent className="pt-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-2xl bg-neon-cyan/10 ring-1 ring-neon-cyan/25">
              <Bot className="h-5 w-5 text-neon-cyan" />
            </div>
            <div>
              <div className="flex items-center gap-2 text-sm font-semibold">
                GrowGreen AI Assistant
                <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[11px] text-white/70">
                  <Sparkles className="h-3.5 w-3.5" />
                  Agent
                </span>
              </div>
              <div className="mt-1 text-xs text-white/55">
                Ask product questions before you buy. Responses are informational.
              </div>
            </div>
          </div>
        </div>

        <div className="mt-4 max-h-[320px] space-y-2 overflow-auto rounded-2xl border border-white/10 bg-bg-950/30 p-3">
          {messages.map((m, idx) => (
            <div key={idx} className={m.role === 'user' ? 'flex justify-end' : 'flex justify-start'}>
              <div
                className={
                  m.role === 'user'
                    ? 'max-w-[85%] rounded-2xl bg-neon-cyan/10 px-3 py-2 text-sm text-white/90 ring-1 ring-neon-cyan/20'
                    : 'max-w-[85%] rounded-2xl bg-white/5 px-3 py-2 text-sm text-white/85 ring-1 ring-white/10'
                }
              >
                {m.content}
              </div>
            </div>
          ))}
          {sending && (
            <div className="flex justify-start">
              <div className="inline-flex items-center gap-2 rounded-2xl bg-white/5 px-3 py-2 text-sm text-white/70 ring-1 ring-white/10">
                <Loader2 className="h-4 w-4 animate-spin" />
                Thinking…
              </div>
            </div>
          )}
        </div>

        <div className="mt-4">
          <div className="text-xs font-semibold uppercase tracking-wide text-white/45">Suggested questions</div>
          <div className="mt-2 flex flex-wrap gap-2">
          {quickPrompts.map((p) => (
            <button
              key={p}
              type="button"
              className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-white/70 hover:bg-white/10"
              onClick={() => send(p)}
              disabled={sending}
            >
              {p}
            </button>
          ))}
          </div>
        </div>

        <form
          className="mt-4 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            send(input)
          }}
        >
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type your question…"
            disabled={sending}
          />
          <Button type="submit" disabled={sending || !input.trim()} aria-label="Send">
            <Send className="h-4 w-4" />
          </Button>
        </form>

        <div className="mt-2 text-[11px] text-white/45">
          Tip: For commercial farming decisions, verify with local agriculture experts.
        </div>
      </CardContent>
    </Card>
  )
}
