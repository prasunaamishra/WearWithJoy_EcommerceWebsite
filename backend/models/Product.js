const mongoose = require('mongoose')

const productImageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true, trim: true },
    publicId: { type: String, required: true, trim: true },
  },
  { _id: false },
)

const productSchema = new mongoose.Schema(
  {
    slug: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      unique: true,
      match: /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 120,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 3000,
      default: '',
    },
    category: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    images: {
      type: [productImageSchema],
      default: [],
      validate: {
        validator(images) {
          return images.length <= 5
        },
        message: 'A product can have no more than five images.',
      },
    },
    price: {
      type: Number,
      required: true,
      min: 0.01,
    },
    discountPercentage: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },
    discountedPrice: {
      type: Number,
      min: 0,
      default: 0,
    },
    sizes: {
      type: [String],
      required: true,
      validate: {
        validator(sizes) {
          return sizes.length > 0 && sizes.every((size) => size.trim().length > 0)
        },
        message: 'Add at least one valid product size.',
      },
    },
    colours: {
      type: [String],
      default: [],
      validate: {
        validator(colours) {
          return colours.every((colour) => colour.trim().length > 0)
        },
        message: 'Product colours cannot be empty.',
      },
    },
    stock: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator(stock) {
          return Number.isInteger(stock)
        },
        message: 'Stock must be a whole number.',
      },
      default: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    isNewArrival: {
      type: Boolean,
      default: false,
    },
    compareAtPrice: {
      type: Number,
      min: 0,
      select: false,
    },
    imageUrl: {
      type: String,
      trim: true,
      maxlength: 2048,
      select: false,
    },
  },
  { timestamps: true },
)

productSchema.pre('validate', function calculateDiscountedPrice() {
  if (Number.isFinite(this.price) && Number.isFinite(this.discountPercentage)) {
    this.discountedPrice = Number(
      (this.price * (1 - this.discountPercentage / 100)).toFixed(2),
    )
  }
})

module.exports = mongoose.model('Product', productSchema, 'WearWithJoy')
