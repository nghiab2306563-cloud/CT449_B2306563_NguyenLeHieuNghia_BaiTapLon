<script setup>
import { onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { readersAPI, readerStatuses, readerBirthday } from '@/services/readers'
const route = useRoute(),
  router = useRouter(),
  api = readersAPI(useAuthStore().request)
const keyword = ref(''),
  status = ref(''),
  items = ref([]),
  loading = ref(true),
  error = ref('')
const pagination = ref({ page: 1, total: 0, totalPages: 0 })
const genders = { Nam: 'Nam', Nu: 'Nữ', Khac: 'Khác' }
let controller
async function load() {
  controller?.abort()
  controller = new AbortController()
  const current = controller
  keyword.value = typeof route.query.q === 'string' ? route.query.q.slice(0, 100) : ''
  status.value =
    typeof route.query.TrangThai === 'string' &&
    Object.hasOwn(readerStatuses, route.query.TrangThai)
      ? route.query.TrangThai
      : ''
  const raw = route.query.page
  const page =
    typeof raw === 'string' && /^[1-9]\d*$/.test(raw) && Number(raw) <= 100000 ? raw : '1'
  loading.value = true
  error.value = ''
  items.value = []
  try {
    const data = await api.list(
      { q: keyword.value, TrangThai: status.value, page, limit: '10' },
      current.signal,
    )
    if (current.signal.aborted) return
    if (data.pagination.totalPages > 0 && data.pagination.page > data.pagination.totalPages) {
      await router.replace({ query: { ...route.query, page: String(data.pagination.totalPages) } })
      return
    }
    items.value = data.items
    pagination.value = data.pagination
  } catch (failure) {
    if (!current.signal.aborted) {
      error.value = failure.message
      if (failure.status === 401) await router.replace({ name: 'login' })
    }
  } finally {
    if (!current.signal.aborted) loading.value = false
  }
}
function search() {
  router.push({
    query: {
      ...(keyword.value.trim() ? { q: keyword.value.trim() } : {}),
      ...(status.value ? { TrangThai: status.value } : {}),
    },
  })
}
function reset() {
  keyword.value = ''
  status.value = ''
  router.push({ query: {} })
}
function go(page) {
  router.push({ query: { ...route.query, page: String(page) } })
}
watch(() => route.fullPath, load, { immediate: true })
onUnmounted(() => controller?.abort())
</script>
<template>
  <section class="catalog-intro">
    <p class="eyebrow">ĐỘC GIẢ THƯ VIỆN</p>
    <h1>Quản lý độc giả</h1>
  </section>
  <form class="catalog-filters panel" role="search" @submit.prevent="search">
    <div>
      <label for="reader-search">Tìm kiếm độc giả</label
      ><input
        id="reader-search"
        v-model="keyword"
        type="search"
        maxlength="100"
        placeholder="Họ tên, mã độc giả, tên đăng nhập, số điện thoại…"
      />
    </div>
    <div>
      <label for="reader-status">Trạng thái tài khoản</label
      ><select id="reader-status" v-model="status">
        <option value="">Tất cả trạng thái</option>
        <option v-for="(label, value) in readerStatuses" :key="value" :value="value">
          {{ label }}
        </option>
      </select>
    </div>
    <button class="button">Tìm độc giả</button
    ><button class="button secondary" type="button" @click="reset">Đặt lại</button>
  </form>
  <div class="catalog-heading">
    <h2>Danh sách độc giả</h2>
    <div class="action-row">
      <p v-if="!loading && !error" role="status">{{ pagination.total }} độc giả</p>
      <button class="text-button" :disabled="loading" @click="load">Làm mới</button>
    </div>
  </div>
  <div v-if="loading" class="panel" role="status">Đang tải danh sách độc giả…</div>
  <div v-else-if="error" class="panel">
    <p class="error" role="alert">{{ error }}</p>
    <button class="button secondary" @click="load">Thử lại</button>
  </div>
  <div v-else-if="!items.length" class="panel empty-state">
    <h3>Không có độc giả phù hợp</h3>
    <p>Thử từ khóa khác hoặc đặt lại bộ lọc.</p>
    <button class="button secondary" @click="reset">Xem tất cả độc giả</button>
  </div>
  <div
    v-else
    class="admin-reader-table"
    role="region"
    tabindex="0"
    aria-label="Danh sách độc giả, có thể cuộn ngang"
  >
    <table>
      <caption class="sr-only">
        Thông tin tài khoản độc giả
      </caption>
      <thead>
        <tr>
          <th scope="col">Độc giả</th>
          <th scope="col">Tên đăng nhập</th>
          <th scope="col">Điện thoại</th>
          <th scope="col">Ngày sinh</th>
          <th scope="col">Giới tính</th>
          <th scope="col">Địa chỉ</th>
          <th scope="col">Trạng thái</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="reader in items" :key="reader.MaDocGia">
          <th scope="row">
            <RouterLink
              class="reader-detail-link"
              :to="{
                name: 'admin-reader-detail',
                params: { code: reader.MaDocGia },
                query: route.query,
              }"
            >
              {{ [reader.HoLot, reader.Ten].filter(Boolean).join(' ') }}
            </RouterLink>
          </th>
          <td>{{ reader.TenDangNhap }}</td>
          <td>{{ reader.DienThoai }}</td>
          <td>{{ readerBirthday(reader.NgaySinh) }}</td>
          <td>{{ genders[reader.Phai] || reader.Phai || '—' }}</td>
          <td>{{ reader.DiaChi || '—' }}</td>
          <td>
            <span class="availability" :class="{ unavailable: reader.TrangThai !== 'HOAT_DONG' }">{{
              readerStatuses[reader.TrangThai] || reader.TrangThai
            }}</span>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
  <nav
    v-if="!loading && !error && pagination.totalPages > 1"
    class="pagination"
    aria-label="Phân trang độc giả"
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

<style scoped>
.reader-detail-link {
  font-weight: 600;
  text-decoration: underline;
  text-underline-offset: 0.2em;
}
</style>
