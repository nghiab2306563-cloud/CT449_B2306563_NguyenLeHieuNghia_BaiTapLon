const ApiError = require('../utils/ApiError');
const { username, password } = require('./auth.validator');
function object(body, fields) {
  if (!body || typeof body !== 'object' || Array.isArray(body) || Object.keys(body).some(key => !fields.includes(key))) throw new ApiError(400, 'Du lieu khong hop le.');
}
exports.identify = body => {
  object(body, ['TenDangNhap', 'DienThoai']);
  if (typeof body.DienThoai !== 'string' || !/^0\d{9}$/.test(body.DienThoai.trim())) throw new ApiError(400, 'So dien thoai khong hop le.');
  return { TenDangNhap: username(body.TenDangNhap), DienThoai: body.DienThoai.trim() };
};
exports.reset = body => {
  object(body, ['resetToken', 'MatKhauMoi', 'XacNhanMatKhau']);
  if (typeof body.resetToken !== 'string' || !body.resetToken || body.resetToken.length > 4096) throw new ApiError(400, 'Can doi chieu thong tin tai khoan truoc.');
  const next = password(body.MatKhauMoi);
  if (next !== body.XacNhanMatKhau) throw new ApiError(400, 'Xac nhan mat khau khong khop.');
  return { token: body.resetToken, next };
};
