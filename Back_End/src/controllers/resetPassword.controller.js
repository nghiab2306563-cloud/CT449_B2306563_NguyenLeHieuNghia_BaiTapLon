const validator = require('../validators/resetPassword.validator');
const service = require('../services/resetPassword.service');
exports.identify = async (req, res) => res.json(await service.identify(validator.identify(req.body)));
exports.reset = async (req, res) => res.json(await service.reset(validator.reset(req.body)));
