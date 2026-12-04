const createModel = require('./shared/createModel');
const { text, code } = require('./shared/fields');

const NhaXuatBan = createModel('NhaXuatBan', {
  MaNXB: code(), TenNXB: text(), DiaChi: text(),
});

module.exports = NhaXuatBan;
