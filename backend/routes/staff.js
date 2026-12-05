const express = require('express')
const { requireAuth, requirePermission } = require('../middleware/requireAuth')

const router = express.Router()

router.get('/', requireAuth, requirePermission('retail:manage'), (request, response) => {
  return response.json({
    message: 'Staff access granted.',
    featureStatus: 'Retail management features are not implemented yet.',
  })
})

module.exports = router
