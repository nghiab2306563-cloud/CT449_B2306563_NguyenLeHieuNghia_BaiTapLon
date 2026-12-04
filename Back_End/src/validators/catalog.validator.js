const ApiError = require('../utils/ApiError');
const bookGenres = require('../config/bookGenres');

const fields = {
  books: ['MaSach', 'TenSach', 'DonGia', 'SoQuyen', 'NamXuatBan', 'MaNXB', 'NguonGoc/TacGia', 'AnhBia', 'MoTa', 'TrangThai', 'TheLoai'],
  publishers: ['MaNXB', 'TenNXB', 'DiaChi'],
};
const numbers = ['DonGia', 'SoQuyen', 'NamXuatBan'];
function body(input, resource, updating = false) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new ApiError(400, 'Can gui JSON object.');
  const allowed = fields[resource];
  const code = resource === 'books' ? 'MaSach' : 'MaNXB';
  const result = {};
  for (const key of Object.keys(input)) {
    if (!allowed.includes(key)) throw new ApiError(400, `Truong khong hop le: ${key}.`);
    if (updating && key === code) throw new ApiError(400, 'Khong duoc thay doi ma.');
    const value = input[key];
    if (numbers.includes(key)) {
      if (!Number.isSafeInteger(value) || value < 0) throw new ApiError(400, `${key} phai la so nguyen khong am.`);
      result[key] = value;
    } else {
      if (typeof value !== 'string' || value.length > (key === 'MoTa' ? 5000 : 500)) throw new ApiError(400, `${key} khong hop le.`);
      result[key] = value.trim();
      if (key === 'TheLoai' && !bookGenres.includes(result[key])) throw new ApiError(400, 'Thể loại sách không hợp lệ.');
    }
  }
  if (!Object.keys(result).length) throw new ApiError(400, 'Khong co du lieu de cap nhat.');
  return result;
}
function query(input, resource) {
  for (const key of Object.keys(input)) {
    if (!['page', 'limit', 'q', ...(resource === 'books' ? ['MaNXB', 'TrangThai', 'TheLoai'] : [])].includes(key)) throw new ApiError(400, 'Tham so tim kiem khong hop le.');
    if (typeof input[key] !== 'string') throw new ApiError(400, 'Tham so phai la chuoi.');
  }
  function positive(value, fallback, max) {
    if (value === undefined) return fallback;
    if (!/^[1-9]\d*$/.test(value) || !Number.isSafeInteger(Number(value)) || Number(value) > max) throw new ApiError(400, 'Phan trang khong hop le.');
    return Number(value);
  }
  const result = { page: positive(input.page, 1, 100000), limit: positive(input.limit, 20, 100), q: (input.q || '').trim() };
  if (result.q.length > 100) throw new ApiError(400, 'Tu khoa qua dai.');
  if (input.MaNXB !== undefined) {
    if (!input.MaNXB.trim() || input.MaNXB.length > 500) throw new ApiError(400, 'MaNXB khong hop le.');
    result.MaNXB = input.MaNXB.trim();
  }
  if (input.TrangThai !== undefined) {
    if (!['CHO_MUON', 'NGUNG_CHO_MUON'].includes(input.TrangThai)) throw new ApiError(400, 'TrangThai khong hop le.');
    result.TrangThai = input.TrangThai;
  }
  if (input.TheLoai !== undefined) {
    if (!bookGenres.includes(input.TheLoai)) throw new ApiError(400, 'Thể loại sách không hợp lệ.');
    result.TheLoai = input.TheLoai;
  }
  return result;
}
module.exports = { body, query };
