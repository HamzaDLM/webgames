<script setup lang="ts">
import { useAppLanguage } from '~/composables/useAppLanguage'
const { t } = useAppLanguage()
const route = useRoute()
const development = import.meta.dev
const signingIn = ref(false)
const loginError = ref('')
async function devLogin(seat: 1 | 2) {
  signingIn.value = true
  loginError.value = ''
  try {
    await $fetch('/api/dev/login', { method: 'POST', body: { seat } })
    window.location.assign('/')
  } catch {
    loginError.value = t('Could not start the test session. Please try again.')
    signingIn.value = false
  }
}
const message = computed(() => route.query.reason === 'denied'
  ? t('This room is just for Hamza and Chaewon. Try your invited Google account.')
  : route.query.reason ? t('Sign-in didn’t finish. Please try again.') : '')
</script>

<template>
  <div class="lounge app-shell theme-arcade min-h-dvh">
    <main class="sign-in-screen">
      <div class="brand flex items-center gap-3" aria-label="둘이서">
        <img class="brand-icon" src="/icon-192.png?v=2" alt="" width="48" height="48" />
        <span>둘이서</span>
      </div>
      <LanguageSwitch />
      <h1>{{ t('Your room. Your games.') }}</h1>
      <a href="/auth/google" class="button button-primary">{{ t('Continue with Google') }} <span aria-hidden="true">↗</span></a>
      <div v-if="development" class="dev-logins">
        <p class="small-note">{{ t('Local testing') }}</p>
        <button class="button button-secondary" :disabled="signingIn" @click="devLogin(1)">{{ t('Play as Hamza') }}</button>
        <button class="button button-secondary" :disabled="signingIn" @click="devLogin(2)">{{ t('Play as Chaewon') }}</button>
        <p v-if="loginError" class="small-note" role="alert">{{ loginError }}</p>
      </div>
      <p v-if="message" class="small-note" role="alert">{{ message }}</p>
    </main>
  </div>
</template>

<style scoped>
.sign-in-screen { min-height: 100dvh; max-width: 24rem; margin: auto; padding: 2rem; display: flex; flex-direction: column; justify-content: center; gap: 2rem; }
h1 { font-size: 1.25rem; }
.dev-logins { display: grid; gap: 12px; }
</style>
