import { Router } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import Asset, { ASSET_STATUSES } from '../models/Asset.js';
import WorkOrder from '../models/WorkOrder.js';
import { validate } from '../middleware/validate.js';

const router = Router();

const assetSchema = z.object({
  name: z.string().trim().min(1, 'Enter a name.').max(100),
  tag: z.string().trim().min(1, 'Enter a tag.').max(30).transform((s) => s.toUpperCase()),
  location: z.string().trim().max(100).optional(),
  status: z.enum(ASSET_STATUSES).optional()
});

router.param('id', (req, res, next, id) => {
  if (!mongoose.isValidObjectId(id)) return res.status(400).json({ error: 'Invalid id.' });
  next();
});

router.get('/', async (req, res) => {
  res.json(await Asset.find().sort({ name: 1 }).lean());
});

router.post('/', validate(assetSchema), async (req, res) => {
  const asset = await Asset.create(req.body);
  res.status(201).json(asset);
});

router.patch('/:id', validate(assetSchema.partial()), async (req, res) => {
  const asset = await Asset.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!asset) return res.status(404).json({ error: 'Asset not found.' });
  res.json(asset);
});

router.delete('/:id', async (req, res) => {
  const asset = await Asset.findByIdAndDelete(req.params.id);
  if (!asset) return res.status(404).json({ error: 'Asset not found.' });
  await WorkOrder.deleteMany({ asset: asset._id });
  res.status(204).end();
});

export default router;
