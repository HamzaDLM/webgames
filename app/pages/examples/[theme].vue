<script setup lang="ts">
const route = useRoute()
const theme = computed(() => {
  const value = route.params.theme
  if (value !== 'arcade' && value !== 'console' && value !== 'terminal') throw createError({ statusCode: 404, statusMessage: 'Design direction not found' })
  return value
})
useHead({ title: () => `${theme.value[0]!.toUpperCase()}${theme.value.slice(1)} — Common Room design` })
</script>

<template><LobbyHome :theme="theme" /></template>
