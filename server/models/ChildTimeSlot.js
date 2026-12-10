import mongoose from 'mongoose'

const childTimeSlotSchema = new mongoose.Schema({
  childId: { type: mongoose.Schema.Types.ObjectId, ref: 'ChildProfile', required: true },
  date: { type: String, required: true },
  time: { type: String, required: true },
  bookingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true },
}, { timestamps: true, strict: 'throw' })

childTimeSlotSchema.index({ childId: 1, date: 1, time: 1 }, { unique: true })
childTimeSlotSchema.index({ bookingId: 1 })

export default mongoose.models.ChildTimeSlot || mongoose.model('ChildTimeSlot', childTimeSlotSchema)
