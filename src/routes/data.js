import { Router } from 'express';
import Asset from '../models/Asset.js';
import WorkOrder from '../models/WorkOrder.js';

const router = Router();

// "Delete my data": removes every record, not a soft delete.
router.delete('/', async (req, res) => {
  await Promise.all([WorkOrder.deleteMany({}), Asset.deleteMany({})]);
  res.json({ ok: true });
});

export default router;
