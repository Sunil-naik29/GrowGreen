import { Droplets, Leaf, Sun, ShoppingCart } from 'lucide-react'
import toast from 'react-hot-toast'
import { useNavigate, useParams } from 'react-router-dom'
import { useEffect, useState } from 'react'
import Badge from '../components/ui/Badge'
import Button from '../components/ui/Button'
import { Card, CardContent } from '../components/ui/Card'
import { useCartStore } from '../stores/cartStore'
import { apiFetch } from '../lib/api'
import type { ApiProduct, Product } from '../types'
import { toUiProduct } from '../types'
import ProductInfoSections from '../components/ProductInfoSections'
import BuyerAiChatWidget from '../components/BuyerAiChatWidget'

export default function ProductPage() {
  const { slug } = useParams()
  const navigate = useNavigate()
  const [product, setProduct] = useState<Product | null>(null)
  const [loading, setLoading] = useState(false)
  const add = useCartStore((s) => s.add)

  useEffect(() => {
    async function load() {
      if (!slug) return
      setLoading(true)
      try {
        const p = await apiFetch<ApiProduct>(`/api/products/${slug}`)
        setProduct(toUiProduct(p))
      } catch (e: any) {
        setProduct(null)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [slug])

  if (loading) return <div className="text-white/70">Loading product…</div>
  if (!product) return <div className="text-white/70">Product not found.</div>

  const stock = Number(product.stockQty ?? 0)
  const inStock = Number.isFinite(stock) && stock > 0

  return (
    <div className="grid gap-6 md:grid-cols-[1fr_420px] md:items-start">
      <Card className="overflow-hidden">
        <div className="relative aspect-[16/10] overflow-hidden">
          <img
            src={product.image}
            alt={product.name}
            className="h-full w-full object-cover"
            width={1200}
            height={750}
            loading="lazy"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-bg-950/70 via-transparent to-transparent" />
          <div className="absolute left-4 top-4 flex gap-2">
            <Badge className="border-neon-cyan/25 bg-neon-cyan/10">{product.type}</Badge>
            {product.tags?.map((t) => (
              <Badge key={t} className="border-neon-green/25 bg-neon-green/10">
                {t}
              </Badge>
            ))}
          </div>
        </div>
        <CardContent className="pt-5">
          <div className="text-2xl font-semibold">{product.name}</div>
          <div className="mt-2 text-sm text-white/65">{product.description ?? product.shortInfo}</div>

          <ProductInfoSections product={product} />

          {product.plantInfo && (
            <div className="mt-5 grid gap-3 rounded-2xl border border-white/10 bg-bg-900/60 p-4">
              <div className="text-sm font-semibold text-white/85">Plant care</div>
              <div className="grid gap-2 text-sm text-white/70 sm:grid-cols-2">
                <div className="flex items-center gap-2">
                  <Sun className="h-4 w-4 text-neon-cyan" />
                  {product.plantInfo.sunlight}
                </div>
                <div className="flex items-center gap-2">
                  <Droplets className="h-4 w-4 text-neon-green" />
                  {product.plantInfo.watering}
                </div>
                <div className="flex items-center gap-2">
                  <Leaf className="h-4 w-4 text-neon-violet" />
                  {product.plantInfo.soil}
                </div>
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-neon-green" />
                  Difficulty: {product.plantInfo.difficulty}
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-4">
        <Card>
          <CardContent className="pt-5">
            <div className="text-sm text-white/60">Price</div>
            <div className="mt-1 text-3xl font-semibold text-neon-green">₹{product.price}</div>
            <div className="mt-2 text-xs text-white/60">
              {inStock ? `In stock: ${stock}` : 'Out of stock'}
            </div>
            <div className="mt-5 flex gap-2">
              <Button
                className="flex-1"
                disabled={!inStock}
                onClick={() => {
                  if (!inStock) return toast.error('Out of stock')
                  add(product, 1)
                  toast.success('Added to cart')
                }}
              >
                <ShoppingCart className="h-4 w-4" />
                Add to cart
              </Button>
              <Button
                variant="outline"
                disabled={!inStock}
                onClick={() => {
                  if (!inStock) return toast.error('Out of stock')
                  add(product, 1)
                  navigate('/checkout')
                }}
              >
                Buy now
              </Button>
            </div>
            <div className="mt-4 text-xs text-white/55">
              Seller origin is hidden. Orders are fulfilled through GrowGreen.
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-5">
            <div className="text-sm font-semibold">Delivery & support</div>
            <ul className="mt-2 list-disc pl-5 text-sm text-white/65">
              <li>Secure payments (Razorpay)</li>
              <li>Order tracking from dashboard</li>
              <li>Reviews & ratings after delivery</li>
            </ul>
          </CardContent>
        </Card>

        <BuyerAiChatWidget product={product} />
      </div>
    </div>
  )
}
