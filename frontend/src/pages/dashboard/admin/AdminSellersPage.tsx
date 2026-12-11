import { RefreshCw, Search, Star, Store, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import Button from '../../../components/ui/Button'
import { Card, CardContent } from '../../../components/ui/Card'
import Input from '../../../components/ui/Input'
import { apiFetch } from '../../../lib/api'

type Status = 'PENDING' | 'APPROVED' | 'REJECTED' | 'SUSPENDED'

type SellerRow = {
  id: string
  userId: string
  storeName: string
  status: Status
  city: string | null
  createdAt: string
  email: string | null
  phone: string | null
  isBestSeller: boolean
}

export default function AdminSellersPage() {
  const [status, setStatus] = useState<Status | 'ALL'>('APPROVED')
  const [loading, setLoading] = useState(false)
  const [items, setItems] = useState<SellerRow[]>([])
  const [q, setQ] = useState('')

  async function load() {
    setLoading(true)
    try {
      const qs = status === 'ALL' ? '' : `?status=${status}`
      const r = await apiFetch<SellerRow[]>(`/api/admin/sellers${qs}`)
      setItems(Array.isArray(r) ? r : [])
    } catch (e: any) {
      toast.error(e?.message ?? 'Failed to load sellers')
    } finally {
      setLoading(false)
    }
  }

  async function toggleBestSeller(sellerId: string, current: boolean) {
    try {
      await apiFetch(`/api/admin/sellers/${sellerId}/best-seller`, {
        method: 'POST',
        json: { isBestSeller: !current },
      })
      setItems((prev) => prev.map((s) => (s.id === sellerId ? { ...s, isBestSeller: !current } : s)))
      toast.success(!current ? 'Marked as best seller' : 'Removed best seller')
    } catch (e: any) {
      toast.error(e?.message ?? 'Failed to update')
    }
  }

  async function deleteSeller(sellerId: string, storeName: string) {
    const ok = window.confirm(`Delete seller "${storeName}"?\n\nThis will delete the seller account and may remove their products.`)
    if (!ok) return

    try {
      await apiFetch(`/api/admin/sellers/${sellerId}`, { method: 'DELETE' })
      setItems((prev) => prev.filter((s) => s.id !== sellerId))
      toast.success('Seller deleted')
    } catch (e: any) {
      toast.error(e?.message ?? 'Failed to delete seller')
    }
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status])

  const qq = q.trim().toLowerCase()
  const filtered = items.filter((s) => {
    if (!qq) return true
    return `${s.storeName} ${s.email ?? ''} ${s.phone ?? ''} ${s.city ?? ''} ${s.status} ${s.id}`.toLowerCase().includes(qq)
  })

  return (
    <div className="grid gap-6">
      <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="text-2xl font-semibold">Sellers</div>
          <div className="mt-1 text-sm text-white/60">View sellers and manage “Best Seller” tag.</div>
        </div>
        <div className="flex flex-wrap gap-2">
          {(['ALL', 'PENDING', 'APPROVED', 'REJECTED', 'SUSPENDED'] as const).map((s) => (
            <button
              key={s}
              onClick={() => setStatus(s as any)}
              className={`rounded-xl border px-3 py-2 text-sm transition-all ${
                status === s
                  ? 'border-neon-cyan/30 bg-neon-cyan/10 text-white shadow-neon'
                  : 'border-white/10 bg-white/4 text-white/70 hover:bg-white/6'
              }`}
            >
              {s}
            </button>
          ))}
          <Button variant="outline" onClick={load} disabled={loading}>
            <RefreshCw className="h-4 w-4" /> Refresh
          </Button>
        </div>
      </div>

      <Card>
        <CardContent className="pt-5">
          <div className="flex items-center justify-between">
            <div className="text-sm font-semibold">Seller list</div>
            <div className="text-xs text-white/55">{loading ? 'Loading…' : `${filtered.length} sellers`}</div>
          </div>

          <div className="mt-3">
            <div className="relative max-w-lg">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/45" />
              <Input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search seller name, email, phone, city..."
                className="pl-9"
              />
            </div>
          </div>

          <div className="mt-4 grid gap-2">
            {filtered.length === 0 && <div className="text-sm text-white/60">No sellers found</div>}
            {filtered.map((s) => (
              <div
                key={s.id}
                className="flex flex-col gap-2 rounded-2xl border border-white/10 bg-bg-900/50 p-4 md:flex-row md:items-center md:justify-between"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Store className="h-4 w-4 text-neon-cyan" />
                    <div className="truncate text-sm font-semibold">{s.storeName}</div>
                    <div className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[11px] text-white/70">
                      {s.status}
                    </div>
                    {s.isBestSeller && (
                      <div className="rounded-full border border-neon-green/25 bg-neon-green/10 px-2 py-0.5 text-[11px] text-neon-green">
                        Best Seller
                      </div>
                    )}
                  </div>
                  <div className="mt-1 text-xs text-white/55">
                    {s.email ?? s.phone ?? '—'} • {s.city ?? '—'} • {s.id.slice(0, 8)}…
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" onClick={() => toggleBestSeller(s.id, s.isBestSeller)}>
                    <Star className="h-4 w-4" /> {s.isBestSeller ? 'Unmark' : 'Mark best seller'}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="text-red-200 hover:text-red-100"
                    onClick={() => deleteSeller(s.id, s.storeName)}
                  >
                    <Trash2 className="h-4 w-4" /> Delete
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
