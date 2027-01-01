const multer = require('multer')

const uploadProductImages = multer({
  storage: multer.memoryStorage(),
  limits: {
    files: 5,
    fileSize: 5 * 1024 * 1024,
  },
  fileFilter(request, file, callback) {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)) {
      const error = new Error('Upload JPG, PNG, or WebP product images.')
      error.statusCode = 400
      return callback(error)
    }
    return callback(null, true)
  },
})

module.exports = uploadProductImages
