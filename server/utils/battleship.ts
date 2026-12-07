import { randomUUID, randomInt } from 'node:crypto'
import { randomFleet, shipCells, validFleet } from '../../shared/types/battleship.ts'
import type { Admiral, BattleshipCommand, BattleshipView, Ship, Shot } from '../../shared/types/battleship.ts'

export class BattleshipError extends Error {
  statusCode: number
  constructor(status: number, message: string) { super(message); this.statusCode = status }
}
interface FleetPlayer extends Admiral { fleet: Ship[] }
export interface BattleshipState {
  id: string; revision: number; status: BattleshipView['status']; players: FleetPlayer[]
  turn: string; winner: string | null; shots: Shot[]
}
const fail = (status: number, message: string): never => { throw new BattleshipError(status, message) }
export function createBattleship(players: { id: string; name: string }[]): BattleshipState {
  if (players.length < 1 || players.length > 2) return fail(400, 'One or two captains required.')
  const admirals: FleetPlayer[] = players.map(player => ({ ...player, bot: false, ready: false, fleet: [] }))
  if (admirals.length === 1) admirals.push({ id: 'ocean-bot', name: 'Captain Nemo', bot: true, ready: true, fleet: randomFleet() })
  return { id: randomUUID(), revision: 0, status: 'placement', players: admirals, turn: admirals[randomInt(players.length)]!.id, winner: null, shots: [] }
}
function fire(state: BattleshipState, playerId: string, cell: number) {
  const enemy = state.players.find(player => player.id !== playerId)!
  const ship = enemy.fleet.find(ship => shipCells(ship).includes(cell))
  const previous = state.shots.filter(shot => shot.playerId === playerId).map(shot => shot.cell)
  const sunk = ship && shipCells(ship).every(part => part === cell || previous.includes(part))
  state.shots.push({ id: state.shots.length + 1, playerId, cell, result: sunk ? 'sunk' : ship ? 'hit' : 'miss', ...(sunk ? { shipId: ship.id } : {}) })
  if (enemy.fleet.every(ship => shipCells(ship).every(part => part === cell || previous.includes(part)))) {
    state.status = 'finished'; state.winner = playerId
  } else state.turn = enemy.id
}
function botTurn(state: BattleshipState) {
  const bot = state.players.find(player => player.bot)
  if (!bot || state.turn !== bot.id || state.status !== 'active') return
  // Hunt adjacent to known hits. Never inspect the opposing fleet to select a target.
  const shots = state.shots.filter(shot => shot.playerId === bot.id)
  const used = new Set(shots.map(shot => shot.cell))
  const adjacent = shots.filter(shot => shot.result === 'hit').flatMap(shot => {
    const x = shot.cell % 10, y = Math.floor(shot.cell / 10)
    return [[x-1,y],[x+1,y],[x,y-1],[x,y+1]].filter(([x,y]) => x! >= 0 && x! < 10 && y! >= 0 && y! < 10).map(([x,y]) => y! * 10 + x!)
  }).filter(cell => !used.has(cell))
  const available = Array.from({ length: 100 }, (_, cell) => cell).filter(cell => !used.has(cell))
  const targets = adjacent.length ? adjacent : available
  fire(state, bot.id, targets[randomInt(targets.length)]!)
}
export function applyBattleshipCommand(state: BattleshipState, playerId: string, action: BattleshipCommand, connected: string[]) {
  const player = state.players.find(player => player.id === playerId && !player.bot)
  if (!player) return fail(403, 'You are not in this battle.')
  if (action.matchId !== state.id) return fail(409, 'This battle has ended.')
  if (state.status === 'finished') return fail(409, 'The battle is over.')
  // Placement is independent; a second player deploying must not invalidate your placement.
  if (action.move === 'deploy') {
    if (state.status !== 'placement' || player.ready) return fail(409, 'Your fleet is already at sea.')
    if (!validFleet(action.fleet)) return fail(400, 'Keep all five ships inside the sea, without overlapping.')
    player.fleet = action.fleet.map(({ id, x, y, vertical }) => ({ id, x, y, vertical }))
    player.ready = true
    if (state.players.every(player => player.ready)) state.status = 'active'
  } else if (action.move === 'fire') {
    if (state.status !== 'active' || state.turn !== playerId) return fail(409, 'Wait for your turn.')
    if (state.players.some(player => !player.bot && !connected.includes(player.id))) return fail(409, 'Waiting for the other captain to reconnect.')
    if (action.revision !== state.revision) return fail(409, 'The sea has changed. Choose your target again.')
    if (!Number.isInteger(action.cell) || action.cell < 0 || action.cell >= 100) return fail(400, 'Choose a square on the sea.')
    if (state.shots.some(shot => shot.playerId === playerId && shot.cell === action.cell)) return fail(409, 'You already fired there.')
    fire(state, playerId, action.cell)
  } else return fail(400, 'Unknown naval order.')
  botTurn(state)
  state.revision++
}
export function battleshipView(state: BattleshipState, playerId: string, connected: string[]): BattleshipView {
  const self = state.players.find(player => player.id === playerId)
  if (!self) return fail(403, 'You are not in this battle.')
  const enemy = state.players.find(player => player.id !== playerId)!
  const sunk = state.shots.filter(shot => shot.playerId === playerId && shot.result === 'sunk').map(shot => shot.shipId)
  return {
    id: state.id, revision: state.revision, status: state.status, turn: state.turn, winner: state.winner,
    players: state.players.map(({ id, name, bot, ready }) => ({ id, name, bot, ready })),
    fleet: self.fleet.map(ship => ({ ...ship })),
    enemyFleet: enemy.fleet.filter(ship => state.status === 'finished' || sunk.includes(ship.id)).map(ship => ({ ...ship })),
    shots: state.shots.map(shot => ({ ...shot })),
    paused: state.status === 'active' && state.players.some(player => !player.bot && !connected.includes(player.id)),
  }
}
