const router = require('express').Router();
const { rateLimit } = require('express-rate-limit');
const { authenticate } = require('../middlewares/auth.middleware');
const controller = require('../controllers/profile.controller');

router.use(authenticate);
router.get('/', controller.me);
router.patch('/', controller.update);
router.post('/change-password', rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: 'draft-8', legacyHeaders: false, message: { message: 'Qua nhieu lan doi mat khau. Vui long thu lai sau.' } }), controller.changePassword);
module.exports = router;
