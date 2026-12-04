<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const { request } = useAuthStore()
const router = useRouter()
const fields = [
  { key: 'SoSachToiDaMoiLan', label: 'Số sách tối đa mỗi lần đăng ký', max: 1000 },
  { key: 'SoSachDangMuonToiDa', label: 'Tổng giới hạn mượn và đăng ký', max: 1000 },
  { key: 'SoNgayMuon', label: 'Thời hạn mượn (ngày)', max: 3650 },
  { key: 'SoNgayGiuCho', label: 'Thời gian giữ chỗ (ngày)', max: 3650 },
]
const form = ref(null)
const saved = ref(null)
const busy = ref(false)
const error = ref('')
const notice = ref('')
const changed = computed(() => fields.some(({ key }) => form.value?.[key] !== saved.value?.[key]))

async function submit(update = false) {
  if (busy.value) return
  error.value = ''
  notice.value = ''
  const body = {}
  if (update) {
    for (const { key, label, max } of fields) {
      const value = form.value[key]
      if (!Number.isInteger(value) || value < 1 || value > max) {
        error.value = label + ' phải là số nguyên từ 1 đến ' + max + '.'
        return
      }
      if (value !== saved.value[key]) body[key] = value
    }
    if (form.value.SoSachToiDaMoiLan > form.value.SoSachDangMuonToiDa) {
      error.value = 'Giới hạn mỗi lần đăng ký không được vượt tổng giới hạn mượn và đăng ký.'
      return
    }
    if (!Object.keys(body).length) return
  }
  busy.value = true
  try {
    const result = await request('/rules', update ? { method: 'PATCH', body } : undefined)
    saved.value = Object.fromEntries(fields.map(({ key }) => [key, result[key]]))
    form.value = { ...saved.value }
    if (update) notice.value = 'Đã lưu quy định mượn.'
  } catch (failure) {
    error.value = failure.message
    if (failure.status === 401) await router.replace({ name: 'login' })
  } finally {
    busy.value = false
  }
}

onMounted(() => submit())
</script>

<template>
  <h1>Quy định mượn</h1>
  <p v-if="busy && !form" role="status">Đang tải quy định…</p>
  <p v-if="error" class="error" role="alert">{{ error }}</p>
  <button v-if="error && !form" class="button secondary" @click="submit()">Thử lại</button>
  <p v-if="notice" class="success" role="status">{{ notice }}</p>
  <form v-if="form" class="panel book-editor" @submit.prevent="submit(true)">
    <p>Thời hạn mượn tính từ lúc giao sách. Thời gian giữ chỗ tính từ lúc duyệt yêu cầu.</p>
    <fieldset class="register-fields" :disabled="busy">
      <legend class="sr-only">Giới hạn và thời hạn mượn</legend>
      <div v-for="{ key, label, max } in fields" :key="key" class="field">
        <label :for="key">{{ label }}</label>
        <input
          :id="key"
          v-model.number="form[key]"
          type="number"
          min="1"
          :max="max"
          step="1"
          required
        />
      </div>
    </fieldset>
    <div class="action-row">
      <button class="button" :disabled="busy || !changed">
        {{ busy ? 'Đang lưu…' : 'Lưu quy định' }}
      </button>
      <button
        class="button secondary"
        type="button"
        :disabled="busy || !changed"
        @click="form = { ...saved }"
      >
        Đặt lại
      </button>
    </div>
  </form>
</template>
