const ApiError = require('../utils/ApiError');
const normalizeUsername = require('../utils/normalizeUsername');

function username(value) {
  if (typeof value !== 'string') throw new ApiError(400, 'Ten dang nhap khong hop le.');
  const name = normalizeUsername(value);
  if (name.length < 3 || name.length > 30 || !/^[\p{L}\p{N}_]+$/u.test(name)) {
    throw new ApiError(400, 'Ten dang nhap gom 3-30 chu cai, so hoac dau gach duoi.');
  }
  return name;
}
function password(value) {
  if (typeof value !== 'string' || value.length < 8 || Buffer.byteLength(value, 'utf8') > 72) {
    throw new ApiError(400, 'Mat khau can it nhat 8 ky tu va khong qua 72 byte UTF-8.');
  }
  return value;
}
function validateBody(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new ApiError(400, 'Can gui JSON object.');
}
function login(body) {
  validateBody(body);
  return { TenDangNhap: username(body.TenDangNhap), MatKhau: password(body.MatKhau) };
}
function register(body) {
  const result = login(body);
  for (const key of ['HoLot', 'Ten', 'DiaChi', 'DienThoai', 'Phai', 'NgaySinh']) {
    if (typeof body[key] !== 'string' || !body[key].trim()) throw new ApiError(400, `Thieu hoac sai ${key}.`);
    result[key] = body[key].trim();
  }
  if (!/^0\d{9}$/.test(result.DienThoai)) throw new ApiError(400, 'So dien thoai phai gom 10 chu so va bat dau bang 0.');
  if (!['Nam', 'Nu', 'Khac'].includes(result.Phai)) throw new ApiError(400, 'Phai phai la Nam, Nu hoac Khac.');
  const date = new Date(result.NgaySinh);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(result.NgaySinh) || !Number.isFinite(date.getTime()) || date.toISOString().slice(0,10) !== result.NgaySinh || date > new Date()) {
    throw new ApiError(400, 'Ngay sinh phai hop le theo YYYY-MM-DD va khong o tuong lai.');
  }
  result.NgaySinh = date;
  return result;
}
module.exports = { login, register, username, password };
