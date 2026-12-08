import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createBattleship, applyBattleshipCommand, battleshipView } from '../server/utils/battleship.ts'
import { FLEET, randomFleet, shipCells, validFleet } from '../shared/types/battleship.ts'
import type { BattleshipCommand, Ship } from '../shared/types/battleship.ts'
import { createRoomService } from '../server/utils/rooms.ts'
const fixed: Ship[] = FLEET.map((ship, i) => ({ id: ship.id, x: 0, y: i * 2, vertical: false }))
function game() {
  const state = createBattleship([{ id: 'a', name: 'Hamza' }, { id: 'b', name: 'Chaewon' }])
  for (const id of ['a','b']) applyBattleshipCommand(state, id, { type: 'battleship', move: 'deploy', matchId: state.id, revision: 0, fleet: fixed }, ['a','b'])
  state.turn = 'a'
  return state
}
function shot(state: ReturnType<typeof game>, id: string, cell: number, connected = ['a','b']) {
  applyBattleshipCommand(state, id, { type: 'battleship', move: 'fire', matchId: state.id, revision: state.revision, cell }, connected)
}
test('random fleets fit the sea; malformed, overlapping and wrapping fleets fail', () => {
  for (let i=0; i<200; i++) assert.ok(validFleet(randomFleet()))
  assert.ok(validFleet(fixed))
  assert.equal(validFleet(fixed.slice(1)), false)
  assert.equal(validFleet(fixed.map(ship => ({ ...ship, y: 0 }))), false)
  assert.equal(validFleet(fixed.map(ship => ({ ...ship, x: 9 }))), false)
  assert.equal(validFleet(fixed.map(ship => ({ ...ship, x: .5 }))), false)
  assert.equal(validFleet([null] as unknown as Ship[]), false)
})
test('enemy fleet stays secret until sinking, including placement and partial hits', () => {
  const state = createBattleship([{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }])
  applyBattleshipCommand(state, 'a', { type: 'battleship', move: 'deploy', matchId: state.id, revision: 0, fleet: fixed }, ['a','b'])
  const before = battleshipView(state, 'b', ['a','b'])
  assert.deepEqual(before.enemyFleet, [])
  assert.ok(before.players.every(player => !('fleet' in player)))
  applyBattleshipCommand(state, 'b', { type: 'battleship', move: 'deploy', matchId: state.id, revision: 0, fleet: fixed }, ['a','b'])
  state.turn = 'a'
  for (let cell=0; cell<5; cell++) {
    shot(state, 'a', cell)
    if (cell < 4) {
      assert.deepEqual(battleshipView(state, 'a', ['a','b']).enemyFleet, [])
      assert.equal(state.shots.at(-1)!.shipId, undefined)
    }
    shot(state, 'b', 9+cell*10)
  }
  assert.deepEqual(battleshipView(state, 'a', ['a','b']).enemyFleet, [fixed[0]])
})
test('turns, revisions, repeated shots, opponents and reconnects are enforced', () => {
  const state = game()
  assert.throws(() => shot(state, 'b', 0), { statusCode: 409 })
  assert.throws(() => shot(state, 'outsider', 0), { statusCode: 403 })
  assert.throws(() => shot(state, 'a', 100), { statusCode: 400 })
  assert.throws(() => shot(state, 'a', 0, ['a']), { statusCode: 409 })
  assert.equal(battleshipView(state, 'a', ['a']).paused, true)
  const command: BattleshipCommand = { type: 'battleship', move: 'fire', matchId: state.id, revision: state.revision, cell: 0 }
  applyBattleshipCommand(state, 'a', command, ['a','b'])
  shot(state, 'b', 99)
  assert.throws(() => applyBattleshipCommand(state, 'a', command, ['a','b']), { statusCode: 409 })
  assert.throws(() => shot(state, 'a', 0), { statusCode: 409 })
  assert.throws(() => applyBattleshipCommand(state, 'a', { ...command, matchId: 'old' }, ['a','b']), { statusCode: 409 })
})
test('complete two-player battle resolves a winner and reveals the fleet only at the end', () => {
  const state = game()
  const targets = fixed.flatMap(shipCells)
  const misses = Array.from({length:100}, (_,i)=>i).filter(cell => !targets.includes(cell))
  for (const [i,cell] of targets.entries()) {
    shot(state,'a',cell)
    if (state.status !== 'finished') shot(state,'b',misses[i]!)
  }
  assert.equal(state.winner,'a')
  assert.equal(state.status,'finished')
  assert.equal(state.shots.filter(shot=>shot.playerId==='a' && shot.result==='sunk').length,5)
  assert.equal(battleshipView(state,'b',['a','b']).enemyFleet.length,5)
  assert.throws(()=>shot(state,'b',98), {statusCode:409})
})
test('solo opponent plays legally until completion without repeated shots', () => {
  for (let run=0;run<10;run++) {
    const state = createBattleship([{id:'a',name:'A'}])
    applyBattleshipCommand(state,'a',{type:'battleship',move:'deploy',matchId:state.id,revision:0,fleet:randomFleet()},['a'])
    for (let cell=0;cell<100 && state.status==='active';cell++) shot(state,'a',cell,['a'])
    assert.equal(state.status,'finished')
    const botShots=state.shots.filter(shot=>shot.playerId==='ocean-bot')
    assert.equal(new Set(botShots.map(shot=>shot.cell)).size,botShots.length)
  }
})
test('shared lobby starts, reconnects, returns and replays Battleship', () => {
  const service=createRoomService()
  const a=service.arrive(), b=service.arrive()
  service.act(a.token,{type:'select',game:'battleship'})
  service.act(a.token,{type:'ready',ready:true});service.act(b.token,{type:'ready',ready:true})
  const started=service.act(a.token,{type:'start'})!
  assert.ok(started.battleship)
  assert.equal(started.pacman,null);assert.equal(started.match,null)
  assert.throws(()=>service.act(a.token,{type:'select',game:'defusal'}),{statusCode:409})
  for (const token of [a.token,b.token]) service.act(token,{type:'battleship',move:'deploy',matchId:started.battleship!.id,revision:0,fleet:fixed})
  assert.equal(service.arrive(b.token).lobby.battleship!.status,'active')
  assert.deepEqual(service.view(b.token).battleship!.enemyFleet,[])
  service.act(a.token,{type:'return'})
  assert.equal(service.view(b.token).battleship,null)
  service.act(a.token,{type:'ready',ready:true});service.act(b.token,{type:'ready',ready:true})
  assert.notEqual(service.act(a.token,{type:'start'})!.battleship!.id,started.battleship!.id)
})
