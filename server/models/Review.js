import mongoose from 'mongoose'

const reviewSchema = new mongoose.Schema({
  parentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  centerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Center', required: true, index: true },
  bookingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true, unique: true },
  rating: { type: Number, required: true, min: 1, max: 5 },
  comment: { type: String, default: '', trim: true, maxlength: 1000 },
  status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending', index: true },
  moderatedAt: { type: Date, default: null },
}, { timestamps: true, strict: 'throw' })
reviewSchema.index({ centerId: 1, createdAt: -1 })
export default mongoose.models.Review || mongoose.model('Review', reviewSchema)
