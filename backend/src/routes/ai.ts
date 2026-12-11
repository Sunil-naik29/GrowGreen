import { Router } from 'express'
import { z } from 'zod'
import { env } from '../lib/env'
import { GoogleGenerativeAI } from '@google/generative-ai'

export const aiRouter = Router()

const chatSchema = z.object({
  product: z
    .object({
      id: z.string().optional(),
      name: z.string().optional(),
      type: z.string().optional(),
      description: z.string().nullable().optional(),
      price: z.number().optional(),
      tags: z.array(z.string()).optional(),
      plantInfo: z.any().optional(),
    })
    .optional(),
  messages: z.array(z.object({ role: z.enum(['user', 'assistant']), content: z.string().min(1) })).min(1),
})

function safeStringify(x: any, maxLen = 2000) {
  try {
    const s = JSON.stringify(x)
    return s.length > maxLen ? s.slice(0, maxLen) + '…' : s
  } catch {
    return ''
  }
}

aiRouter.post('/buyer-chat', async (req, res) => {
  if (!env.GEMINI_API_KEY && !env.OPENAI_API_KEY) {
    return res.status(501).json({
      message:
        'AI chat is not configured on the server. Set GEMINI_API_KEY (recommended) or OPENAI_API_KEY in backend/.env.',
    })
  }

  const body = chatSchema.parse(req.body)

  const p = body.product ?? {}
  const productContext = [
    `Product name: ${p.name ?? ''}`,
    `Type: ${p.type ?? ''}`,
    `Price: ${p.price ?? ''}`,
    `Tags: ${(p.tags ?? []).join(', ')}`,
    `Description: ${(p.description ?? '').slice(0, 1200)}`,
    `Plant/product info JSON: ${safeStringify(p.plantInfo)}`,
  ]
    .filter(Boolean)
    .join('\n')

  const systemPrompt = `
You are GrowGreen's Buyer AI Assistant for farming/agriculture products in India.

Goals:
- Help the buyer decide if the product is suitable for their use case (home gardening, terrace farming, polyhouse, or large agriculture).
- Give practical, safe guidance (climate/environment, watering, soil, sunlight, growth duration, yield expectations, organic/chemical usage).
- Keep answers easy to scan with short sections and bullet points.
- Ask 1 short follow-up question at the end if needed.

Safety:
- If the user asks for hazardous chemical usage, provide caution and recommend following label + local expert advice.
`.trim()

  // Prefer Gemini if configured
  if (env.GEMINI_API_KEY) {
    try {
      const genAI = new GoogleGenerativeAI(env.GEMINI_API_KEY)
      const model = genAI.getGenerativeModel({
        model: env.GEMINI_MODEL,
        systemInstruction: `${systemPrompt}\n\nContext:\n${productContext}`,
      })

      const history = body.messages.slice(0, -1).map((m) => ({
        role: m.role === 'assistant' ? ('model' as const) : ('user' as const),
        parts: [{ text: m.content }],
      }))
      const last = body.messages[body.messages.length - 1]
      const lastText = last?.content ?? ''

      const chat = model.startChat({ history })
      const out = await chat.sendMessage(lastText)
      const reply = out.response.text()?.trim()
      if (!reply) return res.status(502).json({ message: 'AI returned an empty response' })
      return res.json({ reply })
    } catch (e: any) {
      return res.status(502).json({ message: e?.message ?? 'Gemini request failed' })
    }
  }

  // Fallback: OpenAI-compatible
  try {
    const openAiMessages = [
      { role: 'system', content: systemPrompt },
      { role: 'system', content: `Context:\n${productContext}` },
      ...body.messages.map((m) => ({ role: m.role, content: m.content })),
    ]

    const base = (env.OPENAI_BASE_URL ?? 'https://api.openai.com').replace(/\/+$/, '')
    const url = `${base}/v1/chat/completions`

    const r = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.OPENAI_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: env.OPENAI_MODEL,
        messages: openAiMessages,
        temperature: 0.4,
      }),
    })

    const text = await r.text()
    let data: any = null
    try {
      data = text ? JSON.parse(text) : null
    } catch {
      // ignore
    }

    if (!r.ok) {
      const msg = data?.error?.message || data?.message || `OpenAI request failed (${r.status})`
      return res.status(502).json({ message: msg })
    }

    const reply = data?.choices?.[0]?.message?.content?.trim()
    if (!reply) return res.status(502).json({ message: 'AI returned an empty response' })
    return res.json({ reply })
  } catch (e: any) {
    return res.status(502).json({ message: e?.message ?? 'OpenAI request failed' })
  }
})
