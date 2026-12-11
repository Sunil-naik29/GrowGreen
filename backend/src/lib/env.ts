import fs from 'fs'
import path from 'path'
import dotenv from 'dotenv'
import { z } from 'zod'

// Load .env robustly even if the backend is started from the monorepo root (cwd != backend/).
// Priority:
// 1) ENV_FILE (explicit override)
// 2) <cwd>/.env (default dotenv behavior)
// 3) backend/.env relative to this file (ts-node/dev)
// 4) backend/.env relative to compiled dist (production)
const candidateEnvFiles = [
  process.env.ENV_FILE,
  path.resolve(process.cwd(), '.env'),
  path.resolve(__dirname, '../../.env'),
  path.resolve(__dirname, '../../../.env'),
].filter(Boolean) as string[]

for (const p of Array.from(new Set(candidateEnvFiles))) {
  try {
    if (fs.existsSync(p)) dotenv.config({ path: p })
  } catch {
    // ignore
  }
}

const envSchema = z.object({
  PORT: z.coerce.number().default(4000),
  DATABASE_URL: z.string().min(1),
  JWT_SECRET: z.string().min(16),
  CLIENT_ORIGIN: z.string().default('http://localhost:5173'),
  // Public base URL of this backend (used to generate absolute URLs like uploaded images).
  // Set in .env to avoid relying on Host headers (which may be different behind proxies/dev servers).
  SERVER_ORIGIN: z.string().optional().default('http://localhost:4000'),
  RAZORPAY_KEY_ID: z.string().optional(),
  RAZORPAY_KEY_SECRET: z.string().optional(),
  // Buyer AI chat (OpenAI-compatible)
  OPENAI_API_KEY: z.string().optional(),
  OPENAI_BASE_URL: z.string().url().optional(), // e.g. https://api.openai.com
  OPENAI_MODEL: z.string().optional().default('gpt-4o-mini'),
  // Buyer AI chat (Gemini)
  GEMINI_API_KEY: z.string().optional(),
  GEMINI_MODEL: z.string().optional().default('gemini-1.5-flash'),
})

export const env = envSchema.parse(process.env)
