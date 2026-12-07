import { guardMutation } from '../../utils/lobby-http'
import { requirePlayerLogin, revokePlayerLogin } from '../../utils/player-auth'

export default defineEventHandler(async (event) => {
  guardMutation(event)
  try { revokePlayerLogin(await requirePlayerLogin(event)) } catch {}
  await clearUserSession(event)
  deleteCookie(event, 'common-room-session', { path: '/' })
  setHeader(event, 'Cache-Control', 'no-store')
  return { ok: true }
})
