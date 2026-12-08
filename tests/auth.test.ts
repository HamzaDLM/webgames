import assert from 'node:assert/strict'
import { test } from 'node:test'
import { identifyGooglePlayer } from '../server/utils/allowed-players.ts'
import { checkPlayerLogin, revokePlayerLogin } from '../server/utils/player-auth.ts'
import { createRoomService } from '../server/utils/rooms.ts'

const hamza = identifyGooglePlayer({ sub: 'google-hamza', email: 'hamzadellam@gmail.com', email_verified: true })!
const chae = identifyGooglePlayer({ sub: 'google-chae', email: 'chaewon.lee.19@gmail.com', email_verified: true })!

test('only the two verified Google accounts are admitted with assigned names', () => {
  assert.equal(hamza.name, 'Hamza')
  assert.equal(chae.name, 'Chaewon')
  for (const profile of [
    { sub: 'other', email: 'other@gmail.com', email_verified: true },
    { sub: 'old-chae', email: 'chae@gmail.com', email_verified: true },
    { sub: 'other', email: hamza.email, email_verified: false },
    { sub: 'other', email: hamza.email, email_verified: 'true' },
    { email: hamza.email, email_verified: true },
  ]) assert.equal(identifyGooglePlayer(profile), null)
})

test('expired, missing and signed-out sessions are denied, including existing streams', () => {
  const session = { user: hamza, expiresAt: Date.now() + 60_000, loginId: 'logout-test' }
  assert.equal(checkPlayerLogin(session).name, 'Hamza')
  assert.throws(() => checkPlayerLogin({}), { statusCode: 401 })
  assert.throws(() => checkPlayerLogin({ ...session, expiresAt: Date.now() - 1 }), { statusCode: 401 })
  revokePlayerLogin(session)
  assert.throws(() => checkPlayerLogin(session), { statusCode: 401 })
})

test('names and seats follow accounts, and another device resumes the same player', () => {
  const service = createRoomService()
  const first = service.arrive(undefined, chae)
  assert.equal(first.lobby.players[0]!.seat, 2)
  const second = service.arrive(first.token, hamza)
  assert.notEqual(first.token, second.token, 'switching accounts must ignore the old seat cookie')
  assert.deepEqual(second.lobby.players.map(player => player.name), ['Hamza', 'Chaewon'])
  assert.equal(service.arrive(undefined, chae).lobby.selfId, first.lobby.selfId)
  assert.equal(service.arrive(undefined, hamza).token, second.token)
  assert.throws(() => service.assertIdentity(first.token, hamza), { statusCode: 401 })
  service.assertIdentity(first.token, chae)
})

test('production rejects development identities even with a valid session shape', () => {
  const previous = process.env.NODE_ENV
  try {
    process.env.NODE_ENV = 'production'
    assert.throws(() => checkPlayerLogin({ user: { ...hamza, subject: 'dev:1' }, expiresAt: Date.now() + 60_000, loginId: 'dev-test' }), { statusCode: 401 })
    assert.equal(checkPlayerLogin({ user: hamza, expiresAt: Date.now() + 60_000, loginId: 'google-test' }).name, 'Hamza')
  } finally {
    if (previous === undefined) delete process.env.NODE_ENV
    else process.env.NODE_ENV = previous
  }
})
