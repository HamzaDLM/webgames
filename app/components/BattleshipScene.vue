<script setup lang="ts">
import { useAppLanguage } from '~/composables/useAppLanguage'
const { t } = useAppLanguage()
import { FLEET, randomFleet, shipCells, validFleet } from '#shared/types/battleship'
import type { BattleshipView, BattleshipCommand, ShipId, Shot } from '#shared/types/battleship'
const props = defineProps<{ match: BattleshipView; selfId: string; online: boolean; busy: boolean; error?: string; host: boolean; replayReady: boolean; ready: boolean }>()
const emit = defineEmits<{ order: [command: BattleshipCommand]; exit: []; replay: []; ready: [] }>()
const draft = ref(randomFleet())
const selectedShip = ref<ShipId>('carrier')
const focusCell = ref<number | null>(null)
const tab = ref<'enemy' | 'own'>('enemy')
const effect = ref<Shot | null>(null)
const showExit = ref(false)
let effectTimer: ReturnType<typeof setTimeout> | undefined
const me = computed(() => props.match.players.find(player => player.id === props.selfId)!)
const enemy = computed(() => props.match.players.find(player => player.id !== props.selfId)!)
const outgoing = computed(() => props.match.shots.filter(shot => shot.playerId === props.selfId))
const incoming = computed(() => props.match.shots.filter(shot => shot.playerId !== props.selfId))
const placing = computed(() => props.match.status === 'placement' && !me.value.ready)
const myTurn = computed(() => props.match.status === 'active' && props.match.turn === props.selfId && !props.match.paused && props.online)
const selected = computed(() => draft.value.find(ship => ship.id === selectedShip.value)!)
const previewShip = computed(() => focusCell.value === null ? selected.value : { ...selected.value, x: focusCell.value % 10, y: Math.floor(focusCell.value / 10) })
const proposed = computed(() => draft.value.map(ship => ship.id === selectedShip.value ? previewShip.value : ship))
const previewCells = computed(() => shipCells(previewShip.value).filter(cell => cell >= 0 && cell < 100))
const status = computed(() => {
  if (!props.online) return t('Reconnecting…')
  if (props.match.status === 'finished') return props.match.winner === props.selfId ? t('You won') : t('{name} won', { name: enemy.value.name })
  if (props.match.paused) return t('{name} disconnected', { name: enemy.value.name })
  if (placing.value) return ''
  if (props.match.status === 'placement') return t('Waiting for {name}…', { name: enemy.value.name })
  return myTurn.value ? t('Your turn') : t('{name}’s turn', { name: enemy.value.name })
})
const coord = (cell: number) => `${'ABCDEFGHIJ'[Math.floor(cell / 10)]}${cell % 10 + 1}`
const impactText = computed(() => {
  if (!effect.value) return ''
  const shot = effect.value
  const name = FLEET.find(ship => ship.id === shot.shipId)?.name
  return shot.result === 'sunk' ? t('{name} sunk!', { name: t(shot.shipId === 'battleship' ? 'Warship' : name ?? '') }) : shot.result === 'hit' ? t('Direct hit!') : t('Open water.')
})
function place(cell: number) {
  focusCell.value = cell
  if (!validFleet(proposed.value)) return
  draft.value = proposed.value.map(ship => ({ ...ship }))
  focusCell.value = null
}
function rotate() {
  const ship = { ...selected.value, vertical: !selected.value.vertical }
  const next = draft.value.map(item => item.id === ship.id ? ship : item)
  if (!validFleet(next)) return
  draft.value = next; focusCell.value = null
}
function deploy() {
  if (!props.online || props.busy || !validFleet(draft.value)) return
  emit('order', { type: 'battleship', matchId: props.match.id, revision: props.match.revision, move: 'deploy', fleet: draft.value })
}
function fire(cell: number) {
  if (!myTurn.value || props.busy || outgoing.value.some(shot => shot.cell === cell)) return
  emit('order', { type: 'battleship', matchId: props.match.id, revision: props.match.revision, move: 'fire', cell })
}
watch(() => props.match.id, () => { draft.value = randomFleet(); focusCell.value = null; effect.value = null; tab.value = 'enemy'; showExit.value = false; clearTimeout(effectTimer) })
watch(() => props.match.shots.length, (length, old) => {
  if (length <= old) return
  // In solo mode the server resolves both shots together; foreground the captain's strike.
  const fresh = props.match.shots.slice(old)
  effect.value = fresh.find(shot => shot.playerId === props.selfId) ?? fresh.at(-1)!
  tab.value = effect.value.playerId === props.selfId ? 'enemy' : 'own'
  clearTimeout(effectTimer)
  effectTimer = setTimeout(() => { effect.value = null; if (myTurn.value) tab.value = 'enemy' }, 2200)
})
onBeforeUnmount(() => clearTimeout(effectTimer))
</script>

<template>
  <div class="ocean-game">
    <main class="naval-wrap">
      <header class="naval-header">
        <h1>{{ t('Battleship') }}</h1>
        <div class="captains"><span>{{ me.name }}</span><em>vs</em><span>{{ enemy.name }}</span></div>
        <div class="header-actions">
          <button v-if="placing" class="naval-primary" :disabled="!online || busy || !validFleet(draft)" @click="deploy">{{ t('Start') }}</button>
          <button class="naval-exit" :aria-label="t('Leave battle')" @click="showExit = true"><AppIcon name="exit" :size="20" /></button>
        </div>
      </header>
      <div class="battle-status" role="status" aria-live="polite"><span :class="{ 'your-turn': myTurn }">{{ status }}</span><span v-if="effect" class="impact-label" :class="effect.result">{{ coord(effect.cell) }} · {{ impactText }}</span></div>
      <div v-if="placing" class="placement-layout">
        <aside class="fleet-sidebar">
          <section class="fleet-dock" :aria-label="t('Ships')">
            <button v-for="ship in FLEET" :key="ship.id" :class="{ chosen: selectedShip === ship.id }" :aria-pressed="selectedShip === ship.id" @click="selectedShip = ship.id; focusCell = null"><NavalShip :kind="ship.id"/><span>{{ ship.id === 'battleship' ? t('Warship') : t(ship.name) }}</span></button>
          </section>
          <div class="placement-tools"><button @click="rotate" :aria-label="t('Rotate ship')">↻ <span>{{ t('Rotate') }}</span></button><button @click="draft = randomFleet(); focusCell = null" :aria-label="t('Shuffle fleet')">⤨ <span>{{ t('Shuffle') }}</span></button></div>
        </aside>
        <section class="placement-sea"><NavalBoard :fleet="draft" :shots="[]" :interactive="online && !busy" :preview="previewCells" :invalid="!validFleet(proposed)" :label="t('Your fleet placement sea')" @pick="place"/></section>
      </div>
      <template v-else>
        <nav class="sea-tabs" :aria-label="t('Choose ocean')"><button :class="{ active: tab === 'enemy' }" @click="tab = 'enemy'">{{ enemy.name }} <small>{{ t('{count}/5 sunk', { count: outgoing.filter(s => s.result === 'sunk').length }) }}</small></button><button :class="{ active: tab === 'own' }" @click="tab = 'own'">{{ t('Your fleet') }} <small>{{ t('{count} afloat', { count: 5 - incoming.filter(s => s.result === 'sunk').length }) }}</small></button></nav>
        <div class="battle-seas">
          <section class="battle-sea" :class="{ 'sea-hidden': tab !== 'enemy' }"><h2>{{ enemy.name }} <small>{{ t('{count}/5 sunk', { count: outgoing.filter(s => s.result === 'sunk').length }) }}</small></h2><NavalBoard :fleet="match.enemyFleet" :shots="outgoing" :interactive="myTurn && !busy" :effect="effect?.playerId === selfId ? effect : null" :label="t('Enemy waters. Tap a square to fire.')" @pick="fire"/></section>
          <section class="battle-sea own-sea" :class="{ 'sea-hidden': tab !== 'own' }"><h2>{{ t('Your fleet') }} <small>{{ t('{count} afloat', { count: 5 - incoming.filter(s => s.result === 'sunk').length }) }}</small></h2><NavalBoard :fleet="match.fleet" :shots="incoming" :effect="effect && effect.playerId !== selfId ? effect : null" :label="t('Your fleet and incoming shots')"/></section>
        </div>
        <div v-if="match.status === 'finished'" class="naval-results"><button v-if="!enemy.bot" class="naval-secondary" :disabled="busy" @click="emit('ready')">{{ ready ? t('Ready') : t('Rematch?') }}</button><button v-if="host" class="naval-primary" :disabled="!replayReady || busy" @click="emit('replay')">{{ t('Play again') }}</button><button class="naval-secondary" @click="emit('exit')">{{ t('Lobby') }}</button></div>
      </template>
      <p v-if="error" class="naval-message" role="alert">{{ t(error) }}</p>
    </main>
    <div v-if="showExit" class="naval-modal" role="dialog" aria-modal="true" :aria-label="t('Leave the battle?')"><div><h2>{{ t('Leave the battle?') }}</h2><p>{{ t('This ends the game for both players.') }}</p><button class="naval-primary" @click="emit('exit')">{{ t('Leave') }}</button><button class="naval-secondary" @click="showExit = false">{{ t('Stay') }}</button></div></div>
  </div>
</template>
<style scoped>
.ocean-game { height: 100dvh; min-height: 280px; width: 100%; color: #dce7e9; background: radial-gradient(ellipse at 50% 120%,#10232d,transparent 65%),#080f16; padding: max(8px,env(safe-area-inset-top)) max(16px,env(safe-area-inset-right)) max(8px,env(safe-area-inset-bottom)) max(16px,env(safe-area-inset-left)); font-family: -apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif; }
.naval-wrap { height: 100%; display: flex; flex-direction: column; min-height: 0; gap: 6px; }
.naval-header { display: flex; align-items: center; justify-content: space-between; gap: 16px; flex: 0 0 44px; }
.naval-header h1 { font: normal clamp(23px,3vw,32px)/1.1 'Iowan Old Style','Palatino Linotype',Palatino,Georgia,serif; letter-spacing: -.035em; }
.captains { display: flex; align-items: center; justify-content: center; gap: 12px; color: #c1cdd1; font-size: 13px; }.captains em { font: italic 14px Georgia,serif; color: #647783; }
.header-actions { display: flex; align-items: center; gap: 10px; }.naval-exit { display: grid; place-items: center; width: 44px; height: 44px; cursor: pointer; color: #b7c7cf; }
.naval-primary { min-height: 40px; padding: 8px 24px; background: #d2dfd8; color: #12282e; border-radius: 4px; font-size: 14px; font-weight: 600; cursor: pointer; }.naval-primary:disabled { opacity: .35; cursor: default; }.naval-secondary { min-height: 40px; padding: 8px 18px; color: #bccdd2; cursor: pointer; }
.battle-status { display: flex; align-items: center; justify-content: center; gap: 22px; min-height: 20px; font-size: 12px; color: #93a6b0; }.battle-status:has(>span:only-child:empty) { display: none; }.your-turn { color: #dceadf; }.impact-label.hit,.impact-label.sunk { color: #e7b784; }
.placement-layout { flex: 1; min-height: 0; container-type: size; display: flex; align-items: center; justify-content: center; gap: 28px; }
.fleet-sidebar { flex: 0 0 168px; align-self: stretch; display: flex; flex-direction: column; justify-content: center; min-height: 0; }.fleet-dock { display: grid; gap: 4px; min-height: 0; overflow-y: auto; }.fleet-dock button { padding: 6px 10px; border-left: 2px solid transparent; text-align: left; cursor: pointer; }.fleet-dock button.chosen { border-color: #b6d6d3; background: #d1e5e509; }.fleet-dock svg { height: clamp(24px,6cqh,48px); }.fleet-dock span { display: block; font-size: 11px; color: #96abb5; margin-top: 2px; }.fleet-dock .chosen span { color: #dfebed; }
.placement-tools { display: flex; justify-content: space-between; gap: 4px; margin-top: 10px; }.placement-tools button { min-height: 40px; padding: 5px 8px; cursor: pointer; color: #a7bbc3; font-size: 17px; }.placement-tools span { font-size: 11px; margin-left: 3px; }
.placement-sea { width: min(100cqh,calc(100cqw - 196px)); flex: 0 0 auto; }
.battle-seas { flex: 1; min-height: 0; container-type: size; display: flex; align-items: center; justify-content: center; gap: clamp(16px,4vw,70px); }
.battle-sea { width: min(calc((100cqw - clamp(16px,4vw,70px))/2),calc(100cqh - 27px)); flex: 0 0 auto; }
.battle-sea h2 { display: flex; justify-content: space-between; align-items: baseline; margin: 0 0 6px 20px; font: normal 17px/21px 'Iowan Old Style',Palatino,Georgia,serif; color: #c7d7de; }.battle-sea small { font: 10px -apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif; color: #859ca7; }
.sea-tabs { display: none; }.naval-results { display: flex; justify-content: center; align-items: center; gap: 12px; flex: 0 0 auto; }.naval-message { text-align: center; color: #e6b5a4; font-size: 12px; margin: 0; }
.naval-modal { position: fixed; inset: 0; z-index: 20; background: #060d16e8; display: grid; place-items: center; padding: 24px; }.naval-modal > div { max-width: 350px; text-align: center; }.naval-modal h2 { font: 30px Palatino,Georgia,serif; }.naval-modal p { margin: 14px 0 24px; color: #99b1bc; font-size: 14px; }
button:focus-visible { outline: 2px solid #d5e7db; outline-offset: 3px; }
@media (orientation: portrait) and (max-width: 899px) {
  .ocean-game { padding-left: 10px; padding-right: 10px; }.naval-header { gap: 6px; }.naval-header h1 { font-size: 23px; }.captains { gap: 6px; font-size: 11px; }.header-actions { gap: 0; }.naval-primary { padding: 8px 16px; }
  .placement-layout { flex-direction: column; justify-content: center; gap: 10px; }.fleet-sidebar { flex: 0 0 auto; width: 100%; align-self: auto; }.fleet-dock { display: flex; width: 100%; overflow-x: auto; overflow-y: hidden; gap: 0; }.fleet-dock button { flex: 1 0 60px; padding: 5px 4px; border-left: 0; border-bottom: 2px solid transparent; text-align: center; }.fleet-dock button.chosen { border-bottom-color: #b6d6d3; }.fleet-dock svg { height: 26px; }.fleet-dock span { font-size: 9px; }.placement-tools { justify-content: center; gap: 24px; margin: 0; }.placement-tools button { min-height: 36px; }
  .placement-sea { width: min(100cqw,calc(100cqh - 111px)); }
  .sea-tabs { display: flex; flex: 0 0 40px; gap: 20px; justify-content: center; }.sea-tabs button { padding: 6px 4px; border-bottom: 1px solid transparent; color: #7f98a6; font-size: 13px; cursor: pointer; }.sea-tabs button.active { border-color: #bad1d5; color: #dce9ec; }.sea-tabs small { margin-left: 7px; font-size: 10px; }
  .battle-sea { width: min(100cqw,100cqh); }.battle-sea.sea-hidden { display: none; }.battle-sea h2 { display: none; }
}
@media (orientation: landscape) and (max-height: 500px) {
  .ocean-game { padding-top: max(4px,env(safe-area-inset-top)); padding-bottom: max(4px,env(safe-area-inset-bottom)); }.naval-wrap { gap: 2px; }.naval-header { flex-basis: 40px; }.naval-header h1 { font-size: 24px; }.battle-status { min-height: 16px; font-size: 11px; }.fleet-sidebar { flex-basis: 146px; }.placement-layout { gap: 16px; }.placement-sea { width: min(100cqh,calc(100cqw - 162px)); }.fleet-dock { gap: 0; }.fleet-dock button { padding: 2px 6px; }.fleet-dock svg { height: 22px; }.fleet-dock span { font-size: 9px; margin: 0; }.placement-tools { margin-top: 3px; }.battle-sea h2 { font-size: 14px; }
}
</style>
