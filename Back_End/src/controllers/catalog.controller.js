const service = require('../services/catalog.service');
const validator = require('../validators/catalog.validator');

module.exports = resource => ({
  list: async (req, res) => res.json(await service.list(resource, validator.query(req.query, resource))),
  detail: async (req, res) => res.json(await service.detail(resource, req.params.code)),
  create: async (req, res) => res.status(201).json(await service.create(resource, validator.body(req.body, resource))),
  update: async (req, res) => res.json(await service.update(resource, req.params.code, validator.body(req.body, resource, true))),
  remove: async (req, res) => { await service.remove(resource, req.params.code); res.status(204).end(); },
});
