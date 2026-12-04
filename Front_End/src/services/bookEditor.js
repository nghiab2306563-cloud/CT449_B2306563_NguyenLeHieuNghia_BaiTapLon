export function bookPayload(form, editing = false) {
  const result = {}
  if (form.TheLoai) result.TheLoai = form.TheLoai
  for (const key of ['MaSach', 'TenSach', 'MaNXB', 'NguonGoc/TacGia', 'MoTa']) {
    if (editing && key === 'MaSach') continue
    const value = typeof form[key] === 'string' ? form[key].trim() : ''
    if ((key !== 'MoTa' && !value) || value.length > (key === 'MoTa' ? 5000 : 500))
      throw new Error('Vui lòng điền đủ thông tin sách và kiểm tra độ dài các ô nhập.')
    result[key] = value
  }
  for (const key of ['DonGia', 'NamXuatBan', 'SoQuyen']) {
    const value = Number(form[key])
    if (
      String(form[key]).trim() === '' ||
      !Number.isSafeInteger(value) ||
      value < (key === 'NamXuatBan' ? 1 : 0) ||
      (key === 'NamXuatBan' && value > 9999)
    )
      throw new Error('Đơn giá và số quyển phải là số nguyên không âm; năm xuất bản từ 1 đến 9999.')
    result[key] = value
  }
  return result
}
export function validateCover(file) {
  if (!file) return
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type))
    throw new Error('Chọn ảnh JPEG, PNG hoặc WebP.')
  if (file.size <= 0 || file.size > 5 * 1024 * 1024)
    throw new Error('Ảnh phải có dung lượng tối đa 5 MB và không rỗng.')
}
export function bookEditorAPI(request) {
  return {
    save: (form, code, status) =>
      request(code ? `/books/${encodeURIComponent(code)}` : '/books', {
        method: code ? 'PATCH' : 'POST',
        body: { ...bookPayload(form, Boolean(code)), ...(status ? { TrangThai: status } : {}) },
      }),
    upload: (code, file) => {
      validateCover(file)
      const body = new FormData()
      body.append('AnhBia', file)
      return request(`/books/${encodeURIComponent(code)}/cover`, { method: 'POST', body })
    },
  }
}
