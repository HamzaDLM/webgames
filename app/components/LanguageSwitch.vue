<script setup lang="ts">
import { useAppLanguage } from '~/composables/useAppLanguage'
const { language } = useAppLanguage()
</script>

<template>
  <div class="language-switch" role="group" aria-label="Language / 언어">
    <button lang="en" :aria-pressed="language === 'en'" @click="language = 'en'">Eng</button>
    <span aria-hidden="true">/</span>
    <button lang="ko" :aria-pressed="language === 'ko'" @click="language = 'ko'">Kr</button>
  </div>
</template>

<style scoped>
.language-switch { display: inline-flex; align-items: center; flex-shrink: 0; gap: 2px; color: var(--muted); font-size: 12px; }
button { min-height: 44px; min-width: 32px; padding: 0 3px; }
button[aria-pressed="true"] { color: var(--ink); text-decoration: underline; text-underline-offset: 5px; text-decoration-color: var(--accent); }
</style>
