import { AnimatePresence, motion } from 'framer-motion'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import PublicLayout from './layouts/PublicLayout'
import DashboardLayout from './layouts/DashboardLayout'
import HomePage from './pages/HomePage'
import CatalogPage from './pages/CatalogPage'
import ProductPage from './pages/ProductPage'
import CartPage from './pages/CartPage'
import CheckoutPage from './pages/CheckoutPage'
import SearchPage from './pages/SearchPage'
import LoginPage from './pages/auth/LoginPage'
import RegisterPage from './pages/auth/RegisterPage'
import BuyerTermsPage from './pages/legal/BuyerTermsPage'
import SellerTermsPage from './pages/legal/SellerTermsPage'
import AdminDashboard from './pages/dashboard/admin/AdminDashboard'
import SellerRequestsPage from './pages/dashboard/admin/SellerRequestsPage'
import AdminCatalogPage from './pages/dashboard/admin/AdminCatalogPage'
import AdminProductRequestsPage from './pages/dashboard/admin/AdminProductRequestsPage'
import AdminBlogsPage from './pages/dashboard/admin/AdminBlogsPage'
import AdminActivityLogPage from './pages/dashboard/admin/AdminActivityLogPage'
import AdminUsersPage from './pages/dashboard/admin/AdminUsersPage'
import AdminSellersPage from './pages/dashboard/admin/AdminSellersPage'
import SellerDashboard from './pages/dashboard/seller/SellerDashboard'
import BuyerDashboard from './pages/dashboard/buyer/BuyerDashboard'
import { type Role, useAuthStore } from './stores/authStore'
import type { Variants } from 'framer-motion'

const pageVariants: Variants = {
  initial: { opacity: 0, y: 12, filter: 'blur(6px)' },
  animate: {
    opacity: 1,
    y: 0,
    filter: 'blur(0px)',
    transition: { duration: 0.42, ease: [0.16, 1, 0.3, 1] as [number, number, number, number] },
  },
  exit: { opacity: 0, y: -10, filter: 'blur(6px)', transition: { duration: 0.25 } },
}

function Page({ children }: { children: React.ReactNode }) {
  return (
    <motion.div variants={pageVariants} initial="initial" animate="animate" exit="exit">
      {children}
    </motion.div>
  )
}

function ProtectedRoute({ allowedRoles, children }: { allowedRoles: Role[]; children: React.ReactNode }) {
  const role = useAuthStore((s) => s.role)

  if (!role || !allowedRoles.includes(role)) {
    return <Navigate to="/" replace />
  }

  return <>{children}</>
}

export default function App() {
  const location = useLocation()

  return (
    <div className="min-h-screen bg-bg-950 text-white">
      <div className="pointer-events-none fixed inset-0 bg-radial-glow" />
      <AnimatePresence mode="wait">
        <Routes location={location} key={location.pathname}>
          <Route element={<PublicLayout />}>
            <Route path="/" element={<Page children={<HomePage />} />} />
            <Route path="/search" element={<Page children={<SearchPage />} />} />
            <Route path="/catalog" element={<Page children={<CatalogPage />} />} />
            <Route path="/p/:slug" element={<Page children={<ProductPage />} />} />
            <Route path="/cart" element={<Page children={<CartPage />} />} />
            <Route path="/checkout" element={<Page children={<CheckoutPage />} />} />
            <Route path="/login" element={<Page children={<LoginPage />} />} />
            <Route path="/register" element={<Page children={<RegisterPage />} />} />
            <Route path="/terms/buyer" element={<Page children={<BuyerTermsPage />} />} />
            <Route path="/terms/seller" element={<Page children={<SellerTermsPage />} />} />
          </Route>

          <Route path="/dashboard" element={<DashboardLayout />}>
            <Route
              path="buyer"
              element={
                <ProtectedRoute allowedRoles={['BUYER']}>
                  <Page children={<BuyerDashboard />} />
                </ProtectedRoute>
              }
            />
            <Route
              path="seller"
              element={
                <ProtectedRoute allowedRoles={['SELLER']}>
                  <Page children={<SellerDashboard />} />
                </ProtectedRoute>
              }
            />
            <Route
              path="admin"
              element={
                <ProtectedRoute allowedRoles={['ADMIN']}>
                  <Page children={<AdminDashboard />} />
                </ProtectedRoute>
              }
            />
            <Route
              path="admin/seller-requests"
              element={
                <ProtectedRoute allowedRoles={['ADMIN']}>
                  <Page children={<SellerRequestsPage />} />
                </ProtectedRoute>
              }
            />
            <Route
              path="admin/users"
              element={
                <ProtectedRoute allowedRoles={['ADMIN']}>
                  <Page children={<AdminUsersPage />} />
                </ProtectedRoute>
              }
            />
            <Route
              path="admin/sellers"
              element={
                <ProtectedRoute allowedRoles={['ADMIN']}>
                  <Page children={<AdminSellersPage />} />
                </ProtectedRoute>
              }
            />
            <Route
              path="admin/catalog"
              element={
                <ProtectedRoute allowedRoles={['ADMIN']}>
                  <Page children={<AdminCatalogPage />} />
                </ProtectedRoute>
              }
            />
            <Route
              path="admin/product-requests"
              element={
                <ProtectedRoute allowedRoles={['ADMIN']}>
                  <Page children={<AdminProductRequestsPage />} />
                </ProtectedRoute>
              }
            />
            <Route
              path="admin/blogs"
              element={
                <ProtectedRoute allowedRoles={['ADMIN']}>
                  <Page children={<AdminBlogsPage />} />
                </ProtectedRoute>
              }
            />
            <Route
              path="admin/activity"
              element={
                <ProtectedRoute allowedRoles={['ADMIN']}>
                  <Page children={<AdminActivityLogPage />} />
                </ProtectedRoute>
              }
            />
          </Route>
        </Routes>
      </AnimatePresence>
    </div>
  )
}
