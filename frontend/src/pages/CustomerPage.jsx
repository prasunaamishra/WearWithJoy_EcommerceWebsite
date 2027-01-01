import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

const money = (amount) => `NPR ${Number(amount || 0).toLocaleString('en-IN')}`

function CustomerPage({ user, onUserUpdated, initialTab = 'overview' }) {
  const navigate = useNavigate()
  const [tab, setTab] = useState(initialTab)
  const [cart, setCart] = useState([])
  const [orders, setOrders] = useState([])
  const [favorites, setFavorites] = useState([])
  const [profile, setProfile] = useState({ name: user.name, email: user.email, phone: '', address: '' })
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const request = useCallback(async (path, options = {}) => {
    const response = await fetch(`/api/customer${path}`, { credentials: 'include', ...options,
      headers: { ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...options.headers } })
    const data = await response.json()
    if (!response.ok) throw new Error(data.message || 'Could not complete that request.')
    return data
  }, [])

  async function refresh() {
    const [account, savedCart, savedOrders, savedFavorites] = await Promise.all([request('/account'), request('/cart'), request('/orders'), request('/favorites')])
    setProfile(account.user); setCart(savedCart.items); setOrders(savedOrders.orders); setFavorites(savedFavorites.products)
  }

  useEffect(() => {
    let isMounted = true
    Promise.all([
      request('/account'),
      request('/cart'),
      request('/orders'),
      request('/favorites'),
    ])
      .then(([account, savedCart, savedOrders, savedFavorites]) => {
        if (!isMounted) return
        setProfile(account.user)
        setCart(savedCart.items)
        setOrders(savedOrders.orders)
        setFavorites(savedFavorites.products)
      })
      .catch((requestError) => {
        if (isMounted) setError(requestError.message)
      })
    return () => { isMounted = false }
  }, [request])

  async function removeItem(item) {
    try { await request(`/cart/${item.productId}/${encodeURIComponent(item.size)}`, { method: 'DELETE' }); await refresh() }
    catch (e) { setError(e.message) }
  }

  async function checkout(event) {
    event.preventDefault(); setBusy(true); setError(''); setNotice('')
    try { await request('/orders', { method: 'POST', body: JSON.stringify({ address: profile.address, phone: profile.phone }) }); await refresh(); setNotice('Your order has been placed.') }
    catch (e) { setError(e.message) } finally { setBusy(false) }
  }

  async function saveProfile(event) {
    event.preventDefault(); setBusy(true); setError(''); setNotice('')
    try { const data = await request('/account', { method: 'PATCH', body: JSON.stringify({ name: profile.name, phone: profile.phone, address: profile.address }) }); setProfile(data.user); onUserUpdated(data.user); setNotice('Your details have been saved.') }
    catch (e) { setError(e.message) } finally { setBusy(false) }
  }

  function selectTab(nextTab) {
    const routes = {
      overview: '/customer',
      orders: '/my-orders',
      cart: '/cart',
      favorites: '/favorites',
      profile: '/profile',
    }
    setTab(nextTab)
    setError('')
    setNotice('')
    navigate(routes[nextTab])
  }

  const tabs = [['overview', 'Overview'], ['orders', `Orders (${orders.length})`], ['cart', `Cart (${cart.reduce((n, i) => n + i.quantity, 0)})`], ['favorites', `Favorites (${favorites.length})`], ['profile', 'My details']]
  return <main className="customer-page store-content">
    <div className="customer-heading"><p className="store-eyebrow">Your Wear with Joy account</p><h1>Welcome, {profile.name.split(' ')[0]}</h1><p>Keep your shopping, delivery details, and orders together.</p></div>
    <nav className="customer-tabs" aria-label="Customer account">{tabs.map(([id, label]) => <button type="button" key={id} className={tab === id ? 'is-selected' : ''} onClick={() => selectTab(id)}>{label}</button>)}</nav>
    {error && <p className="account-message account-error" role="alert">{error}</p>}{notice && <p className="account-message" role="status">{notice}</p>}
    {tab === 'overview' && <section className="customer-panels"><article className="customer-panel"><p className="store-eyebrow">Your bag</p><h2>{cart.reduce((n, i) => n + i.quantity, 0)} items</h2><p>{cart.length ? `Bag total ${money(cart.reduce((n, i) => n + i.price * i.quantity, 0))}` : 'Your cart is ready for something lovely.'}</p><button className="store-button store-button-primary" onClick={() => setTab('cart')}>Review cart</button></article><article className="customer-panel"><p className="store-eyebrow">Recent orders</p><h2>{orders.length ? `${orders.length} orders` : 'Your first order is waiting'}</h2><p>{orders[0] ? `Latest: ${orders[0].status} · ${money(orders[0].total)}` : 'When you place an order, its progress will appear here.'}</p><button className="store-button store-button-light" onClick={() => setTab('orders')}>View orders</button></article><article className="customer-panel"><p className="store-eyebrow">Account</p><h2>{profile.name}</h2><p>{profile.email}<br />{profile.address || 'Add your delivery details'}</p><button className="store-button store-button-light" onClick={() => setTab('profile')}>Edit details</button></article></section>}
    {tab === 'cart' && <section className="account-section"><h2>Your cart</h2>{!cart.length ? <p className="account-empty">Your cart is empty. <Link to="/shop">Browse the collection</Link>.</p> : <><div className="account-list">{cart.map((item) => <article className="account-row" key={`${item.productId}-${item.size}`}>{item.imageUrl && <img src={item.imageUrl} alt=""/>}<div><h3>{item.name}</h3><p>Size {item.size} · Qty {item.quantity} · {money(item.price * item.quantity)}</p></div><button className="text-link" onClick={() => removeItem(item)}>Remove</button></article>)}</div><form className="checkout-form" onSubmit={checkout}><h3>Delivery details</h3><label>Phone number<input required maxLength="30" value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })}/></label><label>Delivery address<textarea required minLength="8" maxLength="300" value={profile.address} onChange={(e) => setProfile({ ...profile, address: e.target.value })}/></label><div className="checkout-total"><strong>Total</strong><strong>{money(cart.reduce((n, i) => n + i.price * i.quantity, 0))}</strong></div><button className="store-button store-button-primary" disabled={busy}>{busy ? 'Placing order…' : 'Place order · cash on delivery'}</button><small>Online payment is not configured yet.</small></form></>}</section>}
    {tab === 'orders' && <section className="account-section"><h2>Order history</h2>{!orders.length ? <p className="account-empty">No orders yet. Your future orders will show here.</p> : <div className="account-list">{orders.map((order) => <article className="order-card" key={order._id}><div><strong>Order {order._id.slice(-8).toUpperCase()}</strong><span>{new Date(order.createdAt).toLocaleDateString()}</span></div><span className="order-status">{order.status}</span><p>{order.items.map((item) => `${item.name} · ${item.size} × ${item.quantity}`).join(' / ')}</p><strong>{money(order.total)}</strong></article>)}</div>}</section>}
    {tab === 'favorites' && <section className="account-section"><h2>Saved pieces</h2>{!favorites.length ? <p className="account-empty">You have not saved any pieces yet. Tap a heart while browsing the collection.</p> : <div className="favorite-list">{favorites.map((product) => <article className="account-row" key={product.id}>{product.imageUrl && <img src={product.imageUrl} alt=""/>}<div><h3>{product.name}</h3><p>{product.category} · {money(product.discountedPrice)}{product.discountPercentage > 0 && <> <del>{money(product.price)}</del> · {product.discountPercentage}% off</>}</p></div><button className="text-link" onClick={async () => { try { await request(`/favorites/${product.id}`, { method: 'PUT' }); await refresh() } catch (e) { setError(e.message) } }}>Remove</button></article>)}</div>}</section>}
    {tab === 'profile' && <section className="account-section"><h2>Your details</h2><form className="profile-form" onSubmit={saveProfile}><label>Full name<input required minLength="2" maxLength="80" value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })}/></label><label>Email address<input disabled value={profile.email}/></label><label>Phone number<input maxLength="30" value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })}/></label><label>Delivery address<textarea maxLength="300" value={profile.address} onChange={(e) => setProfile({ ...profile, address: e.target.value })}/></label><button className="store-button store-button-primary" disabled={busy}>{busy ? 'Saving…' : 'Save details'}</button></form></section>}
  </main>
}

export default CustomerPage
