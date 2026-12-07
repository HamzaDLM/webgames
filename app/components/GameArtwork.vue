<script setup lang="ts">
import { useId } from 'vue'
defineProps<{ variant?: string; compact?: boolean; plain?: boolean }>()
const artworkId = useId()
</script>

<template>
  <div class="game-art" :class="[`art-${variant ?? 'defusal'}`, { 'art-compact': compact }]" aria-hidden="true">
    <template v-if="variant === 'dual-pacman'">
      <svg viewBox="0 0 540 310" class="maze-art" fill="none">
        <path d="M25 35h160v65H85v110h110v65H25M515 35H355v65h100v110H345v65h170M235 20v80h70V20M235 290v-80h70v80" stroke="#6170dc" stroke-width="6" stroke-linejoin="round" />
        <g fill="#f2ead0"><circle v-for="x in [105, 150, 195, 240, 285, 330, 375, 420]" :key="x" :cx="x" cy="155" r="4" /></g>
        <path d="M167 145 197 127a35 35 0 1 0 0 36Z" fill="#f4d45b" transform="translate(-45 10)" />
        <path d="M167 145 197 127a35 35 0 1 0 0 36Z" fill="#a4e4ec" transform="translate(535 300) rotate(180)" />
        <path d="M250 166v-29a20 20 0 0 1 40 0v29l-10-7-10 7-10-7Z" fill="#f27c9c" />
        <g fill="white"><ellipse cx="264" cy="138" rx="5" ry="7" /><ellipse cx="279" cy="138" rx="5" ry="7" /></g>
        <g fill="#22263b"><circle cx="265" cy="139" r="2.5" /><circle cx="280" cy="139" r="2.5" /></g>
      </svg>
    </template>
    <template v-else-if="!variant || variant === 'defusal'">
      <div class="art-orbit orbit-one" /><div class="art-orbit orbit-two" />
      <span v-if="!plain" class="art-caption">EVERY SECOND IS A CONVERSATION.</span>
      <svg class="bomb-console" viewBox="0 0 540 310" fill="none">
        <defs>
          <linearGradient :id="`${artworkId}-device`" x1="110" y1="20" x2="440" y2="300" gradientUnits="userSpaceOnUse"><stop stop-color="#363b35" /><stop offset="1" stop-color="#111714" /></linearGradient>
          <linearGradient :id="`${artworkId}-metal`" x1="155" y1="60" x2="275" y2="255" gradientUnits="userSpaceOnUse"><stop stop-color="#758078" /><stop offset="1" stop-color="#48564c" /></linearGradient>
        </defs>
        <g transform="rotate(-8 270 155)">
          <rect x="99" y="33" width="350" height="252" rx="25" fill="#000" opacity=".17" />
          <rect x="86" y="19" width="350" height="252" rx="22" :fill="`url(#${artworkId}-device)`" stroke="#71806d" stroke-width="2" />
          <rect x="101" y="35" width="320" height="220" rx="10" stroke="#8c9a83" stroke-opacity=".32" />
          <circle cx="110" cy="43" r="3" fill="#939e88" /><circle cx="412" cy="43" r="3" fill="#939e88" /><circle cx="110" cy="246" r="3" fill="#939e88" /><circle cx="412" cy="246" r="3" fill="#939e88" />
          <rect x="119" y="53" width="158" height="65" rx="5" fill="#0a100d" stroke="#596452" />
          <text x="198" y="99" fill="#e6fc91" font-size="42" font-family="monospace" font-weight="bold" text-anchor="middle">04:59</text>
          <rect x="291" y="53" width="112" height="65" rx="5" fill="#404a3b" />
          <path d="m347 64 20 35h-40z" stroke="#cad3a6" stroke-width="2" /><path d="M347 76v10m0 5v1" stroke="#cad3a6" stroke-width="3" stroke-linecap="round" />
          <rect x="119" y="132" width="158" height="104" rx="5" :fill="`url(#${artworkId}-metal)`" />
          <path d="M134 148c63-5 2 72 126 66" stroke="#17231b" stroke-width="10" /><path d="M134 148c63-5 2 72 126 66" stroke="#ed7454" stroke-width="6" />
          <path d="M134 178c68 55 60-41 126-26" stroke="#17231b" stroke-width="10" /><path d="M134 178c68 55 60-41 126-26" stroke="#e9cc68" stroke-width="6" />
          <path d="M134 215c42-41 68-4 126-33" stroke="#17231b" stroke-width="10" /><path d="M134 215c42-41 68-4 126-33" stroke="#9fd4e0" stroke-width="6" />
          <g fill="#d4d7b8"><rect x="126" y="143" width="8" height="12" rx="2" /><rect x="126" y="172" width="8" height="12" rx="2" /><rect x="126" y="209" width="8" height="12" rx="2" /><rect x="260" y="146" width="8" height="12" rx="2" /><rect x="260" y="176" width="8" height="12" rx="2" /><rect x="260" y="208" width="8" height="12" rx="2" /></g>
          <rect x="291" y="132" width="112" height="104" rx="5" fill="#4c5645" />
          <g fill="#bec7a6" stroke="#1c241c" stroke-width="2"><rect x="302" y="144" width="39" height="36" rx="4" /><rect x="351" y="144" width="39" height="36" rx="4" /><rect x="302" y="189" width="39" height="36" rx="4" /><rect x="351" y="189" width="39" height="36" rx="4" /></g>
          <g stroke="#303a2b" stroke-width="2.5"><path d="m314 162 7-10 7 10-7 10zM361 155h17m-8-4v20M313 200h15v14h-15zM362 207h15m-7-8v16" /></g>
        </g>
        <path d="m429 103 20-12m-9 37 24 1M105 268l-13 18" stroke="currentColor" stroke-width="3" stroke-linecap="round" />
      </svg>
      <span v-if="!plain" class="art-sticker">DON’T<br> PANIC.</span>
    </template>
    <template v-else-if="variant === 'mind-meld'">
      <svg viewBox="0 0 240 160"><path d="M50 106V60c0-25 34-35 47-12 15-23 49-13 49 12v46c0 25-35 35-49 12-14 23-47 13-47-12Z" fill="currentColor" opacity=".23" /><path d="M105 106V60c0-25 34-35 47-12 15-23 49-13 49 12v46c0 25-35 35-49 12-14 23-47 13-47-12Z" stroke="currentColor" stroke-width="3" /><path d="M82 72h20m-10-10v20m63-9 10 10 10-10" stroke="currentColor" stroke-width="3" stroke-linecap="round" /></svg>
    </template>
    <template v-else>
      <svg viewBox="0 0 240 160"><circle cx="120" cy="80" r="16" fill="currentColor" /><g stroke="currentColor" stroke-width="3" fill="none"><path d="M88 51a43 43 0 0 0 0 58m64-58a43 43 0 0 1 0 58M71 34a67 67 0 0 0 0 92m98-92a67 67 0 0 1 0 92M54 17a91 91 0 0 0 0 126m132-126a91 91 0 0 1 0 126" /></g></svg>
    </template>
  </div>
</template>
