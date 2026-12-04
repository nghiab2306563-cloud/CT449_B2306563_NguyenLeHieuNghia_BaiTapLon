const createModel = require('./shared/createModel');
const { text, code, integer, choice, money } = require('./shared/fields');
const bookGenres = require('../config/bookGenres');

const Sach = createModel('Sach', {
  MaSach: code(), TenSach: text(), DonGia: money(), SoQuyen: integer(),
  NamXuatBan: { ...integer(1), max: 9999 }, MaNXB: text(),
  'NguonGoc/TacGia': text(), AnhBia: { ...text(false), default: '' },
  MoTa: { ...text(false), default: '' },
  TheLoai: { type: String, enum: bookGenres },
  TrangThai: choice(['CHO_MUON', 'NGUNG_CHO_MUON'], 'CHO_MUON'),
}, schema => schema.index({ MaNXB: 1 }));

module.exports = Sach;
