import mongoose from 'mongoose'

const notificationSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  title: { type: String, required: true, trim: true, maxlength: 140 },
  message: { type: String, required: true, trim: true, maxlength: 500 },
  type: { type: String, enum: ['booking', 'account', 'review', 'system'], default: 'system' },
  readAt: { type: Date, default: null },
}, { timestamps: true, strict: 'throw' })
notificationSchema.index({ userId: 1, createdAt: -1 })
export default mongoose.models.Notification || mongoose.model('Notification', notificationSchema)
