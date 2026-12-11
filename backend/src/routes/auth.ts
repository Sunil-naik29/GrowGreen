import { Router } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { z } from 'zod'
import { env } from '../lib/env'
import { logActivity } from '../lib/activity'
import { query, withTx } from '../lib/db'
import { ulid } from 'ulid'

export const authRouter = Router()

const registerBuyerSchema = z.object({
  email: z.string().email().optional(),
  phone: z.string().min(8).optional(),
  password: z.string().min(6).optional(),
  fullName: z.string().min(2).optional(),
})

authRouter.post('/register', async (req, res) => {
  const body = registerBuyerSchema.parse(req.body)
  if (!body.email && !body.phone) return res.status(400).json({ message: 'Email or phone required' })
  if (!body.password) return res.status(400).json({ message: 'Password required (OTP login can be added later)' })

  const passwordHash = await bcrypt.hash(body.password, 10)
  const id = ulid()
  await query(
    `
    INSERT INTO users (id, email, phone, password_hash, role)
    VALUES (:id, :email, :phone, :passwordHash, 'BUYER')
    `,
    {
      id,
      email: body.email ?? null,
      phone: body.phone ?? null,
      passwordHash,
    }
  )

  await logActivity(req, 'auth.register', { role: 'BUYER' })
  return res.json({ id })
})

const registerSellerSchema = registerBuyerSchema.extend({
  storeName: z.string().min(2),
  city: z.string().min(2).optional(),
  address: z.string().min(3).optional(),
  gstOrId: z.string().optional(),
  bankInfo: z.string().optional(),
})

authRouter.post('/register-seller', async (req, res) => {
  const body = registerSellerSchema.parse(req.body)
  if (!body.email && !body.phone) return res.status(400).json({ message: 'Email or phone required' })
  if (!body.password) return res.status(400).json({ message: 'Password required (OTP login can be added later)' })

  const passwordHash = await bcrypt.hash(body.password, 10)
  const emailOrPhone = body.email ?? body.phone!

  // If user already exists (common case for REJECTED sellers), allow resubmission.
  const existing = await query<
    Array<{ id: string; role: 'ADMIN' | 'BUYER' | 'SELLER'; sellerStatus: string | null }>
  >(
    `
    SELECT u.id as id, u.role as role, sp.status as sellerStatus
    FROM users u
    LEFT JOIN seller_profiles sp ON sp.user_id = u.id
    WHERE u.email = :v OR u.phone = :v
    LIMIT 1
    `,
    { v: emailOrPhone }
  )

  const ex = existing[0]

  // Case A: Fresh seller registration (no existing user)
  if (!ex) {
    const userId = ulid()
    const sellerProfileId = ulid()
    await withTx(async (conn) => {
      await conn.query(
        `
        INSERT INTO users (id, email, phone, password_hash, role)
        VALUES (:id, :email, :phone, :passwordHash, 'SELLER')
        `,
        {
          id: userId,
          email: body.email ?? null,
          phone: body.phone ?? null,
          passwordHash,
        }
      )

      await conn.query(
        `
        INSERT INTO seller_profiles (id, user_id, store_name, description, address, city, gst_or_id, bank_info, status)
        VALUES (:id, :userId, :storeName, :description, :address, :city, :gstOrId, :bankInfo, 'PENDING')
        `,
        {
          id: sellerProfileId,
          userId,
          storeName: body.storeName,
          description: null,
          address: body.address ?? null,
          city: body.city ?? null,
          gstOrId: body.gstOrId ?? null,
          bankInfo: body.bankInfo ?? null,
        }
      )
    })
    await logActivity(req, 'auth.register', { role: 'SELLER' })
    return res.json({ id: userId, sellerProfileId, sellerStatus: 'PENDING' })
  }

  // Case B: Existing user with same email/phone
  if (ex.role !== 'SELLER') {
    return res.status(409).json({ message: 'This email/phone is already registered as a buyer/admin.' })
  }

  if (ex.sellerStatus === 'APPROVED') {
    return res.status(409).json({ message: 'Seller already approved. Please login.' })
  }
  if (ex.sellerStatus === 'PENDING') {
    return res.status(409).json({ message: 'Seller request already submitted (pending approval).' })
  }
  if (ex.sellerStatus === 'SUSPENDED') {
    return res.status(403).json({ message: 'Seller account is suspended. Please contact support.' })
  }

  // REJECTED (or missing seller profile): allow re-submit with same email/phone
  await withTx(async (conn) => {
    // update password to the newly provided one (so seller can retry with a known password later)
    await conn.query(`UPDATE users SET password_hash = :passwordHash WHERE id = :id`, {
      id: ex.id,
      passwordHash,
    })

    const spRows = await conn.query(`SELECT id FROM seller_profiles WHERE user_id = :userId LIMIT 1`, { userId: ex.id })
    const sp = (spRows as any[])[0]
    if (!sp) {
      // create missing seller profile
      await conn.query(
        `
        INSERT INTO seller_profiles (id, user_id, store_name, description, address, city, gst_or_id, bank_info, status)
        VALUES (:id, :userId, :storeName, :description, :address, :city, :gstOrId, :bankInfo, 'PENDING')
        `,
        {
          id: ulid(),
          userId: ex.id,
          storeName: body.storeName,
          description: null,
          address: body.address ?? null,
          city: body.city ?? null,
          gstOrId: body.gstOrId ?? null,
          bankInfo: body.bankInfo ?? null,
        }
      )
    } else {
      await conn.query(
        `
        UPDATE seller_profiles
        SET
          store_name = :storeName,
          address = :address,
          city = :city,
          gst_or_id = :gstOrId,
          bank_info = :bankInfo,
          status = 'PENDING',
          rejected_reason = NULL
        WHERE user_id = :userId
        `,
        {
          userId: ex.id,
          storeName: body.storeName,
          address: body.address ?? null,
          city: body.city ?? null,
          gstOrId: body.gstOrId ?? null,
          bankInfo: body.bankInfo ?? null,
        }
      )
    }
  })

  await logActivity(req, 'auth.register', { role: 'SELLER', resubmitted: true })

  const rows = await query<Array<{ id: string; status: string }>>(
    `SELECT id, status FROM seller_profiles WHERE user_id = :userId LIMIT 1`,
    { userId: ex.id }
  )
  const sp = rows[0]
  return res.json({ id: ex.id, sellerProfileId: sp?.id, sellerStatus: sp?.status ?? 'PENDING' })
})

const loginSchema = z.object({
  emailOrPhone: z.string().min(3),
  password: z.string().min(6),
})

authRouter.post('/login', async (req, res) => {
  const body = loginSchema.parse(req.body)

  const rows = await query<
    Array<{
      id: string
      passwordHash: string | null
      role: 'ADMIN' | 'BUYER' | 'SELLER'
      sellerStatus: string | null
    }>
  >(
    `
    SELECT
      u.id as id,
      u.password_hash as passwordHash,
      u.role as role,
      sp.status as sellerStatus
    FROM users u
    LEFT JOIN seller_profiles sp ON sp.user_id = u.id
    WHERE u.email = :v OR u.phone = :v
    LIMIT 1
    `,
    { v: body.emailOrPhone }
  )
  const user = rows[0]
  if (!user || !user.passwordHash) return res.status(401).json({ message: 'Invalid credentials' })

  const ok = await bcrypt.compare(body.password, user.passwordHash)
  if (!ok) return res.status(401).json({ message: 'Invalid credentials' })

  if (user.role === 'SELLER' && user.sellerStatus !== 'APPROVED') {
    return res.status(403).json({ message: `Seller not approved (${user.sellerStatus})` })
  }

  const token = jwt.sign({ sub: user.id, role: user.role }, env.JWT_SECRET, { expiresIn: '7d' })
  await logActivity(req, 'auth.login', { role: user.role })
  return res.json({ token, role: user.role })
})

// OTP endpoints (V1 placeholder; integrate SMS provider later)
authRouter.post('/otp/request', async (_req, res) => {
  return res.json({ message: 'OTP request stub (integrate SMS provider later)' })
})

authRouter.post('/otp/verify', async (_req, res) => {
  return res.status(501).json({ message: 'OTP verify not implemented yet' })
})
