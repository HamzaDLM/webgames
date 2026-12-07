import { randomUUID } from 'node:crypto'
import { sendRedirect } from 'nuxt/server'
import { identifyGooglePlayer } from '../../utils/allowed-players'

export default defineOAuthGoogleEventHandler({
  config: { scope: ['openid', 'email'], authorizationParams: { prompt: 'select_account' } },
  async onSuccess(event, { user }) {
    const player = identifyGooglePlayer(user)
    if (!player) {
      await clearUserSession(event)
      return sendRedirect(event, '/login?reason=denied')
    }
    await replaceUserSession(event, {
      user: player,
      loginId: randomUUID(),
      expiresAt: Date.now() + 30 * 24 * 60 * 60 * 1000,
    })
    return sendRedirect(event, '/')
  },
  onError(event) { return sendRedirect(event, '/login?reason=failed') },
})
