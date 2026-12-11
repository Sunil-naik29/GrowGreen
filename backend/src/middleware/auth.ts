import type { NextFunction, Request, Response } from 'express'
import jwt from 'jsonwebtoken'
import { env } from '../lib/env'

export type JwtPayload = {
  sub: string
  role: 'ADMIN' | 'BUYER' | 'SELLER'
}

declare global {
  namespace Express {
    interface Request {
      auth?: JwtPayload
    }
  }
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const token = req.headers.authorization?.startsWith('Bearer ')
    ? req.headers.authorization.slice('Bearer '.length)
    : undefined
  if (!token) return res.status(401).json({ message: 'Unauthorized' })

  try {
    const payload = jwt.verify(token, env.JWT_SECRET) as JwtPayload
    req.auth = payload
    return next()
  } catch {
    return res.status(401).json({ message: 'Invalid token' })
  }
}

export function requireRole(roles: JwtPayload['role'][]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.auth) return res.status(401).json({ message: 'Unauthorized' })
    if (!roles.includes(req.auth.role)) return res.status(403).json({ message: 'Forbidden' })
    return next()
  }
}

