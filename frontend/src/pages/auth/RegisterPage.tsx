import { CheckCircle2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import toast from 'react-hot-toast'
import { useNavigate, useSearchParams } from 'react-router-dom'
import Button from '../../components/ui/Button'
import { Card, CardContent } from '../../components/ui/Card'
import Input from '../../components/ui/Input'
import { apiFetch } from '../../lib/api'

export default function RegisterPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const type = useMemo<'BUYER' | 'SELLER'>(() => {
    const t = searchParams.get('type')
    return t && t.toUpperCase() === 'SELLER' ? 'SELLER' : 'BUYER'
  }, [searchParams])
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [storeName, setStoreName] = useState('')
  const [city, setCity] = useState('')
  const [address, setAddress] = useState('')
  const [gstOrId, setGstOrId] = useState('')
  const [bankInfo, setBankInfo] = useState('')
  const [createdSellerId, setCreatedSellerId] = useState<string | null>(null)
  const [acceptedTerms, setAcceptedTerms] = useState(false)

  return (
    <div className="mx-auto grid w-full max-w-2xl gap-4">
      <div>
        <div className="text-2xl font-semibold">{type === 'SELLER' ? 'Request seller account' : 'Create buyer account'}</div>
        <div className="mt-1 text-sm text-white/60">
          {type === 'SELLER'
            ? 'Submit your seller details. Admin will approve/reject the request.'
            : 'Buyers can browse freely; login only at checkout.'}
        </div>
      </div>

      <Card>
        <CardContent className="pt-5">
          <div className="grid gap-3 md:grid-cols-2">
            <Input placeholder="Full name" value={fullName} onChange={(e) => setFullName(e.target.value)} />
            <Input placeholder="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            <Input placeholder="Phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
            <Input placeholder="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>

          {type === 'SELLER' && (
            <div className="mt-4 grid gap-3 rounded-2xl border border-white/10 bg-bg-900/60 p-4 md:grid-cols-2">
              <div className="md:col-span-2 text-sm font-semibold">Seller information</div>
              <Input placeholder="Store name" value={storeName} onChange={(e) => setStoreName(e.target.value)} />
              <Input placeholder="City" value={city} onChange={(e) => setCity(e.target.value)} />
              <div className="md:col-span-2">
                <Input placeholder="Address / Pickup location" value={address} onChange={(e) => setAddress(e.target.value)} />
              </div>
              <Input placeholder="GST / ID (optional)" value={gstOrId} onChange={(e) => setGstOrId(e.target.value)} />
              <Input placeholder="Bank account (optional)" value={bankInfo} onChange={(e) => setBankInfo(e.target.value)} />
              <div className="md:col-span-2 text-xs text-white/55">
                After registration, admin will approve/reject your seller account. Until approved, products won’t be visible.
              </div>
            </div>
          )}

          <label className="mt-4 flex items-start gap-2 text-xs text-white/60">
            <input type="checkbox" checked={acceptedTerms} onChange={(e) => setAcceptedTerms(e.target.checked)} />
            <span>
              I agree to the{' '}
              <a className="text-neon-cyan hover:underline" href={type === 'SELLER' ? '/terms/seller' : '/terms/buyer'} target="_blank">
                {type === 'SELLER' ? 'Seller Terms & Conditions' : 'Buyer Terms & Conditions'}
              </a>
              .
            </span>
          </label>

          <Button
            className="mt-5 w-full"
            onClick={async () => {
              try {
                if (!acceptedTerms) {
                  toast.error('Please accept the Terms & Conditions to continue')
                  return
                }
                if (!email && !phone) {
                  toast.error('Email or phone required')
                  return
                }
                if (!password) {
                  toast.error('Password required')
                  return
                }

                if (type === 'BUYER') {
                  await apiFetch<{ id: string }>('/api/auth/register', {
                    method: 'POST',
                    json: { email: email || undefined, phone: phone || undefined, password, fullName: fullName || undefined },
                  })
                  toast.success('Registered successfully')
                  navigate('/login')
                  return
                }

                // Seller registration — show confirmation with sellerProfileId
                const res = await apiFetch<{ id: string; sellerProfileId?: string; sellerStatus?: string }>('/api/auth/register-seller', {
                  method: 'POST',
                  json: {
                    email: email || undefined,
                    phone: phone || undefined,
                    password,
                    fullName: fullName || undefined,
                    storeName,
                    city: city || undefined,
                    address: address || undefined,
                    gstOrId: gstOrId || undefined,
                    bankInfo: bankInfo || undefined,
                  },
                })

                toast.success('Seller registration submitted — pending admin approval')
                setCreatedSellerId(res.sellerProfileId ?? null)
              } catch (e: any) {
                toast.error(e?.message ?? 'Registration failed')
              }
            }}
          >
            <CheckCircle2 className="h-4 w-4" />
            {type === 'SELLER' ? 'Submit seller request' : 'Create account'}
          </Button>

          {type === 'SELLER' && createdSellerId && (
            <div className="mt-4 rounded-2xl border border-neon-green/20 bg-neon-green/10 p-4 text-sm text-white/80">
              Request submitted successfully. Your request id: <span className="font-semibold">{createdSellerId}</span>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
