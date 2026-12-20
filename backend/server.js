require('dotenv').config()

const express = require('express')
const cookieParser = require('cookie-parser')
const connectToDatabase = require('./config/db')
const authRoutes = require('./routes/auth')
const accessRoutes = require('./routes/access')
const staffRoutes = require('./routes/staff')
const productRoutes = require('./routes/products')
const customerRoutes = require('./routes/customer')
const { getJwtSecret } = require('./utils/auth')

const app = express()
const port = process.env.PORT || 5000

app.use(express.json({ limit: '10kb' }))
app.use(cookieParser())

app.get('/api/test', (request, response) => {
  response.json({ message: 'Wear with Joy backend is running!' })
})

app.use('/api/auth', authRoutes)
app.use('/api/access', accessRoutes)
app.use('/api/staff', staffRoutes)
app.use('/api/products', productRoutes)
app.use('/api/customer', customerRoutes)

app.use((request, response) => {
  response.status(404).json({ message: 'Route not found.' })
})

app.use((error, request, response, next) => {
  if (response.headersSent) {
    return next(error)
  }

  if (error.type === 'entity.too.large') {
    return response.status(413).json({ message: 'Request body is too large.' })
  }

  if (error instanceof SyntaxError && error.status === 400 && 'body' in error) {
    return response.status(400).json({ message: 'Request body must be valid JSON.' })
  }

  console.error('Request failed:', error.message)
  return response.status(500).json({ message: 'An unexpected server error occurred.' })
})

async function startServer() {
  try {
    getJwtSecret()
    await connectToDatabase()

    app.listen(port, () => {
      console.log(`Backend server is running at http://localhost:${port}`)
    })
  } catch (error) {
    console.error('Could not start the server:', error.message)
    process.exit(1)
  }
}

startServer()
