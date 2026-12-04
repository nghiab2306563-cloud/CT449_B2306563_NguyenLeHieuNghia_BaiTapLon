const { Sach, NhaXuatBan, TheoDoiMuonSach } = require('../models');
const ApiError = require('../utils/ApiError');
const bookGenres = require('../config/bookGenres');

const config = {
  books: { Model: Sach, code: 'MaSach', search: ['MaSach', 'TenSach', 'NguonGoc/TacGia'] },
  publishers: { Model: NhaXuatBan, code: 'MaNXB', search: ['MaNXB', 'TenNXB'] },
};
const write = require('../utils/serializeWrite');
async function availability(books) {
  if (!books.length) return [];
  const groups = await TheoDoiMuonSach.aggregate([
    { $match: { MaSach: { $in: books.map(book => book.MaSach) }, $or: [
      { TrangThai: 'DANG_MUON' },
      { TrangThai: 'DA_DUYET', HetHanGiuCho: { $gt: new Date() } },
    ] } },
    { $group: { _id: '$MaSach', occupied: { $sum: 1 } } },
  ]);
  const counts = new Map(groups.map(group => [group._id, group.occupied]));
  return books.map(book => {
    const SoQuyenKhaDung = Math.max(0, book.SoQuyen - (counts.get(book.MaSach) || 0));
    return { ...book, SoQuyenKhaDung, TinhTrang: book.TrangThai === 'CHO_MUON' && SoQuyenKhaDung > 0 ? 'CO_SAN' : 'KHONG_CO_SAN' };
  });
}
async function find(resource, code) {
  const item = await config[resource].Model.findOne({ [config[resource].code]: code });
  if (!item) throw new ApiError(404, 'Khong tim thay du lieu.');
  return item;
}
async function list(resource, query) {
  const { Model, code, search } = config[resource];
  const filter = {};
  if (query.q) {
    const literal = query.q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$or = search.map(field => ({ [field]: { $regex: literal, $options: 'i' } }));
  }
  for (const field of ['MaNXB', 'TrangThai', 'TheLoai']) if (query[field]) filter[field] = query[field];
  const [items, total] = await Promise.all([
    Model.find(filter).sort({ [code]: 1 }).skip((query.page - 1) * query.limit).limit(query.limit).lean(),
    Model.countDocuments(filter),
  ]);
  return { items: resource === 'books' ? await availability(items) : items, pagination: { page: query.page, limit: query.limit, total, totalPages: Math.ceil(total / query.limit) } };
}
async function detail(resource, code) {
  const item = (await find(resource, code)).toObject();
  return resource === 'books' ? (await availability([item]))[0] : item;
}
async function discovery(now = new Date()) {
  const offset = 7 * 60 * 60 * 1000;
  const localDate = new Date(now.getTime() + offset);
  const year = localDate.getUTCFullYear();
  const month = localDate.getUTCMonth();
  const monthStart = new Date(Date.UTC(year, month, 1) - offset);
  const shelfSize = 4;
  const rank = [
    { $group: { _id: '$MaSach', SoLuotMuon: { $sum: 1 } } },
    { $sort: { SoLuotMuon: -1, _id: 1 } },
    { $limit: shelfSize },
  ];
  const [monthly, sampled, ...shelves] = await Promise.all([
    TheoDoiMuonSach.aggregate([
      { $match: { NgayMuon: { $gte: monthStart, $lte: now }, TrangThai: { $in: ['DANG_MUON', 'DA_TRA'] } } },
      ...rank,
    ]),
    Sach.aggregate([{ $sample: { size: 5 } }, { $project: { _id: 0, MaSach: 1, TenSach: 1, AnhBia: 1 } }]),
    ...bookGenres.map(async genre => {
      const data = await list('books', { TheLoai: genre, page: 1, limit: shelfSize });
      return { genre, items: data.items };
    }),
  ]);
  const codes = monthly.map(row => row._id);
  const rankedBooks = await availability(await Sach.find({ MaSach: { $in: codes } }).lean());
  const byCode = new Map(rankedBooks.map(book => [book.MaSach, book]));
  function hydrate(rows) {
    return rows.filter(row => byCode.has(row._id)).map(row => ({
      ...byCode.get(row._id), SoLuotMuon: row.SoLuotMuon,
    }));
  }
  return { trending: sampled, month: hydrate(monthly), shelves: shelves.filter(shelf => shelf.items.length) };
}
async function checkPublisher(code) {
  if (!await NhaXuatBan.exists({ MaNXB: code })) throw new ApiError(400, 'Nha xuat ban khong ton tai.');
}
function create(resource, data) {
  return write(async () => {
    if (resource === 'books') await checkPublisher(data.MaNXB);
    return config[resource].Model.create(data);
  });
}
function update(resource, code, data) {
  return write(async () => {
    const item = await find(resource, code);
    if (resource === 'books') {
      if (data.MaNXB !== undefined) await checkPublisher(data.MaNXB);
      if (data.SoQuyen !== undefined) {
        const occupied = await TheoDoiMuonSach.countDocuments({ MaSach: code, $or: [
          { TrangThai: 'DANG_MUON' }, { TrangThai: 'DA_DUYET', HetHanGiuCho: { $gt: new Date() } },
        ] });
        if (data.SoQuyen < occupied) throw new ApiError(409, 'SoQuyen khong duoc nho hon so dang muon va giu cho.');
      }
    }
    Object.assign(item, data);
    await item.save();
    return item;
  });
}
function remove(resource, code) {
  return write(async () => {
    const item = await find(resource, code);
    if (resource === 'publishers' && await Sach.exists({ MaNXB: code })) throw new ApiError(409, 'Nha xuat ban con sach lien quan.');
    if (resource === 'books' && await TheoDoiMuonSach.exists({ MaSach: code })) {
      throw new ApiError(409, 'Sach da co lich su. Hay chuyen sang NGUNG_CHO_MUON.');
    }
    await item.deleteOne();
  });
}
module.exports = {
  discovery: () => write(() => discovery()),
  list: (...args) => write(() => list(...args)),
  detail: (...args) => write(() => detail(...args)),
  create, update, remove,
};
