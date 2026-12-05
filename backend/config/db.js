const mongoose = require('mongoose')

async function connectToDatabase() {
  const connectionString = process.env.MONGODB_URI

  if (!connectionString) {
    throw new Error('MONGODB_URI is missing. Add it to your backend .env file.')
  }

  if (connectionString.includes('<') || connectionString.includes('>')) {
    throw new Error(
      'MONGODB_URI still has placeholders. Replace the username and password in backend/.env.',
    )
  }

  await mongoose.connect(connectionString)
  console.log('Connected to MongoDB.')
}

module.exports = connectToDatabase
