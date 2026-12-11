import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import morgan from 'morgan'
import rateLimit from 'express-rate-limit'
import cookieParser from 'cookie-parser'
import path from 'path'
import fs from 'fs'
import { env } from './lib/env'
import { query } from './lib/db'
import { authRouter } from './routes/auth'
import { productsRouter } from './routes/products'
import { ordersRouter } from './routes/orders'
import { adminRouter } from './routes/admin'
import { blogsRouter } from './routes/blogs'
import { ticketsRouter } from './routes/tickets'
import { aiRouter } from './routes/ai'
import { productRequestsRouter } from './routes/productRequests'

const app = express()

app.set('trust proxy', 1)
// IMPORTANT:
// Images are served from /uploads (this backend origin), but the frontend typically runs on a different origin
// (e.g. http://localhost:5173). Helmet's default Cross-Origin-Resource-Policy is "same-origin", which prevents
// the browser from displaying these images cross-origin (they appear broken in the catalog).
// Allow cross-origin loading for static assets like product images.
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
)

// Static uploads (local file-based image hosting)
// Folder: backend/uploads (created automatically)
// Use a stable path relative to the backend folder (not process.cwd()),
// so it works whether you start the server from backend/ or from the repo root.
const BACKEND_ROOT = path.resolve(__dirname, '..')
const UPLOADS_DIR = path.join(BACKEND_ROOT, 'uploads')
try {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true })
} catch {
  // ignore
}
app.use('/uploads', express.static(UPLOADS_DIR))

app.use(
  cors({
    origin: env.CLIENT_ORIGIN,
    credentials: true,
  })
)
app.use(morgan('dev'))
app.use(express.json({ limit: '2mb' }))
app.use(cookieParser())
app.use(
  rateLimit({
    windowMs: 60_000,
    max: 180,
    standardHeaders: true,
    legacyHeaders: false,
  })
)

app.get('/api/health', async (_req, res) => {
  await query('SELECT 1 as ok')
  res.json({ ok: true })
})

app.use('/api/auth', authRouter)
app.use('/api/products', productsRouter)
app.use('/api/orders', ordersRouter)
app.use('/api/admin', adminRouter)
app.use('/api/product-requests', productRequestsRouter)
app.use('/api/blogs', blogsRouter)
app.use('/api/tickets', ticketsRouter)
app.use('/api/ai', aiRouter)

async function ensureProductRequestsTable() {
  // Creates table if missing (safe for fresh DBs). If your DB user lacks permissions, ignore.
  try {
    await query(`
      CREATE TABLE IF NOT EXISTS product_requests (
        id CHAR(26) NOT NULL,
        seller_id CHAR(26) NOT NULL,
        name VARCHAR(255) NOT NULL,
        details TEXT NOT NULL,
        qty INT NOT NULL,
        budget INT NULL,
        image_url VARCHAR(1000) NULL,
        status ENUM('PENDING','APPROVED','REJECTED') NOT NULL DEFAULT 'PENDING',
        rejected_reason TEXT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        INDEX idx_product_requests_seller (seller_id),
        INDEX idx_product_requests_status (status),
        INDEX idx_product_requests_created (created_at),
        CONSTRAINT fk_product_requests_seller FOREIGN KEY (seller_id) REFERENCES seller_profiles(id) ON DELETE CASCADE
      ) ENGINE=InnoDB;
    `)
  } catch (e) {
    console.warn('ensureProductRequestsTable failed:', (e as any)?.message ?? e)
  }
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  const status = err?.statusCode ?? 500
  const message = err?.message ?? 'Internal Server Error'
  if (status >= 500) console.error(err)
  res.status(status).json({ message })
})

ensureProductRequestsTable().finally(() => {
app.listen(env.PORT, () => {
  console.log(`GrowGreen API running on http://localhost:${env.PORT}`)
})
})
