import { Minus, Plus, Trash2 } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import Button from '../components/ui/Button'
import { Card, CardContent } from '../components/ui/Card'
import { useCartStore, cartTotal } from '../stores/cartStore'

export default function CartPage() {
  const navigate = useNavigate()
  const items = useCartStore((s) => s.items)
  const setQty = useCartStore((s) => s.setQty)
  const remove = useCartStore((s) => s.remove)

  const total = cartTotal(items)

  return (
    <div className="grid gap-6 md:grid-cols-[1fr_360px] md:items-start">
      <div className="grid gap-4">
        <div>
          <div className="text-2xl font-semibold">Your cart</div>
          <div className="mt-1 text-sm text-white/60">Smooth checkout with secure payment.</div>
        </div>

        {items.length === 0 ? (
          <Card>
            <CardContent className="pt-5">
              <div className="text-white/70">Your cart is empty.</div>
              <div className="mt-3">
                <Button onClick={() => navigate('/catalog')}>Browse catalog</Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          items.map((it) => (
            <Card key={it.product.id} className="overflow-hidden">
              <CardContent className="pt-5">
                <div className="flex gap-4">
                  <img
                    src={it.product.image}
                    alt={it.product.name}
                    className="h-20 w-24 cursor-pointer rounded-xl object-cover ring-1 ring-white/10 transition-all hover:opacity-90"
                    onClick={() => navigate(`/p/${it.product.slug}`)}
                  />
                  <div className="flex-1">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <button
                          type="button"
                          className="text-left text-sm font-semibold hover:underline"
                          onClick={() => navigate(`/p/${it.product.slug}`)}
                        >
                          {it.product.name}
                        </button>
                        <div className="mt-1 text-xs text-white/55">{it.product.shortInfo}</div>
                        {typeof it.product.stockQty === 'number' && (
                          <div className="mt-1 text-[11px] text-white/45">
                            {it.product.stockQty > 0 ? `In stock: ${it.product.stockQty}` : 'Out of stock'}
                          </div>
                        )}
                      </div>
                      <div className="text-sm font-semibold text-neon-green">
                        ₹{it.product.price * it.qty}
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-between">
                      <div className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-bg-900/60 p-1">
                        <button
                          className="grid h-8 w-8 place-items-center rounded-lg text-white/70 transition-all hover:bg-white/6 hover:text-white"
                          onClick={() => setQty(it.product.id, it.qty - 1)}
                        >
                          <Minus className="h-4 w-4" />
                        </button>
                        <div className="min-w-10 text-center text-sm">{it.qty}</div>
                        <button
                          className="grid h-8 w-8 place-items-center rounded-lg text-white/70 transition-all hover:bg-white/6 hover:text-white"
                          disabled={typeof it.product.stockQty === 'number' ? it.qty >= it.product.stockQty : false}
                          onClick={() => setQty(it.product.id, it.qty + 1)}
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                      </div>

                      <button
                        className="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-xs text-white/60 transition-all hover:bg-white/6 hover:text-white"
                        onClick={() => remove(it.product.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      <Card className="sticky top-24">
        <CardContent className="pt-5">
          <div className="text-sm font-semibold">Summary</div>
          <div className="mt-4 grid gap-2 text-sm text-white/70">
            <div className="flex items-center justify-between">
              <span>Subtotal</span>
              <span>₹{total}</span>
            </div>
            <div className="flex items-center justify-between">
              <span>Shipping</span>
              <span className="text-white/55">Calculated at checkout</span>
            </div>
            <div className="my-2 h-px bg-white/10" />
            <div className="flex items-center justify-between text-base font-semibold">
              <span>Total</span>
              <span className="text-neon-green">₹{total}</span>
            </div>
          </div>
          <Button
            className="mt-5 w-full"
            disabled={items.length === 0}
            onClick={() => navigate('/checkout')}
          >
            Continue to checkout
          </Button>
          <div className="mt-3 text-xs text-white/55">Payments will be handled via Razorpay.</div>
        </CardContent>
      </Card>
    </div>
  )
}
