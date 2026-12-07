<script setup lang="ts">
import { useAppLanguage } from '~/composables/useAppLanguage'
const { t } = useAppLanguage()
import { GLYPHS } from '#shared/bomb-rules'
import type { BombInput, BombModule } from '#shared/types/bomb'
const props = defineProps<{ panel: BombModule; disabled: boolean }>()
const emit = defineEmits<{ submit: [input: BombInput] }>()
const switches = ref([false, false, false, false])
const glyphFor = (id: string) => GLYPHS.find(glyph => glyph.id === id)
</script>

<template>
  <div v-if="panel.solved" class="panel-secured"><AppIcon name="check" :size="42" /><strong>{{ t('Panel secured') }}</strong><span>{{ t('Output') }} <b>{{ panel.output }}</b></span></div>
  <div v-else-if="panel.kind === 'wires'" class="wire-panel">
    <p class="panel-instruction">{{ t('Cut one wire.') }}</p>
    <button v-for="wire in panel.wires" :key="wire.id" class="wire-row" :class="{ cut: wire.cut }" :disabled="disabled || wire.cut" :aria-label="`${wire.cut ? t('Cut') : t('Cut wire')} ${wire.label}, ${t(wire.color)}`" @click="emit('submit', { kind: 'wires', wireId: wire.id })">
      <span class="wire-label">{{ String(wire.label).padStart(2, '0') }}</span>
      <svg class="wire-cable" :class="`wire-${t(wire.color)}`" viewBox="0 0 200 34" fill="none" aria-hidden="true"><rect x="0" y="7" width="10" height="20" rx="3" fill="#8b9488" /><rect x="190" y="7" width="10" height="20" rx="3" fill="#8b9488" /><path v-if="!wire.cut" d="M10 17C62 3 138 31 190 17" stroke="currentColor" stroke-width="8" /><path v-else d="M10 17C45 7 76 12 86 8M114 26C139 28 163 23 190 17" stroke="currentColor" stroke-width="8" /></svg>
      <span class="wire-name">{{ wire.cut ? t('Cut') : t(wire.color) }}</span>
    </button>
  </div>
  <div v-else-if="panel.kind === 'glyphs'" class="glyph-panel">
    <p class="panel-instruction">{{ t('Enter the glyphs in order.') }} {{ panel.entered.length }} / {{ panel.glyphs.length }}</p>
    <div class="glyph-buttons"><button v-for="glyph in panel.glyphs" :key="glyph" :disabled="disabled || panel.entered.includes(glyph)" :class="{ entered: panel.entered.includes(glyph) }" :aria-label="glyphFor(glyph)?.name" @click="emit('submit', { kind: 'glyphs', glyph })"><span class="glyph-symbol">{{ glyphFor(glyph)?.symbol }}</span><span>{{ glyphFor(glyph)?.name }}</span><span v-if="panel.entered.includes(glyph)" class="glyph-order">{{ panel.entered.indexOf(glyph) + 1 }}</span></button></div>
  </div>
  <div v-else-if="panel.kind === 'memory'" class="memory-panel">
    <p class="panel-instruction">{{ t('Round {round} / {total} · Remember your last press.', { round: panel.round + 1, total: panel.rounds }) }}</p>
    <div class="memory-display" :aria-label="t('Display number')">{{ panel.display }}</div>
    <div class="memory-buttons"><button v-for="(label, position) in panel.labels" :key="position" :disabled="disabled" :aria-label="t('Position {position}, label {label}', { position: position + 1, label })" @click="emit('submit', { kind: 'memory', position: position + 1 })"><strong>{{ label }}</strong><span>{{ t('pos {position}', { position: position + 1 }) }}</span></button></div>
    <div class="round-progress" :aria-label="t('{count} rounds complete', { count: panel.round })"><span v-for="round in panel.rounds" :key="round" :class="{ complete: round <= panel.round }" /></div>
  </div>
  <div v-else-if="panel.kind === 'switches'" class="switch-panel">
    <p class="panel-instruction">{{ t('Target') }} <strong>{{ panel.target }}</strong></p>
    <div class="switch-buttons"><button v-for="(weight, index) in panel.weights" :key="weight" :disabled="disabled" :aria-pressed="switches[index]" :class="{ enabled: switches[index] }" :aria-label="t('Weight {weight}', { weight })" @click="switches[index] = !switches[index]"><strong>{{ weight }}</strong><span class="switch-track"><i /></span><span>{{ switches[index] ? t('On') : t('Off') }}</span></button></div>
    <button class="button button-primary w-full mt-6" :disabled="disabled" @click="emit('submit', { kind: 'switches', enabled: [...switches] })">{{ t('Verify') }}</button>
  </div>
</template>
