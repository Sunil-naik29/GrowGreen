import { Lock, Phone } from 'lucide-react'
import { useState } from 'react'
import toast from 'react-hot-toast'
import { useNavigate, useSearchParams } from 'react-router-dom'
import Button from '../../components/ui/Button'
import { Card, CardContent } from '../../components/ui/Card'
import Input from '../../components/ui/Input'
import { type Role, useAuthStore } from '../../stores/authStore'
import { apiFetch } from '../../lib/api'

export default function LoginPage() {
  const [mode, setMode] = useState<'password' | 'otp'>('password')
  const [emailOrPhone, setEmailOrPhone] = useState('')
  const [password, setPassword] = useState('')
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const setAuth = useAuthStore((s) => s.setAuth)

  return (
    <div className="mx-auto grid w-full max-w-lg gap-4">
      <div>
        <div className="text-2xl font-semibold">Login</div>
        <div className="mt-1 text-sm text-white/60">
          Smooth transitions + secure auth (email/password + phone OTP).
        </div>
      </div>

      <Card>
        <CardContent className="pt-5">
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setMode('password')}
              className={`rounded-xl px-3 py-2 text-sm transition-all ${
                mode === 'password' ? 'bg-white/8 text-white ring-1 ring-neon-green/20' : 'text-white/65 hover:bg-white/6'
              }`}
            >
              <span className="inline-flex items-center gap-2">
                <Lock className="h-4 w-4" /> Password
              </span>
            </button>
            <button
              onClick={() => setMode('otp')}
              className={`rounded-xl px-3 py-2 text-sm transition-all ${
                mode === 'otp' ? 'bg-white/8 text-white ring-1 ring-neon-green/20' : 'text-white/65 hover:bg-white/6'
              }`}
            >
              <span className="inline-flex items-center gap-2">
                <Phone className="h-4 w-4" /> Phone OTP
              </span>
            </button>
          </div>

          <div className="mt-4 grid gap-3">
            {mode === 'password' ? (
              <>
                <Input
                  placeholder="Email or phone"
                  value={emailOrPhone}
                  onChange={(e) => setEmailOrPhone(e.target.value)}
                />
                <Input
                  placeholder="Password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </>
            ) : (
              <>
                <Input placeholder="Phone number" />
                <Input placeholder="Enter OTP (demo)" />
              </>
            )}
          </div>

          <div className="mt-4 rounded-xl border border-white/10 bg-bg-900/40 p-4 text-sm text-white/65">
            Enter your admin, seller, or buyer credentials. Your role is resolved automatically at login.
          </div>

          <Button
            className="mt-5 w-full"
            onClick={async () => {
              try {
                if (mode !== 'password') {
                  toast.error('OTP login is not implemented yet')
                  return
                }
                const r = await apiFetch<{ token: string; role: Role }>('/api/auth/login', {
                  method: 'POST',
                  json: { emailOrPhone, password },
                })
                setAuth(r.token, r.role)
                toast.success(`Logged in as ${r.role}`)
                if (r.role === 'BUYER') {
                  const next = searchParams.get('next')
                  navigate(next || '/', { replace: true })
                } else {
                  navigate(`/dashboard/${r.role.toLowerCase()}`, { replace: true })
                }
              } catch (e: any) {
                toast.error(e?.message ?? 'Login failed')
              }
            }}
          >
            <Lock className="h-4 w-4" />
            Continue
          </Button>

          <div className="mt-4 text-center text-sm text-white/60">
            New here?{' '}
            <a className="text-neon-cyan hover:underline" href="/register">
              Create an account
            </a>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
