import { Router } from 'express';
import jwt from 'jsonwebtoken';
import crypto from 'node:crypto';
import { z } from 'zod';
import { COOKIE_NAME, isAdmin } from '../middleware/requireAdmin.js';
import { validate } from '../middleware/validate.js';

const router = Router();
const loginSchema = z.object({ password: z.string().min(1, 'Enter your password.').max(200) });

// Compare digests so the check takes the same time whatever the input.
function safeEqual(a, b) {
  const ha = crypto.createHash('sha256').update(String(a)).digest();
  const hb = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}

router.post('/login', validate(loginSchema), (req, res) => {
  const { ADMIN_PASSWORD, JWT_SECRET, NODE_ENV } = process.env;
  if (!ADMIN_PASSWORD || !JWT_SECRET) return res.status(500).json({ error: 'The server is not set up yet.' });
  if (!safeEqual(req.body.password, ADMIN_PASSWORD)) return res.status(401).json({ error: 'Wrong password.' });

  const token = jwt.sign({ role: 'admin' }, JWT_SECRET, { expiresIn: '8h' });
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'strict',
    secure: NODE_ENV === 'production',
    maxAge: 8 * 60 * 60 * 1000
  });
  res.json({ ok: true });
});

router.post('/logout', (req, res) => {
  res.clearCookie(COOKIE_NAME);
  res.json({ ok: true });
});

router.get('/me', (req, res) => {
  if (!isAdmin(req)) return res.status(401).json({ admin: false });
  res.json({ admin: true });
});

export default router;
