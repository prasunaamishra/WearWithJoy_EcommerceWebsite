const jwt = require('jsonwebtoken')

const AUTH_COOKIE_NAME = 'wear_with_joy_token'
const TOKEN_LIFETIME_SECONDS = 60 * 60

function getJwtSecret() {
  const secret = process.env.JWT_SECRET

  if (!secret || Buffer.byteLength(secret, 'utf8') < 32) {
    throw new Error('JWT_SECRET must be set to a random value of at least 32 characters.')
  }

  return secret
}

function createToken(user) {
  return jwt.sign({ sub: user.id }, getJwtSecret(), {
    algorithm: 'HS256',
    expiresIn: TOKEN_LIFETIME_SECONDS,
  })
}

function getAuthCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/api',
  }
}

function setAuthCookie(response, user) {
  response.cookie(AUTH_COOKIE_NAME, createToken(user), {
    ...getAuthCookieOptions(),
    maxAge: TOKEN_LIFETIME_SECONDS * 1000,
  })
}

module.exports = {
  AUTH_COOKIE_NAME,
  createToken,
  getAuthCookieOptions,
  getJwtSecret,
  setAuthCookie,
}
