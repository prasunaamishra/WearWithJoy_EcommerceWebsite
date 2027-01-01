import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'

function AuthForm({ mode, onAuthenticated }) {
  const isRegister = mode === 'register'
  const location = useLocation()
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const [showRegistrationSuccess, setShowRegistrationSuccess] = useState(
    () => !isRegister && new URLSearchParams(location.search).get('registered') === '1',
  )
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setShowRegistrationSuccess(false)

    const formData = new FormData(event.currentTarget)
    const password = formData.get('password')
    if (isRegister && password !== formData.get('confirmPassword')) {
      setError('Your passwords do not match.')
      return
    }

    setIsSubmitting(true)
    const payload = {
      email: formData.get('email'),
      password,
    }
    if (isRegister) payload.name = formData.get('name')

    try {
      const response = await fetch(`/api/auth/${mode}`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      let data
      try {
        data = await response.json()
      } catch {
        throw new Error('The authentication service returned an unreadable response.')
      }

      if (!response.ok) {
        throw new Error(data.message || 'Authentication failed. Please try again.')
      }

      if (isRegister) {
        navigate('/login?registered=1', {
          replace: true,
          state: { from: location.state?.from },
        })
        return
      }

      onAuthenticated(data.user)
    } catch (requestError) {
      setError(requestError.message || 'Could not connect to the authentication service.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="auth-screen">
      <section className="auth-card" aria-labelledby="auth-title">
        <aside className="auth-brand-panel">
          <a className="auth-logo" href="/" aria-label="Wear with Joy home">
            <span aria-hidden="true">♙</span> WEAR WITH JOY
          </a>
          <div className="auth-brand-copy">
            <h2>
              {isRegister
                ? 'Join our Kathmandu fashion community.'
                : 'Welcome back to effortless wardrobe styling.'}
            </h2>
            <p>
              {isRegister
                ? 'Save your measurements for instant size recommendations, track orders, and try outfits virtually.'
                : 'Sign in to access your saved Virtual Fitting Room looks, size profile, and Kathmandu delivery updates.'}
            </p>
          </div>
        </aside>

        <div className="auth-content">
          <div className="auth-form-heading">
            <p className="auth-eyebrow">{isRegister ? 'New customer' : 'Account sign in'}</p>
            <h1 id="auth-title">{isRegister ? 'Create Your Account' : 'Sign In to Your Account'}</h1>
            <p>
              {isRegister
                ? 'Fill in your details below to start shopping with Wear with Joy.'
                : 'Enter your email and password to continue shopping.'}
            </p>
          </div>

          <form className={`auth-form auth-form-${mode}`} onSubmit={handleSubmit}>
            {isRegister && (
              <label className="auth-field auth-field-full">
                Full name
                <input
                  name="name"
                  type="text"
                  autoComplete="name"
                  placeholder="Your full name"
                  minLength="2"
                  maxLength="80"
                  required
                />
              </label>
            )}
            <label className={`auth-field${isRegister ? ' auth-field-full' : ''}`}>
              Email address
              <input
                name="email"
                type="email"
                autoComplete="email"
                placeholder="Enter valid email address"
                maxLength="254"
                required
              />
            </label>
            <label className="auth-field">
              Password
              <input
                name="password"
                type="password"
                autoComplete={isRegister ? 'new-password' : 'current-password'}
                placeholder={isRegister ? 'Create password' : 'Enter your password'}
                minLength="8"
                required
              />
            </label>
            {isRegister && (
              <label className="auth-field">
                Confirm password
                <input
                  name="confirmPassword"
                  type="password"
                  autoComplete="new-password"
                  placeholder="Repeat password"
                  minLength="8"
                  required
                />
              </label>
            )}

            {error && <p className="auth-error" role="alert">{error}</p>}
            {showRegistrationSuccess && (
              <p className="auth-success" role="status">
                Your account was created. Please log in with your email and password.
              </p>
            )}

            <button className="auth-submit" type="submit" disabled={isSubmitting}>
              {isSubmitting
                ? 'Please wait...'
                : isRegister
                  ? 'Create Account'
                  : 'Log In'}
            </button>
          </form>

          <p className="auth-switch">
            {isRegister ? 'Already have an account?' : 'New to Wear with Joy?'}{' '}
            <Link
              to={isRegister ? '/login' : '/register'}
              state={{ from: location.state?.from }}
            >
              {isRegister ? 'Log in' : 'Create an account'}
            </Link>
          </p>
        </div>
      </section>
    </main>
  )
}

export default AuthForm
