import { Router } from 'express'
import { z } from 'zod'
import { requireAuth, requireRole } from '../middleware/auth'
import { logActivity } from '../lib/activity'
import { query } from '../lib/db'
import { ulid } from 'ulid'

export const ticketsRouter = Router()

ticketsRouter.use(requireAuth)

ticketsRouter.post('/', requireRole(['BUYER', 'SELLER']), async (req, res) => {
  const body = z
    .object({
      orderId: z.string().optional(),
      subject: z.string().min(3),
      message: z.string().min(10),
    })
    .parse(req.body)

  const id = ulid()
  await query(
    `
    INSERT INTO tickets (id, user_id, order_id, subject, message)
    VALUES (:id, :userId, :orderId, :subject, :message)
    `,
    {
      id,
      userId: req.auth!.sub,
      orderId: body.orderId ?? null,
      subject: body.subject,
      message: body.message,
    }
  )

  await logActivity(req, 'ticket.create', { id })
  return res.json({
    id,
    userId: req.auth!.sub,
    orderId: body.orderId ?? null,
    subject: body.subject,
    message: body.message,
    status: 'OPEN',
    createdAt: new Date(),
    updatedAt: new Date(),
  })
})

ticketsRouter.get('/mine', async (req, res) => {
  const tickets = await query<
    Array<{
      id: string
      userId: string
      orderId: string | null
      subject: string
      message: string
      status: string
      createdAt: Date
      updatedAt: Date
    }>
  >(
    `
    SELECT
      id,
      user_id as userId,
      order_id as orderId,
      subject,
      message,
      status,
      created_at as createdAt,
      updated_at as updatedAt
    FROM tickets
    WHERE user_id = :userId
    ORDER BY created_at DESC
    LIMIT 50
    `,
    { userId: req.auth!.sub }
  )
  return res.json(tickets)
})

ticketsRouter.get('/admin/all', requireRole(['ADMIN']), async (_req, res) => {
  const tickets = await query<
    Array<{
      id: string
      status: string
      subject: string
      createdAt: Date
      userId: string
      email: string | null
      phone: string | null
      role: string
      orderId: string | null
    }>
  >(
    `
    SELECT
      t.id as id,
      t.status as status,
      t.subject as subject,
      t.created_at as createdAt,
      u.id as userId,
      u.email as email,
      u.phone as phone,
      u.role as role,
      t.order_id as orderId
    FROM tickets t
    JOIN users u ON u.id = t.user_id
    ORDER BY t.created_at DESC
    LIMIT 100
    `
  )
  return res.json(
    tickets.map((t) => ({
      id: t.id,
      status: t.status,
      subject: t.subject,
      createdAt: t.createdAt,
      user: { id: t.userId, email: t.email, phone: t.phone, role: t.role },
      orderId: t.orderId,
    }))
  )
})
