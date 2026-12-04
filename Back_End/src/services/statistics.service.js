const { Sach, DocGia, TheoDoiMuonSach: Loan } = require('../models');
const serialize = require('../utils/serializeWrite');
const DAY = 86400000;
const OFFSET = 7 * 60 * 60 * 1000;
const TIMEZONE = 'Asia/Ho_Chi_Minh';
const STATUSES = ['CHO_DUYET', 'DA_DUYET', 'DANG_MUON', 'DA_TRA', 'DA_HUY', 'TU_CHOI'];

function statusCounts(rows) {
  const counts = Object.fromEntries(STATUSES.map(status => [status, 0]));
  for (const row of rows) if (Object.hasOwn(counts, row._id)) counts[row._id] = row.count;
  return counts;
}
function effectiveStatus(now) {
  return { $cond: [{ $and: [{ $eq: ['$TrangThai', 'DA_DUYET'] }, { $ne: ['$HetHanGiuCho', null] }, { $lte: ['$HetHanGiuCho', now] }] }, 'DA_HUY', '$TrangThai'] };
}
function range(field, query) { return { [field]: { $gte: query.start, $lt: query.end } }; }
function series(field, query) {
  return Loan.aggregate([
    { $match: range(field, query) },
    { $group: { _id: { $dateToString: { format: query.groupBy === 'day' ? '%Y-%m-%d' : '%Y-%m', date: `$${field}`, timezone: TIMEZONE } }, count: { $sum: 1 } } },
  ]);
}
function chart(query, borrowed, returned) {
  const muon = new Map(borrowed.map(row => [row._id, row.count]));
  const tra = new Map(returned.map(row => [row._id, row.count]));
  const keys = new Set();
  for (let day = query.start.getTime(); day < query.end.getTime(); day += DAY) {
    const key = new Date(day + OFFSET).toISOString().slice(0, query.groupBy === 'day' ? 10 : 7);
    keys.add(key);
  }
  return [...keys].map(Ky => ({ Ky, SoLuotMuon: muon.get(Ky) || 0, SoLuotTra: tra.get(Ky) || 0 }));
}
async function snapshot(now) {
  const [bookRows, loanRows, readers] = await Promise.all([
    Sach.aggregate([
      { $lookup: { from: Loan.collection.name, let: { code: '$MaSach' }, pipeline: [
        { $match: { $expr: { $and: [{ $eq: ['$MaSach', '$$code'] }, { $or: [
          { $eq: ['$TrangThai', 'DANG_MUON'] },
          { $and: [{ $eq: ['$TrangThai', 'DA_DUYET'] }, { $gt: ['$HetHanGiuCho', now] }] },
        ] }] } } },
        { $count: 'count' },
      ], as: 'occupied' } },
      { $set: { available: { $max: [0, { $subtract: ['$SoQuyen', { $ifNull: [{ $arrayElemAt: ['$occupied.count', 0] }, 0] }] }] } } },
      { $group: { _id: null, TongDauSach: { $sum: 1 }, TongSoQuyen: { $sum: '$SoQuyen' }, SoQuyenKhaDung: { $sum: '$available' }, SoQuyenCoTheMuon: { $sum: { $cond: [{ $eq: ['$TrangThai', 'CHO_MUON'] }, '$available', 0] } } } },
    ]),
    Loan.aggregate([{ $facet: {
      statuses: [{ $group: { _id: effectiveStatus(now), count: { $sum: 1 } } }],
      overdue: [{ $match: { TrangThai: 'DANG_MUON', HanTra: { $type: 'date', $lt: now } } }, { $count: 'count' }],
    } }]),
    DocGia.countDocuments(),
  ]);
  const books = bookRows[0] || { TongDauSach: 0, TongSoQuyen: 0, SoQuyenKhaDung: 0, SoQuyenCoTheMuon: 0 };
  delete books._id;
  return { ...books, TongDocGia: readers, LuotMuonTheoTrangThai: statusCounts(loanRows[0]?.statuses || []), SoLuotQuaHan: loanRows[0]?.overdue[0]?.count || 0 };
}

module.exports = query => serialize(async () => {
  const now = new Date();
  const [current, requestRows, borrowed, returned, popular] = await Promise.all([
    snapshot(now),
    Loan.aggregate([{ $match: range('NgayDangKy', query) }, { $group: { _id: effectiveStatus(now), count: { $sum: 1 } } }]),
    series('NgayMuon', query),
    series('NgayTra', query),
    Loan.aggregate([
      { $match: range('NgayMuon', query) },
      { $group: { _id: '$MaSach', SoLuotMuon: { $sum: 1 } } },
      { $sort: { SoLuotMuon: -1, _id: 1 } }, { $limit: query.limit },
      { $lookup: { from: Sach.collection.name, localField: '_id', foreignField: 'MaSach', as: 'book' } },
      { $project: { _id: 0, MaSach: '$_id', TenSach: { $ifNull: [{ $arrayElemAt: ['$book.TenSach', 0] }, null] }, SoLuotMuon: 1 } },
    ]),
  ]);
  const states = statusCounts(requestRows);
  return {
    BoLoc: { from: query.from, to: query.to, groupBy: query.groupBy, limit: query.limit, timezone: TIMEZONE },
    ThoiDiemThongKe: now,
    HienTai: current,
    TrongKy: {
      SoYeuCau: Object.values(states).reduce((sum, value) => sum + value, 0),
      YeuCauTheoTrangThaiHienTai: states,
      SoLuotGiaoSach: borrowed.reduce((sum, row) => sum + row.count, 0),
      SoLuotNhanTra: returned.reduce((sum, row) => sum + row.count, 0),
    },
    MuonTraTheoKy: chart(query, borrowed, returned),
    SachMuonNhieu: popular,
  };
});
