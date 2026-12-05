const express = require('express')
const { requireAuth, requirePermission } = require('../middleware/requireAuth')
const { ROLE_PERMISSIONS } = require('../utils/permissions')

const router = express.Router()

function accessResponse(permission) {
  return (request, response) => response.json({
    role: request.user.role,
    permissions: ROLE_PERMISSIONS[request.user.role],
    featureStatus: 'Not implemented yet.',
    accessCheckedFor: permission,
  })
}

router.get(
  '/customer',
  requireAuth,
  requirePermission('products:read'),
  accessResponse('products:read'),
)

router.get(
  '/staff',
  requireAuth,
  requirePermission('retail:manage'),
  accessResponse('retail:manage'),
)

router.get(
  '/admin',
  requireAuth,
  requirePermission('dashboard:view'),
  accessResponse('dashboard:view'),
)

module.exports = router
