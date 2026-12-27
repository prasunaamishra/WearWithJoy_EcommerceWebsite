require('dotenv').config()

const mongoose = require('mongoose')
const connectToDatabase = require('../config/db')
const User = require('../models/User')
const { ADMIN_EMAIL } = require('../utils/admin')

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function getAdminConfiguration() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase()
  const password = process.env.ADMIN_PASSWORD

  if (!email || !emailPattern.test(email) || email !== ADMIN_EMAIL) {
    throw new Error(`Set ADMIN_EMAIL to the required administrator email: ${ADMIN_EMAIL}.`)
  }

  if (
    typeof password !== 'string' ||
    password.length < 8 ||
    Buffer.byteLength(password, 'utf8') > 72
  ) {
    throw new Error('Set ADMIN_PASSWORD to a private password between 8 and 72 bytes.')
  }

  return { email, password }
}

async function seedAdmin() {
  const { email, password } = getAdminConfiguration()

  await connectToDatabase()
  await User.init()

  await User.collection.updateMany(
    { fullName: { $exists: false }, name: { $type: 'string' } },
    { $rename: { name: 'fullName' } },
  )
  await User.collection.updateMany(
    { isActive: { $exists: false } },
    { $set: { isActive: true } },
  )

  const existingAdmin = await User.findOne({ role: 'admin' })
  if (existingAdmin) {
    if (existingAdmin.email !== email) {
      throw new Error(`An admin account already exists with a different email: ${existingAdmin.email}.`)
    }

    console.log(`Admin account ${email} already exists. No changes were made.`)
    return
  }

  const existingAccount = await User.findOne({ email })
  if (existingAccount) {
    throw new Error(`An account already exists for ${email}, but it is not an admin.`)
  }

  try {
    await User.create({
      fullName: 'Wear with Joy Administrator',
      email,
      password,
      role: 'admin',
    })
    console.log(`Created the admin account for ${email}.`)
  } catch (error) {
    if (error.code === 11000) {
      const adminCreatedAtSameTime = await User.findOne({ email, role: 'admin' })
      if (adminCreatedAtSameTime) {
        console.log(`Admin account ${email} already exists. No changes were made.`)
        return
      }

      throw new Error('Could not create the admin because a conflicting account already exists.')
    }

    throw error
  }
}

seedAdmin()
  .catch((error) => {
    console.error('Could not seed the admin account:', error.message)
    process.exitCode = 1
  })
  .finally(async () => {
    await mongoose.disconnect()
  })
