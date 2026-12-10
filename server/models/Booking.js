import mongoose from 'mongoose'

const bookingSchema = new mongoose.Schema({
  parentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  childId: { type: mongoose.Schema.Types.ObjectId, ref: 'ChildProfile', required: true },
  centerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Center', required: true, index: true },
  providerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  plan: { type: String, enum: ['hourly', 'daily', 'monthly'], required: true },
  startDate: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
  endDate: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
  startTime: { type: String, default: '' },
  endTime: { type: String, default: '' },
  service: { type: String, required: true, maxlength: 80 },
  amount: { type: Number, required: true, min: 0 },
  status: { type: String, enum: ['pending', 'confirmed', 'rejected', 'cancelled', 'completed'], default: 'pending', index: true },
  paymentStatus: { type: String, enum: ['unpaid', 'pending', 'paid', 'refunded'], default: 'unpaid', index: true },
  paymentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Payment' },
  slotKeys: { type: [String], default: [] },
}, { timestamps: true, strict: 'throw' })

bookingSchema.index({ parentId: 1, createdAt: -1 })
bookingSchema.index({ centerId: 1, startDate: 1, status: 1 })
bookingSchema.index({ providerId: 1, status: 1 })

export default mongoose.models.Booking || mongoose.model('Booking', bookingSchema)
