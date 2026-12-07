<script setup lang="ts">
const props = defineProps<{ value: string }>()
const segments = ['6,2 28,2 32,6 28,10 6,10 2,6', '30,8 34,12 34,30 30,34 26,30 26,12', '30,36 34,40 34,58 30,62 26,58 26,40', '6,60 28,60 32,64 28,68 6,68 2,64', '2,36 6,40 6,58 2,62 -2,58 -2,40', '2,8 6,12 6,30 2,34 -2,30 -2,12', '6,31 28,31 32,35 28,39 6,39 2,35']
const digits: Record<string, number[]> = { '0': [0,1,2,3,4,5], '1': [1,2], '2': [0,1,6,4,3], '3': [0,1,6,2,3], '4': [5,6,1,2], '5': [0,5,6,2,3], '6': [0,5,6,4,2,3], '7': [0,1,2], '8': [0,1,2,3,4,5,6], '9': [0,1,2,3,5,6] }
const characters = computed(() => props.value.replace(':', '').padStart(4, '0').slice(-4).split(''))
</script>

<template>
  <svg class="segment-clock" viewBox="0 0 196 78" role="img" :aria-label="value">
    <g v-for="(digit, index) in characters" :key="index" :transform="`translate(${8 + index * 44 + (index > 1 ? 12 : 0)} 4)`">
      <polygon v-for="(points, segment) in segments" :key="segment" :points="points" :class="{ lit: digits[digit]?.includes(segment) }" />
    </g>
    <g class="lit"><circle cx="98" cy="28" r="3.5" /><circle cx="98" cy="52" r="3.5" /></g>
  </svg>
</template>

<style scoped>
.segment-clock { width: 100%; display: block; overflow: visible; }
polygon { fill: #391a17; }
.lit { fill: #ff4637; filter: drop-shadow(0 0 2px #ff321a99); }
</style>
