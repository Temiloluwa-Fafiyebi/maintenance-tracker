// Last line of defence: users never see a stack trace or a raw database error.
export function errorHandler(err, req, res, next) {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON.' });
  if (err.type === 'entity.too.large') return res.status(413).json({ error: 'Request is too large.' });
  if (err.code === 11000) return res.status(409).json({ error: 'That asset tag is already in use.' });
  console.error(err);
  res.status(500).json({ error: 'Something went wrong. Please try again.' });
}
