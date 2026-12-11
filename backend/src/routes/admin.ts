import { Router } from 'express'
import bcrypt from 'bcryptjs'
import { z } from 'zod'
import { requireAuth, requireRole } from '../middleware/auth'
import { logActivity } from '../lib/activity'
import { query, safeJsonParse, withTx } from '../lib/db'
import { env } from '../lib/env'
import { ulid } from 'ulid'
import multer from 'multer'
import path from 'path'
import fs from 'fs'

export const adminRouter = Router()

adminRouter.use(requireAuth, requireRole(['ADMIN']))

// -------- Uploads (admin) --------
const UPLOADS_DIR = path.join(process.cwd(), 'uploads')
const PRODUCT_UPLOAD_DIR = path.join(UPLOADS_DIR, 'products')
try {
  fs.mkdirSync(PRODUCT_UPLOAD_DIR, { recursive: true })
} catch {
  // ignore
}

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, PRODUCT_UPLOAD_DIR),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname || '').slice(0, 12) || ''
      cb(null, `${ulid()}${ext}`)
    },
  }),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (_req, file, cb) => {
    if (file.mimetype?.startsWith('image/')) return cb(null, true)
    cb(new Error('Only image files are allowed'))
  },
})

adminRouter.post('/uploads/product-image', upload.single('file'), async (req, res) => {
  const f: any = (req as any).file
  if (!f) return res.status(400).json({ message: 'No file uploaded' })

  const rel = `/uploads/products/${f.filename}`
  const base = (env.SERVER_ORIGIN || '').replace(/\/+$/, '')
  const url = `${base}${rel}`

  return res.json({ url, path: rel })
})

// Seller Requests (admin)
// A "seller request" is a seller_profile with status=PENDING created via /api/auth/register-seller.
adminRouter.get('/seller-requests', async (req, res) => {
  const status = (req.query.status as string | undefined) ?? 'PENDING'

  const rows = await query<
    Array<{
      id: string
      userId: string
      storeName: string
      description: string | null
      address: string | null
      city: string | null
      gstOrId: string | null
      bankInfo: string | null
      status: string
      rejectedReason: string | null
      createdAt: Date
      email: string | null
      phone: string | null
      isBestSeller: number
    }>
  >(
    `
    SELECT
      sp.id as id,
      sp.user_id as userId,
      sp.store_name as storeName,
      sp.description as description,
      sp.address as address,
      sp.city as city,
      sp.gst_or_id as gstOrId,
      sp.bank_info as bankInfo,
      sp.status as status,
      sp.rejected_reason as rejectedReason,
      sp.created_at as createdAt,
      u.email as email,
      u.phone as phone,
      sp.is_best_seller as isBestSeller
    FROM seller_profiles sp
    JOIN users u ON u.id = sp.user_id
    ${status ? 'WHERE sp.status = :status' : ''}
    ORDER BY sp.created_at DESC
    LIMIT 200
    `,
    status ? { status } : undefined
  )

  return res.json(
    rows.map((r) => ({
      ...r,
      isBestSeller: Boolean(r.isBestSeller),
    }))
  )
})

adminRouter.get('/sellers', async (req, res) => {
  const status = req.query.status as string | undefined
  const sellers = await query<
    Array<{
      id: string
      userId: string
      storeName: string
      status: string
      city: string | null
      createdAt: Date
      email: string | null
      phone: string | null
      isBestSeller: number
    }>
  >(
    `
    SELECT
      sp.id as id,
      sp.user_id as userId,
      sp.store_name as storeName,
      sp.status as status,
      sp.city as city,
      sp.created_at as createdAt,
      u.email as email,
      u.phone as phone,
      sp.is_best_seller as isBestSeller
    FROM seller_profiles sp
    JOIN users u ON u.id = sp.user_id
    ${status ? 'WHERE sp.status = :status' : ''}
    ORDER BY sp.created_at DESC
    LIMIT 100
    `,
    status ? { status } : undefined
  )

  return res.json(
    sellers.map((s) => ({
      ...s,
      isBestSeller: Boolean(s.isBestSeller),
    }))
  )
})

adminRouter.post('/sellers/:id/approve', async (req, res) => {
  const { id } = req.params
  await query(`UPDATE seller_profiles SET status='APPROVED', rejected_reason=NULL WHERE id = :id`, { id })
  await logActivity(req, 'seller.approve', { sellerId: id })
  return res.json({ id, status: 'APPROVED' })
})

adminRouter.post('/sellers/:id/reject', async (req, res) => {
  const { id } = req.params
  const body = z.object({ reason: z.string().min(3).optional() }).parse(req.body)
  await query(
    `UPDATE seller_profiles SET status='REJECTED', rejected_reason=:reason WHERE id = :id`,
    { id, reason: body.reason ?? 'Rejected by admin' }
  )
  await logActivity(req, 'seller.reject', { sellerId: id })
  return res.json({ id, status: 'REJECTED' })
})

adminRouter.post('/sellers/:id/best-seller', async (req, res) => {
  const { id } = req.params
  const body = z.object({ isBestSeller: z.boolean() }).parse(req.body)
  await query(`UPDATE seller_profiles SET is_best_seller=:v WHERE id = :id`, { id, v: body.isBestSeller ? 1 : 0 })
  await logActivity(req, 'seller.bestSeller', { sellerId: id, isBestSeller: body.isBestSeller })
  return res.json({ id, isBestSeller: body.isBestSeller })
})

// Delete seller (admin)
// Deletes the underlying user account; DB is expected to cascade delete the seller profile + products.
adminRouter.delete('/sellers/:id', async (req, res) => {
  const { id } = req.params

  const rows = await query<Array<{ userId: string }>>(
    `SELECT user_id as userId FROM seller_profiles WHERE id = :id LIMIT 1`,
    { id }
  )
  const seller = rows[0]
  if (!seller) return res.status(404).json({ message: 'Seller not found' })

  // Prevent deleting yourself (in case an admin also has a seller profile in some deployments)
  if (seller.userId === req.auth!.sub) return res.status(403).json({ message: 'You cannot delete your own account' })

  try {
    await query(`DELETE FROM users WHERE id = :id`, { id: seller.userId })
  } catch (e: any) {
    // e.g. when foreign keys restrict deletion due to order history
    if (e?.code === 'ER_ROW_IS_REFERENCED_2' || e?.errno === 1451) {
      return res.status(400).json({ message: 'Cannot delete seller: related records exist (orders/cart/etc.)' })
    }
    throw e
  }

  await logActivity(req, 'seller.delete', { sellerId: id, userId: seller.userId })
  return res.json({ id })
})

adminRouter.get('/analytics/overview', async (_req, res) => {
  // counts
  const [usersRow, sellersRow, productsRow, ordersRow, revenueRow, availableStockRow] = await Promise.all([
    query<Array<{ c: number }>>('SELECT COUNT(*) as c FROM users'),
    query<Array<{ c: number }>>('SELECT COUNT(*) as c FROM seller_profiles'),
    query<Array<{ c: number }>>('SELECT COUNT(*) as c FROM products'),
    query<Array<{ c: number }>>('SELECT COUNT(*) as c FROM orders'),
    // total revenue from paid orders
    query<Array<{ r: number }>>("SELECT COALESCE(SUM(total_amount),0) as r FROM orders WHERE payment_status = 'PAID'"),
    // total available stock across products
    query<Array<{ s: number }>>('SELECT COALESCE(SUM(stock_qty),0) as s FROM products'),
  ])

  return res.json({
    users: usersRow[0]?.c ?? 0,
    sellers: sellersRow[0]?.c ?? 0,
    products: productsRow[0]?.c ?? 0,
    orders: ordersRow[0]?.c ?? 0,
    revenue: Number(revenueRow[0]?.r ?? 0),
    availableStock: Number(availableStockRow[0]?.s ?? 0),
  })
})

// ---- Product requests (seller -> admin)
adminRouter.get('/product-requests', async (req, res) => {
  const status = (req.query.status as string | undefined)?.trim()
  const rows = await query<
    Array<{
      id: string
      sellerId: string
      storeName: string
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
      pr.id as id,
      pr.seller_id as sellerId,
      sp.store_name as storeName,
      pr.name as name,
      pr.details as details,
      pr.qty as qty,
      pr.budget as budget,
      pr.image_url as imageUrl,
      pr.status as status,
      pr.rejected_reason as rejectedReason,
      pr.created_at as createdAt,
      pr.updated_at as updatedAt
    FROM product_requests pr
    JOIN seller_profiles sp ON sp.id = pr.seller_id
    ${status ? 'WHERE pr.status = :status' : ''}
    ORDER BY pr.created_at DESC
    LIMIT 300
    `,
    status ? { status } : undefined
  )
  return res.json(rows)
})

adminRouter.post('/product-requests/:id/approve', async (req, res) => {
  const { id } = req.params
  const rows = await query<Array<{ id: string }>>(`SELECT id FROM product_requests WHERE id = :id LIMIT 1`, { id })
  if (!rows[0]) return res.status(404).json({ message: 'Request not found' })

  await query(
    `UPDATE product_requests SET status='APPROVED', rejected_reason=NULL WHERE id = :id`,
    { id }
  )
  await logActivity(req, 'productRequest.approve', { requestId: id })
  return res.json({ id, status: 'APPROVED' })
})

adminRouter.post('/product-requests/:id/reject', async (req, res) => {
  const { id } = req.params
  const body = z.object({ reason: z.string().min(3) }).parse(req.body)
  const rows = await query<Array<{ id: string }>>(`SELECT id FROM product_requests WHERE id = :id LIMIT 1`, { id })
  if (!rows[0]) return res.status(404).json({ message: 'Request not found' })

  await query(
    `UPDATE product_requests SET status='REJECTED', rejected_reason=:reason WHERE id = :id`,
    { id, reason: body.reason }
  )
  await logActivity(req, 'productRequest.reject', { requestId: id, reason: body.reason })
  return res.json({ id, status: 'REJECTED' })
})

// ---- Orders search (admin)
// Lightweight search for admin dashboard use (order id, buyer email/phone, status, payment status).
adminRouter.get('/orders', async (req, res) => {
  const q = (req.query.q as string | undefined)?.trim()

  const rows = await query<
    Array<{
      id: string
      buyerId: string
      buyerEmail: string | null
      buyerPhone: string | null
      status: string
      paymentStatus: string
      totalAmount: number
      createdAt: Date
      itemsCount: number
    }>
  >(
    `
    SELECT
      o.id as id,
      o.buyer_id as buyerId,
      u.email as buyerEmail,
      u.phone as buyerPhone,
      o.status as status,
      o.payment_status as paymentStatus,
      o.total_amount as totalAmount,
      o.created_at as createdAt,
      (
        SELECT COUNT(*)
        FROM order_items it
        WHERE it.order_id = o.id
      ) as itemsCount
    FROM orders o
    JOIN users u ON u.id = o.buyer_id
    WHERE 1=1
      ${
        q
          ? `AND (
              o.id LIKE :q OR
              o.status LIKE :q OR
              o.payment_status LIKE :q OR
              u.email LIKE :q OR
              u.phone LIKE :q
            )`
          : ''
      }
    ORDER BY o.created_at DESC
    LIMIT 200
    `,
    q ? { q: `%${q}%` } : undefined
  )

  return res.json(rows)
})

// ---- Users management (admin)
adminRouter.get('/users', async (_req, res) => {
  const users = await query<
    Array<{ id: string; email: string | null; phone: string | null; role: string; createdAt: Date; updatedAt: Date }>
  >(
    `
    SELECT
      id,
      email,
      phone,
      role,
      created_at as createdAt,
      updated_at as updatedAt
    FROM users
    ORDER BY created_at DESC
    LIMIT 200
    `
  )
  return res.json(users)
})

adminRouter.post('/users', async (req, res) => {
  const body = z
    .object({
      email: z.string().email().optional(),
      phone: z.string().min(8).optional(),
      password: z.string().min(6),
      role: z.enum(['BUYER', 'SELLER']),
      // for seller only
      storeName: z.string().min(2).optional(),
      city: z.string().optional(),
      address: z.string().optional(),
      gstOrId: z.string().optional(),
      bankInfo: z.string().optional(),
      sellerStatus: z.enum(['PENDING', 'APPROVED', 'REJECTED', 'SUSPENDED']).optional(),
    })
    .parse(req.body)

  if (!body.email && !body.phone) return res.status(400).json({ message: 'Email or phone required' })

  const userId = ulid()
  const passwordHash = await bcrypt.hash(body.password, 10)

  await query(
    `INSERT INTO users (id, email, phone, password_hash, role) VALUES (:id, :email, :phone, :passwordHash, :role)`,
    {
      id: userId,
      email: body.email ?? null,
      phone: body.phone ?? null,
      passwordHash,
      role: body.role,
    }
  )

  if (body.role === 'SELLER') {
    if (!body.storeName) return res.status(400).json({ message: 'storeName is required for SELLER' })
    await query(
      `
      INSERT INTO seller_profiles (id, user_id, store_name, address, city, gst_or_id, bank_info, status)
      VALUES (:id, :userId, :storeName, :address, :city, :gstOrId, :bankInfo, :status)
      `,
      {
        id: ulid(),
        userId,
        storeName: body.storeName,
        address: body.address ?? null,
        city: body.city ?? null,
        gstOrId: body.gstOrId ?? null,
        bankInfo: body.bankInfo ?? null,
        status: body.sellerStatus ?? 'PENDING',
      }
    )
  }

  await logActivity(req, 'admin.user.create', { userId, role: body.role })
  return res.json({ id: userId })
})

adminRouter.put('/users/:id', async (req, res) => {
  const { id } = req.params
  const body = z
    .object({
      email: z.string().email().nullable().optional(),
      phone: z.string().min(8).nullable().optional(),
      password: z.string().min(6).optional(),
      // seller-only optional updates
      storeName: z.string().min(2).optional(),
      city: z.string().optional(),
      address: z.string().optional(),
      gstOrId: z.string().optional(),
      bankInfo: z.string().optional(),
    })
    .parse(req.body)

  const rows = await query<Array<{ id: string; role: string }>>(`SELECT id, role FROM users WHERE id = :id LIMIT 1`, {
    id,
  })
  const u = rows[0]
  if (!u) return res.status(404).json({ message: 'User not found' })
  if (u.role === 'ADMIN') return res.status(403).json({ message: 'Admin users cannot be edited here' })

  // Prevent locking yourself out accidentally
  if (id === req.auth!.sub) return res.status(403).json({ message: 'You cannot edit your own account here' })

  const update: Record<string, any> = { id }
  const sets: string[] = []
  if (body.email !== undefined) {
    sets.push('email = :email')
    update.email = body.email
  }
  if (body.phone !== undefined) {
    sets.push('phone = :phone')
    update.phone = body.phone
  }
  if (body.password) {
    sets.push('password_hash = :passwordHash')
    update.passwordHash = await bcrypt.hash(body.password, 10)
  }
  if (sets.length) {
    await query(`UPDATE users SET ${sets.join(', ')} WHERE id = :id`, update)
  }

  // If the user is a seller, allow updating seller profile details too
  if (u.role === 'SELLER') {
    const sellerRows = await query<Array<{ id: string }>>(`SELECT id FROM seller_profiles WHERE user_id = :id LIMIT 1`, { id })
    const seller = sellerRows[0]
    if (seller) {
      const sellerUpdate: Record<string, any> = { id: seller.id }
      const sellerSets: string[] = []
      if (body.storeName !== undefined) {
        sellerSets.push('store_name = :storeName')
        sellerUpdate.storeName = body.storeName
      }
      if (body.city !== undefined) {
        sellerSets.push('city = :city')
        sellerUpdate.city = body.city ?? null
      }
      if (body.address !== undefined) {
        sellerSets.push('address = :address')
        sellerUpdate.address = body.address ?? null
      }
      if (body.gstOrId !== undefined) {
        sellerSets.push('gst_or_id = :gstOrId')
        sellerUpdate.gstOrId = body.gstOrId ?? null
      }
      if (body.bankInfo !== undefined) {
        sellerSets.push('bank_info = :bankInfo')
        sellerUpdate.bankInfo = body.bankInfo ?? null
      }
      if (sellerSets.length) {
        await query(`UPDATE seller_profiles SET ${sellerSets.join(', ')} WHERE id = :id`, sellerUpdate)
      }
    }
  }

  await logActivity(req, 'admin.user.update', { userId: id })
  return res.json({ id })
})

adminRouter.delete('/users/:id', async (req, res) => {
  const { id } = req.params

  if (id === req.auth!.sub) return res.status(403).json({ message: 'You cannot delete your own account' })

  const rows = await query<Array<{ id: string; role: string }>>(`SELECT id, role FROM users WHERE id = :id LIMIT 1`, {
    id,
  })
  const u = rows[0]
  if (!u) return res.status(404).json({ message: 'User not found' })
  if (u.role === 'ADMIN') return res.status(403).json({ message: 'Admin users cannot be deleted' })

  await query(`DELETE FROM users WHERE id = :id`, { id })
  await logActivity(req, 'admin.user.delete', { userId: id })
  return res.json({ id })
})

// ---- Products management (admin)
function serializeProduct(p: any) {
  return {
    id: p.id,
    sellerId: p.sellerId,
    sellerName: p.sellerName,
    type: p.type,
    name: p.name,
    slug: p.slug,
    description: p.description,
    price: p.price,
    stockQty: p.stockQty,
    isActive: Boolean(p.isActive),
    tags: p.tags ?? [],
    plantInfo: p.plantInfo ?? null,
    images: p.images ?? [],
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
  }
}

const productUpsertSchema = z.object({
  sellerId: z.string().min(1),
  type: z.enum(['PLANT', 'PRODUCT']),
  name: z.string().min(2),
  slug: z.string().min(2),
  description: z.string().optional(),
  price: z.number().int().min(1),
  stockQty: z.number().int().min(0).default(0),
  isActive: z.boolean().default(true),
  tags: z.array(z.string()).optional(),
  plantInfo: z.any().optional(),
  images: z.array(z.string().url()).optional(),
})

const productUpdateSchema = productUpsertSchema.omit({ sellerId: true })

adminRouter.get('/products', async (req, res) => {
  const q = (req.query.q as string | undefined)?.trim()
  const rows = await query<
    Array<{
      id: string
      sellerId: string
      sellerName: string
      type: 'PLANT' | 'PRODUCT'
      name: string
      slug: string
      description: string | null
      price: number
      stockQty: number
      isActive: number
      tagsJson: any
      createdAt: Date
      updatedAt: Date
      firstImageUrl: string | null
    }>
  >(
    `
    SELECT
      p.id as id,
      p.seller_id as sellerId,
      sp.store_name as sellerName,
      p.type as type,
      p.name as name,
      p.slug as slug,
      p.description as description,
      p.price as price,
      p.stock_qty as stockQty,
      p.is_active as isActive,
      p.tags_json as tagsJson,
      p.created_at as createdAt,
      p.updated_at as updatedAt,
      (
        SELECT url
        FROM product_images pi
        WHERE pi.product_id = p.id
        ORDER BY pi.sort_order ASC
        LIMIT 1
      ) as firstImageUrl
    FROM products p
    JOIN seller_profiles sp ON sp.id = p.seller_id
    ${q ? 'WHERE (p.name LIKE :q OR p.description LIKE :q OR p.slug LIKE :q OR sp.store_name LIKE :q)' : ''}
    ORDER BY p.created_at DESC
    LIMIT 200
    `,
    q ? { q: `%${q}%` } : undefined
  )

  return res.json(
    rows.map((p) =>
      serializeProduct({
        ...p,
        tags: safeJsonParse<string[]>(p.tagsJson) ?? [],
        images: p.firstImageUrl ? [p.firstImageUrl] : [],
      })
    )
  )
})

adminRouter.get('/products/:id', async (req, res) => {
  const { id } = req.params
  const rows = await query<
    Array<{
      id: string
      sellerId: string
      sellerName: string
      type: 'PLANT' | 'PRODUCT'
      name: string
      slug: string
      description: string | null
      price: number
      stockQty: number
      isActive: number
      tagsJson: any
      plantInfoJson: any
      createdAt: Date
      updatedAt: Date
    }>
  >(
    `
    SELECT
      p.id as id,
      p.seller_id as sellerId,
      sp.store_name as sellerName,
      p.type as type,
      p.name as name,
      p.slug as slug,
      p.description as description,
      p.price as price,
      p.stock_qty as stockQty,
      p.is_active as isActive,
      p.tags_json as tagsJson,
      p.plant_info_json as plantInfoJson,
      p.created_at as createdAt,
      p.updated_at as updatedAt
    FROM products p
    JOIN seller_profiles sp ON sp.id = p.seller_id
    WHERE p.id = :id
    LIMIT 1
    `,
    { id }
  )
  const p = rows[0]
  if (!p) return res.status(404).json({ message: 'Product not found' })

  const images = await query<Array<{ url: string }>>(
    `SELECT url FROM product_images WHERE product_id = :id ORDER BY sort_order ASC`,
    { id }
  )

  return res.json(
    serializeProduct({
      ...p,
      tags: safeJsonParse<string[]>(p.tagsJson) ?? [],
      plantInfo: safeJsonParse<any>(p.plantInfoJson),
      images: images.map((x) => x.url),
    })
  )
})

adminRouter.post('/products', async (req, res) => {
  const body = productUpsertSchema.parse(req.body)

  const sellers = await query<Array<{ id: string }>>(`SELECT id FROM seller_profiles WHERE id = :id LIMIT 1`, {
    id: body.sellerId,
  })
  if (!sellers[0]) return res.status(400).json({ message: 'Invalid sellerId' })

  const productId = ulid()
  try {
    await withTx(async (conn) => {
      await conn.query(
        `
        INSERT INTO products (
          id, seller_id, type, name, slug, description, price, stock_qty, is_active, tags_json, plant_info_json
        ) VALUES (
          :id, :sellerId, :type, :name, :slug, :description, :price, :stockQty, :isActive, :tagsJson, :plantInfoJson
        )
        `,
        {
          id: productId,
          sellerId: body.sellerId,
          type: body.type,
          name: body.name,
          slug: body.slug,
          description: body.description ?? null,
          price: body.price,
          stockQty: body.stockQty,
          isActive: body.isActive ? 1 : 0,
          tagsJson: body.tags ? JSON.stringify(body.tags) : null,
          plantInfoJson: body.plantInfo ? JSON.stringify(body.plantInfo) : null,
        }
      )

      if (body.images?.length) {
        for (let i = 0; i < body.images.length; i++) {
          await conn.query(
            `INSERT INTO product_images (id, product_id, url, sort_order) VALUES (:id, :productId, :url, :sort)`,
            { id: ulid(), productId, url: body.images[i], sort: i }
          )
        }
      }
    })
  } catch (e: any) {
    if (e?.code === 'ER_DUP_ENTRY' || e?.errno === 1062) {
      return res.status(400).json({ message: 'Slug already exists' })
    }
    throw e
  }

  await logActivity(req, 'admin.product.create', { productId, sellerId: body.sellerId })
  return res.json({ id: productId })
})

adminRouter.put('/products/:id', async (req, res) => {
  const { id } = req.params
  const body = productUpdateSchema.parse(req.body)

  const rows = await query<Array<{ id: string }>>(`SELECT id FROM products WHERE id = :id LIMIT 1`, { id })
  if (!rows[0]) return res.status(404).json({ message: 'Product not found' })

  try {
    await withTx(async (conn) => {
      await conn.query(
        `
        UPDATE products
        SET
          type = :type,
          name = :name,
          slug = :slug,
          description = :description,
          price = :price,
          stock_qty = :stockQty,
          is_active = :isActive,
          tags_json = :tagsJson,
          plant_info_json = :plantInfoJson
        WHERE id = :id
        `,
        {
          id,
          type: body.type,
          name: body.name,
          slug: body.slug,
          description: body.description ?? null,
          price: body.price,
          stockQty: body.stockQty,
          isActive: body.isActive ? 1 : 0,
          tagsJson: body.tags ? JSON.stringify(body.tags) : null,
          plantInfoJson: body.plantInfo ? JSON.stringify(body.plantInfo) : null,
        }
      )

      // Replace images
      await conn.query(`DELETE FROM product_images WHERE product_id = :id`, { id })
      if (body.images?.length) {
        for (let i = 0; i < body.images.length; i++) {
          await conn.query(
            `INSERT INTO product_images (id, product_id, url, sort_order) VALUES (:id, :productId, :url, :sort)`,
            { id: ulid(), productId: id, url: body.images[i], sort: i }
          )
        }
      }
    })
  } catch (e: any) {
    if (e?.code === 'ER_DUP_ENTRY' || e?.errno === 1062) {
      return res.status(400).json({ message: 'Slug already exists' })
    }
    throw e
  }

  await logActivity(req, 'admin.product.update', { productId: id })
  return res.json({ id })
})

adminRouter.delete('/products/:id', async (req, res) => {
  const { id } = req.params
  const rows = await query<Array<{ id: string }>>(`SELECT id FROM products WHERE id = :id LIMIT 1`, { id })
  if (!rows[0]) return res.status(404).json({ message: 'Product not found' })

  try {
    await query(`DELETE FROM products WHERE id = :id`, { id })
  } catch (e: any) {
    if (e?.code === 'ER_ROW_IS_REFERENCED_2' || e?.errno === 1451) {
      return res.status(400).json({ message: 'Cannot delete product: it is referenced by existing cart or order items' })
    }
    throw e
  }

  await logActivity(req, 'admin.product.delete', { productId: id })
  return res.json({ id })
})

// ---- Activity logs (admin)
adminRouter.get('/activity-logs', async (req, res) => {
  const limitRaw = req.query.limit as string | undefined
  const limit = Math.max(1, Math.min(200, Number(limitRaw ?? '100') || 100))

  const rows = await query<
    Array<{
      id: string
      actorId: string | null
      actorEmail: string | null
      actorRole: string | null
      action: string
      ip: string | null
      userAgent: string | null
      metaJson: any
      createdAt: Date
    }>
  >(
    `
    SELECT
      al.id as id,
      al.actor_id as actorId,
      u.email as actorEmail,
      u.role as actorRole,
      al.action as action,
      al.ip as ip,
      al.user_agent as userAgent,
      al.meta_json as metaJson,
      al.created_at as createdAt
    FROM activity_logs al
    LEFT JOIN users u ON u.id = al.actor_id
    ORDER BY al.created_at DESC
    LIMIT ${limit}
    `
  )

  return res.json(
    rows.map((r) => ({
      id: r.id,
      actorId: r.actorId,
      actorEmail: r.actorEmail,
      actorRole: r.actorRole,
      action: r.action,
      ip: r.ip,
      userAgent: r.userAgent,
      meta: safeJsonParse<any>(r.metaJson),
      createdAt: r.createdAt,
    }))
  )
})
