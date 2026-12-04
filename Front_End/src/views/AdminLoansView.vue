<script setup>
import { onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { getBook } from '@/services/catalog'
import {
  loanAPI,
  loanStatuses,
  loanDate,
  staffActionLabels,
  staffLoanActions,
} from '@/services/loans'
const auth = useAuthStore(),
  api = loanAPI(auth.request),
  route = useRoute(),
  router = useRouter()
const status = ref(''),
  readerCode = ref(''),
  items = ref([]),
  books = ref({}),
  pagination = ref({ page: 1, total: 0, totalPages: 0 }),
  loading = ref(true),
  error = ref(''),
  notice = ref(''),
  busy = ref(false),
  confirmation = ref(null)
const actionDescription = {
  approve: 'Duyệt yêu cầu và giữ một quyển cho độc giả đến nhận.',
  reject: 'Từ chối yêu cầu này. Độc giả sẽ thấy trạng thái từ chối.',
  handover: 'Chỉ xác nhận khi đã giao sách cho đúng độc giả.',
  return: 'Chỉ xác nhận khi đã nhận lại sách.',
}
let controller
async function load() {
  controller?.abort()
  controller = new AbortController()
  const current = controller
  loading.value = true
  error.value = ''
  confirmation.value = null
  items.value = []
  status.value =
    typeof route.query.status === 'string' && Object.hasOwn(loanStatuses, route.query.status)
      ? route.query.status
      : ''
  readerCode.value = typeof route.query.reader === 'string' ? route.query.reader.slice(0, 500) : ''
  const raw = route.query.page
  const page =
    typeof raw === 'string' && /^[1-9]\d*$/.test(raw) && Number(raw) <= 100000 ? raw : '1'
  try {
    const data = await api.list(
      { page, limit: '10', TrangThai: status.value, MaDocGia: readerCode.value },
      current.signal,
    )
    if (current.signal.aborted) return
    if (data.pagination.totalPages > 0 && data.pagination.page > data.pagination.totalPages) {
      await router.replace({ query: { ...route.query, page: String(data.pagination.totalPages) } })
      return
    }
    items.value = data.items
    pagination.value = data.pagination
    const codes = [...new Set(data.items.map((item) => item.MaSach))]
    const responses = await Promise.allSettled(codes.map((code) => getBook(code, current.signal)))
    if (!current.signal.aborted) {
      const found = {}
      responses.forEach((result, index) => {
        if (result.status === 'fulfilled') found[codes[index]] = result.value
      })
      books.value = found
    }
  } catch (failure) {
    if (!current.signal.aborted) {
      error.value = failure.message
      if (failure.status === 401) await router.replace({ name: 'login' })
    }
  } finally {
    if (!current.signal.aborted) loading.value = false
  }
}
function filter() {
  notice.value = ''
  router.push({
    query: {
      ...(status.value ? { status: status.value } : {}),
      ...(readerCode.value.trim() ? { reader: readerCode.value.trim() } : {}),
    },
  })
}
function page(number) {
  router.push({ query: { ...route.query, page: String(number) } })
}
async function act() {
  if (busy.value || !confirmation.value) return
  const { loan, action } = confirmation.value
  busy.value = true
  notice.value = ''
  error.value = ''
  try {
    await api.action(loan.MaLuotMuon, action)
    notice.value = `Đã xử lý: ${staffActionLabels[action].toLowerCase()} thành công.`
    await load()
  } catch (failure) {
    error.value = failure.message
    confirmation.value = null
    if (failure.status === 401) await router.replace({ name: 'login' })
  } finally {
    busy.value = false
  }
}
watch(() => route.fullPath, load, { immediate: true })
onUnmounted(() => controller?.abort())
</script>
<template>
  <section class="catalog-intro">
    <p class="eyebrow">NGHIỆP VỤ THƯ VIỆN</p>
    <h1>Quản lý mượn và trả</h1>
    <p>Duyệt yêu cầu, xác nhận giao sách và nhận trả tại thư viện.</p>
  </section>
  <form class="catalog-filters panel" @submit.prevent="filter">
    <div>
      <label for="admin-loan-status">Trạng thái</label
      ><select id="admin-loan-status" v-model="status" :disabled="busy">
        <option value="">Tất cả trạng thái</option>
        <option v-for="(label, value) in loanStatuses" :key="value" :value="value">
          {{ label }}
        </option>
      </select>
    </div>
    <div>
      <label for="admin-reader-code">Mã độc giả</label
      ><input
        id="admin-reader-code"
        v-model="readerCode"
        maxlength="500"
        placeholder="Nhập chính xác mã độc giả"
        :disabled="busy"
      />
    </div>
    <button class="button" :disabled="busy">Lọc danh sách</button
    ><button class="button secondary" type="button" :disabled="loading || busy" @click="load">
      Làm mới
    </button>
  </form>
  <p v-if="notice" class="success" role="status">{{ notice }}</p>
  <p v-if="error" class="error" role="alert">{{ error }}</p>
  <div v-if="loading" class="panel loan-list" role="status">Đang tải danh sách mượn…</div>
  <div v-else-if="error" class="panel loan-list">
    <button class="button secondary" :disabled="busy" @click="load">Tải lại danh sách</button>
  </div>
  <div v-else-if="!items.length" class="panel empty-state loan-list">
    <h2>Không có lượt mượn phù hợp</h2>
    <p>Thử chọn tất cả trạng thái hoặc bỏ mã độc giả.</p>
  </div>
  <section v-else class="loan-list" aria-label="Danh sách mượn và trả">
    <p>{{ pagination.total }} lượt mượn</p>
    <article v-for="loan in items" :key="loan.MaLuotMuon" class="panel loan-item">
      <div class="loan-heading">
        <h2>
          <RouterLink :to="{ name: 'book-detail', params: { code: loan.MaSach } }">{{
            books[loan.MaSach]?.TenSach || loan.MaSach
          }}</RouterLink>
        </h2>
        <span
          class="availability"
          :class="{ unavailable: ['DA_HUY', 'TU_CHOI'].includes(loan.TrangThai) }"
          >{{ loanStatuses[loan.TrangThai] || loan.TrangThai }}</span
        >
      </div>
      <p class="loan-code">{{ loan.MaLuotMuon }}</p>
      <div class="reader-summary">
        <strong>{{
          loan.DocGia ? `${loan.DocGia.HoLot} ${loan.DocGia.Ten}` : 'Chưa có thông tin độc giả'
        }}</strong>
        <p>Mã độc giả: {{ loan.MaDocGia }}</p>
        <p v-if="loan.DocGia?.DienThoai">Điện thoại: {{ loan.DocGia.DienThoai }}</p>
        <p v-if="loan.DocGia?.TrangThai === 'BI_KHOA'" class="error">Tài khoản bị khóa</p>
      </div>
      <p v-if="loan.QuaHan" class="error">
        {{ loan.TrangThai === 'DA_TRA' ? 'Đã trả trễ hạn' : 'Quá hạn trả sách' }}
      </p>
      <dl class="book-facts">
        <div>
          <dt>Ngày đăng ký</dt>
          <dd>{{ loanDate(loan.NgayDangKy) }}</dd>
        </div>
        <div v-if="loan.NgayDuyet">
          <dt>Ngày duyệt</dt>
          <dd>{{ loanDate(loan.NgayDuyet) }}</dd>
        </div>
        <div v-if="loan.TrangThai === 'DA_DUYET'">
          <dt>Hạn đến nhận</dt>
          <dd>{{ loanDate(loan.HetHanGiuCho) }}</dd>
        </div>
        <div v-if="loan.NgayMuon">
          <dt>Ngày giao sách</dt>
          <dd>{{ loanDate(loan.NgayMuon) }}</dd>
        </div>
        <div v-if="loan.HanTra">
          <dt>Hạn trả</dt>
          <dd>{{ loanDate(loan.HanTra) }}</dd>
        </div>
        <div v-if="loan.NgayTra">
          <dt>Ngày nhận trả</dt>
          <dd>{{ loanDate(loan.NgayTra) }}</dd>
        </div>
      </dl>
      <div
        v-if="confirmation?.loan.MaLuotMuon === loan.MaLuotMuon"
        class="confirm-box"
        role="group"
        aria-label="Xác nhận xử lý lượt mượn"
      >
        <h3>{{ staffActionLabels[confirmation.action] }}</h3>
        <p>{{ actionDescription[confirmation.action] }}</p>
        <dl class="book-facts confirmation-facts">
          <div>
            <dt>Độc giả</dt>
            <dd>{{ loan.DocGia ? `${loan.DocGia.HoLot} ${loan.DocGia.Ten}` : loan.MaDocGia }}</dd>
          </div>
          <div>
            <dt>Tên sách</dt>
            <dd>{{ books[loan.MaSach]?.TenSach || loan.MaSach }}</dd>
          </div>
        </dl>
        <div class="action-row">
          <button
            class="button"
            :class="{ danger: confirmation.action === 'reject' }"
            :disabled="busy"
            @click="act"
          >
            {{
              busy
                ? 'Đang xử lý…'
                : 'Xác nhận ' + staffActionLabels[confirmation.action].toLowerCase()
            }}</button
          ><button class="button secondary" :disabled="busy" @click="confirmation = null">
            Quay lại
          </button>
        </div>
      </div>
      <div v-else class="action-row">
        <button
          v-for="action in staffLoanActions(loan)"
          :key="action"
          class="button"
          :class="{ secondary: action === 'reject' }"
          :disabled="busy"
          @click="confirmation = { loan, action }"
        >
          {{ staffActionLabels[action] }}
        </button>
      </div>
    </article>
  </section>
  <nav
    v-if="!loading && !error && pagination.totalPages > 1"
    class="pagination"
    aria-label="Phân trang quản lý mượn"
  >
    <button
      class="button secondary"
      :disabled="busy || pagination.page <= 1"
      @click="page(pagination.page - 1)"
    >
      Trang trước</button
    ><span>Trang {{ pagination.page }} / {{ pagination.totalPages }}</span
    ><button
      class="button secondary"
      :disabled="busy || pagination.page >= pagination.totalPages"
      @click="page(pagination.page + 1)"
    >
      Trang sau
    </button>
  </nav>
</template>

<style scoped>
.confirmation-facts {
  grid-template-columns: minmax(0, 1fr);
  gap: 0.65rem;
}
.confirmation-facts dd {
  font-weight: 600;
}
</style>
