require('dotenv').config()

const mongoose = require('mongoose')
const connectToDatabase = require('../config/db')
const Product = require('../models/Product')

const products = [
  {
    slug: 'sage-wrap-midi-dress',
    name: 'Sage Wrap Midi Dress',
    category: 'Dresses',
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    price: 3499,
    compareAtPrice: 4999,
    isNewArrival: true,
  },
  {
    slug: 'rosewood-linen-midi-dress',
    name: 'Rosewood Linen Midi Dress',
    category: 'Dresses',
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    price: 3450,
    isNewArrival: true,
  },
  {
    slug: 'ivory-chikankari-kurti-set',
    name: 'Ivory Chikankari Kurti Set',
    category: 'Kurtis & Tunics',
    sizes: ['S', 'M', 'L', 'XL'],
    price: 2850,
    isNewArrival: true,
  },
  {
    slug: 'mocha-linen-blazer-set',
    name: 'Mocha Linen Blazer Set',
    category: 'Co-ord Sets',
    sizes: ['S', 'M', 'L', 'XL'],
    price: 4600,
    isNewArrival: true,
  },
  {
    slug: 'blush-satin-wrap-blouse',
    name: 'Blush Satin Wrap Blouse',
    category: 'Tops & Blouses',
    sizes: ['XS', 'S', 'M', 'L'],
    price: 1950,
    isNewArrival: true,
  },
  {
    slug: 'petal-rose-wrap-dress',
    name: 'Petal Rose Wrap Dress',
    category: 'Dresses',
    sizes: ['XS', 'S', 'M', 'L'],
    price: 3150,
    isNewArrival: true,
  },
]

async function seedProducts() {
  try {
    await connectToDatabase()

    const operations = products.map((product) => ({
      updateOne: {
        filter: { slug: product.slug },
        update: { $set: product },
        upsert: true,
      },
    }))

    await Product.bulkWrite(operations)
    console.log(`Seeded ${products.length} catalog products.`)
  } finally {
    await mongoose.disconnect()
  }
}

seedProducts()
  .catch((error) => {
    console.error('Could not seed catalog products:', error.message)
    process.exitCode = 1
  })
