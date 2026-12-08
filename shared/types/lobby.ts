import type { BattleshipCommand, BattleshipView } from './battleship.ts'
import type { PacmanCommand, PacmanView } from './pacman.ts'
import type { BombCommand, BombView } from './bomb.ts'

export interface PlayerView {
  id: string
  seat: 1 | 2
  name: string
  ready: boolean
  connected: boolean
}

export interface ChatMessage {
  id: number
  seat: 1 | 2
  name: string
  text: string
  sentAt: number
}

export interface LobbyView {
  messages: ChatMessage[]
  code: string
  revision: number
  hostId: string
  selfId: string
  players: PlayerView[]
  selectedGame: 'defusal' | 'dual-pacman' | 'battleship' | null
  stage: number
  match: BombView | null
  battleship: BattleshipView | null
  pacman: PacmanView | null
}

export type LobbyAction =
  | { type: 'chat'; text: string }
  | { type: 'ready'; ready: boolean }
  | { type: 'select'; game: 'defusal' | 'dual-pacman' | 'battleship' }
  | { type: 'stage'; stage: number }
  | { type: 'leave' }
  | { type: 'start'; seedMode?: 'new' | 'retry' }
  | { type: 'return' }
  | BombCommand
  | PacmanCommand
  | BattleshipCommand
