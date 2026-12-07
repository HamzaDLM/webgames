import { requirePlayerLogin } from '../../utils/player-auth.ts'
import { roomService } from '../../utils/rooms.ts'
import { guardMutation, limitAccessAttempts, readSession, sessionCookie, withRoomErrors, writeSession } from '../../utils/lobby-http.ts'

export default defineEventHandler(async (event) => {
  guardMutation(event)
  const login = await requirePlayerLogin(event)
  setHeader(event, 'Cache-Control', 'no-store')
  const body = await readBody(event)
  if (!body || typeof body !== 'object') throw createError({ statusCode: 400, statusMessage: 'Invalid lobby request.' })
  if (body.mode === 'auto') {
    limitAccessAttempts(event)
    const result = withRoomErrors(() => roomService.arrive(readSession(event), login.user))
    writeSession(event, result.token)
    return result.lobby
  }
  const token = readSession(event)
  const result = withRoomErrors(() => {
    roomService.assertIdentity(token ?? '', login.user)
    return roomService.act(token!, body)
  })
  if (body.type === 'leave') deleteCookie(event, sessionCookie, { path: '/' })
  return result
})
