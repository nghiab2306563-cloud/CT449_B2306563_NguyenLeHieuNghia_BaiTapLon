<script setup>
import { computed, ref, watch } from 'vue'
import { coverURL } from '@/services/catalog'
const props = defineProps({
  src: { type: String, default: '' },
  title: { type: String, required: true },
})
const failed = ref(false),
  url = computed(() => coverURL(props.src))
watch(url, () => {
  failed.value = false
})
</script>
<template>
  <div class="book-cover">
    <img
      v-if="url && !failed"
      :src="url"
      :alt="`Bìa sách ${title}`"
      loading="lazy"
      referrerpolicy="no-referrer"
      @error="failed = true"
    />
    <div v-else class="cover-fallback" role="img" :aria-label="`${title} — chưa có ảnh bìa`">
      <span class="book-symbol" aria-hidden="true">▤</span><span>{{ title }}</span
      ><small>THƯ VIỆN</small>
    </div>
  </div>
</template>
