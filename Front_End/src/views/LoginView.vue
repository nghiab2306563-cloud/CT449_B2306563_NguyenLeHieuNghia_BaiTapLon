<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
const auth = useAuthStore()
const router = useRouter()
const username = ref('')
const password = ref('')
const error = ref('')
const busy = ref(false)
async function submit() {
  busy.value = true
  error.value = ''
  try {
    await auth.login({ TenDangNhap: username.value, MatKhau: password.value })
    password.value = ''
    await router.push(auth.isStaff ? (auth.isManager ? '/quan-ly' : '/quan-ly/sach') : '/')
  } catch (failure) {
    error.value = failure.message
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <section class="panel login-panel">
    <p class="eyebrow">TÀI KHOẢN THƯ VIỆN</p>
    <h1>Chào mừng trở lại</h1>
    <form @submit.prevent="submit">
      <label for="username">Tên đăng nhập</label>
      <input
        id="username"
        v-model="username"
        name="username"
        autocomplete="username"
        required
        maxlength="30"
        :disabled="busy"
      />
      <label for="password">Mật khẩu</label>
      <input
        id="password"
        v-model="password"
        name="password"
        type="password"
        autocomplete="current-password"
        required
        :disabled="busy"
      />
      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <RouterLink class="forgot-link" to="/quen-mat-khau">Quên mật khẩu?</RouterLink>
      <button class="button" :disabled="busy">{{ busy ? 'Đang đăng nhập…' : 'Đăng nhập' }}</button>
    </form>
    <p class="auth-switch">Chưa có tài khoản? <RouterLink to="/dang-ky">Đăng ký</RouterLink></p>
  </section>
</template>
