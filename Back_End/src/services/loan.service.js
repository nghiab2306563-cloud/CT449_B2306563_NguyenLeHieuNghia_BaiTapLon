const { randomUUID } = require('node:crypto');
const { TheoDoiMuonSach: Loan, Sach, DocGia, QuyDinhMuon } = require('../models');
const write = require('../utils/serializeWrite');
const ApiError = require('../utils/ApiError');
const DAY = 86400000;

async function expireReservations() {
  await Loan.updateMany({TrangThai:'DA_DUYET',HetHanGiuCho:{$lte:new Date()}},{$set:{TrangThai:'DA_HUY'}});
}
async function rules() {
  const rule = await QuyDinhMuon.findOne({MaQuyDinh:'QD01'});
  if (!rule) throw new ApiError(503,'Chua cau hinh quy dinh muon QD01.');
  await rule.validate();
  return rule;
}
async function readerActive(code) {
  const reader = await DocGia.findOne({MaDocGia:code});
  if (!reader || reader.TrangThai !== 'HOAT_DONG') throw new ApiError(409,'Doc gia khong ton tai hoac da bi khoa.');
}
async function bookAvailable(code) {
  const book = await Sach.findOne({MaSach:code});
  if (!book) throw new ApiError(404,`Khong tim thay sach ${code}.`);
  if (book.TrangThai !== 'CHO_MUON') throw new ApiError(409,'Sach da ngung cho muon.');
  const occupied = await Loan.countDocuments({MaSach:code,TrangThai:{$in:['DA_DUYET','DANG_MUON']}});
  return {book, remaining:book.SoQuyen - occupied};
}
async function getLoan(code, auth) {
  const filter = {MaLuotMuon:code};
  if (auth.type === 'DOC_GIA') filter.MaDocGia = auth.account.MaDocGia;
  const loan = await Loan.findOne(filter);
  if (!loan) throw new ApiError(404,'Khong tim thay luot muon.');
  return loan;
}
function present(loan) {
  const data = typeof loan.toObject === 'function' ? loan.toObject() : loan;
  return {...data, QuaHan: Boolean(data.HanTra && ((data.TrangThai === 'DANG_MUON' && data.HanTra < new Date()) || (data.TrangThai === 'DA_TRA' && data.NgayTra > data.HanTra)))};
}
function list(auth, query) {
  return write(async () => {
    await expireReservations();
    const filter = {};
    if (auth.type === 'DOC_GIA') filter.MaDocGia = auth.account.MaDocGia;
    else if (query.MaDocGia) filter.MaDocGia = query.MaDocGia;
    if (query.TrangThai) filter.TrangThai = query.TrangThai;
    const [items,total] = await Promise.all([
      Loan.find(filter).sort({NgayDangKy:-1,_id:-1}).skip((query.page-1)*query.limit).limit(query.limit).lean(),
      Loan.countDocuments(filter),
    ]);
    let rows=items.map(present);
    if(auth.type==='NHAN_VIEN') {
      const readers=await DocGia.find({MaDocGia:{$in:[...new Set(items.map(item=>item.MaDocGia))]}}).select('MaDocGia HoLot Ten DienThoai TrangThai -_id').lean();
      const byCode=new Map(readers.map(reader=>[reader.MaDocGia,reader]));
      rows=rows.map(item=>({...item,DocGia:byCode.get(item.MaDocGia)||null}));
    }
    return {items:rows,pagination:{page:query.page,limit:query.limit,total,totalPages:Math.ceil(total/query.limit)}};
  });
}
function detail(auth, code) {
  return write(async () => {await expireReservations();return present(await getLoan(code,auth));});
}
function request(auth, codes) {
  return write(async () => {
    await expireReservations();
    const rule = await rules();
    const readerCode = auth.account.MaDocGia;
    await readerActive(readerCode);
    if (codes.length > rule.SoSachToiDaMoiLan) throw new ApiError(409,'Vuot gioi han so sach moi lan dang ky.');
    // Pending requests count toward the limit to prevent splitting requests.
    const activeFilter = {MaDocGia:readerCode,TrangThai:{$in:['CHO_DUYET','DA_DUYET','DANG_MUON']}};
    const active = await Loan.countDocuments(activeFilter);
    if (active + codes.length > rule.SoSachDangMuonToiDa) throw new ApiError(409,'Vuot tong gioi han muon va dang ky.');
    if (await Loan.exists({...activeFilter,MaSach:{$in:codes}})) throw new ApiError(409,'Da co yeu cau hoac dang muon dau sach nay.');
    for (const code of codes) {
      if ((await bookAvailable(code)).remaining < 1) throw new ApiError(409,'Sach da het, khong the dang ky muon.');
    }
    const documents = codes.map(MaSach => new Loan({MaLuotMuon:`LM_${randomUUID()}`,MaDocGia:readerCode,MaSach}));
    await Promise.all(documents.map(doc => doc.validate()));
    try {
      return (await Loan.insertMany(documents)).map(present);
    } catch (err) {
      // Compensate partial batch inserts on standalone MongoDB.
      await Loan.deleteMany({_id:{$in:documents.map(doc => doc._id)}});
      throw err;
    }
  });
}
function transition(auth, code, action) {
  return write(async () => {
    await expireReservations();
    const loan = await getLoan(code,auth);
    if (action === 'cancel') {
      if (auth.type !== 'DOC_GIA') throw new ApiError(403,'Chi doc gia duoc huy yeu cau cua minh.');
      if (!['CHO_DUYET','DA_DUYET'].includes(loan.TrangThai)) throw new ApiError(409,'Khong the huy o trang thai hien tai.');
      loan.TrangThai='DA_HUY';
    } else {
      if (auth.type !== 'NHAN_VIEN') throw new ApiError(403,'Can quyen nhan vien.');
      if (['approve','reject'].includes(action) && loan.TrangThai !== 'CHO_DUYET') throw new ApiError(409,'Chi xu ly yeu cau dang cho duyet.');
      if (action === 'reject') {
        loan.TrangThai='TU_CHOI';loan.NhanVienDuyet=auth.account.MSNV;
      } else if (action === 'approve') {
        const rule = await rules();
        await readerActive(loan.MaDocGia);
        if ((await bookAvailable(loan.MaSach)).remaining < 1) throw new ApiError(409,'Sach da het, khong the duyet.');
        const committed = await Loan.countDocuments({MaDocGia:loan.MaDocGia,TrangThai:{$in:['DA_DUYET','DANG_MUON']}});
        if (committed >= rule.SoSachDangMuonToiDa) throw new ApiError(409,'Doc gia da dat gioi han muon.');
        loan.TrangThai='DA_DUYET';loan.NgayDuyet=new Date();
        loan.HetHanGiuCho=new Date(loan.NgayDuyet.getTime()+rule.SoNgayGiuCho*DAY);
        loan.NhanVienDuyet=auth.account.MSNV;
      } else if (action === 'handover') {
        if (loan.TrangThai !== 'DA_DUYET') throw new ApiError(409,'Chi giao sach da duyet va con han giu cho.');
        await readerActive(loan.MaDocGia);
        const rule = await rules();
        const {book, remaining} = await bookAvailable(loan.MaSach);
        if (book.SoQuyen < 1 || remaining < 0) throw new ApiError(409,'Kho sach khong con du so luong.');
        const borrowed = await Loan.countDocuments({MaDocGia:loan.MaDocGia,TrangThai:'DANG_MUON'});
        if (borrowed >= rule.SoSachDangMuonToiDa) throw new ApiError(409,'Doc gia da dat gioi han dang muon.');
        loan.TrangThai='DANG_MUON';loan.NgayMuon=new Date();loan.NhanVienGiaoSach=auth.account.MSNV;
        loan.HanTra=new Date(loan.NgayMuon.getTime()+rule.SoNgayMuon*DAY);
      } else if (action === 'return') {
        if (loan.TrangThai !== 'DANG_MUON') throw new ApiError(409,'Chi nhan tra sach dang muon.');
        loan.TrangThai='DA_TRA';loan.NgayTra=new Date();loan.NhanVienNhanTra=auth.account.MSNV;
      } else throw new ApiError(400,'Thao tac khong hop le.');
    }
    await loan.save();
    return present(loan);
  });
}
module.exports = {list,detail,request,transition};
