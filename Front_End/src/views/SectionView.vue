<script setup>
import { useRoute } from 'vue-router'
const route = useRoute()
</script>

<template>
  <section class="panel">
    <p class="eyebrow">LIBRARY SYSTEM</p>
    <h1>{{ route.meta.title }}</h1>
    <p>{{ route.meta.description || 'Khu vực này đang được chuẩn bị.' }}</p>
  </section>
</template>
