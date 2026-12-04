<script setup>
import { onUnmounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { getBook, getPublisher } from '@/services/catalog'
import BookCover from '@/components/BookCover.vue'
import { useAuthStore } from '@/stores/auth'
import { useLoanSelection } from '@/stores/loanSelection'
const auth = useAuthStore()
const selection = useLoanSelection()
const route = useRoute(),
  book = ref(null),
  publisher = ref(''),
  loading = ref(true),
  error = ref(''),
  notFound = ref(false)
let controller
async function load() {
  controller?.abort()
  controller = new AbortController()
  const current = controller
  loading.value = true
  error.value = ''
  book.value = null
  publisher.value = ''
  notFound.value = false
  try {
    const data = await getBook(route.params.code, current.signal)
    if (current.signal.aborted) return
    book.value = data
    document.title = `${data.TenSach} · Library System`
    try {
      const info = await getPublisher(data.MaNXB, current.signal)
      if (!current.signal.aborted) publisher.value = info.TenNXB
    } catch {
      /* Fall back to publisher code. */
    }
  } catch (failure) {
    if (!current.signal.aborted) {
      error.value = failure.message
      notFound.value = failure.status === 404
    }
  } finally {
    if (!current.signal.aborted) loading.value = false
  }
}
watch(() => route.params.code, load, { immediate: true })
onUnmounted(() => controller?.abort())
</script>
<template>
  <RouterLink class="back-link" :to="{ name: 'home', query: route.query }"
    >Về danh mục sách</RouterLink
  >
  <div v-if="loading" class="panel" role="status">Đang tải thông tin sách…</div>
  <section v-else-if="error" class="panel">
    <h1>{{ notFound ? 'Không tìm thấy sách' : 'Chưa tải được sách' }}</h1>
    <p class="error" role="alert">{{ error }}</p>
    <button v-if="!notFound" class="button secondary" @click="load">Thử lại</button>
  </section>
  <article v-else-if="book" class="book-detail panel">
    <BookCover :src="book.AnhBia" :title="book.TenSach" />
    <div>
      <h1>{{ book.TenSach }}</h1>
      <p class="detail-author">{{ book['NguonGoc/TacGia'] || 'Chưa có thông tin tác giả' }}</p>
      <span class="availability" :class="{ unavailable: book.TinhTrang !== 'CO_SAN' }">{{
        book.TinhTrang === 'CO_SAN' ? 'Có sẵn' : 'Không có sẵn'
      }}</span>
      <p class="stock-note">
        {{
          book.TrangThai === 'NGUNG_CHO_MUON'
            ? 'Đầu sách đang tạm ngừng cho mượn.'
            : `Còn ${book.SoQuyenKhaDung} quyển có thể mượn.`
        }}
      </p>
      <dl class="book-facts">
        <div v-if="book.TheLoai">
          <dt>Thể loại</dt>
          <dd>{{ book.TheLoai }}</dd>
        </div>
        <div>
          <dt>Nhà xuất bản</dt>
          <dd>{{ publisher || book.MaNXB }}</dd>
        </div>
        <div>
          <dt>Năm xuất bản</dt>
          <dd>{{ book.NamXuatBan }}</dd>
        </div>
        <div>
          <dt>Tổng số quyển</dt>
          <dd>{{ book.SoQuyen }}</dd>
        </div>
        <div>
          <dt>Đơn giá sách</dt>
          <dd>
            {{
              new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(
                book.DonGia,
              )
            }}
          </dd>
        </div>
      </dl>
      <section class="book-description">
        <h2>Giới thiệu sách</h2>
        <p>{{ book.MoTa || 'Chưa có mô tả cho đầu sách này.' }}</p>
      </section>
      <section class="loan-actions" aria-label="Đăng ký mượn sách">
        <template v-if="auth.type === 'DOC_GIA'">
          <div class="action-row">
            <button
              class="button"
              :disabled="
                book.TinhTrang !== 'CO_SAN' ||
                selection.books.some((item) => item.MaSach === book.MaSach)
              "
              @click="selection.add(book)"
            >
              {{
                selection.books.some((item) => item.MaSach === book.MaSach)
                  ? 'Đã chọn'
                  : book.TinhTrang === 'CO_SAN'
                    ? 'Chọn mượn'
                    : 'Hiện không thể mượn'
              }}
            </button>
          </div>
        </template>
        <template v-else-if="!auth.account"
          ><p>Đăng nhập tài khoản để đăng ký mượn sách.</p>
          <RouterLink class="button" to="/dang-nhap">Đăng nhập</RouterLink></template
        >
        <p v-else>Tài khoản nhân viên không dùng để đăng ký mượn sách.</p>
      </section>
    </div>
  </article>
</template>
