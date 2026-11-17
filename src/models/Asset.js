import mongoose from 'mongoose';

export const ASSET_STATUSES = ['operational', 'under_maintenance', 'out_of_service'];

const assetSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  tag: { type: String, required: true, trim: true, uppercase: true, maxlength: 30, unique: true },
  location: { type: String, trim: true, maxlength: 100, default: '' },
  status: { type: String, enum: ASSET_STATUSES, default: 'operational' }
}, { timestamps: true });

export default mongoose.model('Asset', assetSchema);
