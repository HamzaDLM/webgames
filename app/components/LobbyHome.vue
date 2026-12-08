<script setup lang="ts">
import { useAppLanguage } from '~/composables/useAppLanguage'
const { t } = useAppLanguage()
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
type PlayableGame = 'defusal' | 'dual-pacman' | 'battleship'
const selectedTitle = computed(() => t(games.find(game => game.id === lobby.room?.selectedGame)?.title ?? 'Game settings'))
const seats = computed(() => ([1, 2] as const).map(seat => ({
  seat,
  player: lobby.room?.players.find(player => player.seat === seat),
})))
const hasPlayers = computed(() => lobby.connectedPlayers.length >= MIN_PLAYERS_TO_SELECT)
const selectionLabel = computed(() => {
  if (!lobby.room) return t('Connecting…')
  if (!hasPlayers.value) return t('Select game')
  if (lobby.connection !== 'live') return t('Reconnecting…')
  if (lobby.room.match || lobby.room.pacman || lobby.room.battleship) return t('Resume game')
  if (lobby.room.selectedGame) return t('Game settings')
  if (!lobby.isHost) return t('Waiting for host')
  return t('Select game')
})
const selfReady = computed(() => !!lobby.self?.ready)
const canStart = computed(() => lobby.canChoose && (lobby.connectedPlayers.length === 1 || lobby.connectedPlayers.every(player => player.ready)))
watch(() => lobby.room?.battleship?.id, (id) => { if (id) void navigateTo('/games/battleship') }, { immediate: true })
watch(() => lobby.room?.pacman?.id, (id) => { if (id) void navigateTo('/games/dual-pacman') }, { immediate: true })
watch(() => lobby.room?.match?.id, (id) => { if (id) void navigateTo('/games/defusal') }, { immediate: true })

async function chooseGame(game: PlayableGame) {
  if (!lobby.room) return
  if (lobby.room.battleship) { await navigateTo('/games/battleship'); return }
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
  <div class="lounge app-shell min-h-dvh" :class="`theme-${theme}`">
    <div class="site-wrap simple-home">
      <header class="site-header flex items-center justify-between gap-4">
        <NuxtLink to="/" class="brand flex items-center gap-3" aria-label="둘이서 home">
          <img class="brand-icon" src="/icon-192.png?v=2" alt="" width="48" height="48" />
          <span>둘이서</span>
        </NuxtLink>
        <div class="flex items-center gap-3"><LanguageSwitch /><button class="footer-link" @click="signOut">{{ t('Sign out') }}</button></div>
      </header>

      <main id="main-content" class="simple-main">
        <h1 class="sr-only">{{ t('Games') }}</h1>
        <div class="player-seats" role="status" aria-live="polite" :aria-label="t('Players')">
          <div v-for="entry in seats" :key="entry.seat" class="player-seat" :class="{ online: entry.player?.connected && lobby.connection === 'live' }">
            <span class="seat-avatar" aria-hidden="true"><AppIcon name="user" :size="28" /><i class="seat-presence" /></span>
            <div><strong>{{ entry.player?.name ?? (entry.seat === 1 ? 'Hamza' : 'Chaewon') }}</strong><span>{{ entry.player?.connected && lobby.connection === 'live' ? entry.player.id === lobby.room?.selfId ? t('You') : t('Connected') : t('Waiting…') }}</span></div>
          </div>
        </div>
        <p v-if="lobby.error && !dialog" class="small-note mb-4" role="status">{{ t(lobby.error) }}</p>

        <section class="game-boxes" :aria-label="t('Games')">
          <article v-for="game in games" :key="game.id" :class="[game.available ? 'featured-game' : 'upcoming-game', { 'game-waiting': !!lobby.room && !hasPlayers, 'game-selected': lobby.room?.selectedGame === game.id }]">
            <GameArtwork :variant="game.id" :compact="!game.available" plain />
            <div class="game-details">
              <h2 class="game-box-title">{{ t(game.title) }}</h2>
              <button v-if="game.available" class="button game-button mt-4 w-full" :disabled="!lobby.room || lobby.busy || lobby.connection !== 'live' || (!lobby.canChoose && lobby.room.selectedGame !== game.id)" @click="chooseGame(game.id as PlayableGame)"><AppIcon :name="!lobby.room || hasPlayers ? 'spark' : 'lock'" :size="17" />{{ lobby.room?.selectedGame && lobby.room.selectedGame !== game.id ? t('Select game') : selectionLabel }}</button>
              <p v-else class="small-note mt-1">{{ t('Coming soon') }}</p>
            </div>
          </article>
        </section>
      </main>

      <footer class="simple-footer">
        <button class="footer-link flex items-center gap-2" @click="dialog = 'install'"><AppIcon name="phone" :size="17" /> {{ t('Add to Home Screen') }}</button>
      </footer>
    </div>

    <AppDialog v-if="dialog === 'install'" :theme="theme" :title="t('Add to Home Screen')" @close="closeDialog">
      <ol class="install-steps grid gap-3"><li>{{ t('Open this website in Safari on your iPhone.') }}</li><li>{{ t('Open Share and choose Add to Home Screen.') }}</li><li>{{ t('Enable Open as Web App if shown, then tap Add.') }}</li></ol>
    </AppDialog>

    <AppDialog v-if="dialog === 'briefing'" :theme="theme"  :title="selectedTitle" @close="closeDialog">
      <template v-if="lobby.room?.selectedGame === 'defusal'">
      <p class="small-note mt-3">{{ t('{count} panels · {minutes} minutes · 3 strikes', { count: BOMB_STAGE.modules, minutes: BOMB_STAGE.seconds / 60 }) }}</p>
      <a class="footer-link inline-block" href="/manuals/defusal-field-manual.pdf" target="_blank" rel="noopener">English manual (PDF) ↗</a>
      <a class="footer-link inline-block" href="/manuals/defusal-field-manual-ko.pdf" target="_blank" rel="noopener" lang="ko">한국어 지침서 (PDF) ↗</a>
      <p class="small-note mt-2">{{ lobby.connectedPlayers.length === 1 ? t('Solo test: you operate the bomb and can open the manual.') : t('Host operates the bomb. The other player gets the manual.') }}</p>
      </template>
      <p v-else-if="lobby.room?.selectedGame === 'battleship'" class="small-note">{{ t('Hide your fleet. Take turns firing. Sink all five ships to win.') }} {{ lobby.connectedPlayers.length === 1 ? t('Sail solo against Captain Nemo.') : t('Your fleets stay secret from each other.') }}</p>
      <p v-else class="small-note">{{ t('Clear every pellet together. Three shared lives. Power pellets let you eat ghosts. Swipe or use the arrow pad to steer.') }}</p>
      <div v-if="lobby.connectedPlayers.length > 1" class="mt-5 grid gap-3">
        <p v-for="player in lobby.connectedPlayers" :key="player.id" class="flex items-center justify-between gap-3 text-sm"><span>{{ player.name }}</span><span class="small-note">{{ player.ready ? t('Ready') : t('Not ready') }}</span></p>
        <button class="button button-secondary" :disabled="lobby.busy" @click="lobby.act({ type: 'ready', ready: !selfReady })">{{ selfReady ? t('Not ready') : t('I’m ready') }}</button>
      </div>
      <p v-if="lobby.error" class="form-error mt-4" role="alert">{{ t(lobby.error) }}</p>
      <button v-if="lobby.isHost" class="button button-primary w-full mt-5" :disabled="!canStart || lobby.busy" @click="startGame">{{ lobby.busy ? t('Starting…') : lobby.room?.selectedGame === 'defusal' ? t('Arm bomb') : t('Start game') }}</button>
      <p v-else class="small-note mt-4">{{ t('Waiting for the host to start.') }}</p>
    </AppDialog>

  </div>
</template>
