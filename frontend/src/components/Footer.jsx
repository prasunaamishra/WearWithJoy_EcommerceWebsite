import { Link } from 'react-router-dom'

function Footer() {
  return (
    <footer className="store-footer" id="about">
      <div className="store-footer-main">
        <div className="store-footer-brand">
          <a className="store-brand store-footer-logo" href="/">
            <span className="store-brand-mark" aria-hidden="true">♙</span>
            <span><strong>WEAR WITH JOY</strong><small>Boudha, Phulbari Marg, Kathmandu · +977 **********</small></span>
          </a>
        </div>
        <p className="store-footer-tagline">Fashion. Confidence. You.</p>
        <nav className="store-footer-links" aria-label="Footer navigation">
          <Link to="/shop">About</Link>
          <Link to="/shop">Shop</Link>
          <Link to="/shop">Contact</Link>
        </nav>
      </div>
      <div className="store-footer-bottom">
        <span>© 2026 Wear with Joy. All rights reserved.</span>
        <span className="store-footer-legal">Privacy policy · Terms of service</span>
      </div>
    </footer>
  )
}

export default Footer
