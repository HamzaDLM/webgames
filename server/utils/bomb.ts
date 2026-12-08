import { randomInt, randomUUID } from 'node:crypto'
import { BOMB_STAGE, GLYPHS } from '../../shared/bomb-rules.ts'
import type { BombCommand, BombEvent, BombModule, BombRole, BombView, WireColor } from '../../shared/types/bomb.ts'

export class BombError extends Error {
  statusCode: number
  constructor(status: number, message: string) { super(message); this.statusCode = status }
}

interface PrivateModule {
  visible: BombModule
  output: number
  cards: { display: number; labels: number[] }[]
  history: { position: number; label: number }[]
}
export interface BombState {
  id: string
  seed: number
  stage: number
  defuserId: string
  solo: boolean
  status: 'active' | 'won' | 'lost'
  lossReason: 'time' | 'strikes' | null
  startedAt: number
  deadline: number
  endedAt: number | null
  durationSeconds: number
  strikes: number
  device: { serial: string; batteries: number }
  modules: PrivateModule[]
  layout: string[]
  events: BombEvent[]
  eventId: number
  seenActions: Set<string>
  nextShiftAt: number | null
  pendingShift: { after: number; retune: boolean } | null
  shiftCount: number
}

function rng(seed: number) {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let value = Math.imul(state ^ state >>> 15, 1 | state)
    value ^= value + Math.imul(value ^ value >>> 7, 61 | value)
    return ((value ^ value >>> 14) >>> 0) / 4294967296
  }
}
function shuffle<T>(values: readonly T[], random: () => number): T[] {
  const result = [...values]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[result[i], result[j]] = [result[j]!, result[i]!]
  }
  return result
}
function log(bomb: BombState, now: number, kind: BombEvent['kind'], text: string, moduleId: string | null = null) {
  bomb.events.push({ id: ++bomb.eventId, at: now, kind, text, moduleId })
  if (bomb.events.length > 12) bomb.events.shift()
}

export function createBomb(stage: number, defuserId: string, solo: boolean, now: number, seed = randomInt(0x100000000)): BombState {
  if (stage !== BOMB_STAGE.level) throw new BombError(400, 'Only level 10 is available.')
  const config = BOMB_STAGE
  const random = rng(seed)
  const integer = (max: number) => Math.floor(random() * max)
  const serial = `${String.fromCharCode(65 + integer(26))}${integer(10)}${String.fromCharCode(65 + integer(26))}${integer(10)}${integer(10)}${integer(10)}`
  const modules: PrivateModule[] = []
  const kinds = ['wires', 'glyphs', 'switches', 'memory'] as const
  for (let i = 0; i < config.modules; i++) {
    const kind = kinds[i % kinds.length]!
    const dependencyId = i > 0 ? `A${i}` : null
    const base = { id: `A${i + 1}`, revision: 0, solved: false, rule: dependencyId ? 'linked' as const : 'serial' as const, dependencyId, output: null }
    let visible: BombModule
    const cards: PrivateModule['cards'] = []
    if (kind === 'wires') {
      const count = 6
      visible = { ...base, kind, wires: shuffle(Array.from({ length: count }, (_, n) => ({ id: `w${n}`, label: n + 1, color: (['red', 'blue', 'yellow', 'white'] as WireColor[])[integer(4)]!, cut: false })), random) }
    } else if (kind === 'glyphs') {
      visible = { ...base, kind, glyphs: shuffle(GLYPHS.map(g => g.id), random).slice(0, 6), entered: [] }
    } else if (kind === 'memory') {
      const rounds = 5
      for (let n = 0; n < rounds; n++) cards.push({ display: integer(4) + 1, labels: shuffle([1, 2, 3, 4], random) })
      visible = { ...base, rule: dependencyId ? 'linked' : 'basic', kind, rounds, round: 0, display: cards[0]!.display, labels: [...cards[0]!.labels] }
    } else {
      visible = { ...base, kind, target: integer(16), weights: shuffle([1, 2, 4, 8], random) }
    }
    modules.push({ visible, output: integer(9) + 1, cards, history: [] })
  }
  const bomb: BombState = {
    id: randomUUID(), seed, stage, defuserId, solo, status: 'active', lossReason: null,
    startedAt: now, deadline: now + config.seconds * 1000, endedAt: null, durationSeconds: config.seconds,
    strikes: 0, device: { serial, batteries: integer(4) + 1 }, modules,
    layout: shuffle(modules.map(m => m.visible.id), random), events: [], eventId: 0,
    seenActions: new Set(), nextShiftAt: now + 45_000, pendingShift: null, shiftCount: 0,
  }
  log(bomb, now, 'info', solo ? 'Solo test started. Manual available.' : 'Bomb armed. Defuser and expert connected.')
  return bomb
}

export function tickBomb(bomb: BombState, now: number): boolean {
  if (bomb.status !== 'active') return false
  if (now >= bomb.deadline) {
    bomb.status = 'lost'
    bomb.lossReason = 'time'
    bomb.endedAt = bomb.deadline
    bomb.pendingShift = null
    log(bomb, bomb.deadline, 'result', 'Time expired.')
    return true
  }
  if (bomb.nextShiftAt !== null && now >= bomb.nextShiftAt && !bomb.pendingShift) {
    bomb.pendingShift = { after: now + 5000, retune: true }
    bomb.nextShiftAt = null
    log(bomb, now, 'warning', 'Panel shift and wire retune queued. Applies after an action, in 5 seconds or later.')
    return true
  }
  return false
}

function shiftAtBoundary(bomb: BombState, now: number, activeId: string) {
  if (!bomb.pendingShift || now < bomb.pendingShift.after || bomb.status !== 'active') return
  const random = rng((bomb.seed + ++bomb.shiftCount * 7919) >>> 0)
  const before = bomb.layout.join(',')
  bomb.layout = shuffle(bomb.layout, random)
  if (bomb.layout.join(',') === before) bomb.layout.push(bomb.layout.shift()!)
  const candidate = bomb.modules.find(m => m.visible.kind === 'wires' && !m.visible.solved && m.visible.id !== activeId && m.visible.wires.every(w => !w.cut))
  if (bomb.pendingShift.retune && candidate?.visible.kind === 'wires') {
    const colors: WireColor[] = ['red', 'blue', 'yellow', 'white']
    for (const wire of candidate.visible.wires) wire.color = colors[(colors.indexOf(wire.color) + 1) % colors.length]!
    candidate.visible.revision++
    log(bomb, now, 'shift', `${candidate.visible.id} wire colors updated. Read the panel again.`, candidate.visible.id)
  }
  log(bomb, now, 'shift', 'Panels moved. IDs and progress preserved.')
  bomb.pendingShift = null
  const limit = 4
  bomb.nextShiftAt = bomb.shiftCount < limit ? now + 60_000 : null
}

export function applyBombCommand(bomb: BombState, command: BombCommand, now: number): boolean {
  if (command.matchId !== bomb.id) throw new BombError(409, 'This action belongs to a previous bomb.')
  if (typeof command.requestId !== 'string' || !/^[\w-]{8,80}$/.test(command.requestId)) throw new BombError(400, 'Invalid action identifier.')
  tickBomb(bomb, now)
  if (bomb.seenActions.has(command.requestId)) return false
  if (bomb.status !== 'active') throw new BombError(409, 'This bomb has already ended.')
  const module = bomb.modules.find(m => m.visible.id === command.moduleId)
  if (!module) throw new BombError(400, 'Unknown panel.')
  const panel = module.visible
  if (panel.solved) throw new BombError(409, 'This panel is already solved.')
  if (!Number.isInteger(command.revision) || panel.revision !== command.revision) throw new BombError(409, 'The panel changed. Read it again before submitting.')
  const dependency = panel.dependencyId ? bomb.modules.find(m => m.visible.id === panel.dependencyId) : null
  if (dependency && !dependency.visible.solved) throw new BombError(409, `Solve ${panel.dependencyId} first.`)
  const input = command.input
  if (!input || input.kind !== panel.kind) throw new BombError(400, 'The action does not match this panel.')
  const serialDigit = Number(bomb.device.serial.at(-1))
  const key = dependency?.output ?? serialDigit
  let correct = false
  if (panel.kind === 'wires' && input.kind === 'wires') {
    const chosen = panel.wires.find(w => w.id === input.wireId)
    if (!chosen || chosen.cut) throw new BombError(400, 'Choose an intact wire.')
    const intact = panel.wires.filter(w => !w.cut)
    let candidates = intact.filter(w => w.color === (panel.rule === 'basic' ? 'red' : key % 2 === 0 ? 'blue' : 'yellow'))
    if (!candidates.length && panel.rule !== 'basic') candidates = intact.filter(w => w.color === 'red')
    const target = candidates.length ? candidates.reduce((a, b) => a.label < b.label ? a : b)
      : intact.reduce((a, b) => panel.rule === 'basic' ? a.label > b.label ? a : b : a.label < b.label ? a : b)
    correct = chosen.id === target.id
    chosen.cut = true
    panel.solved = correct
  } else if (panel.kind === 'glyphs' && input.kind === 'glyphs') {
    if (!panel.glyphs.includes(input.glyph) || panel.entered.includes(input.glyph)) throw new BombError(400, 'Choose an unused glyph.')
    const ordered = GLYPHS.filter(g => panel.glyphs.includes(g.id)).map(g => g.id as string)
    if (panel.rule !== 'basic' && key % 2 !== 0) ordered.reverse()
    correct = ordered[panel.entered.length] === input.glyph
    panel.entered = correct ? [...panel.entered, input.glyph] : []
    panel.solved = panel.entered.length === panel.glyphs.length
  } else if (panel.kind === 'memory' && input.kind === 'memory') {
    if (!Number.isInteger(input.position) || input.position < 1 || input.position > 4) throw new BombError(400, 'Choose a position from 1 to 4.')
    const display = dependency ? (panel.display + key - 1) % 4 + 1 : panel.display
    const previous = module.history.at(-1)
    const target = display === 1 ? 1
      : display === 2 ? previous ? panel.labels.indexOf(previous.label) + 1 : 2
        : display === 3 ? previous?.position ?? 3 : panel.labels.indexOf(4) + 1
    correct = input.position === target
    if (correct) {
      module.history.push({ position: target, label: panel.labels[target - 1]! })
      panel.round++
      panel.solved = panel.round === panel.rounds
    } else { panel.round = 0; module.history = [] }
    if (!panel.solved) {
      const card = module.cards[panel.round]!
      panel.display = card.display
      panel.labels = [...card.labels]
    }
  } else if (panel.kind === 'switches' && input.kind === 'switches') {
    if (!Array.isArray(input.enabled) || input.enabled.length !== 4 || input.enabled.some(value => typeof value !== 'boolean')) throw new BombError(400, 'Submit all four switch positions.')
    const target = dependency ? (panel.target + key) % 16 : panel.target
    const invert = panel.rule !== 'basic' && serialDigit % 2 !== 0
    const total = panel.weights.reduce((sum, weight, i) => sum + ((invert ? !input.enabled[i] : input.enabled[i]) ? weight : 0), 0)
    correct = total === target
    panel.solved = correct
  } else throw new BombError(400, 'Unknown action.')

  bomb.seenActions.add(command.requestId)
  if (bomb.seenActions.size > 256) bomb.seenActions.delete(bomb.seenActions.values().next().value!)
  panel.revision++
  if (!correct) {
    bomb.strikes++
    log(bomb, now, 'strike', panel.kind === 'memory' ? `${panel.id}: incorrect. Memory sequence reset.` : `${panel.id}: incorrect input.`, panel.id)
    if (bomb.strikes >= 3) {
      bomb.status = 'lost'; bomb.lossReason = 'strikes'; bomb.endedAt = now; bomb.pendingShift = null
      log(bomb, now, 'result', 'Three strikes. Device detonated.')
    }
  } else if (panel.solved) {
    panel.output = module.output
    log(bomb, now, 'solved', `${panel.id} secured. Output ${panel.output}.`, panel.id)
    if (bomb.modules.every(m => m.visible.solved)) {
      bomb.status = 'won'; bomb.endedAt = now; bomb.pendingShift = null
      log(bomb, now, 'result', 'All panels secured. Bomb defused.')
    }
  } else log(bomb, now, 'info', `${panel.id}: step accepted.`, panel.id)
  shiftAtBoundary(bomb, now, panel.id)
  return true
}

export function bombView(bomb: BombState, role: BombRole, now: number): BombView {
  if (role === 'expert') return {
    id: bomb.id, stage: bomb.stage, role, status: bomb.status === 'active' ? 'active' : 'finished',
    lossReason: null, startedAt: null, deadline: null, endedAt: null, serverNow: now,
    durationSeconds: null, strikes: null, strikeLimit: null, totalModules: null, solvedModules: null,
    device: null, modules: [], layout: [], events: [], pendingShift: null, seed: null,
  }
  return {
    id: bomb.id, stage: bomb.stage, role, status: bomb.status, lossReason: bomb.lossReason,
    startedAt: bomb.startedAt, deadline: bomb.deadline, endedAt: bomb.endedAt,
    serverNow: now, durationSeconds: bomb.durationSeconds, strikes: bomb.strikes, strikeLimit: 3,
    totalModules: bomb.modules.length, solvedModules: bomb.modules.filter(m => m.visible.solved).length,
    device: { ...bomb.device },
    modules: structuredClone(bomb.modules.map(m => m.visible)),
    layout: [...bomb.layout], events: bomb.events.map(e => ({ ...e })),
    pendingShift: bomb.pendingShift ? { ...bomb.pendingShift } : null,
    seed: bomb.status === 'active' ? null : bomb.seed,
  }
}
