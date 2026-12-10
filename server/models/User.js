import mongoose from 'mongoose'

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254 },
  phone: { type: String, required: true, trim: true, maxlength: 20 },
  address: { type: String, default: '', trim: true, maxlength: 250 },
  passwordHash: { type: String, required: true, select: false },
  passwordResetTokenHash: { type: String, default: '', select: false },
  passwordResetExpiresAt: { type: Date, default: null, select: false },
  role: { type: String, required: true, enum: ['parent', 'provider'], immutable: true },
  disabled: { type: Boolean, default: false },
}, { timestamps: true, strict: 'throw' })

userSchema.index({ role: 1, createdAt: -1 })

export default mongoose.models.User || mongoose.model('User', userSchema)
