import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'

function ProductDetailsPage({ user, onAddToCart }) {
  const { id } = useParams()
  const [product, setProduct] = useState(null)
  const [size, setSize] = useState('')
  const [activeImageIndex, setActiveImageIndex] = useState(0)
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
        setActiveImageIndex(0)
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
  const images = product.images?.length ? product.images : product.imageUrl ? [{ url: product.imageUrl }] : []
  const activeImage = images[activeImageIndex] || images[0]

  return (
    <main className="product-detail-page">
      <Link className="product-detail-back" to="/shop">← Back to shop</Link>
      <section className="product-detail-card">
        <div className="product-detail-gallery">
          <div className="product-detail-image">
            {activeImage ? <img src={activeImage.url} alt={`${product.name}, image ${activeImageIndex + 1} of ${images.length}`} /> : <span className="product-detail-image-empty">Wear with Joy</span>}
          </div>
          {images.length > 1 && <div className="product-detail-thumbnails" aria-label="Product images">{images.map((image, index) => <button className={index === activeImageIndex ? 'is-selected' : ''} key={`${image.publicId || image.url}-${index}`} type="button" aria-label={`View product image ${index + 1}`} aria-pressed={index === activeImageIndex} onClick={() => setActiveImageIndex(index)}><img src={image.url} alt="" /></button>)}</div>}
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
