<script setup>
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useLoanSelection } from '@/stores/loanSelection'
const auth = useAuthStore()
const selection = useLoanSelection()
const router = useRouter()
function logout() {
  auth.logout()
  router.push('/')
}
</script>

<template>
  <header class="site-header">
    <RouterLink class="brand" to="/">THƯ VIỆN<span>Library System</span></RouterLink>
    <nav aria-label="Điều hướng chính">
      <RouterLink to="/">Khám phá sách</RouterLink>
      <RouterLink v-if="auth.type === 'DOC_GIA'" to="/muon-sach">
        Sách của tôi<span v-if="selection.books.length"> ({{ selection.books.length }})</span>
      </RouterLink>
      <RouterLink v-if="auth.isStaff" :to="auth.isManager ? '/quan-ly' : '/quan-ly/sach'"
        >Quản lý thư viện</RouterLink
      >
      <RouterLink v-if="!auth.account" class="button" to="/dang-nhap">Đăng nhập</RouterLink>
      <template v-else>
        <RouterLink v-if="auth.type === 'DOC_GIA'" to="/tai-khoan">Tài khoản của tôi</RouterLink>
        <span v-else>{{ auth.account.TenDangNhap }}</span>
        <button class="button secondary" @click="logout">Đăng xuất</button>
      </template>
    </nav>
  </header>
  <main class="page"><RouterView /></main>
  <footer class="site-footer">Library System · Không gian cho những trang sách mới</footer>
</template>
