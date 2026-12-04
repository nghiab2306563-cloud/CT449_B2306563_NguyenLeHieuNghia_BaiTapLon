<script setup>
import { onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getBooks, getPublishers } from '@/services/catalog'
import BookCover from '@/components/BookCover.vue'
import BookEditor from '@/components/BookEditor.vue'
import BookActionConfirm from '@/components/BookActionConfirm.vue'

const route = useRoute(),
  router = useRouter()
const keyword = ref(''),
  publisher = ref(''),
  status = ref(''),
  publishers = ref([])
const books = ref([]),
  pagination = ref({ page: 1, total: 0, totalPages: 0 })
const loading = ref(true),
  error = ref(''),
  publisherError = ref('')
const statuses = { CHO_MUON: 'Cho mượn', NGUNG_CHO_MUON: 'Ngừng cho mượn' }
const money = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' })
const editor = ref(null),
  notice = ref('')
const actionTarget = ref(null)
function openAction(book, action) {
  actionTarget.value = { book: { ...book }, action }
  notice.value = ''
}
function actionSaved(message) {
  actionTarget.value = null
  notice.value = message
  load()
}
function openEditor(book = null) {
  editor.value = { book }
  notice.value = ''
}
function saved(result) {
  notice.value = result.message
  if (result.done) editor.value = null
  load()
}
let controller
const publisherController = new AbortController()
async function load() {
  controller?.abort()
  controller = new AbortController()
  const current = controller
  keyword.value = typeof route.query.q === 'string' ? route.query.q.slice(0, 100) : ''
  publisher.value = typeof route.query.MaNXB === 'string' ? route.query.MaNXB.slice(0, 500) : ''
  status.value =
    typeof route.query.TrangThai === 'string' && Object.hasOwn(statuses, route.query.TrangThai)
      ? route.query.TrangThai
      : ''
  const raw = route.query.page
  const page =
    typeof raw === 'string' && /^[1-9]\d*$/.test(raw) && Number(raw) <= 100000 ? raw : '1'
  loading.value = true
  error.value = ''
  books.value = []
  try {
    const data = await getBooks(
      { q: keyword.value, MaNXB: publisher.value, TrangThai: status.value, page, limit: '10' },
      current.signal,
    )
    if (current.signal.aborted) return
    if (data.pagination.totalPages > 0 && data.pagination.page > data.pagination.totalPages) {
      await router.replace({ query: { ...route.query, page: String(data.pagination.totalPages) } })
      return
    }
    books.value = data.items
    pagination.value = data.pagination
  } catch (failure) {
    if (!current.signal.aborted) error.value = failure.message
  } finally {
    if (!current.signal.aborted) loading.value = false
  }
}
function search() {
  const query = {
    ...(keyword.value.trim() ? { q: keyword.value.trim() } : {}),
    ...(publisher.value ? { MaNXB: publisher.value } : {}),
    ...(status.value ? { TrangThai: status.value } : {}),
  }
  router.push({ query })
}
function reset() {
  keyword.value = ''
  publisher.value = ''
  status.value = ''
  router.push({ query: {} })
}
function go(page) {
  router.push({ query: { ...route.query, page: String(page) } })
}
async function loadPublishers() {
  publisherError.value = ''
  try {
    publishers.value = await getPublishers(publisherController.signal)
  } catch {
    if (!publisherController.signal.aborted)
      publisherError.value = 'Không tải được danh sách nhà xuất bản.'
  }
}
function publisherName(code) {
  return publishers.value.find((item) => item.MaNXB === code)?.TenNXB || code
}
function addPublisher(item) {
  publishers.value = [
    ...publishers.value.filter((publisher) => publisher.MaNXB !== item.MaNXB),
    item,
  ].sort((a, b) => a.TenNXB.localeCompare(b.TenNXB, 'vi'))
}
watch(() => route.fullPath, load, { immediate: true })
onMounted(loadPublishers)
onUnmounted(() => {
  controller?.abort()
  publisherController.abort()
})
</script>

<template>
  <section class="catalog-intro">
    <p class="eyebrow">DANH MỤC THƯ VIỆN</p>
    <h1>Quản lý sách</h1>
    <button v-if="!editor && !actionTarget" class="button" @click="openEditor()">Thêm sách</button>
  </section>
  <p v-if="notice" class="success" role="status">{{ notice }}</p>
  <BookActionConfirm
    v-if="actionTarget"
    :book="actionTarget.book"
    :action="actionTarget.action"
    @close="actionTarget = null"
    @saved="actionSaved"
  />
  <BookEditor
    v-if="editor"
    :book="editor.book"
    :publishers="publishers"
    @close="editor = null"
    @saved="saved"
    @publisher-created="addPublisher"
  />
  <form class="catalog-filters panel" role="search" @submit.prevent="search">
    <div>
      <label for="admin-book-search">Tìm kiếm sách</label>
      <input
        id="admin-book-search"
        v-model="keyword"
        type="search"
        maxlength="100"
        placeholder="Tên sách, tác giả, mã sách…"
      />
    </div>
    <div>
      <label for="admin-publisher">Nhà xuất bản</label>
      <select id="admin-publisher" v-model="publisher">
        <option value="">Tất cả nhà xuất bản</option>
        <option
          v-if="publisher && !publishers.some((item) => item.MaNXB === publisher)"
          :value="publisher"
        >
          {{ publisher }}
        </option>
        <option v-for="item in publishers" :key="item.MaNXB" :value="item.MaNXB">
          {{ item.TenNXB }}
        </option>
      </select>
    </div>
    <div>
      <label for="admin-book-status">Trạng thái</label>
      <select id="admin-book-status" v-model="status">
        <option value="">Tất cả trạng thái</option>
        <option v-for="(label, value) in statuses" :key="value" :value="value">{{ label }}</option>
      </select>
    </div>
    <button class="button">Tìm sách</button>
    <button class="button secondary" type="button" @click="reset">Đặt lại</button>
  </form>
  <p v-if="publisherError" class="error" role="alert">
    {{ publisherError }} <button class="text-button" @click="loadPublishers">Thử lại</button>
  </p>
  <div class="catalog-heading">
    <h2>Danh sách sách</h2>
    <div class="action-row">
      <p v-if="!loading && !error" role="status">{{ pagination.total }} đầu sách</p>
      <button class="text-button" :disabled="loading" @click="load">Làm mới</button>
    </div>
  </div>
  <div v-if="loading" class="panel" role="status">Đang tải danh sách sách…</div>
  <div v-else-if="error" class="panel">
    <p class="error" role="alert">{{ error }}</p>
    <button class="button secondary" @click="load">Thử lại</button>
  </div>
  <div v-else-if="!books.length" class="panel empty-state">
    <h3>Không có sách phù hợp</h3>
    <p>Thử từ khóa khác hoặc đặt lại bộ lọc.</p>
    <button class="button secondary" @click="reset">Xem tất cả sách</button>
  </div>
  <div
    v-else
    class="admin-book-table"
    tabindex="0"
    role="region"
    aria-label="Danh sách sách, có thể cuộn ngang"
  >
    <table>
      <caption class="sr-only">
        Thông tin và số lượng sách trong thư viện
      </caption>
      <thead>
        <tr>
          <th scope="col">Sách</th>
          <th scope="col">Nhà xuất bản</th>
          <th scope="col">Đơn giá</th>
          <th scope="col">Số lượng</th>
          <th scope="col">Trạng thái</th>
          <th scope="col">Thao tác</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="book in books" :key="book.MaSach">
          <th scope="row">
            <div class="admin-book-identity">
              <BookCover :src="book.AnhBia" :title="book.TenSach" />
              <div>
                <strong>{{ book.TenSach }}</strong>
                <p class="book-meta">
                  {{ book.MaSach }} · {{ book['NguonGoc/TacGia'] || 'Chưa có tác giả' }}
                </p>
              </div>
            </div>
          </th>
          <td class="book-publisher">
            {{ publisherName(book.MaNXB) }}
            <p class="book-meta book-publisher-meta">{{ book.MaNXB }} · {{ book.NamXuatBan }}</p>
          </td>
          <td class="admin-book-price">{{ money.format(book.DonGia) }}</td>
          <td>
            <strong>{{ book.SoQuyen }} quyển</strong>
          </td>
          <td>
            <span
              class="availability"
              :class="{
                unavailable: book.TinhTrang !== 'CO_SAN' || book.TrangThai === 'NGUNG_CHO_MUON',
              }"
            >
              {{
                book.TrangThai === 'NGUNG_CHO_MUON'
                  ? 'Ngừng cho mượn'
                  : book.TinhTrang === 'CO_SAN'
                    ? 'Có sẵn'
                    : 'Không có sẵn'
              }}
            </span>
          </td>
          <td>
            <div class="book-row-actions">
              <button
                class="button secondary"
                :disabled="Boolean(editor || actionTarget)"
                :aria-label="`Sửa sách ${book.TenSach}`"
                title="Sửa sách"
                @click="openEditor(book)"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.7"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                >
                  <path d="m14 6 4 4M4 20l4.5-1 11-11a2.8 2.8 0 0 0-4-4l-11 11L4 20Z" />
                </svg>
              </button>
              <button
                class="button danger"
                :disabled="Boolean(editor || actionTarget)"
                :aria-label="`Xóa sách ${book.TenSach}`"
                title="Xóa sách"
                @click="openAction(book, 'delete')"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.7"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                >
                  <path d="M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5" />
                </svg>
              </button>
            </div>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
  <nav
    v-if="!loading && !error && pagination.totalPages > 1"
    class="pagination"
    aria-label="Phân trang quản lý sách"
  >
    <button
      class="button secondary"
      :disabled="pagination.page <= 1"
      @click="go(pagination.page - 1)"
    >
      Trang trước</button
    ><span aria-live="polite">Trang {{ pagination.page }} / {{ pagination.totalPages }}</span
    ><button
      class="button secondary"
      :disabled="pagination.page >= pagination.totalPages"
      @click="go(pagination.page + 1)"
    >
      Trang sau
    </button>
  </nav>
</template>
