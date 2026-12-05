const bcrypt = require('bcryptjs')
const mongoose = require('mongoose')

const userSchema = new mongoose.Schema(
  {
    name: {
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
      enum: ['customer', 'staff', 'admin'],
      default: 'customer',
    },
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

userSchema.pre('save', async function hashPassword() {
  if (this.isModified('password')) {
    this.password = await bcrypt.hash(this.password, 12)
  }
})

module.exports = mongoose.model('User', userSchema)
