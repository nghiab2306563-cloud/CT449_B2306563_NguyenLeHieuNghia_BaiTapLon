<script setup>
import { computed, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { readersAPI, readerBirthday, readerStatuses } from '@/services/readers'
import { loanAPI, loanDate, loanStatuses } from '@/services/loans'

const route = useRoute()
const router = useRouter()
const { request } = useAuthStore()
const readers = readersAPI(request)
const loans = loanAPI(request)
const detail = ref(null)
const history = ref(null)
const status = ref('')
const loading = ref(true)
const historyLoading = ref(false)
const error = ref('')
const historyError = ref('')
const confirming = ref(false)
const saving = ref(false)
const statusError = ref('')
const statusNotice = ref('')
const isLocked = computed(() => detail.value?.account.TrangThai === 'BI_KHOA')
const actionLabel = computed(() => (isLocked.value ? 'Mở khóa tài khoản' : 'Khóa tài khoản'))
let detailController
let historyController

function openConfirmation() {
  confirming.value = true
  statusError.value = ''
  statusNotice.value = ''
}

async function changeStatus() {
  if (!confirming.value || saving.value || !detail.value) return
  const current = detail.value
  const nextStatus = isLocked.value ? 'HOAT_DONG' : 'BI_KHOA'
  saving.value = true
  statusError.value = ''
  try {
    const { account } = await readers.setStatus(current.account.MaDocGia, nextStatus)
    if (detail.value !== current) return
    current.account = account
    confirming.value = false
    statusNotice.value = nextStatus === 'BI_KHOA' ? 'Đã khóa tài khoản.' : 'Đã mở khóa tài khoản.'
  } catch (failure) {
    if (detail.value !== current) return
    statusError.value = failure.message
    if (failure.status === 401) await router.replace({ name: 'login' })
  } finally {
    saving.value = false
  }
}

async function loadHistory(page = 1) {
  historyController?.abort()
  historyController = new AbortController()
  const { signal } = historyController
  historyLoading.value = true
  historyError.value = ''
  history.value = null
  try {
    const result = await loans.list(
      {
        MaDocGia: route.params.code,
        TrangThai: status.value,
        page,
        limit: 10,
      },
      signal,
    )
    if (!signal.aborted) history.value = result
  } catch (failure) {
    if (!signal.aborted) {
      historyError.value = failure.message
      if (failure.status === 401) await router.replace({ name: 'login' })
    }
  } finally {
    if (!signal.aborted) historyLoading.value = false
  }
}

async function load() {
  detailController?.abort()
  historyController?.abort()
  detailController = new AbortController()
  const { signal } = detailController
  detail.value = null
  confirming.value = false
  statusError.value = ''
  statusNotice.value = ''
  status.value = ''
  loading.value = true
  error.value = ''
  try {
    const result = await readers.detail(route.params.code, signal)
    if (!signal.aborted) {
      detail.value = result
      loadHistory()
    }
  } catch (failure) {
    if (!signal.aborted) {
      error.value = failure.status === 404 ? 'Không tìm thấy độc giả.' : failure.message
      if (failure.status === 401) await router.replace({ name: 'login' })
    }
  } finally {
    if (!signal.aborted) loading.value = false
  }
}

watch(() => route.params.code, load, { immediate: true })
onUnmounted(() => {
  detailController?.abort()
  historyController?.abort()
})
</script>

<template>
  <RouterLink class="back-link" :to="{ name: 'admin-readers', query: route.query }">
    Về danh sách độc giả
  </RouterLink>
  <h1>Chi tiết độc giả</h1>
  <p v-if="loading" role="status">Đang tải thông tin…</p>
  <div v-else-if="error" class="panel">
    <p class="error" role="alert">{{ error }}</p>
    <button class="button secondary" @click="load">Thử lại</button>
  </div>
  <template v-else-if="detail">
    <section class="panel">
      <h2>{{ detail.account.HoLot }} {{ detail.account.Ten }}</h2>
      <dl class="book-facts">
        <div>
          <dt>Mã độc giả</dt>
          <dd>{{ detail.account.MaDocGia }}</dd>
        </div>
        <div>
          <dt>Tên đăng nhập</dt>
          <dd>{{ detail.account.TenDangNhap }}</dd>
        </div>
        <div>
          <dt>Điện thoại</dt>
          <dd>{{ detail.account.DienThoai }}</dd>
        </div>
        <div>
          <dt>Ngày sinh</dt>
          <dd>{{ readerBirthday(detail.account.NgaySinh) }}</dd>
        </div>
        <div>
          <dt>Địa chỉ</dt>
          <dd>{{ detail.account.DiaChi }}</dd>
        </div>
        <div>
          <dt>Trạng thái</dt>
          <dd>{{ readerStatuses[detail.account.TrangThai] }}</dd>
        </div>
        <div>
          <dt>Số sách đang mượn</dt>
          <dd>{{ detail.ThongKeMuon.TheoTrangThai.DANG_MUON }}</dd>
        </div>
        <div>
          <dt>Số lượt quá hạn</dt>
          <dd>{{ detail.ThongKeMuon.SoLuotQuaHan }}</dd>
        </div>
      </dl>
      <p v-if="statusNotice" class="success" role="status">{{ statusNotice }}</p>
      <div
        v-if="confirming"
        class="confirm-box"
        role="group"
        :aria-label="'Xác nhận ' + actionLabel.toLowerCase()"
      >
        <p v-if="isLocked">Sau khi mở khóa, độc giả có thể đăng nhập và đăng ký mượn lại.</p>
        <p v-else>
          Khi khóa, độc giả sẽ không thể đăng nhập hay đăng ký mượn mới. Nhân viên vẫn nhận trả được
          sách đang mượn.
        </p>
        <p v-if="statusError" class="error" role="alert">{{ statusError }}</p>
        <div class="action-row">
          <button
            class="button"
            :class="{ danger: !isLocked }"
            :disabled="saving"
            @click="changeStatus"
          >
            {{ saving ? 'Đang lưu…' : 'Xác nhận ' + actionLabel.toLowerCase() }}
          </button>
          <button class="button secondary" :disabled="saving" @click="confirming = false">
            Hủy
          </button>
        </div>
      </div>
      <button v-else class="button secondary" :disabled="saving" @click="openConfirmation">
        {{ actionLabel }}
      </button>
    </section>
    <section class="loan-list" aria-labelledby="reader-history-title">
      <h2 id="reader-history-title">Lịch sử mượn</h2>
      <div class="catalog-filters panel">
        <div>
          <label for="reader-history-status">Trạng thái lượt mượn</label>
          <select id="reader-history-status" v-model="status" @change="loadHistory()">
            <option value="">Tất cả trạng thái</option>
            <option v-for="(label, value) in loanStatuses" :key="value" :value="value">
              {{ label }}
            </option>
          </select>
        </div>
      </div>
      <p v-if="historyLoading" role="status">Đang tải lịch sử…</p>
      <div v-else-if="historyError">
        <p class="error" role="alert">{{ historyError }}</p>
        <button class="button secondary" @click="loadHistory()">Thử lại</button>
      </div>
      <template v-else-if="history">
        <p v-if="!history.items.length" class="loan-list">Không có lượt mượn phù hợp.</p>
        <article
          v-for="loan in history.items"
          :key="loan.MaLuotMuon"
          class="panel loan-item loan-list"
        >
          <div class="loan-heading">
            <h3>
              <RouterLink :to="{ name: 'book-detail', params: { code: loan.MaSach } }"
                >Sách {{ loan.MaSach }}</RouterLink
              >
            </h3>
            <span class="availability">{{ loanStatuses[loan.TrangThai] }}</span>
          </div>
          <p class="loan-code">{{ loan.MaLuotMuon }}</p>
          <p v-if="loan.TrangThai === 'DANG_MUON' && loan.QuaHan" class="error">Quá hạn trả sách</p>
          <dl class="book-facts">
            <div>
              <dt>Ngày đăng ký</dt>
              <dd>{{ loanDate(loan.NgayDangKy) }}</dd>
            </div>
            <div v-if="loan.NgayMuon">
              <dt>Ngày mượn</dt>
              <dd>{{ loanDate(loan.NgayMuon) }}</dd>
            </div>
            <div v-if="loan.HanTra">
              <dt>Hạn trả</dt>
              <dd>{{ loanDate(loan.HanTra) }}</dd>
            </div>
            <div v-if="loan.NgayTra">
              <dt>Ngày trả</dt>
              <dd>{{ loanDate(loan.NgayTra) }}</dd>
            </div>
          </dl>
        </article>
        <nav
          v-if="history.pagination.totalPages > 1"
          class="pagination"
          aria-label="Phân trang lịch sử mượn"
        >
          <button
            class="button secondary"
            :disabled="history.pagination.page <= 1"
            @click="loadHistory(history.pagination.page - 1)"
          >
            Trang trước
          </button>
          <span>Trang {{ history.pagination.page }} / {{ history.pagination.totalPages }}</span>
          <button
            class="button secondary"
            :disabled="history.pagination.page >= history.pagination.totalPages"
            @click="loadHistory(history.pagination.page + 1)"
          >
            Trang sau
          </button>
        </nav>
      </template>
    </section>
  </template>
</template>
