const ApiError = require('../utils/ApiError');
const { password } = require('./auth.validator');

function object(body, allowed) {
  if (!body || typeof body !== 'object' || Array.isArray(body) || !Object.keys(body).length || Object.keys(body).some(key => !allowed.includes(key))) throw new ApiError(400, 'Du lieu ho so khong hop le hoac chua truong khong duoc sua.');
}
function profile(body, type) {
  const allowed = type === 'DOC_GIA' ? ['HoLot', 'Ten', 'NgaySinh', 'Phai', 'DiaChi', 'DienThoai'] : ['HoTenNV', 'Diachi', 'SoDienThoai'];
  object(body, allowed);
  const result = {};
  for (const key of Object.keys(body)) {
    if (typeof body[key] !== 'string' || !body[key].trim() || body[key].length > (['DiaChi','Diachi'].includes(key) ? 500 : 100)) throw new ApiError(400, `${key} khong hop le.`);
    result[key] = body[key].trim();
  }
  for (const key of ['DienThoai','SoDienThoai']) if (result[key] !== undefined && !/^0\d{9}$/.test(result[key])) throw new ApiError(400, 'So dien thoai phai gom 10 chu so va bat dau bang 0.');
  if (result.Phai !== undefined && !['Nam','Nu','Khac'].includes(result.Phai)) throw new ApiError(400, 'Phai phai la Nam, Nu hoac Khac.');
  if (result.NgaySinh !== undefined) {
    const date = new Date(result.NgaySinh);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(result.NgaySinh) || !Number.isFinite(date.getTime()) || date.toISOString().slice(0,10) !== result.NgaySinh || date > new Date()) throw new ApiError(400, 'Ngay sinh khong hop le. Dung YYYY-MM-DD va khong o tuong lai.');
    result.NgaySinh = date;
  }
  return result;
}
function changePassword(body) {
  object(body, ['MatKhauHienTai','MatKhauMoi','XacNhanMatKhau']);
  const current = password(body.MatKhauHienTai);
  const next = password(body.MatKhauMoi);
  if (body.XacNhanMatKhau !== next) throw new ApiError(400, 'Xac nhan mat khau khong khop.');
  if (current === next) throw new ApiError(400, 'Mat khau moi phai khac mat khau hien tai.');
  return { current, next };
}
module.exports = { profile, changePassword };
