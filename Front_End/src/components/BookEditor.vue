<script setup>
import { nextTick, onMounted, onUnmounted, reactive, ref } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { bookEditorAPI, validateCover } from '@/services/bookEditor'
import BookCover from './BookCover.vue'
import { bookGenres } from '@/utils/bookGenres'
import PublisherEditor from './PublisherEditor.vue'
const props = defineProps({
  book: { type: Object, default: null },
  publishers: { type: Array, required: true },
})
const emit = defineEmits(['close', 'saved', 'publisher-created'])
const addingPublisher = ref(false),
  publisherNotice = ref(''),
  publisherSelect = ref(null)
async function finishPublisher(publisher) {
  emit('publisher-created', publisher)
  form.MaNXB = publisher.MaNXB
  publisherNotice.value = `Đã thêm và chọn “${publisher.TenNXB}”.`
  await closePublisher()
}
async function closePublisher() {
  addingPublisher.value = false
  await nextTick()
  publisherSelect.value?.focus()
}
function openPublisher() {
  addingPublisher.value = true
  publisherNotice.value = ''
}
const api = bookEditorAPI(useAuthStore().request)
const heading = ref(null),
  coverInput = ref(null)
const form = reactive({
  MaSach: '',
  TenSach: '',
  DonGia: '',
  SoQuyen: 0,
  NamXuatBan: new Date().getFullYear(),
  MaNXB: '',
  'NguonGoc/TacGia': '',
  MoTa: '',
  TheLoai: '',
  TrangThai: 'CHO_MUON',
  ...props.book,
})
const savedStatus = ref(form.TrangThai)
const savedCode = ref(props.book?.MaSach || ''),
  busy = ref(false),
  error = ref(''),
  partial = ref(false),
  file = ref(null),
  preview = ref('')
let objectURL = ''
function clearPreview() {
  if (objectURL) URL.revokeObjectURL(objectURL)
  objectURL = ''
  preview.value = ''
}
function discardCover() {
  clearPreview()
  file.value = null
  if (coverInput.value) coverInput.value.value = ''
}
function choose(event) {
  clearPreview()
  file.value = null
  error.value = ''
  const selected = event.target.files?.[0]
  try {
    validateCover(selected)
    if (selected) {
      file.value = selected
      objectURL = URL.createObjectURL(selected)
      preview.value = objectURL
    }
  } catch (failure) {
    error.value = failure.message
    event.target.value = ''
  }
}
async function save() {
  if (busy.value || addingPublisher.value) return
  busy.value = true
  error.value = ''
  partial.value = false
  let metadataSaved = false
  try {
    validateCover(file.value)
    const status = form.TrangThai !== savedStatus.value ? form.TrangThai : undefined
    const result = await api.save(form, savedCode.value, status)
    savedCode.value = result.MaSach
    savedStatus.value = result.TrangThai
    form.TrangThai = result.TrangThai
    metadataSaved = true
    if (file.value) await api.upload(savedCode.value, file.value)
    emit('saved', { done: true, message: `Đã lưu sách “${result.TenSach}”.` })
  } catch (failure) {
    partial.value = metadataSaved
    error.value = metadataSaved
      ? `Thông tin sách đã lưu, nhưng ảnh bìa chưa tải lên: ${failure.message} Bạn có thể chọn ảnh khác rồi lưu lại; hệ thống không tạo thêm sách.`
      : failure.message
    if (metadataSaved)
      emit('saved', { done: false, message: 'Đã lưu thông tin sách. Ảnh bìa chưa cập nhật.' })
  } finally {
    busy.value = false
  }
}
onUnmounted(clearPreview)
onMounted(() => heading.value?.focus())
</script>
<template>
  <section class="panel book-editor" aria-labelledby="book-editor-title">
    <h2 id="book-editor-title" ref="heading" tabindex="-1">
      {{ savedCode ? 'Sửa sách' : 'Thêm sách mới' }}
    </h2>
    <p>Ảnh bìa và mô tả có thể bổ sung sau.</p>
    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <p v-if="publisherNotice" class="success" role="status">{{ publisherNotice }}</p>
    <PublisherEditor v-if="addingPublisher" @saved="finishPublisher" @cancel="closePublisher" />
    <form @submit.prevent="save">
      <fieldset class="register-fields" :disabled="busy || addingPublisher">
        <legend class="sr-only">Thông tin sách</legend>
        <div class="field">
          <label for="edit-book-code">Mã sách *</label
          ><input
            id="edit-book-code"
            v-model="form.MaSach"
            required
            maxlength="500"
            :readonly="Boolean(savedCode)"
          /><small v-if="savedCode">Mã sách không thay đổi sau khi tạo.</small>
        </div>
        <div class="field">
          <label for="edit-book-title">Tên sách *</label
          ><input id="edit-book-title" v-model="form.TenSach" required maxlength="500" />
        </div>
        <div class="field">
          <label for="edit-book-author">Tác giả / nguồn gốc *</label
          ><input
            id="edit-book-author"
            v-model="form['NguonGoc/TacGia']"
            required
            maxlength="500"
          />
        </div>
        <div class="field">
          <label for="edit-book-publisher">Nhà xuất bản *</label
          ><select id="edit-book-publisher" ref="publisherSelect" v-model="form.MaNXB" required>
            <option disabled value="">Chọn nhà xuất bản</option>
            <option
              v-if="form.MaNXB && !publishers.some((item) => item.MaNXB === form.MaNXB)"
              :value="form.MaNXB"
            >
              {{ form.MaNXB }}
            </option>
            <option v-for="item in publishers" :key="item.MaNXB" :value="item.MaNXB">
              {{ item.TenNXB }}
            </option></select
          ><button type="button" class="text-button publisher-add-button" @click="openPublisher">
            Thêm nhà xuất bản</button
          ><small v-if="!publishers.length"
            >Chưa tải được nhà xuất bản. Đóng form và thử tải lại danh sách nhà xuất bản.</small
          >
        </div>
        <div class="field">
          <label for="edit-book-price">Đơn giá (VNĐ) *</label
          ><input
            id="edit-book-price"
            v-model="form.DonGia"
            type="number"
            min="0"
            step="1"
            required
          />
        </div>
        <div class="field">
          <label for="edit-book-year">Năm xuất bản *</label
          ><input
            id="edit-book-year"
            v-model="form.NamXuatBan"
            type="number"
            min="1"
            max="9999"
            step="1"
            required
          />
        </div>
        <div class="field">
          <label for="edit-book-stock">{{
            savedCode ? 'Tổng số quyển *' : 'Số quyển ban đầu *'
          }}</label
          ><input
            id="edit-book-stock"
            v-model="form.SoQuyen"
            type="number"
            min="0"
            step="1"
            required
          /><small v-if="savedCode"
            >Nhập tổng số quyển, gồm cả sách đang mượn và giữ chỗ. Không được thấp hơn số đang mượn
            và giữ chỗ.</small
          >
        </div>
        <div class="field">
          <label for="edit-book-genre">Thể loại *</label>
          <select id="edit-book-genre" v-model="form.TheLoai" required>
            <option disabled value="">Chọn thể loại</option>
            <option v-for="genre in bookGenres" :key="genre">{{ genre }}</option>
          </select>
        </div>
        <div v-if="savedCode" class="field">
          <label for="edit-book-lending">Cho mượn sách</label>
          <select id="edit-book-lending" v-model="form.TrangThai">
            <option value="CHO_MUON">Cho phép mượn</option>
            <option value="NGUNG_CHO_MUON">Ngừng cho mượn</option>
          </select>
          <small>Khi ngừng cho mượn, nhân viên vẫn có thể nhận trả sách.</small>
        </div>
        <div class="field">
          <label for="edit-book-cover">Ảnh bìa</label
          ><input
            id="edit-book-cover"
            ref="coverInput"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            @change="choose"
          /><small>JPEG, PNG hoặc WebP, tối đa 5 MB. </small>
          <button v-if="file" type="button" class="text-button" @click="discardCover">
            Bỏ ảnh vừa chọn
          </button>
        </div>
        <div v-if="preview || book?.AnhBia" class="editor-cover-preview">
          <img v-if="preview" :src="preview" alt="Ảnh bìa đang chọn" /><BookCover
            v-else
            :src="book.AnhBia"
            :title="form.TenSach"
          />
        </div>
        <div class="field wide">
          <label for="edit-book-description">Mô tả</label
          ><textarea
            id="edit-book-description"
            v-model="form.MoTa"
            maxlength="5000"
            rows="4"
          ></textarea>
        </div>
      </fieldset>
      <div class="action-row">
        <button class="button" :disabled="busy || addingPublisher">
          {{ busy ? 'Đang lưu…' : 'Lưu sách' }}</button
        ><button
          class="button secondary"
          type="button"
          :disabled="busy || addingPublisher"
          @click="emit('close')"
        >
          {{ partial ? 'Đóng' : 'Hủy' }}
        </button>
      </div>
    </form>
  </section>
</template>
