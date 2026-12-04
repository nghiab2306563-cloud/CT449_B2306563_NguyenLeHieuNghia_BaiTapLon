const { randomUUID } = require('node:crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { DocGia, NhanVien } = require('../models');
const { authSecret } = require('../config/auth');
const ApiError = require('../utils/ApiError');

function publicAccount(account) {
  const data = account.toObject();
  delete data.MatKhau;
  delete data.Password;
  delete data.__v;
  delete data.PhienDangNhap;
  return data;
}
function session(account, type) {
  return {
    accessToken: jwt.sign({ type, version: account.PhienDangNhap || 0 }, authSecret(), { subject: account.id, expiresIn: '2h', algorithm: 'HS256', issuer: 'library-system', audience: 'library-client' }),
    tokenType: 'Bearer', expiresIn: 7200, account: publicAccount(account),
  };
}
async function register(data) {
  const { MatKhau, ...profile } = data;
  if (await NhanVien.exists({ TenDangNhap: profile.TenDangNhap })) throw new ApiError(409, 'Ten dang nhap da ton tai.');
  const account = await DocGia.create({ ...profile, MaDocGia: `DG_${randomUUID()}`, MatKhau: await bcrypt.hash(MatKhau, 12) });
  return publicAccount(account);
}
async function login(data, type) {
  if (!type) {
    const candidates = await Promise.all([
      DocGia.findOne({ TenDangNhap: data.TenDangNhap }).select('+MatKhau +PhienDangNhap'),
      NhanVien.findOne({ TenDangNhap: data.TenDangNhap }).select('+Password +PhienDangNhap'),
    ]);
    const fallback = '$2b$12$R9h/cIPz0gi.URNNX3kh2OPST9/PgBkqquzi.Ss7KIUgO2t0jWMUW';
    const matches = await Promise.all(candidates.map((account, index) => {
      const hash = account?.[index === 0 ? 'MatKhau' : 'Password'];
      return bcrypt.compare(data.MatKhau, typeof hash === 'string' ? hash : fallback);
    }));
    const valid = candidates.map((account, index) => ({ account, index })).filter(({ account, index }) => account && matches[index]);
    if (!valid.length) throw new ApiError(401, 'Tên đăng nhập hoặc mật khẩu không đúng.');
    if (valid.length > 1) throw new ApiError(409, 'Thong tin dang nhap bi trung. Vui long lien he quan ly de dieu chinh tai khoan.');
    const { account, index } = valid[0];
    if (account.TrangThai !== 'HOAT_DONG') throw new ApiError(403, 'Tai khoan da bi khoa.');
    return session(account, index === 0 ? 'DOC_GIA' : 'NHAN_VIEN');
  }
  const Model = type === 'DOC_GIA' ? DocGia : NhanVien;
  const field = type === 'DOC_GIA' ? 'MatKhau' : 'Password';
  const account = await Model.findOne({ TenDangNhap: data.TenDangNhap }).select(`+${field} +PhienDangNhap`);
  // Perform a bcrypt check even for unknown accounts.
  const fallbackHash = '$2b$12$R9h/cIPz0gi.URNNX3kh2OPST9/PgBkqquzi.Ss7KIUgO2t0jWMUW';
  const storedHash = account && typeof account[field] === 'string' ? account[field] : fallbackHash;
  const valid = await bcrypt.compare(data.MatKhau, storedHash);
  if (!account || !valid) throw new ApiError(401, 'Ten dang nhap hoac mat khau khong dung.');
  if (account.TrangThai !== 'HOAT_DONG') throw new ApiError(403, 'Tai khoan da bi khoa.');
  return session(account, type);
}
module.exports = { register, login, publicAccount };
