import mongoose from 'mongoose'

const complaintSchema = new mongoose.Schema({
  parentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  providerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
  bookingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', default: null, index: true },
  subject: { type: String, required: true, trim: true, maxlength: 140 },
  details: { type: String, required: true, trim: true, maxlength: 2000 },
  status: { type: String, enum: ['open', 'investigating', 'resolved', 'dismissed'], default: 'open', index: true },
  resolution: { type: String, default: '', trim: true, maxlength: 2000 },
}, { timestamps: true, strict: 'throw' })

complaintSchema.index({ status: 1, createdAt: -1 })

export default mongoose.models.Complaint || mongoose.model('Complaint', complaintSchema)
