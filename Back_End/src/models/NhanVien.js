const createModel = require('./shared/createModel');
const { text, code, choice, phone, password, username } = require('./shared/fields');

const NhanVien = createModel('NhanVien', {
  PhienDangNhap: {type:Number,default:0,min:0,validate:Number.isSafeInteger,select:false},
  TenDangNhap: username(),
  MSNV: code(), HoTenNV: text(), Password: password(),
  Chucvu: choice(['QUAN_LY', 'NHAN_VIEN'], 'NHAN_VIEN'),
  Diachi: text(), SoDienThoai: { ...phone(), unique: true },
  TrangThai: choice(['HOAT_DONG', 'BI_KHOA'], 'HOAT_DONG'),
});

module.exports = NhanVien;
