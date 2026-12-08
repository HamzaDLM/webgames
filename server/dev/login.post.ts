import { randomUUID } from 'node:crypto'
import { allowedPlayers } from '../utils/allowed-players'
import { guardMutation, sessionCookie } from '../utils/lobby-http'

// Registered only by the development Nitro config, never by route scanning.
export default defineEventHandler(async (event) => {
  if (!import.meta.dev) throw createError({ statusCode: 404 })
  guardMutation(event)
  const body = await readBody(event)
  const player = allowedPlayers.find(player => player.seat === body?.seat)
  if (!player) throw createError({ statusCode: 400, statusMessage: 'Choose Hamza or Chaewon.' })
  await clearUserSession(event)
  deleteCookie(event, sessionCookie, { path: '/' })
  await replaceUserSession(event, {
    user: { ...player, subject: `dev:${player.seat}` },
    loginId: randomUUID(),
    expiresAt: Date.now() + 24 * 60 * 60 * 1000,
  })
  setHeader(event, 'Cache-Control', 'no-store')
  return { ok: true }
})
