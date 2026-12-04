<script setup>
import { computed, onMounted, ref } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { useLoanSelection } from '@/stores/loanSelection'
import { loanAPI } from '@/services/loans'

const auth = useAuthStore()
const emit = defineEmits(['submitted'])
const selection = useLoanSelection()
const api = loanAPI(auth.request)
const busy = computed(() => selection.submitting)
const error = ref('')
const sent = ref(0)
const limit = ref(null)
const allowed = computed(() => Math.min(limit.value ?? 100, 100))

async function loadLimit() {
  try {
    const result = await auth.request('/rules/borrowing-limit')
    limit.value = result.SoSachToiDaMoiLan
  } catch {
    // The loan API still validates the rule when the reader submits.
  }
}
onMounted(loadLimit)

async function submit() {
  if (busy.value || !selection.books.length || selection.books.length > allowed.value) return
  const codes = selection.books.map((book) => book.MaSach)
  selection.submitting = true
  error.value = ''
  try {
    await api.create(codes)
    selection.remove(codes)
    sent.value = codes.length
    emit('submitted')
  } catch (failure) {
    error.value = failure.message
    loadLimit()
  } finally {
    selection.submitting = false
  }
}
</script>

<template>
  <p v-if="sent" class="success" role="status">
    Đã gửi yêu cầu mượn {{ sent }} quyển. Yêu cầu đang chờ duyệt.
  </p>
  <p v-if="error" class="error" role="alert">{{ error }}</p>
  <section v-if="selection.books.length" class="panel book-editor" aria-labelledby="selection-title">
    <h2 id="selection-title">Sách đã chọn</h2>
    <p>{{ selection.books.length }} đầu sách, mỗi đầu sách 1 quyển.</p>
    <p v-if="limit !== null">Bạn có thể gửi tối đa {{ allowed }} đầu sách mỗi lần.</p>
    <p v-if="selection.books.length > allowed" class="error" role="alert">
      Hãy bỏ bớt sách để còn tối đa {{ allowed }} đầu sách.
    </p>
    <ul class="selection-list">
      <li v-for="book in selection.books" :key="book.MaSach">
        <RouterLink :to="{ name: 'book-detail', params: { code: book.MaSach } }">{{
          book.TenSach
        }}</RouterLink>
        <button
          class="button secondary"
          :disabled="busy"
          :aria-label="'Bỏ chọn ' + book.TenSach"
          @click="selection.remove([book.MaSach])"
        >
          Bỏ chọn
        </button>
      </li>
    </ul>
    <div class="action-row">
      <button class="button" :disabled="busy || selection.books.length > allowed" @click="submit">
        {{ busy ? 'Đang gửi…' : 'Gửi yêu cầu mượn' }}
      </button>
      <RouterLink class="button secondary" :to="{ name: 'home' }">Chọn thêm sách</RouterLink>
    </div>
  </section>
</template>

<style scoped>
.selection-list {
  list-style: none;
  padding: 0;
}
.selection-list li {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding-block: 0.75rem;
  border-top: 1px solid #dce6e2;
}
.selection-list a {
  overflow-wrap: anywhere;
  text-decoration: underline;
}
.selection-list button {
  flex-shrink: 0;
}
</style>
