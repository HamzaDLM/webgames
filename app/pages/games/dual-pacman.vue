<script setup lang="ts">
import { useAppLanguage } from '~/composables/useAppLanguage'
const { t } = useAppLanguage()
import { MAZE, MAZE_WIDTH, MAZE_HEIGHT, isPassage } from '#shared/pacman-rules'
import type { Direction } from '#shared/types/pacman'
import { useLobbyStore } from '~/stores/lobby'

const lobby = useLobbyStore()
const match = computed(() => lobby.room?.pacman)
const me = computed(() => match.value?.players.find(p => p.id === lobby.room?.selfId))
const teammateLeft = computed(() => match.value?.players.some(p => !lobby.room?.players.some(member => member.id === p.id)))
const showExit = ref(false)
const initialized = ref(false)
const wanted = ref<Direction | null>(null)
const controls: { direction: Direction; arrow: string; key: string }[] = [
  { direction: 'up', arrow: '↑', key: '↑ / W' }, { direction: 'left', arrow: '←', key: '← / A' },
  { direction: 'down', arrow: '↓', key: '↓ / S' }, { direction: 'right', arrow: '→', key: '→ / D' },
]
const rotations = { right: 0, down: 90, left: 180, up: 270 }
const colors = ['#f5d65f', '#9ce7ef']
const ghostColors = ['#f07fa2', '#b69bff', '#ffad72']
const walls = MAZE.flatMap((row, y) => [...row].flatMap((cell, x) => cell === '#' ? [{ x, y }] : []))
const outlines = walls.map(({ x, y }) => [
  isPassage(x, y - 1) ? `M${x} ${y}h1` : '', isPassage(x, y + 1) ? `M${x} ${y + 1}h1` : '',
  isPassage(x - 1, y) ? `M${x} ${y}v1` : '', isPassage(x + 1, y) ? `M${x + 1} ${y}v1` : '',
].join(' ')).join(' ')
const controllable = computed(() => match.value?.status === 'active' && !match.value.paused && lobby.connection === 'live' && !showExit.value)
const remaining = computed(() => (match.value?.pellets.length ?? 0) + (match.value?.powerPellets.length ?? 0))
const readyForReplay = computed(() => lobby.canChoose && !lobby.busy && (lobby.connectedPlayers.length === 1 || lobby.connectedPlayers.every(p => p.ready)))
function steer(direction: Direction) {
  if (!controllable.value) return
  wanted.value = direction
  void lobby.steer(direction)
}
function keyboard(event: KeyboardEvent) {
  if (event.ctrlKey || event.metaKey || event.altKey || showExit.value || (event.target as HTMLElement)?.closest('input, textarea, select, dialog')) return
  const mapping: Record<string, Direction> = { ArrowUp: 'up', w: 'up', ArrowDown: 'down', s: 'down', ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right' }
  const direction = mapping[event.key] ?? mapping[event.key.toLowerCase()]
  if (direction) { event.preventDefault(); if (!event.repeat) steer(direction) }
}
let gesture: { x: number; y: number; id: number } | null = null
function touchStart(event: PointerEvent) {
  if (!controllable.value) return
  gesture = { x: event.clientX, y: event.clientY, id: event.pointerId }
  ;(event.currentTarget as Element).setPointerCapture(event.pointerId)
}
function touchMove(event: PointerEvent) {
  if (!gesture || gesture.id !== event.pointerId) return
  const dx = event.clientX - gesture.x, dy = event.clientY - gesture.y
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 14) return
  steer(Math.abs(dx) > Math.abs(dy) ? dx > 0 ? 'right' : 'left' : dy > 0 ? 'down' : 'up')
  gesture = { x: event.clientX, y: event.clientY, id: event.pointerId }
}
async function exitGame() {
  await lobby.act({ type: lobby.isHost ? 'return' : 'leave' })
  if (!lobby.room?.pacman) await navigateTo('/')
}
function foreground() { if (document.visibilityState === 'visible') void lobby.refresh() }
watch(() => match.value?.id, () => { wanted.value = null; showExit.value = false })
watch(() => match.value?.lives, () => { wanted.value = null })
watch(() => match.value, value => {
  if (initialized.value && !value) void navigateTo(lobby.room?.match ? '/games/defusal' : '/')
})
onMounted(async () => {
  await lobby.restore()
  initialized.value = true
  if (!match.value) { await navigateTo('/'); return }
  window.addEventListener('keydown', keyboard)
  document.addEventListener('visibilitychange', foreground)
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', keyboard)
  document.removeEventListener('visibilitychange', foreground)
})
</script>

<template>
  <div class="lounge theme-arcade maze-page min-h-dvh">
    <main v-if="match" class="maze-wrap">
      <header class="maze-heading">
        <div><p class="eyebrow muted">{{ match.players.length === 1 ? t('SOLO TEST') : t('TWO PLAYERS · ONE MAZE') }}</p><h1>{{ t('Dual Pac-Man') }}<span>.</span></h1></div>
        <button class="icon-button" :aria-label="lobby.isHost ? t('Return room to lobby') : t('Leave game')" @click="showExit = true"><AppIcon name="exit" /></button>
      </header>
      <section class="maze-scoreboard" :aria-label="t('Game status')">
        <div><span>{{ t('SCORE') }}</span><strong>{{ String(match.score).padStart(5, '0') }}</strong></div>
        <div><span>{{ t('PELLETS') }}</span><strong>{{ remaining }}</strong></div>
        <div><span>{{ t('TEAM LIVES') }}</span><strong :aria-label="t('{count} lives remaining', { count: match.lives })" class="maze-lives"><i v-for="n in 3" :key="n" :class="{ spent: n > match.lives }" aria-hidden="true">♥</i></strong></div>
      </section>
      <div class="maze-players">
        <span v-for="player in match.players" :key="player.id"><b :style="{ background: colors[player.slot] }">{{ player.slot + 1 }}</b>{{ player.name }}<small v-if="player.id === lobby.room?.selfId">{{ t('YOU') }}</small></span>
      </div>
      <p v-if="lobby.error" class="form-error mb-3" role="alert">{{ t(lobby.error) }}</p>
      <div class="maze-board" @pointerdown="touchStart" @pointermove="touchMove" @pointerup="gesture = null" @pointercancel="gesture = null">
        <svg :viewBox="`0 0 ${MAZE_WIDTH} ${MAZE_HEIGHT}`" role="img" :aria-label="t('Maze with {count} pellets. You control player {player}. Use the direction buttons below.', { count: remaining, player: (me?.slot ?? 0) + 1 })">
          <rect :width="MAZE_WIDTH" :height="MAZE_HEIGHT" rx=".5" fill="#090e1b" />
          <g fill="#17223e"><rect v-for="wall in walls" :key="`${wall.x}-${wall.y}`" :x="wall.x" :y="wall.y" width="1" height="1" /></g>
          <path :d="outlines" stroke="#637fe4" stroke-width=".1" stroke-linecap="round" />
          <g fill="#d5d6b8"><circle v-for="pellet in match.pellets" :key="pellet" :cx="pellet % MAZE_WIDTH + .5" :cy="Math.floor(pellet / MAZE_WIDTH) + .5" r=".085" /></g>
          <g fill="#f9f4d2" class="power-pellets"><circle v-for="pellet in match.powerPellets" :key="pellet" :cx="pellet % MAZE_WIDTH + .5" :cy="Math.floor(pellet / MAZE_WIDTH) + .5" r=".23" /></g>
          <g v-for="ghost in match.ghosts" :key="ghost.id" :transform="`translate(${ghost.x + .5} ${ghost.y + .5})`" :opacity="ghost.resting ? .25 : 1">
            <path d="M-.36 .38V0a.36.36 0 0 1 .72 0v.38L.18 .25 0 .38-.18 .25Z" :fill="match.powered ? '#5d72f3' : ghostColors[ghost.id]" stroke="#090e1b" stroke-width=".05" />
            <g fill="white"><ellipse cx="-.14" cy="-.04" rx=".1" ry=".13" /><ellipse cx=".14" cy="-.04" rx=".1" ry=".13" /></g>
            <g fill="#17223e"><circle cx="-.12" cy="-.02" r=".05" /><circle cx=".16" cy="-.02" r=".05" /></g>
          </g>
          <g v-for="player in match.players" :key="player.id" :transform="`translate(${player.x + .5} ${player.y + .5})`">
            <circle v-if="player.id === lobby.room?.selfId" r=".47" fill="none" stroke="white" stroke-width=".045" stroke-opacity=".6" />
            <path d="M0 0 .32-.23a.4.4 0 1 0 0 .46Z" :fill="colors[player.slot]" :transform="`rotate(${rotations[player.direction]})`" />
            <text x="-.09" y=".12" text-anchor="middle" font-size=".27" font-weight="900" fill="#0a1522">{{ player.slot + 1 }}</text>
          </g>
        </svg>
        <div v-if="match.status !== 'active' || match.paused || lobby.connection !== 'live' || match.countdown" class="maze-overlay" role="status" aria-live="polite">
          <template v-if="match.status !== 'active'"><span class="eyebrow">{{ match.status === 'won' ? t('MAZE COMPLETE') : t('OUT OF LIVES') }}</span><strong>{{ match.status === 'won' ? t('Clean sweep.') : t('Game over.') }}</strong><span>{{ t('{count} points', { count: match.score }) }}</span></template>
          <template v-else-if="lobby.connection !== 'live'"><strong>{{ t('Reconnecting…') }}</strong></template>
          <template v-else-if="match.paused"><strong>{{ t('Game paused.') }}</strong><span>{{ teammateLeft ? t('Your teammate left. Return to the lobby to play again.') : t('Waiting for your teammate to reconnect.') }}</span></template>
          <template v-else><span class="eyebrow">{{ t('GET READY') }}</span><strong>{{ match.countdown }}</strong><span>{{ t('Choose your direction') }}</span></template>
        </div>
      </div>
      <div v-if="teammateLeft && match.status === 'active'" class="maze-results"><button class="button button-primary" :disabled="lobby.busy" @click="exitGame">{{ t('Back to lobby') }}</button></div>
      <template v-else-if="match.status === 'active'">
        <p class="maze-hint" role="status">{{ match.powered ? t('Eat the ghosts · {count}s', { count: match.powerSeconds }) : t('Swipe the maze or tap a direction') }}</p>
        <div class="maze-dpad" :aria-label="t('Movement controls')">
          <button v-for="control in controls" :key="control.direction" :class="[control.direction, { chosen: wanted === control.direction }]" :disabled="!controllable" :aria-label="t(`Move ${control.direction}`)" :title="control.key" @pointerdown.prevent="steer(control.direction)" @click="steer(control.direction)">{{ control.arrow }}</button>
          <span class="dpad-center" :style="{ color: colors[me?.slot ?? 0] }">P{{ (me?.slot ?? 0) + 1 }}</span>
        </div>
      </template>
      <div v-else class="maze-results">
        <button v-if="lobby.connectedPlayers.length > 1" class="button button-secondary" :disabled="lobby.busy || lobby.connection !== 'live'" @click="lobby.act({ type: 'ready', ready: !lobby.self?.ready })">{{ lobby.self?.ready ? t('Ready') : t('Ready up') }}</button>
        <button v-if="lobby.isHost" class="button button-primary" :disabled="!readyForReplay" @click="lobby.act({ type: 'start' })">{{ t('Play again') }}</button>
        <p v-else class="small-note">{{ t('Waiting for the host.') }}</p>
        <button class="button button-secondary" :disabled="lobby.busy" @click="exitGame">{{ lobby.isHost ? t('Lobby') : t('Leave room') }}</button>
      </div>
    </main>
    <p v-else class="p-8" role="status">{{ t('Opening game…') }}</p>
    <AppDialog v-if="showExit" :title="t('Leave the maze?')" theme="arcade" @close="showExit = false">
      <p class="small-note mb-5">{{ lobby.isHost ? t('Return both players to the lobby.') : t('Your teammate can return to the lobby and start another round.') }}</p>
      <p v-if="lobby.error" class="form-error mb-4" role="alert">{{ t(lobby.error) }}</p>
      <div class="grid grid-cols-2 gap-3"><button class="button button-secondary" @click="showExit = false">{{ t('Keep playing') }}</button><button class="button button-primary" :disabled="lobby.busy" @click="exitGame">{{ lobby.isHost ? t('Lobby') : t('Leave room') }}</button></div>
    </AppDialog>
  </div>
</template>

<style scoped>
.maze-page { padding: max(18px, env(safe-area-inset-top)) 16px max(16px, env(safe-area-inset-bottom)); }
.maze-wrap { max-width: 560px; margin: auto; }
.maze-heading { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 18px; }
.maze-heading h1 { font-size: clamp(24px, 6vw, 32px); font-weight: 850; letter-spacing: -.05em; }
.maze-heading h1 span { color: var(--accent); }
.maze-heading .eyebrow { font-size: 9px; margin-bottom: 3px; }
.maze-scoreboard { display: grid; grid-template-columns: 1fr 1fr 1fr; background: var(--surface); border: 1px solid var(--line); border-radius: 14px; padding: 12px 16px; }
.maze-scoreboard > div { display: flex; flex-direction: column; gap: 3px; }
.maze-scoreboard > div:last-child { align-items: end; }
.maze-scoreboard > div:nth-child(2) { align-items: center; }
.maze-scoreboard span { font-size: 9px; letter-spacing: .12em; color: var(--muted); font-weight: 700; }
.maze-scoreboard strong { font-family: monospace; font-size: 23px; line-height: 1.2; }
.maze-lives { display: flex; gap: 5px; color: #f5d65f; }
.maze-lives i { font-style: normal; }
.maze-lives .spent { opacity: .18; }
.maze-players { display: flex; gap: 16px; justify-content: center; padding: 12px 0; }
.maze-players > span { display: flex; align-items: center; gap: 6px; font-size: 12px; min-width: 0; overflow-wrap: anywhere; }
.maze-players b { border-radius: 50%; width: 20px; height: 20px; flex-shrink: 0; display: grid; place-items: center; color: #0a1522; font-size: 11px; }
.maze-players small { font-size: 8px; color: var(--muted); }
.maze-board { position: relative; width: min(100%, calc((100svh - 295px) * 1.1176)); min-width: min(280px, 100%); margin: auto; border: 1px solid #53679c; border-radius: 12px; overflow: hidden; touch-action: none; user-select: none; -webkit-user-select: none; }
.maze-board svg { display: block; width: 100%; }
.maze-overlay { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; text-align: center; padding: 20px; background: #070c18db; backdrop-filter: blur(2px); color: #f6f7ed; pointer-events: none; }
.maze-overlay strong { font-size: clamp(25px, 7vw, 38px); letter-spacing: -.04em; font-weight: 850; }
.maze-overlay > span:last-child { font-size: 13px; }
.maze-hint { height: 32px; display: grid; place-items: center; color: var(--muted); font-size: 11px; }
.maze-dpad { display: grid; grid-template: repeat(2, 50px) / repeat(3, 64px); gap: 5px; justify-content: center; touch-action: none; }
.maze-dpad button { display: grid; place-items: center; background: var(--surface); border: 1px solid var(--line); border-radius: 12px; color: var(--ink); font-size: 29px; font-family: system-ui; cursor: pointer; -webkit-user-select: none; user-select: none; }
.maze-dpad button.chosen, .maze-dpad button:active { background: var(--accent); color: var(--page); border-color: var(--accent); }
.maze-dpad button:disabled { opacity: .35; }
.maze-dpad button:focus-visible { outline: 3px solid white; outline-offset: 2px; }
.maze-dpad .up { grid-area: 1 / 2; }.maze-dpad .left { grid-area: 2 / 1; }.maze-dpad .down { grid-area: 2 / 2; }.maze-dpad .right { grid-area: 2 / 3; }
.dpad-center { grid-area: 1 / 1; display: grid; place-items: center; font: bold 12px monospace; }
.maze-results { display: flex; gap: 10px; flex-wrap: wrap; justify-content: center; margin-top: 20px; }
@media (min-width: 700px) { .maze-board { width: 100%; }.maze-page { padding-top: 28px; }.maze-dpad { grid-template-rows: repeat(2, 54px); } }
</style>
