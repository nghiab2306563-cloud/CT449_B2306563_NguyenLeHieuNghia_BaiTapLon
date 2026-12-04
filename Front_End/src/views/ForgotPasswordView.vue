<script setup>
import { ref } from 'vue'
import { apiRequest } from '@/services/api'
import { useAuthStore } from '@/stores/auth'
const auth = useAuthStore()
const username = ref(''),
  phone = ref(''),
  password = ref(''),
  confirmation = ref(''),
  token = ref(''),
  step = ref(1),
  busy = ref(false),
  error = ref('')
let expiresAt = 0
function restart() {
  token.value = ''
  password.value = ''
  confirmation.value = ''
  error.value = ''
  step.value = 1
}
async function identify() {
  if (busy.value) return
  busy.value = true
  error.value = ''
  try {
    const result = await apiRequest('/auth/forgot-password', {
      method: 'POST',
      body: { TenDangNhap: username.value.trim(), DienThoai: phone.value.trim() },
    })
    token.value = result.resetToken
    expiresAt = Date.now() + result.expiresIn * 1000
    step.value = 2
  } catch (failure) {
    error.value = failure.message
  } finally {
    busy.value = false
  }
}
async function reset() {
  if (busy.value) return
  error.value = ''
  if (Date.now() >= expiresAt) {
    restart()
    error.value = 'Bước đối chiếu đã hết hạn. Bạn vui lòng nhập lại thông tin.'
    return
  }
  if (password.value.length < 8 || new TextEncoder().encode(password.value).length > 72) {
    error.value = 'Mật khẩu cần ít nhất 8 ký tự và không quá 72 byte UTF-8.'
    return
  }
  if (password.value !== confirmation.value) {
    error.value = 'Xác nhận mật khẩu chưa khớp.'
    return
  }
  busy.value = true
  try {
    await apiRequest('/auth/reset-password', {
      method: 'POST',
      body: {
        resetToken: token.value,
        MatKhauMoi: password.value,
        XacNhanMatKhau: confirmation.value,
      },
    })
    token.value = ''
    password.value = ''
    confirmation.value = ''
    auth.logout()
    step.value = 3
  } catch (failure) {
    error.value = failure.message
  } finally {
    busy.value = false
  }
}
</script>
<template>
  <section class="panel login-panel">
    <p class="eyebrow">TÀI KHOẢN ĐỘC GIẢ</p>
    <template v-if="step === 1"
      ><h1>Quên mật khẩu?</h1>
      <p>Nhập tên đăng nhập và số điện thoại bạn đã đăng ký.</p>
      <form @submit.prevent="identify">
        <label for="reset-username">Tên đăng nhập</label
        ><input
          id="reset-username"
          v-model="username"
          name="username"
          autocomplete="username"
          required
          minlength="3"
          maxlength="30"
          :disabled="busy"
        />
        <label for="reset-phone">Số điện thoại đã đăng ký</label
        ><input
          id="reset-phone"
          v-model="phone"
          name="phone"
          type="tel"
          inputmode="tel"
          autocomplete="tel"
          pattern="0[0-9]{9}"
          maxlength="10"
          required
          :disabled="busy"
        />
        <p v-if="error" class="error" role="alert">{{ error }}</p>
        <button class="button" :disabled="busy">{{ busy ? 'Đang kiểm tra…' : 'Tiếp tục' }}</button>
      </form>
    </template>
    <template v-else-if="step === 2"
      ><h1>Đặt mật khẩu mới</h1>
      <p>
        Thông tin tài khoản đã khớp. Nhập mật khẩu mới cho tài khoản <strong>{{ username }}</strong
        >.
      </p>
      <form @submit.prevent="reset">
        <label for="reset-password">Mật khẩu mới</label
        ><input
          id="reset-password"
          v-model="password"
          type="password"
          autocomplete="new-password"
          required
          minlength="8"
          :disabled="busy"
          aria-describedby="reset-help"
        /><small id="reset-help">Ít nhất 8 ký tự; không dùng lại mật khẩu cũ.</small>
        <label for="reset-confirm">Xác nhận mật khẩu mới</label
        ><input
          id="reset-confirm"
          v-model="confirmation"
          type="password"
          autocomplete="new-password"
          required
          minlength="8"
          :disabled="busy"
        />
        <p v-if="error" class="error" role="alert">{{ error }}</p>
        <button class="button" :disabled="busy">
          {{ busy ? 'Đang lưu…' : 'Lưu mật khẩu mới' }}</button
        ><button class="button secondary" type="button" :disabled="busy" @click="restart">
          Nhập lại thông tin tài khoản
        </button>
      </form>
    </template>
    <template v-else
      ><h1>Đã đặt lại mật khẩu</h1>
      <p role="status">
        Bạn có thể đăng nhập bằng mật khẩu mới. Các phiên đăng nhập cũ đã hết hiệu lực.
      </p></template
    >
    <p class="auth-switch"><RouterLink to="/dang-nhap">Quay lại đăng nhập</RouterLink></p>
  </section>
</template>
