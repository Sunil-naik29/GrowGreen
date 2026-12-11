import {
  ArrowLeft,
  BarChart3,
  LayoutDashboard,
  Leaf,
  LogOut,
  Package,
  Shield,
  Store,
  BadgeCheck,
  PackageSearch,
  FileText,
  Activity,
  Users,
  ClipboardList,
  Search as SearchIcon,
} from 'lucide-react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import Button from '../components/ui/Button'
import { cn } from '../lib/cn'
import { useAuthStore } from '../stores/authStore'

export default function DashboardLayout() {
  const role = useAuthStore((s) => s.role)
  const logout = useAuthStore((s) => s.logout)
  const navigate = useNavigate()

  const adminGroups = [
    {
      title: 'Overview',
      items: [{ to: '/dashboard/admin', label: 'Dashboard', icon: Shield }],
    },
    {
      title: 'Users & sellers',
      items: [
        { to: '/dashboard/admin/users', label: 'Users', icon: Users },
        { to: '/dashboard/admin/sellers', label: 'Sellers', icon: Store },
        { to: '/dashboard/admin/seller-requests', label: 'Seller Requests', icon: BadgeCheck },
      ],
    },
    {
      title: 'Catalog',
      items: [
        { to: '/dashboard/admin/catalog', label: 'Products', icon: PackageSearch },
        { to: '/dashboard/admin/product-requests', label: 'Product requests', icon: ClipboardList },
      ],
    },
    {
      title: 'Content',
      items: [{ to: '/dashboard/admin/blogs', label: 'Blogs', icon: FileText }],
    },
    {
      title: 'Logs',
      items: [{ to: '/dashboard/admin/activity', label: 'Activity', icon: Activity }],
    },
  ] as const

  const items =
    role === 'SELLER'
      ? [{ to: '/dashboard/seller', label: 'Seller', icon: Store }]
      : role === 'BUYER'
      ? [{ to: '/dashboard/buyer', label: 'Buyer', icon: LayoutDashboard }]
      : []

  return (
    <div className="min-h-screen">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-6 px-4 py-8 md:grid-cols-[260px_1fr]">
        <aside className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-xl">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="grid h-9 w-9 place-items-center rounded-xl bg-neon-cyan/10 ring-1 ring-neon-cyan/25">
                <Leaf className="h-5 w-5 text-neon-cyan" />
              </div>
              <div>
                <div className="text-sm font-semibold">Dashboard</div>
                <div className="text-[11px] text-white/55">{role ? `${role} portal` : 'Private access only'}</div>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate(-1)}
                className="text-white/70"
                aria-label="Go back"
              >
                <ArrowLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  logout()
                  navigate('/')
                }}
                className="text-white/70"
                aria-label="Logout"
              >
                <LogOut className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div className="mt-4">
            <NavLink
              to="/search"
              className={({ isActive }) =>
                cn(
                  'group flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-white/70 transition-all hover:bg-white/6 hover:text-white',
                  isActive && 'bg-white/8 text-white ring-1 ring-neon-green/20'
                )
              }
            >
              <SearchIcon className="h-4 w-4 text-white/55 transition-colors group-hover:text-neon-green" />
              Search
            </NavLink>
          </div>

          {role === 'ADMIN' ? (
            <div className="mt-4 grid gap-4">
              {adminGroups.map((g) => (
                <div key={g.title}>
                  <div className="px-2 text-[11px] font-semibold uppercase tracking-wide text-white/45">
                    {g.title}
                  </div>
                  <div className="mt-2 grid gap-2">
                    {g.items.map((it) => {
                      const Icon = it.icon
                      return (
                        <NavLink
                          key={it.to}
                          to={it.to}
                          className={({ isActive }) =>
                            cn(
                              'group flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-white/70 transition-all hover:bg-white/6 hover:text-white',
                              isActive && 'bg-white/8 text-white ring-1 ring-neon-green/20'
                            )
                          }
                        >
                          <Icon className="h-4 w-4 text-white/55 transition-colors group-hover:text-neon-green" />
                          {it.label}
                        </NavLink>
                      )
                    })}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-4 grid gap-2">
              {items.map((it) => {
                const Icon = it.icon
                return (
                  <NavLink
                    key={it.to}
                    to={it.to}
                    className={({ isActive }) =>
                      cn(
                        'group flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-white/70 transition-all hover:bg-white/6 hover:text-white',
                        isActive && 'bg-white/8 text-white ring-1 ring-neon-green/20'
                      )
                    }
                  >
                    <Icon className="h-4 w-4 text-white/55 transition-colors group-hover:text-neon-green" />
                    {it.label}
                  </NavLink>
                )
              })}
            </div>
          )}

          <div className="mt-6 rounded-xl border border-white/10 bg-bg-900/60 p-3 text-xs text-white/60">
            <div className="flex items-center gap-2">
              <Package className="h-4 w-4 text-neon-green" />
              Seller origin is hidden from buyers by default.
            </div>
            <div className="mt-2 flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-neon-cyan" />
              Reports, analytics & activity logs live here.
            </div>
          </div>
        </aside>

        <main className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-xl md:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
