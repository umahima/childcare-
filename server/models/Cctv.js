import mongoose from 'mongoose'

const verificationHistorySchema = new mongoose.Schema({
  id: { type: String, required: true },
  action: { type: String, required: true, enum: ['submitted', 'updated', 'approved', 'rejected'] },
  status: { type: String, required: true, enum: ['pending', 'approved', 'rejected'] },
  remarks: { type: String, default: '', trim: true, maxlength: 1000 },
  actorRole: { type: String, required: true, enum: ['provider', 'admin'] },
  actorLabel: { type: String, default: '', trim: true, maxlength: 160 },
  createdAt: { type: Date, default: Date.now },
}, { _id: false })

const cctvSchema = new mongoose.Schema({
  centerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Center', required: true, unique: true, index: true },
  providerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  cctvInstalled: { type: Boolean, required: true, default: false },
  availabilityStatus: {
    type: String,
    required: true,
    enum: ['available', 'partial', 'unavailable', 'not_installed'],
    default: 'not_installed',
  },
  workingStatus: {
    type: String,
    required: true,
    enum: ['working', 'maintenance', 'not_working', 'not_applicable'],
    default: 'not_applicable',
  },
  cameraCount: { type: Number, required: true, min: 0, max: 200, default: 0 },
  coverageAreas: { type: [String], default: [] },
  lastInspectionDate: { type: String, default: '', match: /^$|^\d{4}-\d{2}-\d{2}$/ },
  description: { type: String, default: '', trim: true, maxlength: 1500 },
  verificationStatus: {
    type: String,
    required: true,
    enum: ['pending', 'approved', 'rejected'],
    default: 'pending',
    index: true,
  },
  verificationRemarks: { type: String, default: '', trim: true, maxlength: 1000 },
  verifiedAt: { type: Date, default: null },
  verifiedBy: { type: String, default: '', trim: true, maxlength: 254 },
  verificationHistory: { type: [verificationHistorySchema], default: [] },
}, { timestamps: true, strict: 'throw' })

cctvSchema.index({ verificationStatus: 1, cctvInstalled: 1 })
cctvSchema.index({ providerId: 1, verificationStatus: 1 })

export default mongoose.models.Cctv || mongoose.model('Cctv', cctvSchema)
