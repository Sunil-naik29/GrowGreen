import { BadgeCheck, Store, XCircle } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import toast from 'react-hot-toast'
import Button from '../../../components/ui/Button'
import { Card, CardContent } from '../../../components/ui/Card'
import { apiFetch } from '../../../lib/api'

type Status = 'PENDING' | 'APPROVED' | 'REJECTED'

type SellerRequestRow = {
  id: string
  userId: string
  storeName: string
  description: string | null
  address: string | null
  city: string | null
  gstOrId: string | null
  bankInfo: string | null
  status: Status
  rejectedReason: string | null
  createdAt: string
  email: string | null
  phone: string | null
}

export default function SellerRequestsPage() {
  const [status, setStatus] = useState<Status>('PENDING')
  const [items, setItems] = useState<SellerRequestRow[]>([])
  const [loading, setLoading] = useState(false)

  const title = useMemo(() => {
    if (status === 'PENDING') return 'Pending requests'
    if (status === 'APPROVED') return 'Approved sellers'
    return 'Rejected requests'
  }, [status])

  async function load() {
    setLoading(true)
    try {
      const rows = await apiFetch<SellerRequestRow[]>(`/api/admin/seller-requests?status=${status}`)
      setItems(Array.isArray(rows) ? rows : [])
    } catch (e: any) {
      toast.error(e?.message ?? 'Failed to load seller requests')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status])

  return (
    <div className="grid gap-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="text-2xl font-semibold">Seller requests</div>
          <div className="mt-1 text-sm text-white/60">Review seller details and approve/reject requests.</div>
        </div>

        <div className="flex flex-wrap gap-2">
          {(['PENDING', 'APPROVED', 'REJECTED'] as const).map((s) => (
            <button
              key={s}
              onClick={() => setStatus(s)}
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
            Refresh
          </Button>
        </div>
      </div>

      <Card>
        <CardContent className="pt-5">
          <div className="flex items-center justify-between">
            <div className="text-sm font-semibold">{title}</div>
            <div className="text-xs text-white/55">{loading ? 'Loading…' : `${items.length} items`}</div>
          </div>

          <div className="mt-4 grid gap-3">
            {!loading && items.length === 0 && <div className="text-sm text-white/60">No requests found.</div>}

            {items.map((s) => (
              <div key={s.id} className="rounded-2xl border border-white/10 bg-bg-900/40 p-4">
                <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <Store className="h-4 w-4 text-neon-cyan" />
                      <div className="truncate text-base font-semibold">{s.storeName}</div>
                      <div className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[11px] text-white/70">
                        {s.status}
                      </div>
                    </div>

                    <div className="mt-2 grid gap-1 text-sm text-white/70">
                      <div>
                        <span className="text-white/50">Contact:</span> {s.email ?? s.phone ?? '—'}
                      </div>
                      <div>
                        <span className="text-white/50">City:</span> {s.city ?? '—'}
                      </div>
                      <div>
                        <span className="text-white/50">Address:</span> {s.address ?? '—'}
                      </div>
                      <div>
                        <span className="text-white/50">GST / ID:</span> {s.gstOrId ?? '—'}
                      </div>
                      <div>
                        <span className="text-white/50">Bank info:</span> {s.bankInfo ?? '—'}
                      </div>
                      {s.status === 'REJECTED' && (
                        <div>
                          <span className="text-white/50">Rejected reason:</span> {s.rejectedReason ?? '—'}
                        </div>
                      )}
                      <div className="text-xs text-white/45">
                        Requested: {s.createdAt ? new Date(s.createdAt).toLocaleString() : '—'}
                      </div>
                    </div>
                  </div>

                  {status === 'PENDING' && (
                    <div className="flex shrink-0 flex-wrap gap-2">
                      <Button
                        variant="outline"
                        onClick={async () => {
                          try {
                            await apiFetch(`/api/admin/sellers/${s.id}/approve`, { method: 'POST' })
                            toast.success('Approved')
                            load()
                          } catch (e: any) {
                            toast.error(e?.message ?? 'Failed')
                          }
                        }}
                      >
                        <BadgeCheck className="h-4 w-4" /> Approve
                      </Button>
                      <Button
                        onClick={async () => {
                          const reason = window.prompt('Rejection reason (optional):', 'Rejected by admin') ?? undefined
                          try {
                            await apiFetch(`/api/admin/sellers/${s.id}/reject`, {
                              method: 'POST',
                              json: { reason: reason || 'Rejected by admin' },
                            })
                            toast.success('Rejected')
                            load()
                          } catch (e: any) {
                            toast.error(e?.message ?? 'Failed')
                          }
                        }}
                      >
                        <XCircle className="h-4 w-4" /> Reject
                      </Button>
                    </div>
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

