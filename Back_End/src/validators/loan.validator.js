const ApiError = require('../utils/ApiError');
const statuses = ['CHO_DUYET', 'DA_DUYET', 'DANG_MUON', 'DA_TRA', 'DA_HUY', 'TU_CHOI'];
function request(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body) || Object.keys(body).some(key => key !== 'DanhSachMaSach')) throw new ApiError(400, 'Chi gui DanhSachMaSach.');
  const codes = body.DanhSachMaSach;
  if (!Array.isArray(codes) || !codes.length || codes.length > 100 || codes.some(code => typeof code !== 'string' || !code.trim() || code.length > 500)) throw new ApiError(400, 'DanhSachMaSach phai la mang ma sach khong rong.');
  const trimmed = codes.map(code => code.trim());
  if (new Set(trimmed).size !== trimmed.length) throw new ApiError(400, 'Moi lan chi dang ky mot quyen cho moi dau sach.');
  return trimmed;
}
function query(input, isStaff) {
  const allowed = ['page', 'limit', 'TrangThai', ...(isStaff ? ['MaDocGia'] : [])];
  for (const key of Object.keys(input)) if (!allowed.includes(key) || typeof input[key] !== 'string') throw new ApiError(400, 'Tham so lich su khong hop le.');
  function number(value, fallback, max) {
    if (value === undefined) return fallback;
    if (!/^[1-9]\d*$/.test(value) || !Number.isSafeInteger(Number(value)) || Number(value) > max) throw new ApiError(400, 'Phan trang khong hop le.');
    return Number(value);
  }
  if (input.TrangThai !== undefined && !statuses.includes(input.TrangThai)) throw new ApiError(400, 'TrangThai khong hop le.');
  if (input.MaDocGia !== undefined && (!input.MaDocGia.trim() || input.MaDocGia.length > 500)) throw new ApiError(400, 'MaDocGia khong hop le.');
  return {page:number(input.page,1,100000),limit:number(input.limit,20,100),TrangThai:input.TrangThai,MaDocGia:input.MaDocGia?.trim()};
}
function empty(body) {
  if (body !== undefined && (!body || typeof body !== 'object' || Array.isArray(body) || Object.keys(body).length)) throw new ApiError(400, 'Thao tac nay khong nhan du lieu cap nhat.');
}
module.exports = { request, query, empty };
