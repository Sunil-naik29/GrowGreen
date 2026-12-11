import mysql from 'mysql2/promise'
import { env } from './env'

function parseMysqlUrl(databaseUrl: string) {
  // Supports: mysql://user:pass@host:3306/dbname
  const url = new URL(databaseUrl)
  if (url.protocol !== 'mysql:') throw new Error('DATABASE_URL must start with mysql://')

  const user = decodeURIComponent(url.username || '')
  const password = decodeURIComponent(url.password || '')
  const host = url.hostname || 'localhost'
  const port = url.port ? Number(url.port) : 3306
  const database = url.pathname?.replace(/^\//, '') || ''

  return { host, port, user, password, database }
}

const cfg = parseMysqlUrl(env.DATABASE_URL)

export const pool = mysql.createPool({
  host: cfg.host,
  port: cfg.port,
  user: cfg.user,
  password: cfg.password,
  database: cfg.database,
  connectionLimit: 10,
  namedPlaceholders: true,
  decimalNumbers: true,
})

export async function query<T = any>(sql: string, params?: Record<string, any>) {
  const [rows] = await pool.query(sql, params)
  return rows as T
}

export async function withTx<T>(fn: (conn: mysql.PoolConnection) => Promise<T>) {
  const conn = await pool.getConnection()
  try {
    await conn.beginTransaction()
    const result = await fn(conn)
    await conn.commit()
    return result
  } catch (e) {
    await conn.rollback()
    throw e
  } finally {
    conn.release()
  }
}

export function safeJsonParse<T>(v: any): T | null {
  if (v === null || v === undefined) return null
  if (typeof v === 'object') return v as T
  if (typeof v !== 'string') return null
  try {
    return JSON.parse(v) as T
  } catch {
    return null
  }
}

