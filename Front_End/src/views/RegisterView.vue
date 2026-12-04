<script setup>
import { reactive, ref } from 'vue'
import { apiRequest } from '@/services/api'
import { registrationPayload } from '@/utils/registration'
const form = reactive({
  TenDangNhap: '',
  MatKhau: '',
  XacNhanMatKhau: '',
  HoLot: '',
  Ten: '',
  NgaySinh: '',
  Phai: '',
  DiaChi: '',
  DienThoai: '',
})
const busy = ref(false),
  error = ref(''),
  success = ref(false)
const maxDate = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' })
async function submit() {
  if (busy.value) return
  error.value = ''
  let payload
  try {
    payload = registrationPayload(form)
  } catch (failure) {
    error.value = failure.message
    return
  }
  busy.value = true
  try {
    await apiRequest('/auth/register', { method: 'POST', body: payload })
    form.MatKhau = ''
    form.XacNhanMatKhau = ''
    success.value = true
  } catch (failure) {
    error.value = failure.message
  } finally {
    busy.value = false
  }
}
</script>
<template>
  <section class="panel register-panel">
    <template v-if="success"
      ><p class="eyebrow">CHÀO MỪNG BẠN</p>
      <h1>Đăng ký thành công</h1>
      <p>Tài khoản độc giả của bạn đã sẵn sàng. Đăng nhập để bắt đầu sử dụng thư viện.</p>
      <RouterLink class="button" to="/dang-nhap">Đến trang đăng nhập</RouterLink></template
    >
    <template v-else>
      <p class="eyebrow">THAM GIA THƯ VIỆN</p>
      <h1>Tạo tài khoản độc giả</h1>
      <p class="form-intro">Lưu lịch sử đọc và đăng ký mượn những cuốn sách bạn yêu thích.</p>
      <form @submit.prevent="submit">
        <fieldset :disabled="busy" class="register-fields">
          <legend class="sr-only">Thông tin đăng ký</legend>
          <div class="field wide">
            <label for="register-username">Tên đăng nhập</label
            ><input
              id="register-username"
              v-model="form.TenDangNhap"
              name="username"
              autocomplete="username"
              required
              minlength="3"
              maxlength="30"
              aria-describedby="username-help"
            /><small id="username-help"
              >3–30 ký tự; có thể dùng tiếng Việt có dấu, số và dấu gạch dưới.</small
            >
          </div>
          <div class="field">
            <label for="register-password">Mật khẩu</label
            ><input
              id="register-password"
              v-model="form.MatKhau"
              name="password"
              type="password"
              autocomplete="new-password"
              required
              minlength="8"
              aria-describedby="password-help"
            /><small id="password-help">Ít nhất 8 ký tự; tối đa 72 byte UTF-8.</small>
          </div>
          <div class="field">
            <label for="register-confirm">Xác nhận mật khẩu</label
            ><input
              id="register-confirm"
              v-model="form.XacNhanMatKhau"
              name="password-confirm"
              type="password"
              autocomplete="new-password"
              required
              minlength="8"
            />
          </div>
          <div class="field">
            <label for="register-lastname">Họ và tên lót</label
            ><input
              id="register-lastname"
              v-model="form.HoLot"
              name="family-name"
              autocomplete="family-name"
              required
              maxlength="100"
              placeholder="Nguyễn Văn"
            />
          </div>
          <div class="field">
            <label for="register-firstname">Tên</label
            ><input
              id="register-firstname"
              v-model="form.Ten"
              name="given-name"
              autocomplete="given-name"
              required
              maxlength="100"
              placeholder="An"
            />
          </div>
          <div class="field">
            <label for="register-birthday">Ngày sinh</label
            ><input
              id="register-birthday"
              v-model="form.NgaySinh"
              name="birthday"
              type="date"
              autocomplete="bday"
              :max="maxDate"
              required
            />
          </div>
          <div class="field">
            <label for="register-gender">Giới tính</label
            ><select id="register-gender" v-model="form.Phai" required>
              <option value="" disabled>Chọn giới tính</option>
              <option value="Nam">Nam</option>
              <option value="Nu">Nữ</option>
              <option value="Khac">Khác</option>
            </select>
          </div>
          <div class="field wide">
            <label for="register-phone">Số điện thoại</label
            ><input
              id="register-phone"
              v-model="form.DienThoai"
              name="phone"
              type="tel"
              inputmode="tel"
              autocomplete="tel"
              pattern="0[0-9]{9}"
              maxlength="10"
              required
              aria-describedby="phone-help"
            /><small id="phone-help">10 chữ số, bắt đầu bằng 0.</small>
          </div>
          <div class="field wide">
            <label for="register-address">Địa chỉ</label
            ><textarea
              id="register-address"
              v-model="form.DiaChi"
              name="address"
              autocomplete="street-address"
              required
              maxlength="500"
              rows="2"
            ></textarea>
          </div>
          <p v-if="error" class="error wide" role="alert">{{ error }}</p>
          <button class="button wide" type="submit">
            {{ busy ? 'Đang tạo tài khoản…' : 'Đăng ký tài khoản' }}
          </button>
        </fieldset>
      </form>
      <p class="auth-switch">Đã có tài khoản? <RouterLink to="/dang-nhap">Đăng nhập</RouterLink></p>
    </template>
  </section>
</template>
