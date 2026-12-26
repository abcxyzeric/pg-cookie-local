import { computed } from 'vue'
import { currentLocale, type Locale, applyDomLocale } from '@/stores/i18n.ts'
import { COMMON_VI } from './locales/common.ts'
import { DASHBOARD_VI } from './locales/dashboard.ts'
import { ACCOUNTS_VI } from './locales/accounts.ts'
import { COOKIES_VI } from './locales/cookies.ts'
import { DIAGNOSTICS_VI } from './locales/diagnostics.ts'
import { SETTINGS_VI } from './locales/settings.ts'
import { CONFIG_VI } from './locales/config.ts'
import { BACKEND_EXACT_VI, BACKEND_PATTERNS_VI } from './locales/backend.ts'

export type { Locale }

const VI_MESSAGES: Record<string, string> = {
  ...COMMON_VI,
  ...DASHBOARD_VI,
  ...ACCOUNTS_VI,
  ...COOKIES_VI,
  ...DIAGNOSTICS_VI,
  ...SETTINGS_VI,
  ...CONFIG_VI,
}

const CJK_RE = /[\u4e00-\u9fff]/

function interpolate(template: string, params?: Record<string, string | number>): string {
  if (!params) return template
  return template.replace(/\{(\w+)\}/g, (_match, key: string) => {
    const val = params[key]
    return val !== undefined && val !== null ? String(val) : `{${key}}`
  })
}

export function tx(text: string | null | undefined): string {
  const raw = text ?? ''
  if (currentLocale.value === 'zh' || !raw || !CJK_RE.test(raw)) {
    return raw
  }
  const direct = VI_MESSAGES[raw] || BACKEND_EXACT_VI[raw]
  if (direct) return direct

  let result = raw
  for (const [pattern, replacement] of BACKEND_PATTERNS_VI) {
    if (pattern.test(result)) {
      if (typeof replacement === 'function') {
        result = result.replace(pattern, replacement)
      } else {
        result = result.replace(pattern, replacement)
      }
    }
  }
  return result
}

export function t(zhKey: string, params?: Record<string, string | number>): string {
  const locale = currentLocale.value
  if (locale === 'zh') {
    return interpolate(zhKey, params)
  }
  const translated = VI_MESSAGES[zhKey] ?? BACKEND_EXACT_VI[zhKey] ?? tx(zhKey)
  return interpolate(translated, params)
}

export function getViMessages(): Readonly<Record<string, string>> {
  return VI_MESSAGES
}

export function useI18n() {
  const isVi = computed(() => currentLocale.value === 'vi')
  const isZh = computed(() => currentLocale.value === 'zh')

  function setLocale(next: Locale) {
    currentLocale.value = next
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem('aistudio_locale', next)
      } catch {
        // ignore
      }
    }
    applyDomLocale(next)
  }

  function toggleLocale() {
    setLocale(currentLocale.value === 'vi' ? 'zh' : 'vi')
  }

  return {
    locale: currentLocale,
    isVi,
    isZh,
    t,
    tx,
    setLocale,
    toggleLocale,
  }
}
