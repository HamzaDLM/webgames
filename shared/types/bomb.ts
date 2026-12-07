export type ModuleKind = 'wires' | 'glyphs' | 'memory' | 'switches'
export type RuleSet = 'basic' | 'serial' | 'linked'
export type WireColor = 'red' | 'blue' | 'yellow' | 'white'
export type BombRole = 'solo' | 'defuser' | 'expert'
export interface ModuleBase {
  id: string
  kind: ModuleKind
  revision: number
  solved: boolean
  rule: RuleSet
  dependencyId: string | null
  output: number | null
}
export interface WireModule extends ModuleBase {
  kind: 'wires'
  wires: { id: string; color: WireColor; label: number; cut: boolean }[]
}
export interface GlyphModule extends ModuleBase {
  kind: 'glyphs'
  glyphs: string[]
  entered: string[]
}
export interface MemoryModule extends ModuleBase {
  kind: 'memory'
  round: number
  rounds: number
  display: number
  labels: number[]
}
export interface SwitchModule extends ModuleBase {
  kind: 'switches'
  target: number
  weights: number[]
}
export type BombModule = WireModule | GlyphModule | MemoryModule | SwitchModule
export type BombInput =
  | { kind: 'wires'; wireId: string }
  | { kind: 'glyphs'; glyph: string }
  | { kind: 'memory'; position: number }
  | { kind: 'switches'; enabled: boolean[] }
export interface BombCommand {
  type: 'bomb'
  matchId: string
  moduleId: string
  revision: number
  requestId: string
  input: BombInput
}
export interface BombEvent {
  id: number
  at: number
  kind: 'info' | 'strike' | 'solved' | 'warning' | 'shift' | 'result'
  moduleId: string | null
  text: string
}
export interface BombView {
  id: string
  stage: number
  role: BombRole
  status: 'active' | 'won' | 'lost'
  lossReason: 'time' | 'strikes' | null
  startedAt: number
  deadline: number
  endedAt: number | null
  serverNow: number
  durationSeconds: number
  strikes: number
  strikeLimit: number
  totalModules: number
  solvedModules: number
  device: { serial: string; batteries: number } | null
  modules: BombModule[]
  layout: string[]
  events: BombEvent[]
  pendingShift: { after: number; retune: boolean } | null
  seed: number | null
}
