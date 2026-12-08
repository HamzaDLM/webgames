import { randomFleet } from '../shared/types/battleship.ts'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as h3 from 'h3'
import { allowedPlayers } from '../server/utils/allowed-players.ts'
import type { LobbyView } from '../shared/types/lobby.ts'

test('real lobby HTTP handlers arm a bomb, isolate roles, accept defuser input, and return the room', async () => {
  // Nuxt supplies these server auto-imports. Use the same H3 functions without a listening socket.
  Object.assign(globalThis, { defineEventHandler: h3.defineEventHandler, setHeader: h3.setHeader, readBody: h3.readBody, createError: h3.createError, deleteCookie: h3.deleteCookie,
    getUserSession: async (event: h3.H3Event) => {
      const player = allowedPlayers.find(player => player.name === h3.getHeader(event, 'x-test-account'))
      return player ? { user: { ...player, subject: player.name }, expiresAt: Date.now() + 60_000, loginId: player.name } : {}
    },
  })
  const post = (await import('../server/api/lobby/index.post.ts')).default
  const get = (await import('../server/api/lobby/index.get.ts')).default
  const events = (await import('../server/api/lobby/events.get.ts')).default
  const app = h3.createApp()
  app.use(h3.createRouter().post('/api/lobby', post).get('/api/lobby', get).get('/api/lobby/events', events))
  const fetch = h3.toWebHandler(app)
  let guestCookie: string | undefined
  async function request(body?: unknown, cookie?: string, origin = 'http://game.test', account: string | null = cookie && cookie === guestCookie ? 'Chaewon' : 'Hamza') {
    return fetch(new Request('http://game.test/api/lobby', {
      method: body === undefined ? 'GET' : 'POST',
      headers: { host: 'game.test', origin, ...(account ? { 'x-test-account': account } : {}), ...(body === undefined ? {} : { 'content-type': 'application/json' }), ...(cookie ? { cookie } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    }))
  }
  assert.equal((await fetch(new Request('http://game.test/api/lobby/events'))).status, 401, 'SSE requires Google authentication before opening a stream')
  const unauthorized = await request(undefined, undefined, 'http://game.test', null)
  assert.equal(unauthorized.status, 401)
  const created = await request({ mode: 'auto' })
  assert.equal(created.status, 200)
  const hostCookie = created.headers.get('set-cookie')!.split(';')[0]!
  assert.match(created.headers.get('set-cookie')!, /HttpOnly/i)
  assert.equal(created.headers.get('cache-control'), 'no-store')
  const room = await created.json() as LobbyView
  assert.equal((await request({ mode: 'auto' }, undefined, 'http://game.test', null)).status, 401)
  const joined = await request({ mode: 'auto' }, undefined, 'http://game.test', 'Chaewon')
  assert.equal(joined.status, 200)
  guestCookie = joined.headers.get('set-cookie')!.split(';')[0]!
  const resumed = await request({ mode: 'auto' }, hostCookie)
  assert.equal(resumed.status, 200)
  const resumedRoom = await resumed.json() as LobbyView
  assert.equal(resumedRoom.selfId, room.selfId)
  assert.match(resumed.headers.get('set-cookie')!, /Max-Age=2592000/i)
  assert.equal((await request({ mode: 'auto' })).status, 200, 'a second device resumes the same account')
  assert.equal((await request(undefined, guestCookie, 'http://game.test', 'Hamza')).status, 401, 'another account’s seat cookie cannot be used')
  assert.deepEqual(resumedRoom.players.map(player => player.name), ['Hamza', 'Chaewon'])
  assert.equal((await request({ mode: 'auto' }, undefined, 'http://other.test')).status, 403)
  assert.equal((await request({ mode: 'create', name: 'unused', password: 'unused' })).status, 401)
  assert.equal((await request({ type: 'select', game: 'defusal' }, guestCookie)).status, 403)
  assert.equal((await request({ type: 'select', game: 'defusal' }, hostCookie, 'http://other.test')).status, 403)
  assert.equal((await request({ type: 'select', game: 'defusal' }, hostCookie)).status, 200)
  assert.equal((await request({ type: 'start' }, hostCookie)).status, 409)
  await request({ type: 'ready', ready: true }, hostCookie)
  await request({ type: 'ready', ready: true }, guestCookie)
  const armed = await request({ type: 'start' }, hostCookie)
  assert.equal(armed.status, 200)
  const defuser = await armed.json() as LobbyView
  assert.equal(defuser.match!.role, 'defuser')
  const expert = await (await request(undefined, guestCookie)).json() as LobbyView
  assert.equal(expert.match!.role, 'expert')
  assert.equal(expert.match!.id, defuser.match!.id)
  assert.equal(expert.match!.deadline, null)
  assert.equal(expert.match!.strikes, null)
  assert.equal(expert.match!.solvedModules, null)
  assert.deepEqual(expert.match!.events, [])
  assert.deepEqual(expert.match!.modules, [])
  assert.equal(expert.match!.device, null)
  const wires = defuser.match!.modules.find(module => module.kind === 'wires')!
  if (wires.kind !== 'wires') throw new Error('test fixture')
  assert.equal(defuser.match!.stage, 10)
  assert.equal(defuser.match!.totalModules, 8)
  const preferred = Number(defuser.match!.device!.serial.at(-1)) % 2 === 0 ? 'blue' : 'yellow'
  const intact = [...wires.wires].sort((a, b) => a.label - b.label)
  const target = intact.find(wire => wire.color === preferred) ?? intact.find(wire => wire.color === 'red') ?? intact[0]!
  const action = { type: 'bomb', matchId: defuser.match!.id, moduleId: wires.id, revision: wires.revision, requestId: 'http-wire-action', input: { kind: 'wires', wireId: target.id } }
  assert.equal((await request(action, guestCookie)).status, 403)
  const accepted = await request(action, hostCookie)
  assert.equal(accepted.status, 200)
  const state = await accepted.json() as LobbyView
  assert.equal(state.match!.solvedModules, 1)
  assert.equal(state.match!.strikes, 0)
  const readerAfter = (await (await request(undefined, guestCookie)).json() as LobbyView).match!
  assert.equal(readerAfter.solvedModules, null)
  assert.equal(readerAfter.strikes, null)
  assert.deepEqual(readerAfter.events, [])
  assert.equal((await request(action, hostCookie)).status, 200, 'a retried request is harmless')
  const returned = await request({ type: 'return' }, hostCookie)
  assert.equal(returned.status, 200)
  const home = await returned.json() as LobbyView
  assert.equal(home.code, room.code)
  assert.equal(home.players.length, 2)
  assert.equal(home.match, null)
  // The same shared room can launch the second game without a new session.
  assert.equal((await request({ type: 'select', game: 'dual-pacman' }, hostCookie)).status, 200)
  await request({ type: 'ready', ready: true }, hostCookie)
  await request({ type: 'ready', ready: true }, guestCookie)
  const maze = await (await request({ type: 'start' }, hostCookie)).json() as LobbyView
  assert.equal(maze.match, null)
  assert.equal(maze.pacman!.players.length, 2)
  const turn = { type: 'pacman', matchId: maze.pacman!.id, direction: 'left', sequence: 1 }
  assert.equal((await request(turn, guestCookie)).status, 200)
  assert.equal((await request({ ...turn, direction: 'diagonal' }, hostCookie)).status, 400)
  assert.equal((await request({ ...turn, matchId: 'old-round' }, hostCookie)).status, 409)
  assert.equal((await request(turn, hostCookie, 'http://other.test')).status, 403)
  const guestMaze = await (await request(undefined, guestCookie)).json() as LobbyView
  assert.equal(guestMaze.pacman!.id, maze.pacman!.id)
  const returnedMaze = await (await request({ type: 'return' }, hostCookie)).json() as LobbyView
  assert.equal(returnedMaze.pacman, null)
  assert.equal(returnedMaze.code, room.code)

  await request({ type: 'select', game: 'battleship' }, hostCookie)
  await request({ type: 'ready', ready: true }, hostCookie)
  await request({ type: 'ready', ready: true }, guestCookie)
  const naval = await (await request({ type: 'start' }, hostCookie)).json() as LobbyView
  assert.equal(naval.battleship!.status, 'placement')
  for (const cookie of [hostCookie, guestCookie]) {
    const deployed = await request({ type: 'battleship', move: 'deploy', matchId: naval.battleship!.id, revision: 0, fleet: randomFleet() }, cookie)
    assert.equal(deployed.status, 200)
  }
  const battle = (await (await request(undefined, hostCookie)).json() as LobbyView).battleship!
  assert.equal(battle.status, 'active')
  assert.equal(battle.fleet.length, 5)
  assert.deepEqual(battle.enemyFleet, [])
  const turnCookie = battle.turn === room.selfId ? hostCookie : guestCookie
  const fired = await request({ type: 'battleship', move: 'fire', matchId: battle.id, revision: battle.revision, cell: 0 }, turnCookie)
  assert.equal(fired.status, 200)
  assert.equal((await fired.json() as LobbyView).battleship!.shots.length, 1)
  await request({ type: 'leave' }, guestCookie)
  assert.equal((await (await request(undefined, hostCookie)).json() as LobbyView).battleship, null, 'leaving returns the other captain to shore')


})
