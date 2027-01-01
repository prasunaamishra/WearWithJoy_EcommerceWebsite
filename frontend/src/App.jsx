import { useEffect, useState } from 'react'
import { Link, Navigate, Outlet, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import Navbar from './components/Navbar.jsx'
import Footer from './components/Footer.jsx'
import AdminDashboard, { AdminOverview } from './components/AdminDashboard.jsx'
import AdminCategoriesPage from './pages/AdminCategoriesPage.jsx'
import AdminProductsPage from './pages/AdminProductsPage.jsx'
import CustomerPage from './pages/CustomerPage.jsx'
import HomePage from './pages/HomePage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import ProductDetailsPage from './pages/ProductDetailsPage.jsx'
import RegisterPage from './pages/RegisterPage.jsx'

function AccessRoute({ user, loading, requiredRole }) {
  const location = useLocation()

  if (loading) {
    return (
      <main className="route-message page-width" aria-live="polite">
        <h1>Checking your access...</h1>
      </main>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  if (requiredRole && user.role !== requiredRole) {
    return <Navigate to={user.role === 'admin' ? '/admin' : '/customer'} replace />
  }

  return <Outlet />
}

function App() {
  const location = useLocation()
  const navigate = useNavigate()
  const [user, setUser] = useState(null)
  const [sessionLoading, setSessionLoading] = useState(true)
  const [sessionError, setSessionError] = useState('')
  const [logoutError, setLogoutError] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [cartCount, setCartCount] = useState(0)
  const isAdminPage = location.pathname.startsWith('/admin')
  const isAuthPage = ['/login', '/register'].includes(location.pathname)

  useEffect(() => {
    async function loadSession() {
      try {
        const response = await fetch('/api/auth/me', { credentials: 'include' })
        if (response.status === 401) return
        if (!response.ok) throw new Error('Could not check your login status.')
        const data = await response.json()
        setUser(data.user)
      } catch (error) {
        setSessionError(error.message || 'Could not connect to the authentication service.')
      } finally {
        setSessionLoading(false)
      }
    }
    loadSession()
  }, [])

  useEffect(() => {
    if (!user || user.role !== 'customer') {
      return
    }
    fetch('/api/customer/cart', { credentials: 'include' })
      .then((response) => response.ok ? response.json() : null)
      .then((data) => {
        if (data) setCartCount(data.items.reduce((total, item) => total + item.quantity, 0))
      })
      .catch(() => {})
  }, [user])

  function handleAuthenticated(authenticatedUser) {
    setUser(authenticatedUser)
    setSessionError('')
    const destination = location.state?.from
    const safeDestination = typeof destination?.pathname === 'string' &&
      destination.pathname.startsWith('/') &&
      !destination.pathname.startsWith('//')
      ? `${destination.pathname}${destination.search || ''}${destination.hash || ''}`
      : authenticatedUser.role === 'admin' ? '/admin' : '/customer'
    navigate(safeDestination, { replace: true })
  }

  async function handleAddToCart(product, size) {
    if (!user) {
      navigate('/login', { state: { from: location } })
      return
    }
    if (user.role !== 'customer') return

    try {
      const response = await fetch('/api/customer/cart', {
        method: 'PUT',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId: product.id, size, quantity: 1 }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.message || 'Could not add this item.')
      setCartCount((count) => count + 1)
    } catch (error) {
      window.alert(error.message || 'Could not add this item.')
    }
  }

  async function handleLogout() {
    setLogoutError('')
    try {
      const response = await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.message || 'Could not log out.')
      setUser(null)
      setCartCount(0)
      navigate('/', { replace: true })
    } catch (error) {
      setLogoutError(error.message || 'Could not connect to the authentication service.')
    }
  }

  return (
    <>
      {!isAdminPage && !isAuthPage && (
        <Navbar
          user={user}
          onLogout={handleLogout}
          logoutError={logoutError}
          cartCount={cartCount}
          searchTerm={searchTerm}
          onSearch={setSearchTerm}
        />
      )}
      {sessionError && <p className="nav-error" role="alert">{sessionError}</p>}
      <Routes>
        <Route path="/" element={<HomePage searchTerm={searchTerm} onAddToCart={handleAddToCart} user={user} />} />
        <Route path="/shop" element={<HomePage searchTerm={searchTerm} onAddToCart={handleAddToCart} user={user} />} />
        <Route path="/products/:id" element={<ProductDetailsPage user={user} onAddToCart={handleAddToCart} />} />
        <Route path="/login" element={<LoginPage onAuthenticated={handleAuthenticated} />} />
        <Route path="/register" element={<RegisterPage onAuthenticated={handleAuthenticated} />} />

        <Route element={<AccessRoute user={user} loading={sessionLoading} requiredRole="customer" />}>
          <Route path="/customer" element={<CustomerPage user={user} onUserUpdated={(updated) => setUser({ ...user, ...updated })} />} />
          <Route path="/cart" element={<CustomerPage initialTab="cart" user={user} onUserUpdated={(updated) => setUser({ ...user, ...updated })} />} />
          <Route path="/checkout" element={<CustomerPage initialTab="cart" user={user} onUserUpdated={(updated) => setUser({ ...user, ...updated })} />} />
          <Route path="/my-orders" element={<CustomerPage initialTab="orders" user={user} onUserUpdated={(updated) => setUser({ ...user, ...updated })} />} />
          <Route path="/profile" element={<CustomerPage initialTab="profile" user={user} onUserUpdated={(updated) => setUser({ ...user, ...updated })} />} />
          <Route path="/favorites" element={<CustomerPage initialTab="favorites" user={user} onUserUpdated={(updated) => setUser({ ...user, ...updated })} />} />
        </Route>

        <Route element={<AccessRoute user={user} loading={sessionLoading} requiredRole="admin" />}>
          <Route path="/admin" element={<AdminDashboard user={user} onLogout={handleLogout} />}>
            <Route index element={<AdminOverview />} />
            <Route path="products" element={<AdminProductsPage />} />
            <Route path="categories" element={<AdminCategoriesPage />} />
          </Route>
        </Route>

        <Route path="*" element={<main className="route-message page-width"><h1>Page not found.</h1><Link to="/">Return home</Link></main>} />
      </Routes>
      {!isAdminPage && !isAuthPage && <Footer />}
    </>
  )
}

export default App
