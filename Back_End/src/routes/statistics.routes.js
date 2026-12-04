const router = require('express').Router();
const { authenticate, authorize } = require('../middlewares/auth.middleware');
const controller = require('../controllers/statistics.controller');

router.use(authenticate, authorize('NHAN_VIEN', ['QUAN_LY']));
router.get('/', controller.summary);
module.exports = router;
