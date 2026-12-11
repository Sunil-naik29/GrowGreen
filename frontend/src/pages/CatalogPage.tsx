import { motion } from 'framer-motion'
import { Search } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import toast from 'react-hot-toast'
import { Link, useSearchParams } from 'react-router-dom'
import Badge from '../components/ui/Badge'
import { Card, CardContent } from '../components/ui/Card'
import Input from '../components/ui/Input'
import { apiFetch } from '../lib/api'
import type { ApiProduct, Product } from '../types'
import { toUiProduct } from '../types'

export default function CatalogPage() {
  const [params] = useSearchParams()
  const [q, setQ] = useState('')
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    // Support deep-link search from homepage: /catalog?q=hibiscus
    const initial = params.get('q') ?? ''
    setQ(initial)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    async function load() {
      setLoading(true)
      try {
        const rows = await apiFetch<ApiProduct[]>('/api/products')
        setProducts((Array.isArray(rows) ? rows : []).map(toUiProduct))
      } catch (e: any) {
        toast.error(e?.message ?? 'Failed to load catalog')
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase()
    if (!s) return products
    return products.filter((p) => (p.name + ' ' + p.shortInfo + ' ' + (p.tags ?? []).join(' ')).toLowerCase().includes(s))
  }, [q, products])

  return (
    <div className="grid gap-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="text-2xl font-semibold">Catalog</div>
          <div className="mt-1 text-sm text-white/60">
            Plants, fertilizers and agriculture essentials—seller origin hidden from buyers.
          </div>
          <div className="mt-1 text-xs text-white/45">{loading ? 'Loading products…' : `${filtered.length} products`}</div>
        </div>
        <div className="relative w-full max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/45" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search plants, compost, pots..." className="pl-9" />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((p, idx) => (
          <motion.div
            key={p.id}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.05, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          >
            <Link to={`/p/${p.slug}`} className="group block">
              <Card className="overflow-hidden transition-all duration-300 group-hover:shadow-neon">
                <div className="relative aspect-[4/3] overflow-hidden">
                  <img
                    className="h-full w-full object-cover transition-transform duration-700 ease-springy group-hover:scale-[1.06]"
                    src={p.image}
                    alt={p.name}
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-bg-950/70 via-transparent to-transparent" />
                  <div className="absolute left-3 top-3 flex gap-2">
                    <Badge className="border-neon-cyan/25 bg-neon-cyan/10">{p.type}</Badge>
                    {typeof p.stockQty === 'number' && p.stockQty <= 0 && (
                      <Badge className="border-red-500/25 bg-red-500/10 text-red-200">Out of stock</Badge>
                    )}
                    {p.tags?.slice(0, 1).map((t) => (
                      <Badge key={t} className="border-neon-green/25 bg-neon-green/10">
                        {t}
                      </Badge>
                    ))}
                  </div>
                </div>
                <CardContent className="pt-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="text-base font-semibold">{p.name}</div>
                      <div className="mt-1 text-sm text-white/60">{p.shortInfo}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm text-white/50">From</div>
                      <div className="text-lg font-semibold text-neon-green">₹{p.price}</div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          </motion.div>
        ))}
      </div>
    </div>
  )
}
