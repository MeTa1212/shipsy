export const respond =
  (handler, status = 200) =>
  async (req, res, next) => {
    try {
      res.status(status).json(await handler(req));
      if (req.method !== 'GET') req.app.get('io')?.emit('changed');
    } catch (error) {
      next(error);
    }
  };
