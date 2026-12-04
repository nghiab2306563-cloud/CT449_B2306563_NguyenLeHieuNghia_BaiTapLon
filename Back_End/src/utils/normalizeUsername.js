function normalizeUsername(value) {
  return typeof value === 'string'
    ? value.trim().normalize('NFC').toLowerCase().normalize('NFC')
    : value;
}

module.exports = normalizeUsername;
