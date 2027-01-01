import { useEffect, useState } from 'react'

async function request(path, options = {}) {
  const response = await fetch(path, {
    credentials: 'include',
    headers: options.body ? { 'Content-Type': 'application/json' } : undefined,
    ...options,
  })
  let data
  try {
    data = await response.json()
  } catch {
    throw new Error('The server returned an unreadable response.')
  }
  if (!response.ok) throw new Error(data.message || 'Could not complete the request.')
  return data
}

function AdminCategoriesPage() {
  const [categories, setCategories] = useState([])
  const [categoryDrafts, setCategoryDrafts] = useState({})
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  async function loadCategories() {
    const data = await request('/api/admin/categories')
    setCategories(data.categories)
    setCategoryDrafts(Object.fromEntries(data.categories.map((category) => [
      category.id,
      { name: category.name, description: category.description || '' },
    ])))
  }

  useEffect(() => {
    let isMounted = true
    request('/api/admin/categories')
      .then((data) => {
        if (!isMounted) return
        setCategories(data.categories)
        setCategoryDrafts(Object.fromEntries(data.categories.map((category) => [
          category.id,
          { name: category.name, description: category.description || '' },
        ])))
      })
      .catch((loadError) => { if (isMounted) setError(loadError.message) })
      .finally(() => { if (isMounted) setLoading(false) })
    return () => { isMounted = false }
  }, [])

  async function createCategory(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    setNotice('')
    try {
      const data = await request('/api/admin/categories', {
        method: 'POST',
        body: JSON.stringify({ name, description }),
      })
      await loadCategories()
      setName('')
      setDescription('')
      setNotice(data.message)
    } catch (saveError) {
      setError(saveError.message)
    } finally {
      setSaving(false)
    }
  }

  async function toggleCategory(category) {
    setError('')
    setNotice('')
    try {
      const data = await request(`/api/admin/categories/${category.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          name: categoryDrafts[category.id]?.name ?? category.name,
          description: categoryDrafts[category.id]?.description ?? category.description,
          isActive: !category.isActive,
        }),
      })
      await loadCategories()
      setNotice(data.message)
    } catch (updateError) {
      setError(updateError.message)
    }
  }

  async function saveCategory(category) {
    setError('')
    setNotice('')
    try {
      const data = await request(`/api/admin/categories/${category.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          name: categoryDrafts[category.id]?.name ?? category.name,
          description: categoryDrafts[category.id]?.description ?? category.description,
          isActive: category.isActive,
        }),
      })
      await loadCategories()
      setNotice(data.message)
    } catch (updateError) {
      setError(updateError.message)
    }
  }

  function updateDraft(category, field, value) {
    setCategoryDrafts((drafts) => ({
      ...drafts,
      [category.id]: {
        ...drafts[category.id],
        [field]: value,
      },
    }))
  }

  return (
    <section className="admin-catalog-page">
      <header className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">Catalog management</p>
          <h1>Categories</h1>
          <p>Create and edit categories. Move products before renaming a category in use.</p>
        </div>
      </header>

      {error && <p className="admin-message admin-message-error" role="alert">{error}</p>}
      {notice && <p className="admin-message" role="status">{notice}</p>}

      <section className="admin-panel">
        <div className="admin-panel-heading"><h2>Add category</h2></div>
        <form className="admin-category-form" onSubmit={createCategory}>
          <label>
            Category name
            <input value={name} onChange={(event) => setName(event.target.value)} minLength="2" maxLength="80" required />
          </label>
          <label>
            Description (optional)
            <input value={description} onChange={(event) => setDescription(event.target.value)} maxLength="500" />
          </label>
          <button className="admin-primary-button" type="submit" disabled={saving}>
            {saving ? 'Saving…' : 'Add category'}
          </button>
        </form>
      </section>

      <section className="admin-panel">
        <div className="admin-panel-heading"><h2>Category list</h2><span>{categories.length} categories</span></div>
        {loading ? (
          <p className="admin-empty-state" role="status">Loading categories…</p>
        ) : categories.length === 0 ? (
          <p className="admin-empty-state">No categories added yet.</p>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead><tr><th>Name</th><th>Description</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>
                {categories.map((category) => (
                  <tr key={category.id}>
                    <td>
                      <input
                        className="admin-category-input"
                        aria-label={`${category.name} category name`}
                        value={categoryDrafts[category.id]?.name ?? category.name}
                        onChange={(event) => updateDraft(category, 'name', event.target.value)}
                        minLength="2"
                        maxLength="80"
                      />
                    </td>
                    <td>
                      <input
                        className="admin-category-input"
                        aria-label={`${category.name} description`}
                        value={categoryDrafts[category.id]?.description ?? category.description}
                        onChange={(event) => updateDraft(category, 'description', event.target.value)}
                        maxLength="500"
                      />
                    </td>
                    <td><span className={`admin-status${category.isActive ? ' is-active' : ''}`}>{category.isActive ? 'Active' : 'Inactive'}</span></td>
                    <td>
                      <button className="admin-text-button" type="button" onClick={() => saveCategory(category)}>Save</button>
                      <button className="admin-text-button" type="button" onClick={() => toggleCategory(category)}>
                        {category.isActive ? 'Deactivate' : 'Activate'}
                      </button>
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

export default AdminCategoriesPage
