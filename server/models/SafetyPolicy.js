import mongoose from 'mongoose'

const safetyPolicySchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 100 },
  body: { type: String, required: true, trim: true, maxlength: 3000 },
  published: { type: Boolean, default: true },
  updatedBy: { type: String, default: '', maxlength: 254 },
}, { timestamps: true, strict: 'throw' })

safetyPolicySchema.index({ published: 1, updatedAt: -1 })

export default mongoose.models.SafetyPolicy || mongoose.model('SafetyPolicy', safetyPolicySchema)
