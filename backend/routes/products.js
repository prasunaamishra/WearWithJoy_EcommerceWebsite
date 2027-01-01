const express = require('express')
const mongoose = require('mongoose')
const Product = require('../models/Product')
const { toPublicProduct } = require('../utils/productPricing')

const router = express.Router()

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

router.get('/', async (request, response, next) => {
  try {
    const filter = { isActive: true }
    const search = typeof request.query.search === 'string'
      ? request.query.search.trim().slice(0, 100)
      : ''
    const category = typeof request.query.category === 'string'
      ? request.query.category.trim().slice(0, 80)
      : ''
    if (request.query.newArrivals === 'true') filter.isNewArrival = true

    if (search) {
      const searchPattern = new RegExp(escapeRegex(search), 'i')
      filter.$or = [
        { name: searchPattern },
        { category: searchPattern },
      ]
    }

    if (category) filter.category = category

    const products = await Product.find(filter)
      .select('+compareAtPrice +imageUrl')
      .sort({ createdAt: -1, _id: 1 })
      .limit(200)
      .lean()

    return response.json({ products: products.map(toPublicProduct) })
  } catch (error) {
    return next(error)
  }
})

router.get('/:productId', async (request, response, next) => {
  if (!mongoose.isObjectIdOrHexString(request.params.productId)) {
    return response.status(400).json({ message: 'Invalid product ID.' })
  }

  try {
    const product = await Product.findOne({
      _id: request.params.productId,
      isActive: true,
    }).select('+compareAtPrice +imageUrl').lean()

    if (!product) return response.status(404).json({ message: 'Product not found.' })
    return response.json({ product: toPublicProduct(product) })
  } catch (error) {
    return next(error)
  }
})

module.exports = router
