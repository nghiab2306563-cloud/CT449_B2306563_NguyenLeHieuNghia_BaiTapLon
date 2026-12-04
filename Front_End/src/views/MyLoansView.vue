<script setup>
import { onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { loanAPI, loanStatuses, canCancelLoan, loanDate } from '@/services/loans'
import { getBook } from '@/services/catalog'
import LoanSelection from '@/components/LoanSelection.vue'
const auth = useAuthStore(),
  loans = loanAPI(auth.request),
  route = useRoute(),
  router = useRouter()
const items = ref([]),
  books = ref({}),
  pagination = ref({ page: 1, total: 0, totalPages: 0 }),
  status = ref(''),
  loading = ref(true),
  error = ref(''),
  notice = ref(''),
  confirming = ref(''),
  cancelling = ref('')
let controller
async function load() {
  controller?.abort()
  controller = new AbortController()
  const current = controller
  loading.value = true
  error.value = ''
  confirming.value = ''
  items.value = []
  status.value =
    typeof route.query.status === 'string' && Object.hasOwn(loanStatuses, route.query.status)
      ? route.query.status
      : ''
  const raw = route.query.page
  const page =
    typeof raw === 'string' && /^[1-9]\d*$/.test(raw) && Number(raw) <= 100000 ? raw : '1'
  try {
    const data = await loans.list({ page, limit: '10', TrangThai: status.value }, current.signal)
    if (current.signal.aborted) return
    if (data.pagination.totalPages > 0 && data.pagination.page > data.pagination.totalPages) {
      await router.replace({ query: { ...route.query, page: String(data.pagination.totalPages) } })
      return
    }
    items.value = data.items
    pagination.value = data.pagination
    const codes = [...new Set(data.items.map((item) => item.MaSach))]
    const details = await Promise.allSettled(codes.map((code) => getBook(code, current.signal)))
    if (!current.signal.aborted) {
      const found = {}
      details.forEach((result, index) => {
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
  router.push({ query: status.value ? { status: status.value } : {} })
}
async function showSubmitted() {
  const target = { query: { status: 'CHO_DUYET' } }
  if (route.fullPath === router.resolve(target).fullPath) await load()
  else await router.replace(target)
}
function go(page) {
  router.push({ query: { ...route.query, page: String(page) } })
}
async function cancel(loan) {
  if (cancelling.value) return
  cancelling.value = loan.MaLuotMuon
  error.value = ''
  notice.value = ''
  try {
    await loans.cancel(loan.MaLuotMuon)
    notice.value = 'Đã hủy yêu cầu mượn sách.'
    await load()
  } catch (failure) {
    error.value = failure.message
    confirming.value = ''
    if (failure.status === 401) await router.replace({ name: 'login' })
  } finally {
    cancelling.value = ''
  }
}
watch(() => route.fullPath, load, { immediate: true })
onUnmounted(() => controller?.abort())
</script>
<template>
  <section class="catalog-intro">
    <p class="eyebrow">TÀI KHOẢN ĐỘC GIẢ</p>
    <h1>Sách của tôi</h1>
    <p>Theo dõi yêu cầu và lịch sử mượn trả.</p>
  </section>
  <LoanSelection @submitted="showSubmitted" />
  <h2>Lịch sử mượn</h2>
  <form class="catalog-filters panel" @submit.prevent="filter">
    <div>
      <label for="loan-status">Trạng thái</label
      ><select id="loan-status" v-model="status" :disabled="!!cancelling">
        <option value="">Tất cả trạng thái</option>
        <option v-for="(label, value) in loanStatuses" :key="value" :value="value">
          {{ label }}
        </option>
      </select>
    </div>
    <button class="button" :disabled="!!cancelling">Lọc lịch sử</button
    ><button
      class="button secondary"
      type="button"
      :disabled="loading || !!cancelling"
      @click="load"
    >
      Làm mới
    </button>
  </form>
  <p v-if="notice" class="success" role="status">{{ notice }}</p>
  <p v-if="error" class="error" role="alert">{{ error }}</p>
  <div v-if="loading" class="panel loan-list" role="status">Đang tải lịch sử…</div>
  <div v-else-if="error" class="panel">
    <button class="button secondary" :disabled="!!cancelling" @click="load">Tải lại lịch sử</button>
  </div>
  <div v-else-if="!items.length" class="panel empty-state loan-list">
    <h2>Chưa có lượt mượn phù hợp</h2>
    <p>Bạn có thể tìm sách và gửi yêu cầu từ trang chi tiết.</p>
    <RouterLink class="button" to="/">Khám phá sách</RouterLink>
  </div>
  <section v-else class="loan-list" aria-label="Lịch sử mượn sách">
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
      <p v-if="loan.QuaHan" class="error">
        {{
          loan.TrangThai === 'DA_TRA'
            ? 'Đã trả trễ hạn'
            : 'Sách đã quá hạn trả. Vui lòng đến thư viện để trả sách.'
        }}
      </p>
      <dl class="book-facts">
        <div>
          <dt>Ngày đăng ký</dt>
          <dd>{{ loanDate(loan.NgayDangKy) }}</dd>
        </div>
        <div v-if="loan.TrangThai === 'DA_DUYET'">
          <dt>Đến nhận trước</dt>
          <dd>{{ loanDate(loan.HetHanGiuCho) }}</dd>
        </div>
        <div v-if="loan.NgayMuon">
          <dt>Ngày nhận sách</dt>
          <dd>{{ loanDate(loan.NgayMuon) }}</dd>
        </div>
        <div v-if="loan.HanTra">
          <dt>Hạn trả</dt>
          <dd>{{ loanDate(loan.HanTra) }}</dd>
        </div>
        <div v-if="loan.NgayTra">
          <dt>Ngày trả thực tế</dt>
          <dd>{{ loanDate(loan.NgayTra) }}</dd>
        </div>
      </dl>
      <p v-if="loan.TrangThai === 'CHO_DUYET'">Yêu cầu đang chờ duyệt, chưa giữ sách.</p>
      <p v-if="loan.TrangThai === 'DA_DUYET'">
        Đến thư viện nhận trước hạn giữ chỗ. Quá hạn, yêu cầu sẽ tự hủy.
      </p>
      <div v-if="canCancelLoan(loan)">
        <div
          v-if="confirming === loan.MaLuotMuon"
          class="confirm-box"
          role="group"
          aria-label="Xác nhận hủy yêu cầu"
        >
          <p>Bạn muốn hủy yêu cầu mượn này?</p>
          <div class="action-row">
            <button class="button danger" :disabled="!!cancelling" @click="cancel(loan)">
              {{ cancelling ? 'Đang hủy…' : 'Xác nhận hủy' }}</button
            ><button class="button secondary" :disabled="!!cancelling" @click="confirming = ''">
              Giữ yêu cầu
            </button>
          </div>
        </div>
        <button
          v-else
          class="button secondary"
          :disabled="!!cancelling"
          @click="confirming = loan.MaLuotMuon"
        >
          Hủy yêu cầu
        </button>
      </div>
    </article>
  </section>
  <nav
    v-if="!loading && !error && pagination.totalPages > 1"
    class="pagination"
    aria-label="Phân trang lịch sử"
  >
    <button
      class="button secondary"
      :disabled="pagination.page <= 1 || !!cancelling"
      @click="go(pagination.page - 1)"
    >
      Trang trước</button
    ><span>Trang {{ pagination.page }} / {{ pagination.totalPages }}</span
    ><button
      class="button secondary"
      :disabled="pagination.page >= pagination.totalPages || !!cancelling"
      @click="go(pagination.page + 1)"
    >
      Trang sau
    </button>
  </nav>
</template>
