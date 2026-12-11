import { RefreshCw } from 'lucide-react'
import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import Button from '../../../components/ui/Button'
import { Card, CardContent } from '../../../components/ui/Card'
import { apiFetch } from '../../../lib/api'

type ActivityRow = {
  id: string
  actorId: string | null
  actorEmail: string | null
  actorRole: string | null
  action: string
  ip: string | null
  userAgent: string | null
  meta: any
  createdAt: string
}

export default function AdminActivityLogPage() {
  const [loading, setLoading] = useState(false)
  const [items, setItems] = useState<ActivityRow[]>([])

  async function load() {
    setLoading(true)
    try {
      const r = await apiFetch<ActivityRow[]>('/api/admin/activity-logs?limit=200')
      setItems(Array.isArray(r) ? r : [])
    } catch (e: any) {
      toast.error(e?.message ?? 'Failed to load activity logs')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  return (
    <div className="grid gap-6">
      <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="text-2xl font-semibold">Activity logs</div>
          <div className="mt-1 text-sm text-white/60">Recent actions in the system (admin, sellers, buyers).</div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={load} disabled={loading}>
            <RefreshCw className="h-4 w-4" /> Refresh
          </Button>
        </div>
      </div>

      <Card>
        <CardContent className="pt-5">
          <div className="text-sm font-semibold">Latest</div>
          <div className="mt-4 grid gap-2">
            {items.length === 0 && <div className="text-sm text-white/60">No activity yet</div>}
            {items.map((it) => (
              <div key={it.id} className="rounded-2xl border border-white/10 bg-bg-900/50 p-4">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <div className="text-sm font-semibold">{it.action}</div>
                  <div className="text-xs text-white/55">{new Date(it.createdAt).toLocaleString()}</div>
                </div>
                <div className="mt-1 text-xs text-white/60">
                  Actor: {it.actorEmail ?? it.actorId ?? 'anonymous'} {it.actorRole ? `(${it.actorRole})` : ''}
                  {it.ip ? ` • IP: ${it.ip}` : ''}
                </div>
                {it.meta ? (
                  <pre className="mt-3 overflow-auto rounded-xl border border-white/10 bg-bg-950/60 p-3 text-xs text-white/70">
                    {JSON.stringify(it.meta, null, 2)}
                  </pre>
                ) : null}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

