import { Activity, BadgeCheck, FileText, PackageSearch, Users, Store } from 'lucide-react'
import { LineChart, Line, ResponsiveContainer, Tooltip } from 'recharts'
import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { useNavigate } from 'react-router-dom'
import Button from '../../../components/ui/Button'
import { Card, CardContent } from '../../../components/ui/Card'
import { apiFetch } from '../../../lib/api'

type Analytics = {
  users: number
  sellers: number
  products: number
  orders: number
  revenue: number
  availableStock: number
}

type PendingSellerRow = {
  id: string
  storeName: string
  email: string | null
  phone: string | null
}

const data = [
  { day: 'Mon', sales: 12 },
  { day: 'Tue', sales: 19 },
  { day: 'Wed', sales: 7 },
  { day: 'Thu', sales: 24 },
  { day: 'Fri', sales: 18 },
  { day: 'Sat', sales: 28 },
  { day: 'Sun', sales: 21 },
]

export default function AdminDashboard() {
  const navigate = useNavigate()
  const [analytics, setAnalytics] = useState<Analytics | null>(null)
  const [pendingSellers, setPendingSellers] = useState<PendingSellerRow[]>([])
  const [refreshing, setRefreshing] = useState(false)

  useEffect(() => {
    async function load() {
      try {
        const a = await apiFetch<Analytics>('/api/admin/analytics/overview')
        setAnalytics(a)
      } catch (e) {
        // ignore
      }
      try {
        const s = await apiFetch<PendingSellerRow[]>('/api/admin/sellers?status=PENDING')
        setPendingSellers(s)
      } catch (e) {}
    }
    load()
  }, [])

  async function refreshAll() {
    setRefreshing(true)
    try {
      const [a, s] = await Promise.all([
        apiFetch<Analytics>('/api/admin/analytics/overview'),
        apiFetch<PendingSellerRow[]>('/api/admin/sellers?status=PENDING'),
      ])
      setAnalytics(a)
      setPendingSellers(s)
      toast.success('Refreshed')
    } catch (e: any) {
      toast.error(e?.message ?? 'Failed to refresh')
    } finally {
      setRefreshing(false)
    }
  }

  return (
    <div className="grid gap-6">
      <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="text-2xl font-semibold">Admin panel</div>
          <div className="mt-1 text-sm text-white/60">
            Approve sellers • manage products/orders • analytics • payment monitoring • content & blogs • logs.
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={refreshAll} disabled={refreshing}>
            Refresh
          </Button>
          <Button variant="outline" onClick={() => navigate('/dashboard/admin/users')}>
            <Users className="h-4 w-4" /> Users
          </Button>
          <Button variant="outline" onClick={() => navigate('/dashboard/admin/sellers')}>
            <Store className="h-4 w-4" /> Sellers
          </Button>
          <Button variant="outline" onClick={() => navigate('/dashboard/admin/catalog')}>
            <PackageSearch className="h-4 w-4" /> Products
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="hover:shadow-neon">
          <CardContent className="pt-5">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs text-white/55">Total users</div>
                <div className="mt-1 text-3xl font-semibold text-white">{analytics?.users ?? '—'}</div>
              </div>
              <Activity className="h-5 w-5 text-neon-cyan" />
            </div>
          </CardContent>
        </Card>

        <Card className="hover:shadow-neon">
          <CardContent className="pt-5">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs text-white/55">Total sellers</div>
                <div className="mt-1 text-3xl font-semibold text-white">{analytics?.sellers ?? '—'}</div>
              </div>
              <BadgeCheck className="h-5 w-5 text-neon-cyan" />
            </div>
          </CardContent>
        </Card>

        <Card className="hover:shadow-neon">
          <CardContent className="pt-5">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs text-white/55">Total products (count)</div>
                <div className="mt-1 text-3xl font-semibold text-white">{analytics?.products ?? '—'}</div>
                <div className="text-xs text-white/55">Available stock: {analytics?.availableStock ?? '—'}</div>
              </div>
              <PackageSearch className="h-5 w-5 text-neon-cyan" />
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-3 mt-2">
        <Card>
          <CardContent className="pt-5">
            <div className="text-xs text-white/55">Total orders</div>
            <div className="mt-1 text-3xl font-semibold text-white">{analytics?.orders ?? '—'}</div>
            <div className="mt-2 text-xs text-white/65">Total revenue: ₹{analytics?.revenue ?? 0}</div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-5">
            <div className="text-sm font-semibold">Pending seller approvals</div>
            <div className="mt-3 grid gap-2">
              {pendingSellers.length === 0 && <div className="text-sm text-white/60">No pending requests</div>}
              {pendingSellers.map((s) => (
                <div key={s.id} className="flex items-center justify-between rounded-md border border-white/6 p-3">
                  <div>
                    <div className="text-sm font-semibold">{s.storeName}</div>
                    <div className="text-xs text-white/60">{s.email ?? s.phone}</div>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={async () => {
                        try {
                          await apiFetch(`/api/admin/sellers/${s.id}/approve`, { method: 'POST' })
                          toast.success('Approved')
                          const ns = await apiFetch<PendingSellerRow[]>('/api/admin/sellers?status=PENDING')
                          setPendingSellers(ns)
                          const a = await apiFetch<Analytics>('/api/admin/analytics/overview')
                          setAnalytics(a)
                        } catch (e: any) {
                          toast.error(e?.message ?? 'Failed')
                        }
                      }}
                    >
                      Approve
                    </Button>
                    <Button
                      size="sm"
                      onClick={async () => {
                        try {
                          await apiFetch(`/api/admin/sellers/${s.id}/reject`, { method: 'POST', json: { reason: 'Rejected by admin' } })
                          toast.success('Rejected')
                          const ns = await apiFetch<PendingSellerRow[]>('/api/admin/sellers?status=PENDING')
                          setPendingSellers(ns)
                        } catch (e: any) {
                          toast.error(e?.message ?? 'Failed')
                        }
                      }}
                    >
                      Reject
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-5">
            <div className="text-sm font-semibold">Alerts & quick actions</div>
            <div className="mt-3 grid gap-2">
              <Button variant="outline" className="justify-start" onClick={() => navigate('/dashboard/admin/blogs')}>
                <FileText className="h-4 w-4" /> New blog post
              </Button>
              <Button variant="outline" className="justify-start" onClick={() => navigate('/dashboard/admin/activity')}>
                <Activity className="h-4 w-4" /> Activity log
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
      <Card>
        <CardContent className="pt-5">
          <div className="text-sm font-semibold">Quick links</div>
          <div className="mt-3 grid gap-2 md:grid-cols-2">
            <Button variant="outline" className="justify-start" onClick={() => navigate('/dashboard/admin/users')}>
              <Users className="h-4 w-4" /> Manage users
            </Button>
            <Button variant="outline" className="justify-start" onClick={() => navigate('/dashboard/admin/seller-requests')}>
              <BadgeCheck className="h-4 w-4" /> Review seller requests
            </Button>
            <Button variant="outline" className="justify-start" onClick={() => navigate('/dashboard/admin/catalog')}>
              <PackageSearch className="h-4 w-4" /> Manage products
            </Button>
            <Button variant="outline" className="justify-start" onClick={() => navigate('/dashboard/admin/blogs')}>
              <FileText className="h-4 w-4" /> Write a blog post
            </Button>
          </div>
        </CardContent>
      </Card>


      <div className="grid gap-4 md:grid-cols-[1.2fr_0.8fr]">
        <Card>
          <CardContent className="pt-5">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm font-semibold">Weekly sales</div>
                <div className="mt-1 text-xs text-white/55">Demo chart (will be from MySQL aggregates).</div>
              </div>
              <Activity className="h-5 w-5 text-neon-green" />
            </div>
            <div className="mt-4 h-44">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data}>
                  <Tooltip
                    contentStyle={{
                      background: 'rgba(17,17,35,0.92)',
                      border: '1px solid rgba(255,255,255,0.12)',
                      borderRadius: 12,
                    }}
                  />
                  <Line type="monotone" dataKey="sales" stroke="#2ee9ff" strokeWidth={2.5} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-5">
            <div className="text-sm font-semibold">Content & blogs</div>
            <div className="mt-2 text-sm text-white/65">
              Manage tips, guides, and seasonal plant recommendations.
            </div>
            <div className="mt-4 grid gap-2">
              <Button variant="outline" className="justify-start" onClick={() => navigate('/dashboard/admin/blogs')}>
                <FileText className="h-4 w-4" /> New blog post
              </Button>
              <Button variant="outline" className="justify-start" onClick={() => navigate('/dashboard/admin/activity')}>
                <Activity className="h-4 w-4" /> View activity logs
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
