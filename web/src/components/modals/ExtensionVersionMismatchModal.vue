<script setup lang="ts">
import { computed, ref } from 'vue'
import { AlertTriangle, Check, Copy, RefreshCw, Puzzle, Zap, RotateCcw, ExternalLink } from 'lucide-vue-next'
import Modal from '@/components/ui/Modal.vue'
import Button from '@/components/ui/Button.vue'
import { useI18n } from '@/i18n'
import type { ExtensionVersionMismatchItem } from '@/types'

interface Props {
  modelValue: boolean
  items: ExtensionVersionMismatchItem[]
  rechecking?: boolean
  reloading?: boolean
  restartingBrowser?: string
}

const props = withDefaults(defineProps<Props>(), {
  rechecking: false,
  reloading: false,
  restartingBrowser: '',
})

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  dismiss: []
  recheck: []
  reload: []
  'restart-browser': [item: ExtensionVersionMismatchItem]
  'open-firefox-debug': [item: ExtensionVersionMismatchItem]
}>()

const hasAutoReloadable = computed(() =>
  props.items.some((item) => item.supports_auto_reload !== false),
)
const firstRestartableLegacy = computed(() =>
  props.items.find((item) => item.supports_auto_reload === false && item.can_restart_browser),
)
const firstTemporaryFirefox = computed(() =>
  props.items.find(
    (item) =>
      item.supports_auto_reload === false &&
      !item.can_restart_browser &&
      (item.browser_hint || '').toLowerCase() === 'firefox',
  ),
)

const { t } = useI18n()
const copiedKey = ref('')

async function copyUrl(url: string, key: string) {
  try {
    await navigator.clipboard.writeText(url)
    copiedKey.value = key
    setTimeout(() => {
      if (copiedKey.value === key) copiedKey.value = ''
    }, 1800)
  } catch {
    // 剪贴板不可用时忽略
  }
}

function handleModalToggle(val: boolean) {
  if (!val) {
    emit('dismiss')
  }
  emit('update:modelValue', val)
}

function handleDismiss() {
  emit('dismiss')
  emit('update:modelValue', false)
}
</script>

<template>
  <Modal
    :model-value="props.modelValue"
    :title="t('浏览器扩展版本不一致提醒')"
    max-width="lg"
    @update:model-value="handleModalToggle"
  >
    <div class="space-y-4 text-xs sm:text-sm">
      <div class="rounded-xl border border-amber-200 dark:border-amber-500/40 bg-amber-50/80 dark:bg-amber-500/10 p-3.5 flex items-start gap-3">
        <AlertTriangle class="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
        <div class="space-y-1 text-amber-900 dark:text-amber-200 leading-relaxed">
          <p class="font-semibold">
            {{ t('检测到浏览器中正在运行的同步扩展版本，与当前程序随包版本对不上') }}
          </p>
          <p class="text-xs text-amber-800/90 dark:text-amber-300/90">
            {{ t('v2.3.5 及以上扩展（Chrome / Edge / Firefox）均支持直接免重启热重载；对于 v2.3.4 及以下旧版扩展（Edge / Chrome / Firefox 永久安装版），可直接点下方') }}<strong>{{ t('「安全重启浏览器升级（保留标签页）」') }}</strong>{{ t('自动更新并重载，升级一次后以后每次更新都可免重启自动刷新。') }}
          </p>
        </div>
      </div>

      <!-- 版本不一致的浏览器实例列表 -->
      <div class="space-y-2.5">
        <div
          v-for="item in props.items"
          :key="`${item.instance_id}-${item.installed_version || 'unknown'}`"
          class="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-800/60 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div class="space-y-1 min-w-0">
            <div class="flex items-center gap-2 flex-wrap">
              <Puzzle class="w-4 h-4 text-brand-600 dark:text-brand-400 shrink-0" />
              <span class="font-semibold text-slate-900 dark:text-slate-100 truncate">
                {{ item.browser_label || item.browser_hint }}
              </span>
              <span class="text-[11px] font-mono px-1.5 py-0.5 rounded bg-rose-100 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300">
                {{ t('当前: {ver}', { ver: item.installed_version ? `v${item.installed_version}` : t('未知旧版') }) }}
              </span>
              <span class="text-slate-400">→</span>
              <span class="text-[11px] font-mono px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 font-semibold">
                {{ t('最新随包: v{ver}', { ver: item.expected_version }) }}
              </span>
              <span
                v-if="item.supports_auto_reload === false"
                class="text-[10px] px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-200 font-medium"
              >
                {{ t('旧版内核') }}
              </span>
            </div>
            <p class="text-[11px] text-slate-500 dark:text-slate-400 font-mono truncate">
              {{ t('扩展页：{url}（目录：{dir}）', { url: item.extensions_page_url, dir: item.extension_dir }) }}
            </p>
            <p
              v-if="item.supports_auto_reload === false && !item.can_restart_browser"
              class="text-[11px] text-amber-700 dark:text-amber-300"
            >
              {{ t('标准版 Firefox 临时载入的扩展在重启后会卸载，请点右侧「打开火狐调试页」并点一次「重新载入」升至 v{ver}，之后同次运行期间即可免重启自动刷新。', { ver: item.expected_version }) }}
            </p>
            <p
              v-else-if="item.supports_auto_reload === false && item.browser_hint === 'firefox' && item.can_restart_browser"
              class="text-[11px] text-emerald-700 dark:text-emerald-300"
            >
              {{ t('已检测到 Firefox 永久安装扩展，点右侧「安全重启浏览器升级」将自动覆盖最新 XPI 并温和重启火狐完成升级。') }}
            </p>
          </div>

          <div class="flex items-center gap-2 shrink-0 flex-wrap">
            <button
              v-if="item.supports_auto_reload === false && item.can_restart_browser"
              type="button"
              class="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-medium transition-colors cursor-pointer disabled:opacity-60"
              :disabled="Boolean(props.restartingBrowser) || props.reloading || props.rechecking"
              @click="emit('restart-browser', item)"
            >
              <RotateCcw class="w-3.5 h-3.5" :class="{ 'animate-spin': props.restartingBrowser === item.instance_id }" />
              <span>{{ props.restartingBrowser === item.instance_id ? t('正在重启升级...') : t('安全重启浏览器升级') }}</span>
            </button>
            <button
              v-else-if="item.supports_auto_reload === false && (item.browser_hint || '').toLowerCase() === 'firefox'"
              type="button"
              class="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-medium transition-colors cursor-pointer disabled:opacity-60"
              :disabled="props.reloading || props.rechecking"
              @click="emit('open-firefox-debug', item)"
            >
              <ExternalLink class="w-3.5 h-3.5" />
              <span>{{ t('打开火狐调试页') }}</span>
            </button>
            <button
              type="button"
              class="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-brand-400 hover:text-brand-600 dark:hover:text-brand-300 transition-colors cursor-pointer shrink-0"
              @click="copyUrl(item.extensions_page_url, item.instance_id)"
            >
              <Check v-if="copiedKey === item.instance_id" class="w-3.5 h-3.5 text-emerald-500" />
              <Copy v-else class="w-3.5 h-3.5" />
              <span>{{ copiedKey === item.instance_id ? t('已复制地址') : t('复制扩展页地址') }}</span>
            </button>
          </div>
        </div>
      </div>

      <!-- 三步重载指引 -->
      <div class="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/50 p-3.5 space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
        <p class="font-semibold text-slate-800 dark:text-slate-100">{{ t('手动兜底方法（约 5 秒，不会丢失账号）：') }}</p>
        <ol class="list-decimal list-inside space-y-1 leading-relaxed">
          <li>{{ t('点上方「复制扩展页地址」，粘贴到对应浏览器地址栏打开（Edge 为') }} <code class="font-mono">edge://extensions</code>{{ t('，Chrome 为') }} <code class="font-mono">chrome://extensions</code>{{ t('，Firefox 为') }} <code class="font-mono">about:debugging#/runtime/this-firefox</code>）。</li>
          <li>{{ t('找到') }} <strong>{{ t('「AI Studio PG · Cookie 同步」') }}</strong>{{ t('，点击卡片上的') }}<strong>{{ t('「重新加载」') }}</strong>{{ t('刷新按钮（如果是全新目录，Edge/Chrome 指向') }} <code class="font-mono">extension</code>{{ t('，Firefox 指向') }} <code class="font-mono">extension-firefox</code>）。</li>
          <li>{{ t('回到本页点击下方') }}<strong>{{ t('「我已重载，重新检测」') }}</strong>{{ t('，版本号对齐后提醒自动消失。') }}</li>
        </ol>
      </div>
    </div>

    <template #footer>
      <Button variant="outline" size="sm" @click="handleDismiss">
        {{ t('稍后提醒') }}
      </Button>
      <Button
        variant="outline"
        size="sm"
        :disabled="props.rechecking || props.reloading"
        @click="emit('recheck')"
      >
        <RefreshCw class="w-3.5 h-3.5" :class="{ 'animate-spin': props.rechecking }" />
        <span>{{ props.rechecking ? t('检测中...') : t('我已重载，重新检测') }}</span>
      </Button>
      <Button
        v-if="hasAutoReloadable"
        variant="primary"
        size="sm"
        :disabled="props.reloading || props.rechecking || Boolean(props.restartingBrowser)"
        @click="emit('reload')"
      >
        <Zap class="w-3.5 h-3.5" :class="{ 'animate-pulse': props.reloading }" />
        <span>{{ props.reloading ? t('正在自动刷新扩展...') : t('一键自动刷新扩展') }}</span>
      </Button>
      <Button
        v-else-if="firstRestartableLegacy"
        variant="primary"
        size="sm"
        :disabled="Boolean(props.restartingBrowser) || props.rechecking"
        @click="emit('restart-browser', firstRestartableLegacy)"
      >
        <RotateCcw class="w-3.5 h-3.5" :class="{ 'animate-spin': Boolean(props.restartingBrowser) }" />
        <span>{{ props.restartingBrowser ? t('正在安全重启浏览器...') : t('安全重启浏览器升级（保留标签页）') }}</span>
      </Button>
      <Button
        v-else-if="firstTemporaryFirefox"
        variant="primary"
        size="sm"
        :disabled="props.rechecking || props.reloading"
        @click="emit('open-firefox-debug', firstTemporaryFirefox)"
      >
        <ExternalLink class="w-3.5 h-3.5" />
        <span>{{ t('打开火狐调试页升级') }}</span>
      </Button>
    </template>
  </Modal>
</template>
