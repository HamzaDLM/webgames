<script setup lang="ts">
import type { ShipId } from '#shared/types/battleship'
withDefaults(defineProps<{ kind?: ShipId }>(), { kind: 'battleship' })
const id = useId()
</script>
<template>
  <svg viewBox="0 0 240 60" fill="none" class="naval-ship" aria-hidden="true">
    <defs>
      <linearGradient :id="`${id}-hull`" x1="0" y1="8" x2="0" y2="52" gradientUnits="userSpaceOnUse"><stop stop-color="#e1e9e3"/><stop offset=".38" stop-color="#9baeb0"/><stop offset=".55" stop-color="#5e7b86"/><stop offset="1" stop-color="#203e50"/></linearGradient>
      <linearGradient :id="`${id}-deck`"><stop stop-color="#789194"/><stop offset=".5" stop-color="#c6d1bc"/><stop offset="1" stop-color="#607c85"/></linearGradient>
    </defs>
    <g v-if="kind === 'submarine'">
      <path d="M15 30C15 12 38 12 65 12H180Q215 12 230 30Q215 48 180 48H65Q15 48 15 30Z" :fill="`url(#${id}-hull)`" stroke="#102e3d" stroke-width="2"/>
      <path d="M35 30H220M58 14V46M177 13V47" stroke="#e1faff" stroke-opacity=".22"/>
      <path d="M30 7V53L50 40V20Z" fill="#385b69"/>
      <rect x="99" y="20" width="40" height="20" rx="8" fill="#203c48" stroke="#93b5ba"/>
      <path d="M116 22V10h13M119 37v11" stroke="#afc3bf" stroke-width="4"/>
      <circle cx="169" cy="30" r="7" stroke="#324d5a" stroke-width="3"/>
    </g>
    <g v-else>
      <path d="M12 12H173Q206 12 236 30Q206 48 173 48H12L5 40V20Z" :fill="`url(#${id}-hull)`" stroke="#173442" stroke-width="2"/>
      <path d="M22 18H168Q195 18 221 30Q195 42 168 42H22Z" :fill="`url(#${id}-deck)`" stroke="#dfebe0" stroke-opacity=".5"/>
      <template v-if="kind === 'carrier'">
        <path d="M20 14H183L211 30 180 46H20Z" fill="#344c55" stroke="#c5d5ce"/>
        <path d="M27 29H194M40 17V43M80 17V43M28 34H165" stroke="#e8d5a0" stroke-width="1" stroke-dasharray="6 4"/>
        <rect x="90" y="8" width="59" height="10" rx="2" fill="#9fb3ac"/>
        <path v-for="x in [54,84,114,144]" :key="x" :d="`M${x} 23l-3 5-9 3 9 2 3 5 2-5 5-2-5-3Z`" fill="#c3d6d7"/>
      </template>
      <template v-else>
        <rect x="85" y="19" width="69" height="22" rx="3" fill="#456371" stroke="#c3d2c8"/>
        <rect x="112" y="23" width="34" height="14" rx="2" fill="#c2cfc0"/>
        <rect x="94" y="24" width="12" height="12" rx="2" fill="#172f3a"/>
        <path d="M127 12v36M117 30h25" stroke="#e4ead6" stroke-width="2"/>
        <g v-for="x in (kind === 'destroyer' ? [177] : [54,177])" :key="x">
          <path :d="`M${x-10} 23h18l7 7-7 7h-18Z`" fill="#9badab" stroke="#314d5b"/>
          <path :d="`M${x+5} 27h27m-27 6h27`" stroke="#d5ded2" stroke-width="3"/>
        </g>
        <g fill="#d5dfd3"><circle cx="32" cy="22" r="3"/><circle cx="32" cy="38" r="3"/><circle cx="77" cy="22" r="3"/><circle cx="77" cy="38" r="3"/></g>
      </template>
    </g>
  </svg>
</template>
<style scoped>
.naval-ship { width: 100%; height: 100%; overflow: visible; filter: drop-shadow(0 5px 3px #001821aa); }
</style>
