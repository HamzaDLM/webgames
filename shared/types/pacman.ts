export type Direction = 'up' | 'down' | 'left' | 'right'
export interface MazePoint { x: number; y: number }
export interface MazePlayer extends MazePoint {
  id: string
  name: string
  slot: number
  direction: Direction
  moving: boolean
}
export interface MazeGhost extends MazePoint { id: number; direction: Direction; resting: boolean }
export interface PacmanView {
  id: string
  status: 'active' | 'won' | 'lost'
  players: MazePlayer[]
  ghosts: MazeGhost[]
  pellets: number[]
  powerPellets: number[]
  score: number
  lives: number
  powered: boolean
  powerSeconds: number
  countdown: number
  paused: boolean
}
export interface PacmanCommand {
  type: 'pacman'
  matchId: string
  direction: Direction
  sequence: number
}
