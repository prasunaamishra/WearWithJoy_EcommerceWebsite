const express = require('express')
const Product = require('../models/Product')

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

    const storedProducts = await Product.find(filter)
      .sort({ createdAt: -1, _id: 1 })
      .limit(200)
      .lean()
    const products = storedProducts.map(({ _id, __v, ...product }) => ({
      ...product,
      id: _id.toString(),
    }))

    return response.json({ products })
  } catch (error) {
    return next(error)
  }
})

module.exports = router
