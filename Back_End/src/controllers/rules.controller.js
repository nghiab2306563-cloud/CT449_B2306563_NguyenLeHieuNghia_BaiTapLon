const validate = require('../validators/rules.validator');
const service = require('../services/rules.service');

exports.get = async (req, res) => res.json(await service.get());
exports.borrowingLimit = async (req, res) => {
  const rule = await service.get();
  res.json({ SoSachToiDaMoiLan: rule.SoSachToiDaMoiLan });
};
exports.update = async (req, res) => res.json(await service.update(validate(req.body)));
