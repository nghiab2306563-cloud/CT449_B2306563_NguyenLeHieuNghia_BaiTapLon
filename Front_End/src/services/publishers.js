export function publisherPayload(form) {
  const result = {}
  const labels = { MaNXB: 'Mã nhà xuất bản', TenNXB: 'Tên nhà xuất bản', DiaChi: 'Địa chỉ' }
  for (const [key, label] of Object.entries(labels)) {
    const value = typeof form[key] === 'string' ? form[key].trim() : ''
    if (!value || value.length > 500) throw new Error(`${label} phải có từ 1 đến 500 ký tự.`)
    result[key] = value
  }
  return result
}
export const publisherAPI = (request) => ({
  create: (form) => request('/publishers', { method: 'POST', body: publisherPayload(form) }),
})
