import mongoose from 'mongoose'

const capacitySlotSchema = new mongoose.Schema({
  _id: { type: String },
  centerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Center', required: true },
  date: { type: String, required: true },
  time: { type: String, required: true },
  bookingIds: { type: [mongoose.Schema.Types.ObjectId], default: [] },
}, { timestamps: true, strict: 'throw' })

export default mongoose.models.CapacitySlot || mongoose.model('CapacitySlot', capacitySlotSchema)
