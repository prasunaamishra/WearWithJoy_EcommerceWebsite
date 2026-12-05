require('dotenv').config()

const mongoose = require('mongoose')
const connectToDatabase = require('../config/db')
const User = require('../models/User')
const { getJwtSecret } = require('../utils/auth')

async function createStaffAccount() {
  const { STAFF_NAME, STAFF_EMAIL, STAFF_PASSWORD, STAFF_ROLE = 'admin' } = process.env
  const email = STAFF_EMAIL?.trim().toLowerCase()

  if (!STAFF_NAME || STAFF_NAME.trim().length < 2) {
    throw new Error('Set STAFF_NAME to the staff member name.')
  }

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('Set STAFF_EMAIL to a valid email address.')
  }

  if (!STAFF_PASSWORD || STAFF_PASSWORD.length < 8 || Buffer.byteLength(STAFF_PASSWORD, 'utf8') > 72) {
    throw new Error('Set STAFF_PASSWORD to 8-72 bytes.')
  }

  if (!['staff', 'admin'].includes(STAFF_ROLE)) {
    throw new Error('STAFF_ROLE must be either staff or admin.')
  }

  getJwtSecret()
  await connectToDatabase()

  const existingUser = await User.findOne({ email })
  if (existingUser) {
    throw new Error(`An account with ${email} already exists.`)
  }

  await User.create({
    name: STAFF_NAME.trim(),
    email,
    password: STAFF_PASSWORD,
    role: STAFF_ROLE,
  })

  console.log(`Created ${STAFF_ROLE} account for ${email}.`)
}

createStaffAccount()
  .catch((error) => {
    console.error('Could not create staff account:', error.message)
    process.exitCode = 1
  })
  .finally(async () => {
    await mongoose.disconnect()
  })
