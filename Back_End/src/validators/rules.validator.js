const ApiError = require('../utils/ApiError');
const limits = {
  SoSachToiDaMoiLan: 1000,
  SoSachDangMuonToiDa: 1000,
  SoNgayMuon: 3650,
  SoNgayGiuCho: 3650,
};

module.exports = body => {
  if (!body || typeof body !== 'object' || Array.isArray(body) || !Object.keys(body).length) throw new ApiError(400, 'Can gui cac quy dinh muon muon thay doi.');
  const result = {};
  for (const key of Object.keys(body)) {
    if (!Object.hasOwn(limits, key)) throw new ApiError(400, `Khong duoc sua truong ${key}.`);
    if (!Number.isSafeInteger(body[key]) || body[key] < 1 || body[key] > limits[key]) throw new ApiError(400, `${key} phai la so nguyen tu 1 den ${limits[key]}.`);
    result[key] = body[key];
  }
  return result;
};
