import type { ModuleKind } from './types/bomb.ts'

export const GLYPHS = [
  { id: 'ring', symbol: '◎', name: 'Ring' },
  { id: 'triangle', symbol: '△', name: 'Triangle' },
  { id: 'wave', symbol: '≈', name: 'Wave' },
  { id: 'diamond', symbol: '◇', name: 'Diamond' },
  { id: 'star', symbol: '✦', name: 'Star' },
  { id: 'cross', symbol: '✚', name: 'Cross' },
  { id: 'square', symbol: '□', name: 'Square' },
  { id: 'moon', symbol: '☾', name: 'Moon' },
] as const

export const MODULE_NAMES: Record<ModuleKind, string> = {
  wires: 'Signal wires', glyphs: 'Glyph console', memory: 'Memory register', switches: 'Logic switches',
}

export const BOMB_STAGE = { level: 10, name: 'Final protocol', modules: 8, seconds: 720 } as const

export const RULE_LABELS = { basic: 'Basic', serial: 'Serial', linked: 'Linked' } as const
