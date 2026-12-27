const express = require('express')
const mongoose = require('mongoose')
const Product = require('../models/Product')
const Order = require('../models/Order')
const { requireAuth, requireRole } = require('../middleware/requireAuth')

const router = express.Router()
router.use(requireAuth, requireRole('customer'))

function publicUser(user) {
  return { id: user.id, name: user.fullName, email: user.email, phone: user.phone || '', address: user.address || '' }
}

router.get('/account', (req, res) => res.json({ user: publicUser(req.user) }))

router.patch('/account', async (req, res, next) => {
  const { name, phone, address } = req.body || {}
  if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 80 ||
      typeof phone !== 'string' || phone.length > 30 || typeof address !== 'string' || address.length > 300) {
    return res.status(400).json({ message: 'Enter a valid name, phone number, and delivery address.' })
  }
  try {
    req.user.fullName = name.trim(); req.user.phone = phone.trim(); req.user.address = address.trim()
    await req.user.save()
    return res.json({ user: publicUser(req.user) })
  } catch (error) { return next(error) }
})

router.get('/cart', async (req, res, next) => {
  try {
    await req.user.populate('cart.product')
    const items = req.user.cart.filter((line) => line.product?.isActive).map((line) => ({
      productId: line.product.id, name: line.product.name, imageUrl: line.product.imageUrl,
      price: line.product.price, size: line.size, quantity: line.quantity,
    }))
    return res.json({ items })
  } catch (error) { return next(error) }
})

router.put('/cart', async (req, res, next) => {
  const { productId, size, quantity } = req.body || {}
  if (!mongoose.isValidObjectId(productId) || typeof size !== 'string' || !Number.isInteger(quantity) || quantity < 1 || quantity > 20) {
    return res.status(400).json({ message: 'Choose a valid product, size, and quantity.' })
  }
  try {
    const product = await Product.findOne({ _id: productId, isActive: true })
    if (!product || !product.sizes.includes(size)) return res.status(404).json({ message: 'That product or size is unavailable.' })
    const existing = req.user.cart.find((line) => line.product.equals(productId) && line.size === size)
    if (existing) existing.quantity = Math.min(20, existing.quantity + quantity)
    else req.user.cart.push({ product: productId, size, quantity })
    await req.user.save()
    return res.json({ message: 'Added to cart.' })
  } catch (error) { return next(error) }
})

router.delete('/cart/:productId/:size', async (req, res, next) => {
  try {
    req.user.cart = req.user.cart.filter((line) => !(line.product.equals(req.params.productId) && line.size === req.params.size))
    await req.user.save()
    return res.json({ message: 'Item removed.' })
  } catch (error) { return next(error) }
})

router.get('/favorites', async (req, res, next) => {
  try {
    await req.user.populate('favorites')
    return res.json({ products: req.user.favorites.filter((product) => product?.isActive).map(({ _id, __v, ...product }) => ({ ...product, id: _id.toString() })) })
  } catch (error) { return next(error) }
})

router.put('/favorites/:productId', async (req, res, next) => {
  if (!mongoose.isValidObjectId(req.params.productId)) return res.status(400).json({ message: 'Invalid product.' })
  try {
    const product = await Product.findOne({ _id: req.params.productId, isActive: true })
    if (!product) return res.status(404).json({ message: 'Product not found.' })
    const index = req.user.favorites.findIndex((id) => id.equals(product.id))
    if (index >= 0) req.user.favorites.splice(index, 1)
    else req.user.favorites.push(product.id)
    await req.user.save()
    return res.json({ favorite: index < 0 })
  } catch (error) { return next(error) }
})

router.get('/orders', async (req, res, next) => {
  try { return res.json({ orders: await Order.find({ user: req.user.id }).sort({ createdAt: -1 }).limit(50).lean() }) }
  catch (error) { return next(error) }
})

router.post('/orders', async (req, res, next) => {
  const { address, phone } = req.body || {}
  if (typeof address !== 'string' || address.trim().length < 8 || address.length > 300 || typeof phone !== 'string' || phone.trim().length < 7 || phone.length > 30) {
    return res.status(400).json({ message: 'Add a delivery address and valid phone number before checkout.' })
  }
  try {
    const populated = await req.user.populate('cart.product')
    const cart = populated.cart.filter((line) => line.product?.isActive && line.product.sizes.includes(line.size))
    if (!cart.length) return res.status(400).json({ message: 'Your cart is empty. Add an available product first.' })
    const items = cart.map((line) => ({ product: line.product.id, name: line.product.name, size: line.size, quantity: line.quantity, unitPrice: line.product.price }))
    const order = await Order.create({ user: req.user.id, items, total: items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0), address: address.trim(), phone: phone.trim() })
    req.user.cart = []
    req.user.address = address.trim()
    req.user.phone = phone.trim()
    await req.user.save()
    return res.status(201).json({ order })
  } catch (error) { return next(error) }
})

module.exports = router
