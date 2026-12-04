<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { loanDate } from '@/services/loans'

const { request } = useAuthStore()
const router = useRouter()
const stats = ref(null)
const loading = ref(false)
const error = ref('')
let controller

async function load() {
  controller?.abort()
  controller = new AbortController()
  const { signal } = controller
  loading.value = true
  error.value = ''
  try {
    const result = await request('/statistics', { signal })
    if (!signal.aborted) stats.value = result
  } catch (failure) {
    if (!signal.aborted) {
      error.value = failure.message
      if (failure.status === 401) await router.replace({ name: 'login' })
    }
  } finally {
    if (!signal.aborted) loading.value = false
  }
}

const peak = computed(() =>
  Math.max(
    1,
    ...(stats.value?.MuonTraTheoKy || []).flatMap((day) => [day.SoLuotMuon, day.SoLuotTra]),
  ),
)
const barHeight = (value) => (value / peak.value) * 100 + '%'
const shortDate = (date) => date.slice(5).split('-').reverse().join('/')

onMounted(load)
onUnmounted(() => controller?.abort())
</script>

<template>
  <div class="overview-heading">
    <div>
      <h1>Tổng quan thư viện</h1>
      <p v-if="stats" class="book-meta">Cập nhật lúc {{ loanDate(stats.ThoiDiemThongKe) }}</p>
    </div>
    <button class="button secondary" :disabled="loading" @click="load">Làm mới</button>
  </div>
  <p v-if="loading" role="status">Đang tải số liệu…</p>
  <p v-if="error" class="error" role="alert">{{ error }}</p>
  <template v-if="stats">
    <section aria-labelledby="work-title">
      <h2 id="work-title">Việc cần xử lý</h2>
      <div class="work-grid">
        <article class="panel work-card">
          <div>
            <h3>Yêu cầu chờ duyệt</h3>
            <strong>{{ stats.HienTai.LuotMuonTheoTrangThai.CHO_DUYET }}</strong>
          </div>
          <RouterLink
            class="button"
            :to="{ path: '/quan-ly/muon-tra', query: { status: 'CHO_DUYET' } }"
            >Xem yêu cầu</RouterLink
          >
        </article>
        <article class="panel work-card overdue">
          <div>
            <h3>Lượt quá hạn</h3>
            <strong>{{ stats.HienTai.SoLuotQuaHan }}</strong>
          </div>
          <RouterLink
            class="button secondary"
            :to="{ path: '/quan-ly/muon-tra', query: { status: 'DANG_MUON' } }"
            >Xem sách đang mượn</RouterLink
          >
        </article>
      </div>
    </section>

    <div class="overview-grid">
      <section class="panel" aria-labelledby="trend-title">
        <h2 id="trend-title">Mượn và trả trong 30 ngày</h2>
        <p class="book-meta">{{ shortDate(stats.BoLoc.from) }} – {{ shortDate(stats.BoLoc.to) }}</p>
        <div class="trend-legend">
          <span
            ><i class="borrowed"></i> Giao sách
            <strong>{{ stats.TrongKy.SoLuotGiaoSach }}</strong></span
          >
          <span
            ><i class="returned"></i> Nhận trả
            <strong>{{ stats.TrongKy.SoLuotNhanTra }}</strong></span
          >
        </div>
        <template v-if="stats.TrongKy.SoLuotGiaoSach || stats.TrongKy.SoLuotNhanTra">
          <div class="trend-bars" aria-hidden="true">
            <div
              v-for="day in stats.MuonTraTheoKy"
              :key="day.Ky"
              class="trend-day"
              :title="shortDate(day.Ky) + ' · Giao ' + day.SoLuotMuon + ' · Trả ' + day.SoLuotTra"
            >
              <div class="borrowed" :style="{ height: barHeight(day.SoLuotMuon) }"></div>
              <div class="returned" :style="{ height: barHeight(day.SoLuotTra) }"></div>
            </div>
          </div>
          <div class="trend-axis">
            <span>{{ shortDate(stats.BoLoc.from) }}</span
            ><span>{{ shortDate(stats.BoLoc.to) }}</span>
          </div>
          <details class="trend-data">
            <summary>Xem số liệu theo ngày</summary>
            <table>
              <thead>
                <tr>
                  <th scope="col">Ngày</th>
                  <th scope="col">Giao sách</th>
                  <th scope="col">Nhận trả</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="day in stats.MuonTraTheoKy" :key="day.Ky">
                  <th scope="row">{{ shortDate(day.Ky) }}</th>
                  <td>{{ day.SoLuotMuon }}</td>
                  <td>{{ day.SoLuotTra }}</td>
                </tr>
              </tbody>
            </table>
          </details>
        </template>
        <p v-else class="overview-empty">Chưa có lượt giao hoặc nhận trả trong kỳ.</p>
      </section>
      <section class="panel" aria-labelledby="popular-title">
        <h2 id="popular-title">Sách được mượn nhiều</h2>
        <p v-if="!stats.SachMuonNhieu.length" class="overview-empty">
          Chưa có sách được giao trong kỳ.
        </p>
        <ul v-else class="popular-list">
          <li v-for="book in stats.SachMuonNhieu" :key="book.MaSach">
            <RouterLink :to="{ path: '/quan-ly/sach', query: { q: book.MaSach } }">{{
              book.TenSach || book.MaSach
            }}</RouterLink>
            <span>{{ book.SoLuotMuon }} lượt</span>
          </li>
        </ul>
      </section>
    </div>
    <section aria-labelledby="snapshot-title">
      <h2 id="snapshot-title">Tình hình thư viện</h2>
      <dl class="panel snapshot">
        <div>
          <dt>Đầu sách</dt>
          <dd>{{ stats.HienTai.TongDauSach }}</dd>
        </div>
        <div>
          <dt>Quyển có thể mượn</dt>
          <dd>{{ stats.HienTai.SoQuyenCoTheMuon }}</dd>
        </div>
        <div>
          <dt>Lượt đang mượn</dt>
          <dd>{{ stats.HienTai.LuotMuonTheoTrangThai.DANG_MUON }}</dd>
        </div>
        <div>
          <dt>Độc giả</dt>
          <dd>{{ stats.HienTai.TongDocGia }}</dd>
        </div>
      </dl>
    </section>
  </template>
</template>

<style scoped>
.overview-heading,
.work-card,
.trend-axis,
.popular-list li {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}
.overview-heading {
  margin-bottom: 2rem;
  flex-wrap: wrap;
}
.overview-heading h1 {
  margin-bottom: 0.4rem;
}
.work-grid,
.overview-grid,
.snapshot {
  display: grid;
  gap: 1rem;
}
.work-grid {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}
.overview-grid {
  grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
  margin: 1.5rem 0 2rem;
  align-items: start;
}
.work-card {
  background: var(--parchment);
  flex-wrap: wrap;
}
.work-card.overdue {
  background: #faf1e6;
  border-color: #ecdccb;
}
.work-card h3 {
  font-size: 1rem;
  margin: 0;
}
.work-card strong {
  font-size: 2.5rem;
  line-height: 1.25;
}
.overdue strong {
  color: #8b4a20;
}
.trend-legend {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem 1.25rem;
  font-size: 0.9rem;
}
.trend-legend i {
  display: inline-block;
  width: 0.65rem;
  height: 0.65rem;
  border-radius: 2px;
}
.borrowed {
  background: var(--moss);
}
.returned {
  background: var(--clay);
}
.trend-bars {
  display: flex;
  gap: 2px;
  height: 9rem;
  border-bottom: 1px solid var(--line);
  margin-top: 1rem;
}
.trend-day {
  flex: 1;
  display: flex;
  align-items: end;
  gap: 1px;
}
.trend-day > div {
  flex: 1;
  border-radius: 2px 2px 0 0;
}
.trend-axis,
.trend-data,
.popular-list span,
.overview-empty {
  color: var(--muted);
  font-size: 0.9rem;
}
.trend-data,
.overview-empty {
  margin-top: 1rem;
}
.trend-data summary {
  cursor: pointer;
}
.trend-data table {
  width: 100%;
  text-align: left;
}
.popular-list {
  padding: 0;
  margin: 0;
}
.popular-list li {
  padding: 0.65rem 0;
  border-top: 1px solid var(--line);
}
.popular-list a {
  text-decoration: underline;
  overflow-wrap: anywhere;
}
.popular-list span {
  white-space: nowrap;
}
.snapshot {
  grid-template-columns: repeat(4, minmax(0, 1fr));
}
.snapshot dd {
  margin: 0;
  font-size: 1.55rem;
  font-weight: 600;
}
@media (max-width: 760px) {
  .work-grid,
  .overview-grid {
    grid-template-columns: 1fr;
  }
  .snapshot {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
