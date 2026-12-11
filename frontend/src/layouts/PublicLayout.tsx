import { ArrowLeft, Leaf, Search, ShoppingBag, Bell } from 'lucide-react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import Button from '../components/ui/Button'
import { cn } from '../lib/cn'
import { useAuthStore } from '../stores/authStore'
import { useEffect, useState } from 'react'
import { apiFetch } from '../lib/api'
import Input from '../components/ui/Input'
import toast from 'react-hot-toast'

function TopNav({ isLoggedIn, logout }: { isLoggedIn: boolean; logout: () => void }) {
  const navigate = useNavigate()
  const role = useAuthStore((s) => s.role)
  const token = useAuthStore((s) => s.token)
  const [pendingCount, setPendingCount] = useState<number>(0)

  function goToOrders() {
    if (!token) {
      navigate('/login?next=/dashboard/buyer')
      return
    }
    // Send user to their relevant dashboard area
    if (role === 'BUYER') navigate('/dashboard/buyer')
    else if (role === 'SELLER') navigate('/dashboard/seller')
    else if (role === 'ADMIN') navigate('/dashboard/admin')
    else navigate('/')
  }

  useEffect(() => {
    let mounted = true
    let t: any
    async function load() {
      if (role === 'ADMIN' && token) {
        try {
          const sellers = await apiFetch('/api/admin/seller-requests?status=PENDING')
          if (!mounted) return
          setPendingCount(Array.isArray(sellers) ? sellers.length : 0)
        } catch (e) {
          // ignore errors
        }
      } else {
        setPendingCount(0)
      }
    }

    load()
    if (role === 'ADMIN' && token) t = setInterval(load, 15000)
    return () => {
      mounted = false
      if (t) clearInterval(t)
    }
  }, [role, token])

  return (
    <header className="sticky top-0 z-50 border-b border-white/8 bg-bg-950/70 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate(-1)}
            className="rounded-xl px-3 py-2 text-sm text-white/75 hover:bg-white/6"
            aria-label="Go back"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <NavLink to="/" className="group flex items-center gap-2">
            <div className="grid h-9 w-9 place-items-center rounded-xl bg-neon-green/12 ring-1 ring-neon-green/30 shadow-neon transition-all duration-300 group-hover:scale-[1.03]">
              <Leaf className="h-5 w-5 text-neon-green" />
            </div>
            <div className="leading-tight">
              <div className="text-sm font-semibold tracking-wide">GrowGreen</div>
              <div className="text-[11px] text-white/55">plants • nursery • care</div>
            </div>
          </NavLink>
        </div>

        <nav className="hidden items-center gap-2 md:flex">
          <NavLink
            to="/catalog"
            className={({ isActive }) =>
              cn(
                'rounded-xl px-3 py-2 text-sm text-white/75 transition-all hover:bg-white/6 hover:text-white',
                isActive && 'bg-white/8 text-white'
              )
            }
          >
            Browse
          </NavLink>
          <NavLink
            to="/register?type=SELLER"
            className={({ isActive }) =>
              cn(
                'rounded-xl px-3 py-2 text-sm text-white/75 transition-all hover:bg-white/6 hover:text-white',
                isActive && 'bg-white/8 text-white'
              )
            }
          >
            Become a Seller
          </NavLink>
          <NavLink
            to="#"
            onClick={(e) => {
              e.preventDefault()
              goToOrders()
            }}
            className={({ isActive }) =>
              cn(
                'rounded-xl px-3 py-2 text-sm text-white/75 transition-all hover:bg-white/6 hover:text-white',
                isActive && 'bg-white/8 text-white'
              )
            }
          >
            {role === 'SELLER' ? 'Seller Panel' : role === 'ADMIN' ? 'Admin Panel' : 'My Orders'}
          </NavLink>
        </nav>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              navigate('/search')
            }}
            className="hidden md:inline-flex"
          >
            <Search className="h-4 w-4" />
            Search
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={goToOrders}
            className="hidden md:inline-flex"
          >
            {role === 'SELLER' ? 'Seller' : role === 'ADMIN' ? 'Admin' : 'My Orders'}
          </Button>
          <Button
            size="sm"
            onClick={() => {
              navigate('/cart')
            }}
          >
            <ShoppingBag className="h-4 w-4" />
            Cart
          </Button>
          {role === 'ADMIN' && (
            <button
              onClick={() => navigate('/dashboard/admin/seller-requests')}
              className="relative rounded-xl px-3 py-2 text-sm text-white/75 hover:bg-white/6"
              aria-label="Pending seller requests"
            >
              <Bell className="h-4 w-4" />
              {pendingCount > 0 && (
                <span className="absolute -top-1 -right-1 inline-flex items-center justify-center rounded-full bg-red-500 px-1.5 py-0.5 text-xs font-semibold leading-none">{pendingCount}</span>
              )}
            </button>
          )}
          {isLoggedIn ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                logout()
                navigate('/')
              }}
              className="rounded-xl px-3 py-2 text-sm text-white/75"
            >
              Logout
            </Button>
          ) : (
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate('/login')}
              className="rounded-xl px-3 py-2 text-sm text-white/75"
            >
              Login
            </Button>
          )}
        </div>
      </div>
    </header>
  )
}

export default function PublicLayout() {
  const token = useAuthStore((s) => s.token)
  const logout = useAuthStore((s) => s.logout)
  const navigate = useNavigate()
  const isLoggedIn = Boolean(token)
  const [newsletterEmail, setNewsletterEmail] = useState('')

  return (
    <div className="relative">
      <TopNav isLoggedIn={isLoggedIn} logout={logout} />
      <main className="mx-auto max-w-6xl px-4 py-10">
        <Outlet />
      </main>
      <footer className="border-t border-white/8 bg-bg-950/40">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 md:grid-cols-4">
          <div className="md:col-span-1">
            <div className="text-sm font-semibold text-white">GrowGreen</div>
            <div className="mt-2 text-sm text-white/55">
              Your trusted plant nursery &amp; farming companion. Buy healthy plants and get guidance to grow better.
            </div>
            <div className="mt-4 text-xs text-white/45">© {new Date().getFullYear()} GrowGreen</div>
          </div>

          <div>
            <div className="text-sm font-semibold text-white">Quick Links</div>
            <div className="mt-3 grid gap-2 text-sm text-white/55">
              <a className="hover:text-white" href="/">
                Home
              </a>
              <a className="hover:text-white" href="/catalog">
                Shop / Catalog
              </a>
              <a className="hover:text-white" href="/search">
                Search
              </a>
              <a className="hover:text-white" href="/register?type=SELLER">
                Become a Seller
              </a>
            </div>
          </div>

          <div>
            <div className="text-sm font-semibold text-white">Customer Support</div>
            <div className="mt-3 grid gap-2 text-sm text-white/55">
              <a className="hover:text-white" href="/terms/buyer">
                Shipping Policy (Buyer Terms)
              </a>
              <a className="hover:text-white" href="/terms/buyer">
                Refund / Replacement Policy
              </a>
              <a className="hover:text-white" href="/terms/seller">
                Seller Terms
              </a>
              {isLoggedIn ? (
                <button
                  className="text-left hover:text-white"
                  onClick={() => {
                    logout()
                    navigate('/')
                  }}
                >
                  Logout
                </button>
              ) : (
                <button className="text-left hover:text-white" onClick={() => navigate('/login')}>
                  Login
                </button>
              )}
            </div>
          </div>

          <div>
            <div className="text-sm font-semibold text-white">Newsletter</div>
            <div className="mt-2 text-sm text-white/55">Get plant care tips and offers.</div>
            <form
              className="mt-3 flex gap-2"
              onSubmit={(e) => {
                e.preventDefault()
                const email = newsletterEmail.trim()
                if (!email) return toast.error('Enter email')
                setNewsletterEmail('')
                toast.success('Subscribed (demo)')
              }}
            >
              <Input value={newsletterEmail} onChange={(e) => setNewsletterEmail(e.target.value)} placeholder="Enter Email" />
              <Button type="submit" variant="outline">
                Subscribe
              </Button>
            </form>
            <div className="mt-2 text-xs text-white/45">Demo only (no email is stored).</div>
          </div>
        </div>
      </footer>
    </div>
  )
}
