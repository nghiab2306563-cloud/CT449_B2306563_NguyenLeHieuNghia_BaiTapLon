const createModel = require('./shared/createModel');
const { code, integer } = require('./shared/fields');

const QuyDinhMuon = createModel('QuyDinhMuon', {
  MaQuyDinh: { ...code(), enum: ['QD01'] },
  SoSachToiDaMoiLan: integer(1), SoSachDangMuonToiDa: integer(1),
  SoNgayMuon: integer(1), SoNgayGiuCho: integer(1),
}, schema => schema.pre('validate', function () {
  if (this.SoSachToiDaMoiLan > this.SoSachDangMuonToiDa) this.invalidate('SoSachToiDaMoiLan', 'Gioi han moi lan khong duoc vuot tong gioi han dang muon.');
}));

module.exports = QuyDinhMuon;
