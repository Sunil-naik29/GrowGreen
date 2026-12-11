import { Router } from 'express'
import { z } from 'zod'
import { requireAuth, requireRole } from '../middleware/auth'
import { logActivity } from '../lib/activity'
import { query } from '../lib/db'
import { ulid } from 'ulid'

export const productRequestsRouter = Router()

productRequestsRouter.use(requireAuth, requireRole(['SELLER']))

const createSchema = z.object({
  name: z.string().min(2),
  details: z.string().min(3),
  // Accept numeric input or numeric strings from the client
  qty: z.coerce.number().int().min(1),
  budget: z.coerce.number().int().min(0).nullable().optional(),
  imageUrl: z.string().url().optional(),
})

productRequestsRouter.post('/', async (req, res) => {
  try {
    const body = createSchema.parse(req.body)

    const sellers = await query<Array<{ id: string; status: string }>>(
      `SELECT id, status FROM seller_profiles WHERE user_id = :userId LIMIT 1`,
      { userId: req.auth!.sub }
    )
    const seller = sellers[0]
    if (!seller) return res.status(403).json({ message: 'Seller profile not found' })
    if (seller.status !== 'APPROVED') return res.status(403).json({ message: `Seller not approved (${seller.status})` })

    const id = ulid()
    await query(
      `
      INSERT INTO product_requests (
        id, seller_id, name, details, qty, budget, image_url, status, rejected_reason
      ) VALUES (
        :id, :sellerId, :name, :details, :qty, :budget, :imageUrl, 'PENDING', NULL
      )
      `,
      {
        id,
        sellerId: seller.id,
        name: body.name.trim(),
        details: body.details.trim(),
        qty: body.qty,
        budget: body.budget ?? null,
        imageUrl: body.imageUrl ?? null,
      }
    )

    await logActivity(req, 'productRequest.create', { requestId: id })
    return res.json({ id })
  } catch (err: any) {
    // Zod validation errors -> 400 with messages
    if (err && err.name === 'ZodError') {
      return res.status(400).json({ message: 'Invalid request', issues: err.issues })
    }
    console.error('productRequests POST error:', err)
    return res.status(500).json({ message: 'Failed to create product request' })
  }
})

productRequestsRouter.get('/mine', async (req, res) => {
  const sellers = await query<Array<{ id: string }>>(`SELECT id FROM seller_profiles WHERE user_id = :userId LIMIT 1`, {
    userId: req.auth!.sub,
  })
  const seller = sellers[0]
  if (!seller) return res.status(403).json({ message: 'Seller profile not found' })

  const rows = await query<
    Array<{
      id: string
      name: string
      details: string
      qty: number
      budget: number | null
      imageUrl: string | null
      status: string
      rejectedReason: string | null
      createdAt: Date
      updatedAt: Date
    }>
  >(
    `
    SELECT
      id,
      name,
      details,
      qty,
      budget,
      image_url as imageUrl,
      status,
      rejected_reason as rejectedReason,
      created_at as createdAt,
      updated_at as updatedAt
    FROM product_requests
    WHERE seller_id = :sellerId
    ORDER BY created_at DESC
    LIMIT 200
    `,
    { sellerId: seller.id }
  )

  return res.json(rows)
})

