const ApiError = require('../utils/ApiError');
const DAY = 86400000;
const OFFSET = 7 * 60 * 60 * 1000;

function date(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new ApiError(400, 'Ngay phai theo YYYY-MM-DD.');
  const parsed = new Date(`${value}T00:00:00.000Z`);
  if (!Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) throw new ApiError(400, 'Ngay khong ton tai.');
  return parsed;
}

module.exports = (input, now = new Date()) => {
  for (const key of Object.keys(input)) {
    if (!['from', 'to', 'groupBy', 'limit'].includes(key) || typeof input[key] !== 'string') throw new ApiError(400, 'Tham so thong ke khong hop le.');
  }
  const to = input.to ?? new Date(now.getTime() + OFFSET).toISOString().slice(0, 10);
  const toDay = date(to);
  const from = input.from ?? new Date(toDay.getTime() - 29 * DAY).toISOString().slice(0, 10);
  const fromDay = date(from);
  const days = (toDay - fromDay) / DAY + 1;
  if (days < 1 || days > 366) throw new ApiError(400, 'Khoang thong ke phai tu 1 den 366 ngay.');
  const groupBy = input.groupBy ?? 'day';
  if (!['day', 'month'].includes(groupBy)) throw new ApiError(400, 'groupBy phai la day hoac month.');
  const limit = input.limit ?? '10';
  if (!/^[1-9]\d*$/.test(limit) || Number(limit) > 50) throw new ApiError(400, 'limit phai tu 1 den 50.');
  return { from, to, groupBy, limit: Number(limit), start: new Date(fromDay.getTime() - OFFSET), end: new Date(toDay.getTime() + DAY - OFFSET) };
};
