export const allowedPlayers = [
  { email: 'hamzadellam@gmail.com', name: 'Hamza', seat: 1 as const },
  { email: 'chaewon.lee.19@gmail.com', name: 'Chaewon', seat: 2 as const },
]

export interface PlayerIdentity {
  subject: string
  email: string
  name: string
  seat: 1 | 2
}

// Only use a profile returned by Google's authenticated user-info endpoint.
export function identifyGooglePlayer(profile: { sub?: unknown; email?: unknown; email_verified?: unknown }): PlayerIdentity | null {
  if (typeof profile.sub !== 'string' || !profile.sub || profile.email_verified !== true || typeof profile.email !== 'string') return null
  const player = allowedPlayers.find(player => player.email === profile.email!.toString().toLowerCase())
  return player ? { ...player, subject: profile.sub } : null
}
