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

  const databaseName = process.env.MONGODB_DB_NAME || 'FYP'
  await mongoose.connect(connectionString, { dbName: databaseName })
  console.log(`Connected to MongoDB database ${databaseName}.`)
}

module.exports = connectToDatabase
