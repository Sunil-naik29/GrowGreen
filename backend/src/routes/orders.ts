import { Router } from 'express'
import crypto from 'crypto'
import Razorpay from 'razorpay'
import { z } from 'zod'
import { env } from '../lib/env'
import { requireAuth, requireRole } from '../middleware/auth'
import { logActivity } from '../lib/activity'
import { query, withTx } from '../lib/db'
import { ulid } from 'ulid'

export const ordersRouter = Router()

ordersRouter.use(requireAuth)

const createSchema = z.object({
  items: z.array(z.object({ productId: z.string().min(1), qty: z.number().int().min(1) })).min(1),
  shippingAddress: z.any(),
  paymentMethod: z.enum(['ONLINE', 'COD', 'UPI']).optional().default('ONLINE'),
})

ordersRouter.post('/create', requireRole(['BUYER']), async (req, res) => {
  const body = createSchema.parse(req.body)

  // If ONLINE/UPI was selected, ensure Razorpay is configured *before* creating an order record.
  // This prevents creating "UNPAID" orders when keys are missing/misloaded.
  if (body.paymentMethod !== 'COD' && (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET)) {
    return res.status(400).json({ message: 'Razorpay is not configured' })
  }

  const productIds = body.items.map((x) => x.productId)
  if (!productIds.length) return res.status(400).json({ message: 'Some items are unavailable' })

  const params: Record<string, any> = {}
  const placeholders = productIds.map((id, i) => {
    const k = `id${i}`
    params[k] = id
    return `:${k}`
  })

  const products = await query<
    Array<{
      id: string
      sellerId: string
      price: number
      name: string
      stockQty: number
      isActive: number
    }>
  >(
    `
    SELECT
      p.id as id,
      p.seller_id as sellerId,
      p.price as price,
      p.name as name,
      p.stock_qty as stockQty,
      p.is_active as isActive
    FROM products p
    JOIN seller_profiles sp ON sp.id = p.seller_id
    WHERE p.id IN (${placeholders.join(',')})
      AND p.is_active = 1
      AND sp.status = 'APPROVED'
    `,
    params
  )

  if (products.length !== productIds.length) return res.status(400).json({ message: 'Some items are unavailable' })

  // Validate stock availability
  for (const it of body.items) {
    const p = products.find((x) => x.id === it.productId)
    if (!p) return res.status(400).json({ message: 'Some items are unavailable' })
    const available = Number(p.stockQty ?? 0)
    if (!Number.isFinite(available) || available <= 0) {
      return res.status(400).json({ message: `"${p.name}" is out of stock` })
    }
    if (it.qty > available) {
      return res.status(400).json({ message: `Only ${available} available for "${p.name}"` })
    }
  }

  const images = await query<Array<{ productId: string; url: string }>>(
    `
    SELECT product_id as productId, url
    FROM product_images
    WHERE product_id IN (${placeholders.join(',')})
    ORDER BY sort_order ASC
    `,
    params
  )
  const firstImage: Record<string, string> = {}
  for (const img of images) {
    if (!firstImage[img.productId]) firstImage[img.productId] = img.url
  }

  const subtotal = body.items.reduce((sum, it) => {
    const p = products.find((x) => x.id === it.productId)!
    return sum + p.price * it.qty
  }, 0)

  const shipping = 0
  const total = subtotal + shipping

  const orderId = ulid()
  await withTx(async (conn) => {
    await conn.query(
      `
      INSERT INTO orders (
        id, buyer_id, status, payment_status,
        subtotal_amount, shipping_amount, total_amount, shipping_address_json
      ) VALUES (
        :id, :buyerId, 'CREATED', 'UNPAID',
        :subtotal, :shipping, :total, :shippingAddressJson
      )
      `,
      {
        id: orderId,
        buyerId: req.auth!.sub,
        subtotal,
        shipping,
        total,
        shippingAddressJson: JSON.stringify(body.shippingAddress),
      }
    )

    for (const it of body.items) {
      const p = products.find((x) => x.id === it.productId)!
      await conn.query(
        `
        INSERT INTO order_items (
          id, order_id, product_id, seller_id, qty,
          price_snapshot, name_snapshot, image_snapshot
        ) VALUES (
          :id, :orderId, :productId, :sellerId, :qty,
          :priceSnapshot, :nameSnapshot, :imageSnapshot
        )
        `,
        {
          id: ulid(),
          orderId,
          productId: p.id,
          sellerId: p.sellerId,
          qty: it.qty,
          priceSnapshot: p.price,
          nameSnapshot: p.name,
          imageSnapshot: firstImage[p.id] ?? null,
        }
      )
    }

    // For COD orders, immediately deduct stock at order placement time.
    // (For ONLINE/UPI we deduct on /verify after payment.)
    if (body.paymentMethod === 'COD') {
      for (const it of body.items) {
        const [r] = (await conn.query(
          `
          UPDATE products
          SET stock_qty = stock_qty - :q
          WHERE id = :id AND stock_qty >= :q
          `,
          { id: it.productId, q: it.qty }
        )) as any

        const affected = Number((r as any)?.affectedRows ?? 0)
        if (affected !== 1) {
          const err: any = new Error('Some items went out of stock. Please try again.')
          err.statusCode = 400
          throw err
        }
      }
    }
  })

  // COD: no online payment order required
  if (body.paymentMethod === 'COD') {
    await logActivity(req, 'order.create', { orderId, payment: 'cod' })
    return res.json({ orderId, amount: total, currency: 'INR', razorpayOrderId: null })
  }

  // Create Razorpay order (amount in paise)
  const rzp = new Razorpay({ key_id: env.RAZORPAY_KEY_ID, key_secret: env.RAZORPAY_KEY_SECRET })
  const rzpOrder = await rzp.orders.create({
    amount: total * 100,
    currency: 'INR',
    receipt: orderId,
  })

  await query(`UPDATE orders SET razorpay_order_id = :rid WHERE id = :id`, { id: orderId, rid: rzpOrder.id })

  await logActivity(req, 'order.create', { orderId, razorpayOrderId: rzpOrder.id })
  return res.json({ orderId, amount: total, currency: 'INR', razorpayOrderId: rzpOrder.id })
})

// Frontend needs the public key id to open Razorpay checkout (never send secret)
ordersRouter.get('/razorpay-key', requireRole(['BUYER']), async (_req, res) => {
  const enabled = Boolean(env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET)
  return res.json({ keyId: enabled ? env.RAZORPAY_KEY_ID : null })
})

const verifySchema = z.object({
  orderId: z.string().min(1),
  razorpayOrderId: z.string().min(1),
  razorpayPaymentId: z.string().min(1),
  razorpaySignature: z.string().min(1),
})

ordersRouter.post('/verify', requireRole(['BUYER']), async (req, res) => {
  const body = verifySchema.parse(req.body)
  if (!env.RAZORPAY_KEY_SECRET) return res.status(400).json({ message: 'Razorpay is not configured' })

  const expected = crypto
    .createHmac('sha256', env.RAZORPAY_KEY_SECRET)
    .update(body.razorpayOrderId + '|' + body.razorpayPaymentId)
    .digest('hex')

  if (expected !== body.razorpaySignature) return res.status(400).json({ message: 'Signature verification failed' })

  const rows = await query<Array<{ id: string; buyerId: string }>>(
    `SELECT id, buyer_id as buyerId FROM orders WHERE id = :id LIMIT 1`,
    { id: body.orderId }
  )
  const order = rows[0]
  if (!order || order.buyerId !== req.auth!.sub) return res.status(404).json({ message: 'Order not found' })

  await withTx(async (conn) => {
    await conn.query(
      `
      UPDATE orders
      SET
        status = 'PAID',
        payment_status = 'PAID',
        razorpay_order_id = :razorpayOrderId,
        razorpay_payment_id = :razorpayPaymentId,
        razorpay_signature = :razorpaySignature
      WHERE id = :id
      `,
      {
        id: body.orderId,
        razorpayOrderId: body.razorpayOrderId,
        razorpayPaymentId: body.razorpayPaymentId,
        razorpaySignature: body.razorpaySignature,
      }
    )

    await conn.query(
      `
      INSERT INTO payment_events (id, order_id, provider, event_type, payload_json)
      VALUES (:id, :orderId, 'razorpay', 'payment.verified', :payloadJson)
      `,
      { id: ulid(), orderId: body.orderId, payloadJson: JSON.stringify(body) }
    )

    // Decrement stock for ONLINE/UPI only (COD is deducted on /create).
    const [items] = (await conn.query(
      `SELECT product_id, qty FROM order_items WHERE order_id = :orderId`,
      { orderId: body.orderId }
    )) as any as [Array<{ product_id: string; qty: number }>, any]

    for (const it of items) {
      const [r] = (await conn.query(
        `
        UPDATE products
        SET stock_qty = stock_qty - :q
        WHERE id = :id AND stock_qty >= :q
        `,
        { id: it.product_id, q: it.qty }
      )) as any

      const affected = Number((r as any)?.affectedRows ?? 0)
      if (affected !== 1) {
        const err: any = new Error('Out of stock while confirming payment. Please contact support.')
        err.statusCode = 400
        throw err
      }
    }
  })

  await logActivity(req, 'order.paid', { orderId: body.orderId })
  return res.json({ ok: true })
})

ordersRouter.get('/mine', requireRole(['BUYER']), async (req, res) => {
  const orders = await query<
    Array<{
      id: string
      status: string
      paymentStatus: string
      totalAmount: number
      createdAt: Date
    }>
  >(
    `
    SELECT
      id,
      status,
      payment_status as paymentStatus,
      total_amount as totalAmount,
      created_at as createdAt
    FROM orders
    WHERE buyer_id = :buyerId
    ORDER BY created_at DESC
    LIMIT 50
    `,
    { buyerId: req.auth!.sub }
  )

  const orderIds = orders.map((o) => o.id)
  const itemsByOrder: Record<string, Array<{ qty: number; name: string; price: number; image: string | null }>> = {}
  if (orderIds.length) {
    const ip: Record<string, any> = {}
    const ph = orderIds.map((id, i) => {
      const k = `oid${i}`
      ip[k] = id
      return `:${k}`
    })
    const items = await query<
      Array<{
        orderId: string
        qty: number
        name: string
        price: number
        image: string | null
      }>
    >(
      `
      SELECT
        order_id as orderId,
        qty,
        name_snapshot as name,
        price_snapshot as price,
        image_snapshot as image
      FROM order_items
      WHERE order_id IN (${ph.join(',')})
      ORDER BY created_at ASC
      `,
      ip
    )
    for (const it of items) {
      if (!itemsByOrder[it.orderId]) itemsByOrder[it.orderId] = []
      itemsByOrder[it.orderId]!.push({ qty: it.qty, name: it.name, price: it.price, image: it.image })
    }
  }

  // sellerId is intentionally hidden from buyer response
  return res.json(
    orders.map((o) => ({
      id: o.id,
      status: o.status,
      paymentStatus: o.paymentStatus,
      totalAmount: o.totalAmount,
      createdAt: o.createdAt,
      items: itemsByOrder[o.id] ?? [],
    }))
  )
})

ordersRouter.get('/seller', requireRole(['SELLER']), async (req, res) => {
  const sellers = await query<Array<{ id: string }>>(
    `SELECT id FROM seller_profiles WHERE user_id = :userId LIMIT 1`,
    { userId: req.auth!.sub }
  )
  const seller = sellers[0]
  if (!seller) return res.status(404).json({ message: 'Seller profile not found' })

  const items = await query<
    Array<{
      orderId: string
      status: string
      qty: number
      name: string
      price: number
      createdAt: Date
    }>
  >(
    `
    SELECT
      it.order_id as orderId,
      o.status as status,
      it.qty as qty,
      it.name_snapshot as name,
      it.price_snapshot as price,
      it.created_at as createdAt
    FROM order_items it
    JOIN orders o ON o.id = it.order_id
    WHERE it.seller_id = :sellerId
    ORDER BY it.created_at DESC
    LIMIT 100
    `,
    { sellerId: seller.id }
  )

  return res.json(
    items.map((it) => ({
      orderId: it.orderId,
      status: it.status,
      qty: it.qty,
      name: it.name,
      price: it.price,
      createdAt: it.createdAt,
    }))
  )
})
