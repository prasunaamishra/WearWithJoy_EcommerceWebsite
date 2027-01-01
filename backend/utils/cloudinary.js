const cloudinary = require('cloudinary').v2

function getCloudinary() {
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env
  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
    const error = new Error('Configure Cloudinary credentials in the backend environment to upload images.')
    error.statusCode = 503
    throw error
  }

  cloudinary.config({
    cloud_name: CLOUDINARY_CLOUD_NAME,
    api_key: CLOUDINARY_API_KEY,
    api_secret: CLOUDINARY_API_SECRET,
    secure: true,
  })
  return cloudinary
}

function uploadProductImage(file) {
  const client = getCloudinary()
  return new Promise((resolve, reject) => {
    const stream = client.uploader.upload_stream(
      {
        folder: 'wear-with-joy/products',
        resource_type: 'image',
      },
      (error, result) => {
        if (error) return reject(error)
        if (!result?.secure_url || !result.public_id) {
          return reject(new Error('Cloudinary did not return the uploaded image details.'))
        }
        return resolve({ url: result.secure_url, publicId: result.public_id })
      },
    )
    stream.end(file.buffer)
  })
}

async function deleteProductImages(images) {
  if (!images.length) return []
  let client
  try {
    client = getCloudinary()
  } catch (error) {
    console.error('Could not remove Cloudinary images:', error.message)
    return images.map((image) => image.publicId)
  }
  const failures = []

  for (const image of images) {
    try {
      await client.uploader.destroy(image.publicId, { resource_type: 'image' })
    } catch (error) {
      failures.push(image.publicId)
      console.error(`Could not remove Cloudinary image ${image.publicId}:`, error.message)
    }
  }

  return failures
}

module.exports = { deleteProductImages, uploadProductImage }
