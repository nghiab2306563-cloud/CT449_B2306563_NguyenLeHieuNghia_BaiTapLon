const router = require('express').Router();
const {authenticate,authorize} = require('../middlewares/auth.middleware');
const controller = require('../controllers/loan.controller');
router.use(authenticate);
router.get('/',controller.list);
router.get('/:code',controller.detail);
router.post('/',authorize('DOC_GIA'),controller.request);
router.post('/:code/cancel',authorize('DOC_GIA'),controller.action('cancel'));
for (const action of ['approve','reject','handover','return']) {
  router.post(`/:code/${action}`,authorize('NHAN_VIEN'),controller.action(action));
}
module.exports = router;
