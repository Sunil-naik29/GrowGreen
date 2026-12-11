import { Edit3, PlusCircle, RefreshCw, Search } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import toast from 'react-hot-toast'
import Button from '../../../components/ui/Button'
import { Card, CardContent } from '../../../components/ui/Card'
import Input from '../../../components/ui/Input'
import { apiFetch, apiUpload } from '../../../lib/api'

type AdminSeller = {
  id: string
  storeName: string
  status: string
}

type AdminProductListItem = {
  id: string
  sellerId: string
  sellerName: string
  type: 'PLANT' | 'PRODUCT'
  name: string
  slug: string
  description: string | null
  price: number
  stockQty: number
  isActive: boolean
  images: string[]
  createdAt: string
  updatedAt: string
}

type AdminProductDetail = AdminProductListItem & {
  tags: string[]
  plantInfo: any
  images: string[]
}

function slugify(input: string) {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '')
}

export default function AdminCatalogPage() {
  const [q, setQ] = useState('')
  const [loading, setLoading] = useState(false)
  const [products, setProducts] = useState<AdminProductListItem[]>([])
  const [sellers, setSellers] = useState<AdminSeller[]>([])
  const [uploading, setUploading] = useState(false)

  const [mode, setMode] = useState<'none' | 'add' | 'edit'>('none')
  const [editingId, setEditingId] = useState<string | null>(null)
  const isEditing = mode === 'edit' && Boolean(editingId)

  // Form
  const [sellerId, setSellerId] = useState('')
  const [type, setType] = useState<'PLANT' | 'PRODUCT'>('PLANT')
  const [name, setName] = useState('')
  const [slug, setSlug] = useState('')
  const [description, setDescription] = useState('')
  const [price, setPrice] = useState('0')
  const [stockQty, setStockQty] = useState('0')
  const [isActive, setIsActive] = useState(true)
  const [tags, setTags] = useState('')
  const [imageUrls, setImageUrls] = useState('') // comma-separated
  const [piQuality, setPiQuality] = useState('')
  const [piClimate, setPiClimate] = useState('')
  const [piWater, setPiWater] = useState('')
  const [piSoil, setPiSoil] = useState('')
  const [piSun, setPiSun] = useState('')
  const [piDuration, setPiDuration] = useState('')
  const [piOrganic, setPiOrganic] = useState('')
  const [piYield, setPiYield] = useState('')

  const selectedSellerName = useMemo(() => {
    return sellers.find((s) => s.id === sellerId)?.storeName ?? ''
  }, [sellers, sellerId])

  async function loadSellers(): Promise<AdminSeller[]> {
    try {
      const r = await apiFetch<AdminSeller[]>('/api/admin/sellers?status=APPROVED')
      const list = Array.isArray(r) ? r : []
      setSellers(list)
      return list
    } catch (e: any) {
      toast.error(e?.message ?? 'Failed to load sellers')
      setSellers([])
      return []
    }
  }

  async function loadProducts(query?: string) {
    setLoading(true)
    try {
      const qs = (query ?? q).trim()
      const url = qs ? `/api/admin/products?q=${encodeURIComponent(qs)}` : '/api/admin/products'
      const r = await apiFetch<AdminProductListItem[]>(url)
      setProducts(Array.isArray(r) ? r : [])
    } catch (e: any) {
      toast.error(e?.message ?? 'Failed to load products')
    } finally {
      setLoading(false)
    }
  }

  function resetForm(firstSellerId?: string) {
    setSellerId(firstSellerId ?? sellers[0]?.id ?? '')
    setType('PLANT')
    setName('')
    setSlug('')
    setDescription('')
    setPrice('0')
    setStockQty('0')
    setIsActive(true)
    setTags('')
    setImageUrls('')
    setPiQuality('')
    setPiClimate('')
    setPiWater('')
    setPiSoil('')
    setPiSun('')
    setPiDuration('')
    setPiOrganic('')
    setPiYield('')
  }

  async function openAdd() {
    const list = sellers.length ? sellers : await loadSellers()
    resetForm(list[0]?.id)
    setMode('add')
    setEditingId(null)
  }

  async function openEdit(id: string) {
    try {
      if (!sellers.length) await loadSellers()
      const p = await apiFetch<AdminProductDetail>(`/api/admin/products/${id}`)
      setMode('edit')
      setEditingId(id)
      setSellerId(p.sellerId)
      setType(p.type)
      setName(p.name)
      setSlug(p.slug)
      setDescription(p.description ?? '')
      setPrice(String(p.price))
      setStockQty(String(p.stockQty))
      setIsActive(Boolean(p.isActive))
      setTags((p.tags ?? []).join(', '))
      setImageUrls((p.images ?? []).join(', '))
      const pi = p.plantInfo ?? {}
      setPiQuality(pi.quality ?? '')
      setPiClimate(pi.climate ?? '')
      setPiWater(pi.waterNeeds ?? '')
      setPiSoil(pi.soil ?? '')
      setPiSun(pi.sunlight ?? '')
      setPiDuration(pi.growthDuration ?? '')
      setPiOrganic(pi.organicChemicalInfo ?? '')
      setPiYield(pi.yieldExpectation ?? '')
    } catch (e: any) {
      toast.error(e?.message ?? 'Failed to load product')
    }
  }

  async function deleteProduct(id: string, name: string) {
    const ok = window.confirm(`Delete product "${name}"? This cannot be undone.`)
    if (!ok) return

    try {
      await apiFetch(`/api/admin/products/${id}`, {
        method: 'DELETE',
      })
      toast.success('Product deleted')
      await loadProducts()
    } catch (e: any) {
      toast.error(e?.message ?? 'Failed to delete product')
    }
  }

  async function submit() {
    try {
      const slugFinal = (slug || slugify(name)).trim()
      if (mode === 'add' && !sellerId) return toast.error('Seller is required')
      if (!name.trim()) return toast.error('Product name required')
      if (!slugFinal) return toast.error('Slug required')

      const priceNum = Number(price)
      const stockNum = Number(stockQty)
      if (!Number.isFinite(priceNum) || priceNum <= 0) return toast.error('Price must be > 0')
      if (!Number.isFinite(stockNum) || stockNum < 0) return toast.error('Stock must be 0 or more')

      const tagsArr = tags
        .split(',')
        .map((x) => x.trim())
        .filter(Boolean)

      const imagesArr = imageUrls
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
      }

      const payload = {
        type,
        name: name.trim(),
        slug: slugFinal,
        description: description.trim() || undefined,
        price: Math.round(priceNum),
        stockQty: Math.round(stockNum),
        isActive,
        tags: tagsArr.length ? tagsArr : undefined,
        plantInfo,
        images: imagesArr.length ? imagesArr : undefined,
      }

      if (mode === 'add') {
        await apiFetch('/api/admin/products', {
          method: 'POST',
          json: { sellerId, ...payload },
        })
        toast.success(`Added product for ${selectedSellerName || 'seller'}`)
      } else if (isEditing && editingId) {
        await apiFetch(`/api/admin/products/${editingId}`, {
          method: 'PUT',
          json: payload,
        })
        toast.success('Updated product')
      }

      setMode('none')
      setEditingId(null)
      await loadProducts()
    } catch (e: any) {
      toast.error(e?.message ?? 'Failed to save product')
    }
  }

  async function uploadImages(files: FileList | null) {
    if (!files || files.length === 0) return
    setUploading(true)
    try {
      const urls: string[] = []
      for (const file of Array.from(files)) {
        const fd = new FormData()
        fd.append('file', file)
        const r = await apiUpload<{ url: string }>('/api/admin/uploads/product-image', fd)
        if (r?.url) urls.push(r.url)
      }

      if (urls.length) {
        const existing = imageUrls
          .split(',')
          .map((x) => x.trim())
          .filter(Boolean)
        const merged = [...existing, ...urls]
        setImageUrls(merged.join(', '))
        toast.success('Image uploaded')
      }
    } catch (e: any) {
      toast.error(e?.message ?? 'Failed to upload image')
    } finally {
      setUploading(false)
    }
  }

  useEffect(() => {
    loadProducts()
    loadSellers()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="grid gap-6">
      <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="text-2xl font-semibold">Manage catalog</div>
          <div className="mt-1 text-sm text-white/60">Admin: add new products and edit existing products.</div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button onClick={openAdd}>
            <PlusCircle className="h-4 w-4" /> Add product
          </Button>
          <Button variant="outline" onClick={() => loadProducts()} disabled={loading}>
            <RefreshCw className="h-4 w-4" /> Refresh
          </Button>
        </div>
      </div>

      <Card>
        <CardContent className="pt-5">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="text-sm font-semibold">Products</div>
            <div className="flex gap-2">
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-3 grid place-items-center text-white/40">
                  <Search className="h-4 w-4" />
                </div>
                <Input
                  className="pl-9"
                  placeholder="Search name/slug/seller..."
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') loadProducts(e.currentTarget.value)
                  }}
                />
              </div>
              <Button
                variant="outline"
                onClick={() => {
                  loadProducts(q)
                }}
              >
                Search
              </Button>
            </div>
          </div>

          <div className="mt-4 grid gap-2">
            {products.length === 0 && <div className="text-sm text-white/60">No products found</div>}
            {products.map((p) => (
              <div
                key={p.id}
                className="flex flex-col gap-2 rounded-2xl border border-white/10 bg-bg-900/50 p-4 md:flex-row md:items-center md:justify-between"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <div className="text-sm font-semibold">{p.name}</div>
                    <div className="text-xs text-white/50">({p.type})</div>
                    {!p.isActive && <div className="text-xs text-red-300">Inactive</div>}
                  </div>
                  <div className="mt-1 text-xs text-white/55">
                    <span className="text-white/70">{p.sellerName}</span> • /p/{p.slug} • ₹{p.price} • stock {p.stockQty}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" onClick={() => openEdit(p.id)}>
                    <Edit3 className="h-4 w-4" /> Edit
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="text-red-300 hover:bg-red-500/10"
                    onClick={() => deleteProduct(p.id, p.name)}
                  >
                    Delete
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {mode !== 'none' && (
        <Card>
          <CardContent className="pt-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-sm font-semibold">{mode === 'add' ? 'Add product (admin)' : 'Edit product (admin)'}</div>
                <div className="mt-1 text-xs text-white/55">
                  {mode === 'add' ? 'Creates a product under an approved seller.' : `Editing: ${editingId}`}
                </div>
              </div>
              <Button
                variant="outline"
                onClick={() => {
                  setMode('none')
                  setEditingId(null)
                }}
              >
                Close
              </Button>
            </div>

            {mode === 'add' ? (
              <div className="mt-4 grid gap-2">
                <div className="text-xs text-white/60">Select seller (approved)</div>
                <select
                  className="rounded-xl border border-white/10 bg-bg-950 px-3 py-2 text-sm text-white/80 outline-none"
                  value={sellerId}
                  onChange={(e) => setSellerId(e.target.value)}
                >
                  {sellers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.storeName} ({s.id.slice(0, 6)}…)
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div className="mt-4 text-xs text-white/60">
                Seller: <span className="text-white/80">{selectedSellerName || '—'}</span>
              </div>
            )}

            <div className="mt-4 grid gap-3 md:grid-cols-2">
              <div className="grid gap-2">
                <div className="text-xs text-white/60">Type</div>
                <div className="flex gap-2">
                  <Button variant={type === 'PLANT' ? 'primary' : 'outline'} onClick={() => setType('PLANT')}>
                    Plant
                  </Button>
                  <Button variant={type === 'PRODUCT' ? 'primary' : 'outline'} onClick={() => setType('PRODUCT')}>
                    Product
                  </Button>
                </div>
              </div>
              <label className="flex items-center gap-2 text-xs text-white/60 md:justify-end">
                <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
                Active (visible in catalog)
              </label>

              <Input
                placeholder="Name"
                value={name}
                onChange={(e) => {
                  setName(e.target.value)
                  if (!slug) setSlug(slugify(e.target.value))
                }}
              />
              <Input placeholder="Slug (unique)" value={slug} onChange={(e) => setSlug(e.target.value)} />
              <Input placeholder="Price (₹)" value={price} onChange={(e) => setPrice(e.target.value)} />
              <Input placeholder="Stock qty" value={stockQty} onChange={(e) => setStockQty(e.target.value)} />
              <div className="md:col-span-2">
                <Input placeholder="Short description" value={description} onChange={(e) => setDescription(e.target.value)} />
              </div>
              <div className="md:col-span-2">
                <Input placeholder="Tags (comma separated)" value={tags} onChange={(e) => setTags(e.target.value)} />
              </div>
              <div className="md:col-span-2">
                <Input
                  placeholder="Image URLs (comma separated)"
                  value={imageUrls}
                  onChange={(e) => setImageUrls(e.target.value)}
                />
              </div>
              <div className="md:col-span-2">
                <div className="text-xs text-white/60">Or upload images (local backend)</div>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  disabled={uploading}
                  onChange={(e) => uploadImages(e.currentTarget.files)}
                  className="mt-1 block w-full rounded-xl border border-white/10 bg-bg-950 px-3 py-2 text-sm text-white/80 file:mr-3 file:rounded-lg file:border-0 file:bg-white/10 file:px-3 file:py-1.5 file:text-sm file:text-white/80 hover:file:bg-white/15"
                />
                <div className="mt-1 text-[11px] text-white/45">
                  Uploads to the server and auto-fills the Image URLs field.
                </div>
              </div>

              <div className="md:col-span-2 mt-2 text-xs text-white/60">Plant info (optional)</div>
              <Input placeholder="Quality" value={piQuality} onChange={(e) => setPiQuality(e.target.value)} />
              <Input placeholder="Climate" value={piClimate} onChange={(e) => setPiClimate(e.target.value)} />
              <Input placeholder="Water needs" value={piWater} onChange={(e) => setPiWater(e.target.value)} />
              <Input placeholder="Soil" value={piSoil} onChange={(e) => setPiSoil(e.target.value)} />
              <Input placeholder="Sunlight" value={piSun} onChange={(e) => setPiSun(e.target.value)} />
              <Input placeholder="Growth duration" value={piDuration} onChange={(e) => setPiDuration(e.target.value)} />
              <Input
                className="md:col-span-2"
                placeholder="Organic/Chemical info"
                value={piOrganic}
                onChange={(e) => setPiOrganic(e.target.value)}
              />
              <Input
                className="md:col-span-2"
                placeholder="Yield expectation"
                value={piYield}
                onChange={(e) => setPiYield(e.target.value)}
              />
            </div>

            <Button className="mt-4" onClick={submit}>
              {mode === 'add' ? 'Create product' : 'Save changes'}
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
