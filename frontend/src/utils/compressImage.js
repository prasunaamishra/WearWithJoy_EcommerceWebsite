const TARGET_BYTES = 450 * 1024
const START_MAX_DIMENSION = 1200

function canvasToBlob(canvas, type, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob)
      else reject(new Error('This image could not be compressed.'))
    }, type, quality)
  })
}

async function compressImage(file) {
  if (!file.type.startsWith('image/')) throw new Error(`${file.name} is not an image.`)

  let bitmap
  try {
    bitmap = await createImageBitmap(file)
  } catch {
    throw new Error(`${file.name} could not be opened. Try another image file.`)
  }

  try {
    let longestSide = START_MAX_DIMENSION
    for (let sizeAttempt = 0; sizeAttempt < 4; sizeAttempt += 1) {
      const scale = Math.min(1, longestSide / Math.max(bitmap.width, bitmap.height))
      const canvas = document.createElement('canvas')
      canvas.width = Math.max(1, Math.round(bitmap.width * scale))
      canvas.height = Math.max(1, Math.round(bitmap.height * scale))
      const context = canvas.getContext('2d')
      if (!context) throw new Error('Your browser could not prepare this image for upload.')
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)

      for (const quality of [0.8, 0.74, 0.68, 0.62]) {
        let blob = await canvasToBlob(canvas, 'image/webp', quality)
        let extension = 'webp'
        if (blob.type !== 'image/webp') {
          blob = await canvasToBlob(canvas, 'image/jpeg', quality)
          extension = 'jpg'
        }
        if (blob.size <= TARGET_BYTES || sizeAttempt === 3) {
          const baseName = file.name.replace(/\.[^.]+$/, '') || 'product-image'
          return new File([blob], `${baseName}.${extension}`, { type: blob.type, lastModified: Date.now() })
        }
      }
      longestSide = Math.round(longestSide * 0.82)
    }
  } finally {
    bitmap.close()
  }

  throw new Error(`${file.name} could not be compressed.`)
}

export default compressImage
