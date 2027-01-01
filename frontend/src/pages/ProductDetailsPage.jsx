import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'

function ProductDetailsPage({ user, onAddToCart }) {
  const { id } = useParams()
  const [product, setProduct] = useState(null)
  const [size, setSize] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const controller = new AbortController()
    async function loadProduct() {
      setLoading(true)
      setError('')
      try {
        const response = await fetch(`/api/products/${id}`, { signal: controller.signal })
        const data = await response.json()
        if (!response.ok) throw new Error(data.message || 'Could not load this product.')
        setProduct(data.product)
        setSize(data.product.sizes[0] || '')
      } catch (loadError) {
        if (loadError.name !== 'AbortError') setError(loadError.message)
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }
    loadProduct()
    return () => controller.abort()
  }, [id])

  if (loading) return <main className="product-detail-page"><p role="status">Loading product…</p></main>
  if (error) return <main className="product-detail-page"><p className="catalog-error" role="alert">{error}</p><Link to="/shop">Back to shop</Link></main>
  if (!product) return null

  return (
    <main className="product-detail-page">
      <Link className="product-detail-back" to="/shop">← Back to shop</Link>
      <section className="product-detail-card">
        <div className="product-detail-image">
          {product.imageUrl && <img src={product.imageUrl} alt={product.name} />}
        </div>
        <div className="product-detail-copy">
          <p className="store-eyebrow">{product.category}</p>
          <h1>{product.name}</h1>
          {product.description && <p>{product.description}</p>}
          <p>Colours: {product.colours?.length ? product.colours.join(', ') : 'Not specified'}</p>
          <p className="product-detail-price">
            <strong>NPR {product.discountedPrice.toLocaleString('en-IN')}</strong>
            {product.discountPercentage > 0 && (
              <>
                <del>NPR {product.price.toLocaleString('en-IN')}</del>
                <span>{product.discountPercentage}% off</span>
              </>
            )}
          </p>
          <p>{product.available ? `${product.stock} available` : 'Out of stock'}</p>
          <label className="product-size">
            Size
            <select value={size} onChange={(event) => setSize(event.target.value)} disabled={!product.sizes.length}>
              {product.sizes.map((productSize) => <option key={productSize}>{productSize}</option>)}
            </select>
          </label>
          <button
            className="store-button store-button-primary"
            type="button"
            disabled={!product.available || user?.role === 'admin'}
            onClick={() => onAddToCart(product, size)}
          >
            {product.available ? 'Add to cart' : 'Out of stock'}
          </button>
          {user?.role === 'admin' && <p>Administrator accounts cannot shop as customers.</p>}
        </div>
      </section>
    </main>
  )
}

export default ProductDetailsPage
