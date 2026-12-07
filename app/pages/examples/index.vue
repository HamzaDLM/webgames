<script setup lang="ts">
useHead({ title: 'Choose a direction — Common Room' })
const directions = [
  { id: 'arcade', title: 'The arcade lounge', label: 'PLAYFUL · SOCIAL · WARM', first: 'Great games.', second: 'Better together.', room: 'Bring your people.', description: 'Charcoal, soft lime, rounded panels, and a little personality. A casual home for competitive friends.' },
  { id: 'console', title: 'The clean console', label: 'CALM · CLEAR · CONSIDERED', first: 'A place to play.', second: 'A reason to connect.', room: 'Your room, your rules.', description: 'Cool white, confident blue, and crisp structure. An easy-to-read collection with a polished, app-like feel.' },
  { id: 'terminal', title: 'The mission terminal', label: 'IMMERSIVE · TACTILE · FOCUSED', first: 'Open channel.', second: 'Assemble crew.', room: 'Establish connection.', description: 'Ink black, amber signals, and operational typography. Game night feels like the start of a mission.' },
] as const
</script>

<template>
  <div class="examples-page">
    <div class="examples-wrap">
      <header class="flex items-center justify-between gap-5 mb-14"><NuxtLink to="/" class="font-bold text-lg tracking-tight">common room.</NuxtLink><span class="text-xs text-[#aab3a4]">DESIGN EXPLORATION</span></header>
      <main>
        <p class="text-xs tracking-[.15em] text-[#d3ee9c] font-semibold mb-4">SAME ROOM. THREE DIFFERENT FEELINGS.</p>
        <h1 class="text-[clamp(36px,5.5vw,64px)] leading-[1.05] tracking-[-.05em] font-bold">What should game<br class="hidden sm:block"> night feel like?</h1>
        <p class="text-[#acb3a8] text-base leading-relaxed max-w-xl mt-5 mb-10">Three phone-first directions for the same home and lobby. Open each one to explore the full page. They share the same live rooms, so your lobby travels with you.</p>
        <div class="grid lg:grid-cols-3 gap-6">
          <article v-for="direction in directions" :key="direction.id" class="example-card">
            <div class="mini-preview lounge" :class="`theme-${direction.id}`" aria-hidden="true">
              <div class="mini-brand">common room.</div><p class="mini-eyebrow">{{ direction.label }}</p>
              <h3>{{ direction.first }}<br><span>{{ direction.second }}</span></h3>
              <div class="mini-room"><strong>{{ direction.room }}</strong><div class="mini-button">Create a lobby</div></div>
              <div class="mini-game"><GameArtwork variant="defusal" /></div>
            </div>
            <div class="example-card-copy"><p class="!text-[10px] tracking-[.12em] !mt-0 !mb-2">{{ direction.label }}</p><h2 class="text-2xl tracking-tight font-semibold">{{ direction.title }}</h2><p>{{ direction.description }}</p><NuxtLink :to="`/examples/${direction.id}`" class="button">Explore {{ direction.id }}</NuxtLink></div>
          </article>
        </div>
        <p class="text-sm text-[#9aa592] leading-relaxed mt-8">Still a working title and original illustration. Choose the overall direction first; we can then tune the colors, typography, and density together.</p>
      </main>
    </div>
  </div>
</template>
