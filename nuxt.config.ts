import tailwindcss from '@tailwindcss/vite'

export default defineNuxtConfig({
  compatibilityDate: '2026-12-05',
  modules: ['@pinia/nuxt', 'nuxt-auth-utils'],
  runtimeConfig: {
    session: { maxAge: 60 * 60 * 24 * 30, cookie: { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax' } },
    oauth: { google: { clientId: '', clientSecret: '', redirectURL: '' } },
  },
  css: ['~/assets/css/main.css'],
  devtools: { enabled: false },
  devServer: { host: '0.0.0.0', port: 3000 },
  vite: { plugins: [tailwindcss()] },
  nitro: { preset: 'node-server' },
  app: {
    head: {
      title: 'Common Room',
      htmlAttrs: { lang: 'en' },
      meta: [
        { name: 'description', content: 'Private two-player games.' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' },
        { name: 'theme-color', content: '#141615' },
      ],
      link: [
        { rel: 'icon', type: 'image/svg+xml', href: '/icon.svg' },
        { rel: 'manifest', href: '/manifest.webmanifest' },
        { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' },
      ],
    },
  },
})
