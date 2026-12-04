const createModel = require('./shared/createModel');
const { text, code, choice } = require('./shared/fields');

const TheoDoiMuonSach = createModel('TheoDoiMuonSach', {
  MaLuotMuon: code(), MaDocGia: text(), MaSach: text(),
  NgayDangKy: { type: Date, required: true, default: Date.now },
  NgayMuon: { type: Date, default: null }, NgayTra: { type: Date, default: null },
  HanTra: { type: Date, default: null },
  NgayDuyet: { type: Date, default: null }, HetHanGiuCho: { type: Date, default: null },
  TrangThai: choice(['CHO_DUYET', 'DA_DUYET', 'DANG_MUON', 'DA_TRA', 'DA_HUY', 'TU_CHOI'], 'CHO_DUYET'),
  NhanVienDuyet: { ...text(false), default: null },
  NhanVienGiaoSach: { ...text(false), default: null },
  NhanVienNhanTra: { ...text(false), default: null },
}, schema => {
  schema.index({ MaDocGia: 1, TrangThai: 1 });
  schema.index({ MaSach: 1, TrangThai: 1 });
  schema.index({ TrangThai: 1, HanTra: 1 });
  schema.index({ NgayDangKy: 1 });
  schema.index({ NgayMuon: 1, MaSach: 1 });
  schema.index({ NgayTra: 1 });
  schema.pre('validate', function () {
    if (['DANG_MUON', 'DA_TRA'].includes(this.TrangThai)) {
      if (!this.NgayMuon) this.invalidate('NgayMuon', 'Luot da giao sach phai co NgayMuon.');
      if (!this.HanTra) this.invalidate('HanTra', 'Luot da giao sach phai co HanTra.');
    }
    if (this.TrangThai === 'DA_DUYET') {
      for (const key of ['NgayDuyet', 'HetHanGiuCho', 'NhanVienDuyet']) {
        if (!this[key]) this.invalidate(key, 'Luot da duyet phai co thong tin duyet va giu cho.');
      }
    }
    if (this.TrangThai === 'DA_TRA' && (!this.NgayTra || !this.NhanVienNhanTra)) {
      this.invalidate('NgayTra', 'Luot da tra phai co ngay tra va nhan vien nhan tra.');
    }
    if (this.NgayTra && this.TrangThai !== 'DA_TRA') this.invalidate('NgayTra', 'Chi ghi NgayTra khi da nhan tra sach.');
    for (const key of ['HanTra', 'NgayTra']) {
      if (this[key] && this.NgayMuon && this[key] < this.NgayMuon) this.invalidate(key, 'Ngay khong duoc truoc NgayMuon.');
    }
    if (this.NgayMuon && this.NgayMuon < this.NgayDangKy) this.invalidate('NgayMuon', 'NgayMuon khong duoc truoc NgayDangKy.');
    if (this.HetHanGiuCho && this.NgayDuyet && this.HetHanGiuCho <= this.NgayDuyet) this.invalidate('HetHanGiuCho', 'Han giu cho phai sau ngay duyet.');
  });
});

module.exports = TheoDoiMuonSach;
