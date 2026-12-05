import { useEffect, useState } from 'react'

const dashboards = {
  customer: {
    title: 'Your customer space',
    description: 'Customer tools will be available here as those features are built.',
    apiPath: '/api/access/customer',
    features: [
      'Browse products',
      'Use virtual try-on',
      'Receive size recommendations',
      'Manage your cart',
      'Place orders',
      'View your own orders',
    ],
  },
  staff: {
    title: 'Staff workspace',
    description: 'Retail management tools for authorised staff.',
    apiPath: '/api/access/staff',
    features: [
      'Access authorised retail management features',
      'Record physical sales',
      'Perform authorised inventory operations',
      'View relevant orders',
    ],
  },
  admin: {
    title: 'Admin dashboard',
    description: 'Admin access includes all staff permissions plus administration.',
    apiPath: '/api/access/admin',
    features: [
      'All staff permissions',
      'Manage products and suppliers',
      'Manage inventory and orders',
      'Manage users where appropriate',
      'View the dashboard',
    ],
  },
}

function RoleDashboard({ role }) {
  const dashboard = dashboards[role]
  const [accessError, setAccessError] = useState('')

  useEffect(() => {
    let isCurrent = true

    async function checkBackendAccess() {
      try {
        const response = await fetch(dashboard.apiPath, { credentials: 'include' })
        const data = await response.json()
        if (!response.ok) {
          throw new Error(data.message || 'The server denied access to this role page.')
        }
      } catch (error) {
        if (isCurrent) {
          setAccessError(error.message || 'Could not verify access with the server.')
        }
      }
    }

    checkBackendAccess()
    return () => {
      isCurrent = false
    }
  }, [dashboard.apiPath])

  return (
    <main className="role-page page-width">
      <div className="role-page-heading">
        <p className="eyebrow">{role} area</p>
        <h1>{dashboard.title}</h1>
        <p>{dashboard.description}</p>
      </div>

      {accessError ? (
        <p className="access-error" role="alert">{accessError}</p>
      ) : (
        <p className="access-confirmation">
          Your role is verified by the server. These features are not implemented yet.
        </p>
      )}

      <div className="role-feature-grid">
        {dashboard.features.map((feature) => (
          <article className="feature-card role-feature" key={feature}>
            <span className="feature-sparkle" aria-hidden="true">✳</span>
            <h2>{feature}</h2>
            <p>Planned — not available yet.</p>
          </article>
        ))}
      </div>
    </main>
  )
}

export default RoleDashboard
