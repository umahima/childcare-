import mongoose from 'mongoose'

const documentSchema = new mongoose.Schema({
  id: { type: String, required: true },
  kind: { type: String, required: true, enum: ['identity', 'business-registration', 'safety-plan', 'qualification', 'other'] },
  filename: { type: String, required: true },
  originalName: { type: String, required: true, maxlength: 160 },
  mimeType: { type: String, required: true, enum: ['application/pdf', 'image/jpeg', 'image/png'] },
  size: { type: Number, required: true, min: 1, max: 5 * 1024 * 1024 },
  uploadedAt: { type: Date, default: Date.now },
}, { _id: false })

const providerProfileSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
  centerName: { type: String, required: true, trim: true, maxlength: 120 },
  status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending', index: true },
  feedback: { type: String, default: '', maxlength: 1000 },
  documents: { type: [documentSchema], default: [] },
}, { timestamps: true, strict: 'throw' })

export default mongoose.models.ProviderProfile || mongoose.model('ProviderProfile', providerProfileSchema)
