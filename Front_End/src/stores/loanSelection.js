import { ref } from 'vue'
import { defineStore } from 'pinia'

export const useLoanSelection = defineStore('loanSelection', () => {
  const books = ref([])
  const submitting = ref(false)
  function add({ MaSach, TenSach }) {
    if (!books.value.some((book) => book.MaSach === MaSach)) books.value.push({ MaSach, TenSach })
  }
  function remove(codes) {
    books.value = books.value.filter((book) => !codes.includes(book.MaSach))
  }
  function clear() {
    books.value = []
  }
  return { books, submitting, add, remove, clear }
})
