import { CheckCircle2, RefreshCw, XCircle } from 'lucide-react'
import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import Button from '../../../components/ui/Button'
import { Card, CardContent } from '../../../components/ui/Card'
import { apiFetch } from '../../../lib/api'

type Status = 'PENDING' | 'APPROVED' | 'REJECTED'

type Row = {
  id: string
  sellerId: string
  storeName: string
  name: string
  details: string
  qty: number
  budget: number | null
  imageUrl: string | null
  status: Status
  rejectedReason: string | null
  createdAt: string
  updatedAt: string
}

export default function AdminProductRequestsPage() {
  const [status, setStatus] = useState<Status | 'ALL'>('PENDING')
  const [loading, setLoading] = useState(false)
  const [items, setItems] = useState<Row[]>([])

  async function load() {
    setLoading(true)
    try {
      const qs = status === 'ALL' ? '' : `?status=${status}`
      const r = await apiFetch<Row[]>(`/api/admin/product-requests${qs}`)
      setItems(Array.isArray(r) ? r : [])
    } catch (e: any) {
      toast.error(e?.message ?? 'Failed to load requests')
    } finally {
      setLoading(false)
    }
  }

  async function approve(id: string) {
    try {
      await apiFetch(`/api/admin/product-requests/${id}/approve`, { method: 'POST' })
      toast.success('Approved')
      await load()
    } catch (e: any) {
      toast.error(e?.message ?? 'Failed to approve')
    }
  }

  async function reject(id: string) {
    const reason = window.prompt('Reject reason (required):')
    if (!reason || reason.trim().length < 3) return toast.error('Reason is required')
    try {
      await apiFetch(`/api/admin/product-requests/${id}/reject`, { method: 'POST', json: { reason: reason.trim() } })
      toast.success('Rejected')
      await load()
    } catch (e: any) {
      toast.error(e?.message ?? 'Failed to reject')
    }
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status])

  return (
    <div className="grid gap-6">
      <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="text-2xl font-semibold">Product requests</div>
          <div className="mt-1 text-sm text-white/60">Requests submitted by sellers.</div>
        </div>
        <div className="flex flex-wrap gap-2">
          {(['ALL', 'PENDING', 'APPROVED', 'REJECTED'] as const).map((s) => (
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
            <div className="text-sm font-semibold">Request list</div>
            <div className="text-xs text-white/55">{loading ? 'Loading…' : `${items.length} requests`}</div>
          </div>

          <div className="mt-4 grid gap-2">
            {!loading && items.length === 0 && <div className="text-sm text-white/60">No requests found</div>}
            {items.map((r) => (
              <div
                key={r.id}
                className="flex flex-col gap-2 rounded-2xl border border-white/10 bg-bg-900/50 p-4 md:flex-row md:items-center md:justify-between"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="text-sm font-semibold">{r.name}</div>
                    <div className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[11px] text-white/70">
                      {r.status}
                    </div>
                  </div>
                  <div className="mt-1 text-xs text-white/55">
                    Seller: <span className="text-white/75">{r.storeName}</span> • Qty {r.qty}
                    {r.budget !== null ? ` • Budget ₹${r.budget}` : ''}
                  </div>
                  <div className="mt-2 text-sm text-white/70">{r.details}</div>
                  {r.imageUrl && (
                    <a className="mt-2 block text-xs text-neon-cyan hover:underline" href={r.imageUrl} target="_blank">
                      View image
                    </a>
                  )}
                  {r.status === 'REJECTED' && r.rejectedReason && (
                    <div className="mt-2 text-xs text-red-200">Rejected reason: {r.rejectedReason}</div>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  {r.status === 'PENDING' && (
                    <>
                      <Button size="sm" onClick={() => approve(r.id)}>
                        <CheckCircle2 className="h-4 w-4" /> Approve
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => reject(r.id)}>
                        <XCircle className="h-4 w-4" /> Reject
                      </Button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

