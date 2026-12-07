<script setup lang="ts">
import { useAppLanguage } from '~/composables/useAppLanguage'
const { t } = useAppLanguage()
import { FLEET, shipCells } from '#shared/types/battleship'
import type { Ship, Shot } from '#shared/types/battleship'
const props = defineProps<{ fleet: Ship[]; shots: Shot[]; interactive?: boolean; preview?: number[]; invalid?: boolean; effect?: Shot | null; label: string }>()
defineEmits<{ pick: [cell: number] }>()
const letters = 'ABCDEFGHIJ'
const marks = computed(() => new Map(props.shots.map(shot => [shot.cell, shot])))
function shipStyle(ship: Ship) {
  const size = FLEET.find(spec => spec.id === ship.id)!.size
  return { left: `${ship.x * 10}%`, top: `${ship.y * 10}%`, width: `${size * 10}%`, height: '10%', transform: ship.vertical ? 'translateX(calc(100% / ' + size + ')) rotate(90deg)' : undefined }
}
function description(cell: number) {
  const shot = marks.value.get(cell)
  return `${letters[Math.floor(cell / 10)]}${cell % 10 + 1}${shot ? `, ${t(shot.result)}` : ''}`
}
</script>
<template>
  <div class="naval-chart" :class="{ 'chart-shake': effect && effect.result !== 'miss' }">
    <div class="chart-numbers"><span v-for="n in 10" :key="n">{{ n }}</span></div>
    <div class="chart-letters"><span v-for="letter in letters" :key="letter">{{ letter }}</span></div>
    <div class="naval-grid" :aria-label="label">
      <button v-for="(_, cell) in 100" :key="cell" :disabled="!interactive || !!marks.get(cell)" :aria-label="description(cell)" :class="{ preview: preview?.includes(cell), invalid: invalid && preview?.includes(cell), 'was-hit': marks.get(cell)?.result !== 'miss' && marks.has(cell), 'was-miss': marks.get(cell)?.result === 'miss' }" @click="$emit('pick', cell)">
        <span v-if="marks.has(cell) && marks.get(cell)?.result !== 'miss'" class="shot-mark">×</span>
      </button>
      <div class="ship-layer" aria-hidden="true">
        <div v-for="ship in fleet" :key="ship.id" class="sea-ship" :style="shipStyle(ship)" :class="{ wreck: shipCells(ship).every(cell => marks.has(cell)) }"><NavalShip :kind="ship.id" /></div>
      </div>
      <div v-if="effect" :key="effect.id" class="sea-impact" :class="effect.result" :style="{ left: `${effect.cell % 10 * 10 + 5}%`, top: `${Math.floor(effect.cell / 10) * 10 + 5}%` }" aria-hidden="true"><i/><i/><i/><b>✦</b><em/></div>
    </div>
  </div>
</template>
<style scoped>
.naval-chart { position: relative; padding: 21px 0 0 20px; }
.chart-numbers { position: absolute; top: 0; left: 20px; right: 0; display: grid; grid-template-columns: repeat(10,1fr); }
.chart-letters { position: absolute; top: 21px; bottom: 0; left: 0; display: grid; grid-template-rows: repeat(10,1fr); }
.chart-numbers span,.chart-letters span { text-align: center; align-self: center; color: #a4d1d6; font: 10px ui-monospace,monospace; }
.naval-grid { position: relative; display: grid; grid-template-columns: repeat(10,1fr); aspect-ratio: 1; background: radial-gradient(ellipse at 30% 20%,#326c7a55,transparent 75%),#144354; border: 1px solid #789ba660; box-shadow: 0 8px 24px #00000035; }
.naval-grid button { aspect-ratio: 1; position: relative; border-right: 1px solid #7fd8dc26; border-bottom: 1px solid #7fd8dc26; cursor: crosshair; min-width: 0; padding: 0; color: white; background: transparent; }
.naval-grid button:disabled { cursor: default; }
.naval-grid button:focus-visible { outline: 2px solid #ffe4a0; outline-offset: -2px; z-index: 4; }
.naval-grid button:not(:disabled):hover { background: #98e3e12b; }
.naval-grid button.preview { background: #81efd75c; }.naval-grid button.invalid { background: #fa755e66; }
.shot-mark { position: relative; z-index: 3; display: grid; place-items: center; height: 100%; font: bold clamp(18px,4vw,27px) ui-monospace,monospace; pointer-events: none; }
.was-hit .shot-mark { color: #ffb264; text-shadow: 0 0 10px #ff5b24; }.was-hit { background: #d158302d!important; }.naval-grid button.was-miss { background: #78949b65; box-shadow: inset 0 0 0 1px #abc6c421; }
.ship-layer { position: absolute; inset: 0; pointer-events: none; }.sea-ship { position: absolute; transform-origin: top left; padding: 2px; }.sea-ship.wreck { filter: brightness(.5) sepia(.7); opacity: .8; }
.sea-impact { position: absolute; z-index: 5; width: 0; height: 0; pointer-events: none; }.sea-impact i { position: absolute; width: 35px; height: 35px; margin: -17px; border: 2px solid #c7f5ff; border-radius: 50%; animation: ripple 1.6s ease-out both; }.sea-impact i:nth-child(2) { animation-delay: .12s; }.sea-impact i:nth-child(3) { animation-delay: .25s; }.sea-impact b { position: absolute; left: -28px; top: -34px; font-size: 58px; color: #d4f4ff; animation: splash .9s ease-out both; }.sea-impact.hit b,.sea-impact.sunk b { color: #fff3af; text-shadow: 0 0 15px #ffb123,0 0 30px #f75b18,0 0 50px #fa4a11; }.sea-impact.hit i,.sea-impact.sunk i { border-color: #ffbb65; }.sea-impact em { position: absolute; width: 40px; height: 40px; border-radius: 50%; margin: -20px; background: #101e28; filter: blur(7px); animation: smoke 2s .15s both; }.sea-impact.miss em { background: #bfefff; opacity: .5; }
.chart-shake { animation: sea-shake .35s ease-out; }
@keyframes ripple { from { transform: scale(.2); opacity: 1; } to { transform: scale(3.5); opacity: 0; } }
@keyframes splash { 0% { transform: scale(.1); opacity: 0; } 20% { transform: scale(1.4); opacity: 1; } 100% { transform: scale(.7) translateY(-20px); opacity: 0; } }
@keyframes smoke { from { transform: scale(.3); opacity: 0; } 30% { opacity: .7; } to { transform: translateY(-45px) scale(2); opacity: 0; } }
@keyframes sea-shake { 20% { transform: translateX(-3px); } 40% { transform: translateX(3px); } 60% { transform: translateX(-2px); } }
@media (prefers-reduced-motion: reduce) { *,*::before,*::after { animation: none!important; }.sea-impact { display: none; } }
</style>
