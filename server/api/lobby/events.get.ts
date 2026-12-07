import { requirePlayerLogin, checkPlayerLogin } from '../../utils/player-auth.ts'
import { roomService } from '../../utils/rooms.ts'
import { readSession, withRoomErrors } from '../../utils/lobby-http.ts'

export default defineEventHandler(async (event) => {
  const login = await requirePlayerLogin(event)
  const token = readSession(event) ?? ''
  withRoomErrors(() => roomService.assertIdentity(token, login.user))
  setHeader(event, 'X-Accel-Buffering', 'no')
  setHeader(event, 'Cache-Control', 'no-store')
  const stream = createEventStream(event)
  let closed = false
  const send = () => {
    if (closed) return
    try { checkPlayerLogin(login); void stream.push({ event: 'lobby', data: JSON.stringify(roomService.view(token)) }).catch(() => stream.close()) }
    catch { void stream.push({ event: 'expired', data: '{}' }).catch(() => {}).finally(() => stream.close()) }
  }
  const disconnect = roomService.connect(token, send)
  let lastHeartbeat = Date.now()
  const heartbeat = setInterval(() => {
    // Sweep advances the shared simulation once, regardless of subscriber count.
    roomService.sweep()
    if (Date.now() - lastHeartbeat >= 1000) { lastHeartbeat = Date.now(); send() }
  }, 80)
  stream.onClosed(() => {
    closed = true
    clearInterval(heartbeat)
    disconnect()
  })
  return stream.send()
})
