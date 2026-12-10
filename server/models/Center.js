import mongoose from 'mongoose'

const dayHoursSchema = new mongoose.Schema({
  dayOfWeek: { type: Number, required: true, min: 0, max: 6 },
  active: { type: Boolean, default: true },
  startTime: { type: String, required: true, match: /^([01]\d|2[0-3]):[0-5]\d$/ },
  endTime: { type: String, required: true, match: /^(?:([01]\d|2[0-3]):[0-5]\d|24:00)$/ },
}, { _id: false })

const verificationChecklistSchema = new mongoose.Schema({
  premisesInspected: { type: Boolean, default: false },
  emergencyPlanReviewed: { type: Boolean, default: false },
  caregiverChecksReviewed: { type: Boolean, default: false },
  capacityConfirmed: { type: Boolean, default: false },
}, { _id: false })

const centerSchema = new mongoose.Schema({
  providerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  name: { type: String, required: true, trim: true, maxlength: 120 },
  description: { type: String, default: '', maxlength: 2000 },
  address: { type: String, required: true, trim: true, maxlength: 240 },
  city: { type: String, required: true, trim: true, maxlength: 80, index: true },
  pinCode: { type: String, required: true, trim: true, match: /^[A-Za-z0-9 -]{3,12}$/ },
  serviceTypes: { type: [String], default: [] },
  ageGroups: { type: [String], default: [] },
  hours247: { type: Boolean, default: false },
  capacity: { type: Number, required: true, min: 1, max: 500 },
  hourlyPrice: { type: Number, required: true, min: 0, max: 100000 },
  dailyPrice: { type: Number, required: true, min: 0, max: 1000000 },
  monthlyPrice: { type: Number, required: true, min: 0, max: 10000000 },
  availability: { type: [dayHoursSchema], default: [] },
  holidays: { type: [String], default: [] },
  status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending', index: true },
  feedback: { type: String, default: '', maxlength: 1000 },
  verificationChecklist: { type: verificationChecklistSchema, default: () => ({}) },
}, { timestamps: true, strict: 'throw' })

centerSchema.index({ status: 1, city: 1, hours247: 1 })
centerSchema.index({ providerId: 1, status: 1 })

export default mongoose.models.Center || mongoose.model('Center', centerSchema)
