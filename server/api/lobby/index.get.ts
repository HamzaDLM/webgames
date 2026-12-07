import { requirePlayerLogin } from '../../utils/player-auth.ts'
import { roomService } from '../../utils/rooms.ts'
import { readSession, withRoomErrors } from '../../utils/lobby-http.ts'

export default defineEventHandler(async (event) => {
  const login = await requirePlayerLogin(event)
  setHeader(event, 'Cache-Control', 'no-store')
  return withRoomErrors(() => {
    const token = readSession(event) ?? ''
    roomService.assertIdentity(token, login.user)
    return roomService.view(token)
  })
})
