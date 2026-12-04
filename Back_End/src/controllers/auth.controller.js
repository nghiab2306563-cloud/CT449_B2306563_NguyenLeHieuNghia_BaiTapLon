const validator = require('../validators/auth.validator');
const service = require('../services/auth.service');

exports.register = async (req, res) => {
  const account = await service.register(validator.register(req.body));
  res.status(201).json({ message: 'Dang ky thanh cong.', account });
};
exports.readerLogin = async (req, res) => res.json(await service.login(validator.login(req.body)));
exports.staffLogin = async (req, res) => res.json(await service.login(validator.login(req.body), 'NHAN_VIEN'));
exports.me = (req, res) => res.json({ type: req.auth.type, account: service.publicAccount(req.auth.account) });
