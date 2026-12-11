import type { Request } from 'express'
import { query } from './db'
import { ulid } from 'ulid'

export async function logActivity(req: Request, action: string, meta?: unknown) {
  try {
    await query(
      `
      INSERT INTO activity_logs (id, actor_id, action, ip, user_agent, meta_json)
      VALUES (:id, :actorId, :action, :ip, :userAgent, :metaJson)
      `,
      {
        id: ulid(),
        actorId: req.auth?.sub ?? null,
        action,
        ip: req.ip ?? null,
        userAgent: req.get('user-agent') ?? null,
        metaJson: meta ? JSON.stringify(meta) : null,
      }
    )
  } catch {
    // never block request due to log failure
  }
}
