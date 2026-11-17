import { Router } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import Asset from '../models/Asset.js';
import WorkOrder, { PRIORITIES, WO_STATUSES } from '../models/WorkOrder.js';
import { validate } from '../middleware/validate.js';

const router = Router();

const workOrderSchema = z.object({
  asset: z.string().refine((v) => mongoose.isValidObjectId(v), 'Pick an asset.'),
  title: z.string().trim().min(1, 'Enter a title.').max(120),
  description: z.string().trim().max(1000).optional(),
  priority: z.enum(PRIORITIES).optional(),
  status: z.enum(WO_STATUSES).optional(),
  dueDate: z.coerce.date({ invalid_type_error: 'Enter a valid due date.' })
});

router.param('id', (req, res, next, id) => {
  if (!mongoose.isValidObjectId(id)) return res.status(400).json({ error: 'Invalid id.' });
  next();
});

// GET /api/work-orders?status=open&asset=<id>&overdue=true
router.get('/', async (req, res) => {
  const filter = {};
  if (WO_STATUSES.includes(req.query.status)) filter.status = req.query.status;
  if (mongoose.isValidObjectId(req.query.asset)) filter.asset = req.query.asset;
  if (req.query.overdue === 'true') {
    filter.status = { $ne: 'done' };
    filter.dueDate = { $lt: new Date() };
  }
  const orders = await WorkOrder.find(filter).populate('asset', 'name tag').sort({ dueDate: 1 }).lean();
  res.json(orders);
});

router.post('/', validate(workOrderSchema), async (req, res) => {
  if (!(await Asset.exists({ _id: req.body.asset }))) return res.status(404).json({ error: 'Asset not found.' });
  const data = { ...req.body };
  if (data.status === 'done') data.completedAt = new Date();
  const order = await WorkOrder.create(data);
  res.status(201).json(order);
});

router.patch('/:id', validate(workOrderSchema.partial()), async (req, res) => {
  const update = { ...req.body };
  if (update.status === 'done') update.completedAt = new Date();
  else if (update.status) update.completedAt = null;
  const order = await WorkOrder.findByIdAndUpdate(req.params.id, update, { new: true, runValidators: true });
  if (!order) return res.status(404).json({ error: 'Work order not found.' });
  res.json(order);
});

router.delete('/:id', async (req, res) => {
  const order = await WorkOrder.findByIdAndDelete(req.params.id);
  if (!order) return res.status(404).json({ error: 'Work order not found.' });
  res.status(204).end();
});

export default router;
