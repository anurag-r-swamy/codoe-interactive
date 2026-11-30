export function validate(schema) {
  return async (req, res, next) => {
    try {
      const parsed = await schema.parseAsync({
        body: req.body,
        query: req.query,
        params: req.params,
      });
      req.validated = parsed;
      next();
    } catch (err) {
      if (err.errors) {
        const issues = err.errors.map((e) => ({
          field: e.path.join('.').replace(/^body\.|^query\.|^params\./, ''),
          message: e.message,
        }));
        return res.status(400).json({
          success: false,
          message: issues[0]?.message || 'Validation failed.',
          errors: issues,
        });
      }
      return res.status(400).json({
        success: false,
        message: 'Invalid request data.',
      });
    }
  };
}

