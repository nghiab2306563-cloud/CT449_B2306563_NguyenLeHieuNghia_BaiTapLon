const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const { DocGia, NhanVien } = require('../models');
const { authSecret } = require('../config/auth');
const ApiError = require('../utils/ApiError');

async function authenticate(req, res, next) {
  const header = req.get('Authorization') || '';
  const match = /^Bearer (\S+)$/i.exec(header);
  if (!match) throw new ApiError(401, 'Can dang nhap de tiep tuc.');
  let payload;
  try {
    payload = jwt.verify(match[1], authSecret(), { algorithms: ['HS256'], issuer: 'library-system', audience: 'library-client' });
  } catch {
    throw new ApiError(401, 'Token khong hop le hoac da het han.');
  }
  if (!['DOC_GIA', 'NHAN_VIEN'].includes(payload.type) || !mongoose.isObjectIdOrHexString(payload.sub)) throw new ApiError(401, 'Token khong hop le.');
  const Model = payload.type === 'DOC_GIA' ? DocGia : NhanVien;
  const account = await Model.findById(payload.sub).select('+PhienDangNhap');
  if (!account) throw new ApiError(401, 'Tai khoan khong con ton tai.');
  if (account.TrangThai !== 'HOAT_DONG') throw new ApiError(403, 'Tai khoan da bi khoa.');
  const version = payload.version === undefined ? 0 : payload.version;
  if (!Number.isSafeInteger(version) || version !== (account.PhienDangNhap || 0)) throw new ApiError(401, 'Phien dang nhap da het hieu luc. Vui long dang nhap lai.');
  req.auth = { type: payload.type, account };
  next();
}
function authorize(type, roles = []) {
  return (req, res, next) => {
    if (!req.auth || req.auth.type !== type || (roles.length && !roles.includes(req.auth.account.Chucvu))) throw new ApiError(403, 'Ban khong co quyen truy cap.');
    next();
  };
}
module.exports = { authenticate, authorize };
