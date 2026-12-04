<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
const auth = useAuthStore()
const router = useRouter()
const links = computed(() => [
  ...(auth.isManager ? [['/quan-ly', 'Tổng quan']] : []),
  ['/quan-ly/sach', 'Sách'],
  ['/quan-ly/muon-tra', 'Mượn và trả'],
  ...(auth.isManager
    ? [
        ['/quan-ly/doc-gia', 'Độc giả'],
        ['/quan-ly/quy-dinh', 'Quy định mượn'],
      ]
    : []),
])
function logout() {
  auth.logout()
  router.push('/dang-nhap')
}
</script>

<template>
  <div class="admin-shell">
    <header class="admin-topbar">
      <div class="admin-topbar-inner">
        <div class="admin-topbar-heading">
          <RouterLink class="brand" to="/">THƯ VIỆN<span>Khu vực quản lý</span></RouterLink>
          <div class="admin-account">
            <span>{{ auth.account?.HoTenNV }}</span>
            <button class="button secondary" @click="logout">Đăng xuất</button>
          </div>
        </div>
        <nav class="admin-nav" aria-label="Điều hướng quản lý">
          <RouterLink
            v-for="[path, label] in links"
            :key="path"
            :to="path"
            :exact-active-class="'selected'"
            >{{ label }}</RouterLink
          >
        </nav>
      </div>
    </header>
    <main class="page"><RouterView /></main>
  </div>
</template>
