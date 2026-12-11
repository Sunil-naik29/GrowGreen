import { Edit3, RefreshCw, Search, Trash2, UserPlus, Users } from 'lucide-react'
import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import Button from '../../../components/ui/Button'
import { Card, CardContent } from '../../../components/ui/Card'
import Input from '../../../components/ui/Input'
import { apiFetch } from '../../../lib/api'

type UserRow = {
  id: string
  email: string | null
  phone: string | null
  role: 'ADMIN' | 'BUYER' | 'SELLER'
  createdAt: string
  updatedAt: string
}

export default function AdminUsersPage() {
  const [loading, setLoading] = useState(false)
  const [users, setUsers] = useState<UserRow[]>([])
  const [q, setQ] = useState('')

  // create user form
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('Password123!')
  const [role, setRole] = useState<'BUYER' | 'SELLER'>('BUYER')
  const [storeName, setStoreName] = useState('')

  // edit user form
  const [editing, setEditing] = useState<UserRow | null>(null)
  const [editEmail, setEditEmail] = useState<string>('')
  const [editPhone, setEditPhone] = useState<string>('')
  const [editPassword, setEditPassword] = useState<string>('')

  async function load() {
    setLoading(true)
    try {
      const r = await apiFetch<UserRow[]>('/api/admin/users')
      setUsers(Array.isArray(r) ? r : [])
    } catch (e: any) {
      toast.error(e?.message ?? 'Failed to load users')
    } finally {
      setLoading(false)
    }
  }

  async function createUser() {
    try {
      const r = await apiFetch<{ id: string }>('/api/admin/users', {
        method: 'POST',
        json: {
          email: email || undefined,
          phone: phone || undefined,
          password,
          role,
          ...(role === 'SELLER' ? { storeName } : {}),
        },
      })
      toast.success(`Created user: ${r.id}`)
      setEmail('')
      setPhone('')
      if (role === 'SELLER') setStoreName('')
      await load()
    } catch (e: any) {
      toast.error(e?.message ?? 'Failed to create user')
    }
  }

  function openEdit(u: UserRow) {
    if (u.role === 'ADMIN') {
      toast.error('Admin users cannot be edited here')
      return
    }
    setEditing(u)
    setEditEmail(u.email ?? '')
    setEditPhone(u.phone ?? '')
    setEditPassword('')
  }

  async function saveEdit() {
    if (!editing) return
    try {
      await apiFetch(`/api/admin/users/${editing.id}`, {
        method: 'PUT',
        json: {
          email: editEmail.trim() ? editEmail.trim() : null,
          phone: editPhone.trim() ? editPhone.trim() : null,
          ...(editPassword.trim() ? { password: editPassword.trim() } : {}),
        },
      })
      toast.success('User updated')
      setEditing(null)
      setEditPassword('')
      await load()
    } catch (e: any) {
      toast.error(e?.message ?? 'Failed to update user')
    }
  }

  async function deleteUser(u: UserRow) {
    if (u.role === 'ADMIN') return toast.error('Admin users cannot be deleted')
    const ok = window.confirm(
      `Delete user ${u.email ?? u.phone ?? u.id}?\n\nThis may also delete related seller profile/products/orders depending on database relations.`
    )
    if (!ok) return
    try {
      await apiFetch(`/api/admin/users/${u.id}`, { method: 'DELETE' })
      toast.success('User deleted')
      await load()
    } catch (e: any) {
      toast.error(e?.message ?? 'Failed to delete user')
    }
  }

  useEffect(() => {
    load()
  }, [])

  const qq = q.trim().toLowerCase()
  const filtered = users.filter((u) => {
    if (!qq) return true
    return `${u.email ?? ''} ${u.phone ?? ''} ${u.role} ${u.id}`.toLowerCase().includes(qq)
  })

  return (
    <div className="grid gap-6">
      <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="text-2xl font-semibold">Users</div>
          <div className="mt-1 text-sm text-white/60">Create users and review roles (admin-only).</div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={load} disabled={loading}>
            <RefreshCw className="h-4 w-4" /> Refresh
          </Button>
        </div>
      </div>

      <Card>
        <CardContent className="pt-5">
          <div className="flex items-center justify-between">
            <div className="text-sm font-semibold flex items-center gap-2">
              <UserPlus className="h-4 w-4 text-neon-cyan" /> Create new user
            </div>
          </div>

          <div className="mt-4 grid gap-3 md:grid-cols-2">
            <Input placeholder="Email (optional)" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            <Input placeholder="Phone (optional)" value={phone} onChange={(e) => setPhone(e.target.value)} />
            <Input placeholder="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />

            <div className="grid grid-cols-2 gap-2 md:col-span-2">
              {(['BUYER', 'SELLER'] as const).map((r) => (
                <button
                  key={r}
                  onClick={() => setRole(r)}
                  className={`rounded-xl border px-3 py-2 text-sm transition-all ${
                    role === r
                      ? 'border-neon-cyan/30 bg-neon-cyan/10 text-white shadow-neon'
                      : 'border-white/10 bg-white/4 text-white/70 hover:bg-white/6'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>

            {role === 'SELLER' && (
              <Input
                className="md:col-span-2"
                placeholder="Store name (required for SELLER)"
                value={storeName}
                onChange={(e) => setStoreName(e.target.value)}
              />
            )}
          </div>

          <Button className="mt-4" onClick={createUser}>
            Create user
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-5">
          <div className="flex items-center justify-between">
            <div className="text-sm font-semibold flex items-center gap-2">
              <Users className="h-4 w-4 text-neon-green" /> User list
            </div>
            <div className="text-xs text-white/55">{loading ? 'Loading…' : `${filtered.length} users`}</div>
          </div>

          <div className="mt-3">
            <div className="relative max-w-lg">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/45" />
              <Input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search email, phone, role..."
                className="pl-9"
              />
            </div>
          </div>

          <div className="mt-4 grid gap-2">
            {filtered.length === 0 && <div className="text-sm text-white/60">No users found</div>}
            {filtered.map((u) => (
              <div
                key={u.id}
                className="flex flex-col gap-2 rounded-2xl border border-white/10 bg-bg-900/50 p-4 md:flex-row md:items-center md:justify-between"
              >
                <div className="min-w-0">
                  <div className="text-sm font-semibold">{u.email ?? u.phone ?? '—'}</div>
                  <div className="mt-1 text-xs text-white/55">
                    {u.role} • {u.id.slice(0, 8)}… • created {new Date(u.createdAt).toLocaleDateString()}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" onClick={() => openEdit(u)} disabled={u.role === 'ADMIN'}>
                    <Edit3 className="h-4 w-4" /> Edit
                  </Button>
                  <Button size="sm" onClick={() => deleteUser(u)} disabled={u.role === 'ADMIN'}>
                    <Trash2 className="h-4 w-4" /> Delete
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {editing && (
        <Card>
          <CardContent className="pt-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-sm font-semibold">Edit user</div>
                <div className="mt-1 text-xs text-white/55">{editing.email ?? editing.phone ?? editing.id}</div>
              </div>
              <Button
                variant="outline"
                onClick={() => {
                  setEditing(null)
                  setEditPassword('')
                }}
              >
                Close
              </Button>
            </div>

            <div className="mt-4 grid gap-3 md:grid-cols-2">
              <Input placeholder="Email (blank to clear)" value={editEmail} onChange={(e) => setEditEmail(e.target.value)} />
              <Input placeholder="Phone (blank to clear)" value={editPhone} onChange={(e) => setEditPhone(e.target.value)} />
              <Input
                className="md:col-span-2"
                placeholder="New password (optional)"
                type="password"
                value={editPassword}
                onChange={(e) => setEditPassword(e.target.value)}
              />
            </div>

            <Button className="mt-4" onClick={saveEdit}>
              Save changes
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
