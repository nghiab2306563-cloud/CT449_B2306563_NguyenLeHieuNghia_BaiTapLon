const service = require('../services/cover.service');

exports.upload = async (req, res) => res.json(await service.upload(req.params.code, req.file, req.app.locals.coverDirectory));
