<script setup lang="ts">
import { useAppLanguage } from '~/composables/useAppLanguage'
const { t } = useAppLanguage()
const props = withDefaults(defineProps<{ title: string; theme?: string }>(), { theme: 'arcade' })
const emit = defineEmits<{ close: [] }>()
const dialog = ref<HTMLDialogElement>()
let previousFocus: HTMLElement | null = null
function close() { emit('close') }
onMounted(() => {
  previousFocus = document.activeElement as HTMLElement | null
  dialog.value?.showModal()
})
onBeforeUnmount(() => {
  dialog.value?.close()
  previousFocus?.focus()
})
</script>

<template>
  <Teleport to="body">
    <dialog ref="dialog" class="app-dialog" :class="`theme-${theme}`" :aria-label="props.title" @cancel.prevent="close" @click="($event.target === dialog) && close()">
      <div class="flex items-start justify-between gap-4 mb-6">
        <h2 class="text-2xl font-bold tracking-tight">{{ title }}</h2>
        <button class="icon-button shrink-0" :aria-label="t('Close dialog')" @click="close"><AppIcon name="close" /></button>
      </div>
      <slot />
    </dialog>
  </Teleport>
</template>
