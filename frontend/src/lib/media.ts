import { API_URL } from './api'

// Normalize image/media URLs stored in DB.
// - If backend returns relative paths like "/uploads/...", prefix with API_URL so images load from backend.
// - If it's already absolute (http/https), return as-is.
export function toMediaUrl(url: string | null | undefined): string | null {
  const v = (url ?? '').trim()
  if (!v) return null
  if (v.startsWith('http://') || v.startsWith('https://')) return v
  if (v.startsWith('/')) return `${API_URL}${v}`
  return v
}

