export const FLEET = [
  { id: 'carrier', name: 'Carrier', size: 5 },
  { id: 'battleship', name: 'Battleship', size: 4 },
  { id: 'cruiser', name: 'Cruiser', size: 3 },
  { id: 'submarine', name: 'Submarine', size: 3 },
  { id: 'destroyer', name: 'Destroyer', size: 2 },
] as const
export type ShipId = typeof FLEET[number]['id']
export interface Ship { id: ShipId; x: number; y: number; vertical: boolean }
export interface Shot { id: number; playerId: string; cell: number; result: 'miss' | 'hit' | 'sunk'; shipId?: ShipId }
export interface Admiral { id: string; name: string; bot: boolean; ready: boolean }
export interface BattleshipView {
  id: string; revision: number; status: 'placement' | 'active' | 'finished'
  players: Admiral[]; turn: string; winner: string | null
  fleet: Ship[]; enemyFleet: Ship[]; shots: Shot[]; paused: boolean
}
export type BattleshipCommand = { type: 'battleship'; matchId: string; revision: number } & (
  | { move: 'deploy'; fleet: Ship[] }
  | { move: 'fire'; cell: number }
)
export function shipCells(ship: Ship): number[] {
  const size = FLEET.find(item => item.id === ship.id)?.size ?? 0
  return Array.from({ length: size }, (_, i) => (ship.y + (ship.vertical ? i : 0)) * 10 + ship.x + (ship.vertical ? 0 : i))
}
export function validFleet(fleet: Ship[]): boolean {
  if (!Array.isArray(fleet) || fleet.length !== FLEET.length) return false
  const used = new Set<number>()
  for (const spec of FLEET) {
    const matches = fleet.filter(ship => ship && ship.id === spec.id)
    if (matches.length !== 1) return false
    const ship = matches[0]!
    if (!Number.isInteger(ship.x) || !Number.isInteger(ship.y) || ship.x < 0 || ship.y < 0 || typeof ship.vertical !== 'boolean') return false
    if (ship.x + (ship.vertical ? 1 : spec.size) > 10 || ship.y + (ship.vertical ? spec.size : 1) > 10) return false
    for (const cell of shipCells(ship)) { if (used.has(cell)) return false; used.add(cell) }
  }
  return true
}
export function randomFleet(random: () => number = Math.random): Ship[] {
  const fleet: Ship[] = []
  const used = new Set<number>()
  for (const spec of FLEET) {
    const candidates: Ship[] = []
    for (const vertical of [false, true]) for (let y = 0; y < 10; y++) for (let x = 0; x < 10; x++) {
      if (x + (vertical ? 1 : spec.size) > 10 || y + (vertical ? spec.size : 1) > 10) continue
      const ship = { id: spec.id, x, y, vertical }
      if (shipCells(ship).every(cell => !used.has(cell))) candidates.push(ship)
    }
    const ship = candidates[Math.floor(random() * candidates.length)]!
    fleet.push(ship); shipCells(ship).forEach(cell => used.add(cell))
  }
  return fleet
}
