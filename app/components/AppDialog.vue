<script setup lang="ts">
import { useAppLanguage } from '~/composables/useAppLanguage'
const { t } = useAppLanguage()
const props = withDefaults(defineProps<{ title: string; theme?: string; fitKeyboard?: boolean }>(), { theme: 'arcade' })
const emit = defineEmits<{ close: [] }>()
const dialog = ref<HTMLDialogElement>()
const viewportHeight = ref(0)
const viewportTop = ref(0)
function resizeViewport() {
  viewportHeight.value = window.visualViewport?.height ?? window.innerHeight
  viewportTop.value = window.visualViewport?.offsetTop ?? 0
}
const keyboardStyle = computed(() => props.fitKeyboard && viewportHeight.value ? {
  height: `${Math.min(560, Math.max(100, viewportHeight.value - 24))}px`,
  maxHeight: `${Math.max(100, viewportHeight.value - 24)}px`,
  top: `${viewportTop.value + viewportHeight.value / 2}px`,
  bottom: 'auto', margin: '0 auto', transform: 'translateY(-50%)',
} : undefined)
let previousFocus: HTMLElement | null = null
function close() { emit('close') }
onMounted(() => {
  previousFocus = document.activeElement as HTMLElement | null
  if (props.fitKeyboard) {
    resizeViewport()
    window.visualViewport?.addEventListener('resize', resizeViewport)
    window.visualViewport?.addEventListener('scroll', resizeViewport)
    window.addEventListener('resize', resizeViewport)
  }
  dialog.value?.showModal()
})
onBeforeUnmount(() => {
  window.visualViewport?.removeEventListener('resize', resizeViewport)
  window.visualViewport?.removeEventListener('scroll', resizeViewport)
  window.removeEventListener('resize', resizeViewport)
  dialog.value?.close()
  previousFocus?.focus()
})
</script>

<template>
  <Teleport to="body">
    <dialog ref="dialog" class="app-dialog" :class="[`theme-${theme}`, { 'keyboard-dialog': fitKeyboard }]" :style="keyboardStyle" :aria-label="props.title" @cancel.prevent="close" @click="($event.target === dialog) && close()">
      <div class="shrink-0 flex items-start justify-between gap-4 mb-6">
        <h2 class="text-2xl font-bold tracking-tight">{{ title }}</h2>
        <button class="icon-button shrink-0" :aria-label="t('Close dialog')" @click="close"><AppIcon name="close" /></button>
      </div>
      <slot />
    </dialog>
  </Teleport>
</template>

<style scoped>
.keyboard-dialog[open] { display: flex; flex-direction: column; overflow: hidden; }
</style>
