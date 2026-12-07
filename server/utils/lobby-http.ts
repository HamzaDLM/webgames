import { BattleshipError } from './battleship.ts'
import { PacmanError } from './pacman.ts'
import type { H3Event } from 'h3'
import { createError, getCookie, getHeader, getRequestIP, getRequestURL, setCookie } from 'h3'
import { RoomError } from './rooms.ts'
import { BombError } from './bomb.ts'

export const sessionCookie = 'common-room-session'
const attempts = new Map<string, { count: number; reset: number }>()

export function guardMutation(event: H3Event) {
  const origin = getHeader(event, 'origin')
  if (origin && origin !== getRequestURL(event).origin) throw createError({ statusCode: 403, statusMessage: 'Open the room from this website to continue.' })
}

export function limitAccessAttempts(event: H3Event) {
  const now = Date.now()
  for (const [key, value] of attempts) if (value.reset <= now) attempts.delete(key)
  const key = getRequestIP(event) ?? 'unknown'
  const attempt = attempts.get(key) ?? { count: 0, reset: now + 60_000 }
  if (++attempt.count > 30) throw createError({ statusCode: 429, statusMessage: 'Too many attempts. Wait a minute and try again.' })
  attempts.set(key, attempt)
}

export function readSession(event: H3Event) { return getCookie(event, sessionCookie) }
export function writeSession(event: H3Event, token: string) {
  setCookie(event, sessionCookie, token, { httpOnly: true, sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 * 30, secure: process.env.NODE_ENV === 'production' || getRequestURL(event).protocol === 'https:' })
}
export function withRoomErrors<T>(operation: () => T): T {
  try { return operation() }
  catch (error) {
    if (error instanceof BattleshipError || error instanceof RoomError || error instanceof BombError || error instanceof PacmanError) throw createError({ statusCode: error.statusCode, statusMessage: error.message })
    throw error
  }
}
