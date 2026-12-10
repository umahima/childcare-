import mongoose from 'mongoose'

const caregiverSchema = new mongoose.Schema({
  providerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  name: { type: String, required: true, trim: true, maxlength: 70 },
  role: { type: String, required: true, trim: true, maxlength: 70 },
  qualification: { type: String, required: true, trim: true, maxlength: 120 },
  experience: { type: Number, required: true, min: 0, max: 50 },
  enabled: { type: Boolean, default: true },
  status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending', index: true },
  identityVerified: { type: Boolean, default: false },
  qualificationVerified: { type: Boolean, default: false },
  backgroundCheck: { type: String, enum: ['pending', 'review', 'clear'], default: 'pending' },
}, { timestamps: true, strict: 'throw' })

caregiverSchema.index({ providerId: 1, createdAt: -1 })

export default mongoose.models.Caregiver || mongoose.model('Caregiver', caregiverSchema)
