import assert from 'node:assert/strict'
import { test } from 'node:test'
import { applyBombCommand, bombView, createBomb, tickBomb, BombError } from '../server/utils/bomb.ts'
import type { BombState } from '../server/utils/bomb.ts'
import type { BombCommand, BombInput, BombModule } from '../shared/types/bomb.ts'
import { createRoomService, RoomError } from '../server/utils/rooms.ts'

let actionId = 0
const rejected = (status: number) => (error: unknown) => (error instanceof BombError || error instanceof RoomError) && error.statusCode === status
function command(bomb: BombState, panel: BombModule, input: BombInput): BombCommand {
  return { type: 'bomb', matchId: bomb.id, moduleId: panel.id, revision: panel.revision, requestId: `test-action-${++actionId}`, input }
}

// Reference player follows the published manual using only the public defuser view.
// Memory history belongs to this simulated player, not the server's private state.
const priority = ['ring', 'triangle', 'wave', 'diamond', 'star', 'cross', 'square', 'moon']
function referenceAnswer(bomb: BombState, panel: BombModule, history: Map<string, { position: number; label: number }>): BombInput {
  const view = bombView(bomb, 'solo', 0)
  const serial = Number(view.device!.serial.at(-1))
  const output = panel.dependencyId ? view.modules.find(m => m.id === panel.dependencyId)!.output! : null
  if (panel.kind === 'wires') {
    const intact = panel.wires.filter(w => !w.cut).sort((a, b) => a.label - b.label)
    let target
    if (panel.rule === 'basic') target = intact.find(w => w.color === 'red') ?? intact.at(-1)
    else {
      const preferred = (output ?? serial) % 2 === 0 ? 'blue' : 'yellow'
      target = intact.find(w => w.color === preferred) ?? intact.find(w => w.color === 'red') ?? intact[0]
    }
    return { kind: 'wires', wireId: target!.id }
  }
  if (panel.kind === 'glyphs') {
    const order = priority.filter(glyph => panel.glyphs.includes(glyph))
    if (panel.rule !== 'basic' && (output ?? serial) % 2) order.reverse()
    return { kind: 'glyphs', glyph: order[panel.entered.length]! }
  }
  if (panel.kind === 'memory') {
    let display = panel.display + (output ?? 0)
    while (display > 4) display -= 4
    const previous = history.get(panel.id)
    let position = display
    if (display === 2 && previous) position = panel.labels.indexOf(previous.label) + 1
    if (display === 3 && previous) position = previous.position
    if (display === 4) position = panel.labels.indexOf(4) + 1
    history.set(panel.id, { position, label: panel.labels[position - 1]! })
    return { kind: 'memory', position }
  }
  let total = panel.target + (output ?? 0)
  if (total >= 16) total -= 16
  const enabled = panel.weights.map(weight => (total & weight) !== 0)
  return { kind: 'switches', enabled: panel.rule !== 'basic' && serial % 2 ? enabled.map(value => !value) : enabled }
}
function solve(bomb: BombState, start = 1000) {
  const history = new Map<string, { position: number; label: number }>()
  let time = start
  let steps = 0
  while (bomb.status === 'active') {
    const view = bombView(bomb, 'solo', time)
    const panel = view.modules.find(m => !m.solved && (!m.dependencyId || view.modules.find(other => other.id === m.dependencyId)?.solved))
    assert.ok(panel, 'every unsolved bomb has an accessible next panel')
    applyBombCommand(bomb, command(bomb, panel, referenceAnswer(bomb, panel, history)), time)
    time += 200
    assert.ok(++steps < 100, 'a generated bomb has a bounded solution')
  }
  assert.equal(bomb.status, 'won')
  assert.equal(bomb.strikes, 0)
}

test('level 10 is solvable from public clues over 200 seeds', () => {
  for (let seed = 0; seed < 200; seed++) {
    const bomb = createBomb(10, 'defuser', true, 0, seed)
    assert.equal(bomb.modules.length, 8)
    assert.equal(bomb.durationSeconds, 720)
    assert.ok(bomb.modules.filter(m => m.visible.kind === 'memory').every(m => m.visible.kind === 'memory' && m.visible.rounds === 5))
    solve(bomb)
  }
})

test('retired difficulty levels cannot be created', () => {
  for (const stage of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 10.5, NaN]) {
    assert.throws(() => createBomb(stage, 'defuser', true, 0), rejected(400))
  }
})

// Prepare a reachable panel through valid inputs, preserving the level-10 dependency chain.
function advanceTo(bomb: BombState, kind: BombModule['kind']) {
  const history = new Map<string, { position: number; label: number }>()
  for (let step = 0; step < 100; step++) {
    const view = bombView(bomb, 'solo', 0)
    const panel = view.modules.find(m => !m.solved && (!m.dependencyId || view.modules.find(p => p.id === m.dependencyId)?.solved))!
    if (panel.kind === kind) return panel
    applyBombCommand(bomb, command(bomb, panel, referenceAnswer(bomb, panel, history)), 0)
  }
  throw new Error('Unreachable fixture')
}

test('seed and stage reproduce the device, initial layout, and questions', () => {
  const one = bombView(createBomb(10, 'a', true, 0, 123456), 'solo', 0)
  const two = bombView(createBomb(10, 'b', true, 0, 123456), 'solo', 0)
  assert.notEqual(one.id, two.id)
  assert.deepEqual(one.device, two.device)
  assert.deepEqual(one.modules, two.modules)
  assert.deepEqual(one.layout, two.layout)
  assert.notDeepEqual(one.modules, bombView(createBomb(10, 'a', true, 0, 123457), 'solo', 0).modules)
})

test('expert snapshots do not contain device clues, panels, layout, seed, or hidden answers', () => {
  const bomb = createBomb(10, 'a', false, 0, 44)
  const expert = bombView(bomb, 'expert', 1000)
  assert.equal(expert.device, null)
  assert.equal(expert.seed, null)
  assert.deepEqual(expert.modules, [])
  assert.deepEqual(expert.layout, [])
  assert.ok(!JSON.stringify(expert).includes(bomb.device.serial))
  const defuser = bombView(bomb, 'defuser', 1000)
  assert.ok(!JSON.stringify(defuser).includes('cards'))
  assert.ok(!JSON.stringify(defuser).includes('history'))
  assert.ok(defuser.modules.every(panel => panel.output === null))
  defuser.modules[0]!.solved = true
  assert.equal(bomb.modules[0]!.visible.solved, false, 'snapshots do not alias server state')
})

test('identical submitted actions are idempotent, including after the timer expires', () => {
  const bomb = createBomb(10, 'a', true, 0, 1)
  const panel = advanceTo(bomb, 'glyphs')
  const action = command(bomb, panel, referenceAnswer(bomb, panel, new Map()))
  assert.equal(applyBombCommand(bomb, action, 100), true)
  assert.equal(applyBombCommand(bomb, action, 101), false)
  assert.equal(bomb.modules.find(m => m.visible.kind === 'glyphs')!.visible.revision, 1)
  assert.equal(bomb.strikes, 0)
  assert.equal(applyBombCommand(bomb, action, bomb.deadline), false)
  assert.equal(bomb.status, 'lost')
})

test('expiry is authoritative at the exact deadline and no action can revive the match', () => {
  const bomb = createBomb(10, 'a', true, 0, 9)
  const panel = bombView(bomb, 'solo', 0).modules[0]!
  const action = command(bomb, panel, referenceAnswer(bomb, panel, new Map()))
  assert.throws(() => applyBombCommand(bomb, action, bomb.deadline), rejected(409))
  assert.equal(bomb.status, 'lost')
  assert.equal(bomb.lossReason, 'time')
  assert.equal(bomb.endedAt, bomb.deadline)
  assert.equal(bomb.strikes, 0)
  assert.throws(() => applyBombCommand(bomb, { ...action, requestId: 'new-action-id' }, bomb.deadline + 1), rejected(409))
})

test('the third wrong submission ends the bomb; malformed input does not add strikes', () => {
  const bomb = createBomb(10, 'a', true, 0, 5)
  let panel = advanceTo(bomb, 'switches')
  assert.throws(() => applyBombCommand(bomb, command(bomb, panel, { kind: 'switches', enabled: [true] }), 1), rejected(400))
  assert.equal(bomb.strikes, 0)
  const answer = referenceAnswer(bomb, panel, new Map())
  assert.equal(answer.kind, 'switches')
  if (answer.kind !== 'switches') throw new Error('test fixture')
  const wrong = { kind: 'switches' as const, enabled: answer.enabled.map((value, i) => i === 0 ? !value : value) }
  for (let i = 0; i < 3; i++) {
    panel = bombView(bomb, 'solo', i).modules.find(m => m.kind === 'switches')!
    applyBombCommand(bomb, command(bomb, panel, wrong), i + 2)
  }
  assert.equal(bomb.strikes, 3)
  assert.equal(bomb.status, 'lost')
  assert.equal(bomb.lossReason, 'strikes')
})

test('dependencies block input without a strike and are solvable without cycles', () => {
  const bomb = createBomb(10, 'a', true, 0, 56)
  const panel = bombView(bomb, 'solo', 0).modules.find(m => m.dependencyId)!
  assert.throws(() => applyBombCommand(bomb, command(bomb, panel, { kind: 'glyphs', glyph: 'ring' }), 100), rejected(409))
  assert.equal(bomb.strikes, 0)
  solve(bomb)
})

test('announced changes wait for an action boundary, preserve progress, and reject stale clues', () => {
  const bomb = createBomb(10, 'a', true, 0, 77)
  advanceTo(bomb, 'glyphs')
  const old = bombView(bomb, 'solo', 0)
  assert.equal(tickBomb(bomb, 45_000), true)
  assert.ok(bomb.pendingShift)
  tickBomb(bomb, 51_000)
  assert.deepEqual(bomb.layout, old.layout, 'the wall clock does not move panels under a finger')
  const glyphs = bombView(bomb, 'solo', 51_000).modules.find(m => m.kind === 'glyphs')!
  applyBombCommand(bomb, command(bomb, glyphs, referenceAnswer(bomb, glyphs, new Map())), 51_000)
  assert.notDeepEqual(bomb.layout, old.layout)
  const updated = bombView(bomb, 'solo', 51_000)
  const changedWire = updated.modules.find(m => m.kind === 'wires' && !m.solved && m.revision > 0)!
  assert.ok(changedWire, 'an untouched wire panel was retuned')
  const staleWire = old.modules.find(m => m.id === changedWire.id)!
  assert.throws(() => applyBombCommand(bomb, command(bomb, staleWire, referenceAnswer(bomb, staleWire, new Map())), 52_000), rejected(409))
  assert.equal(bomb.strikes, 0)
  const progress = updated.modules.find(m => m.kind === 'glyphs')!
  assert.equal(progress.kind === 'glyphs' ? progress.entered.length : 0, 1)
  solve(bomb, 53_000)
})

test('old-match IDs and stale revisions cannot mutate a new panel', () => {
  const bomb = createBomb(10, 'a', true, 0, 91)
  const panel = bombView(bomb, 'solo', 0).modules[0]!
  const correct = command(bomb, panel, referenceAnswer(bomb, panel, new Map()))
  assert.throws(() => applyBombCommand(bomb, { ...correct, matchId: 'old-match' }, 100), rejected(409))
  assert.throws(() => applyBombCommand(bomb, { ...correct, revision: 50 }, 100), rejected(409))
  assert.equal(bomb.strikes, 0)
  assert.equal(panel.solved, false)
})

test('memory mistakes reset only their own sequence and preserve other solved modules', () => {
  const bomb = createBomb(10, 'a', true, 0, 92)
  const memory = advanceTo(bomb, 'memory')
  const history = new Map<string, { position: number; label: number }>()
  applyBombCommand(bomb, command(bomb, memory, referenceAnswer(bomb, memory, history)), 2)
  const next = bombView(bomb, 'solo', 3).modules.find(m => m.kind === 'memory')!
  const answer = referenceAnswer(bomb, next, history)
  if (answer.kind !== 'memory') throw new Error('test fixture')
  applyBombCommand(bomb, command(bomb, next, { kind: 'memory', position: answer.position % 4 + 1 }), 3)
  const state = bombView(bomb, 'solo', 4)
  const reset = state.modules.find(m => m.kind === 'memory')!
  assert.equal(reset.kind === 'memory' ? reset.round : -1, 0)
  assert.equal(state.modules.find(m => m.kind === 'wires')!.solved, true)
  assert.equal(state.strikes, 1)
})

test('solo room can select, arm, play, restore and return to the same lobby', () => {
  const rooms = createRoomService()
  const host = rooms.arrive()
  rooms.act(host.token, { type: 'select', game: 'defusal' })
  const started = rooms.act(host.token, { type: 'start' })!
  assert.equal(started.match?.role, 'solo')
  const panel = started.match!.modules.find(m => m.kind === 'wires')!
  if (panel.kind !== 'wires') throw new Error('test fixture')
  const preferred = Number(started.match!.device!.serial.at(-1)) % 2 === 0 ? 'blue' : 'yellow'
  const ordered = [...panel.wires].sort((a, b) => a.label - b.label)
  const wire = ordered.find(w => w.color === preferred) ?? ordered.find(w => w.color === 'red') ?? ordered[0]!
  rooms.act(host.token, { type: 'bomb', matchId: started.match!.id, moduleId: panel.id, revision: panel.revision, requestId: 'solo-action-id', input: { kind: 'wires', wireId: wire.id } })
  const restored = rooms.view(host.token)
  assert.equal(restored.match!.modules.find(m => m.id === panel.id)!.revision, 1)
  assert.throws(() => rooms.act(host.token, { type: 'start' }), rejected(409))
  assert.throws(() => rooms.act(host.token, { type: 'stage', stage: 5 }), rejected(409))
  const returned = rooms.act(host.token, { type: 'return' })!
  assert.equal(returned.code, host.lobby.code)
  assert.equal(returned.match, null)
  assert.equal(returned.players.length, 1)
})

test('co-op start requires readiness; expert cannot cut wires or take over after host disconnect', () => {
  const rooms = createRoomService()
  const host = rooms.arrive()
  const guest = rooms.arrive()
  const hostOff = rooms.connect(host.token, () => {})
  const guestOff = rooms.connect(guest.token, () => {})
  rooms.act(host.token, { type: 'select', game: 'defusal' })
  assert.throws(() => rooms.act(host.token, { type: 'start' }), rejected(409))
  rooms.act(host.token, { type: 'ready', ready: true })
  rooms.act(guest.token, { type: 'ready', ready: true })
  const started = rooms.act(host.token, { type: 'start' })!
  assert.equal(started.match!.role, 'defuser')
  assert.equal(rooms.view(guest.token).match!.role, 'expert')
  assert.deepEqual(rooms.view(guest.token).match!.modules, [])
  const panel = started.match!.modules[0]!
  const action: BombCommand = { type: 'bomb', matchId: started.match!.id, moduleId: panel.id, revision: 0, requestId: 'expert-action-id', input: { kind: 'wires', wireId: 'w0' } }
  assert.throws(() => rooms.act(guest.token, action), rejected(403))
  hostOff()
  assert.equal(rooms.view(guest.token).hostId, guest.lobby.selfId)
  assert.equal(rooms.view(guest.token).match!.role, 'expert')
  assert.throws(() => rooms.act(guest.token, action), rejected(403))
  rooms.act(guest.token, { type: 'return' })
  assert.equal(rooms.view(guest.token).match, null)
  guestOff()
})

test('late joins wait until a solo bomb ends; retry reproduces it with a new match ID', () => {
  let now = 1000
  const rooms = createRoomService(() => now)
  const host = rooms.arrive()
  const off = rooms.connect(host.token, () => {})
  rooms.act(host.token, { type: 'select', game: 'defusal' })
  const first = rooms.act(host.token, { type: 'start' })!.match!
  assert.throws(() => rooms.arrive(), rejected(409))
  now = first.deadline
  const ended = rooms.view(host.token).match!
  assert.equal(ended.status, 'lost')
  assert.ok(ended.seed !== null)
  const replay = rooms.act(host.token, { type: 'start', seedMode: 'retry' })!.match!
  assert.notEqual(replay.id, first.id)
  assert.deepEqual(replay.modules, first.modules)
  assert.deepEqual(replay.layout, first.layout)
  assert.deepEqual(replay.device, first.device)
  off()
})


test('manual readers receive no timing, strikes, progress, feedback or final outcome', () => {
  const bomb = createBomb(10, 'operator', false, 1000, 42)
  const before = bombView(bomb, 'expert', 1000)
  bomb.strikes = 2
  bomb.modules[0]!.visible.solved = true
  bomb.events.push({ id: 999, at: 1000, kind: 'solved', moduleId: 'A1', text: 'Secret progress' })
  bomb.pendingShift = { after: 5000, retune: true }
  assert.deepEqual(bombView(bomb, 'expert', 1000), before)
  const operator = bombView(bomb, 'defuser', 1000)
  assert.equal(operator.strikes, 2)
  assert.equal(operator.solvedModules, 1)
  assert.equal(operator.deadline, bomb.deadline)
  for (const status of ['won', 'lost'] as const) {
    bomb.status = status
    bomb.lossReason = status === 'lost' ? 'strikes' : null
    bomb.endedAt = 2000
    const expert = bombView(bomb, 'expert', 2000)
    assert.equal(expert.status, 'finished')
    for (const key of ['deadline', 'startedAt', 'endedAt', 'durationSeconds', 'strikes', 'strikeLimit', 'solvedModules', 'totalModules', 'lossReason', 'seed', 'pendingShift', 'device'] as const) assert.equal(expert[key], null, key)
    assert.deepEqual(expert.events, [])
    assert.deepEqual(expert.modules, [])
    assert.deepEqual(expert.layout, [])
  }
})
