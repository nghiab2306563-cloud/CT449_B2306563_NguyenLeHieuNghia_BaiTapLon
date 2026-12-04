const { Router } = require('express');
const { authenticate, authorize } = require('../middlewares/auth.middleware');

module.exports = resource => {
  const router = Router();
  const controller = require('../controllers/catalog.controller')(resource);
  router.get('/', controller.list);
  if (resource === 'books') {
    router.get('/discovery/sections', async (_req, res) => {
      res.set('Cache-Control', 'no-store');
      res.json(await require('../services/catalog.service').discovery());
    });
  }
  router.get('/:code', controller.detail);
  router.use(authenticate, authorize('NHAN_VIEN'));
  if (resource === 'books') {
    const { rateLimit } = require('express-rate-limit');
    router.post('/:code/cover',
      rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: 'draft-8', legacyHeaders: false, message: { message: 'Qua nhieu lan tai anh. Vui long thu lai sau.' } }),
      require('../middlewares/cover.middleware'),
      require('../controllers/cover.controller').upload,
    );
  }
  router.post('/', controller.create);
  router.patch('/:code', controller.update);
  router.delete('/:code', controller.remove);
  return router;
};
