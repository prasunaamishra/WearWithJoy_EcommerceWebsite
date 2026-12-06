function Navbar({ user, onLogout, logoutError, backendStatus }) {
  return (
    <header className="site-header">
      <nav className="navbar page-width" aria-label="Main navigation">
        <a className="brand" href="#home" aria-label="Wear with Joy home">
          <span className="brand-mark" aria-hidden="true">w</span>
          <span>wear with joy</span>
        </a>

        <div className="nav-links">
          <a className="nav-link active" href="#home">Home</a>
          <a className="nav-link" href="#shop">Shop</a>
          <a className="nav-link" href="#about">About</a>
        </div>

        <div className="nav-actions">
          {user ? (
            <>
              <a
                className="nav-dashboard"
                href={`#/${user.role === 'admin' ? 'admin' : user.role}`}
              >
                Dashboard
              </a>
              <span className="nav-user">Hi, {user.name}</span>
              <button className="nav-login" type="button" onClick={onLogout}>
                Logout
              </button>
            </>
          ) : (
            <a className="nav-login" href="#/login">Login</a>
          )}
          <button className="cart-button" type="button" aria-label="Cart, empty">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M3.5 4.5h2l2.1 10.1a2 2 0 0 0 2 1.6h7.6a2 2 0 0 0 1.9-1.5L21 8H7" />
              <circle cx="10" cy="20" r="1" />
              <circle cx="18" cy="20" r="1" />
            </svg>
            <span>Cart</span>
            <span className="cart-count">0</span>
          </button>
        </div>
      </nav>
      <p className={`backend-connection backend-connection-${backendStatus}`} role="status">
        Frontend / Backend: {backendStatus}
      </p>
      {logoutError && <p className="nav-error" role="alert">{logoutError}</p>}
    </header>
  )
}

export default Navbar
