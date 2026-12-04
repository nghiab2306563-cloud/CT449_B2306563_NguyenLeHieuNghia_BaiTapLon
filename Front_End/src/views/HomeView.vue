<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getBooks, getPublishers } from '@/services/catalog'
import BookCover from '@/components/BookCover.vue'
import BookDiscovery from '@/components/BookDiscovery.vue'
import { bookGenres } from '@/utils/bookGenres'
const route = useRoute(),
  router = useRouter(),
  keyword = ref(''),
  publisher = ref(''),
  genre = ref(''),
  publishers = ref([]),
  books = ref([]),
  pagination = ref({ page: 1, total: 0, totalPages: 0 }),
  loading = ref(true),
  error = ref(''),
  publisherError = ref('')
let controller
const preview = computed(
  () => !['q', 'MaNXB', 'TheLoai', 'page', 'all'].some((key) => route.query[key]),
)
const pubController = new AbortController()
async function load() {
  controller?.abort()
  controller = new AbortController()
  const current = controller
  const q = typeof route.query.q === 'string' ? route.query.q.slice(0, 100) : ''
  const MaNXB = typeof route.query.MaNXB === 'string' ? route.query.MaNXB.slice(0, 500) : ''
  const raw = route.query.page
  const page =
    typeof raw === 'string' && /^[1-9]\d*$/.test(raw) && Number(raw) <= 100000 ? raw : '1'
  keyword.value = q
  publisher.value = MaNXB
  const TheLoai = bookGenres.includes(route.query.TheLoai) ? route.query.TheLoai : ''
  genre.value = TheLoai
  loading.value = true
  error.value = ''
  books.value = []
  try {
    const data = await getBooks(
      { q, MaNXB, TheLoai, page, limit: preview.value ? '8' : '12' },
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
  router.push({
    name: 'home',
    query: {
      ...(keyword.value.trim() ? { q: keyword.value.trim() } : {}),
      ...(publisher.value ? { MaNXB: publisher.value } : {}),
      ...(genre.value ? { TheLoai: genre.value } : {}),
    },
  })
}
function reset() {
  keyword.value = ''
  publisher.value = ''
  genre.value = ''
  router.push({ name: 'home' })
}
function go(page) {
  router.push({ query: { ...route.query, page: String(page) } })
}
async function loadPublishers() {
  publisherError.value = ''
  try {
    publishers.value = await getPublishers(pubController.signal)
  } catch {
    if (!pubController.signal.aborted)
      publisherError.value = 'Không tải được danh sách nhà xuất bản.'
  }
}
watch(() => route.fullPath, load, { immediate: true })
onMounted(loadPublishers)
onUnmounted(() => {
  controller?.abort()
  pubController.abort()
})
</script>
<template>
  <section class="catalog-intro">
    <p class="eyebrow">KHÁM PHÁ THƯ VIỆN</p>
    <h1>Cuốn sách tiếp theo<br />đang chờ bạn.</h1>
    <p>Tìm theo tên sách, tác giả hoặc mã sách.</p>
  </section>
  <section aria-labelledby="catalog-title">
    <form class="catalog-filters panel" role="search" @submit.prevent="search">
      <div>
        <label for="book-search">Tìm kiếm sách</label
        ><input
          id="book-search"
          v-model="keyword"
          type="search"
          maxlength="100"
          placeholder="Tên sách, tác giả, mã sách…"
        />
      </div>
      <div>
        <label for="publisher-filter">Nhà xuất bản</label
        ><select id="publisher-filter" v-model="publisher">
          <option value="">Tất cả nhà xuất bản</option>
          <option
            v-if="publisher && !publishers.some((p) => p.MaNXB === publisher)"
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
        <label for="genre-filter">Thể loại</label>
        <select id="genre-filter" v-model="genre">
          <option value="">Tất cả thể loại</option>
          <option v-for="item in bookGenres" :key="item">{{ item }}</option>
        </select>
      </div>
      <button class="button" type="submit">Tìm sách</button
      ><button class="button secondary" type="button" @click="reset">Đặt lại</button>
    </form>
    <p v-if="publisherError" class="error" role="alert">
      {{ publisherError }} <button class="text-button" @click="loadPublishers">Thử lại</button>
    </p>
    <BookDiscovery v-if="preview" />
    <div class="catalog-heading">
      <h2 id="catalog-title">
        {{
          route.query.TheLoai ||
          (route.query.q || route.query.MaNXB ? 'Kết quả tìm kiếm' : 'Danh mục sách')
        }}
      </h2>
      <p v-if="!loading && !error">{{ pagination.total }} đầu sách</p>
    </div>
    <div v-if="loading" class="panel" role="status">Đang tải sách…</div>
    <div v-else-if="error" class="panel">
      <p class="error" role="alert">{{ error }}</p>
      <button class="button secondary" @click="load">Thử lại</button>
    </div>
    <div v-else-if="!books.length" class="panel empty-state">
      <h3>Chưa tìm thấy sách phù hợp</h3>
      <p>Thử từ khóa khác hoặc đặt lại bộ lọc.</p>
      <button class="button secondary" @click="reset">Xem tất cả sách</button>
    </div>
    <div v-else class="book-grid" :class="{ 'catalog-preview': preview }">
      <article v-for="book in books" :key="book.MaSach" class="book-card">
        <RouterLink
          :to="{ name: 'book-detail', params: { code: book.MaSach }, query: route.query }"
          class="book-card-link"
          ><BookCover :src="book.AnhBia" :title="book.TenSach" />
          <div class="book-card-info">
            <span class="availability" :class="{ unavailable: book.TinhTrang !== 'CO_SAN' }">{{
              book.TinhTrang === 'CO_SAN' ? 'Có sẵn' : 'Không có sẵn'
            }}</span>
            <h3>{{ book.TenSach }}</h3>
            <p>{{ book['NguonGoc/TacGia'] || 'Chưa có thông tin tác giả' }}</p>
            <p class="book-meta">
              {{
                book.TrangThai === 'NGUNG_CHO_MUON'
                  ? 'Tạm ngừng cho mượn'
                  : 'Còn ' + book.SoQuyenKhaDung + ' quyển có thể mượn'
              }}
            </p>
            <span class="detail-label">Xem chi tiết</span>
          </div></RouterLink
        >
      </article>
    </div>
    <div v-if="preview && !loading && !error && books.length" class="pagination">
      <RouterLink class="button secondary" :to="{ name: 'home', query: { all: '1' } }">
        Xem tất cả sách
      </RouterLink>
    </div>
    <nav
      v-if="!preview && !loading && !error && pagination.totalPages > 1"
      class="pagination"
      aria-label="Phân trang sách"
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
  </section>
</template>

<style scoped>
@media (max-width: 1000px) {
  .catalog-preview > :nth-child(n + 7) {
    display: none;
  }
}
@media (max-width: 760px) {
  .catalog-preview > :nth-child(n + 5) {
    display: none;
  }
}
@media (max-width: 420px) {
  .catalog-preview > :nth-child(n + 3) {
    display: none;
  }
}
</style>
