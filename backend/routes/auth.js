const bcrypt = require('bcryptjs')
const express = require('express')
const User = require('../models/User')
const { requireAuth } = require('../middleware/requireAuth')
const { AUTH_COOKIE_NAME, getAuthCookieOptions, setAuthCookie } = require('../utils/auth')
const { ADMIN_EMAIL } = require('../utils/admin')

const router = express.Router()
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function toPublicUser(user) {
  return {
    id: user.id,
    name: user.fullName,
    email: user.email,
    role: user.role,
  }
}

function isDuplicateEmailError(error) {
  return error.code === 11000
}

router.post('/register', async (request, response, next) => {
  const { name, email, password } = request.body ?? {}

  if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 80) {
    return response.status(400).json({ message: 'Name must be between 2 and 80 characters.' })
  }

  if (typeof email !== 'string' || email.trim().length > 254 || !emailPattern.test(email.trim())) {
    return response.status(400).json({ message: 'Enter a valid email address.' })
  }

  if (typeof password !== 'string' || password.length < 8) {
    return response.status(400).json({ message: 'Password must be at least 8 characters.' })
  }

  if (Buffer.byteLength(password, 'utf8') > 72) {
    return response.status(400).json({ message: 'Password must be no longer than 72 bytes.' })
  }

  try {
    const normalizedEmail = email.trim().toLowerCase()
    if (normalizedEmail === ADMIN_EMAIL) {
      return response.status(400).json({ message: 'This email address is reserved for the administrator.' })
    }

    const existingUser = await User.findOne({ email: normalizedEmail })

    if (existingUser) {
      return response.status(409).json({ message: 'An account with this email already exists.' })
    }

    const user = await User.create({
      fullName: name.trim(),
      email: normalizedEmail,
      password,
      role: 'customer',
    })

    setAuthCookie(response, user)
    return response.status(201).json({ user: toPublicUser(user) })
  } catch (error) {
    if (isDuplicateEmailError(error)) {
      return response.status(409).json({ message: 'An account with this email already exists.' })
    }

    return next(error)
  }
})

router.post('/login', async (request, response, next) => {
  const { email, password } = request.body ?? {}

  if (
    typeof email !== 'string' ||
    email.trim().length > 254 ||
    !emailPattern.test(email.trim()) ||
    typeof password !== 'string' ||
    password.length < 8
  ) {
    return response.status(400).json({ message: 'Enter a valid email address and password.' })
  }

  if (Buffer.byteLength(password, 'utf8') > 72) {
    return response.status(400).json({ message: 'Password must be no longer than 72 bytes.' })
  }

  try {
    const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+password')
    const passwordMatches = user && await bcrypt.compare(password, user.password)

    if (!passwordMatches) {
      return response.status(401).json({ message: 'Email or password is incorrect.' })
    }

    if (!user.isActive) {
      return response.status(403).json({ message: 'This account is inactive. Please contact the administrator.' })
    }

    setAuthCookie(response, user)
    return response.json({ user: toPublicUser(user) })
  } catch (error) {
    return next(error)
  }
})

router.post('/logout', (request, response) => {
  response.clearCookie(AUTH_COOKIE_NAME, getAuthCookieOptions())
  return response.json({ message: 'You have been logged out.' })
})

router.get('/me', requireAuth, (request, response) => {
  return response.json({ user: toPublicUser(request.user) })
})

module.exports = router
