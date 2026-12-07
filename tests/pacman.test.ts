import assert from 'node:assert/strict'
import { test } from 'node:test'
import { applyPacmanCommand, createPacman, pacmanView, tickPacman, PacmanError } from '../server/utils/pacman.ts'
import { createRoomService, RoomError } from '../server/utils/rooms.ts'
import { DIRECTIONS, isPassage, MAZE, MAZE_WIDTH, PLAYER_SPAWNS, STEP_MS, tileId } from '../shared/pacman-rules.ts'
import type { Direction } from '../shared/types/pacman.ts'

const players = [{ id: 'alice', name: 'Alice' }, { id: 'bob', name: 'Bob' }]
const fresh = () => createPacman(players, 0)
function steer(state: ReturnType<typeof fresh>, direction: Direction, id = 'alice', sequence = 1) {
  applyPacmanCommand(state, id, { type: 'pacman', matchId: state.id, direction, sequence })
}
function advance(state: ReturnType<typeof fresh>, ticks = 1) {
  for (let i = 0; i < ticks; i++) tickPacman(state, state.lastTick + STEP_MS, players.map(p => p.id))
}
function safe(state: ReturnType<typeof fresh>) {
  state.readyUntil = 0
  state.ghosts.forEach(g => { g.restUntil = 10000; g.resting = true })
}
const fails = (code: number) => (error: unknown) => (error instanceof PacmanError || error instanceof RoomError) && error.statusCode === code

test('all pellets are reachable from both player spawns, without crossing walls', () => {
  const state = fresh()
  assert.ok(MAZE.every(row => row.length === MAZE_WIDTH))
  for (const spawn of PLAYER_SPAWNS) {
    const queue = [spawn], visited = new Set([tileId(spawn)])
    for (let i = 0; i < queue.length; i++) {
      for (const delta of Object.values(DIRECTIONS)) {
        const p = { x: queue[i]!.x + delta.x, y: queue[i]!.y + delta.y }, id = tileId(p)
        if (isPassage(p.x, p.y) && !visited.has(id)) { visited.add(id); queue.push(p) }
      }
    }
    assert.ok([...state.pellets, ...state.powerPellets].every(id => visited.has(id)))
  }
  assert.equal(state.powerPellets.size, 4)
})

test('controls are per-player, keep a buffered turn, and never cross walls', () => {
  const state = fresh(); safe(state)
  steer(state, 'right'); advance(state)
  assert.equal(state.players[0]!.x, 2)
  assert.equal(state.players[1]!.x, 17)
  assert.equal(state.score, 10)
  steer(state, 'up', 'alice', 2)
  advance(state, 2)
  assert.deepEqual({ x: state.players[0]!.x, y: state.players[0]!.y }, { x: 4, y: 13 })
  advance(state)
  assert.equal(state.players[0]!.y, 12)
  advance(state, 5)
  assert.ok(state.players.every(p => isPassage(p.x, p.y)))
})

test('a pellet shared by both players scores once', () => {
  const state = fresh(); safe(state)
  Object.assign(state.players[0]!, { x: 2, y: 3 })
  Object.assign(state.players[1]!, { x: 4, y: 3 })
  steer(state, 'right'); steer(state, 'left', 'bob')
  advance(state)
  assert.equal(state.score, 10)
  assert.equal(state.players[0]!.x, state.players[1]!.x)
})

test('rejects invalid and stale input, ignores duplicates and out-of-order directions', () => {
  const state = fresh(); safe(state)
  const command = { type: 'pacman', matchId: state.id, direction: 'right', sequence: 10 } as const
  applyPacmanCommand(state, 'alice', command)
  steer(state, 'left', 'alice', 9)
  steer(state, 'left', 'alice', 10)
  advance(state)
  assert.equal(state.players[0]!.x, 2)
  assert.throws(() => applyPacmanCommand(state, 'alice', { ...command, matchId: 'old' }), fails(409))
  assert.throws(() => applyPacmanCommand(state, 'stranger', command), fails(403))
  for (const direction of ['diagonal', '__proto__', null]) assert.throws(() => applyPacmanCommand(state, 'alice', { ...command, direction } as never), fails(400))
  assert.throws(() => applyPacmanCommand(state, 'alice', { ...command, sequence: NaN }), fails(400))
})

test('collisions including crossed paths cost one shared life and reset with a countdown', () => {
  const state = fresh(); safe(state)
  Object.assign(state.players[0]!, { x: 2, y: 3 })
  Object.assign(state.ghosts[0]!, { x: 3, y: 3, direction: 'left', restUntil: 0, resting: false })
  state.tick = 1 // Ghosts move on even ticks, swapping tiles with the player.
  steer(state, 'right'); advance(state)
  assert.equal(state.lives, 2)
  assert.equal(state.status, 'active')
  assert.ok(pacmanView(state).countdown > 0)
  assert.equal(state.players[0]!.moving, false)
  assert.equal(state.players[0]!.x, PLAYER_SPAWNS[0]!.x)
})

test('power pellets protect the whole team, eating a ghost scores and rests it', () => {
  const state = fresh(); safe(state)
  Object.assign(state.players[0]!, { x: 2, y: 1 })
  Object.assign(state.players[1]!, { x: 5, y: 3 })
  Object.assign(state.ghosts[0]!, { x: 5, y: 3, restUntil: 0, resting: false })
  steer(state, 'left'); advance(state)
  assert.equal(state.lives, 3)
  assert.equal(state.score, 260) // Power pellet, Bob's pellet, ghost.
  assert.equal(state.ghosts[0]!.resting, true)
  assert.equal(pacmanView(state).powerSeconds, 8)
  assert.equal(state.powerPellets.has(tileId({ x: 1, y: 1 })), false)
})

test('last pellet wins, final life loses, and terminal rounds cannot change', () => {
  const won = fresh(); safe(won)
  won.pellets = new Set([tileId({ x: 2, y: 13 })]); won.powerPellets.clear()
  steer(won, 'right'); advance(won)
  assert.equal(won.status, 'won')
  const snapshot = pacmanView(won)
  advance(won, 100)
  assert.deepEqual(pacmanView(won), snapshot)
  assert.throws(() => steer(won, 'left', 'alice', 2), fails(409))
  const lost = fresh(); safe(lost); lost.lives = 1
  Object.assign(lost.ghosts[0]!, { ...PLAYER_SPAWNS[0], resting: false, restUntil: 0 })
  advance(lost)
  assert.equal(lost.status, 'lost')
  assert.equal(lost.lives, 0)
})

test('disconnect pauses clocks and movement, reconnect resumes without a catch-up burst', () => {
  const state = fresh(); safe(state); state.powerUntil = 40
  steer(state, 'right'); advance(state)
  const before = state.tick
  tickPacman(state, 10000, ['alice'])
  tickPacman(state, 20000, ['alice'])
  assert.equal(state.paused, true)
  assert.equal(state.tick, before)
  tickPacman(state, 30000, ['alice', 'bob'])
  assert.equal(state.paused, false)
  assert.equal(state.tick, before)
  advance(state)
  assert.equal(state.tick, before + 1)
})

test('repeated subscribers do not speed simulation up and server stalls have bounded catch-up', () => {
  const state = fresh(); safe(state)
  tickPacman(state, 160, ['alice', 'bob'])
  for (let i = 0; i < 10; i++) tickPacman(state, 160, ['alice', 'bob'])
  assert.equal(state.tick, 1)
  tickPacman(state, 100000, ['alice', 'bob'])
  assert.equal(state.tick, 6)
  assert.equal(tickPacman(state, 100000, ['alice', 'bob']), false)
})

test('room flow supports co-op, solo, reconnection, isolation, and switching back to defusal', () => {
  let now = 0
  const rooms = createRoomService(() => now)
  const host = rooms.arrive()
  const guest = rooms.arrive()
  const hostOff = rooms.connect(host.token, () => {})
  let guestOff = rooms.connect(guest.token, () => {})
  rooms.act(host.token, { type: 'select', game: 'dual-pacman' })
  assert.throws(() => rooms.act(guest.token, { type: 'start' }), fails(403))
  assert.throws(() => rooms.act(host.token, { type: 'start' }), fails(409))
  rooms.act(host.token, { type: 'ready', ready: true }); rooms.act(guest.token, { type: 'ready', ready: true })
  rooms.act(host.token, { type: 'start' })
  const first = rooms.view(host.token).pacman!
  assert.equal(first.players.length, 2)
  assert.equal(rooms.view(host.token).match, null)
  assert.deepEqual(rooms.view(host.token).pacman, rooms.view(guest.token).pacman)
  assert.throws(() => rooms.act(host.token, { type: 'bomb', matchId: first.id }), fails(409))
  assert.throws(() => rooms.act(host.token, { type: 'select', game: 'defusal' }), fails(409))
  rooms.act(guest.token, { type: 'pacman', matchId: first.id, direction: 'left', sequence: 1 })
  for (let i = 0; i < 15; i++) { now += STEP_MS; rooms.sweep() }
  assert.equal(rooms.view(host.token).pacman!.players[0]!.x, 1)
  assert.ok(rooms.view(host.token).pacman!.players[1]!.x < 17)
  guestOff()
  now += 1000
  assert.equal(rooms.view(host.token).pacman!.paused, true)
  guestOff = rooms.connect(guest.token, () => {})
  assert.equal(rooms.view(host.token).pacman!.paused, false)
  rooms.act(host.token, { type: 'return' })
  rooms.act(guest.token, { type: 'leave' })
  rooms.act(host.token, { type: 'start' })
  assert.equal(rooms.view(host.token).pacman!.players.length, 1)
  assert.throws(() => rooms.act(host.token, { type: 'pacman', matchId: first.id, direction: 'right', sequence: 2 }), fails(409))
  rooms.act(host.token, { type: 'return' })
  rooms.act(host.token, { type: 'select', game: 'defusal' })
  rooms.act(host.token, { type: 'start' })
  assert.equal(rooms.view(host.token).pacman, null)
  assert.ok(rooms.view(host.token).match)
  guestOff(); hostOff()
})
