export const loanStatuses = {
  CHO_DUYET: 'Chờ duyệt',
  DA_DUYET: 'Đã duyệt — chờ nhận',
  DANG_MUON: 'Đang mượn',
  DA_TRA: 'Đã trả',
  DA_HUY: 'Đã hủy',
  TU_CHOI: 'Từ chối',
}
export function canCancelLoan(loan, now = Date.now()) {
  return (
    loan.TrangThai === 'CHO_DUYET' ||
    (loan.TrangThai === 'DA_DUYET' && new Date(loan.HetHanGiuCho).getTime() > now)
  )
}
export function loanDate(value) {
  if (!value || !Number.isFinite(new Date(value).getTime())) return '—'
  return new Intl.DateTimeFormat('vi-VN', {
    dateStyle: 'short',
    timeStyle: 'short',
    timeZone: 'Asia/Ho_Chi_Minh',
  }).format(new Date(value))
}
export function loanAPI(request) {
  return {
    create: (codes) =>
      request('/loans', {
        method: 'POST',
        body: { DanhSachMaSach: Array.isArray(codes) ? codes : [codes] },
      }),
    list: (query, signal) =>
      request(
        `/loans?${new URLSearchParams(Object.entries(query).filter(([, value]) => value !== ''))}`,
        { signal },
      ),
    cancel: (code) =>
      request(`/loans/${encodeURIComponent(code)}/cancel`, { method: 'POST', body: {} }),
    action: (code, action) => {
      if (!['approve', 'reject', 'handover', 'return'].includes(action))
        throw new Error('Thao tác không hợp lệ.')
      return request(`/loans/${encodeURIComponent(code)}/${action}`, { method: 'POST', body: {} })
    },
  }
}

export const staffActionLabels = {
  approve: 'Duyệt yêu cầu',
  reject: 'Từ chối',
  handover: 'Giao sách',
  return: 'Nhận trả',
}
export function staffLoanActions(loan, now = Date.now()) {
  if (loan.TrangThai === 'CHO_DUYET') return ['approve', 'reject']
  if (loan.TrangThai === 'DA_DUYET' && new Date(loan.HetHanGiuCho).getTime() > now)
    return ['handover']
  if (loan.TrangThai === 'DANG_MUON') return ['return']
  return []
}
