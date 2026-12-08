import { createBattleship, applyBattleshipCommand, battleshipView, type BattleshipState } from './battleship.ts'
import type { PlayerIdentity } from './allowed-players.ts'
import { BOMB_STAGE } from '../../shared/bomb-rules.ts'
import { applyPacmanCommand, createPacman, pacmanView, tickPacman, type PacmanState } from './pacman.ts'
import { randomBytes } from 'node:crypto'
import { MIN_PLAYERS_TO_SELECT, ROOM_CAPACITY } from '../../shared/games.ts'
import type { ChatMessage, LobbyAction, LobbyView, PlayerView } from '../../shared/types/lobby.ts'
import { applyBombCommand, bombView, createBomb, tickBomb } from './bomb.ts'
import type { BombState } from './bomb.ts'

export class RoomError extends Error {
  statusCode: number
  constructor(statusCode: number, message: string) {
    super(message)
    this.statusCode = statusCode
  }
}

interface Player extends PlayerView {
  token: string
  subject?: string
  lastChatAt?: number
  lastSeen: number
}
interface Room {
  messages: ChatMessage[]
  nextMessageId: number
  code: string
  players: Player[]
  hostId: string
  selectedGame: 'defusal' | 'dual-pacman' | 'battleship' | null
  stage: number
  revision: number
  touched: number
  match: BombState | null
  battleship: BattleshipState | null
  pacman: PacmanState | null
}

const roomLifetime = 60 * 60 * 1000
const reconnectWindow = 45_000

// One process owns the rooms. No room state is written to disk.
export function createRoomService(now: () => number = Date.now) {
  const rooms = new Map<string, Room>()
  const sessions = new Map<string, Room>()
  const listeners = new Map<string, Set<() => void>>()
  const streams = new Map<string, number>()

  function fail(status: number, message: string): never { throw new RoomError(status, message) }
  function publish(room: Room) {
    room.revision++
    room.touched = now()
    for (const listener of listeners.get(room.code) ?? []) listener()
  }
  function sweep() {
    for (const room of rooms.values()) {
      if (now() - room.touched > roomLifetime && !room.players.some(p => p.connected)) {
        for (const player of room.players) sessions.delete(player.token)
        rooms.delete(room.code)
        listeners.delete(room.code)
        continue
      }
      let changed = room.match ? tickBomb(room.match, now()) : false
      for (const player of room.players) {
        if (player.connected && !streams.has(player.token) && now() - player.lastSeen > reconnectWindow) {
          player.connected = false
          player.ready = false
          changed = true
        }
      }
      const connected = room.players.filter(p => p.connected)
      if (connected.length && !connected.some(p => p.id === room.hostId)) {
        room.hostId = connected[0]!.id
        changed = true
      }
      if (room.pacman) changed = tickPacman(room.pacman, now(), connected.map(p => p.id)) || changed
      if (changed) publish(room)
    }
  }
  function resolve(token: string | undefined) {
    sweep()
    const room = token ? sessions.get(token) : undefined
    const player = room?.players.find(p => p.token === token)
    if (!room || !player) return fail(401, 'Your session has ended. Reconnecting…')
    return { room, player }
  }
  function addPlayer(room: Room, seat: 1 | 2, identity?: PlayerIdentity) {
    const token = randomBytes(32).toString('hex')
    const player: Player = { id: randomBytes(8).toString('hex'), token, seat, subject: identity?.subject, name: identity?.name ?? `Player ${seat}`, ready: false, connected: true, lastSeen: now() }
    room.players.push(player)
    room.players.sort((a, b) => a.seat - b.seat)
    if (!room.hostId) room.hostId = player.id
    sessions.set(token, room)
    publish(room)
    return { token, lobby: view(token) }
  }
  function view(token: string): LobbyView {
    const { room, player } = resolve(token)
    return {
      messages: room.messages.map(message => ({ ...message })),
      code: room.code, revision: room.revision, hostId: room.hostId, selfId: player.id,
      players: room.players.map(({ id, seat, name, ready, connected }) => ({ id, seat, name, ready, connected })),
      selectedGame: room.selectedGame, stage: room.stage,
      battleship: room.battleship ? battleshipView(room.battleship, player.id, room.players.filter(p => p.connected).map(p => p.id)) : null,
      pacman: room.pacman ? pacmanView(room.pacman) : null,
      match: room.match ? bombView(room.match, room.match.defuserId === player.id ? room.match.solo ? 'solo' : 'defuser' : 'expert', now()) : null,
    }
  }
  function assertIdentity(token: string, identity: PlayerIdentity) {
    const { player } = resolve(token)
    if (player.subject !== identity.subject || player.seat !== identity.seat) return fail(401, 'Please reconnect to your player.')
  }
  function arrive(token?: string, identity?: PlayerIdentity) {
    sweep()
    if (identity) {
      // Account identity, never an old browser cookie, determines which player resumes.
      token = [...rooms.values()].flatMap(room => room.players).find(player => player.subject === identity.subject && player.seat === identity.seat)?.token
    }
    const previousRoom = token ? sessions.get(token) : undefined
    const previousPlayer = previousRoom?.players.find(p => p.token === token)
    if (previousRoom && previousPlayer && token) {
      if (identity && previousPlayer.name !== identity.name) { previousPlayer.name = identity.name; publish(previousRoom) }
      previousPlayer.lastSeen = now()
      if (!previousPlayer.connected) { previousPlayer.connected = true; publish(previousRoom) }
      return { token, lobby: view(token) }
    }
    let room = rooms.values().next().value as Room | undefined
    if (!room) {
      // A fresh ID lets clients distinguish this room from one lost on server restart.
      room = { messages: [], nextMessageId: 1, code: randomBytes(8).toString('hex'), players: [], hostId: '', selectedGame: null, stage: BOMB_STAGE.level, revision: 0, touched: now(), match: null, pacman: null, battleship: null }
      rooms.set(room.code, room)
    }
    const expired = room.players.filter(p => !p.connected && now() - p.lastSeen > reconnectWindow)
    if (expired.length) {
      // New devices get fresh identities; never inherit control of someone else's match.
      for (const player of expired) sessions.delete(player.token)
      room.players = room.players.filter(p => !expired.includes(p))
      room.battleship = null
      room.match = null
      room.pacman = null
      room.players.forEach(p => { p.ready = false })
      if (!room.players.some(p => p.id === room.hostId)) room.hostId = room.players[0]?.id ?? ''
      publish(room)
    }
    if (room.players.length >= ROOM_CAPACITY) return fail(409, 'Both player spots are occupied. Waiting for a spot…')
    if (room.match?.status === 'active' || room.pacman?.status === 'active' || (room.battleship && room.battleship.status !== 'finished')) return fail(409, 'A game is in progress. You’ll join when it ends.')
    const seat = identity?.seat ?? (room.players.some(p => p.seat === 1) ? 2 : 1)
    if (room.players.some(p => p.seat === seat)) return fail(409, 'Your player is still connected. Please try again shortly.')
    return addPlayer(room, seat, identity)
  }
  function act(token: string, input: unknown): LobbyView | null {
    const { room, player } = resolve(token)
    if (!input || typeof input !== 'object' || !('type' in input)) return fail(400, 'Unknown lobby action.')
    const action = input as LobbyAction
    player.lastSeen = now()
    if ((room.match?.status === 'active' || room.pacman?.status === 'active' || (room.battleship && room.battleship.status !== 'finished')) && ['select', 'stage', 'start', 'ready'].includes(action.type)) return fail(409, 'Finish or leave the current game first.')
    if (action.type === 'chat') {
      if (typeof action.text !== 'string' || !action.text.trim() || action.text.length > 500) return fail(400, 'Write a message of 1–500 characters.')
      if (player.lastChatAt !== undefined && now() - player.lastChatAt < 500) return fail(429, 'Please wait a moment before sending again.')
      player.lastChatAt = now()
      room.messages.push({ id: room.nextMessageId++, seat: player.seat, name: player.name, text: action.text.trim(), sentAt: now() })
      if (room.messages.length > 50) room.messages.shift()
    } else if (action.type === 'leave') {
      if (room.battleship) { room.battleship = null; room.players.forEach(p => { p.ready = false }) }
      sessions.delete(token)
      streams.delete(token)
      room.players = room.players.filter(p => p.id !== player.id)
      if (room.hostId === player.id) room.hostId = room.players.find(p => p.connected)?.id ?? room.players[0]?.id ?? ''
      if (!room.players.length) rooms.delete(room.code)
    } else if (action.type === 'ready') {
      if (typeof action.ready !== 'boolean') return fail(400, 'Invalid ready status.')
      player.ready = action.ready
    } else if (action.type === 'select') {
      if (player.id !== room.hostId) return fail(403, 'Only the host can choose a game.')
      if (action.game !== 'defusal' && action.game !== 'dual-pacman' && action.game !== 'battleship') return fail(400, 'That game is not available yet.')
      if (room.players.filter(p => p.connected).length < MIN_PLAYERS_TO_SELECT) return fail(409, 'Wait for a player to connect before choosing a game.')
      room.battleship = null
      room.match = null
      room.pacman = null
      room.selectedGame = action.game
      room.players.forEach(p => { p.ready = false })
    } else if (action.type === 'stage') {
      if (player.id !== room.hostId) return fail(403, 'Only the host can choose a stage.')
      if (room.selectedGame !== 'defusal') return fail(409, 'Choose a game first.')
      if (action.stage !== BOMB_STAGE.level) return fail(400, 'Only level 10 is available.')
      room.stage = action.stage
      room.players.forEach(p => { p.ready = false })
    } else if (action.type === 'start') {
      if (player.id !== room.hostId) return fail(403, 'Only the host can start a game.')
      if (!room.selectedGame) return fail(409, 'Choose a game first.')
      if (action.seedMode !== undefined && action.seedMode !== 'new' && action.seedMode !== 'retry') return fail(400, 'Unknown replay option.')
      const connected = room.players.filter(p => p.connected)
      if (!player.connected || connected.length < MIN_PLAYERS_TO_SELECT) return fail(409, 'Wait for players to connect.')
      if (connected.length > 1 && connected.some(p => !p.ready)) return fail(409, 'Both players must be ready.')
      if (room.selectedGame === 'battleship') {
        room.match = null
        room.pacman = null
        room.battleship = createBattleship(connected.map(p => ({ id: p.id, name: p.name })))
      } else if (room.selectedGame === 'dual-pacman') {
        room.battleship = null
        room.match = null
        room.pacman = createPacman(connected.map(p => ({ id: p.id, name: p.name, slot: p.seat - 1 })), now())
      } else {
        if (action.seedMode === 'retry' && !room.match) return fail(409, 'There is no previous bomb to retry.')
        const seed = action.seedMode === 'retry' ? room.match!.seed : undefined
        room.pacman = null
        room.match = createBomb(BOMB_STAGE.level, player.id, connected.length === 1, now(), seed)
      }
    } else if (action.type === 'return') {
      if (player.id !== room.hostId) return fail(403, 'Only the host can return the room to the lobby.')
      room.battleship = null
      room.match = null
      room.pacman = null
      room.players.forEach(p => { p.ready = false })
    } else if (action.type === 'battleship') {
      if (!room.battleship) return fail(409, 'Set sail first.')
      applyBattleshipCommand(room.battleship, player.id, action, room.players.filter(p => p.connected).map(p => p.id))
    } else if (action.type === 'pacman') {
      if (!room.pacman) return fail(409, 'Start Dual Pac-Man first.')
      applyPacmanCommand(room.pacman, player.id, action)
    } else if (action.type === 'bomb') {
      if (!room.match) return fail(409, 'Start a bomb first.')
      if (room.match.defuserId !== player.id) return fail(403, 'Only the defuser can operate the bomb.')
      applyBombCommand(room.match, action, now())
    } else return fail(400, 'Unknown lobby action.')
    publish(room)
    return action.type === 'leave' ? null : view(token)
  }
  function connect(token: string, listener: () => void) {
    const { room, player } = resolve(token)
    const group = listeners.get(room.code) ?? new Set()
    group.add(listener)
    listeners.set(room.code, group)
    streams.set(token, (streams.get(token) ?? 0) + 1)
    player.connected = true
    player.lastSeen = now()
    publish(room)
    return () => {
      group.delete(listener)
      const count = (streams.get(token) ?? 1) - 1
      if (count > 0) streams.set(token, count)
      else {
        streams.delete(token)
        if (sessions.has(token)) {
          player.connected = false
          player.ready = false
          player.lastSeen = now()
          const nextHost = room.players.find(p => p.connected)
          if (player.id === room.hostId && nextHost) room.hostId = nextHost.id
          publish(room)
        }
      }
    }
  }
  return { arrive, assertIdentity, view, act, connect, sweep }
}

export const roomService = createRoomService()
