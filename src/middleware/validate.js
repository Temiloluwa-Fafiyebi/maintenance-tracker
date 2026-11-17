export const validate = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body);
  if (!result.success) {
    return res.status(400).json({
      error: 'Check your input.',
      fields: result.error.flatten().fieldErrors
    });
  }
  req.body = result.data;
  next();
};
