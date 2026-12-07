<script setup lang="ts">
import { useAppLanguage } from '~/composables/useAppLanguage'
const { t } = useAppLanguage()
import { useLobbyStore } from '~/stores/lobby'
const lobby = useLobbyStore()
const match = computed(() => lobby.room?.battleship)
const initialized = ref(false)
const replayReady = computed(() => lobby.canChoose && (lobby.connectedPlayers.length === 1 || lobby.connectedPlayers.every(player => player.ready)))
async function exit() {
  await lobby.act({ type: lobby.isHost ? 'return' : 'leave' })
  if (!lobby.room?.battleship) await navigateTo('/')
}
function foreground() { if (document.visibilityState === 'visible') void lobby.refresh() }
watch(match, value => { if (initialized.value && !value) void navigateTo('/') })
onMounted(async () => {
  await lobby.restore(); initialized.value = true
  if (!match.value) await navigateTo('/')
  document.addEventListener('visibilitychange', foreground)
})
onBeforeUnmount(() => document.removeEventListener('visibilitychange', foreground))
</script>
<template>
  <BattleshipScene v-if="match && lobby.room" :match="match" :self-id="lobby.room.selfId" :online="lobby.connection === 'live'" :busy="lobby.busy" :error="lobby.error" :host="lobby.isHost" :ready="!!lobby.self?.ready" :replay-ready="replayReady" @order="lobby.act" @exit="exit" @ready="lobby.act({ type: 'ready', ready: !lobby.self?.ready })" @replay="lobby.act({ type: 'start' })" />
  <div v-else class="p-8" role="status">{{ t('Finding the fleet…') }}</div>
</template>
