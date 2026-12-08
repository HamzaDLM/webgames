# Deploy 둘이서 on Coolify

## Application settings

Push this project, including `package-lock.json`, the Dockerfile and `public/manuals/`, to your Git repository. Do not commit `.env`.

Create a Coolify application from that repository:

| Setting | Value |
| --- | --- |
| Build pack / strategy | Dockerfile |
| Base directory | `/` |
| Dockerfile location | `/Dockerfile` |
| Build target | Leave empty (final runtime stage) |
| Ports Exposes | `3000` |
| Domain | Your HTTPS address, e.g. `https://games.example.com` |
| Instances | **One** |
| Persistent storage | None |
| Start command override | None; use the image command |

Point DNS at your Coolify server and enable HTTPS. The application listens on `0.0.0.0:3000` inside its container; let Coolify proxy it rather than publishing port 3000 directly to the internet.

The build installs the lockfile dependencies and runs tests, typecheck and the Nuxt production build. The final image runs as the unprivileged `node` user and contains only the compiled application and startup/health scripts. Google credentials are not required at build time.

## Runtime environment variables

Add these in Coolify with runtime availability enabled and build-time availability disabled:

| Variable | Value |
| --- | --- |
| `NUXT_APP_SECRET` | A random secret of at least 32 characters; generate with `openssl rand -base64 32` |
| `NUXT_OAUTH_GOOGLE_CLIENT_ID` | Google Web application client ID |
| `NUXT_OAUTH_GOOGLE_CLIENT_SECRET` | Google Web application client secret |
| `NUXT_OAUTH_GOOGLE_REDIRECT_URL` | `https://games.example.com/auth/google`, using your exact hostname |

Keep the app secret stable between deployments to preserve sign-in. Store the secret and client secret as protected values in Coolify. Never place them in build arguments, the Dockerfile, or Git. The image already sets `NODE_ENV=production`, `NITRO_HOST=0.0.0.0`, and `NITRO_PORT=3000`.

The production startup script exits with a clear configuration error if required values are missing, the secret is too short, or the callback is not HTTPS. Error messages never print credential values.

## Google setup

In Google Auth Platform, create a **Web application** OAuth client and add the exact callback above as an **Authorized redirect URI**. While Google's consent app is in Testing, add both accounts as test users:

- `hamzadellam@gmail.com` → **Hamza**, seat 1
- `chaewon.lee.19@gmail.com` → **Chaewon**, seat 2

The app's own server allowlist rejects other accounts regardless of Google's audience settings. No Google API beyond sign-in is required. After changing environment variables, redeploy so the new process receives them.

## Health and live updates

The image includes a Docker `HEALTHCHECK` using Node to call `GET /api/health`. Keep Coolify's dashboard Healthcheck disabled to use that image check. If you prefer a dashboard CMD check, use `node /app/scripts/healthcheck.mjs`; a dashboard HTTP check requires curl/wget, which this minimal image does not include.

The health endpoint is public, returns only `{"status":"ok"}`, and never creates a player. It checks server availability, not Google's external service.

Lobby updates use SSE at `/api/lobby/events`. Keep response buffering/caching disabled on this route and preserve normal proxy forwarding headers, including the original Host and `X-Forwarded-Proto`. The app sends live heartbeats and `X-Accel-Buffering: no`. No WebSocket service or separate realtime server is needed.

## Deployment behavior

Use a single server process and a single replica. Room state, games, presence and sign-out revocations live in memory. A restart or deployment resets active games; a volume will not preserve them. Deploy when neither player is playing. Do not enable horizontal scaling or rely on rolling overlap to preserve a match: two containers have independent rooms.

Authentication cookies last up to 30 days and survive restarts if the secret remains the same. In-memory sign-out revocations reset with the process; rotate `NUXT_APP_SECRET` to invalidate all old cookies when necessary. Static artwork and manual PDFs remain public assets; personal lobby/game state requires authentication.

## After deployment

1. Confirm the container is healthy and `https://YOUR-HOST/api/health` returns `{"status":"ok"}`.
2. Open the home page: it should redirect to Google sign-in. Unauthenticated `/api/lobby` and `/api/lobby/events` should return 401.
3. Sign in as each account on separate devices. Verify Hamza and Chaewon appear, presence updates live, and a game starts.
4. Sign out on one device; its live connection must close. An unrelated Google account must be denied.
5. Test the manual links, phone audio after a tap, and Add to Home Screen from Safari on the final HTTPS domain.

Real Google login can only be verified after configuring your OAuth client and deployed hostname.

References: [Coolify Dockerfile deployments](https://coolify.io/docs/applications/builds/dockerfile), [Coolify health checks](https://coolify.io/docs/applications/configuration/health-checks).
