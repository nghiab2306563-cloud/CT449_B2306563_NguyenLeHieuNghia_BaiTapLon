const router = require('express').Router();
const { authenticate, authorize } = require('../middlewares/auth.middleware');
const controller = require('../controllers/reader.controller');

router.use(authenticate, authorize('NHAN_VIEN', ['QUAN_LY']));
router.get('/', controller.list);
router.get('/:code', controller.detail);
router.patch('/:code/status', controller.status);
module.exports = router;
