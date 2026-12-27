const bcrypt = require('bcryptjs')
const mongoose = require('mongoose')

const userSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80,
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      unique: true,
      maxlength: 254,
    },
    password: {
      type: String,
      required: true,
      minlength: 8,
      validate: {
        validator(password) {
          return Buffer.byteLength(password, 'utf8') <= 72
        },
        message: 'Password must be no longer than 72 bytes.',
      },
      select: false,
    },
    role: {
      type: String,
      enum: ['customer', 'admin'],
      default: 'customer',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    cart: [{
      product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
      size: { type: String, required: true, maxlength: 8 },
      quantity: { type: Number, required: true, min: 1, max: 20, default: 1 },
    }],
    favorites: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Product' }],
    phone: { type: String, trim: true, maxlength: 30, default: '' },
    address: { type: String, trim: true, maxlength: 300, default: '' },
  },
  {
    timestamps: true,
    toJSON: {
      transform(document, result) {
        delete result.password
        delete result.__v
        return result
      },
    },
  },
)

userSchema.index(
  { role: 1 },
  { unique: true, partialFilterExpression: { role: 'admin' } },
)

userSchema.pre('save', async function hashPassword() {
  if (this.isModified('password')) {
    this.password = await bcrypt.hash(this.password, 12)
  }
})

module.exports = mongoose.model('User', userSchema)
