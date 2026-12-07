export const ROOM_CAPACITY = 2
// Temporary solo testing. Restore to 2 when cooperative gameplay is ready.
export const MIN_PLAYERS_TO_SELECT = 1

export const games = [
  { id: 'defusal', title: 'Defusal Protocol', category: 'Communication · Co-op', players: '2 players', available: true },
  { id: 'dual-pacman', title: 'Dual Pac-Man', category: 'Maze chase · Co-op', players: '2 players', available: true },
  { id: 'mind-meld', title: 'Mind Meld', category: 'Read the room', players: 'Coming soon', available: false },
  { id: 'signal-lost', title: 'Signal Lost', category: 'Find your frequency', players: 'Coming soon', available: false },
] as const
