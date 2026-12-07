import { createError, type H3Event } from 'h3'
import { identifyGooglePlayer, type PlayerIdentity } from './allowed-players.ts'

const revoked = new Map<string, number>()
export interface PlayerLogin { user: PlayerIdentity; expiresAt: number; loginId: string }

export function checkPlayerLogin(session: Partial<PlayerLogin>): PlayerIdentity {
  const now = Date.now()
  for (const [id, expiry] of revoked) if (expiry <= now) revoked.delete(id)
  const player = identifyGooglePlayer({ sub: session.user?.subject, email: session.user?.email, email_verified: true })
  if (!player || (process.env.NODE_ENV === 'production' && player.subject.startsWith('dev:')) || !session.loginId || !session.expiresAt || session.expiresAt <= now || revoked.has(session.loginId)) {
    throw createError({ statusCode: 401, statusMessage: 'Please sign in again.' })
  }
  return player
}

export async function requirePlayerLogin(event: H3Event) {
  const session = await getUserSession(event)
  const user = checkPlayerLogin(session)
  return { user, expiresAt: session.expiresAt, loginId: session.loginId }
}

export function revokePlayerLogin(session: PlayerLogin) { revoked.set(session.loginId, session.expiresAt) }
