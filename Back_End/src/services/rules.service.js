const { QuyDinhMuon } = require('../models');
const serialize = require('../utils/serializeWrite');
const ApiError = require('../utils/ApiError');

async function find() {
  const rules = await QuyDinhMuon.findOne({ MaQuyDinh: 'QD01' });
  if (!rules) throw new ApiError(404, 'Chua co quy dinh QD01. Can khoi tao quy dinh truoc.');
  return rules;
}
function get() { return serialize(find); }
function update(data) {
  return serialize(async () => {
    const rules = await find();
    Object.assign(rules, data);
    // Document validation checks the final combination, including partial edits.
    await rules.save();
    return rules;
  });
}
module.exports = { get, update };
