import { randomBytes } from 'node:crypto'
import { DIRECTIONS, GHOST_SPAWNS, isPassage, MAZE, PLAYER_SPAWNS, STEP_MS, tileId } from '../../shared/pacman-rules.ts'
import type { Direction, MazeGhost, MazePlayer, MazePoint, PacmanCommand, PacmanView } from '../../shared/types/pacman.ts'

export class PacmanError extends Error {
  statusCode: number
  constructor(statusCode: number, message: string) { super(message); this.statusCode = statusCode }
}
interface Player extends MazePlayer { wanted: Direction | null; sequence: number }
interface Ghost extends MazeGhost { restUntil: number }
export interface PacmanState {
  id: string
  status: PacmanView['status']
  players: Player[]
  ghosts: Ghost[]
  pellets: Set<number>
  powerPellets: Set<number>
  score: number
  lives: number
  tick: number
  powerUntil: number
  readyUntil: number
  lastTick: number
  paused: boolean
}
const directions = Object.keys(DIRECTIONS) as Direction[]
const opposite: Record<Direction, Direction> = { up: 'down', down: 'up', left: 'right', right: 'left' }
const same = (a: MazePoint, b: MazePoint) => a.x === b.x && a.y === b.y
function next(point: MazePoint, direction: Direction) {
  const delta = DIRECTIONS[direction]
  return { x: point.x + delta.x, y: point.y + delta.y }
}
function canMove(point: MazePoint, direction: Direction) { const p = next(point, direction); return isPassage(p.x, p.y) }
function resetPositions(state: PacmanState) {
  state.players.forEach(p => {
    Object.assign(p, PLAYER_SPAWNS[p.slot]!, { moving: false, wanted: null, direction: p.slot ? 'left' : 'right' })
  })
  state.ghosts.forEach(g => Object.assign(g, GHOST_SPAWNS[g.id]!, { direction: 'left', resting: false, restUntil: 0 }))
  state.powerUntil = 0
  state.readyUntil = state.tick + Math.ceil(2000 / STEP_MS)
}
export function createPacman(players: { id: string; name: string; slot?: number }[], now: number): PacmanState {
  if (players.length < 1 || players.length > 2) throw new PacmanError(400, 'Play with one or two players.')
  const state: PacmanState = {
    id: randomBytes(10).toString('hex'), status: 'active',
    players: players.map((p, index) => ({ ...p, slot: p.slot ?? index, ...PLAYER_SPAWNS[p.slot ?? index]!, direction: 'right', moving: false, wanted: null, sequence: -1 })),
    ghosts: GHOST_SPAWNS.map((p, id) => ({ ...p, id, direction: 'left', resting: false, restUntil: 0 })),
    pellets: new Set(), powerPellets: new Set(), score: 0, lives: 3, tick: 0,
    powerUntil: 0, readyUntil: 0, lastTick: now, paused: false,
  }
  MAZE.forEach((row, y) => [...row].forEach((cell, x) => {
    if (cell === '#') return
    const id = tileId({ x, y })
    if (cell === 'o') state.powerPellets.add(id)
    else if (!state.players.some(p => same(p, { x, y }))) state.pellets.add(id)
  }))
  resetPositions(state)
  return state
}
export function applyPacmanCommand(state: PacmanState, playerId: string, command: PacmanCommand) {
  if (command.matchId !== state.id || state.status !== 'active') throw new PacmanError(409, 'This round has ended. Open the current game.')
  if (!Object.hasOwn(DIRECTIONS, command.direction) || !Number.isSafeInteger(command.sequence) || command.sequence < 0) throw new PacmanError(400, 'Invalid direction command.')
  const player = state.players.find(p => p.id === playerId)
  if (!player) throw new PacmanError(403, 'You are not playing in this round.')
  if (command.sequence <= player.sequence) return
  player.sequence = command.sequence
  player.wanted = command.direction
}
// Graph distances keep ghosts from getting trapped behind walls while chasing.
function distances(targets: MazePoint[]) {
  const result = new Map<number, number>()
  const queue = targets.map(p => ({ x: p.x, y: p.y }))
  queue.forEach(p => result.set(tileId(p), 0))
  for (let i = 0; i < queue.length; i++) {
    const p = queue[i]!
    for (const dir of directions) {
      const n = next(p, dir), id = tileId(n)
      if (isPassage(n.x, n.y) && !result.has(id)) { result.set(id, result.get(tileId(p))! + 1); queue.push(n) }
    }
  }
  return result
}
function step(state: PacmanState) {
  state.tick++
  if (state.tick <= state.readyUntil) return
  const oldPlayers = state.players.map(p => ({ x: p.x, y: p.y }))
  const oldGhosts = state.ghosts.map(g => ({ x: g.x, y: g.y }))
  for (const p of state.players) {
    if (p.wanted && canMove(p, p.wanted)) { p.direction = p.wanted; p.moving = true }
    if (p.moving && canMove(p, p.direction)) Object.assign(p, next(p, p.direction))
    else p.moving = false
    const id = tileId(p)
    if (state.pellets.delete(id)) state.score += 10
    if (state.powerPellets.delete(id)) { state.score += 50; state.powerUntil = state.tick + 50 }
  }
  const powered = state.tick < state.powerUntil
  const distance = distances(state.players)
  for (const g of state.ghosts) {
    g.resting = state.tick < g.restUntil
    if (g.resting || state.tick % (powered ? 3 : 2) !== 0) continue
    let choices = directions.filter(d => canMove(g, d))
    if (choices.length > 1) choices = choices.filter(d => d !== opposite[g.direction])
    // Alternate target preference with deterministic tie breaking per ghost.
    choices.sort((a, b) => {
      const delta = (distance.get(tileId(next(g, a))) ?? 999) - (distance.get(tileId(next(g, b))) ?? 999)
      return (powered ? -delta : delta) || ((directions.indexOf(a) + g.id + state.tick) % 4 - (directions.indexOf(b) + g.id + state.tick) % 4)
    })
    if (choices[0]) { g.direction = choices[0]; Object.assign(g, next(g, g.direction)) }
  }
  let hit = false
  state.ghosts.forEach((g, gi) => {
    if (g.resting) return
    const collision = state.players.some((p, pi) => same(p, g) || (same(oldPlayers[pi]!, g) && same(p, oldGhosts[gi]!)))
    if (!collision) return
    if (powered) { state.score += 200; Object.assign(g, GHOST_SPAWNS[g.id]!); g.resting = true; g.restUntil = state.tick + 20 }
    else hit = true
  })
  if (hit) {
    state.lives--
    if (!state.lives) state.status = 'lost'
    else resetPositions(state)
  }
  if (state.status === 'active' && state.pellets.size + state.powerPellets.size === 0) state.status = 'won'
}
export function tickPacman(state: PacmanState, now: number, connectedIds: string[]) {
  if (state.status !== 'active') return false
  const paused = state.players.some(p => !connectedIds.includes(p.id))
  const changed = paused !== state.paused
  if (paused || state.paused) { state.paused = paused; state.lastTick = now; return changed }
  const elapsed = Math.floor((now - state.lastTick) / STEP_MS)
  if (elapsed < 1) return false
  // Never simulate an unseen backlog after a sleeping server or device.
  const count = Math.min(elapsed, 5)
  state.lastTick = elapsed > 5 ? now : state.lastTick + count * STEP_MS
  for (let i = 0; i < count && state.status === 'active'; i++) step(state)
  return true
}
export function pacmanView(state: PacmanState): PacmanView {
  return {
    id: state.id, status: state.status,
    players: state.players.map(({ wanted, sequence, ...p }) => ({ ...p })),
    ghosts: state.ghosts.map(({ restUntil, ...g }) => ({ ...g })),
    pellets: [...state.pellets], powerPellets: [...state.powerPellets], score: state.score, lives: state.lives,
    powered: state.tick < state.powerUntil, powerSeconds: Math.max(0, Math.ceil((state.powerUntil - state.tick) * STEP_MS / 1000)),
    countdown: Math.max(0, Math.ceil((state.readyUntil - state.tick) * STEP_MS / 1000)), paused: state.paused,
  }
}
