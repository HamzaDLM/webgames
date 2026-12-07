import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath } from 'node:url'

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
  hooks: {
    'nitro:config'(config) {
      if (config.dev) {
        config.handlers ??= []
        config.handlers.push({ route: '/api/dev/login', method: 'post', handler: fileURLToPath(new URL('./server/dev/login.post.ts', import.meta.url)) })
      }
    },
  },
  app: {
    head: {
      title: '둘이서',
      htmlAttrs: { lang: 'en' },
      meta: [
        { name: 'description', content: 'Private two-player games.' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' },
        { name: 'theme-color', content: '#141a16' },
      ],
      link: [
        { rel: 'icon', type: 'image/png', sizes: '48x48', href: '/favicon.png?v=2' },
        { rel: 'manifest', href: '/manifest.webmanifest' },
        { rel: 'apple-touch-icon', sizes: '180x180', href: '/apple-touch-icon.png?v=2' },
      ],
    },
  },
})
