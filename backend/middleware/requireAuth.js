const jwt = require('jsonwebtoken')
const User = require('../models/User')
const { AUTH_COOKIE_NAME, getJwtSecret } = require('../utils/auth')
const { ROLE_PERMISSIONS } = require('../utils/permissions')

async function requireAuth(request, response, next) {
  const token = request.cookies?.[AUTH_COOKIE_NAME]

  if (!token) {
    return response.status(401).json({ message: 'Please log in to continue.' })
  }

  try {
    const payload = jwt.verify(token, getJwtSecret(), { algorithms: ['HS256'] })
    if (typeof payload === 'string' || typeof payload.sub !== 'string') {
      return response.status(401).json({ message: 'Your session is invalid. Please log in again.' })
    }

    const user = await User.findById(payload.sub)
    if (!user) {
      return response.status(401).json({ message: 'Your session is invalid. Please log in again.' })
    }

    if (!user.isActive || !['admin', 'customer'].includes(user.role)) {
      return response.status(403).json({ message: 'This account is not permitted to access the application.' })
    }

    request.user = user
    return next()
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      return response.status(401).json({ message: 'Your session has expired. Please log in again.' })
    }

    return next(error)
  }
}

function requireRole(...allowedRoles) {
  return (request, response, next) => {
    if (!request.user || !allowedRoles.includes(request.user.role)) {
      return response.status(403).json({ message: 'You do not have permission to access this resource.' })
    }

    return next()
  }
}

function requirePermission(permission) {
  return (request, response, next) => {
    const permissions = ROLE_PERMISSIONS[request.user?.role] || []

    if (!permissions.includes(permission)) {
      return response.status(403).json({ message: 'You do not have permission to access this resource.' })
    }

    return next()
  }
}

module.exports = { requireAuth, requireRole, requirePermission }
