import { Link, NavLink, Outlet } from 'react-router-dom'

const adminNavigation = [
  { label: 'Dashboard', path: '/admin' },
  { label: 'Physical Store POS', unavailable: true },
  { label: 'Online Orders', unavailable: true },
  { label: 'Products & Stock', path: '/admin/products' },
  { label: 'Categories', path: '/admin/categories' },
  { label: 'Suppliers', unavailable: true },
  { label: 'Sales & Reports', unavailable: true },
  { label: 'Purchase Returns', unavailable: true },
]

function AdminDashboard({ user, onLogout }) {
  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <Link className="admin-brand" to="/admin">
          <span className="admin-brand-mark" aria-hidden="true">♙</span>
          <span>
            <strong>WEAR WITH JOY</strong>
            <small>Admin Portal</small>
          </span>
        </Link>

        <nav className="admin-navigation" aria-label="Admin navigation">
          {adminNavigation.map((item) => item.path ? (
            <NavLink
              key={item.label}
              to={item.path}
              end={item.path === '/admin'}
              className={({ isActive }) => `admin-nav-link${isActive ? ' is-active' : ''}`}
            >
              <span aria-hidden="true">▣</span>
              {item.label}
            </NavLink>
          ) : (
            <span className="admin-nav-link admin-nav-unavailable" key={item.label} aria-disabled="true">
              <span aria-hidden="true">▣</span>
              {item.label}
            </span>
          ))}
        </nav>

        <div className="admin-user">
          <div>
            <strong>{user.name}</strong>
            <span>Store Admin</span>
          </div>
          <button type="button" onClick={onLogout} aria-label="Log out">↪</button>
        </div>
      </aside>

      <main className="admin-content">
        <Outlet />
      </main>
    </div>
  )
}

export function AdminOverview() {
  const summaryLabels = ['Total Sales', 'Online Orders', 'Store Sales', 'Low-Stock Alerts']

  return (
    <section className="admin-overview">
      <header className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">Store administration</p>
          <h1>Retail and E-Commerce Overview</h1>
          <p>Store summary will appear here as sales and order features are added.</p>
        </div>
      </header>

      <div className="admin-summary-grid">
        {summaryLabels.map((label) => (
          <article className="admin-summary-card" key={label}>
            <span>{label}</span>
            <strong>—</strong>
          </article>
        ))}
      </div>

      <section className="admin-panel admin-activity-panel">
        <div className="admin-panel-heading">
          <h2>Recent activity</h2>
        </div>
        <p className="admin-empty-state">No activity to show yet.</p>
      </section>
    </section>
  )
}

export default AdminDashboard
