<script setup>
import { onMounted, ref } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { bookActionLabels, bookActionsAPI } from '@/services/bookActions'
const props = defineProps({
  book: { type: Object, required: true },
  action: { type: String, required: true },
})
const emit = defineEmits(['close', 'saved'])
const api = bookActionsAPI(useAuthStore().request)
const busy = ref(false),
  error = ref(''),
  dialog = ref(null)
function cancel(event) {
  event?.preventDefault()
  if (!busy.value) emit('close')
}
async function confirm() {
  if (busy.value) return
  busy.value = true
  error.value = ''
  try {
    await api.act(props.book.MaSach, props.action)
    emit('saved', `Đã ${bookActionLabels[props.action].toLowerCase()} “${props.book.TenSach}”.`)
  } catch (failure) {
    error.value =
      props.action === 'delete' && failure.status === 409
        ? 'Sách đã có lịch sử mượn nên không thể xóa. Bạn có thể chọn Ngừng cho mượn.'
        : failure.message
  } finally {
    busy.value = false
  }
}
onMounted(() => dialog.value.showModal())
</script>
<template>
  <dialog
    ref="dialog"
    class="panel book-action-dialog"
    aria-labelledby="book-action-title"
    aria-describedby="book-action-description"
    @cancel="cancel"
  >
    <h2 id="book-action-title">{{ bookActionLabels[action] }}</h2>
    <p>
      <strong>{{ book.TenSach }}</strong> · {{ book.MaSach }}
    </p>
    <p v-if="action === 'disable'" id="book-action-description">
      Ngừng nhận yêu cầu mượn mới và giao sách cho đầu sách này. Sách đang mượn vẫn được nhận trả;
      các lượt mượn và giữ chỗ hiện có được giữ lại.
    </p>
    <p v-else-if="action === 'enable'" id="book-action-description">
      Cho phép mượn lại đầu sách này. Độc giả chỉ đăng ký được khi còn quyển có thể mượn.
    </p>
    <p v-else id="book-action-description">
      Bạn có muốn xóa sách này khỏi danh mục? Thao tác này không thể hoàn tác.
    </p>
    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <div class="action-row">
      <button class="button secondary" autofocus :disabled="busy" @click="cancel">Hủy</button>
      <button
        class="button"
        :class="{ danger: action === 'delete' }"
        :disabled="busy"
        @click="confirm"
      >
        {{ busy ? 'Đang xử lý…' : `Xác nhận ${bookActionLabels[action].toLowerCase()}` }}
      </button>
    </div>
  </dialog>
</template>

<style scoped>
.book-action-dialog {
  width: min(30rem, calc(100% - 2rem));
  color: inherit;
}
.book-action-dialog::backdrop {
  background: rgb(14 29 24 / 55%);
}
.book-action-dialog .action-row {
  justify-content: flex-end;
}
</style>
