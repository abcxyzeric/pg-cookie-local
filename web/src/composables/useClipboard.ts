import { onUnmounted, ref } from 'vue'
import { useToastStore } from '@/stores/toast.ts'
import { t } from '@/i18n'

/**
 * Sao chép văn bản vào khay nhớ tạm và ghi nhớ trạng thái "đã sao chép" trong 2 giây.
 */
export function useClipboard() {
  const toast = useToastStore()
  const copied = ref<string | number | null>(null)
  let timer: ReturnType<typeof setTimeout> | undefined

  async function copy(text: string, key: string | number, message = t('已复制到剪贴板')) {
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      toast.error(t('复制失败，浏览器可能拒绝了剪贴板权限'))
      return
    }
    copied.value = key
    toast.success(message)
    if (timer !== undefined) {
      clearTimeout(timer)
    }
    timer = setTimeout(() => {
      timer = undefined
      if (copied.value === key) copied.value = null
    }, 2000)
  }

  onUnmounted(() => {
    if (timer !== undefined) {
      clearTimeout(timer)
      timer = undefined
    }
  })

  return { copied, copy }
}
