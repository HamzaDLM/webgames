import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createRoomService, RoomError } from '../server/utils/rooms.ts'
import { identifyGooglePlayer } from '../server/utils/allowed-players.ts'

const hamza = identifyGooglePlayer({ sub: 'hamza', email: 'hamzadellam@gmail.com', email_verified: true })!
const chaewon = identifyGooglePlayer({ sub: 'chaewon', email: 'chaewon.lee.19@gmail.com', email_verified: true })!

test('chat publishes to both players with server-assigned identity, including during a game', () => {
  const rooms = createRoomService()
  const a = rooms.arrive(undefined, hamza)
  const b = rooms.arrive(undefined, chaewon)
  let received = 0
  const disconnect = rooms.connect(b.token, () => { received++ })
  rooms.act(a.token, { type: 'ready', ready: true })
  rooms.act(b.token, { type: 'ready', ready: true })
  rooms.act(a.token, { type: 'select', game: 'battleship' })
  rooms.act(a.token, { type: 'ready', ready: true })
  rooms.act(b.token, { type: 'ready', ready: true })
  rooms.act(a.token, { type: 'start' })
  const before = received
  const result = rooms.act(b.token, { type: 'chat', text: ' 안녕 ♡ ', name: 'Imposter', seat: 1 })!
  assert.equal(received, before + 1)
  assert.equal(result.messages[0]?.name, 'Chaewon')
  assert.equal(result.messages[0]?.seat, 2)
  assert.equal(result.messages[0]?.text, '안녕 ♡')
  assert.deepEqual(rooms.view(a.token).messages, result.messages)
  assert.equal(result.battleship?.status, 'placement')
  // Snapshots must not let callers mutate server history.
  result.messages[0]!.text = 'changed'
  assert.equal(rooms.view(a.token).messages[0]?.text, '안녕 ♡')
  disconnect()
})

test('chat rejects invalid messages, throttles spam, bounds history and requires a valid seat', () => {
  let clock = 1000
  const rooms = createRoomService(() => clock)
  const a = rooms.arrive(undefined, hamza)
  for (const text of ['', '  ', 'a'.repeat(501), null, 123]) {
    assert.throws(() => rooms.act(a.token, { type: 'chat', text }), (e: unknown) => e instanceof RoomError && e.statusCode === 400)
  }
  rooms.act(a.token, { type: 'chat', text: '<img src=x onerror=alert(1)>' })
  assert.throws(() => rooms.act(a.token, { type: 'chat', text: 'too fast' }), (e: unknown) => e instanceof RoomError && e.statusCode === 429)
  for (let i = 0; i < 55; i++) {
    clock += 600
    rooms.act(a.token, { type: 'chat', text: `message ${i}` })
  }
  const messages = rooms.view(a.token).messages
  assert.equal(messages.length, 50)
  assert.equal(messages.at(-1)?.text, 'message 54')
  assert.equal(new Set(messages.map(m => m.id)).size, 50)
  assert.throws(() => rooms.act('invalid', { type: 'chat', text: 'hello' }), (e: unknown) => e instanceof RoomError && e.statusCode === 401)
  assert.equal(createRoomService().arrive().lobby.messages.length, 0)
})
