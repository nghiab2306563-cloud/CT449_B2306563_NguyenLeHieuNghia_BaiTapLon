export const bookActionLabels = {
  disable: 'Ngừng cho mượn',
  enable: 'Cho mượn lại',
  delete: 'Xóa sách',
}
export function bookActionsAPI(request) {
  return {
    act: (code, action) => {
      if (!Object.hasOwn(bookActionLabels, action)) throw new Error('Thao tác sách không hợp lệ.')
      const path = `/books/${encodeURIComponent(code)}`
      return action === 'delete'
        ? request(path, { method: 'DELETE' })
        : request(path, {
            method: 'PATCH',
            body: { TrangThai: action === 'disable' ? 'NGUNG_CHO_MUON' : 'CHO_MUON' },
          })
    },
  }
}
