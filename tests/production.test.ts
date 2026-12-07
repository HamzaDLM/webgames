import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { test } from 'node:test'
import * as h3 from 'h3'
import { guardMutation, writeSession } from '../server/utils/lobby-http.ts'

test('production startup rejects missing or unsafe config without disclosing secrets', () => {
  const valid = {
    NUXT_APP_SECRET: 'test-secret-'.repeat(4),
    NUXT_OAUTH_GOOGLE_CLIENT_ID: 'test-client',
    NUXT_OAUTH_GOOGLE_CLIENT_SECRET: 'private-test-credential',
    NUXT_OAUTH_GOOGLE_REDIRECT_URL: 'https://games.example.com/auth/google',
  }
  const check = (env: Record<string, string>) => spawnSync(process.execPath, ['scripts/start-production.mjs', '--check'], { env, encoding: 'utf8' })
  assert.equal(check(valid).status, 0)
  assert.equal(check({}).status, 1)
  for (const change of [
    { NUXT_APP_SECRET: 'short' },
    { NUXT_OAUTH_GOOGLE_CLIENT_SECRET: '' },
    { NUXT_OAUTH_GOOGLE_REDIRECT_URL: 'http://games.example.com/auth/google' },
    { NUXT_OAUTH_GOOGLE_REDIRECT_URL: 'https://games.example.com/incorrect' },
  ]) {
    const result = check({ ...valid, ...change })
    assert.equal(result.status, 1)
    assert.ok(!result.stderr.includes(valid.NUXT_OAUTH_GOOGLE_CLIENT_SECRET))
    assert.ok(!result.stderr.includes(valid.NUXT_APP_SECRET))
  }
})

test('HTTPS proxy requests pass same-origin validation and issue secure room cookies', async () => {
  const app = h3.createApp().use(h3.defineEventHandler(event => {
    guardMutation(event)
    writeSession(event, 'test-token')
    return { ok: true }
  }))
  const request = (origin: string) => h3.toWebHandler(app)(new Request('http://games.example.com/api/lobby', {
    method: 'POST', headers: { host: 'games.example.com', origin, 'x-forwarded-proto': 'https' },
  }))
  const response = await request('https://games.example.com')
  assert.equal(response.status, 200)
  assert.match(response.headers.get('set-cookie')!, /; Secure/)
  assert.equal((await request('https://other.example.com')).status, 403)
})
