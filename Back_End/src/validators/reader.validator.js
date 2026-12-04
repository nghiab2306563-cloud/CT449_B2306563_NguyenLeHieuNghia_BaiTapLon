const ApiError = require('../utils/ApiError');

function query(input) {
  for (const key of Object.keys(input)) {
    if (!['q', 'TrangThai', 'page', 'limit'].includes(key) || typeof input[key] !== 'string') throw new ApiError(400, 'Tham so tim doc gia khong hop le.');
  }
  const result = { q: (input.q || '').trim().normalize('NFC'), TrangThai: input.TrangThai };
  if (result.q.length > 100) throw new ApiError(400, 'Tu khoa qua dai.');
  if (result.TrangThai !== undefined && !['HOAT_DONG', 'BI_KHOA'].includes(result.TrangThai)) throw new ApiError(400, 'TrangThai khong hop le.');
  for (const [key, fallback, max] of [['page', 1, 100000], ['limit', 20, 100]]) {
    const value = input[key];
    if (value !== undefined && (!/^[1-9]\d*$/.test(value) || !Number.isSafeInteger(Number(value)) || Number(value) > max)) throw new ApiError(400, 'Phan trang khong hop le.');
    result[key] = value === undefined ? fallback : Number(value);
  }
  return result;
}
function status(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body) || Object.keys(body).length !== 1 || !Object.hasOwn(body, 'TrangThai') || !['HOAT_DONG', 'BI_KHOA'].includes(body.TrangThai)) throw new ApiError(400, 'Chi gui TrangThai la HOAT_DONG hoac BI_KHOA.');
  return body.TrangThai;
}
module.exports = { query, status };
