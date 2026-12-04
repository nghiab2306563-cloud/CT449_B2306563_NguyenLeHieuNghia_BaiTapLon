const router = require('express').Router();
const { rateLimit } = require('express-rate-limit');
const controller = require('../controllers/auth.controller');
const { authenticate, authorize } = require('../middlewares/auth.middleware');

const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: 'draft-8', legacyHeaders: false, message: { message: 'Qua nhieu yeu cau. Vui long thu lai sau.' } });
const resetController = require('../controllers/resetPassword.controller');
const resetLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: 'draft-8', legacyHeaders: false, message: { message: 'Qua nhieu lan thu. Vui long thu lai sau.' } });
router.post('/forgot-password', resetLimiter, resetController.identify);
router.post('/reset-password', resetLimiter, resetController.reset);
router.post('/register', limiter, controller.register);
router.post('/login', limiter, controller.readerLogin);
router.post('/staff/login', limiter, controller.staffLogin);
router.get('/me', authenticate, controller.me);
router.get('/staff/me', authenticate, authorize('NHAN_VIEN'), controller.me);
router.get('/admin/me', authenticate, authorize('NHAN_VIEN', ['QUAN_LY']), controller.me);
module.exports = router;
