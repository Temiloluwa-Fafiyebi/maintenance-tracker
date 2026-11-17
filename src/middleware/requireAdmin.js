import jwt from 'jsonwebtoken';

export const COOKIE_NAME = 'mt_session';

export function isAdmin(req) {
  try {
    jwt.verify(req.cookies?.[COOKIE_NAME] ?? '', process.env.JWT_SECRET);
    return true;
  } catch {
    return false;
  }
}

export function requireAdmin(req, res, next) {
  if (!isAdmin(req)) return res.status(401).json({ error: 'Please sign in.' });
  next();
}
