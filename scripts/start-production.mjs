// Validate runtime configuration without ever printing credential values.
const required = ['NUXT_APP_SECRET', 'NUXT_OAUTH_GOOGLE_CLIENT_ID', 'NUXT_OAUTH_GOOGLE_CLIENT_SECRET', 'NUXT_OAUTH_GOOGLE_REDIRECT_URL']
const failures = required.filter(key => !process.env[key]?.trim()).map(key => `${key} is required`)
if (process.env.NUXT_APP_SECRET && process.env.NUXT_APP_SECRET.length < 32) failures.push('NUXT_APP_SECRET must contain at least 32 characters')
if (process.env.NUXT_OAUTH_GOOGLE_REDIRECT_URL) {
  try {
    const url = new URL(process.env.NUXT_OAUTH_GOOGLE_REDIRECT_URL)
    if (url.protocol !== 'https:' || url.pathname !== '/auth/google' || url.search || url.hash || url.username || url.password) throw new Error()
  } catch { failures.push('NUXT_OAUTH_GOOGLE_REDIRECT_URL must be https://YOUR-HOST/auth/google') }
}
if (failures.length) {
  console.error(`Production configuration is incomplete:\n${failures.map(message => `- ${message}`).join('\n')}`)
  process.exitCode = 1
} else if (!process.argv.includes('--check')) {
  process.env.NODE_ENV = 'production'
  await import('../.output/server/index.mjs')
}
