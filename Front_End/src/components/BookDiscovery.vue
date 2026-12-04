<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import BookCover from '@/components/BookCover.vue'
import { getDiscovery } from '@/services/catalog'

const data = ref(null)
const expanded = ref(false)
const shelfLimit = 4
const loading = ref(true)
const error = ref('')
const controller = new AbortController()
const rankings = computed(() => [
  {
    key: 'trending',
    title: 'Xu hướng',
    items: data.value.trending,
    empty: 'Danh mục chưa có sách.',
  },
  {
    key: 'month',
    title: 'Nổi bật tháng này',
    items: data.value.month,
    empty: 'Tháng này chưa có lượt giao sách.',
  },
])

async function load() {
  loading.value = true
  error.value = ''
  try {
    data.value = await getDiscovery(controller.signal)
  } catch (failure) {
    if (!controller.signal.aborted) error.value = failure.message
  } finally {
    if (!controller.signal.aborted) loading.value = false
  }
}

onMounted(load)
onUnmounted(() => controller.abort())
</script>

<template>
  <p v-if="loading" class="discovery" role="status">Đang tải các kệ sách…</p>
  <div v-else-if="error" class="discovery panel">
    <p class="error" role="alert">{{ error }}</p>
    <button type="button" class="button secondary" @click="load">Thử tải lại kệ sách</button>
  </div>
  <div v-else-if="data" class="discovery">
    <div class="rankings">
      <section
        v-for="ranking in rankings"
        :key="ranking.key"
        class="panel ranking"
        :aria-labelledby="'ranking-' + ranking.key"
      >
        <h2 :id="'ranking-' + ranking.key">{{ ranking.title }}</h2>
        <p v-if="!ranking.items.length" class="book-meta">{{ ranking.empty }}</p>
        <component :is="ranking.key === 'month' ? 'ol' : 'ul'" v-else class="ranked-books">
          <li v-for="(book, index) in ranking.items" :key="book.MaSach">
            <RouterLink :to="{ name: 'book-detail', params: { code: book.MaSach } }">
              <BookCover :src="book.AnhBia" :title="book.TenSach" />
              <span
                ><strong>{{ book.TenSach }}</strong
                ><small v-if="ranking.key === 'month'"
                  >Hạng {{ index + 1 }} · {{ book.SoLuotMuon }} lượt mượn</small
                ></span
              >
            </RouterLink>
          </li>
        </component>
      </section>
    </div>

    <section v-if="data.shelves.length" aria-labelledby="genre-shelves">
      <h2 id="genre-shelves">Khám phá theo thể loại</h2>
      <div id="genre-shelf-list">
        <div
          v-for="shelf in expanded ? data.shelves : data.shelves.slice(0, shelfLimit)"
          :key="shelf.genre"
          class="panel genre-shelf"
        >
          <div class="shelf-header">
            <h3>{{ shelf.genre }}</h3>
            <RouterLink
              class="detail-label"
              :aria-label="'Xem tất cả sách ' + shelf.genre"
              :to="{ name: 'home', query: { TheLoai: shelf.genre } }"
              >Xem tất cả</RouterLink
            >
          </div>
          <ul class="shelf-books">
            <li v-for="book in shelf.items" :key="book.MaSach">
              <RouterLink :to="{ name: 'book-detail', params: { code: book.MaSach } }">
                <BookCover :src="book.AnhBia" :title="book.TenSach" />
                <strong>{{ book.TenSach }}</strong>
                <small>{{ book['NguonGoc/TacGia'] }}</small>
              </RouterLink>
            </li>
          </ul>
        </div>
      </div>
      <div v-if="data.shelves.length > shelfLimit" class="pagination">
        <button
          class="button secondary"
          type="button"
          :aria-expanded="expanded"
          aria-controls="genre-shelf-list"
          @click="expanded = !expanded"
        >
          {{ expanded ? 'Thu gọn thể loại' : 'Xem thêm thể loại' }}
        </button>
      </div>
    </section>
  </div>
</template>

<style scoped>
.discovery {
  margin-block: 1.5rem 2.5rem;
}
.rankings {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 1rem;
  margin-bottom: 2rem;
}
.ranking {
  background: var(--surface);
}
.ranking:nth-child(2) {
  border-inline-start: 3px solid var(--clay);
}
.ranking p {
  margin-bottom: 0;
}
.ranked-books {
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: minmax(8rem, 1fr);
  grid-template-columns: repeat(5, minmax(8rem, 1fr));
  gap: 1rem;
  margin: 0;
  padding: 0.25rem 0.25rem 0.75rem;
  overflow-x: auto;
  list-style: none;
}
.ranked-books a {
  display: grid;
  gap: 0.5rem;
}
.ranked-books :deep(.book-cover) {
  width: min(100%, 8rem);
  aspect-ratio: 3 / 4;
  padding: 0;
}
.ranked-books :deep(.cover-fallback) {
  padding: 0;
  border-left-width: 2px;
}
.ranked-books :deep(.cover-fallback > :not(.book-symbol)) {
  display: none;
}
.ranked-books :deep(.book-symbol) {
  font-size: 1rem;
}
.discovery a:hover strong {
  text-decoration: underline;
}
.discovery strong {
  overflow-wrap: anywhere;
}
.discovery small {
  display: block;
  color: var(--muted);
}
.genre-shelf {
  margin-bottom: 1rem;
}
.shelf-header {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.75rem;
  margin-bottom: 0.75rem;
}
.shelf-header h3 {
  margin: 0;
}
.shelf-books {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 1rem;
}
.shelf-books :deep(.book-cover) {
  width: min(100%, 8rem);
  margin-bottom: 0.5rem;
  padding: 0;
}
.shelf-books :deep(.cover-fallback) {
  font-size: 0.8rem;
  padding: 0.4rem;
  gap: 0.3rem;
}
.shelf-books :deep(.cover-fallback small) {
  display: none;
}
@media (max-width: 600px) {
  .shelf-books {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
