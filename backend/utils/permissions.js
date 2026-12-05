const STAFF_PERMISSIONS = [
  'retail:manage',
  'sales:record',
  'inventory:operate',
  'orders:read:relevant',
]

const ROLE_PERMISSIONS = Object.freeze({
  customer: Object.freeze([
    'products:read',
    'virtual-try-on:use',
    'size-recommendation:receive',
    'cart:manage',
    'orders:create',
    'orders:read:own',
  ]),
  staff: Object.freeze([...STAFF_PERMISSIONS]),
  admin: Object.freeze([
    ...STAFF_PERMISSIONS,
    'products:manage',
    'suppliers:manage',
    'inventory:manage',
    'users:manage',
    'orders:manage',
    'dashboard:view',
  ]),
})

module.exports = { ROLE_PERMISSIONS }
