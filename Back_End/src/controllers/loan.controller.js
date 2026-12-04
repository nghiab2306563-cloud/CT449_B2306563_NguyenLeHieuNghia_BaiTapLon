const service = require('../services/loan.service');
const validator = require('../validators/loan.validator');
exports.list = async (req,res) => res.json(await service.list(req.auth,validator.query(req.query,req.auth.type === 'NHAN_VIEN')));
exports.detail = async (req,res) => res.json(await service.detail(req.auth,req.params.code));
exports.request = async (req,res) => res.status(201).json({items:await service.request(req.auth,validator.request(req.body))});
exports.action = action => async (req,res) => {
  validator.empty(req.body);
  res.json(await service.transition(req.auth,req.params.code,action));
};
