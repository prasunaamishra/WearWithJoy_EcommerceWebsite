const crypto = require('node:crypto')
const fs = require('node:fs/promises')
const path = require('node:path')

const uploadsDirectory = path.join(__dirname, '..', 'uploads')
const extensionByMimeType = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
}

async function uploadProductImage(file) {
  const extension = extensionByMimeType[file.mimetype]
  if (!extension) throw new Error('Upload JPG, PNG, or WebP product images.')
  await fs.mkdir(uploadsDirectory, { recursive: true })
  const fileName = `${crypto.randomUUID()}${extension}`
  await fs.writeFile(path.join(uploadsDirectory, fileName), file.buffer, { flag: 'wx' })
  return { url: `/uploads/${fileName}`, publicId: fileName }
}

async function deleteProductImages(images) {
  const localImages = images.filter((image) => /^[a-f0-9-]+\.(jpg|png|webp)$/i.test(image.publicId || ''))
  const results = await Promise.allSettled(localImages.map((image) => fs.unlink(path.join(uploadsDirectory, image.publicId))))
  return results.flatMap((result, index) => result.status === 'rejected' && result.reason.code !== 'ENOENT'
    ? [localImages[index].publicId]
    : [])
}

module.exports = { deleteProductImages, uploadProductImage }
