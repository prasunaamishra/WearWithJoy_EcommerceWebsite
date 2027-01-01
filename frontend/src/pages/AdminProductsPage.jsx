import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import compressImage from '../utils/compressImage.js'

const emptyProduct = {
  name: '', description: '', category: '', price: '', discountPercentage: '0',
  sizes: '', colours: '', stock: '0', isActive: 'true',
}

async function request(path, options = {}) {
  const response = await fetch(path, { credentials: 'include', ...options })
  let data
  try { data = await response.json() } catch { throw new Error('The server returned an unreadable response.') }
  if (!response.ok) throw new Error(data.message || 'Could not complete the request.')
  return data
}

function AdminProductsPage() {
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [form, setForm] = useState(emptyProduct)
  const [editingId, setEditingId] = useState('')
  const [imagesToRemove, setImagesToRemove] = useState([])
  const [selectedFiles, setSelectedFiles] = useState([])
  const filePreviews = useMemo(() => selectedFiles.map((file) => ({ file, url: URL.createObjectURL(file) })), [selectedFiles])
  const [query, setQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [stockFilter, setStockFilter] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    return () => filePreviews.forEach(({ url }) => URL.revokeObjectURL(url))
  }, [filePreviews])

  async function loadCatalog() {
    const [productData, categoryData] = await Promise.all([request('/api/admin/products'), request('/api/admin/categories')])
    setProducts(productData.products)
    setCategories(categoryData.categories)
  }

  useEffect(() => {
    let isMounted = true
    Promise.all([request('/api/admin/products'), request('/api/admin/categories')])
      .then(([productData, categoryData]) => {
        if (isMounted) { setProducts(productData.products); setCategories(categoryData.categories) }
      })
      .catch((loadError) => { if (isMounted) setError(loadError.message) })
      .finally(() => { if (isMounted) setLoading(false) })
    return () => { isMounted = false }
  }, [])

  const lowStockCount = products.filter((product) => product.isActive && product.stock > 0 && product.stock <= 5).length
  const outOfStockCount = products.filter((product) => product.isActive && product.stock === 0).length
  const availableUnits = products.reduce((total, product) => total + (product.isActive ? product.stock : 0), 0)
  const filteredProducts = useMemo(() => products.filter((product) => {
    const matchesQuery = `${product.name} ${product.id}`.toLowerCase().includes(query.trim().toLowerCase())
    const matchesCategory = !categoryFilter || product.category === categoryFilter
    const matchesStock = !stockFilter || (stockFilter === 'available' ? product.stock > 0 : stockFilter === 'low' ? product.stock > 0 && product.stock <= 5 : product.stock === 0)
    return matchesQuery && matchesCategory && matchesStock
  }), [products, query, categoryFilter, stockFilter])

  function startEditing(product) {
    setEditingId(product.id)
    setImagesToRemove([])
    setSelectedFiles([])
    setForm({ name: product.name, description: product.description || '', category: product.category,
      price: String(product.price), discountPercentage: String(product.discountPercentage),
      sizes: product.sizes.join(', '), colours: (product.colours || []).join(', '),
      stock: String(product.stock), isActive: String(product.isActive), images: product.images || [] })
    setFormOpen(true)
    setNotice('')
    setError('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function resetForm() {
    setEditingId(''); setImagesToRemove([]); setSelectedFiles([]); setForm(emptyProduct)
    setFormOpen(false); setNotice(''); setError('')
  }

  async function submitProduct(event) {
    event.preventDefault(); setSaving(true); setError(''); setNotice('')
    const formElement = event.currentTarget
    const formData = new FormData(formElement)
    formData.delete('images')
    formData.set('isActive', form.isActive)
    if (editingId) formData.set('removeImages', JSON.stringify(imagesToRemove))
    try {
      for (const file of selectedFiles) formData.append('images', await compressImage(file))
      const result = await request(editingId ? `/api/admin/products/${editingId}` : '/api/admin/products',
        { method: editingId ? 'PATCH' : 'POST', body: formData })
      await loadCatalog(); setNotice(result.message); setEditingId(''); setImagesToRemove([])
      setSelectedFiles([]); setForm(emptyProduct); setFormOpen(false); formElement.reset()
    } catch (saveError) { setError(saveError.message) }
    finally { setSaving(false) }
  }

  async function deactivateProduct(product) {
    if (!window.confirm(`Deactivate “${product.name}”?`)) return
    setError(''); setNotice('')
    try { const result = await request(`/api/admin/products/${product.id}`, { method: 'DELETE' }); await loadCatalog(); setNotice(result.message) }
    catch (deleteError) { setError(deleteError.message) }
  }

  function stockStatus(product) {
    if (product.stock === 0) return ['Out of stock', 'is-out']
    if (product.stock <= 5) return ['Low stock', 'is-low']
    return ['In stock', 'is-active']
  }

  return <section className="admin-catalog-page">
    <header className="admin-page-heading admin-inventory-heading">
      <div><p className="admin-eyebrow">Catalog management</p><h1>Products and inventory</h1><p>Manage your ready-made collection, product details, and stock levels.</p></div>
      <div className="admin-heading-actions"><Link className="admin-secondary-button" to="/admin/categories">Manage categories</Link><button className="admin-primary-button admin-add-button" type="button" onClick={() => { setFormOpen(true); setEditingId(''); setForm(emptyProduct); setError(''); setNotice('') }}><span aria-hidden="true">＋</span> Add product</button></div>
    </header>

    {error && <p className="admin-message admin-message-error" role="alert">{error}</p>}
    {notice && <p className="admin-message" role="status">{notice}</p>}

    <section className="admin-summary-grid admin-inventory-summary" aria-label="Inventory summary">
      <article className="admin-summary-card"><span>Total products</span><strong>{products.length}</strong></article>
      <article className="admin-summary-card"><span>Available units</span><strong className="summary-green">{availableUnits.toLocaleString('en-IN')}</strong></article>
      <article className="admin-summary-card"><span>Low stock alerts</span><strong className="summary-amber">{lowStockCount}</strong></article>
      <article className="admin-summary-card"><span>Out of stock</span><strong className="summary-red">{outOfStockCount}</strong></article>
    </section>

    {formOpen && <section className="admin-panel admin-product-form-panel" id="product-form">
      <div className="admin-panel-heading"><div><p className="admin-eyebrow">Catalog details</p><h2>{editingId ? 'Edit product' : 'Add a product'}</h2></div><button className="admin-text-button" type="button" onClick={resetForm}>Close</button></div>
      {!categories.some((category) => category.isActive) ? <p className="admin-empty-state">Create a category before adding a product. <Link to="/admin/categories">Manage categories</Link></p> : <form className="admin-product-form" onSubmit={submitProduct}>
        <label>Product name<input name="name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} minLength="2" maxLength="120" placeholder="e.g. Sage Wrap Midi Dress" required /></label>
        <label>Category<select name="category" value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} required><option value="">Select a category</option>{categories.filter((category) => category.isActive).map((category) => <option key={category.id} value={category.name}>{category.name}</option>)}</select></label>
        <label className="admin-field-wide">Description<textarea name="description" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} maxLength="3000" rows="3" placeholder="Describe the fabric, fit, and details customers should know." /></label>
        <label>Price (NPR)<input name="price" type="number" min="0.01" step="0.01" value={form.price} onChange={(event) => setForm({ ...form, price: event.target.value })} required /></label>
        <label>Discount (%)<input name="discountPercentage" type="number" min="0" max="100" step="0.01" value={form.discountPercentage} onChange={(event) => setForm({ ...form, discountPercentage: event.target.value })} required /></label>
        <label>Sizes <small>Separate with commas</small><input name="sizes" value={form.sizes} onChange={(event) => setForm({ ...form, sizes: event.target.value })} placeholder="XS, S, M, L, XL" required /></label>
        <label>Colours <small>Separate with commas</small><input name="colours" value={form.colours} onChange={(event) => setForm({ ...form, colours: event.target.value })} placeholder="Sage, Ivory" /></label>
        <label>Stock quantity<input name="stock" type="number" min="0" step="1" value={form.stock} onChange={(event) => setForm({ ...form, stock: event.target.value })} required /></label>
        <label>Product status<select value={form.isActive} onChange={(event) => setForm({ ...form, isActive: event.target.value })}><option value="true">Active</option><option value="false">Inactive</option></select></label>
        <label className="admin-field-wide">Product photos <small>Choose up to 5 photos. They are resized and compressed before upload.</small><input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={(event) => { setSelectedFiles(Array.from(event.target.files || []).slice(0, 5)); if (event.target.files?.length > 5) setError('You can choose up to five new photos at a time.') }} /></label>
        {filePreviews.length > 0 && <div className="admin-image-list admin-field-wide">{filePreviews.map(({ file, url }) => <div className="admin-image-preview" key={`${file.name}-${file.lastModified}`}><img src={url} alt={file.name} /><span>{file.name}</span><button className="admin-text-button is-danger" type="button" onClick={() => setSelectedFiles((files) => files.filter((selected) => selected !== file))}>Remove</button></div>)}</div>}
        {editingId && form.images?.some((image) => image.publicId) && <div className="admin-image-list admin-field-wide">{form.images.filter((image) => image.publicId).map((image) => <label className="admin-image-option" key={image.publicId}><img src={image.url} alt="Current product photo" /><span>Remove image<input type="checkbox" checked={imagesToRemove.includes(image.publicId)} onChange={(event) => setImagesToRemove((ids) => event.target.checked ? [...ids, image.publicId] : ids.filter((id) => id !== image.publicId))} /></span></label>)}</div>}
        <div className="admin-form-actions admin-field-wide"><button className="admin-secondary-button" type="button" onClick={resetForm}>Cancel</button><button className="admin-primary-button" type="submit" disabled={saving}>{saving ? 'Saving…' : editingId ? 'Save changes' : 'Add product'}</button></div>
      </form>}
    </section>}

    <section className="admin-panel admin-inventory-list">
      <div className="admin-panel-heading"><div><p className="admin-eyebrow">Your catalog</p><h2>Products and stock</h2></div><span>{filteredProducts.length} of {products.length} products</span></div>
      <div className="admin-catalog-tools"><label className="admin-search-field"><span aria-hidden="true">⌕</span><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search SKU or product name…" aria-label="Search SKU or product name" /></label><div className="admin-filter-fields"><label><span className="sr-only">Filter by category</span><select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}><option value="">All categories</option>{categories.map((category) => <option key={category.id} value={category.name}>{category.name}</option>)}</select></label><label><span className="sr-only">Filter by stock status</span><select value={stockFilter} onChange={(event) => setStockFilter(event.target.value)}><option value="">All stock status</option><option value="available">In stock</option><option value="low">Low stock</option><option value="out">Out of stock</option></select></label></div></div>
      {loading ? <p className="admin-empty-state" role="status">Loading products…</p> : filteredProducts.length === 0 ? <p className="admin-empty-state">{products.length ? 'No products match these filters.' : 'No products added yet. Use Add product to build your catalog.'}</p> : <div className="admin-table-wrap"><table className="admin-table admin-inventory-table"><thead><tr><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th>Status</th><th>Actions</th></tr></thead><tbody>{filteredProducts.map((product) => { const [label, statusClass] = stockStatus(product); return <tr key={product.id}><td><div className="admin-product-cell">{product.imageUrl ? <img src={product.imageUrl} alt="" /> : <span className="admin-product-placeholder" aria-hidden="true">WWJ</span>}<span><strong>{product.name}</strong><small>{product.sku || product.slug}</small></span></div></td><td>{product.category}</td><td><strong>NPR {product.discountedPrice.toLocaleString('en-IN')}</strong>{product.discountPercentage > 0 && <del>NPR {product.price.toLocaleString('en-IN')}</del>}</td><td className={product.stock === 0 ? 'stock-zero' : product.stock <= 5 ? 'stock-low' : ''}>{product.stock}</td><td><span className={`admin-status ${statusClass}`}>{product.isActive ? label : 'Inactive'}</span></td><td className="admin-row-actions"><button className="admin-text-button" type="button" onClick={() => startEditing(product)}>Edit</button>{product.isActive && <button className="admin-text-button is-danger" type="button" onClick={() => deactivateProduct(product)}>Deactivate</button>}</td></tr> })}</tbody></table></div>}
    </section>
  </section>
}

export default AdminProductsPage
