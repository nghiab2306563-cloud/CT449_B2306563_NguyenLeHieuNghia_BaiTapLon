const path = require('node:path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { randomUUID } = require('node:crypto');
const { NhanVien } = require('../src/models');
const validator = require('../src/validators/auth.validator');

async function main() {
  const data = {
    TenDangNhap: validator.username(process.env.ADMIN_USERNAME),
    Password: await bcrypt.hash(validator.password(process.env.ADMIN_PASSWORD), 12),
    HoTenNV: process.env.ADMIN_NAME,
    Diachi: process.env.ADMIN_ADDRESS,
    SoDienThoai: process.env.ADMIN_PHONE,
    MSNV: `NV_${randomUUID()}`, Chucvu: 'QUAN_LY',
  };
  await new NhanVien(data).validate();
  await require('../src/config/database')();
  await NhanVien.create(data);
  console.log('Da tao tai khoan quan ly. Khong ghi de tai khoan da ton tai.');
}
main().catch(err => {
  console.error(err.code === 11000 ? 'Ten dang nhap hoac so dien thoai da ton tai.' : err.message);
  process.exitCode = 1;
}).finally(() => mongoose.disconnect());
