export const readerStatuses = { HOAT_DONG: 'Hoạt động', BI_KHOA: 'Bị khóa' }
export const readersAPI = (request) => ({
  detail: (code, signal) => request(`/readers/${encodeURIComponent(code)}`, { signal }),
  setStatus: (code, status) =>
    request(`/readers/${encodeURIComponent(code)}/status`, {
      method: 'PATCH',
      body: { TrangThai: status },
    }),
  list: (params, signal) =>
    request(
      `/readers?${new URLSearchParams(Object.entries(params).filter(([, value]) => value !== ''))}`,
      { signal },
    ),
})
export function readerBirthday(value) {
  if (!value || !Number.isFinite(new Date(value).getTime())) return '—'
  return new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date(value))
}
