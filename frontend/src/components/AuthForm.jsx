import { useState } from 'react'

function AuthForm({ mode, onAuthenticated }) {
  const isRegister = mode === 'register'
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setIsSubmitting(true)

    const formData = new FormData(event.currentTarget)
    const payload = Object.fromEntries(formData.entries())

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

      onAuthenticated(data.user)
    } catch (requestError) {
      setError(requestError.message || 'Could not connect to the authentication service.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="auth-page page-width">
      <section className="auth-panel" aria-labelledby="auth-title">
        <p className="eyebrow">{isRegister ? 'Your feel-good wardrobe awaits' : 'Welcome back'}</p>
        <h1 id="auth-title">{isRegister ? 'Create your account' : 'Log in to Wear with Joy'}</h1>
        <p className="auth-intro">
          {isRegister
            ? 'Join us for easy, joyful style. Your account will be a customer account.'
            : 'Sign in to your account and make yourself at home.'}
        </p>

        <form className="auth-form" onSubmit={handleSubmit}>
          {isRegister && (
            <label>
              Name
              <input
                name="name"
                type="text"
                autoComplete="name"
                minLength="2"
                maxLength="80"
                required
              />
            </label>
          )}
          <label>
            Email
            <input
              name="email"
              type="email"
              autoComplete="email"
              maxLength="254"
              required
            />
          </label>
          <label>
            Password
            <input
              name="password"
              type="password"
              autoComplete={isRegister ? 'new-password' : 'current-password'}
              minLength="8"
              required
            />
            {isRegister && <span className="input-hint">Use at least 8 characters.</span>}
          </label>

          {error && <p className="auth-error" role="alert">{error}</p>}

          <button className="button button-primary auth-submit" type="submit" disabled={isSubmitting}>
            {isSubmitting
              ? 'Please wait...'
              : isRegister
                ? 'Create account'
                : 'Log in'}
          </button>
        </form>

        <p className="auth-switch">
          {isRegister ? 'Already have an account?' : 'New to Wear with Joy?'}{' '}
          <a href={isRegister ? '#/login' : '#/register'}>
            {isRegister ? 'Log in' : 'Create an account'}
          </a>
        </p>
      </section>
      <aside className="auth-aside">
        <span className="auth-aside-flower" aria-hidden="true">✿</span>
        <p>Good clothes.<br /><em>Good mood.</em></p>
        <span className="auth-aside-note">A little joy, in every outfit.</span>
      </aside>
    </main>
  )
}

export default AuthForm
