const bcrypt = require('bcryptjs');
const { DocGia, NhanVien } = require('../models');
const { publicAccount } = require('./auth.service');
const ApiError = require('../utils/ApiError');

function model(auth) { return auth.type === 'DOC_GIA' ? DocGia : NhanVien; }
async function update(auth, data) {
  const account = await model(auth).findOneAndUpdate(
    { _id: auth.account._id, TrangThai: 'HOAT_DONG' },
    { $set: data },
    { returnDocument: 'after', runValidators: true },
  );
  if (!account) throw new ApiError(403, 'Tai khoan khong con hoat dong.');
  return publicAccount(account);
}
async function changePassword(auth, data) {
  const Model = model(auth);
  const field = auth.type === 'DOC_GIA' ? 'MatKhau' : 'Password';
  const account = await Model.findById(auth.account._id).select(`+${field} +PhienDangNhap`);
  if (!account || account.TrangThai !== 'HOAT_DONG') throw new ApiError(403, 'Tai khoan khong con hoat dong.');
  if (typeof account[field] !== 'string' || !await bcrypt.compare(data.current, account[field])) throw new ApiError(400, 'Mat khau hien tai khong dung.');
  if ((account.PhienDangNhap || 0) !== (auth.account.PhienDangNhap || 0)) throw new ApiError(401, 'Phien dang nhap da het hieu luc.');
  const hash = await bcrypt.hash(data.next, 12);
  // Compare-and-set prevents two concurrent password changes using the old hash.
  const result = await Model.updateOne(
    { _id: account._id, [field]: account[field], TrangThai: 'HOAT_DONG' },
    { $set: { [field]: hash }, $inc: { PhienDangNhap: 1 } },
    { runValidators: true },
  );
  if (!result.modifiedCount) throw new ApiError(409, 'Tai khoan vua thay doi. Vui long dang nhap lai.');
  return { message: 'Doi mat khau thanh cong. Vui long dang nhap lai tren cac thiet bi.' };
}
module.exports = { update, changePassword };
