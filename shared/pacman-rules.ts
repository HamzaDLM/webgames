import type { Direction, MazePoint } from './types/pacman.ts'

// Original, symmetric maze. Every passage belongs to a single connected region.
export const MAZE = [
  '###################',
  '#o.......#.......o#',
  '#.##.###.#.###.##.#',
  '#.................#',
  '#.##.#.#####.#.##.#',
  '#....#...#...#....#',
  '####.###.#.###.####',
  '#.................#',
  '#.##.###...###.##.#',
  '#....#.......#....#',
  '#.##.#.#####.#.##.#',
  '#....#...#...#....#',
  '####.###.#.###.####',
  '#.................#',
  '#.##.#.#####.#.##.#',
  '#o...#.......#...o#',
  '###################',
] as const
export const MAZE_WIDTH = MAZE[0].length
export const MAZE_HEIGHT = MAZE.length
export const STEP_MS = 160
export const DIRECTIONS: Record<Direction, MazePoint> = {
  up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 },
}
export const PLAYER_SPAWNS = [{ x: 1, y: 13 }, { x: 17, y: 13 }]
export const GHOST_SPAWNS = [{ x: 8, y: 9 }, { x: 10, y: 9 }, { x: 9, y: 7 }]
export const tileId = (point: MazePoint) => point.y * MAZE_WIDTH + point.x
export const isPassage = (x: number, y: number) => !!MAZE[y]?.[x] && MAZE[y]![x] !== '#'
