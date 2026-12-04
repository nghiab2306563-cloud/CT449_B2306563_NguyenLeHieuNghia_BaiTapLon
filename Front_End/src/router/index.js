import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  scrollBehavior: () => ({ top: 0 }),
  routes: [
    {
      path: '/',
      component: () => import('@/layouts/ReaderLayout.vue'),
      children: [
        {
          path: 'quen-mat-khau',
          name: 'forgot-password',
          component: () => import('@/views/ForgotPasswordView.vue'),
          meta: { title: 'Quên mật khẩu' },
        },
        {
          path: 'dang-ky',
          name: 'register',
          component: () => import('@/views/RegisterView.vue'),
          meta: { title: 'Đăng ký độc giả' },
        },
        {
          path: 'sach/:code',
          name: 'book-detail',
          component: () => import('@/views/BookDetailView.vue'),
          meta: { title: 'Chi tiết sách' },
        },
        {
          path: '',
          name: 'home',
          component: () => import('@/views/HomeView.vue'),
          meta: { title: 'Thư viện' },
        },
        {
          path: 'dang-nhap',
          name: 'login',
          component: () => import('@/views/LoginView.vue'),
          meta: { title: 'Đăng nhập' },
        },
        {
          path: 'muon-sach',
          component: () => import('@/views/MyLoansView.vue'),
          meta: { title: 'Sách của tôi', access: 'DOC_GIA' },
        },
        {
          path: 'sach-da-chon',
          redirect: '/muon-sach',
        },
        {
          path: 'tai-khoan',
          component: () => import('@/views/ReaderProfileView.vue'),
          meta: { title: 'Tài khoản của tôi', access: 'DOC_GIA' },
        },
      ],
    },
    {
      path: '/quan-ly',
      component: () => import('@/layouts/AdminLayout.vue'),
      meta: { access: 'NHAN_VIEN' },
      children: [
        {
          path: '',
          component: () => import('@/views/AdminOverviewView.vue'),
          meta: { title: 'Tổng quan thư viện', manager: true },
        },
        {
          path: 'sach',
          component: () => import('@/views/AdminBooksView.vue'),
          meta: { title: 'Quản lý sách' },
        },
        {
          path: 'muon-tra',
          component: () => import('@/views/AdminLoansView.vue'),
          meta: { title: 'Quản lý mượn và trả' },
        },
        {
          path: 'doc-gia',
          name: 'admin-readers',
          component: () => import('@/views/AdminReadersView.vue'),
          meta: { title: 'Quản lý độc giả', manager: true },
        },
        {
          path: 'doc-gia/:code',
          name: 'admin-reader-detail',
          component: () => import('@/views/AdminReaderDetailView.vue'),
          meta: { title: 'Chi tiết độc giả', manager: true },
        },
        {
          path: 'quy-dinh',
          component: () => import('@/views/AdminRulesView.vue'),
          meta: { title: 'Quy định mượn', manager: true },
        },
      ],
    },
    {
      path: '/:pathMatch(.*)*',
      component: () => import('@/views/NotFoundView.vue'),
      meta: { title: 'Không tìm thấy trang' },
    },
  ],
})

router.beforeEach(async (to) => {
  const auth = useAuthStore()
  try {
    await auth.restore()
  } catch {
    /* Keep public pages available if backend is offline. */
  }
  if (to.meta.access) {
    if (!auth.account) return { name: 'login' }
    if (to.meta.access !== auth.type) return '/'
    if (to.meta.manager && !auth.isManager) return '/quan-ly/sach'
  }
})
router.afterEach((to) => {
  document.title = `${to.meta.title || 'Thư viện'} · Library System`
})

export default router
