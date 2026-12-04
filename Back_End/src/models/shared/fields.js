const normalizeUsername = require('../../utils/normalizeUsername');
const text = (required = true) => ({ type: String, trim: true, required });
const code = () => ({ ...text(), unique: true, immutable: true });
const integer = (min = 0) => ({ type: Number, required: true, min, validate: Number.isSafeInteger });
const choice = (values, defaultValue) => ({ type: String, enum: values, default: defaultValue, required: true });
const money = () => ({ type: Number, required: true, min: 0, validate: Number.isSafeInteger });
const phone = () => ({ ...text(), match: /^0\d{9}$/ });
const username = () => ({
  ...text(),
  set: normalizeUsername,
  unique: true,
  minlength: 3,
  maxlength: 30,
  match: /^[\p{L}\p{N}_]+$/u,
});
// Password fields contain bcrypt hashes, never plaintext passwords.
const password = () => ({ type: String, required: true, select: false, match: /^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/ });


module.exports = { text, code, integer, choice, money, phone, password, username };
