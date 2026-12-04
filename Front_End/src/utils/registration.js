export function registrationPayload(form, now = new Date()) {
  const data = {}
  for (const key of ['TenDangNhap', 'HoLot', 'Ten', 'NgaySinh', 'Phai', 'DiaChi', 'DienThoai']) {
    data[key] = typeof form[key] === 'string' ? form[key].trim() : ''
    if (!data[key]) throw new Error('Bạn vui lòng nhập đầy đủ thông tin.')
  }
  data.TenDangNhap = data.TenDangNhap.normalize('NFC').toLowerCase().normalize('NFC')
  if (
    data.TenDangNhap.length < 3 ||
    data.TenDangNhap.length > 30 ||
    !/^[\p{L}\p{N}_]+$/u.test(data.TenDangNhap)
  )
    throw new Error('Tên đăng nhập gồm 3–30 chữ cái, số hoặc dấu gạch dưới, không có khoảng trắng.')
  const password = form.MatKhau
  if (
    typeof password !== 'string' ||
    password.length < 8 ||
    new TextEncoder().encode(password).length > 72
  )
    throw new Error('Mật khẩu cần ít nhất 8 ký tự, không quá 72 byte UTF-8.')
  if (password !== form.XacNhanMatKhau) throw new Error('Xác nhận mật khẩu chưa khớp.')
  if (!/^0\d{9}$/.test(data.DienThoai))
    throw new Error('Số điện thoại gồm 10 chữ số và bắt đầu bằng 0.')
  if (!['Nam', 'Nu', 'Khac'].includes(data.Phai)) throw new Error('Bạn vui lòng chọn giới tính.')
  const date = new Date(data.NgaySinh)
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(data.NgaySinh) ||
    !Number.isFinite(date.getTime()) ||
    date.toISOString().slice(0, 10) !== data.NgaySinh ||
    date > now
  )
    throw new Error('Ngày sinh không hợp lệ hoặc ở tương lai.')
  return { ...data, MatKhau: password }
}
