import { computed, ref } from 'vue'
import { defineStore } from 'pinia'

export type Locale = 'vi' | 'zh'

const STORAGE_KEY = 'aistudio_locale'

function readStoredLocale(): Locale {
  if (typeof window === 'undefined') return 'vi'
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (raw === 'vi' || raw === 'zh') return raw
  } catch {
    // ignore storage access errors
  }
  return 'vi'
}

export const currentLocale = ref<Locale>(readStoredLocale())

export function applyDomLocale(locale: Locale) {
  if (typeof document === 'undefined') return
  document.documentElement.lang = locale === 'vi' ? 'vi' : 'zh-CN'
}

export const useI18nStore = defineStore('i18n', () => {
  const locale = currentLocale
  const isVi = computed(() => locale.value === 'vi')
  const isZh = computed(() => locale.value === 'zh')

  function setLocale(next: Locale) {
    locale.value = next
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(STORAGE_KEY, next)
      } catch {
        // ignore
      }
    }
    applyDomLocale(next)
  }

  function toggleLocale() {
    setLocale(locale.value === 'vi' ? 'zh' : 'vi')
  }

  function initLocale() {
    locale.value = readStoredLocale()
    applyDomLocale(locale.value)
  }

  return {
    locale,
    isVi,
    isZh,
    setLocale,
    toggleLocale,
    initLocale,
  }
})
