import { computed, onBeforeUnmount, onMounted, ref, watch, type Ref } from 'vue'
import { BombSoundtrack } from '../utils/bomb-audio'

export function useBombAudio(active: Ref<boolean>, remaining: () => number) {
  const muted = ref(false)
  const playing = ref(false)
  const unavailable = ref(false)
  let soundtrack: BombSoundtrack | undefined
  let context: AudioContext | undefined
  let mounted = false
  let attempt = 0
  const label = computed(() => unavailable.value ? 'Sound unavailable' : playing.value ? 'Mute sound' : 'Enable sound')

  async function start() {
    if (!mounted || muted.value || !active.value || document.hidden) return
    const token = ++attempt
    try {
      if (!soundtrack) {
        const Audio = window.AudioContext ?? (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
        if (!Audio) { unavailable.value = true; return }
        context = new Audio()
        soundtrack = new BombSoundtrack(context, remaining)
        context.onstatechange = () => { if (context?.state !== 'running') playing.value = false }
      }
      const started = await soundtrack.start()
      if (token !== attempt || !mounted || muted.value || !active.value || document.hidden) {
        // A later start owns the engine if it has superseded this attempt.
        if (!mounted || muted.value || !active.value || document.hidden) soundtrack.stop()
        return
      }
      playing.value = started
    } catch { playing.value = false } // A new user gesture can retry Safari's audio unlock.
  }
  function stop() {
    attempt++
    soundtrack?.stop()
    playing.value = false
  }
  function gesture(event: Event) {
    if ((event.target as Element | null)?.closest?.('[data-bomb-sound]')) return
    if (!playing.value) void start()
  }
  function toggle() {
    if (playing.value) { muted.value = true; stop() }
    else { muted.value = false; void start() }
    try { localStorage.setItem('defusal-muted', String(muted.value)) } catch { /* Private browsing can deny storage. */ }
  }
  function visibility() {
    if (document.hidden) stop()
    else void start()
  }
  watch(active, (value) => { if (value) void start(); else stop() })
  onMounted(() => {
    mounted = true
    try { muted.value = localStorage.getItem('defusal-muted') === 'true' } catch { /* Use default. */ }
    window.addEventListener('pointerdown', gesture, { passive: true })
    window.addEventListener('keydown', gesture)
    document.addEventListener('visibilitychange', visibility)
    // Creation/resume happens inside a user gesture for iPhone autoplay policies.
  })
  onBeforeUnmount(() => {
    mounted = false
    stop()
    window.removeEventListener('pointerdown', gesture)
    window.removeEventListener('keydown', gesture)
    document.removeEventListener('visibilitychange', visibility)
    if (context) context.onstatechange = null
    void soundtrack?.dispose()
  })
  return { playing, unavailable, label, toggle }
}
