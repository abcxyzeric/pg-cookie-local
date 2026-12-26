import { currentLocale } from '@/stores/i18n.ts'

export function formatDate(
  date?: string | Date | null,
  opts: { withSeconds?: boolean } = {}
): string {
  if (!date) return '-'
  const d = typeof date === 'string' ? new Date(date) : date
  if (Number.isNaN(d.getTime())) {
    return typeof date === 'string' ? date : '-'
  }
  const localeCode = currentLocale.value === 'vi' ? 'vi-VN' : 'zh-CN'
  return d.toLocaleString(localeCode, {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    ...(opts.withSeconds ? { second: '2-digit' } : {}),
  })
}

export function formatTokenCount(tokens?: number | null): string {
  if (tokens === null || tokens === undefined || Number.isNaN(tokens)) return '-'
  if (currentLocale.value === 'vi') {
    if (tokens >= 1_000_000) {
      const m = tokens / 1_000_000
      return `${Number.isInteger(m) ? m : m.toFixed(1)}M`
    }
    if (tokens >= 10_000) {
      const k = tokens / 1_000
      return `${Number.isInteger(k) ? k : k.toFixed(0)}K`
    }
    return tokens.toLocaleString('vi-VN')
  }
  if (tokens >= 10_000) {
    const wan = tokens / 10_000
    return `${Number.isInteger(wan) ? wan : wan.toFixed(1)}万`
  }
  return tokens.toLocaleString()
}
