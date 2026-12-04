const path = require('node:path');

module.exports = {
  coverDirectory: path.resolve(__dirname, '../../uploads/covers'),
  maxCoverBytes: 5 * 1024 * 1024,
  maxCoverPixels: 20 * 1000 * 1000,
};
