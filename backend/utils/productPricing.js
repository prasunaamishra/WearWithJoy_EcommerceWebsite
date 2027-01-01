function getProductPricing(product) {
  const legacyOriginalPrice = Number(product.compareAtPrice)
  const hasLegacyDiscount =
    Number.isFinite(legacyOriginalPrice) &&
    legacyOriginalPrice > Number(product.price)

  if (hasLegacyDiscount && (!product.discountPercentage || product.discountPercentage === 0)) {
    const discountPercentage = Math.round(
      (1 - Number(product.price) / legacyOriginalPrice) * 100,
    )
    return {
      price: legacyOriginalPrice,
      discountPercentage,
      discountedPrice: Number(product.price),
    }
  }

  const price = Number(product.price)
  const discountPercentage = Number(product.discountPercentage || 0)
  return {
    price,
    discountPercentage,
    discountedPrice: Number(
      (price * (1 - discountPercentage / 100)).toFixed(2),
    ),
  }
}

function toPublicProduct(product) {
  const pricing = getProductPricing(product)
  const images = product.images?.length
    ? product.images
    : product.imageUrl
      ? [{ url: product.imageUrl, publicId: '' }]
      : []

  const publicFields = { ...product }
  delete publicFields.compareAtPrice
  delete publicFields.__v
  return {
    ...publicFields,
    id: product._id?.toString() || product.id,
    ...pricing,
    images,
    imageUrl: images[0]?.url || '',
    primaryImageUrl: images[0]?.url || '',
    stock: Number.isInteger(product.stock) ? product.stock : 0,
    available: Number.isInteger(product.stock) && product.stock > 0,
  }
}

module.exports = { getProductPricing, toPublicProduct }
