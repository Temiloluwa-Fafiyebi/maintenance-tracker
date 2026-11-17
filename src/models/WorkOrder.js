import mongoose from 'mongoose';

export const PRIORITIES = ['low', 'medium', 'high'];
export const WO_STATUSES = ['open', 'in_progress', 'done'];

const workOrderSchema = new mongoose.Schema({
  asset: { type: mongoose.Schema.Types.ObjectId, ref: 'Asset', required: true, index: true },
  title: { type: String, required: true, trim: true, maxlength: 120 },
  description: { type: String, trim: true, maxlength: 1000, default: '' },
  priority: { type: String, enum: PRIORITIES, default: 'medium' },
  status: { type: String, enum: WO_STATUSES, default: 'open' },
  dueDate: { type: Date, required: true },
  completedAt: { type: Date, default: null }
}, { timestamps: true });

// Supports the overdue query: not done, due before now.
workOrderSchema.index({ status: 1, dueDate: 1 });

export default mongoose.model('WorkOrder', workOrderSchema);
