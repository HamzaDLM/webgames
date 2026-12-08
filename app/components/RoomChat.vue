<script setup lang="ts">
import { useAppLanguage } from '~/composables/useAppLanguage'
import { useLobbyStore } from '~/stores/lobby'
const { t, language } = useAppLanguage()
const lobby = useLobbyStore()
const route = useRoute()
const open = ref(false)
const draft = ref('')
const sending = ref(false)
const error = ref('')
const seen = ref(0)
const history = ref<HTMLElement>()
const input = ref<HTMLInputElement>()
const composing = ref(false)
function enter(event: KeyboardEvent) {
  // Enter also confirms Korean IME syllables; only submit once composition is finished.
  if (event.isComposing || composing.value || event.keyCode === 229) return
  event.preventDefault()
  void send()
}
const messages = computed(() => lobby.room?.messages ?? [])
const groupedMessages = computed(() => messages.value.map((message, index) => ({
  ...message,
  continuesGroup: index > 0 && messages.value[index - 1]?.seat === message.seat,
})))
const latest = computed(() => messages.value.at(-1)?.id ?? 0)
const unread = computed(() => messages.value.filter(message => message.id > seen.value && message.seat !== lobby.self?.seat).length)
const available = computed(() => !!lobby.room && route.path !== '/login')
const canSend = computed(() => !!draft.value.trim() && !sending.value && lobby.connection === 'live')
watch(() => lobby.room?.code, () => { seen.value = 0; open.value = false; error.value = ''; draft.value = '' })
watch([latest, open], async () => {
  if (!open.value) return
  seen.value = latest.value
  await nextTick()
  history.value?.scrollTo({ top: history.value.scrollHeight })
})
function time(timestamp: number) {
  return new Intl.DateTimeFormat(language.value === 'ko' ? 'ko-KR' : 'en-GB', { hour: '2-digit', minute: '2-digit' }).format(timestamp)
}
async function send() {
  if (!canSend.value || composing.value) return
  input.value?.focus({ preventScroll: true })
  sending.value = true
  error.value = ''
  const original = draft.value
  const text = original.trim()
  try {
    await lobby.sendMessage(text)
    if (draft.value === original) draft.value = ''
  } catch (cause) {
    error.value = (cause as { data?: { statusMessage?: string } }).data?.statusMessage ?? 'Message not sent. Please try again.'
  } finally { sending.value = false }
}
</script>

<template>
  <template v-if="available">
    <button v-if="!open" class="chat-launch" :aria-label="t('Open chat')" @click="open = true">
      <svg width="23" height="23" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M20 11.5a8 8 0 0 1-8 8H5l-3 2v-10a9 9 0 0 1 18 0Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M7 10h8M7 14h5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>
      <span v-if="unread" class="chat-badge">{{ unread > 9 ? '9+' : unread }}</span>
    </button>
    <AppDialog v-if="open" :title="t('Chat')" fit-keyboard @close="open = false">
      <div class="chat-body">
        <div ref="history" class="chat-history" role="log" :aria-label="t('Messages')" aria-live="polite" aria-relevant="additions">
          <p v-if="!messages.length" class="chat-empty">{{ t('Say hello ♡') }}</p>
          <article v-for="message in groupedMessages" :key="message.id" class="chat-message" :class="{ mine: message.seat === lobby.self?.seat, consecutive: message.continuesGroup }">
            <div v-if="!message.continuesGroup" class="chat-meta"><span>{{ message.name }}</span><time :datetime="new Date(message.sentAt).toISOString()">{{ time(message.sentAt) }}</time></div>
            <p>{{ message.text }}</p>
          </article>
        </div>
        <p v-if="lobby.connection !== 'live'" class="small-note" role="status">{{ t('Reconnecting…') }}</p>
        <p v-if="error" class="chat-error" role="alert">{{ t(error) }}</p>
        <form class="chat-compose" @submit.prevent="send" @keydown.stop>
          <input ref="input" v-model="draft" @keydown.enter="enter" @compositionstart="composing = true" @compositionend="composing = false" :aria-label="t('Message')" :placeholder="t('Write a message…')" maxlength="500" autocomplete="off" enterkeyhint="send" />
          <button type="submit" @pointerdown.prevent :disabled="!canSend" :aria-label="t('Send message')">{{ t('Send') }}</button>
        </form>
        <p class="chat-footnote">{{ t('Messages last for this room only.') }}</p>
      </div>
    </AppDialog>
  </template>
</template>

<style scoped>
.chat-launch { position: fixed; z-index: 25; right: max(18px, env(safe-area-inset-right)); bottom: max(18px, env(safe-area-inset-bottom)); width: 48px; height: 48px; display: grid; place-items: center; border-radius: 50%; color: #382510; background: #ff963b; box-shadow: 0 4px 20px #0005; border: 1px solid #ffbc82; }
.chat-launch:focus-visible { outline: 2px solid #fff8ee; }
.chat-badge { position: absolute; top: -4px; right: -3px; min-width: 20px; height: 20px; padding: 0 4px; display: grid; place-items: center; background: #b4d99a; color: #223b27; border-radius: 12px; font-size: 11px; font-weight: 700; }
.chat-body { flex: 1; overflow: hidden; display: flex; flex-direction: column; gap: 12px; min-height: 0; }
.chat-history { flex: 1; min-height: 0; overflow-y: auto; overscroll-behavior: contain; display: flex; flex-direction: column; gap: 15px; padding: 4px; }
.chat-empty { margin: auto; color: var(--muted); font-size: 14px; }
.chat-message { max-width: 86%; align-self: flex-start; }
.chat-message.consecutive { margin-top: -10px; }
.chat-message.mine { align-self: flex-end; }
.chat-meta { display: flex; gap: 10px; align-items: baseline; margin-bottom: 5px; font-size: 11px; color: var(--muted); }
.mine .chat-meta { justify-content: flex-end; }
.chat-meta time { font-size: 10px; opacity: .8; }
.chat-message p { padding: 10px 13px; border-radius: 14px 14px 14px 3px; background: #2b372c; color: #fff8ee; font-size: 14px; line-height: 1.5; white-space: pre-wrap; overflow-wrap: anywhere; }
.chat-message.mine p { border-radius: 14px 14px 3px 14px; background: #3e5936; }
.chat-compose { flex-shrink: 0; display: flex; gap: 8px; }
.chat-compose input { width: 0; flex: 1; min-height: 46px; padding: 10px 12px; border: 1px solid var(--line); border-radius: 12px; background: var(--page); color: var(--ink); font-size: 16px; }
.chat-compose input:focus, .chat-compose input:focus-visible { outline: none; border-color: #b4d99a; }
.chat-compose button { padding: 10px 14px; border-radius: 12px; background: var(--accent); color: var(--accent-ink); font-size: 13px; font-weight: 650; }
.chat-compose button:disabled { opacity: .4; }
.chat-footnote { color: var(--muted); font-size: 10px; margin: 0; }
.chat-error { color: #ffc0a7; font-size: 12px; }
</style>
