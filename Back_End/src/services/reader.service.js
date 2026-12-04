const { DocGia, TheoDoiMuonSach: Loan } = require('../models');
const { publicAccount } = require('./auth.service');
const serialize = require('../utils/serializeWrite');
const ApiError = require('../utils/ApiError');

async function find(code) {
  const reader = await DocGia.findOne({ MaDocGia: code });
  if (!reader) throw new ApiError(404, 'Khong tim thay doc gia.');
  return reader;
}
async function list(query) {
  const filter = {};
  if (query.TrangThai) filter.TrangThai = query.TrangThai;
  if (query.q) {
    const literal = query.q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$or = ['MaDocGia', 'TenDangNhap', 'HoLot', 'Ten', 'DienThoai'].map(field => ({ [field]: { $regex: literal, $options: 'i' } }));
    filter.$or.push({ $expr: { $regexMatch: { input: { $concat: [{ $ifNull: ['$HoLot', ''] }, ' ', { $ifNull: ['$Ten', ''] }] }, regex: literal, options: 'i' } } });
  }
  const [items, total] = await Promise.all([
    DocGia.find(filter).sort({ createdAt: -1, _id: -1 }).skip((query.page - 1) * query.limit).limit(query.limit),
    DocGia.countDocuments(filter),
  ]);
  return { items: items.map(publicAccount), pagination: { page: query.page, limit: query.limit, total, totalPages: Math.ceil(total / query.limit) } };
}
function detail(code) {
  return serialize(async () => {
    const reader = await find(code);
    const now = new Date();
    const rows = await Loan.aggregate([
      { $match: { MaDocGia: code } },
      { $facet: {
        statuses: [{ $group: { _id: { $cond: [{ $and: [{ $eq: ['$TrangThai', 'DA_DUYET'] }, { $ne: ['$HetHanGiuCho', null] }, { $lte: ['$HetHanGiuCho', now] }] }, 'DA_HUY', '$TrangThai'] }, count: { $sum: 1 } } }],
        overdue: [{ $match: { TrangThai: 'DANG_MUON', HanTra: { $type: 'date', $lt: now } } }, { $count: 'count' }],
      } },
    ]);
    const statuses = Object.fromEntries(['CHO_DUYET', 'DA_DUYET', 'DANG_MUON', 'DA_TRA', 'DA_HUY', 'TU_CHOI'].map(status => [status, 0]));
    for (const row of rows[0]?.statuses || []) if (Object.hasOwn(statuses, row._id)) statuses[row._id] = row.count;
    return { account: publicAccount(reader), ThongKeMuon: { TongSoLuot: Object.values(statuses).reduce((sum, count) => sum + count, 0), TheoTrangThai: statuses, SoLuotQuaHan: rows[0]?.overdue[0]?.count || 0 } };
  });
}
function status(code, nextStatus) {
  return serialize(async () => {
    const reader = await find(code);
    if (reader.TrangThai === nextStatus) return publicAccount(reader);
    const updated = await DocGia.findOneAndUpdate(
      { _id: reader._id, TrangThai: reader.TrangThai },
      { $set: { TrangThai: nextStatus }, $inc: { PhienDangNhap: 1 } },
      { returnDocument: 'after', runValidators: true },
    );
    if (!updated) throw new ApiError(409, 'Tai khoan vua thay doi. Vui long thu lai.');
    return publicAccount(updated);
  });
}
module.exports = { list, detail, status };
