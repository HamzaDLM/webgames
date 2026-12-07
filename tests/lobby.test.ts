import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createRoomService, RoomError } from '../server/utils/rooms.ts'

const fails = (status: number) => (error: unknown) => error instanceof RoomError && error.statusCode === status

test('automatically assigns two seats in the same room and keeps session tokens private', () => {
  const rooms = createRoomService()
  const first = rooms.arrive()
  const second = rooms.arrive()
  assert.equal(first.lobby.code, second.lobby.code)
  assert.deepEqual(second.lobby.players.map(p => [p.seat, p.name]), [[1, 'Player 1'], [2, 'Player 2']])
  assert.notEqual(first.token, second.token)
  assert.ok(!JSON.stringify(second.lobby).includes(first.token))
  assert.ok(!JSON.stringify(second.lobby).includes(second.token))
  assert.throws(() => rooms.arrive(), fails(409))
})

test('refresh and multiple tabs resume the same seat without requiring credentials', () => {
  const rooms = createRoomService()
  const first = rooms.arrive()
  const second = rooms.arrive()
  const resumed = rooms.arrive(first.token)
  assert.equal(resumed.token, first.token)
  assert.equal(resumed.lobby.selfId, first.lobby.selfId)
  assert.equal(resumed.lobby.players.length, 2)
  assert.equal(rooms.arrive(second.token).lobby.selfId, second.lobby.selfId)
})

test('allows solo host selection for testing while retaining host authority', () => {
  const rooms = createRoomService()
  const host = rooms.arrive()
  rooms.act(host.token, { type: 'select', game: 'defusal' })
  assert.equal(rooms.view(host.token).selectedGame, 'defusal')
  rooms.act(host.token, { type: 'stage', stage: 10 })
  assert.equal(rooms.view(host.token).stage, 10)
  const guest = rooms.arrive()
  assert.throws(() => rooms.act(guest.token, { type: 'select', game: 'defusal' }), fails(403))
  assert.throws(() => rooms.act(host.token, { type: 'select', game: 'unknown-game' }), fails(400))
  rooms.act(host.token, { type: 'select', game: 'defusal' })
  assert.equal(rooms.view(guest.token).selectedGame, 'defusal')
})

test('only the host can choose a valid stage and stage changes clear readiness', () => {
  const rooms = createRoomService()
  const host = rooms.arrive()
  const guest = rooms.arrive()
  assert.throws(() => rooms.act(host.token, { type: 'stage', stage: 2 }), fails(409))
  rooms.act(host.token, { type: 'select', game: 'defusal' })
  rooms.act(host.token, { type: 'ready', ready: true })
  rooms.act(guest.token, { type: 'ready', ready: true })
  assert.throws(() => rooms.act(guest.token, { type: 'stage', stage: 2 }), fails(403))
  for (const stage of [0, 11, 1.5, '2']) assert.throws(() => rooms.act(host.token, { type: 'stage', stage }), fails(400))
  rooms.act(host.token, { type: 'stage', stage: 10 })
  assert.equal(rooms.view(guest.token).stage, 10)
  assert.ok(rooms.view(host.token).players.every(player => !player.ready))
})

test('broadcasts updates and preserves per-device identity', () => {
  const rooms = createRoomService()
  const host = rooms.arrive()
  const guest = rooms.arrive()
  const received: boolean[] = []
  const disconnect = rooms.connect(host.token, () => { received.push(rooms.view(host.token).players[1]!.ready) })
  rooms.act(guest.token, { type: 'ready', ready: true })
  assert.equal(received.at(-1), true)
  assert.notEqual(rooms.view(host.token).selfId, rooms.view(guest.token).selfId)
  assert.equal(rooms.view(host.token).code, rooms.view(guest.token).code)
  disconnect()
})

test('a disconnect clears ready status, transfers host, and reconnects the same player', () => {
  const rooms = createRoomService()
  const host = rooms.arrive()
  const guest = rooms.arrive()
  const hostOff = rooms.connect(host.token, () => {})
  const guestOff = rooms.connect(guest.token, () => {})
  rooms.act(host.token, { type: 'ready', ready: true })
  hostOff()
  const state = rooms.view(guest.token)
  assert.equal(state.hostId, guest.lobby.selfId)
  assert.equal(state.players[0]!.connected, false)
  assert.equal(state.players[0]!.ready, false)
  rooms.act(guest.token, { type: 'select', game: 'defusal' })
  assert.equal(rooms.view(guest.token).selectedGame, 'defusal')
  const recoveredOff = rooms.connect(host.token, () => {})
  assert.equal(rooms.view(host.token).selfId, host.lobby.selfId)
  assert.equal(rooms.view(host.token).players.length, 2)
  recoveredOff()
  guestOff()
})

test('closing one of multiple browser streams does not mark its player disconnected', () => {
  const rooms = createRoomService()
  const host = rooms.arrive()
  const first = rooms.connect(host.token, () => {})
  const second = rooms.connect(host.token, () => {})
  first()
  assert.equal(rooms.view(host.token).players[0]!.connected, true)
  second()
  assert.equal(rooms.view(host.token).players[0]!.connected, false)
})

test('leaving invalidates the session and transfers ownership', () => {
  const rooms = createRoomService()
  const host = rooms.arrive()
  const guest = rooms.arrive()
  rooms.act(host.token, { type: 'leave' })
  assert.throws(() => rooms.view(host.token), fails(401))
  assert.equal(rooms.view(guest.token).hostId, guest.lobby.selfId)
  assert.equal(rooms.view(guest.token).players.length, 1)
})

test('abandoned rooms expire and lost initial connections stop counting as online', () => {
  let time = 0
  const rooms = createRoomService(() => time)
  const host = rooms.arrive()
  time += 46_000
  assert.equal(rooms.view(host.token).players[0]!.connected, false)
  time += 3_600_001
  assert.throws(() => rooms.view(host.token), fails(401))
})

test('invalid actions cannot change ready status or forge membership', () => {
  const rooms = createRoomService()
  const host = rooms.arrive()
  assert.throws(() => rooms.act('forged', { type: 'ready', ready: true }), fails(401))
  assert.throws(() => rooms.act(host.token, { type: 'ready', ready: 'true' }), fails(400))
  assert.throws(() => rooms.act(host.token, { type: 'unknown' }), fails(400))
  assert.equal(rooms.view(host.token).players[0]!.ready, false)
})


test('brief disconnections reserve seats; expired seats can be reclaimed without renumbering the other player', () => {
  let time = 0
  const rooms = createRoomService(() => time)
  const first = rooms.arrive()
  const second = rooms.arrive()
  const firstOff = rooms.connect(first.token, () => {})
  rooms.connect(second.token, () => {})
  firstOff()
  assert.throws(() => rooms.arrive(), fails(409))
  const resumed = rooms.arrive(first.token)
  assert.equal(resumed.lobby.selfId, first.lobby.selfId)
  assert.equal(resumed.lobby.players.find(p => p.seat === 1)!.connected, true)
  time += 46_000
  rooms.sweep()
  time += 46_000
  const replacement = rooms.arrive()
  assert.equal(replacement.lobby.players.find(p => p.id === replacement.lobby.selfId)!.seat, 1)
  assert.equal(replacement.lobby.players.find(p => p.id === second.lobby.selfId)!.seat, 2)
  assert.throws(() => rooms.view(first.token), fails(401))
})

test('replacing a departed device cancels its old match instead of assigning its controls to a stranger', () => {
  let time = 0
  const rooms = createRoomService(() => time)
  const first = rooms.arrive(), second = rooms.arrive()
  rooms.connect(first.token, () => {})
  const secondOff = rooms.connect(second.token, () => {})
  rooms.act(first.token, { type: 'select', game: 'dual-pacman' })
  rooms.act(first.token, { type: 'ready', ready: true })
  rooms.act(second.token, { type: 'ready', ready: true })
  rooms.act(first.token, { type: 'start' })
  secondOff()
  assert.equal(rooms.view(first.token).pacman!.paused, true)
  time += 46_000
  const replacement = rooms.arrive()
  assert.equal(replacement.lobby.pacman, null)
  assert.equal(rooms.view(first.token).pacman, null)
  assert.notEqual(replacement.lobby.selfId, second.lobby.selfId)
  assert.ok(replacement.lobby.players.every(p => !p.ready))
})

test('old cookies after a server restart automatically enter the new shared room', () => {
  const before = createRoomService()
  const old = before.arrive()
  const after = createRoomService()
  const first = after.arrive(old.token)
  const second = after.arrive('unknown-token')
  assert.equal(first.lobby.code, second.lobby.code)
  assert.notEqual(first.lobby.code, old.lobby.code)
  assert.notEqual(first.token, old.token)
})


test('only level 10 is available in the lobby and every new bomb', () => {
  const rooms = createRoomService()
  const host = rooms.arrive()
  assert.equal(host.lobby.stage, 10)
  rooms.act(host.token, { type: 'select', game: 'defusal' })
  for (const stage of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 10.5, '10']) {
    assert.throws(() => rooms.act(host.token, { type: 'stage', stage }), fails(400))
  }
  const match = rooms.act(host.token, { type: 'start' })!.match!
  assert.equal(match.stage, 10)
  assert.equal(match.totalModules, 8)
  assert.equal(match.durationSeconds, 720)
})
