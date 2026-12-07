import type { PacmanCommand, PacmanView } from './pacman.ts'
import type { BombCommand, BombView } from './bomb.ts'

export interface PlayerView {
  id: string
  seat: 1 | 2
  name: string
  ready: boolean
  connected: boolean
}

export interface LobbyView {
  code: string
  revision: number
  hostId: string
  selfId: string
  players: PlayerView[]
  selectedGame: 'defusal' | 'dual-pacman' | null
  stage: number
  match: BombView | null
  pacman: PacmanView | null
}

export type LobbyAction =
  | { type: 'ready'; ready: boolean }
  | { type: 'select'; game: 'defusal' | 'dual-pacman' }
  | { type: 'stage'; stage: number }
  | { type: 'leave' }
  | { type: 'start'; seedMode?: 'new' | 'retry' }
  | { type: 'return' }
  | BombCommand
  | PacmanCommand
