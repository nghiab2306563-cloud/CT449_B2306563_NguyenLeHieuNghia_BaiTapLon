import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { apiRequest } from '@/services/api'
import { useLoanSelection } from '@/stores/loanSelection'

const KEY = 'library.accessToken'

export const useAuthStore = defineStore('auth', () => {
  const token = ref(sessionStorage.getItem(KEY) || '')
  const account = ref(null)
  const type = ref(null)
  const ready = ref(false)
  let pending
  const isStaff = computed(() => type.value === 'NHAN_VIEN')
  const isManager = computed(() => isStaff.value && account.value?.Chucvu === 'QUAN_LY')

  function logout() {
    useLoanSelection().clear()
    token.value = ''
    account.value = null
    type.value = null
    sessionStorage.removeItem(KEY)
  }
  async function restore() {
    if (ready.value) return
    if (pending) return pending
    pending = (async () => {
      if (token.value) {
        try {
          const data = await apiRequest('/auth/me', { token: token.value })
          account.value = data.account
          type.value = data.type
        } catch (error) {
          if ([401, 403].includes(error.status)) logout()
          else throw error
        }
      }
      ready.value = true
    })()
    try {
      await pending
    } finally {
      pending = null
    }
  }
  async function login(credentials) {
    const data = await apiRequest('/auth/login', {
      method: 'POST',
      body: credentials,
    })
    // Confirm identity with the server rather than trusting browser-stored roles.
    const identity = await apiRequest('/auth/me', { token: data.accessToken })
    useLoanSelection().clear()
    token.value = data.accessToken
    account.value = identity.account
    type.value = identity.type
    sessionStorage.setItem(KEY, token.value)
    ready.value = true
  }
  async function request(path, options) {
    try {
      return await apiRequest(path, { ...options, token: token.value })
    } catch (error) {
      if (error.status === 401) logout()
      throw error
    }
  }
  return { token, account, type, ready, isStaff, isManager, restore, login, logout, request }
})
