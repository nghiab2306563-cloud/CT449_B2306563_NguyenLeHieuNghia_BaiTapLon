const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { DocGia } = require('../models');
const { authSecret } = require('../config/auth');
const ApiError = require('../utils/ApiError');

function enabled() {
  if (process.env.NODE_ENV === 'production' || process.env.ALLOW_DEMO_PASSWORD_RESET !== 'true') throw new ApiError(404, 'Chuc nang khong kha dung.');
}
async function identify(data) {
  enabled();
  const account = await DocGia.findOne(data).select('+PhienDangNhap');
  if (!account || account.TrangThai !== 'HOAT_DONG') throw new ApiError(400, 'Ten dang nhap va so dien thoai khong khop hoac tai khoan khong hoat dong.');
  return { resetToken: jwt.sign({ purpose: 'reset-password', version: account.PhienDangNhap || 0, phone: account.DienThoai }, authSecret(), { subject: account.id, algorithm: 'HS256', issuer: 'library-system', audience: 'library-password-reset', expiresIn: '10m' }), expiresIn: 600 };
}
async function reset(data) {
  enabled();
  let payload;
  try {
    payload = jwt.verify(data.token, authSecret(), { algorithms: ['HS256'], issuer: 'library-system', audience: 'library-password-reset' });
  } catch { throw new ApiError(400, 'Buoc doi chieu da het han hoac khong hop le. Vui long thu lai.'); }
  if (payload.purpose !== 'reset-password' || !/^[0-9a-f]{24}$/i.test(payload.sub || '') || !Number.isSafeInteger(payload.version)) throw new ApiError(400, 'Thong tin dat lai khong hop le.');
  const account = await DocGia.findById(payload.sub).select('+MatKhau +PhienDangNhap');
  if (!account || account.TrangThai !== 'HOAT_DONG' || account.DienThoai !== payload.phone || (account.PhienDangNhap || 0) !== payload.version) throw new ApiError(400, 'Buoc doi chieu da het hieu luc. Vui long thu lai.');
  if (typeof account.MatKhau !== 'string') throw new ApiError(400, 'Tai khoan khong hop le.');
  if (await bcrypt.compare(data.next, account.MatKhau)) throw new ApiError(400, 'Mat khau moi phai khac mat khau cu.');
  const hash = await bcrypt.hash(data.next, 12);
  const result = await DocGia.updateOne({ _id: account._id, MatKhau: account.MatKhau, DienThoai: payload.phone, TrangThai: 'HOAT_DONG' }, { $set: { MatKhau: hash }, $inc: { PhienDangNhap: 1 } }, { runValidators: true });
  if (!result.modifiedCount) throw new ApiError(409, 'Tai khoan vua thay doi. Vui long doi chieu lai.');
  return { message: 'Dat lai mat khau thanh cong. Ban co the dang nhap bang mat khau moi.' };
}
module.exports = { identify, reset };
