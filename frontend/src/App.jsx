import { useEffect, useState } from 'react'
import Navbar from './components/Navbar.jsx'
import FeatureCard from './components/FeatureCard.jsx'
import Footer from './components/Footer.jsx'
import RoleDashboard from './components/RoleDashboard.jsx'
import LoginPage from './pages/LoginPage.jsx'
import RegisterPage from './pages/RegisterPage.jsx'

const features = [
  {
    number: '01',
    title: 'Made for your everyday',
    description:
      'Easy-to-love pieces that feel just right, from slow mornings to busy afternoons.',
  },
  {
    number: '02',
    title: 'A little more you',
    description:
      'Thoughtful colors and lovely details to help your personal style shine.',
  },
  {
    number: '03',
    title: 'Comfort comes first',
    description:
      'Feel-good fashion designed to keep up with you and the moments that matter.',
  },
]

function getPage() {
  const route = window.location.hash.slice(1).split('?')[0]
  return ['/login', '/register', '/customer', '/staff', '/admin'].includes(route)
    ? route.slice(1)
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
  const [backendStatus, setBackendStatus] = useState('checking')

  useEffect(() => {
    const controller = new AbortController()

    async function checkBackend() {
      try {
        const response = await fetch('/api/test', { signal: controller.signal })
        if (!response.ok) throw new Error('Backend health check failed.')
        await response.json()
        setBackendStatus('connected')
      } catch (error) {
        if (error.name !== 'AbortError') {
          setBackendStatus('disconnected')
        }
      }
    }

    checkBackend()
    const intervalId = window.setInterval(checkBackend, 5000)
    return () => {
      controller.abort()
      window.clearInterval(intervalId)
    }
  }, [])

  useEffect(() => {
    function handleHashChange() {
      setPage(getPage())
    }
    window.addEventListener('hashchange', handleHashChange)
    return () => window.removeEventListener('hashchange', handleHashChange)
  }, [])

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
    window.location.hash = `#/${homePageForRole(authenticatedUser.role)}`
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
      window.location.hash = '#home'
    } catch (error) {
      setLogoutError(error.message || 'Could not connect to the authentication service.')
    }
  }

  return (
    <>
      <Navbar
        user={user}
        onLogout={handleLogout}
        logoutError={logoutError}
        backendStatus={backendStatus}
      />
      {sessionError && <p className="nav-error" role="alert">{sessionError}</p>}
      {page === 'login' ? (
        <LoginPage onAuthenticated={handleAuthenticated} />
      ) : page === 'register' ? (
        <RegisterPage onAuthenticated={handleAuthenticated} />
      ) : page === 'home' ? (
        <main>
          <section className="hero page-width" id="home">
            <div className="hero-copy">
              <p className="eyebrow">A little joy, in every outfit</p>
              <h1>
                Get dressed.
                <br />
                Feel <span>like you.</span>
              </h1>
              <p className="hero-description">
                Discover feel-good styles for wherever the day takes you.
                Thoughtful details, easy comfort, and a little extra joy.
              </p>
              <a className="button button-primary" href="#shop">
                Shop now <span aria-hidden="true">→</span>
              </a>
              <p className="hero-note">Your next favorite outfit is waiting.</p>
            </div>

            <div className="hero-art" role="img" aria-label="Illustration of a pink dress on a clothing rack">
              <div className="art-sun" />
              <div className="art-caption">The feel-good edit</div>
              <div className="art-rack">
                <span className="rack-top" />
                <span className="rack-side rack-side-left" />
                <span className="rack-side rack-side-right" />
                <span className="rack-foot rack-foot-left" />
                <span className="rack-foot rack-foot-right" />
              </div>
              <div className="dress-hanger" />
              <div className="dress">
                <span className="dress-neck" />
                <span className="dress-waist" />
              </div>
              <div className="art-flower flower-one" aria-hidden="true">✿</div>
              <div className="art-flower flower-two" aria-hidden="true">✳</div>
              <div className="art-label">made to feel lovely</div>
            </div>
          </section>

          <section className="features-section" id="shop">
            <div className="page-width">
              <div className="section-heading">
                <p className="eyebrow">The Wear with Joy feeling</p>
                <h2>Style that feels like a good day.</h2>
                <p>
                  Getting dressed should feel easy, personal, and a little bit
                  special. That is what we are here for.
                </p>
              </div>
              <div className="feature-grid">
                {features.map((feature) => (
                  <FeatureCard key={feature.number} {...feature} />
                ))}
              </div>
            </div>
          </section>

          <section className="about-section page-width" id="about">
            <span className="about-flower" aria-hidden="true">✿</span>
            <p>
              Wear what makes you <span>happy.</span>
            </p>
            <span className="about-flower" aria-hidden="true">✿</span>
          </section>
        </main>
      ) : sessionLoading ? (
        <main className="route-message page-width" aria-live="polite">
          <h1>Checking your access...</h1>
        </main>
      ) : !user ? (
        <main className="route-message page-width">
          <p className="eyebrow">Sign in required</p>
          <h1>Please log in to continue.</h1>
          <a className="button button-primary" href="#/login">Go to login</a>
        </main>
      ) : !getPageRoles(page).includes(user.role) ? (
        <main className="route-message page-width">
          <p className="eyebrow">Access denied</p>
          <h1>Your account does not have access to this page.</h1>
          <a className="button button-primary" href={`#/${homePageForRole(user.role)}`}>
            Go to your dashboard
          </a>
        </main>
      ) : (
        <RoleDashboard role={page} />
      )}
      {!['login', 'register'].includes(page) && <Footer />}
    </>
  )
}

export default App
