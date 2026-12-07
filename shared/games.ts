export const ROOM_CAPACITY = 2
// Temporary solo testing. Restore to 2 when cooperative gameplay is ready.
export const MIN_PLAYERS_TO_SELECT = 1

export const games = [
  { id: 'defusal', title: 'Defusal Protocol', category: 'Communication · Co-op', players: '2 players', available: true },
  { id: 'dual-pacman', title: 'Dual Pac-Man', category: 'Maze chase · Co-op', players: '2 players', available: true },
  { id: 'battleship', title: 'Battleship', category: 'Naval battle · Versus', players: '2 players', available: true },
] as const
