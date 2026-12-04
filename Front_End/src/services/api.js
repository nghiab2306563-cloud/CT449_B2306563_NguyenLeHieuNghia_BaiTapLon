const baseURL = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/, '')

export class ApiError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

export async function apiRequest(path, { token, body, signal, ...options } = {}) {
  const headers = new Headers(options.headers)
  if (token) headers.set('Authorization', `Bearer ${token}`)
  const isForm = body instanceof FormData
  if (body !== undefined && !isForm) headers.set('Content-Type', 'application/json')
  let response
  try {
    response = await fetch(`${baseURL}${path}`, {
      ...options,
      headers,
      body: body === undefined || isForm ? body : JSON.stringify(body),
      signal,
    })
  } catch (error) {
    if (error.name === 'AbortError') throw error
    throw new ApiError(0, 'Không kết nối được máy chủ. Bạn kiểm tra backend rồi thử lại nhé.')
  }
  const data = response.status === 204 ? null : await response.json().catch(() => null)
  if (!response.ok)
    throw new ApiError(
      response.status,
      data?.message ||
        ([502, 503, 504].includes(response.status)
          ? 'Chưa kết nối được backend. Hãy chạy backend rồi thử lại.'
          : 'Không thể thực hiện yêu cầu.'),
    )
  if (response.status !== 204 && data === null)
    throw new ApiError(502, 'Máy chủ trả về dữ liệu không hợp lệ.')
  return data
}
