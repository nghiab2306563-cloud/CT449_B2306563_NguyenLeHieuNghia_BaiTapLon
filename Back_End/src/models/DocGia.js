const createModel = require('./shared/createModel');
const { text, code, choice, phone, password, username } = require('./shared/fields');

const DocGia = createModel('DocGia', {
  PhienDangNhap: {type:Number,default:0,min:0,validate:Number.isSafeInteger,select:false},
  TenDangNhap: username(),
  MaDocGia: code(), HoLot: text(), Ten: text(),
  NgaySinh: { type: Date, required: true, validate: value => value <= new Date() },
  Phai: { ...text(), enum: ['Nam', 'Nu', 'Khac'] },
  DiaChi: text(), DienThoai: { ...phone(), unique: true }, MatKhau: password(),
  TrangThai: choice(['HOAT_DONG', 'BI_KHOA'], 'HOAT_DONG'),
});

module.exports = DocGia;
