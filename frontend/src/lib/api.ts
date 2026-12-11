import { useAuthStore } from '../stores/authStore'

export const API_URL = (import.meta as any).env?.VITE_API_URL || 'http://localhost:4000'

export type ApiError = {
  message: string
}

export async function apiFetch<T>(
  path: string,
  init?: RequestInit & { json?: any }
): Promise<T> {
  const token = useAuthStore.getState().token
  const headers: Record<string, string> = {
    ...(init?.headers as any),
  }

  if (init?.json !== undefined) {
    headers['Content-Type'] = 'application/json'
  }
  if (token) headers['Authorization'] = `Bearer ${token}`

  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers,
    body: init?.json !== undefined ? JSON.stringify(init.json) : init?.body,
  })

  const text = await res.text()
  const data = text ? JSON.parse(text) : null

  if (!res.ok) {
    const msg = (data && (data.message as string)) || `Request failed (${res.status})`
    throw new Error(msg)
  }

  return data as T
}

export async function apiUpload<T>(path: string, form: FormData): Promise<T> {
  const token = useAuthStore.getState().token
  const headers: Record<string, string> = {}
  if (token) headers['Authorization'] = `Bearer ${token}`

  const res = await fetch(`${API_URL}${path}`, {
    method: 'POST',
    headers,
    body: form,
  })

  const text = await res.text()
  const data = text ? JSON.parse(text) : null

  if (!res.ok) {
    const msg = (data && (data.message as string)) || `Request failed (${res.status})`
    throw new Error(msg)
  }

  return data as T
}
