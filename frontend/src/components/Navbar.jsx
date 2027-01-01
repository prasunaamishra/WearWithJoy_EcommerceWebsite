import { Link } from 'react-router-dom'

function Navbar({ user, onLogout, logoutError, cartCount, searchTerm, onSearch }) {
  return (
    <header className="store-header">
      <div className="announcement-bar">
        <div>
          <span>Free shipping on orders above NPR 3,000</span>
          <span>Easy returns within 7 days</span>
        </div>
        <div className="announcement-links">
          <span>Track Order</span>
          <span>Help</span>
          <span>Contact</span>
        </div>
      </div>
      <nav className="store-navbar" aria-label="Main navigation">
        <Link className="store-brand" to="/" aria-label="Wear with Joy home">
          <span className="store-brand-mark" aria-hidden="true">♙</span>
          <span><strong>WEAR WITH JOY</strong><small>KATHMANDU</small></span>
        </Link>
        <div className="store-nav-links">
          <Link className="store-nav-link is-active" to="/">Home</Link>
          <Link className="store-nav-link" to="/shop">Shop</Link>
          <Link className="store-nav-link" to="/shop">New Arrivals</Link>
          <Link className="store-nav-link" to="/shop">Virtual Fitting Room</Link>
          <Link className="store-nav-link" to="/shop">About</Link>
        </div>
        <div className="store-nav-actions">
          <label className="store-search">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="10.8" cy="10.8" r="6.8" />
              <path d="m16 16 4.5 4.5" />
            </svg>
            <input
              type="search"
              placeholder="Search our outfits..."
              value={searchTerm}
              onChange={(event) => onSearch(event.target.value)}
              aria-label="Search products"
            />
          </label>
          <Link
            className="store-icon-link"
            to={user?.role === 'customer' ? '/favorites' : user?.role === 'admin' ? '/admin' : '/login'}
            state={!user ? { from: { pathname: '/favorites' } } : undefined}
            aria-label="View favorites"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M20.8 8.7c0 4.1-8.8 10-8.8 10s-8.8-5.9-8.8-10a4.4 4.4 0 0 1 8.8-1 4.4 4.4 0 0 1 8.8 1Z" />
            </svg>
          </Link>
          {user ? (
            <>
              <Link className="store-icon-link" to={user.role === 'admin' ? '/admin' : '/profile'} aria-label="Open your account">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <circle cx="12" cy="8" r="3.2" />
                  <path d="M5.5 20c.5-3.5 2.8-5.5 6.5-5.5s6 2 6.5 5.5" />
                </svg>
              </Link>
              <button className="store-account-action" type="button" onClick={onLogout}>Log out</button>
            </>
          ) : (
            <Link
              className="store-icon-link"
              to="/login"
              state={{ from: { pathname: '/profile' } }}
              aria-label="Log in"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="8" r="3.2" />
                <path d="M5.5 20c.5-3.5 2.8-5.5 6.5-5.5s6 2 6.5 5.5" />
              </svg>
            </Link>
          )}
          <Link
            className="store-cart"
            to={user?.role === 'customer' ? '/cart' : '/login'}
            state={!user ? { from: { pathname: '/cart' } } : undefined}
            aria-label={`${cartCount} items in cart`}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M5 8h14l1 12H4L5 8Z" />
              <path d="M9 8V6a3 3 0 0 1 6 0v2" />
            </svg>
            <span className="store-cart-count">{cartCount}</span>
          </Link>
        </div>
      </nav>
      {logoutError && <p className="nav-error" role="alert">{logoutError}</p>}
    </header>
  )
}

export default Navbar
