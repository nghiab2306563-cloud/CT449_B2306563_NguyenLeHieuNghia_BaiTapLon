const ApiError = require('../utils/ApiError');
module.exports = (err, req, res, next) => {
  if (err.name === 'MulterError') return res.status(err.code === 'LIMIT_FILE_SIZE' ? 413 : 400).json({ message: err.code === 'LIMIT_FILE_SIZE' ? 'Anh bia toi da 5 MiB.' : 'Chi gui mot file AnhBia, khong kem truong khac.' });
  if (err.message === 'Unexpected end of form' || err.message === 'Multipart: Boundary not found' || err.message === 'Malformed part header') return res.status(400).json({ message: 'Du lieu multipart/form-data khong hop le.' });
  if (err instanceof ApiError) return res.status(err.status).json({ message: err.message });
  if (err.code === 11000) return res.status(409).json({ message: 'Ten dang nhap, so dien thoai hoac ma da ton tai.' });
  if (err.name === 'ValidationError' || err.name === 'StrictModeError' || err.name === 'CastError' || err.type === 'entity.parse.failed') return res.status(400).json({ message: 'Du lieu gui len khong hop le.' });
  if (err.type === 'entity.too.large') return res.status(413).json({ message: 'Du lieu gui len qua lon.' });
  console.error(err.message);
  res.status(500).json({ message: 'Loi may chu.' });
};
