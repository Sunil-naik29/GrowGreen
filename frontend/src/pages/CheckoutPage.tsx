import toast from 'react-hot-toast'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Button from '../components/ui/Button'
import { Card, CardContent } from '../components/ui/Card'
import Input from '../components/ui/Input'
import { useCartStore, cartTotal } from '../stores/cartStore'
import { useAuthStore } from '../stores/authStore'
import { apiFetch } from '../lib/api'

export default function CheckoutPage() {
  const navigate = useNavigate()
  const items = useCartStore((s) => s.items)
  const clear = useCartStore((s) => s.clear)
  const total = cartTotal(items)
  const token = useAuthStore((s) => s.token)
  const role = useAuthStore((s) => s.role)

  const [paymentMethod, setPaymentMethod] = useState<'ONLINE' | 'UPI' | 'COD'>('COD')
  const [placing, setPlacing] = useState(false)
  const [onlinePaymentNotConfigured, setOnlinePaymentNotConfigured] = useState(false)
  const [onlinePaymentEnabled, setOnlinePaymentEnabled] = useState<boolean>(false)
  const [onlinePaymentCheckError, setOnlinePaymentCheckError] = useState<string | null>(null)

  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [addressLine, setAddressLine] = useState('')
  const [city, setCity] = useState('')
  const [pincode, setPincode] = useState('')
  const [agree, setAgree] = useState(true)

  const shippingAddress = useMemo(
    () => ({
      fullName,
      phone,
      addressLine,
      city,
      pincode,
      policy: { replacementDays: 3, refund: 'NO_REFUND' },
    }),
    [fullName, phone, addressLine, city, pincode]
  )

  useEffect(() => {
    // Check if Razorpay is configured (requires auth token)
    let mounted = true
    async function checkRazorpay() {
      if (!token) {
        if (mounted) setOnlinePaymentEnabled(false)
        if (mounted) setOnlinePaymentCheckError(null)
        return
      }
      try {
        const key = await apiFetch<{ keyId: string | null }>('/api/orders/razorpay-key')
        if (!mounted) return
        setOnlinePaymentEnabled(Boolean(key?.keyId))
        setOnlinePaymentCheckError(null)
      } catch (e: any) {
        if (!mounted) return
        setOnlinePaymentEnabled(false)
        // Most common non-config cause: logged-in but not a BUYER account (403 Forbidden)
        // apiFetch throws Error(message), where message comes from backend json {message}
        // We keep it to show a better hint than "keys not set".
        setOnlinePaymentCheckError(e?.message ?? 'Failed to check')
      }
    }
    checkRazorpay()
    return () => {
      mounted = false
    }
  }, [token])

  // Better UX: if user chooses ONLINE/UPI but backend is not configured, inform early.
  useEffect(() => {
    if (paymentMethod !== 'COD' && token && onlinePaymentEnabled === false && onlinePaymentCheckError === null) {
      // keys not present (not an error), just not configured
      setOnlinePaymentNotConfigured(true)
    } else if (paymentMethod === 'COD') {
      setOnlinePaymentNotConfigured(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paymentMethod, token, onlinePaymentEnabled, onlinePaymentCheckError])

  const canChooseOnlinePayment = Boolean(token) && role === 'BUYER'

  async function loadRazorpay() {
    if ((window as any).Razorpay) return true
    return await new Promise<boolean>((resolve) => {
      const s = document.createElement('script')
      s.src = 'https://checkout.razorpay.com/v1/checkout.js'
      s.onload = () => resolve(true)
      s.onerror = () => resolve(false)
      document.body.appendChild(s)
    })
  }

  async function placeOrder() {
    if (items.length === 0) return toast.error('Cart is empty')
    if (!agree) return toast.error('Please accept the delivery & replacement policy')
    if (!fullName.trim() || !phone.trim() || !addressLine.trim() || !city.trim() || !pincode.trim()) {
      return toast.error('Please fill delivery details')
    }
    if (!token) {
      toast.error('Please login to place order')
      navigate(`/login?next=/checkout`, { replace: true })
      return
    }

    // If user selected UPI/ONLINE but Razorpay isn't enabled, don't create an order.
    if (paymentMethod !== 'COD' && !onlinePaymentEnabled) {
      toast.error('Online payment is not configured. Please use Cash on Delivery.')
      setPaymentMethod('COD')
      setOnlinePaymentNotConfigured(true)
      return
    }

    // Basic client-side stock check (server will validate again)
    for (const it of items) {
      if (typeof it.product.stockQty === 'number' && it.qty > it.product.stockQty) {
        return toast.error(`Only ${it.product.stockQty} available for "${it.product.name}"`)
      }
      if (typeof it.product.stockQty === 'number' && it.product.stockQty <= 0) {
        return toast.error(`"${it.product.name}" is out of stock`)
      }
    }

    setPlacing(true)
    try {
      const payload = {
        items: items.map((it) => ({ productId: it.product.id, qty: it.qty })),
        shippingAddress,
        paymentMethod,
      }

      const created = await apiFetch<{ orderId: string; amount: number; currency: string; razorpayOrderId: string | null }>(
        '/api/orders/create',
        { method: 'POST', json: payload }
      )

      if (paymentMethod === 'COD') {
        toast.success('Order placed (Cash on Delivery)')
        clear()
        navigate('/dashboard/buyer', { replace: true })
        return
      }

      // ONLINE / UPI payment via Razorpay
      const key = await apiFetch<{ keyId: string | null }>('/api/orders/razorpay-key')
      if (!key.keyId || !created.razorpayOrderId) {
        toast.error('Online payment is not configured. Please use Cash on Delivery.')
        setPaymentMethod('COD')
        setOnlinePaymentNotConfigured(true)
        return
      }

      const ok = await loadRazorpay()
      if (!ok) {
        toast.error('Failed to load Razorpay. Please try again.')
        return
      }

      const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)
      if (paymentMethod === 'UPI' && !isMobile) {
        toast('Tip: PhonePe/Paytm/GPay app list shows on mobile. On desktop, UPI usually works via QR/UPI ID.')
      }

      const rzp = new (window as any).Razorpay({
        key: key.keyId,
        // Razorpay expects amount in paise (integer)
        amount: Math.round(created.amount * 100),
        currency: created.currency || 'INR',
        name: 'GrowGreen',
        description: paymentMethod === 'UPI' ? 'UPI payment' : 'Order payment',
        order_id: created.razorpayOrderId,
        // Razorpay prefers a 10-digit contact number.
        prefill: { name: fullName, contact: phone.replace(/\D/g, '').slice(-10) },
        notes: { orderId: created.orderId },
        /**
         * If user chooses UPI, show ONLY UPI on Razorpay Checkout.
         *
         * Razorpay Standard Checkout already supports all major UPI apps (PhonePe/Google Pay/Paytm/BHIM etc.)
         * under the UPI section on supported devices. On desktop, it typically shows UPI ID / QR instead of app list.
         *
         * Using `config.display` is more reliable than forcing `method` flags, and helps avoid
         * "No appropriate payment method found" on some accounts/devices.
         */
        config:
          paymentMethod === 'UPI'
            ? {
                display: {
                  blocks: {
                    upiBlock: {
                      name: 'Pay using UPI',
                      instruments: [{ method: 'upi' }],
                    },
                  },
                  // Put UPI first, but keep default blocks on desktop so the checkout never becomes "empty".
                  sequence: ['block.upiBlock'],
                  preferences: { show_default_blocks: !isMobile },
                },
              }
            : undefined,
        handler: async (resp: any) => {
          try {
            await apiFetch('/api/orders/verify', {
              method: 'POST',
              json: {
                orderId: created.orderId,
                razorpayOrderId: resp.razorpay_order_id,
                razorpayPaymentId: resp.razorpay_payment_id,
                razorpaySignature: resp.razorpay_signature,
              },
            })
            toast.success('Payment successful')
            clear()
            navigate('/dashboard/buyer', { replace: true })
          } catch (e: any) {
            toast.error(e?.message ?? 'Payment verification failed')
          }
        },
        modal: {
          ondismiss: () => toast('Payment cancelled'),
        },
      })

      // Capture Razorpay errors (helps debug issues like "No appropriate payment method found")
      rzp.on('payment.failed', (resp: any) => {
        // Log full payload for debugging
        // eslint-disable-next-line no-console
        console.error('razorpay.payment.failed', resp)
        const msg =
          resp?.error?.description ||
          resp?.error?.reason ||
          resp?.error?.code ||
          'Payment failed'
        toast.error(msg)
      })

      rzp.open()
    } catch (e: any) {
      toast.error(e?.message ?? 'Failed to place order')
    } finally {
      setPlacing(false)
    }
  }

  return (
    <div className="grid gap-6 md:grid-cols-[1fr_360px] md:items-start">
      <div className="grid gap-4">
        <div>
          <div className="text-2xl font-semibold">Checkout</div>
          <div className="mt-1 text-sm text-white/60">
            Delivery + Cash on Delivery (COD) + Online payment. Replacement: 3 days. No refund.
          </div>
        </div>

        <Card>
          <CardContent className="pt-5">
            <div className="text-sm font-semibold">Delivery details</div>
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              <Input placeholder="Full name" value={fullName} onChange={(e) => setFullName(e.target.value)} />
              <Input placeholder="Phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
              <div className="md:col-span-2">
                <Input placeholder="Address line" value={addressLine} onChange={(e) => setAddressLine(e.target.value)} />
              </div>
              <Input placeholder="City" value={city} onChange={(e) => setCity(e.target.value)} />
              <Input placeholder="Pincode" value={pincode} onChange={(e) => setPincode(e.target.value)} />
            </div>
            <div className="mt-5 text-xs text-white/55">
              Estimated delivery: 3–5 working days (demo). Replacement: 3 days after delivery. No refund.
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-5">
            <div className="text-sm font-semibold">Payment</div>
            <div className="mt-2 text-sm text-white/65">
              Choose payment method like Flipkart: Cash on Delivery or Online (Razorpay).
            </div>
            <div className="mt-4 grid gap-2">
              <label className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-white/10 bg-bg-900/50 p-4">
                <div>
                  <div className="text-sm font-semibold">Cash on Delivery (COD)</div>
                  <div className="mt-1 text-xs text-white/55">Pay when product is delivered.</div>
                </div>
                <input
                  type="radio"
                  name="payment"
                  checked={paymentMethod === 'COD'}
                  onChange={() => {
                    setPaymentMethod('COD')
                    setOnlinePaymentNotConfigured(false)
                  }}
                />
              </label>
              <label className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-white/10 bg-bg-900/50 p-4">
                <div>
                  <div className="text-sm font-semibold">UPI (Razorpay)</div>
                  <div className="mt-1 text-xs text-white/55">Pay using any UPI app (PhonePe / GPay / Paytm).</div>
                </div>
                <input
                  type="radio"
                  name="payment"
                  disabled={!canChooseOnlinePayment}
                  checked={paymentMethod === 'UPI'}
                  onChange={() => {
                    setPaymentMethod('UPI')
                    setOnlinePaymentNotConfigured(false)
                  }}
                />
              </label>
              <label className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-white/10 bg-bg-900/50 p-4">
                <div>
                  <div className="text-sm font-semibold">Online payment (Razorpay)</div>
                  <div className="mt-1 text-xs text-white/55">UPI / Card / NetBanking (requires keys set in backend).</div>
                </div>
                <input
                  type="radio"
                  name="payment"
                  disabled={!canChooseOnlinePayment}
                  checked={paymentMethod === 'ONLINE'}
                  onChange={() => {
                    setPaymentMethod('ONLINE')
                    setOnlinePaymentNotConfigured(false)
                  }}
                />
              </label>
            </div>

            {(!token || !canChooseOnlinePayment || !onlinePaymentEnabled) && (
              <div className="mt-3 text-xs text-white/55">
                {!token ? (
                  <>Login as a buyer to enable UPI / Online payment options.</>
                ) : role !== 'BUYER' ? (
                  <>UPI / Online payment is available only for buyer accounts. Please login as a buyer.</>
                ) : onlinePaymentCheckError === 'Forbidden' ? (
                  <>UPI / Online payment is available only for buyer accounts. Please login as a buyer.</>
                ) : onlinePaymentCheckError ? (
                  <>Unable to check online payment configuration. Please ensure the backend is running and Razorpay keys are set.</>
                ) : (
                  <>
                    Online payment / UPI is disabled (Razorpay keys not set in backend <code>.env</code>). Use COD or configure Razorpay.
                  </>
                )}
              </div>
            )}

            {onlinePaymentNotConfigured && (
              <div className="mt-4 rounded-2xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-white/80">
                <div className="font-semibold">Online payment is not configured</div>
                <div className="mt-1 text-xs text-white/70">Please use Cash on Delivery or go back to the previous page.</div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      navigate(-1)
                    }}
                  >
                    Go back
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => {
                      setPaymentMethod('COD')
                      setOnlinePaymentNotConfigured(false)
                    }}
                  >
                    Continue with COD
                  </Button>
                </div>
              </div>
            )}

            <label className="mt-4 flex items-start gap-2 text-xs text-white/60">
              <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
              <span>
                I accept: Delivery in 3–5 days (demo), Replacement within 3 days of delivery, and No refund.
              </span>
            </label>

            <Button className="mt-4" disabled={items.length === 0 || placing} onClick={placeOrder}>
              {paymentMethod === 'COD'
                ? `Place order (COD) ₹${total}`
                : paymentMethod === 'UPI'
                ? `Pay via UPI ₹${total}`
                : `Pay ₹${total}`}
            </Button>
          </CardContent>
        </Card>
      </div>

      <Card className="sticky top-24">
        <CardContent className="pt-5">
          <div className="text-sm font-semibold">Order summary</div>
          <div className="mt-4 grid gap-2 text-sm text-white/70">
            {items.map((it) => (
              <div key={it.product.id} className="flex items-center justify-between gap-3">
                <div className="line-clamp-1">
                  {it.product.name} × {it.qty}
                </div>
                <div className="text-white/80">₹{it.product.price * it.qty}</div>
              </div>
            ))}
            <div className="my-2 h-px bg-white/10" />
            <div className="flex items-center justify-between">
              <span>Delivery</span>
              <span className="text-white/60">Free (demo)</span>
            </div>
            <div className="flex items-center justify-between text-base font-semibold">
              <span>Total</span>
              <span className="text-neon-green">₹{total}</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
