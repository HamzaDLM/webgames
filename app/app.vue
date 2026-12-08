<script setup lang="ts">
import { useAppLanguage } from '~/composables/useAppLanguage'
const { language } = useAppLanguage()
useHead(() => ({ htmlAttrs: { lang: language.value } }))
</script>

<template>
  <NuxtRouteAnnouncer />
  <NuxtPage />
  <RoomChat />
</template>
