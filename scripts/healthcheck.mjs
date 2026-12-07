try {
  const port = process.env.NITRO_PORT || process.env.PORT || '3000'
  const response = await fetch(`http://127.0.0.1:${port}/api/health`, { signal: AbortSignal.timeout(4000) })
  if (!response.ok || (await response.json()).status !== 'ok') process.exitCode = 1
} catch { process.exitCode = 1 }
