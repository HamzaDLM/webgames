import type { Direction, PacmanCommand } from '#shared/types/pacman'
import { defineStore } from 'pinia'
import { MIN_PLAYERS_TO_SELECT } from '#shared/games'
import type { LobbyAction, LobbyView } from '#shared/types/lobby'

export const useLobbyStore = defineStore('lobby', () => {
  const room = ref<LobbyView | null>(null)
  const connection = ref<'idle' | 'connecting' | 'live' | 'reconnecting'>('idle')
  const busy = ref(false)
  const error = ref('')
  let source: EventSource | undefined
  let restoring: Promise<void> | null = null
  let retryTimer: ReturnType<typeof setTimeout> | undefined
  const connectedPlayers = computed(() => room.value?.players.filter(p => p.connected) ?? [])
  const isHost = computed(() => !!room.value && room.value.hostId === room.value.selfId)
  const self = computed(() => room.value?.players.find(p => p.id === room.value?.selfId))
  const canChoose = computed(() => connectedPlayers.value.length >= MIN_PLAYERS_TO_SELECT && isHost.value && connection.value === 'live')

  function accept(snapshot: LobbyView) {
    if (!room.value || room.value.code !== snapshot.code || snapshot.revision >= room.value.revision) room.value = snapshot
  }
  function message(cause: unknown) {
    const failure = cause as { data?: { statusMessage?: string }; message?: string }
    return failure.data?.statusMessage ?? 'Could not reach the room. Check your connection and try again.'
  }
  function reconnect() {
    source?.close()
    source = undefined
    room.value = null
    connection.value = 'reconnecting'
    void restore()
  }
  function actionFailed(cause: unknown) {
    error.value = message(cause)
    if ((cause as { statusCode?: number }).statusCode === 401) reconnect()
  }
  function connect() {
    source?.close()
    connection.value = 'connecting'
    const stream = new EventSource('/api/lobby/events')
    source = stream
    stream.addEventListener('lobby', (event) => {
      if (source !== stream) return
      try {
        const recovering = connection.value === 'reconnecting'
        accept(JSON.parse((event as MessageEvent).data))
        connection.value = 'live'
        if (recovering) error.value = ''
      } catch { error.value = 'Could not read the room update. Reconnect and try again.' }
    })
    stream.addEventListener('expired', () => {
      if (source === stream) reconnect()
    })
    let checking = false
    stream.onerror = async () => {
      if (source !== stream) return
      connection.value = 'reconnecting'
      if (checking) return
      checking = true
      try {
        const snapshot = await $fetch<LobbyView>('/api/lobby')
        if (source === stream) accept(snapshot)
      } catch (cause) {
        if (source === stream && (cause as { statusCode?: number }).statusCode === 401) {
          reconnect()
        }
      } finally { checking = false }
    }
  }
  async function restore() {
    if (source) return
    if (restoring) return restoring
    clearTimeout(retryTimer)
    connection.value = 'connecting'
    restoring = (async () => {
      try {
        accept(await $fetch<LobbyView>('/api/lobby', { method: 'POST', body: { mode: 'auto' } }))
        error.value = ''
        connect()
      } catch (cause) {
        connection.value = 'idle'
        error.value = message(cause)
        if ([401, 403].includes((cause as { statusCode?: number }).statusCode ?? 0)) {
          window.location.assign('/login?reason=expired')
          return
        }
        retryTimer = setTimeout(() => { void restore() }, 5000)
      }
    })()
    try { await restoring } finally { restoring = null }
  }
  async function refresh() {
    if (!source) return restore()
    try { accept(await $fetch<LobbyView>('/api/lobby')) }
    catch (cause) { actionFailed(cause) }
  }
  async function act(action: LobbyAction) {
    if (busy.value) return
    busy.value = true
    error.value = ''
    if (action.type === 'leave') { source?.close(); source = undefined; clearTimeout(retryTimer) }
    try {
      const snapshot = await $fetch<LobbyView | null>('/api/lobby', { method: 'POST', body: action })
      if (action.type === 'leave') {
        error.value = ''
        source?.close()
        source = undefined
        room.value = null
        connection.value = 'idle'
      } else if (snapshot) accept(snapshot)
    } catch (cause) { actionFailed(cause) }
    finally { busy.value = false }
  }
  async function sendMessage(text: string) {
    const snapshot = await $fetch<LobbyView>('/api/lobby', { method: 'POST', body: { type: 'chat', text } })
    accept(snapshot)
  }
  let pendingDirection: PacmanCommand | null = null
  let steering = false
  let sequence = Date.now()
  async function steer(direction: Direction) {
    const match = room.value?.pacman
    if (!match || match.status !== 'active' || connection.value !== 'live') return
    pendingDirection = { type: 'pacman', matchId: match.id, direction, sequence: Math.max(Date.now(), ++sequence) }
    sequence = pendingDirection.sequence
    if (steering) return
    steering = true
    try {
      while (pendingDirection) {
        const command = pendingDirection
        pendingDirection = null
        if (room.value?.pacman?.id !== command.matchId) continue
        const snapshot = await $fetch<LobbyView>('/api/lobby', { method: 'POST', body: command })
        if (room.value?.pacman?.id === command.matchId) accept(snapshot)
      }
    } catch (cause) { pendingDirection = null; actionFailed(cause) }
    finally { steering = false }
  }
  return { sendMessage, steer, room, connection, busy, error, self, connectedPlayers, isHost, canChoose, restore, refresh, act }
})
