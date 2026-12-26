<script setup lang="ts">
import { computed, ref } from 'vue'
import { HelpCircle, CheckCircle2 } from 'lucide-vue-next'
import { getFieldDefinition } from './schema.ts'
import { useI18n } from '@/i18n'

const props = defineProps<{
  schemaKey?: string
  title?: string
  content?: string
  explanation?: string
  recommended?: string | number | boolean
}>()

const { t, tx } = useI18n()
const show = ref(false)

const fieldDef = computed(() => getFieldDefinition(props.schemaKey))
const displayTitle = computed(() => (props.title ? tx(props.title) : fieldDef.value?.title || ''))
const displayContent = computed(() => (props.content ? tx(props.content) : fieldDef.value?.description || ''))
const displayExplanation = computed(() => (props.explanation ? tx(props.explanation) : fieldDef.value?.explanation || ''))
const displayRecommended = computed(() =>
  props.recommended !== undefined ? props.recommended : fieldDef.value?.recommendedValue,
)
</script>

<template>
  <div
    class="relative inline-flex items-center"
    @mouseenter="show = true"
    @mouseleave="show = false"
  >
    <button
      type="button"
      class="text-gray-400 hover:text-brand-600 transition-colors p-0.5 rounded cursor-pointer"
      :title="displayTitle"
      @click.stop="show = !show"
    >
      <HelpCircle class="w-3.5 h-3.5" />
    </button>

    <!-- Floating Tooltip Box -->
    <Transition
      enter-active-class="transition duration-150 ease-out"
      enter-from-class="opacity-0 scale-95 translate-y-1"
      enter-to-class="opacity-100 scale-100 translate-y-0"
      leave-active-class="transition duration-100 ease-in"
      leave-from-class="opacity-100 scale-100 translate-y-0"
      leave-to-class="opacity-0 scale-95 translate-y-1"
    >
      <div
        v-if="show"
        class="absolute left-1/2 -translate-x-1/2 bottom-full mb-2 z-50 w-72 sm:w-80 bg-gray-900 text-gray-100 p-3.5 rounded-xl shadow-2xl border border-gray-700 text-xs space-y-2 pointer-events-auto"
      >
        <div class="flex items-center justify-between border-b border-gray-800 pb-1.5 font-bold text-brand-300">
          <span>{{ displayTitle }}</span>
          <span
            v-if="fieldDef?.tags?.length"
            class="text-[10px] font-normal px-1.5 py-0.2 rounded bg-gray-800 text-gray-400"
          >
            {{ fieldDef.tags.join(' · ') }}
          </span>
        </div>

        <div class="text-gray-300 leading-relaxed text-[11px]">
          {{ displayContent }}
        </div>

        <div
          v-if="displayExplanation"
          class="text-gray-400 text-[11px] leading-relaxed pt-1 border-t border-gray-800/80"
        >
          <strong class="text-gray-300">{{ t('业务原理:') }}</strong> {{ displayExplanation }}
        </div>

        <div
          v-if="displayRecommended !== undefined"
          class="flex items-center gap-1.5 text-[11px] text-emerald-400 font-semibold bg-emerald-950/60 px-2 py-1 rounded-lg border border-emerald-800/60"
        >
          <CheckCircle2 class="w-3.5 h-3.5 shrink-0 text-emerald-400" />
          <span>{{ t('推荐配置:') }} {{ String(displayRecommended) }}</span>
        </div>

        <!-- Little Arrow -->
        <div class="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-gray-900" />
      </div>
    </Transition>
  </div>
</template>
