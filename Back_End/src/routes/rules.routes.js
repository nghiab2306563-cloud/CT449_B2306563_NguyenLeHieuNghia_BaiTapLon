const router = require('express').Router();
const { authenticate, authorize } = require('../middlewares/auth.middleware');
const controller = require('../controllers/rules.controller');

router.use(authenticate);
router.get('/borrowing-limit', authorize('DOC_GIA'), controller.borrowingLimit);
router.use(authorize('NHAN_VIEN', ['QUAN_LY']));
router.get('/', controller.get);
router.patch('/', controller.update);
module.exports = router;
