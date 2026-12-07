<script setup lang="ts">
const route = useRoute()
const message = computed(() => route.query.reason === 'denied'
  ? 'This room is just for Hamza and Chae. Try your invited Google account.'
  : route.query.reason ? 'Sign-in didn’t finish. Please try again.' : '')
</script>

<template>
  <div class="lounge theme-arcade min-h-dvh">
    <main class="sign-in-screen">
      <div class="brand flex items-center gap-3" aria-label="Common Room">
        <span class="brand-mark" aria-hidden="true"><i /><i /><i /><i /></span>
        <span>common<span class="brand-break">room</span><span class="brand-period">.</span></span>
      </div>
      <h1>Your room. Your games.</h1>
      <a href="/auth/google" class="button button-primary">Continue with Google <span aria-hidden="true">↗</span></a>
      <p v-if="message" class="small-note" role="alert">{{ message }}</p>
    </main>
  </div>
</template>

<style scoped>
.sign-in-screen { min-height: 100dvh; max-width: 24rem; margin: auto; padding: 2rem; display: flex; flex-direction: column; justify-content: center; gap: 2rem; }
h1 { font-size: 1.25rem; }
</style>
