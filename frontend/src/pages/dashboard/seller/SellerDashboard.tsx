import { ClipboardList, DollarSign, Package, PlusCircle, TrendingUp, Truck } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import toast from 'react-hot-toast'
import Button from '../../../components/ui/Button'
import { Card, CardContent } from '../../../components/ui/Card'
import Input from '../../../components/ui/Input'
import { apiFetch, apiUpload } from '../../../lib/api'

type SellerItem = {
  orderId: string
  status: string
  qty: number
  name: string
  price: number
  createdAt: string
}

type SellerProduct = {
  id: string
  type: 'PLANT' | 'PRODUCT'
  name: string
  slug: string
  description: string | null
  price: number
  stockQty: number
  isActive: boolean
  tags: string[]
  plantInfo: any
  images: string[]
}

type SellerProductRequest = {
  id: string
  name: string
  details: string
  qty: number
  budget: number | null
  imageUrl: string | null
  status: 'PENDING' | 'APPROVED' | 'REJECTED'
  rejectedReason: string | null
  createdAt: string
  updatedAt: string
}

function slugify(input: string) {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '')
}

export default function SellerDashboard() {
  const [items, setItems] = useState<SellerItem[]>([])
  const [loading, setLoading] = useState(false)

  const [products, setProducts] = useState<SellerProduct[]>([])
  const [productsLoading, setProductsLoading] = useState(false)
  const [showAdd, setShowAdd] = useState(false)
  const [showStock, setShowStock] = useState(false)
  const [showRequests, setShowRequests] = useState(false)
  const [uploading, setUploading] = useState(false)

  const [reqLoading, setReqLoading] = useState(false)
  const [requests, setRequests] = useState<SellerProductRequest[]>([])
  const [rName, setRName] = useState('')
  const [rDetails, setRDetails] = useState('')
  const [rQty, setRQty] = useState('1')
  const [rBudget, setRBudget] = useState('')
  const [rImageUrl, setRImageUrl] = useState('')

  // Add product form
  const [pType, setPType] = useState<'PLANT' | 'PRODUCT'>('PLANT')
  const [pName, setPName] = useState('')
  const [pSlug, setPSlug] = useState('')
  const [pDesc, setPDesc] = useState('')
  const [pPrice, setPPrice] = useState('0')
  const [pStock, setPStock] = useState('0')
  const [pTags, setPTags] = useState('')
  const [pImageUrl, setPImageUrl] = useState('')
  const [piQuality, setPiQuality] = useState('')
  const [piClimate, setPiClimate] = useState('')
  const [piWater, setPiWater] = useState('')
  const [piSoil, setPiSoil] = useState('')
  const [piSun, setPiSun] = useState('')
  const [piDuration, setPiDuration] = useState('')
  const [piOrganic, setPiOrganic] = useState('')
  const [piYield, setPiYield] = useState('')
  const [sfHome, setSfHome] = useState(true)
  const [sfTerrace, setSfTerrace] = useState(false)
  const [sfPoly, setSfPoly] = useState(false)
  const [sfLarge, setSfLarge] = useState(false)

  const kpis = useMemo(() => {
    const totalOrders = new Set(items.map((x) => x.orderId)).size
    const totalRevenue = items.reduce((sum, it) => sum + it.price * it.qty, 0)
    return { totalOrders, totalRevenue }
  }, [items])

  async function load() {
    setLoading(true)
    try {
      const r = await apiFetch<SellerItem[]>('/api/orders/seller')
      setItems(Array.isArray(r) ? r : [])
    } catch (e: any) {
      toast.error(e?.message ?? 'Failed to load seller orders')
    } finally {
      setLoading(false)
    }
  }

  async function loadProducts() {
    setProductsLoading(true)
    try {
      const r = await apiFetch<SellerProduct[]>('/api/products/mine')
      setProducts(Array.isArray(r) ? r : [])
    } catch (e: any) {
      toast.error(e?.message ?? 'Failed to load your products')
    } finally {
      setProductsLoading(false)
    }
  }

  async function uploadOneImage(file: File | null): Promise<string | null> {
    if (!file) return null
    setUploading(true)
    try {
      const fd = new FormData()
      fd.append('file', file)
      const r = await apiUpload<{ url: string }>('/api/products/upload-image', fd)
      return r?.url ?? null
    } catch (e: any) {
      toast.error(e?.message ?? 'Failed to upload image')
      return null
    } finally {
      setUploading(false)
    }
  }

  async function submitNewProduct() {
    try {
      const slug = (pSlug || slugify(pName)).trim()
      if (!pName.trim()) return toast.error('Product name required')
      if (!slug) return toast.error('Product slug required')
      const price = Number(pPrice)
      const stockQty = Number(pStock)
      if (!Number.isFinite(price) || price <= 0) return toast.error('Price must be a number > 0')
      if (!Number.isFinite(stockQty) || stockQty < 0) return toast.error('Stock must be 0 or more')

      const tags = pTags
        .split(',')
        .map((x) => x.trim())
        .filter(Boolean)

      const plantInfo = {
        quality: piQuality || undefined,
        climate: piClimate || undefined,
        waterNeeds: piWater || undefined,
        soil: piSoil || undefined,
        sunlight: piSun || undefined,
        growthDuration: piDuration || undefined,
        organicChemicalInfo: piOrganic || undefined,
        yieldExpectation: piYield || undefined,
        suitableFor: {
          homeGardening: sfHome,
          terraceFarming: sfTerrace,
          polyhouse: sfPoly,
          largeAgriculture: sfLarge,
        },
      }

      await apiFetch('/api/products', {
        method: 'POST',
        json: {
          type: pType,
          name: pName.trim(),
          slug,
          description: pDesc.trim() || undefined,
          price: Math.round(price),
          stockQty: Math.round(stockQty),
          // Seller submissions require admin approval: created as inactive.
          isActive: false,
          tags: tags.length ? tags : undefined,
          plantInfo,
          images: pImageUrl.trim() ? [pImageUrl.trim()] : undefined,
        },
      })

      toast.success('Product submitted for admin approval')
      setShowAdd(false)
      setPName('')
      setPSlug('')
      setPDesc('')
      setPPrice('0')
      setPStock('0')
      setPTags('')
      setPImageUrl('')
      await loadProducts()
    } catch (e: any) {
      toast.error(e?.message ?? 'Failed to add product')
    }
  }

  async function loadRequests() {
    setReqLoading(true)
    try {
      const r = await apiFetch<SellerProductRequest[]>('/api/product-requests/mine')
      setRequests(Array.isArray(r) ? r : [])
    } catch (e: any) {
      toast.error(e?.message ?? 'Failed to load requests')
    } finally {
      setReqLoading(false)
    }
  }

  async function submitRequest() {
    try {
      if (!rName.trim()) return toast.error('Product name required')
      if (!rDetails.trim()) return toast.error('Details required')
      const qty = Number(rQty)
      if (!Number.isFinite(qty) || qty < 1) return toast.error('Qty must be >= 1')
      const budget = rBudget.trim() ? Number(rBudget) : null
      if (budget !== null && (!Number.isFinite(budget) || budget < 0)) return toast.error('Budget must be >= 0')

      await apiFetch('/api/product-requests', {
        method: 'POST',
        json: {
          name: rName.trim(),
          details: rDetails.trim(),
          qty: Math.round(qty),
          budget: budget === null ? undefined : Math.round(budget),
          imageUrl: rImageUrl.trim() || undefined,
        },
      })
      toast.success('Request submitted')
      setRName('')
      setRDetails('')
      setRQty('1')
      setRBudget('')
      setRImageUrl('')
      await loadRequests()
    } catch (e: any) {
      toast.error(e?.message ?? 'Failed to submit request')
    }
  }

  async function updateStock(productId: string, stockQty: number) {
    try {
      await apiFetch(`/api/products/${productId}/stock`, { method: 'PATCH', json: { stockQty } })
      setProducts((prev) => prev.map((p) => (p.id === productId ? { ...p, stockQty } : p)))
      toast.success('Stock updated')
    } catch (e: any) {
      toast.error(e?.message ?? 'Failed to update stock')
    }
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="grid gap-6">
      <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="text-2xl font-semibold">Seller panel</div>
          <div className="mt-1 text-sm text-white/60">
            Add & manage products • stock availability • orders from GrowGreen • earnings • sales reports.
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            onClick={async () => {
              setShowAdd(true)
              setShowStock(false)
              setShowRequests(false)
              if (!products.length) await loadProducts()
            }}
          >
            <PlusCircle className="h-4 w-4" /> Add product
          </Button>
          <Button
            variant="outline"
            onClick={async () => {
              setShowStock(true)
              setShowAdd(false)
              setShowRequests(false)
              await loadProducts()
            }}
          >
            <Package className="h-4 w-4" /> Manage stock
          </Button>
          <Button
            variant="outline"
            onClick={async () => {
              setShowRequests(true)
              setShowAdd(false)
              setShowStock(false)
              await loadRequests()
            }}
          >
            <ClipboardList className="h-4 w-4" /> Product requests
          </Button>
          <Button variant="outline" onClick={load} disabled={loading}>
            Refresh
          </Button>
        </div>
      </div>

      {showAdd && (
        <Card>
          <CardContent className="pt-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-sm font-semibold">Add product</div>
                <div className="mt-1 text-xs text-white/55">Creates a new product under your seller profile.</div>
              </div>
              <Button variant="outline" onClick={() => setShowAdd(false)}>
                Close
              </Button>
            </div>

            <div className="mt-4 grid gap-3 md:grid-cols-2">
              <div className="grid gap-2">
                <div className="text-xs text-white/60">Type</div>
                <div className="flex gap-2">
                  <Button variant={pType === 'PLANT' ? 'primary' : 'outline'} onClick={() => setPType('PLANT')}>
                    Plant
                  </Button>
                  <Button variant={pType === 'PRODUCT' ? 'primary' : 'outline'} onClick={() => setPType('PRODUCT')}>
                    Product
                  </Button>
                </div>
              </div>
              <div />

              <Input placeholder="Name" value={pName} onChange={(e) => {
                setPName(e.target.value)
                if (!pSlug) setPSlug(slugify(e.target.value))
              }} />
              <Input placeholder="Slug (unique)" value={pSlug} onChange={(e) => setPSlug(e.target.value)} />
              <Input placeholder="Price (₹)" value={pPrice} onChange={(e) => setPPrice(e.target.value)} />
              <Input placeholder="Stock qty" value={pStock} onChange={(e) => setPStock(e.target.value)} />
              <div className="md:col-span-2">
                <Input placeholder="Short description" value={pDesc} onChange={(e) => setPDesc(e.target.value)} />
              </div>
              <div className="md:col-span-2">
                <Input placeholder="Tags (comma separated)" value={pTags} onChange={(e) => setPTags(e.target.value)} />
              </div>
              <div className="md:col-span-2">
                <Input
                  placeholder="Image URL (optional)"
                  value={pImageUrl}
                  onChange={(e) => setPImageUrl(e.target.value)}
                />
              </div>
              <div className="md:col-span-2">
                <div className="text-xs text-white/60">Or upload image (local backend)</div>
                <input
                  type="file"
                  accept="image/*"
                  disabled={uploading}
                  onChange={async (e) => {
                    const url = await uploadOneImage(e.currentTarget.files?.[0] ?? null)
                    if (url) setPImageUrl(url)
                  }}
                  className="mt-1 block w-full rounded-xl border border-white/10 bg-bg-950 px-3 py-2 text-sm text-white/80 file:mr-3 file:rounded-lg file:border-0 file:bg-white/10 file:px-3 file:py-1.5 file:text-sm file:text-white/80 hover:file:bg-white/15"
                />
              </div>
            </div>

            <div className="mt-4 rounded-2xl border border-white/10 bg-bg-900/60 p-4">
              <div className="mt-3 grid gap-3 md:grid-cols-2">
                <Input placeholder="Product quality" value={piQuality} onChange={(e) => setPiQuality(e.target.value)} />
                <Input placeholder="Climate / environment" value={piClimate} onChange={(e) => setPiClimate(e.target.value)} />
                <Input placeholder="Water needs" value={piWater} onChange={(e) => setPiWater(e.target.value)} />
                <Input placeholder="Suitable soil" value={piSoil} onChange={(e) => setPiSoil(e.target.value)} />
                <Input placeholder="Sunlight requirement" value={piSun} onChange={(e) => setPiSun(e.target.value)} />
                <Input placeholder="Growth duration" value={piDuration} onChange={(e) => setPiDuration(e.target.value)} />
                <Input placeholder="Organic/Chemical info" value={piOrganic} onChange={(e) => setPiOrganic(e.target.value)} />
                <Input placeholder="Yield expectations" value={piYield} onChange={(e) => setPiYield(e.target.value)} />
              </div>
              <div className="mt-3 text-xs text-white/60">Suitable for</div>
              <div className="mt-2 flex flex-wrap gap-3 text-sm text-white/75">
                <label className="inline-flex items-center gap-2">
                  <input type="checkbox" checked={sfHome} onChange={(e) => setSfHome(e.target.checked)} />
                  Home gardening
                </label>
                <label className="inline-flex items-center gap-2">
                  <input type="checkbox" checked={sfTerrace} onChange={(e) => setSfTerrace(e.target.checked)} />
                  Terrace farming
                </label>
                <label className="inline-flex items-center gap-2">
                  <input type="checkbox" checked={sfPoly} onChange={(e) => setSfPoly(e.target.checked)} />
                  Polyhouse
                </label>
                <label className="inline-flex items-center gap-2">
                  <input type="checkbox" checked={sfLarge} onChange={(e) => setSfLarge(e.target.checked)} />
                  Large agriculture
                </label>
              </div>
            </div>

            <div className="mt-4 flex gap-2">
              <Button onClick={submitNewProduct}>
                <PlusCircle className="h-4 w-4" /> Save product
              </Button>
              <Button variant="outline" onClick={() => setShowAdd(false)}>
                Cancel
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {showStock && (
        <Card>
          <CardContent className="pt-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-sm font-semibold">Manage stock</div>
                <div className="mt-1 text-xs text-white/55">Update stock quantities for your products.</div>
              </div>
              <Button variant="outline" onClick={() => setShowStock(false)}>
                Close
              </Button>
            </div>

            <div className="mt-4 overflow-hidden rounded-2xl border border-white/10">
              <div className="grid grid-cols-[1fr_120px_140px] gap-2 bg-white/5 px-4 py-3 text-xs text-white/60">
                <div>Product</div>
                <div>Stock</div>
                <div />
              </div>
              {productsLoading && <div className="border-t border-white/10 px-4 py-4 text-sm text-white/60">Loading…</div>}
              {!productsLoading && products.length === 0 && (
                <div className="border-t border-white/10 px-4 py-4 text-sm text-white/60">No products yet.</div>
              )}
              {!productsLoading &&
                products.map((p) => (
                  <StockRow key={p.id} product={p} onSave={updateStock} />
                ))}
            </div>
          </CardContent>
        </Card>
      )}

      {showRequests && (
        <Card>
          <CardContent className="pt-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-sm font-semibold">Product requests</div>
                <div className="mt-1 text-xs text-white/55">
                  Request a particular product to be added/managed by admin. Admin can approve or reject with a reason.
                </div>
              </div>
              <Button variant="outline" onClick={() => setShowRequests(false)}>
                Close
              </Button>
            </div>

            <div className="mt-4 grid gap-3 md:grid-cols-2">
              <Input placeholder="Product name" value={rName} onChange={(e) => setRName(e.target.value)} />
              <Input placeholder="Qty needed" value={rQty} onChange={(e) => setRQty(e.target.value)} />
              <div className="md:col-span-2">
                <Input placeholder="Details / notes" value={rDetails} onChange={(e) => setRDetails(e.target.value)} />
              </div>
              <Input
                placeholder="Budget (₹) optional"
                value={rBudget}
                onChange={(e) => setRBudget(e.target.value)}
              />
              <Input
                placeholder="Reference image URL (optional)"
                value={rImageUrl}
                onChange={(e) => setRImageUrl(e.target.value)}
              />
              <div className="md:col-span-2">
                <div className="text-xs text-white/60">Or upload reference image (local backend)</div>
                <input
                  type="file"
                  accept="image/*"
                  disabled={uploading}
                  onChange={async (e) => {
                    const url = await uploadOneImage(e.currentTarget.files?.[0] ?? null)
                    if (url) setRImageUrl(url)
                  }}
                  className="mt-1 block w-full rounded-xl border border-white/10 bg-bg-950 px-3 py-2 text-sm text-white/80 file:mr-3 file:rounded-lg file:border-0 file:bg-white/10 file:px-3 file:py-1.5 file:text-sm file:text-white/80 hover:file:bg-white/15"
                />
              </div>
            </div>

            <Button className="mt-4" onClick={submitRequest} disabled={uploading}>
              Submit request
            </Button>

            <div className="mt-6 text-sm font-semibold">Your requests</div>
            <div className="mt-3 grid gap-2">
              {reqLoading && <div className="text-sm text-white/60">Loading…</div>}
              {!reqLoading && requests.length === 0 && <div className="text-sm text-white/60">No requests yet.</div>}
              {!reqLoading &&
                requests.map((r) => (
                  <div key={r.id} className="rounded-2xl border border-white/10 bg-bg-900/50 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-sm font-semibold">{r.name}</div>
                      <div className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[11px] text-white/70">
                        {r.status}
                      </div>
                    </div>
                    <div className="mt-1 text-xs text-white/60">
                      Qty: {r.qty}
                      {r.budget !== null ? ` • Budget: ₹${r.budget}` : ''}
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
                ))}
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 md:grid-cols-3">
        {[
          { title: 'Total revenue', value: `₹${kpis.totalRevenue}`, icon: DollarSign },
          { title: 'Total orders', value: String(kpis.totalOrders), icon: Truck },
          { title: 'Items sold', value: String(items.reduce((s, x) => s + x.qty, 0)), icon: TrendingUp },
        ].map((k) => (
          <Card key={k.title} className="hover:shadow-neon">
            <CardContent className="pt-5">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs text-white/55">{k.title}</div>
                  <div className="mt-1 text-2xl font-semibold">{k.value}</div>
                </div>
                <k.icon className="h-5 w-5 text-neon-green" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardContent className="pt-5">
          <div className="text-sm font-semibold">Orders from GrowGreen</div>
          <div className="mt-2 text-sm text-white/65">
            Buyers don’t see your identity; you see only the items assigned to you.
          </div>
          <div className="mt-4 overflow-hidden rounded-2xl border border-white/10">
            <div className="grid grid-cols-4 gap-2 bg-white/5 px-4 py-3 text-xs text-white/60">
              <div>Order</div>
              <div>Status</div>
              <div>Items</div>
              <div className="text-right">Total</div>
            </div>
            {!loading && items.length === 0 && (
              <div className="border-t border-white/10 px-4 py-4 text-sm text-white/60">No orders yet.</div>
            )}
            {items.map((it, idx) => (
              <div
                key={`${it.orderId}_${idx}`}
                className="grid grid-cols-4 gap-2 border-t border-white/10 px-4 py-3 text-sm transition-all hover:bg-white/4"
              >
                <div className="font-medium">{it.orderId}</div>
                <div className="text-white/70">{it.status}</div>
                <div className="text-white/70">{it.name} × {it.qty}</div>
                <div className="text-right font-semibold text-neon-cyan">₹{it.price * it.qty}</div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

function StockRow({
  product,
  onSave,
}: {
  product: SellerProduct
  onSave: (productId: string, stockQty: number) => Promise<void>
}) {
  const [v, setV] = useState(String(product.stockQty ?? 0))
  const [saving, setSaving] = useState(false)

  return (
    <div className="grid grid-cols-[1fr_120px_140px] items-center gap-2 border-t border-white/10 px-4 py-3">
      <div className="min-w-0">
        <div className="truncate text-sm font-semibold">{product.name}</div>
        <div className="truncate text-xs text-white/55">{product.slug}</div>
      </div>
      <Input value={v} onChange={(e) => setV(e.target.value)} />
      <Button
        variant="outline"
        disabled={saving}
        onClick={async () => {
          const qty = Number(v)
          if (!Number.isFinite(qty) || qty < 0) return toast.error('Stock must be 0 or more')
          setSaving(true)
          await onSave(product.id, Math.round(qty))
          setSaving(false)
        }}
      >
        Save
      </Button>
    </div>
  )
}
