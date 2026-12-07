import type { PlayerIdentity } from '../../server/utils/allowed-players'

declare module '#auth-utils' {
  interface User extends PlayerIdentity {}
  interface UserSession {
    expiresAt: number
    loginId: string
  }
}
export {}
