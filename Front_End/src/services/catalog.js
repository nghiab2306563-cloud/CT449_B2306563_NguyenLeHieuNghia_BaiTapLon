import { apiRequest } from './api'
export const getDiscovery = (signal) => apiRequest('/books/discovery/sections', { signal })
export const getBooks = (params, signal) =>
  apiRequest(
    `/books?${new URLSearchParams(Object.entries(params).filter(([, value]) => value !== ''))}`,
    { signal },
  )
export const getBook = (code, signal) =>
  apiRequest(`/books/${encodeURIComponent(code)}`, { signal })
export const getPublisher = (code, signal) =>
  apiRequest(`/publishers/${encodeURIComponent(code)}`, { signal })
export async function getPublishers(signal) {
  const items = []
  let page = 1,
    total
  do {
    const data = await apiRequest(`/publishers?limit=100&page=${page}`, { signal })
    items.push(...data.items)
    total = data.pagination.totalPages
    page++
  } while (page <= total)
  return items
}
export function coverURL(value) {
  if (typeof value !== 'string' || !value) return ''
  try {
    if (!/^https?:\/\//i.test(value) && !value.startsWith('/uploads/covers/')) return ''
    const origin = new URL(import.meta.env.VITE_API_BASE_URL || '/api', window.location.origin)
      .origin
    const url = new URL(value, origin)
    return ['http:', 'https:'].includes(url.protocol) ? url.href : ''
  } catch {
    return ''
  }
}
