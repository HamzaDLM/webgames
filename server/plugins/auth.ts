import { checkPlayerLogin, revokePlayerLogin, type PlayerLogin } from '../utils/player-auth'

export default defineNitroPlugin(() => {
  sessionHooks.hook('fetch', (session) => {
    if (session.user) checkPlayerLogin(session)
  })
  sessionHooks.hook('clear', (session) => {
    if (session.loginId && session.expiresAt) revokePlayerLogin(session as PlayerLogin)
  })
})
