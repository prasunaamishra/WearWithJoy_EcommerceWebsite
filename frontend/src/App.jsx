import { useEffect, useState } from 'react'
import Navbar from './components/Navbar.jsx'
import Footer from './components/Footer.jsx'
import HomePage from './pages/HomePage.jsx'
import RoleDashboard from './components/RoleDashboard.jsx'
import LoginPage from './pages/LoginPage.jsx'
import RegisterPage from './pages/RegisterPage.jsx'
import CustomerPage from './pages/CustomerPage.jsx'

function getPage() {
  const route = window.location.pathname.replace(/\/+$/, '') || '/'
  const legacyRoute = window.location.hash.startsWith('#/')
    ? window.location.hash.slice(1).split('?')[0]
    : ''
  const pageRoute = route === '/' ? legacyRoute : route
  return ['/login', '/register', '/customer', '/staff', '/admin'].includes(pageRoute)
    ? pageRoute.slice(1)
    : 'home'
}

function homePageForRole(role) {
  return role === 'admin' ? 'admin' : role
}

function getPageRoles(page) {
  if (page === 'staff') return ['staff', 'admin']
  if (page === 'customer' || page === 'admin') return [page]
  return []
}

function App() {
  const [page, setPage] = useState(getPage)
  const [user, setUser] = useState(null)
  const [sessionLoading, setSessionLoading] = useState(true)
  const [sessionError, setSessionError] = useState('')
  const [logoutError, setLogoutError] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [cartCount, setCartCount] = useState(0)

  useEffect(() => {
    function handleLocationChange() {
      setPage(getPage())
    }
    window.addEventListener('popstate', handleLocationChange)
    window.addEventListener('hashchange', handleLocationChange)
    return () => {
      window.removeEventListener('popstate', handleLocationChange)
      window.removeEventListener('hashchange', handleLocationChange)
    }
  }, [])

  useEffect(() => {
    if (!user || user.role !== 'customer') { setCartCount(0); return }
    fetch('/api/customer/cart', { credentials: 'include' }).then((response) => response.ok ? response.json() : null)
      .then((data) => { if (data) setCartCount(data.items.reduce((total, item) => total + item.quantity, 0)) })
      .catch(() => {})
  }, [user])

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

  function handleAuthenticated(authenticatedUser) {
    setUser(authenticatedUser)
    setSessionError('')
    const destination = `/${homePageForRole(authenticatedUser.role)}`
    window.history.pushState({}, '', destination)
    setPage(getPage())
  }

  async function handleAddToCart(product, size) {
    if (!user) { window.location.href = '/login'; return }
    const response = await fetch('/api/customer/cart', { method: 'PUT', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ productId: product.id, size, quantity: 1 }) })
    const data = await response.json()
    if (!response.ok) return window.alert(data.message || 'Could not add this item.')
    setCartCount((count) => count + 1)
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
      window.history.pushState({}, '', '/')
      setPage('home')
    } catch (error) {
      setLogoutError(error.message || 'Could not connect to the authentication service.')
    }
  }

  return (
    <>
      {!['login', 'register'].includes(page) && (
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
      {page === 'login' ? (
        <LoginPage onAuthenticated={handleAuthenticated} />
      ) : page === 'register' ? (
        <RegisterPage onAuthenticated={handleAuthenticated} />
      ) : page === 'home' ? (
        <HomePage
          searchTerm={searchTerm}
          onAddToCart={handleAddToCart}
          user={user}
        />
      ) : sessionLoading ? (
        <main className="route-message page-width" aria-live="polite">
          <h1>Checking your access...</h1>
        </main>
      ) : !user ? (
        <main className="route-message page-width">
          <p className="eyebrow">Sign in required</p>
          <h1>Please log in to continue.</h1>
          <a className="button button-primary" href="/login">Go to login</a>
        </main>
      ) : !getPageRoles(page).includes(user.role) ? (
        <main className="route-message page-width">
          <p className="eyebrow">Access denied</p>
          <h1>Your account does not have access to this page.</h1>
          <a className="button button-primary" href={`/${homePageForRole(user.role)}`}>
            Go to your dashboard
          </a>
        </main>
      ) : page === 'customer' ? (
        <CustomerPage user={user} onUserUpdated={(updated) => setUser({ ...user, ...updated })} />
      ) : (
        <RoleDashboard role={page} />
      )}
      {!['login', 'register'].includes(page) && <Footer />}
    </>
  )
}

export default App
