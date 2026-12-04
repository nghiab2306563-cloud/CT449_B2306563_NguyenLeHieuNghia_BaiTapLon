<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { readerBirthday } from '@/services/readers'

const auth = useAuthStore()
const router = useRouter()
const account = ref(null)
const draft = ref(null)
const busy = ref(false)
const error = ref('')
const notice = ref('')
const controller = new AbortController()
const fields = [
  { key: 'HoLot', label: 'Họ lót', max: 100 },
  { key: 'Ten', label: 'Tên', max: 100 },
  { key: 'NgaySinh', label: 'Ngày sinh', type: 'date' },
  { key: 'Phai', label: 'Giới tính' },
  { key: 'DienThoai', label: 'Số điện thoại', type: 'tel', max: 10 },
  { key: 'DiaChi', label: 'Địa chỉ', max: 500 },
]
const genders = { Nam: 'Nam', Nu: 'Nữ', Khac: 'Khác' }
const values = computed(() =>
  Object.fromEntries(
    fields.map(({ key }) => [
      key,
      key === 'NgaySinh' ? (account.value?.[key] || '').slice(0, 10) : account.value?.[key] || '',
    ]),
  ),
)

async function run(save = false) {
  if (busy.value) return
  error.value = ''
  notice.value = ''
  const options = { signal: controller.signal }
  if (save) {
    options.method = 'PATCH'
    options.body = Object.fromEntries(
      Object.entries(draft.value)
        .map(([key, value]) => [key, value.trim()])
        .filter(([key, value]) => value !== values.value[key]),
    )
    if (!Object.keys(options.body).length) {
      draft.value = null
      return
    }
    if (Object.values(options.body).some((value) => !value)) {
      error.value = 'Vui lòng điền đầy đủ thông tin.'
      return
    }
  }
  busy.value = true
  try {
    const result = await auth.request('/profile', options)
    account.value = result.account
    auth.account = result.account
    if (save) {
      draft.value = null
      notice.value = 'Đã lưu thông tin cá nhân.'
    }
  } catch (failure) {
    if (controller.signal.aborted) return
    error.value = failure.message
    if (failure.status === 401) await router.replace({ name: 'login' })
  } finally {
    busy.value = false
  }
}

function edit() {
  draft.value = { ...values.value }
  notice.value = ''
  error.value = ''
}

function cancel() {
  draft.value = null
  error.value = ''
}

onMounted(() => run())
onUnmounted(() => controller.abort())
</script>

<template>
  <div class="profile-page">
    <h1>Tài khoản của tôi</h1>
    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <p v-if="notice" class="success" role="status">{{ notice }}</p>
    <p v-if="busy && !account" role="status">Đang tải hồ sơ…</p>
    <button v-if="error && !account" class="button secondary" @click="run()">Thử lại</button>
    <section
      v-if="account"
      class="panel book-editor reader-profile"
      aria-labelledby="profile-title"
    >
      <div class="profile-heading">
        <h2 id="profile-title">Thông tin cá nhân</h2>
        <button v-if="!draft" class="button secondary" @click="edit">Chỉnh sửa</button>
      </div>
      <dl class="book-facts">
        <div>
          <dt>Tên đăng nhập</dt>
          <dd>{{ account.TenDangNhap }}</dd>
        </div>
        <template v-if="!draft">
          <div>
            <dt>Họ và tên</dt>
            <dd>{{ [values.HoLot, values.Ten].filter(Boolean).join(' ') || '—' }}</dd>
          </div>
          <div v-for="{ key, label } in fields.slice(2)" :key="key">
            <dt>{{ label }}</dt>
            <dd>
              {{
                key === 'NgaySinh'
                  ? readerBirthday(values[key])
                  : key === 'Phai'
                    ? genders[values[key]] || '—'
                    : values[key] || '—'
              }}
            </dd>
          </div>
        </template>
      </dl>
      <form v-if="draft" @submit.prevent="run(true)">
        <fieldset class="register-fields" :disabled="busy">
          <legend class="sr-only">Chỉnh sửa hồ sơ</legend>
          <div v-for="{ key, label, type, max } in fields" :key="key" class="field">
            <label :for="'profile-' + key">{{ label }}</label>
            <select v-if="key === 'Phai'" :id="'profile-' + key" v-model="draft[key]" required>
              <option value="" disabled>Chọn giới tính</option>
              <option v-for="(name, value) in genders" :key="value" :value="value">
                {{ name }}
              </option>
            </select>
            <input
              v-else
              :id="'profile-' + key"
              v-model.trim="draft[key]"
              :type="type || 'text'"
              :maxlength="max"
              :pattern="key === 'DienThoai' ? '0[0-9]{9}' : undefined"
              required
            />
          </div>
        </fieldset>
        <div class="action-row">
          <button class="button" :disabled="busy">
            {{ busy ? 'Đang lưu…' : 'Lưu thông tin' }}
          </button>
          <button class="button secondary" type="button" :disabled="busy" @click="cancel">
            Hủy
          </button>
        </div>
      </form>
    </section>
  </div>
</template>

<style scoped>
.profile-page {
  max-width: 42rem;
  margin-inline: auto;
}

.profile-page h1 {
  font-size: clamp(1.85rem, 4vw, 2.65rem);
  margin-bottom: 1.4rem;
}

.profile-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 0.75rem;
}

.profile-heading h2 {
  margin: 0;
}

.reader-profile .book-facts,
.reader-profile .register-fields {
  grid-template-columns: minmax(0, 1fr);
}

.reader-profile .book-facts {
  gap: 0;
  margin-bottom: 0;
}

.book-facts > div {
  display: grid;
  grid-template-columns: minmax(7rem, 11rem) minmax(0, 1fr);
  align-items: baseline;
  gap: 0.75rem;
  border-top: 1px solid #dce6e2;
  padding-block: 0.7rem;
}

.book-facts dd {
  font-weight: 500;
}

@media (max-width: 420px) {
  .book-facts > div {
    grid-template-columns: minmax(0, 1fr);
    gap: 0.15rem;
  }
}
</style>
