import { guardMutation } from '../utils/lobby-http'

export default defineEventHandler((event) => {
  if (event.path.startsWith('/auth/') || event.path.startsWith('/api/')) {
    setHeader(event, 'Cache-Control', 'no-store')
  }
  if (event.path.split('?')[0] === '/api/_auth/session' && event.method === 'DELETE') guardMutation(event)
})
