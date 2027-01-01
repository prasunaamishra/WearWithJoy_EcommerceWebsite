const express = require('express')
const mongoose = require('mongoose')
const Category = require('../models/Category')
const Product = require('../models/Product')
const uploadProductImages = require('../middleware/uploadProductImages')
const { requireAuth, requireRole } = require('../middleware/requireAuth')
const { deleteProductImages, uploadProductImage } = require('../utils/productImages')
const { toPublicProduct } = require('../utils/productPricing')

const router = express.Router()
const MAX_PRODUCT_IMAGES = 5

router.use(requireAuth, requireRole('admin'))

function sendValidationError(response, message) {
  return response.status(400).json({ message })
}

function parseList(value, label, required = false) {
  let values
  if (typeof value === 'string') {
    values = value.split(',')
  } else if (Array.isArray(value) && value.every((item) => typeof item === 'string')) {
    values = value
  } else {
    return { error: `${label} must be a list of text values.` }
  }

  values = values.map((item) => item.trim()).filter(Boolean)
  if (required && values.length === 0) {
    return { error: `Add at least one ${label.toLowerCase()}.` }
  }
  if (values.length > 20 || values.some((item) => item.length > 30)) {
    return { error: `${label} must contain no more than 20 values, each up to 30 characters.` }
  }

  const uniqueValues = [...new Map(values.map((item) => [item.toLowerCase(), item])).values()]
  return { values: uniqueValues }
}

function parseProductBody(body) {
  const name = typeof body.name === 'string' ? body.name.trim() : ''
  const description = typeof body.description === 'string' ? body.description.trim() : ''
  const category = typeof body.category === 'string' ? body.category.trim() : ''
  if (body.description !== undefined && typeof body.description !== 'string') {
    return { error: 'Description must be text.' }
  }

  const numberFromBody = (value) => {
    if (typeof value === 'number') return value
    if (typeof value === 'string' && value.trim()) return Number(value)
    return Number.NaN
  }
  const price = numberFromBody(body.price)
  const discountPercentage = numberFromBody(body.discountPercentage)
  const stock = numberFromBody(body.stock)
  const sizes = parseList(body.sizes, 'Sizes', true)
  const colours = parseList(body.colours || '', 'Colours')

  if (name.length < 2 || name.length > 120) {
    return { error: 'Product name must be between 2 and 120 characters.' }
  }
  if (description.length > 3000) {
    return { error: 'Description cannot exceed 3000 characters.' }
  }
  if (!category || category.length > 80) {
    return { error: 'Choose a valid category.' }
  }
  if (!Number.isFinite(price) || price <= 0) {
    return { error: 'Price must be greater than zero.' }
  }
  if (!Number.isFinite(discountPercentage) || discountPercentage < 0 || discountPercentage > 100) {
    return { error: 'Discount must be between 0 and 100 percent.' }
  }
  if (!Number.isSafeInteger(stock) || stock < 0) {
    return { error: 'Stock must be a non-negative whole number.' }
  }
  if (sizes.error) return sizes
  if (colours.error) return colours
  if (![true, false, 'true', 'false'].includes(body.isActive)) {
    return { error: 'Choose whether the product is active.' }
  }

  return {
    values: {
      name,
      description,
      category,
      price,
      discountPercentage,
      sizes: sizes.values,
      colours: colours.values,
      stock,
      isActive: body.isActive === true || body.isActive === 'true',
    },
  }
}

function slugFromName(name) {
  return name
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

function parseRemovedImageIds(value) {
  if (value === undefined) return { values: [] }
  if (typeof value !== 'string') return { error: 'Invalid image removal request.' }

  try {
    const imageIds = JSON.parse(value)
    if (!Array.isArray(imageIds) || imageIds.some((id) => typeof id !== 'string')) {
      return { error: 'Invalid image removal request.' }
    }
    return { values: [...new Set(imageIds)] }
  } catch {
    return { error: 'Invalid image removal request.' }
  }
}

async function uploadImages(files) {
  const images = []
  try {
    for (const file of files) images.push(await uploadProductImage(file))
    return images
  } catch (error) {
    const cleanupFailures = await deleteProductImages(images)
    if (cleanupFailures.length) {
      console.error('Could not remove every image after an upload failure.')
    }
    throw error
  }
}

function handleProductSaveError(error, response, next) {
  if (error.code === 11000) {
    return response.status(409).json({ message: 'A product with this name already exists.' })
  }
  if (error.name === 'ValidationError') {
    return response.status(400).json({ message: error.message })
  }
  return next(error)
}

router.get('/products', async (request, response, next) => {
  try {
    const products = await Product.find()
      .select('+compareAtPrice +imageUrl')
      .sort({ createdAt: -1, _id: 1 })
      .limit(500)
      .lean()

    return response.json({ products: products.map(toPublicProduct) })
  } catch (error) {
    return next(error)
  }
})

router.post('/products', uploadProductImages.array('images', MAX_PRODUCT_IMAGES), async (request, response, next) => {
  const parsed = parseProductBody(request.body || {})
  if (parsed.error) return sendValidationError(response, parsed.error)
  let uploadedImages = []

  try {
    const category = await Category.findOne({
      normalizedName: parsed.values.category.toLowerCase(),
      isActive: true,
    })
    if (!category) return response.status(400).json({ message: 'Choose an active category.' })

    const slug = slugFromName(parsed.values.name)
    if (!slug) return response.status(400).json({ message: 'Product name must contain letters or numbers.' })
    if (await Product.exists({ slug })) {
      return response.status(409).json({ message: 'A product with this name already exists.' })
    }

    uploadedImages = await uploadImages(request.files || [])
    const product = await Product.create({ ...parsed.values, slug, images: uploadedImages })
    return response.status(201).json({
      message: 'Product created.',
      product: toPublicProduct(product.toObject()),
    })
  } catch (error) {
    if (uploadedImages.length) await deleteProductImages(uploadedImages)
    return handleProductSaveError(error, response, next)
  }
})

router.patch('/products/:productId', uploadProductImages.array('images', MAX_PRODUCT_IMAGES), async (request, response, next) => {
  if (!mongoose.isObjectIdOrHexString(request.params.productId)) {
    return response.status(400).json({ message: 'Invalid product ID.' })
  }

  const parsed = parseProductBody(request.body || {})
  if (parsed.error) return sendValidationError(response, parsed.error)
  const removedIds = parseRemovedImageIds(request.body.removeImages)
  if (removedIds.error) return sendValidationError(response, removedIds.error)
  let uploadedImages = []

  try {
    const product = await Product.findById(request.params.productId)
      .select('+compareAtPrice +imageUrl')
    if (!product) return response.status(404).json({ message: 'Product not found.' })

    const category = await Category.findOne({
      normalizedName: parsed.values.category.toLowerCase(),
      isActive: true,
    })
    if (!category) return response.status(400).json({ message: 'Choose an active category.' })

    const slug = slugFromName(parsed.values.name)
    if (!slug) return response.status(400).json({ message: 'Product name must contain letters or numbers.' })
    if (await Product.exists({ slug, _id: { $ne: product.id } })) {
      return response.status(409).json({ message: 'A product with this name already exists.' })
    }

    const currentImages = product.images.map((image) => image.toObject())
    if (removedIds.values.some((imageId) => !currentImages.some((image) => image.publicId === imageId))) {
      return response.status(400).json({ message: 'One or more selected product images are invalid.' })
    }
    const imagesToRemove = currentImages.filter((image) => removedIds.values.includes(image.publicId))
    const retainedImages = currentImages.filter((image) => !removedIds.values.includes(image.publicId))
    const files = request.files || []
    if (retainedImages.length + files.length > MAX_PRODUCT_IMAGES) {
      return response.status(400).json({ message: 'A product can have no more than five images.' })
    }

    uploadedImages = await uploadImages(files)
    Object.assign(product, parsed.values, {
      slug,
      images: [...retainedImages, ...uploadedImages],
    })
    await product.save()

    const cleanupFailures = await deleteProductImages(imagesToRemove)
    return response.json({
      message: cleanupFailures.length
        ? 'Product saved, but some removed images could not be deleted from Cloudinary.'
        : 'Product saved.',
      product: toPublicProduct(product.toObject()),
    })
  } catch (error) {
    if (uploadedImages.length) await deleteProductImages(uploadedImages)
    return handleProductSaveError(error, response, next)
  }
})

router.delete('/products/:productId', async (request, response, next) => {
  if (!mongoose.isObjectIdOrHexString(request.params.productId)) {
    return response.status(400).json({ message: 'Invalid product ID.' })
  }

  try {
    const product = await Product.findByIdAndUpdate(
      request.params.productId,
      { $set: { isActive: false } },
      { new: true, runValidators: true },
    )
    if (!product) return response.status(404).json({ message: 'Product not found.' })
    return response.json({ message: 'Product deactivated.' })
  } catch (error) {
    return next(error)
  }
})

router.get('/categories', async (request, response, next) => {
  try {
    const categories = await Category.find()
      .select('+normalizedName')
      .sort({ name: 1 })
      .lean()
    return response.json({
      categories: categories.map(({ _id, name, description, isActive }) => ({
        id: _id.toString(),
        name,
        description,
        isActive,
      })),
    })
  } catch (error) {
    return next(error)
  }
})

router.post('/categories', async (request, response, next) => {
  const { name, description = '' } = request.body || {}
  if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 80) {
    return sendValidationError(response, 'Category name must be between 2 and 80 characters.')
  }
  if (typeof description !== 'string' || description.trim().length > 500) {
    return sendValidationError(response, 'Category description cannot exceed 500 characters.')
  }

  try {
    const category = await Category.create({
      name: name.trim(),
      description: description.trim(),
    })
    return response.status(201).json({
      message: 'Category created.',
      category: { id: category.id, name: category.name, description: category.description, isActive: category.isActive },
    })
  } catch (error) {
    if (error.code === 11000) {
      return response.status(409).json({ message: 'A category with this name already exists.' })
    }
    if (error.name === 'ValidationError') {
      return sendValidationError(response, error.message)
    }
    return next(error)
  }
})

router.patch('/categories/:categoryId', async (request, response, next) => {
  if (!mongoose.isObjectIdOrHexString(request.params.categoryId)) {
    return response.status(400).json({ message: 'Invalid category ID.' })
  }
  const { name, description, isActive } = request.body || {}
  if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 80 ||
      typeof description !== 'string' || description.trim().length > 500 ||
      typeof isActive !== 'boolean') {
    return sendValidationError(response, 'Enter a valid category name, description, and status.')
  }

  try {
    const category = await Category.findById(request.params.categoryId).select('+normalizedName')
    if (!category) return response.status(404).json({ message: 'Category not found.' })

    const normalizedName = name.trim().toLowerCase()
    if (name.trim() !== category.name) {
      const duplicateCategory = await Category.findOne({
        normalizedName,
        _id: { $ne: category.id },
      })
      if (normalizedName !== category.normalizedName && duplicateCategory) {
        return response.status(409).json({ message: 'A category with this name already exists.' })
      }

      const categoryInUse = await Product.exists({ category: category.name })
      if (categoryInUse) {
        return response.status(409).json({
          message: 'Move products to another category before renaming this category.',
        })
      }
      category.name = name.trim()
    }

    if (!isActive && category.isActive) {
      const categoryInUse = await Product.exists({
        category: category.name,
        isActive: true,
      })
      if (categoryInUse) {
        return response.status(409).json({
          message: 'Move or deactivate this category’s active products before deactivating it.',
        })
      }
    }

    category.description = description.trim()
    category.isActive = isActive
    await category.save()
    return response.json({
      message: 'Category updated.',
      category: { id: category.id, name: category.name, description: category.description, isActive: category.isActive },
    })
  } catch (error) {
    if (error.code === 11000) {
      return response.status(409).json({ message: 'A category with this name already exists.' })
    }
    if (error.name === 'ValidationError') {
      return sendValidationError(response, error.message)
    }
    return next(error)
  }
})

module.exports = router
