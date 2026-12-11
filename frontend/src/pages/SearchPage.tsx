import { Search } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import toast from 'react-hot-toast'
import { Link, useSearchParams } from 'react-router-dom'
import { Card, CardContent } from '../components/ui/Card'
import Input from '../components/ui/Input'
import { apiFetch } from '../lib/api'
import { useAuthStore } from '../stores/authStore'
import type { ApiProduct } from '../types'
import { toUiProduct } from '../types'

type PublicBlog = {
  id: string
  title: string
  slug: string
  excerpt: string | null
  coverImage: string | null
  tags: string[]
  publishedAt: string | null
}

type AdminUser = {
  id: string
  email: string | null
  phone: string | null
  role: 'ADMIN' | 'BUYER' | 'SELLER'
  createdAt: string
  updatedAt: string
}

type AdminSeller = {
  id: string
  userId: string
  storeName: string
  status: string
  city: string | null
  createdAt: string
  email: string | null
  phone: string | null
  isBestSeller: boolean
}

type AdminOrder = {
  id: string
  buyerId: string
  buyerEmail: string | null
  buyerPhone: string | null
  status: string
  paymentStatus: string
  totalAmount: number
  createdAt: string
  itemsCount: number
}

type BuyerOrder = {
  id: string
  status: string
  paymentStatus: string
  totalAmount: number
  createdAt: string
  items: Array<{ qty: number; name: string; price: number; image: string | null }>
}

type SellerOrderItem = {
  orderId: string
  status: string
  qty: number
  name: string
  price: number
  createdAt: string
}

export default function SearchPage() {
  const role = useAuthStore((s) => s.role)
  const token = useAuthStore((s) => s.token)
  const [params] = useSearchParams()

  const [q, setQ] = useState('')

  const [loading, setLoading] = useState(false)

  // common
  const [products, setProducts] = useState<ReturnType<typeof toUiProduct>[]>([])
  const [blogs, setBlogs] = useState<PublicBlog[]>([])

  // role based
  const [adminUsers, setAdminUsers] = useState<AdminUser[]>([])
  const [adminSellers, setAdminSellers] = useState<AdminSeller[]>([])
  const [adminOrders, setAdminOrders] = useState<AdminOrder[]>([])

  const [buyerOrders, setBuyerOrders] = useState<BuyerOrder[]>([])
  const [sellerOrders, setSellerOrders] = useState<SellerOrderItem[]>([])

  const canUsePrivateSearch = Boolean(token) && Boolean(role)

  useEffect(() => {
    // Allow deep linking from homepage: /search?q=rose
    const initial = params.get('q') ?? ''
    setQ(initial)
    runSearch(initial).catch(() => {})
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [role, token])

  async function runSearch(input: string) {
    const qq = input.trim()
    setLoading(true)
    try {
      // Public: products + blogs
      const [p, b] = await Promise.all([
        apiFetch<ApiProduct[]>(qq ? `/api/products?q=${encodeURIComponent(qq)}` : '/api/products'),
        apiFetch<PublicBlog[]>(qq ? `/api/blogs?q=${encodeURIComponent(qq)}` : '/api/blogs'),
      ])
      setProducts((Array.isArray(p) ? p : []).map(toUiProduct))
      setBlogs(Array.isArray(b) ? b : [])

      // Logged-in role based
      if (!canUsePrivateSearch) {
        setAdminUsers([])
        setAdminSellers([])
        setAdminOrders([])
        setBuyerOrders([])
        setSellerOrders([])
        return
      }

      if (role === 'ADMIN') {
        const [users, sellers, orders] = await Promise.all([
          apiFetch<AdminUser[]>('/api/admin/users'),
          apiFetch<AdminSeller[]>('/api/admin/sellers'),
          apiFetch<AdminOrder[]>(qq ? `/api/admin/orders?q=${encodeURIComponent(qq)}` : '/api/admin/orders'),
        ])

        const s = qq.toLowerCase()
        const usersFiltered = (Array.isArray(users) ? users : []).filter((u) => {
          if (!s) return true
          return `${u.email ?? ''} ${u.phone ?? ''} ${u.role} ${u.id}`.toLowerCase().includes(s)
        })
        const sellersFiltered = (Array.isArray(sellers) ? sellers : []).filter((x) => {
          if (!s) return true
          return `${x.storeName} ${x.email ?? ''} ${x.phone ?? ''} ${x.city ?? ''} ${x.status} ${x.id}`.toLowerCase().includes(s)
        })

        setAdminUsers(usersFiltered)
        setAdminSellers(sellersFiltered)
        setAdminOrders(Array.isArray(orders) ? orders : [])
        setBuyerOrders([])
        setSellerOrders([])
      } else if (role === 'BUYER') {
        const orders = await apiFetch<BuyerOrder[]>('/api/orders/mine')
        const s = qq.toLowerCase()
        const filtered = (Array.isArray(orders) ? orders : []).filter((o) => {
          if (!s) return true
          const itemsText = (o.items ?? []).map((it) => `${it.name}`).join(' ')
          return `${o.id} ${o.status} ${o.paymentStatus} ${itemsText}`.toLowerCase().includes(s)
        })
        setBuyerOrders(filtered)
        setAdminUsers([])
        setAdminSellers([])
        setAdminOrders([])
        setSellerOrders([])
      } else if (role === 'SELLER') {
        const items = await apiFetch<SellerOrderItem[]>('/api/orders/seller')
        const s = qq.toLowerCase()
        const filtered = (Array.isArray(items) ? items : []).filter((it) => {
          if (!s) return true
          return `${it.orderId} ${it.status} ${it.name}`.toLowerCase().includes(s)
        })
        setSellerOrders(filtered)
        setAdminUsers([])
        setAdminSellers([])
        setAdminOrders([])
        setBuyerOrders([])
      }
    } catch (e: any) {
      toast.error(e?.message ?? 'Search failed')
    } finally {
      setLoading(false)
    }
  }

  const title = useMemo(() => {
    if (!role) return 'Search'
    return `Search (${role})`
  }, [role])

  return (
    <div className="grid gap-6">
      <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="text-2xl font-semibold">{title}</div>
          <div className="mt-1 text-sm text-white/60">
            Search products, blogs, and (based on your role) users/sellers/orders.
          </div>
        </div>
        <div className="relative w-full max-w-xl">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/45" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Type and press Enter..."
            className="pl-9"
            onKeyDown={(e) => {
              if (e.key === 'Enter') runSearch(q)
            }}
          />
          <div className="mt-1 text-[11px] text-white/45">{loading ? 'Searching…' : 'Press Enter to search'}</div>
        </div>
      </div>

      {!token && (
        <div className="rounded-2xl border border-white/10 bg-bg-900/50 p-4 text-sm text-white/70">
          Tip: login to search your role-specific data (orders, sellers, users).
        </div>
      )}

      {/* Products */}
      <Card>
        <CardContent className="pt-5">
          <div className="flex items-center justify-between">
            <div className="text-sm font-semibold">Products</div>
            <div className="text-xs text-white/55">{products.length} results</div>
          </div>
          <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {products.slice(0, 12).map((p) => (
              <Link key={p.id} to={`/p/${p.slug}`} className="block">
                <div className="rounded-2xl border border-white/10 bg-bg-900/50 p-4 hover:bg-bg-900/70">
                  <div className="line-clamp-1 text-sm font-semibold">{p.name}</div>
                  <div className="mt-1 line-clamp-2 text-xs text-white/60">{p.shortInfo}</div>
                  <div className="mt-2 text-sm font-semibold text-neon-green">₹{p.price}</div>
                </div>
              </Link>
            ))}
            {products.length === 0 && <div className="text-sm text-white/60">No products found</div>}
          </div>
          {products.length > 12 && <div className="mt-3 text-xs text-white/45">Showing first 12 results.</div>}
        </CardContent>
      </Card>

      {/* Blogs */}
      <Card>
        <CardContent className="pt-5">
          <div className="flex items-center justify-between">
            <div className="text-sm font-semibold">Blogs</div>
            <div className="text-xs text-white/55">{blogs.length} results</div>
          </div>
          <div className="mt-4 grid gap-2">
            {blogs.slice(0, 10).map((b) => (
              <div key={b.id} className="rounded-2xl border border-white/10 bg-bg-900/50 p-4">
                <div className="text-sm font-semibold">{b.title}</div>
                <div className="mt-1 text-xs text-white/60">/blogs/{b.slug}</div>
                {b.excerpt && <div className="mt-2 text-sm text-white/70">{b.excerpt}</div>}
              </div>
            ))}
            {blogs.length === 0 && <div className="text-sm text-white/60">No blogs found</div>}
          </div>
        </CardContent>
      </Card>

      {/* Admin */}
      {role === 'ADMIN' && (
        <>
          <Card>
            <CardContent className="pt-5">
              <div className="flex items-center justify-between">
                <div className="text-sm font-semibold">Users</div>
                <div className="text-xs text-white/55">{adminUsers.length} results</div>
              </div>
              <div className="mt-4 grid gap-2">
                {adminUsers.slice(0, 12).map((u) => (
                  <div key={u.id} className="rounded-2xl border border-white/10 bg-bg-900/50 p-4">
                    <div className="text-sm font-semibold">{u.email ?? u.phone ?? '—'}</div>
                    <div className="mt-1 text-xs text-white/55">
                      {u.role} • {u.id.slice(0, 8)}…
                    </div>
                  </div>
                ))}
                {adminUsers.length === 0 && <div className="text-sm text-white/60">No users found</div>}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-5">
              <div className="flex items-center justify-between">
                <div className="text-sm font-semibold">Sellers</div>
                <div className="text-xs text-white/55">{adminSellers.length} results</div>
              </div>
              <div className="mt-4 grid gap-2">
                {adminSellers.slice(0, 12).map((s) => (
                  <div key={s.id} className="rounded-2xl border border-white/10 bg-bg-900/50 p-4">
                    <div className="text-sm font-semibold">{s.storeName}</div>
                    <div className="mt-1 text-xs text-white/55">
                      {s.status} • {s.email ?? s.phone ?? '—'} • {s.city ?? '—'}
                    </div>
                  </div>
                ))}
                {adminSellers.length === 0 && <div className="text-sm text-white/60">No sellers found</div>}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-5">
              <div className="flex items-center justify-between">
                <div className="text-sm font-semibold">Orders</div>
                <div className="text-xs text-white/55">{adminOrders.length} results</div>
              </div>
              <div className="mt-4 grid gap-2">
                {adminOrders.slice(0, 12).map((o) => (
                  <div key={o.id} className="rounded-2xl border border-white/10 bg-bg-900/50 p-4">
                    <div className="text-sm font-semibold">{o.id}</div>
                    <div className="mt-1 text-xs text-white/55">
                      {o.status} • {o.paymentStatus} • ₹{o.totalAmount} • items {o.itemsCount}
                    </div>
                    <div className="mt-1 text-xs text-white/55">
                      Buyer: {o.buyerEmail ?? o.buyerPhone ?? o.buyerId}
                    </div>
                  </div>
                ))}
                {adminOrders.length === 0 && <div className="text-sm text-white/60">No orders found</div>}
              </div>
            </CardContent>
          </Card>
        </>
      )}

      {/* Buyer */}
      {role === 'BUYER' && (
        <Card>
          <CardContent className="pt-5">
            <div className="flex items-center justify-between">
              <div className="text-sm font-semibold">My Orders</div>
              <div className="text-xs text-white/55">{buyerOrders.length} results</div>
            </div>
            <div className="mt-4 grid gap-2">
              {buyerOrders.slice(0, 12).map((o) => (
                <div key={o.id} className="rounded-2xl border border-white/10 bg-bg-900/50 p-4">
                  <div className="text-sm font-semibold">{o.id}</div>
                  <div className="mt-1 text-xs text-white/55">
                    {o.status} • {o.paymentStatus} • ₹{o.totalAmount}
                  </div>
                  <div className="mt-2 text-sm text-white/70">
                    {(o.items ?? []).slice(0, 3).map((it, idx) => (
                      <div key={idx}>
                        {it.name} × {it.qty}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
              {buyerOrders.length === 0 && <div className="text-sm text-white/60">No orders found</div>}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Seller */}
      {role === 'SELLER' && (
        <Card>
          <CardContent className="pt-5">
            <div className="flex items-center justify-between">
              <div className="text-sm font-semibold">My Order Items</div>
              <div className="text-xs text-white/55">{sellerOrders.length} results</div>
            </div>
            <div className="mt-4 grid gap-2">
              {sellerOrders.slice(0, 12).map((it, idx) => (
                <div key={`${it.orderId}_${idx}`} className="rounded-2xl border border-white/10 bg-bg-900/50 p-4">
                  <div className="text-sm font-semibold">{it.name}</div>
                  <div className="mt-1 text-xs text-white/55">
                    Order {it.orderId} • {it.status} • qty {it.qty} • ₹{it.price}
                  </div>
                </div>
              ))}
              {sellerOrders.length === 0 && <div className="text-sm text-white/60">No order items found</div>}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
