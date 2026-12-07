/** Original procedural score: no downloads or third-party music assets. */
export function tensionFor(seconds: number) {
  const remaining = Math.max(0, seconds)
  const pressure = Math.max(0, Math.min(1, 1 - remaining / 180))
  return {
    pressure,
    tickInterval: remaining <= 10 ? 0.22 : remaining <= 30 ? 0.4 : remaining <= 60 ? 0.65 : 1,
    noteInterval: 0.8 - pressure * 0.45,
  }
}

export class BombSoundtrack {
  private context: AudioContext
  private master: GainNode
  private compressor: DynamicsCompressorNode
  private sources = new Set<OscillatorNode>()
  private timer: ReturnType<typeof setInterval> | undefined
  private nextTick = 0
  private nextNote = 0
  private nextChord = 0
  private step = 0
  private chord = 0
  private disposed = false
  private remaining: () => number

  constructor(context: AudioContext, remaining: () => number) {
    this.remaining = remaining
    this.context = context
    this.master = context.createGain()
    this.master.gain.value = 0
    this.compressor = context.createDynamicsCompressor()
    this.compressor.threshold.value = -18
    this.compressor.knee.value = 12
    this.compressor.ratio.value = 4
    this.master.connect(this.compressor)
    this.compressor.connect(context.destination)
  }

  async start() {
    if (this.disposed) return false
    await this.context.resume()
    if (this.disposed || this.context.state !== 'running') return false
    if (this.timer !== undefined) return true
    const now = this.context.currentTime
    this.nextTick = this.nextNote = this.nextChord = now + 0.04
    this.master.gain.cancelScheduledValues(now)
    this.master.gain.setValueAtTime(0, now)
    this.master.gain.linearRampToValueAtTime(0.45, now + 0.2)
    this.timer = setInterval(() => this.schedule(), 75)
    this.schedule()
    return true
  }

  stop() {
    if (this.timer !== undefined) clearInterval(this.timer)
    this.timer = undefined
    const now = this.context.currentTime
    this.master.gain.cancelScheduledValues(now)
    this.master.gain.setTargetAtTime(0, now, 0.015)
    for (const source of this.sources) {
      try { source.stop(now + 0.06) } catch { /* Already ended. */ }
    }
    this.sources.clear()
  }

  async dispose() {
    this.disposed = true
    this.stop()
    await this.context.close().catch(() => {})
    this.master.disconnect()
    this.compressor.disconnect()
  }

  private tone(time: number, frequency: number, duration: number, volume: number, type: OscillatorType = 'sine', detune = 0, attack = 0.008) {
    const source = this.context.createOscillator()
    const envelope = this.context.createGain()
    source.type = type
    source.frequency.setValueAtTime(frequency, time)
    source.detune.value = detune
    envelope.gain.setValueAtTime(0.0001, time)
    envelope.gain.exponentialRampToValueAtTime(volume, time + attack)
    envelope.gain.exponentialRampToValueAtTime(0.0001, time + duration)
    source.connect(envelope)
    envelope.connect(this.master)
    this.sources.add(source)
    source.onended = () => {
      this.sources.delete(source)
      source.disconnect()
      envelope.disconnect()
    }
    source.start(time)
    source.stop(time + duration + 0.02)
  }

  private schedule() {
    const seconds = this.remaining()
    if (seconds <= 0) { this.stop(); return }
    if (this.context.state !== 'running') return
    const now = this.context.currentTime
    const horizon = now + 0.15
    const { pressure, tickInterval, noteInterval } = tensionFor(seconds)
    // Never replay a backlog after a throttled tab or interrupted audio session.
    this.nextTick = Math.max(this.nextTick, now)
    this.nextNote = Math.max(this.nextNote, now)
    this.nextChord = Math.max(this.nextChord, now)
    while (this.nextTick < horizon) {
      const at = this.nextTick
      this.tone(at, 1450 + pressure * 550, 0.045, 0.12 + pressure * 0.07, 'triangle')
      this.tone(at, 740, 0.025, 0.055)
      if (seconds <= 30) this.tone(at, 82, 0.15, 0.16, 'sine')
      this.nextTick += tickInterval
    }
    // A restrained D-minor ostinato, rising in register and density near expiry.
    const motif = [146.83, 220, 174.61, 164.81, 146.83, 233.08, 220, 138.59]
    while (this.nextNote < horizon) {
      const note = motif[this.step++ % motif.length]!
      this.tone(this.nextNote, note * (seconds <= 60 ? 2 : 1), 0.8, 0.045 + pressure * 0.025, 'triangle', 0, 0.035)
      this.nextNote += noteInterval
    }
    // Slow, beating low strings: D / Bb / G / A with a darker final interval.
    const roots = [73.42, 58.27, 98, 110]
    while (this.nextChord < horizon) {
      const root = roots[this.chord++ % roots.length]!
      this.tone(this.nextChord, root, 6, 0.1, 'sine', -5, 0.8)
      this.tone(this.nextChord, root * 1.5, 6, 0.045, 'triangle', 5 + pressure * 7, 0.8)
      this.tone(this.nextChord, root * (seconds <= 30 ? Math.SQRT2 : 1.1892), 5, 0.025, 'sine', 0, 0.9)
      this.nextChord += 4
    }
  }
}
