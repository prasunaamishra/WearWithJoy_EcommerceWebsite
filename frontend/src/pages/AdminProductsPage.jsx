import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

const emptyProduct = {
  name: '',
  description: '',
  category: '',
  price: '',
  discountPercentage: '0',
  sizes: '',
  colours: '',
  stock: '0',
  isActive: 'true',
}

async function request(path, options = {}) {
  const response = await fetch(path, { credentials: 'include', ...options })
  let data
  try {
    data = await response.json()
  } catch {
    throw new Error('The server returned an unreadable response.')
  }
  if (!response.ok) throw new Error(data.message || 'Could not complete the request.')
  return data
}

function AdminProductsPage() {
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [form, setForm] = useState(emptyProduct)
  const [editingId, setEditingId] = useState('')
  const [imagesToRemove, setImagesToRemove] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  async function loadCatalog() {
    const [productData, categoryData] = await Promise.all([
      request('/api/admin/products'),
      request('/api/admin/categories'),
    ])
    setProducts(productData.products)
    setCategories(categoryData.categories)
  }

  useEffect(() => {
    let isMounted = true
    Promise.all([
      request('/api/admin/products'),
      request('/api/admin/categories'),
    ])
      .then(([productData, categoryData]) => {
        if (isMounted) {
          setProducts(productData.products)
          setCategories(categoryData.categories)
        }
      })
      .catch((loadError) => {
        if (isMounted) setError(loadError.message)
      })
      .finally(() => {
        if (isMounted) setLoading(false)
      })
    return () => { isMounted = false }
  }, [])

  function startEditing(product) {
    setEditingId(product.id)
    setImagesToRemove([])
    setForm({
      name: product.name,
      description: product.description || '',
      category: product.category,
      price: String(product.price),
      discountPercentage: String(product.discountPercentage),
      sizes: product.sizes.join(', '),
      colours: (product.colours || []).join(', '),
      stock: String(product.stock),
      isActive: String(product.isActive),
      images: product.images || [],
    })
    setNotice('')
    setError('')
  }

  function resetForm() {
    setEditingId('')
    setImagesToRemove([])
    setForm(emptyProduct)
    setNotice('')
    setError('')
  }

  async function submitProduct(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    setNotice('')

    const formElement = event.currentTarget
    const formData = new FormData(formElement)
    formData.set('isActive', form.isActive)
    if (editingId) formData.set('removeImages', JSON.stringify(imagesToRemove))

    try {
      const result = await request(
        editingId ? `/api/admin/products/${editingId}` : '/api/admin/products',
        { method: editingId ? 'PATCH' : 'POST', body: formData },
      )
      await loadCatalog()
      setNotice(result.message)
      setEditingId('')
      setImagesToRemove([])
      setForm(emptyProduct)
      formElement.reset()
    } catch (saveError) {
      setError(saveError.message)
    } finally {
      setSaving(false)
    }
  }

  async function deactivateProduct(product) {
    if (!window.confirm(`Deactivate “${product.name}”?`)) return
    setError('')
    setNotice('')
    try {
      const result = await request(`/api/admin/products/${product.id}`, { method: 'DELETE' })
      await loadCatalog()
      setNotice(result.message)
    } catch (deleteError) {
      setError(deleteError.message)
    }
  }

  return (
    <section className="admin-catalog-page">
      <header className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">Catalog management</p>
          <h1>Products &amp; Stock</h1>
          <p>Add products, set prices and discounts, and maintain availability.</p>
        </div>
        <Link className="admin-secondary-button" to="/admin/categories">Manage categories</Link>
      </header>

      {error && <p className="admin-message admin-message-error" role="alert">{error}</p>}
      {notice && <p className="admin-message" role="status">{notice}</p>}

      <section className="admin-panel admin-product-form-panel">
        <div className="admin-panel-heading">
          <h2>{editingId ? 'Edit product' : 'Add product'}</h2>
          {editingId && <button className="admin-text-button" type="button" onClick={resetForm}>Cancel edit</button>}
        </div>

        {!categories.some((category) => category.isActive) ? (
          <p className="admin-empty-state">
            Create a category before adding a product. <Link to="/admin/categories">Manage categories</Link>
          </p>
        ) : (
          <form className="admin-product-form" onSubmit={submitProduct}>
            <label>
              Product name
              <input name="name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} minLength="2" maxLength="120" required />
            </label>
            <label>
              Category
              <select name="category" value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} required>
                <option value="">Select a category</option>
                {categories.filter((category) => category.isActive).map((category) => (
                  <option key={category.id} value={category.name}>{category.name}</option>
                ))}
              </select>
            </label>
            <label className="admin-field-wide">
              Description
              <textarea name="description" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} maxLength="3000" rows="3" />
            </label>
            <label>
              Price (NPR)
              <input name="price" type="number" min="0.01" step="0.01" value={form.price} onChange={(event) => setForm({ ...form, price: event.target.value })} required />
            </label>
            <label>
              Discount (%)
              <input name="discountPercentage" type="number" min="0" max="100" step="0.01" value={form.discountPercentage} onChange={(event) => setForm({ ...form, discountPercentage: event.target.value })} required />
            </label>
            <label>
              Sizes (comma-separated)
              <input name="sizes" value={form.sizes} onChange={(event) => setForm({ ...form, sizes: event.target.value })} placeholder="S, M, L" required />
            </label>
            <label>
              Colours (comma-separated)
              <input name="colours" value={form.colours} onChange={(event) => setForm({ ...form, colours: event.target.value })} placeholder="Optional" />
            </label>
            <label>
              Stock quantity
              <input name="stock" type="number" min="0" step="1" value={form.stock} onChange={(event) => setForm({ ...form, stock: event.target.value })} required />
            </label>
            <label>
              Product status
              <select value={form.isActive} onChange={(event) => setForm({ ...form, isActive: event.target.value })}>
                <option value="true">Active</option>
                <option value="false">Inactive</option>
              </select>
            </label>
            <label className="admin-field-wide">
              Product images (JPG, PNG, or WebP; up to 5 total)
              <input name="images" type="file" accept="image/jpeg,image/png,image/webp" multiple />
            </label>

            {editingId && form.images?.some((image) => image.publicId) && (
              <div className="admin-image-list admin-field-wide">
                {form.images.filter((image) => image.publicId).map((image) => (
                  <label className="admin-image-option" key={image.publicId}>
                    <img src={image.url} alt="" />
                    <span>Remove image</span>
                    <input
                      type="checkbox"
                      checked={imagesToRemove.includes(image.publicId)}
                      onChange={(event) => setImagesToRemove((ids) => (
                        event.target.checked
                          ? [...ids, image.publicId]
                          : ids.filter((id) => id !== image.publicId)
                      ))}
                    />
                  </label>
                ))}
              </div>
            )}

            <button className="admin-primary-button admin-field-wide" type="submit" disabled={saving}>
              {saving ? 'Saving…' : editingId ? 'Save product' : 'Add product'}
            </button>
          </form>
        )}
      </section>

      <section className="admin-panel">
        <div className="admin-panel-heading">
          <h2>Product list</h2>
          <span>{products.length} products</span>
        </div>
        {loading ? (
          <p className="admin-empty-state" role="status">Loading products…</p>
        ) : products.length === 0 ? (
          <p className="admin-empty-state">No products added yet.</p>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr><th>Product</th><th>Price</th><th>Discount</th><th>Stock</th><th>Status</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {products.map((product) => (
                  <tr key={product.id}>
                    <td>
                      <div className="admin-product-cell">
                        {product.imageUrl && <img src={product.imageUrl} alt="" />}
                        <span><strong>{product.name}</strong><small>{product.category}</small></span>
                      </div>
                    </td>
                    <td>
                      <strong>NPR {product.discountedPrice.toLocaleString('en-IN')}</strong>
                      {product.discountPercentage > 0 && <del>NPR {product.price.toLocaleString('en-IN')}</del>}
                    </td>
                    <td>{product.discountPercentage}%</td>
                    <td>{product.stock}</td>
                    <td><span className={`admin-status${product.isActive ? ' is-active' : ''}`}>{product.isActive ? 'Active' : 'Inactive'}</span></td>
                    <td className="admin-row-actions">
                      <button className="admin-text-button" type="button" onClick={() => startEditing(product)}>Edit</button>
                      {product.isActive && <button className="admin-text-button is-danger" type="button" onClick={() => deactivateProduct(product)}>Deactivate</button>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </section>
  )
}

export default AdminProductsPage
