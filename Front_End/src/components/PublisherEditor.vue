<script setup>
import { onMounted, reactive, ref } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { publisherAPI } from '@/services/publishers'
const emit = defineEmits(['saved', 'cancel'])
const api = publisherAPI(useAuthStore().request)
const form = reactive({ MaNXB: '', TenNXB: '', DiaChi: '' })
const busy = ref(false),
  error = ref(''),
  firstInput = ref(null)
async function save() {
  if (busy.value) return
  busy.value = true
  error.value = ''
  try {
    emit('saved', await api.create(form))
  } catch (failure) {
    error.value = failure.message
  } finally {
    busy.value = false
  }
}
onMounted(() => firstInput.value?.focus())
</script>
<template>
  <section class="publisher-editor confirm-box" aria-labelledby="publisher-editor-title">
    <h3 id="publisher-editor-title">Thêm nhà xuất bản</h3>
    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <form @submit.prevent="save">
      <fieldset class="register-fields" :disabled="busy">
        <legend class="sr-only">Thông tin nhà xuất bản</legend>
        <div class="field">
          <label for="new-publisher-code">Mã nhà xuất bản *</label
          ><input
            id="new-publisher-code"
            ref="firstInput"
            v-model="form.MaNXB"
            required
            maxlength="500"
          />
        </div>
        <div class="field">
          <label for="new-publisher-name">Tên nhà xuất bản *</label
          ><input id="new-publisher-name" v-model="form.TenNXB" required maxlength="500" />
        </div>
        <div class="field wide">
          <label for="new-publisher-address">Địa chỉ *</label
          ><input id="new-publisher-address" v-model="form.DiaChi" required maxlength="500" />
        </div>
      </fieldset>
      <div class="action-row">
        <button class="button" :disabled="busy">
          {{ busy ? 'Đang lưu…' : 'Lưu nhà xuất bản' }}</button
        ><button class="button secondary" type="button" :disabled="busy" @click="emit('cancel')">
          Hủy thêm nhà xuất bản
        </button>
      </div>
    </form>
  </section>
</template>
