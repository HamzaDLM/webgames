<script setup lang="ts">
import { games, MIN_PLAYERS_TO_SELECT } from '#shared/games'
import { BOMB_STAGE } from '#shared/bomb-rules'
import { useLobbyStore } from '~/stores/lobby'

withDefaults(defineProps<{ theme?: 'arcade' | 'console' | 'terminal' }>(), { theme: 'arcade' })
const lobby = useLobbyStore()
async function signOut() {
  await $fetch('/api/auth/logout', { method: 'POST' })
  window.location.assign('/login')
}
const dialog = ref<'install' | 'briefing' | null>(null)
type PlayableGame = 'defusal' | 'dual-pacman'
const selectedTitle = computed(() => games.find(game => game.id === lobby.room?.selectedGame)?.title ?? 'Game settings')
const seats = computed(() => ([1, 2] as const).map(seat => ({
  seat,
  player: lobby.room?.players.find(player => player.seat === seat),
})))
const hasPlayers = computed(() => lobby.connectedPlayers.length >= MIN_PLAYERS_TO_SELECT)
const selectionLabel = computed(() => {
  if (!lobby.room) return 'Connecting…'
  if (!hasPlayers.value) return 'Select game'
  if (lobby.connection !== 'live') return 'Reconnecting…'
  if (lobby.room.match || lobby.room.pacman) return 'Resume game'
  if (lobby.room.selectedGame) return 'Game settings'
  if (!lobby.isHost) return 'Waiting for host'
  return 'Select game'
})
const selfReady = computed(() => !!lobby.self?.ready)
const canStart = computed(() => lobby.canChoose && (lobby.connectedPlayers.length === 1 || lobby.connectedPlayers.every(player => player.ready)))
watch(() => lobby.room?.pacman?.id, (id) => { if (id) void navigateTo('/games/dual-pacman') }, { immediate: true })
watch(() => lobby.room?.match?.id, (id) => { if (id) void navigateTo('/games/defusal') }, { immediate: true })

async function chooseGame(game: PlayableGame) {
  if (!lobby.room) return
  if (lobby.room.match) { await navigateTo('/games/defusal'); return }
  if (lobby.room.pacman) { await navigateTo('/games/dual-pacman'); return }
  if (lobby.room.selectedGame !== game) {
    await lobby.act({ type: 'select', game })
  }
  if (lobby.room.selectedGame === game) dialog.value = 'briefing'
}
async function startGame() {
  await lobby.act({ type: 'start' })
}
function closeDialog() {
  if (!lobby.busy) dialog.value = null
}
onMounted(() => { void lobby.restore() })
</script>

<template>
  <div class="lounge min-h-dvh" :class="`theme-${theme}`">
    <div class="site-wrap simple-home">
      <header class="site-header flex items-center justify-between gap-4">
        <NuxtLink to="/" class="brand flex items-center gap-3" aria-label="Common Room home">
          <span class="brand-mark" aria-hidden="true"><i /><i /><i /><i /></span>
          <span>common<span class="brand-break">room</span><span class="brand-period">.</span></span>
        </NuxtLink>
        <button class="footer-link" @click="signOut">Sign out</button>
      </header>

      <main id="main-content" class="simple-main">
        <h1 class="sr-only">Games</h1>
        <div class="player-seats" role="status" aria-live="polite" aria-label="Players">
          <div v-for="entry in seats" :key="entry.seat" class="player-seat" :class="{ online: entry.player?.connected && lobby.connection === 'live' }">
            <span class="seat-avatar" aria-hidden="true"><AppIcon name="user" :size="28" /><i class="seat-presence" /></span>
            <div><strong>{{ entry.player?.name ?? (entry.seat === 1 ? 'Hamza' : 'Chae') }}</strong><span>{{ entry.player?.connected && lobby.connection === 'live' ? entry.player.id === lobby.room?.selfId ? 'You' : 'Connected' : 'Waiting…' }}</span></div>
          </div>
        </div>
        <p v-if="lobby.error && !dialog" class="small-note mb-4" role="status">{{ lobby.error }}</p>

        <section class="game-boxes" aria-label="Games">
          <article v-for="game in games" :key="game.id" :class="[game.available ? 'featured-game' : 'upcoming-game', { 'game-waiting': !!lobby.room && !hasPlayers, 'game-selected': lobby.room?.selectedGame === game.id }]">
            <GameArtwork :variant="game.id" :compact="!game.available" plain />
            <div class="game-details">
              <h2 class="game-box-title">{{ game.title }}</h2>
              <button v-if="game.available" class="button game-button mt-4 w-full" :disabled="!lobby.room || lobby.busy || lobby.connection !== 'live' || (!lobby.canChoose && lobby.room.selectedGame !== game.id)" @click="chooseGame(game.id as PlayableGame)"><AppIcon :name="!lobby.room || hasPlayers ? 'spark' : 'lock'" :size="17" />{{ lobby.room?.selectedGame && lobby.room.selectedGame !== game.id ? 'Select game' : selectionLabel }}</button>
              <p v-else class="small-note mt-1">Coming soon</p>
            </div>
          </article>
        </section>
      </main>

      <footer class="simple-footer">
        <button class="footer-link flex items-center gap-2" @click="dialog = 'install'"><AppIcon name="phone" :size="17" /> Add to Home Screen</button>
      </footer>
    </div>

    <AppDialog v-if="dialog === 'install'" :theme="theme" title="Add to Home Screen" @close="closeDialog">
      <ol class="install-steps grid gap-3"><li>Open this website in <strong>Safari</strong> on your iPhone.</li><li>Open <strong>Share</strong> and choose <strong>Add to Home Screen</strong>.</li><li>Enable <strong>Open as Web App</strong> if shown, then tap <strong>Add</strong>.</li></ol>
    </AppDialog>

    <AppDialog v-if="dialog === 'briefing'" :theme="theme"  :title="selectedTitle" @close="closeDialog">
      <template v-if="lobby.room?.selectedGame === 'defusal'">
      <p class="small-note mt-3">{{ BOMB_STAGE.modules }} panels · {{ BOMB_STAGE.seconds / 60 }} minutes · 3 strikes</p>
      <a class="footer-link inline-block" href="/manuals/defusal-field-manual.pdf" target="_blank" rel="noopener">English manual (PDF) ↗</a>
      <a class="footer-link inline-block" href="/manuals/defusal-field-manual-ko.pdf" target="_blank" rel="noopener" lang="ko">한국어 지침서 (PDF) ↗</a>
      <p class="small-note mt-2">{{ lobby.connectedPlayers.length === 1 ? 'Solo test: you operate the bomb and can open the manual.' : 'Host operates the bomb. The other player gets the manual.' }}</p>
      </template>
      <p v-else class="small-note">Clear every pellet together. Three shared lives. Power pellets let you eat ghosts. Swipe or use the arrow pad to steer.</p>
      <div v-if="lobby.connectedPlayers.length > 1" class="mt-5 grid gap-3">
        <p v-for="player in lobby.connectedPlayers" :key="player.id" class="flex items-center justify-between gap-3 text-sm"><span>{{ player.name }}</span><span class="small-note">{{ player.ready ? 'Ready' : 'Not ready' }}</span></p>
        <button class="button button-secondary" :disabled="lobby.busy" @click="lobby.act({ type: 'ready', ready: !selfReady })">{{ selfReady ? 'Not ready' : 'I’m ready' }}</button>
      </div>
      <p v-if="lobby.error" class="form-error mt-4" role="alert">{{ lobby.error }}</p>
      <button v-if="lobby.isHost" class="button button-primary w-full mt-5" :disabled="!canStart || lobby.busy" @click="startGame">{{ lobby.busy ? 'Starting…' : lobby.room?.selectedGame === 'defusal' ? 'Arm bomb' : 'Start game' }}</button>
      <p v-else class="small-note mt-4">Waiting for the host to start.</p>
    </AppDialog>

  </div>
</template>
