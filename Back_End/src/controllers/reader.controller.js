const validator = require('../validators/reader.validator');
const service = require('../services/reader.service');

exports.list = async (req, res) => res.json(await service.list(validator.query(req.query)));
exports.detail = async (req, res) => res.json(await service.detail(req.params.code));
exports.status = async (req, res) => res.json({ account: await service.status(req.params.code, validator.status(req.body)) });
