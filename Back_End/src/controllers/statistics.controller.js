const validate = require('../validators/statistics.validator');
const statistics = require('../services/statistics.service');

exports.summary = async (req, res) => res.json(await statistics(validate(req.query)));
