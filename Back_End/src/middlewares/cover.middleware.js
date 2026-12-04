const multer = require('multer');
const { maxCoverBytes } = require('../config/uploads');
const ApiError = require('../utils/ApiError');

module.exports = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: maxCoverBytes, files: 1, fields: 0, parts: 2, fieldNameSize: 100 },
  fileFilter: (req, file, callback) => {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)) return callback(new ApiError(400, 'Chi nhan anh JPEG, PNG hoac WebP.'));
    callback(null, true);
  },
}).single('AnhBia');
