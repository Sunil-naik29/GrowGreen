import { Router } from 'express'
import { z } from 'zod'
import { requireAuth, requireRole } from '../middleware/auth'
import { logActivity } from '../lib/activity'
import { query, safeJsonParse, withTx } from '../lib/db'
import { env } from '../lib/env'
import { ulid } from 'ulid'
import multer from 'multer'
import path from 'path'
import fs from 'fs'

export const productsRouter = Router()

// -------- Uploads (seller/admin) --------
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

productsRouter.post('/upload-image', requireAuth, requireRole(['SELLER', 'ADMIN']), upload.single('file'), async (req, res) => {
  const f: any = (req as any).file
  if (!f) return res.status(400).json({ message: 'No file uploaded' })

  const rel = `/uploads/products/${f.filename}`
  const base = (env.SERVER_ORIGIN || '').replace(/\/+$/, '')
  const url = `${base}${rel}`
  return res.json({ url, path: rel })
})

function serializeProduct(p: any) {
  return {
    id: p.id,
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
  }
}

// Seller-only: list my products (for manage stock / edit)
productsRouter.get('/mine', requireAuth, requireRole(['SELLER']), async (req, res) => {
  const sellers = await query<Array<{ id: string; status: string }>>(
    `SELECT id, status FROM seller_profiles WHERE user_id = :userId LIMIT 1`,
    { userId: req.auth!.sub }
  )
  const seller = sellers[0]
  if (!seller) return res.status(403).json({ message: 'Seller profile not found' })
  if (seller.status !== 'APPROVED') return res.status(403).json({ message: `Seller not approved (${seller.status})` })

  const products = await query<
    Array<{
      id: string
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
    }>
  >(
    `
    SELECT
      p.id as id,
      p.type as type,
      p.name as name,
      p.slug as slug,
      p.description as description,
      p.price as price,
      p.stock_qty as stockQty,
      p.is_active as isActive,
      p.tags_json as tagsJson,
      p.plant_info_json as plantInfoJson,
      p.created_at as createdAt
    FROM products p
    WHERE p.seller_id = :sellerId
    ORDER BY p.created_at DESC
    LIMIT 200
    `,
    { sellerId: seller.id }
  )

  const ids = products.map((p) => p.id)
  const imagesByProduct: Record<string, string[]> = {}
  if (ids.length) {
    const params: Record<string, any> = {}
    const placeholders = ids.map((id, i) => {
      const k = `id${i}`
      params[k] = id
      return `:${k}`
    })

    const images = await query<Array<{ productId: string; url: string }>>(
      `
      SELECT product_id as productId, url
      FROM product_images
      WHERE product_id IN (${placeholders.join(',')})
      ORDER BY sort_order ASC
      `,
      params
    )
    for (const img of images) {
      if (!imagesByProduct[img.productId]) imagesByProduct[img.productId] = []
      imagesByProduct[img.productId]!.push(img.url)
    }
  }

  return res.json(
    products.map((p) =>
      serializeProduct({
        ...p,
        tags: safeJsonParse<string[]>(p.tagsJson) ?? [],
        plantInfo: safeJsonParse<any>(p.plantInfoJson),
        images: imagesByProduct[p.id] ?? [],
      })
    )
  )
})

productsRouter.get('/', async (req, res) => {
  const q = (req.query.q as string | undefined)?.trim()

  const products = await query<
    Array<{
      id: string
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
    }>
  >(
    `
    SELECT
      p.id as id,
      p.type as type,
      p.name as name,
      p.slug as slug,
      p.description as description,
      p.price as price,
      p.stock_qty as stockQty,
      p.is_active as isActive,
      p.tags_json as tagsJson,
      p.plant_info_json as plantInfoJson,
      p.created_at as createdAt
    FROM products p
    JOIN seller_profiles sp ON sp.id = p.seller_id
    WHERE p.is_active = 1
      AND sp.status = 'APPROVED'
      ${q ? 'AND (p.name LIKE :q OR p.description LIKE :q)' : ''}
    ORDER BY p.created_at DESC
    LIMIT 60
    `,
    q ? { q: `%${q}%` } : undefined
  )

  const ids = products.map((p) => p.id)
  const imagesByProduct: Record<string, string[]> = {}
  if (ids.length) {
    const params: Record<string, any> = {}
    const placeholders = ids.map((id, i) => {
      const k = `id${i}`
      params[k] = id
      return `:${k}`
    })

    const images = await query<Array<{ productId: string; url: string }>>(
      `
      SELECT product_id as productId, url
      FROM product_images
      WHERE product_id IN (${placeholders.join(',')})
      ORDER BY sort_order ASC
      `,
      params
    )
    for (const img of images) {
      if (!imagesByProduct[img.productId]) imagesByProduct[img.productId] = []
      imagesByProduct[img.productId]!.push(img.url)
    }
  }

  return res.json(
    products.map((p) =>
      serializeProduct({
        ...p,
        tags: safeJsonParse<string[]>(p.tagsJson) ?? [],
        plantInfo: safeJsonParse<any>(p.plantInfoJson),
        images: imagesByProduct[p.id] ?? [],
      })
    )
  )
})

productsRouter.get('/:slug', async (req, res) => {
  const { slug } = req.params
  const rows = await query<
    Array<{
      id: string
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
    }>
  >(
    `
    SELECT
      p.id as id,
      p.type as type,
      p.name as name,
      p.slug as slug,
      p.description as description,
      p.price as price,
      p.stock_qty as stockQty,
      p.is_active as isActive,
      p.tags_json as tagsJson,
      p.plant_info_json as plantInfoJson,
      p.created_at as createdAt
    FROM products p
    WHERE p.slug = :slug
    LIMIT 1
    `,
    { slug }
  )
  const product = rows[0]
  if (!product || !product.isActive) return res.status(404).json({ message: 'Not found' })

  const images = await query<Array<{ url: string }>>(
    `SELECT url FROM product_images WHERE product_id = :id ORDER BY sort_order ASC`,
    { id: product.id }
  )

  return res.json(
    serializeProduct({
      ...product,
      tags: safeJsonParse<string[]>(product.tagsJson) ?? [],
      plantInfo: safeJsonParse<any>(product.plantInfoJson),
      images: images.map((x) => x.url),
    })
  )
})

const upsertSchema = z.object({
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

const stockSchema = z.object({
  stockQty: z.number().int().min(0),
})

productsRouter.patch('/:id/stock', requireAuth, requireRole(['SELLER']), async (req, res) => {
  const body = stockSchema.parse(req.body)
  const { id } = req.params

  const sellers = await query<Array<{ id: string; status: string }>>(
    `SELECT id, status FROM seller_profiles WHERE user_id = :userId LIMIT 1`,
    { userId: req.auth!.sub }
  )
  const seller = sellers[0]
  if (!seller) return res.status(403).json({ message: 'Seller profile not found' })
  if (seller.status !== 'APPROVED') return res.status(403).json({ message: `Seller not approved (${seller.status})` })

  await query(
    `
    UPDATE products
    SET stock_qty = :stockQty
    WHERE id = :id AND seller_id = :sellerId
    `,
    { id, sellerId: seller.id, stockQty: body.stockQty }
  )

  // mysql2 returns OkPacket for UPDATE; query wrapper may return empty array, so check affected rows via follow-up read
  const p = await query<Array<{ id: string; stockQty: number }>>(
    `SELECT id, stock_qty as stockQty FROM products WHERE id = :id AND seller_id = :sellerId LIMIT 1`,
    { id, sellerId: seller.id }
  )
  if (!p[0]) return res.status(404).json({ message: 'Product not found' })

  await logActivity(req, 'product.stock.update', { productId: id, stockQty: body.stockQty })
  return res.json({ id, stockQty: p[0].stockQty })
})

productsRouter.post('/', requireAuth, requireRole(['SELLER', 'ADMIN']), async (req, res) => {
  const body = upsertSchema.parse(req.body)

  let sellerId: string | null = null
  if (req.auth?.role === 'SELLER') {
    const sellers = await query<Array<{ id: string; status: string }>>(
      `SELECT id, status FROM seller_profiles WHERE user_id = :userId LIMIT 1`,
      { userId: req.auth.sub }
    )
    const seller = sellers[0]
    if (!seller || seller.status !== 'APPROVED') return res.status(403).json({ message: 'Seller not approved' })
    sellerId = seller.id
  } else {
    // admin can create products under a specific seller later (not in this minimal endpoint)
    return res.status(400).json({ message: 'Admin product creation requires sellerId (not implemented here)' })
  }

  // Seller submissions require admin approval: always create as inactive.
  const isActive = 0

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
          sellerId,
          type: body.type,
          name: body.name,
          slug: body.slug,
          description: body.description ?? null,
          price: body.price,
          stockQty: body.stockQty,
          isActive,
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

  await logActivity(req, 'product.create', { productId, sellerId, isActive: false })

  return res.json(
    serializeProduct({
      id: productId,
      sellerId,
      type: body.type,
      name: body.name,
      slug: body.slug,
      description: body.description ?? null,
      price: body.price,
      stockQty: body.stockQty,
      isActive,
      tags: body.tags ?? [],
      plantInfo: body.plantInfo ?? null,
      images: body.images ?? [],
      createdAt: new Date(),
    })
  )
})
