const express = require('express')
const Category = require('../models/Category')

const router = express.Router()

router.get('/', async (request, response, next) => {
  try {
    const categories = await Category.find({ isActive: true })
      .select('name')
      .sort({ name: 1 })
      .lean()

    return response.json({
      categories: categories.map(({ _id, name }) => ({ id: _id.toString(), name })),
    })
  } catch (error) {
    return next(error)
  }
})

module.exports = router
