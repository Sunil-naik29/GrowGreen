import { ArrowRight, BookOpen, PackageCheck, Search, ShoppingCart, Star, TrendingUp } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import toast from 'react-hot-toast'
import { useNavigate } from 'react-router-dom'
import Button from '../../../components/ui/Button'
import { Card, CardContent } from '../../../components/ui/Card'
import { apiFetch } from '../../../lib/api'

type OrderItem = { qty: number; name: string; price: number; image: string | null }
type Order = {
  id: string
  status: string
  paymentStatus: string
  totalAmount: number
  createdAt: string
  items: OrderItem[]
}

export default function BuyerDashboard() {
  const navigate = useNavigate()
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(false)

  async function load() {
    setLoading(true)
    try {
      const o = await apiFetch<Order[]>('/api/orders/mine')
      setOrders(Array.isArray(o) ? o : [])
    } catch (e: any) {
      toast.error(e?.message ?? 'Failed to load orders')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const stats = useMemo(() => {
    const totalOrders = orders.length
    const totalSpend = orders.reduce((sum, o) => sum + (o.totalAmount ?? 0), 0)
    const lastOrderAt = orders[0]?.createdAt ? new Date(orders[0].createdAt) : null
    return { totalOrders, totalSpend, lastOrderAt }
  }, [orders])

  return (
    <div className="grid gap-6">
      <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="text-2xl font-semibold">Buyer dashboard</div>
          <div className="mt-1 text-sm text-white/60">Track orders, manage purchases, and discover new products.</div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => navigate('/catalog')}>
            <Search className="h-4 w-4" /> Browse catalog
          </Button>
          <Button variant="outline" onClick={() => navigate('/cart')}>
            <ShoppingCart className="h-4 w-4" /> View cart
          </Button>
          <Button variant="outline" onClick={load} disabled={loading}>
            Refresh
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {[
          { title: 'Total spend', value: `₹${stats.totalSpend}`, icon: TrendingUp, tone: 'text-neon-green' },
          { title: 'Orders placed', value: String(stats.totalOrders), icon: PackageCheck, tone: 'text-neon-cyan' },
          {
            title: 'Last order',
            value: stats.lastOrderAt ? stats.lastOrderAt.toLocaleDateString() : '—',
            icon: PackageCheck,
            tone: 'text-white/80',
          },
        ].map((k) => (
          <Card key={k.title} className="hover:shadow-neon">
            <CardContent className="pt-5">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs text-white/55">{k.title}</div>
                  <div className={`mt-1 text-2xl font-semibold ${k.tone}`}>{k.value}</div>
                </div>
                <k.icon className="h-5 w-5 text-white/55" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="md:col-span-2 hover:shadow-neon">
          <CardContent className="pt-5">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm font-semibold">Recent orders</div>
                <div className="mt-1 text-xs text-white/55">{loading ? 'Loading…' : `${orders.length} orders`}</div>
              </div>
              <Button variant="outline" size="sm" onClick={() => navigate('/catalog')}>
                Shop <ArrowRight className="h-4 w-4" />
              </Button>
            </div>

            <div className="mt-4 grid gap-3">
              {!loading && orders.length === 0 && (
                <div className="text-sm text-white/60">
                  No orders yet. Browse the catalog and checkout to create your first order.
                </div>
              )}

              {orders.slice(0, 8).map((o) => (
                <div key={o.id} className="rounded-2xl border border-white/10 bg-bg-900/40 p-4">
                  <div className="flex flex-col gap-2 md:flex-row md:items-start md:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <PackageCheck className="h-4 w-4 text-neon-green" />
                        <div className="truncate text-sm font-semibold">Order {o.id}</div>
                        <div className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[11px] text-white/70">
                          {o.status}
                        </div>
                        <div className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[11px] text-white/70">
                          Payment: {o.paymentStatus}
                        </div>
                      </div>
                      <div className="mt-1 text-xs text-white/55">
                        Total: ₹{o.totalAmount} • {new Date(o.createdAt).toLocaleString()}
                      </div>
                    </div>
                    <div className="text-right text-sm font-semibold text-neon-cyan">₹{o.totalAmount}</div>
                  </div>

                  {o.items?.length ? (
                    <div className="mt-3 grid gap-2">
                      {o.items.slice(0, 4).map((it, idx) => (
                        <div key={idx} className="flex items-center justify-between text-sm text-white/75">
                          <div className="min-w-0 truncate">
                            {it.name} <span className="text-white/50">× {it.qty}</span>
                          </div>
                          <div className="shrink-0 font-semibold text-white/80">₹{it.price * it.qty}</div>
                        </div>
                      ))}
                      {o.items.length > 4 && <div className="text-xs text-white/45">+ {o.items.length - 4} more items</div>}
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="hover:shadow-neon">
          <CardContent className="pt-5">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm font-semibold">Quick actions</div>
                <div className="mt-1 text-xs text-white/55">Helpful shortcuts for your next steps.</div>
              </div>
              <Star className="h-5 w-5 text-neon-violet" />
            </div>
            <div className="mt-4 grid gap-2">
              <Button variant="outline" className="justify-start" onClick={() => navigate('/catalog')}>
                <Search className="h-4 w-4" /> Browse catalog
              </Button>
              <Button variant="outline" className="justify-start" onClick={() => navigate('/cart')}>
                <ShoppingCart className="h-4 w-4" /> View cart
              </Button>
              <Button variant="outline" className="justify-start" onClick={() => navigate('/dashboard/buyer')}>
                <PackageCheck className="h-4 w-4" /> Track orders
              </Button>
              <Button variant="outline" className="justify-start" onClick={() => navigate('/')}>
                <BookOpen className="h-4 w-4" /> Read blogs & tips
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
