import mongoose from 'mongoose'

const childProfileSchema = new mongoose.Schema({
  parentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  name: { type: String, required: true, trim: true, maxlength: 80 },
  dateOfBirth: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
  notes: { type: String, default: '', maxlength: 1000 },
}, { timestamps: true, strict: 'throw' })

childProfileSchema.index({ parentId: 1, name: 1 })

export default mongoose.models.ChildProfile || mongoose.model('ChildProfile', childProfileSchema)
