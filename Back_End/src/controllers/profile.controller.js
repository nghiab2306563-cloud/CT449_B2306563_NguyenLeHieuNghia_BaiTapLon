const validator = require('../validators/profile.validator');
const service = require('../services/profile.service');
const { publicAccount } = require('../services/auth.service');

exports.me = (req, res) => res.json({ type: req.auth.type, account: publicAccount(req.auth.account) });
exports.update = async (req, res) => res.json({ account: await service.update(req.auth, validator.profile(req.body, req.auth.type)) });
exports.changePassword = async (req, res) => res.json(await service.changePassword(req.auth, validator.changePassword(req.body)));
