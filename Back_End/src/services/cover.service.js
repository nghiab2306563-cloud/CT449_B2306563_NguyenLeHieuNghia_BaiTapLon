const fs = require('node:fs/promises');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const sharp = require('sharp');
const { Sach } = require('../models');
const serialize = require('../utils/serializeWrite');
const { maxCoverPixels } = require('../config/uploads');
const ApiError = require('../utils/ApiError');

async function image(file) {
  if (!file || !file.buffer?.length) throw new ApiError(400, 'Can gui mot file trong truong AnhBia.');
  try {
    const input = sharp(file.buffer, { limitInputPixels: maxCoverPixels, failOn: 'warning' });
    const metadata = await input.metadata();
    const expected = { jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };
    if (!expected[metadata.format] || expected[metadata.format] !== file.mimetype || (metadata.pages || 1) > 1) throw Error('Unsupported image.');
    return await input.rotate().resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true }).webp({ quality: 85 }).toBuffer();
  } catch {
    throw new ApiError(400, 'Anh khong hop le, bi hong, qua 20 megapixel, anh dong hoac khong khop dinh dang.');
  }
}
async function upload(code, file, directory) {
  const buffer = await image(file);
  return serialize(async () => {
    const book = await Sach.findOne({ MaSach: code });
    if (!book) throw new ApiError(404, 'Khong tim thay sach.');
    const filename = `${randomUUID()}.webp`;
    await fs.mkdir(directory, { recursive: true });
    await fs.writeFile(path.join(directory, filename), buffer, { flag: 'wx' });
    book.AnhBia = `/uploads/covers/${filename}`;
    // Keep old images and any file left by a failed DB write; no automatic deletion.
    await book.save();
    return { MaSach: book.MaSach, AnhBia: book.AnhBia };
  });
}
module.exports = { upload };
