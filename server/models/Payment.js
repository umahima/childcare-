import mongoose from 'mongoose'

const paymentSchema = new mongoose.Schema({
  parentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  bookingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', default: null, index: true },
  centerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Center', default: null },
  amount: { type: Number, required: true, min: 1 },
  currency: { type: String, default: 'INR' },
  paymentMethod: { type: String, enum: ['card', 'upi', 'netbanking'], required: true },
  status: { type: String, enum: ['completed', 'pending', 'failed', 'refunded'], default: 'completed', index: true },
  transactionId: { type: String, required: true, unique: true },
  invoiceNumber: { type: String, required: true, unique: true },
  description: { type: String, required: true, maxlength: 250 },
  payerName: { type: String, default: '' },
  payerEmail: { type: String, default: '' },
  paymentDetails: {
    last4: { type: String, default: '' },
    cardBrand: { type: String, default: '' },
    upiId: { type: String, default: '' },
    bankName: { type: String, default: '' },
  },
  paidAt: { type: Date, default: Date.now },
}, { timestamps: true, strict: 'throw' })

paymentSchema.index({ parentId: 1, createdAt: -1 })
paymentSchema.index({ bookingId: 1 })

export default mongoose.models.Payment || mongoose.model('Payment', paymentSchema)
