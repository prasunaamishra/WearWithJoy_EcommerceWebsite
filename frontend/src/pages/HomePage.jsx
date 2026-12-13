import { useEffect, useState } from 'react'

const categories = [
  { name: 'Dresses', count: '38 styles' },
  { name: 'Kurtis & Tunics', count: '42 styles' },
  { name: 'Tops & Blouses', count: '29 styles' },
  { name: 'Co-ord Sets', count: '24 styles' },
]

function HomePage({ searchTerm, onAddToCart }) {
  const [products, setProducts] = useState([])
  const [favoriteIds, setFavoriteIds] = useState([])
  const [loadingProducts, setLoadingProducts] = useState(true)
  const [productError, setProductError] = useState('')

  useEffect(() => {
    const controller = new AbortController()

    async function loadProducts() {
      setLoadingProducts(true)
      setProductError('')
      const query = new URLSearchParams()
      if (searchTerm.trim()) query.set('search', searchTerm.trim())

      try {
        const queryString = query.toString()
        const response = await fetch(
          `/api/products${queryString ? `?${queryString}` : ''}`,
          { signal: controller.signal },
        )
        let data
        try {
          data = await response.json()
        } catch {
          throw new Error('The product catalog returned an unreadable response.')
        }

        if (!response.ok) {
          throw new Error(data.message || 'Could not load products.')
        }
        if (!Array.isArray(data.products)) {
          throw new Error('The product catalog returned an invalid response.')
        }

        setProducts(data.products)
      } catch (error) {
        if (error.name !== 'AbortError') {
          setProductError(error.message || 'Could not connect to the product catalog.')
        }
      } finally {
        if (!controller.signal.aborted) setLoadingProducts(false)
      }
    }

    loadProducts()
    return () => controller.abort()
  }, [searchTerm])

  function toggleFavorite(productId) {
    setFavoriteIds((currentIds) => (
      currentIds.includes(productId)
        ? currentIds.filter((id) => id !== productId)
        : [...currentIds, productId]
    ))
  }

  return (
    <main>
      <section className="store-hero" id="home">
        <div className="store-hero-inner">
          <div className="store-hero-copy">
            <p className="store-eyebrow">New season · ready-made women’s collection</p>
            <h1>Effortless Everyday Elegance, Tailored for Joy</h1>
            <p>
              Shop breathable linen dresses, handcrafted kurtis, and modern co-ord
              sets—and preview every outfit in our Virtual Fitting Room before you order.
            </p>
            <div className="store-hero-actions">
              <a className="store-button store-button-primary" href="#new-arrivals">
                Shop Collection
              </a>
              <a className="store-button store-button-light" href="#fit-room">
                <span aria-hidden="true">♙</span> Open Virtual Fitting Room
              </a>
            </div>
          </div>
          <div className="hero-image-placeholder" role="img" aria-label="Hero image placeholder" />
        </div>
      </section>

      <div className="store-content">
        <section className="catalog-section" id="shop">
          <div className="catalog-heading">
            <div>
              <h2>Shop by Category</h2>
              <p>Curated ready-made silhouettes for work, weekends, and celebrations</p>
            </div>
            <a className="text-link" href="#new-arrivals">View All <span aria-hidden="true">→</span></a>
          </div>
          <div className="category-grid">
            {categories.map((category) => (
              <a className="category-card" href="#new-arrivals" key={category.name}>
                <span className="category-image-placeholder" aria-hidden="true" />
                <span className="category-info">
                  <span>
                    <strong>{category.name}</strong>
                    <small>{category.count}</small>
                  </span>
                  <span className="card-arrow" aria-hidden="true">→</span>
                </span>
              </a>
            ))}
          </div>
        </section>

        <section className="catalog-section arrivals-section" id="new-arrivals">
          <div className="catalog-heading">
            <div>
              <h2>New Arrivals</h2>
              <p>Fresh ready-made pieces added this week</p>
            </div>
            <a className="text-link" href="#shop">Browse Shop <span aria-hidden="true">→</span></a>
          </div>
          {searchTerm && (
            <p className="search-results" role="status">
              Showing results for “{searchTerm}”
            </p>
          )}
          <div className="product-grid">
            {productError ? (
              <p className="catalog-error" role="alert">{productError}</p>
            ) : loadingProducts ? (
              <p className="catalog-status" role="status">Loading products...</p>
            ) : products.length === 0 ? (
              <p className="empty-search">
                {searchTerm ? `No products match “${searchTerm}”.` : 'No products are available right now.'}
              </p>
            ) : products.map((product) => {
              const isFavorite = favoriteIds.includes(product.id)
              const discount = product.compareAtPrice
                ? Math.round((1 - product.price / product.compareAtPrice) * 100)
                : 0
              return (
                <article className="product-card" key={product.id}>
                  <div className="product-image-placeholder">
                    {product.imageUrl && (
                      <img className="product-image" src={product.imageUrl} alt={product.name} />
                    )}
                    {discount > 0 && <span className="discount-tag">{discount}% OFF</span>}
                    <button
                      className={`favorite-button${isFavorite ? ' is-favorite' : ''}`}
                      type="button"
                      aria-label={`${isFavorite ? 'Remove' : 'Add'} ${product.name} ${isFavorite ? 'from' : 'to'} favorites`}
                      aria-pressed={isFavorite}
                      onClick={() => toggleFavorite(product.id)}
                    >
                      <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M20.8 8.7c0 4.1-8.8 10-8.8 10s-8.8-5.9-8.8-10a4.4 4.4 0 0 1 8.8-1 4.4 4.4 0 0 1 8.8 1Z" />
                      </svg>
                    </button>
                  </div>
                  <div className="product-copy">
                    <p className="product-meta">{product.category} · {product.sizes.join(', ')}</p>
                    <h3>{product.name}</h3>
                    <p className="product-price">
                      NPR {product.price.toLocaleString('en-IN')}
                      {product.compareAtPrice && (
                        <del>NPR {product.compareAtPrice.toLocaleString('en-IN')}</del>
                      )}
                    </p>
                    <div className="product-actions">
                      <button className="store-button store-button-primary" type="button" onClick={onAddToCart}>
                        Add to Cart
                      </button>
                      <button className="store-button store-button-soft" type="button" disabled>
                        Details
                      </button>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        </section>

        <section className="fit-room-panel" id="fit-room">
          <div>
            <p className="store-eyebrow">Try virtually · shop confidently</p>
            <h2>Virtual Fitting Room<br />&amp; Smart Size Finder</h2>
            <p>
              See how it looks on you before you buy. Upload a front-facing photo or
              enter your height and weight for instant size guidance.
            </p>
            <button className="store-button store-button-primary" type="button" disabled>
              Launch Virtual Fitting Room
            </button>
          </div>
        </section>

        <section className="service-strip" aria-label="Shopping benefits">
          <div><span aria-hidden="true">♢</span><p><strong>Secure &amp; Private</strong><small>Your photos are safe</small></p></div>
          <div><span aria-hidden="true">◇</span><p><strong>Accurate Fit</strong><small>Powered by AI</small></p></div>
          <div><span aria-hidden="true">↶</span><p><strong>Hassle-Free Returns</strong><small>Shop with confidence</small></p></div>
          <div><span aria-hidden="true">◉</span><p><strong>24/7 Support</strong><small>We’re here to help</small></p></div>
        </section>
      </div>
    </main>
  )
}

export default HomePage
