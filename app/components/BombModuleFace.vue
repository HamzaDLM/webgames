<script setup lang="ts">
import { GLYPHS } from '#shared/bomb-rules'
import type { BombModule } from '#shared/types/bomb'
defineProps<{ panel: BombModule }>()
const colors = { red: '#b82822', blue: '#2858af', yellow: '#e5c335', white: '#e4dfcd' }
const glyph = (id: string) => GLYPHS.find(g => g.id === id)?.symbol
</script>

<template>
  <div class="hardware-face" :class="`face-${panel.kind}`" aria-hidden="true">
    <svg v-if="panel.kind === 'wires'" viewBox="0 0 160 110" preserveAspectRatio="none">
      <rect x="5" y="2" width="13" height="106" rx="2" fill="#49453e" /><rect x="142" y="2" width="13" height="106" rx="2" fill="#49453e" />
      <g v-for="(wire, index) in panel.wires" :key="wire.id" :transform="`translate(0 ${10 + index * (84 / Math.max(1, panel.wires.length - 1))})`">
        <rect x="3" y="-5" width="17" height="10" rx="2" fill="#aca696" /><rect x="140" y="-5" width="17" height="10" rx="2" fill="#aca696" />
        <path :d="wire.cut ? 'M19 0Q35 -9 64 -3M94 7Q120 9 141 0' : `M19 0C48 ${index % 2 ? 19 : -19} 106 ${index % 2 ? -18 : 18} 141 0`" stroke="#211e1a" stroke-width="6" fill="none" />
        <path :d="wire.cut ? 'M19 0Q35 -9 64 -3M94 7Q120 9 141 0' : `M19 0C48 ${index % 2 ? 19 : -19} 106 ${index % 2 ? -18 : 18} 141 0`" :stroke="colors[wire.color]" stroke-width="4" fill="none" />
        <text x="11" y="2.5" font-size="7" font-family="monospace" text-anchor="middle" fill="#25221c">{{ wire.label }}</text>
      </g>
    </svg>
    <div v-else-if="panel.kind === 'glyphs'" class="face-keypad"><span v-for="id in panel.glyphs" :key="id" :class="{ pressed: panel.entered.includes(id) }">{{ glyph(id) }}</span></div>
    <template v-else-if="panel.kind === 'memory'"><div class="face-screen">{{ panel.display }}</div><div class="face-number-keys"><span v-for="(label, index) in panel.labels" :key="index">{{ label }}</span></div><div class="face-rounds"><i v-for="round in panel.rounds" :key="round" :class="{ complete: round <= panel.round }" /></div></template>
    <template v-else><div class="face-target">TARGET <b>{{ panel.target }}</b></div><div class="face-toggles"><span v-for="weight in panel.weights" :key="weight"><i /><b>{{ weight }}</b></span></div></template>
  </div>
</template>
