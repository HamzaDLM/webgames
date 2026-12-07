import assert from 'node:assert/strict'
import { test } from 'node:test'
import { BombSoundtrack, tensionFor } from '../app/utils/bomb-audio.ts'

function audioFixture() {
  const sources: { started: number; stopped: number; onended?: () => void }[] = []
  const parameter = () => ({ value: 0, cancelScheduledValues() {}, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {} })
  const context = {
    currentTime: 0, state: 'suspended', destination: {},
    async resume() { this.state = 'running' },
    async close() { this.state = 'closed' },
    createGain: () => ({ gain: parameter(), connect() {}, disconnect() {} }),
    createDynamicsCompressor: () => ({ threshold: parameter(), knee: parameter(), ratio: parameter(), connect() {}, disconnect() {} }),
    createOscillator() {
      const source = { started: 0, stopped: 0, type: 'sine', frequency: parameter(), detune: parameter(), connect() {}, disconnect() {}, start() { this.started++ }, stop() { this.stopped++ } }
      sources.push(source)
      return source
    },
  }
  return { context, sources, engine: (remaining: () => number) => new BombSoundtrack(context as unknown as AudioContext, remaining) }
}

test('countdown increases ticking urgency at the last minute, 30 seconds, and 10 seconds', () => {
  const intervals = [720, 60, 30, 10].map(s => tensionFor(s).tickInterval)
  assert.deepEqual(intervals, [1, 0.65, 0.4, 0.22])
  assert.equal(tensionFor(720).pressure, 0)
  assert.equal(tensionFor(-2).pressure, 1)
  for (let seconds = 720; seconds > 0; seconds--) {
    assert.ok(tensionFor(seconds - 1).tickInterval <= tensionFor(seconds).tickInterval)
    assert.ok(tensionFor(seconds - 1).noteInterval <= tensionFor(seconds).noteInterval)
  }
})

test('repeated starts do not layer schedulers; mute stops sources and expiry stops scheduling', async (t) => {
  t.mock.timers.enable({ apis: ['setInterval'] })
  let remaining = 120
  const { context, sources, engine } = audioFixture()
  const audio = engine(() => remaining)
  assert.equal(await audio.start(), true)
  const initial = sources.length
  assert.ok(initial > 0)
  await audio.start()
  assert.equal(sources.length, initial)
  audio.stop()
  assert.ok(sources.every(source => source.stopped === 2), 'scheduled endings are replaced with immediate stops')
  context.currentTime = 20
  t.mock.timers.tick(1000)
  assert.equal(sources.length, initial, 'muted audio cannot schedule new sources')
  await audio.start()
  const restarted = sources.length
  assert.ok(restarted > initial)
  remaining = 0
  context.currentTime = 21
  t.mock.timers.tick(75)
  context.currentTime = 50
  t.mock.timers.tick(1000)
  assert.equal(sources.length, restarted, 'expired bombs cannot keep ticking')
  await audio.dispose()
  assert.equal(context.state, 'closed')
  assert.equal(await audio.start(), false)
})

test('a throttled scheduler skips missed beats instead of playing a burst on return', async (t) => {
  t.mock.timers.enable({ apis: ['setInterval'] })
  const { context, sources, engine } = audioFixture()
  const audio = engine(() => 10)
  await audio.start()
  const initial = sources.length
  context.currentTime = 90
  t.mock.timers.tick(75)
  assert.ok(sources.length - initial <= 7, 'at most one tick, melody note and chord are scheduled after the gap')
  await audio.dispose()
})
