<script setup lang="ts">
import { useAppLanguage } from '~/composables/useAppLanguage'
const { t } = useAppLanguage()
import { MODULE_NAMES, RULE_LABELS } from '#shared/bomb-rules'
import type { BombInput, BombModule } from '#shared/types/bomb'
import { useLobbyStore } from '~/stores/lobby'

useHead(() => ({ title: `${t('Defusal Protocol')} — 둘이서` }))
import '../../assets/css/defusal.css'
const lobby = useLobbyStore()
const match = computed(() => lobby.room?.match)
const selectedId = ref<string | null>(null)
const showManual = ref(false)
const showExit = ref(false)
const strikePulse = ref(0)
const strikeAnimating = ref(false)
let strikeTimer: ReturnType<typeof setTimeout> | undefined
const successPulse = ref(0)
const successAnimating = ref(false)
const successMessage = ref('')
let successTimer: ReturnType<typeof setTimeout> | undefined
const detonating = ref(false)
let detonationTimer: ReturnType<typeof setTimeout> | undefined
const initialized = ref(false)
const clock = ref(Date.now())
const offset = ref(0)
const pointerHeld = ref(false)
const layout = ref<string[]>([])
let clockTimer: ReturnType<typeof setInterval> | undefined
let releaseFrame: number | undefined
const focused = computed(() => match.value?.modules.find(panel => panel.id === selectedId.value))
const ordered = computed(() => layout.value.map(id => match.value?.modules.find(panel => panel.id === id)).filter((panel): panel is BombModule => !!panel))
const secondsLeft = computed(() => {
  const bomb = match.value
  if (!bomb || bomb.role === 'expert') return 0
  const time = bomb.endedAt ?? clock.value + offset.value
  return Math.max(0, Math.ceil((bomb.deadline - time) / 1000))
})
const timer = computed(() => `${String(Math.floor(secondsLeft.value / 60)).padStart(2, '0')}:${String(secondsLeft.value % 60).padStart(2, '0')}`)
const active = computed(() => match.value?.role !== 'expert' && match.value?.status === 'active' && secondsLeft.value > 0)
const sound = useBombAudio(active, () => match.value && match.value.role !== 'expert' ? (match.value.deadline - Date.now() - offset.value) / 1000 : 0)
const canOperate = computed(() => active.value && match.value?.role !== 'expert' && lobby.connection === 'live' && !lobby.busy)
const readyForReplay = computed(() => lobby.isHost && lobby.connection === 'live' && !lobby.busy && (lobby.connectedPlayers.length === 1 || lobby.connectedPlayers.every(player => player.ready)))
function dependency(panel: BombModule) { return match.value?.modules.find(module => module.id === panel.dependencyId) }
function locked(panel: BombModule) { return !!panel.dependencyId && !dependency(panel)?.solved }
function syncLayout() { if (!pointerHeld.value) layout.value = [...(match.value?.layout ?? [])] }
function releasePointer() {
  // Wait until the click has committed before moving overview targets.
  if (releaseFrame) cancelAnimationFrame(releaseFrame)
  releaseFrame = requestAnimationFrame(() => { pointerHeld.value = false; syncLayout() })
}
function focusPanel(id: string) {
  selectedId.value = id
  void nextTick(() => window.scrollTo({ top: 0, behavior: 'instant' }))
}
async function submit(input: BombInput) {
  const bomb = match.value
  const panel = focused.value
  if (!bomb || !panel || !canOperate.value || locked(panel)) return
  await lobby.act({ type: 'bomb', matchId: bomb.id, moduleId: panel.id, revision: panel.revision, requestId: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`, input })
}
async function restart(seedMode: 'new' | 'retry') {
  await lobby.act({ type: 'start', seedMode })
}
async function returnToLobby() {
  if (lobby.isHost) await lobby.act({ type: 'return' })
  else await lobby.act({ type: 'leave' })
  if (!lobby.room?.match) await navigateTo('/')
}
function foreground() { if (document.visibilityState === 'visible') void lobby.refresh() }
watch(() => match.value?.serverNow, (value) => { if (value) offset.value = value - Date.now() }, { immediate: true })
watch(() => match.value?.layout.join(','), syncLayout, { immediate: true })
watch(() => match.value?.id, () => { detonating.value = false; if (detonationTimer) clearTimeout(detonationTimer); successPulse.value = 0; successAnimating.value = false; successMessage.value = ''; if (successTimer) clearTimeout(successTimer); strikePulse.value = 0; strikeAnimating.value = false; if (strikeTimer) clearTimeout(strikeTimer); selectedId.value = null; showManual.value = false; showExit.value = false; syncLayout() })
watch(() => [match.value?.id, match.value?.strikes] as const, ([id, strikes], [previousId, previousStrikes]) => {
  // React only to a new strike in this match, not initial load or a replay.
  if (id && id === previousId && strikes != null && previousStrikes != null && strikes > previousStrikes) {
    successAnimating.value = false
    if (successTimer) clearTimeout(successTimer)
    strikePulse.value++
    strikeAnimating.value = true
    if (strikeTimer) clearTimeout(strikeTimer)
    strikeTimer = setTimeout(() => { strikeAnimating.value = false }, 950)
  }
})
watch(() => [match.value?.id, match.value?.events.at(-1)?.id] as const, ([id, eventId], [previousId, previousEventId]) => {
  if (!id || id !== previousId || eventId === undefined || previousEventId === undefined || eventId <= previousEventId) return
  // Ignore shifts and repeat snapshots; use only newly confirmed answer events.
  const answer = match.value?.events.filter(event => event.id > previousEventId && event.moduleId && ['info', 'solved', 'strike'].includes(event.kind)).at(-1)
  if (!answer || answer.kind === 'strike') return
  strikeAnimating.value = false
  if (strikeTimer) clearTimeout(strikeTimer)
  successPulse.value++
  successAnimating.value = true
  successMessage.value = answer.kind === 'solved' ? 'Panel secured.' : 'Correct.'
  if (successTimer) clearTimeout(successTimer)
  successTimer = setTimeout(() => { successAnimating.value = false }, 700)
})
watch(() => [match.value?.id, match.value?.status] as const, ([id, status], [previousId, previousStatus]) => {
  if (status && status !== 'active') showManual.value = false
  if (status !== 'lost' || previousStatus !== 'active' || id !== previousId) return
  strikeAnimating.value = successAnimating.value = false
  selectedId.value = null
  pointerHeld.value = false
  syncLayout()
  if (import.meta.client && !document.hidden) {
    detonating.value = true
    const duration = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 300 : 2000
    detonationTimer = setTimeout(() => { detonating.value = false }, duration)
    void nextTick(() => window.scrollTo({ top: 0, behavior: 'instant' }))
  }
})
watch(() => lobby.room?.match, (value) => { if (initialized.value && !value) void navigateTo('/') })
onMounted(async () => {
  await lobby.restore()
  initialized.value = true
  if (!match.value) { await navigateTo('/'); return }
  clock.value = Date.now()
  clockTimer = setInterval(() => { clock.value = Date.now() }, 250)
  document.addEventListener('visibilitychange', foreground)
  window.addEventListener('pointerup', releasePointer)
  window.addEventListener('pointercancel', releasePointer)
})
onBeforeUnmount(() => {
  if (detonationTimer) clearTimeout(detonationTimer)
  if (successTimer) clearTimeout(successTimer)
  if (strikeTimer) clearTimeout(strikeTimer)
  if (clockTimer) clearInterval(clockTimer)
  if (releaseFrame) cancelAnimationFrame(releaseFrame)
  document.removeEventListener('visibilitychange', foreground)
  window.removeEventListener('pointerup', releasePointer)
  window.removeEventListener('pointercancel', releasePointer)
})
</script>

<template>
  <div class="lounge theme-arcade bomb-page physical-bomb min-h-dvh" :class="{ 'alarm-active': secondsLeft <= 60 && active, 'final-countdown': secondsLeft <= 3 && active, 'detonated-room': match?.status === 'lost', 'bomb-ended': match?.status !== 'active', 'inspection-mode': !!focused, 'strike-impact-odd': strikeAnimating && strikePulse % 2 === 1, 'strike-impact-even': strikeAnimating && strikePulse % 2 === 0 }">
    <div class="room-scenery" aria-hidden="true"><div class="room-bricks" /><div class="room-pipe" /><div class="alarm-fixture"><i /></div><div class="workbench" /><div v-if="strikeAnimating" :key="`strike-${strikePulse}`" class="strike-flare" /><div v-if="successAnimating" :key="`success-${successPulse}`" class="success-flare" /></div>
    <p class="sr-only" role="status" aria-live="assertive" aria-atomic="true">{{ strikePulse ? t('Strike {count} of 3.', { count: match?.strikes ?? 0 }) : '' }}</p>
    <p class="sr-only" role="status" aria-live="polite" aria-atomic="true"><span :key="successPulse">{{ successMessage }}</span></p>
    <main v-if="match" class="bomb-wrap">
      <header class="bomb-heading"><div><h1>{{ t('Defusal Protocol') }}</h1></div><div class="bomb-header-actions"><button v-if="active" data-bomb-sound class="icon-button" :aria-label="t(sound.label.value)" :title="t(sound.label.value)" :aria-pressed="sound.playing.value" :disabled="sound.unavailable.value" @click="sound.toggle"><AppIcon :name="sound.playing.value ? 'sound' : 'sound-off'" /></button><button class="icon-button" :aria-label="lobby.isHost ? t('Return room to lobby') : t('Leave room')" @click="showExit = true"><AppIcon name="exit" /></button></div></header>

      <section v-if="match.role === 'expert'" class="expert-view">
        <BombManual />
        <button v-if="match.status === 'finished'" class="button button-secondary mt-5" :disabled="lobby.busy" @click="lobby.act({ type: 'ready', ready: !lobby.self?.ready })">{{ lobby.self?.ready ? t('Ready for next bomb') : t('Ready up') }}</button>
      </section>
      <template v-else>
      <section v-if="match.status !== 'lost' && (focused || match.status !== 'active')" class="bomb-hud" :class="{ danger: secondsLeft <= 60 && match.status === 'active' }" :aria-label="t('Bomb status')">
        <div><span class="hud-label">{{ t('TIME LEFT') }}</span><BombTimer :value="timer" /></div>
        <div class="hud-strikes"><span class="hud-label">{{ t('STRIKES') }}</span><span :aria-label="t('{count} of 3 strikes', { count: match.strikes })"><i v-for="strike in 3" :key="strike" :class="{ used: strike <= match.strikes }">×</i></span></div>
        <div class="hud-panels"><span class="hud-label">{{ t('SECURED') }}</span><strong>{{ match.solvedModules }}<span> / {{ match.totalModules }}</span></strong></div>
      </section>
      <p v-if="lobby.connection !== 'live'" class="bomb-warning" role="status">{{ t('Reconnecting… The timer continues.') }}</p>
      <p v-if="lobby.error" class="form-error my-3" role="alert">{{ t(lobby.error) }}</p>

      <BombDetonation v-if="match.status === 'lost'" :panels="ordered" :blasting="detonating">
        <section class="detonation-result" aria-live="polite">
          <h2>{{ t('DETONATED') }}</h2>
          <p>{{ match.lossReason === 'time' ? t('Time ran out.') : t('One mistake too many.') }}</p>
          <p class="detonation-summary">{{ t('{count} / {total} secured · {strikes} / 3 strikes', { count: match.solvedModules, total: match.totalModules, strikes: match.strikes }) }}</p>
          <div v-if="lobby.connectedPlayers.length > 1" class="mt-5"><button class="button button-secondary" :disabled="lobby.busy" @click="lobby.act({ type: 'ready', ready: !lobby.self?.ready })">{{ lobby.self?.ready ? t('Ready for next bomb') : t('Ready up') }}</button></div>
          <div v-if="lobby.isHost" class="result-actions"><button class="button button-primary" :disabled="!readyForReplay" @click="restart('new')">{{ t('New bomb') }}</button><button class="button button-secondary" :disabled="!readyForReplay" @click="restart('retry')">{{ t('Retry same bomb') }}</button><button class="button button-secondary" :disabled="lobby.busy" @click="returnToLobby">{{ t('Lobby') }}</button></div>
          <p v-else class="small-note mt-5">{{ t('Waiting for the host to choose the next bomb.') }}</p>
        </section>
      </BombDetonation>
      <section v-else-if="match.status === 'won'" class="bomb-result" :class="{ won: match.status === 'won' }" aria-live="polite">
        <AppIcon :name="match.status === 'won' ? 'check' : 'close'" :size="56" /><h2>{{ match.status === 'won' ? t('Bomb defused.') : t('Device detonated.') }}</h2><p>{{ match.status === 'won' ? t('{count} panels secured · {strikes} strikes', { count: match.solvedModules, strikes: match.strikes }) : match.lossReason === 'time' ? t('Time expired.') : t('Three strikes.') }}</p><p class="small-note mt-3">Seed {{ match.seed }}</p>
        <div v-if="lobby.connectedPlayers.length > 1" class="mt-5"><button class="button button-secondary" :disabled="lobby.busy" @click="lobby.act({ type: 'ready', ready: !lobby.self?.ready })">{{ lobby.self?.ready ? t('Ready for next bomb') : t('Ready up') }}</button></div>
        <div v-if="lobby.isHost" class="result-actions"><button class="button button-primary" :disabled="!readyForReplay" @click="restart('new')">{{ t('New bomb') }}</button><button class="button button-secondary" :disabled="!readyForReplay" @click="restart('retry')">{{ t('Retry same bomb') }}</button><button class="button button-secondary" :disabled="lobby.busy" @click="returnToLobby">{{ t('Lobby') }}</button></div><p v-else class="small-note mt-5">{{ t('Waiting for the host to choose the next bomb.') }}</p>
      </section>

      <template v-else>
          <div class="case-toolbar"><span>{{ focused ? t('MODULE INSPECTION') : t('TAP A MODULE TO INSPECT') }}</span><button v-if="match.role === 'solo'" class="manual-button" @click="showManual = true"><span aria-hidden="true">▤</span> {{ t('Manual') }}</button><span v-else class="small-note">{{ t('Your partner has the manual') }}</span></div>
          <div class="bomb-case" :class="{ inspecting: !!focused }">
            <div class="case-handle" aria-hidden="true" /><i class="case-screw screw-tl" aria-hidden="true" /><i class="case-screw screw-tr" aria-hidden="true" /><i class="case-screw screw-bl" aria-hidden="true" /><i class="case-screw screw-br" aria-hidden="true" />
          <section v-if="focused" class="focused-panel">
            <div class="panel-heading"><button class="panel-back" @click="selectedId = null">{{ t('All panels') }}</button></div>
            <div class="panel-title"><span class="panel-id">{{ focused.id }}</span><div><h2>{{ t(MODULE_NAMES[focused.kind]) }}</h2><span class="small-note">{{ RULE_LABELS[focused.rule] }} {{ t('rules') }}</span></div><span class="panel-indicator" :class="{ secured: focused.solved }" :aria-label="focused.solved ? t('Secured') : t('Unsolved')" /></div>
            <p v-if="focused.dependencyId" class="dependency-note" :class="{ unlocked: !locked(focused) }">{{ locked(focused) ? t('Locked · Solve {panel} first.', { panel: focused.dependencyId }) : t('{panel} output: {output}', { panel: focused.dependencyId, output: dependency(focused)?.output ?? '' }) }}</p>
            <BombPanel :key="`${match.id}-${focused.id}`" :panel="focused" :disabled="!canOperate || locked(focused)" @submit="submit" />
            <button v-if="focused.solved" class="button button-primary w-full mt-5" @click="selectedId = null">{{ t('Back to panels') }}</button>
          </section>

          <section v-else class="bomb-board" :aria-label="t('Bomb panels')" @pointerdown="pointerHeld = true">
            <div class="timer-module hardware-module" :aria-label="t('Bomb status')">
              <div class="timer-strip"><span>{{ t('DETONATOR') }}</span><span class="armed-label"><i /> {{ t('ARMED') }}</span></div>
              <div class="timer-glass"><BombTimer :value="timer" /></div>
              <div class="physical-strikes" :aria-label="t('{count} of 3 strikes', { count: match.strikes })"><span v-for="strike in 3" :key="strike" :class="{ used: strike <= match.strikes }">×</span></div>
              <div class="timer-caption">{{ match.solvedModules }} / {{ match.totalModules }} {{ t('DISARMED') }}</div>
            </div>
            <button v-for="panel in ordered" :key="panel.id" class="module-tile hardware-module" :class="{ secured: panel.solved, locked: locked(panel) }" :aria-label="`${panel.id}: ${MODULE_NAMES[panel.kind]}, ${panel.solved ? 'secured' : locked(panel) ? 'locked' : 'unsolved'}`" @click="focusPanel(panel.id)">
              <span class="tile-top"><span class="panel-id">{{ panel.id }}</span><span class="panel-indicator" :class="{ secured: panel.solved }" /></span>
              <BombModuleFace :panel="panel" />
              <span class="module-engraving">{{ t(MODULE_NAMES[panel.kind]) }}</span><span class="module-status">{{ panel.solved ? t('SECURED · OUT {output}', { output: panel.output ?? '' }) : locked(panel) ? t('LOCKED · {panel}', { panel: panel.dependencyId ?? '' }) : RULE_LABELS[panel.rule] + ' ' + t('rules') }}</span>
            </button>
            <div v-for="slot in Math.max(0, 5 - ordered.length)" :key="`blank-${slot}`" class="blank-module hardware-module" aria-hidden="true"><div v-if="slot === 1" class="case-warning"><span>⚠</span><b>{{ t('CAUTION') }}</b><small>LIVE CIRCUIT<br>DO NOT OPEN</small></div><div v-else class="vent-slats"><i v-for="n in 6" :key="n" /></div><span class="blank-label">{{ slot === 1 ? t('HIGH VOLTAGE') : t('AUXILIARY UNIT') }}</span></div>
          </section>
          <div class="device-meta"><span class="serial-sticker"><small>{{ t('SERIAL NO.') }}</small><strong>{{ match.device?.serial }}</strong><i aria-hidden="true" /></span><span class="battery-pack" :aria-label="`${match.device?.batteries} batteries`"><i v-for="n in match.device?.batteries" :key="n" aria-hidden="true" /><span>{{ match.device?.batteries }} BAT</span></span></div>
          </div>
          <p v-if="!focused" class="rotate-hint">{{ t('↻ Rotate your phone for a wider view') }}</p>
        <p v-if="!secondsLeft" class="bomb-warning" role="status">{{ t('Time expired. Confirming result…') }}</p>
      </template>

      </template>
    </main>
    <p v-else class="bomb-loading" role="status">{{ t('Connecting to bomb…') }}</p>

    <AppDialog v-if="showManual && match?.role !== 'expert'" :title="t('Technical case file')" theme="defusal" @close="showManual = false"><p class="manual-clock mb-4">{{ timer }} <span>{{ t('· Timer running · {count} / 3 strikes', { count: match?.strikes ?? 0 }) }}</span></p><BombManual /></AppDialog>
    <AppDialog v-if="showExit" :title="lobby.isHost ? t('Return to lobby?') : t('Leave room?')" @close="showExit = false"><p v-if="match?.status === 'active'" class="dialog-description mb-5">{{ lobby.isHost ? t('This ends the current bomb for both players.') : t('The defuser’s timer will continue.') }}</p><p v-if="lobby.error" class="form-error mb-4" role="alert">{{ t(lobby.error) }}</p><div class="grid grid-cols-2 gap-3"><button class="button button-secondary" :disabled="lobby.busy" @click="showExit = false">{{ t('Stay') }}</button><button class="button button-primary" :disabled="lobby.busy" @click="returnToLobby">{{ lobby.isHost ? t('Return to lobby') : t('Leave room') }}</button></div></AppDialog>
  </div>
</template>
