# 둘이서

A personal, two-player game hub built as **one Nuxt application** with Vue, TypeScript, Pinia, and Tailwind CSS. The selected style is the dark arcade theme. The home shows the logo, Hamza and Chaewon’s live player icons, game boxes, and Add to Home Screen. Defusal Protocol, Dual Pac-Man and Battleship are playable in solo testing and two-player co-op.

## Production deployment

Use the included multi-stage Dockerfile on Coolify. See [DEPLOYMENT.md](DEPLOYMENT.md) for the exact application settings, runtime secrets, Google callback, health checks and post-deployment checks. Run one instance; redeployments reset active games.

## Local test login

With `npm run dev`, the login page offers **Play as Hamza** and **Play as Chaewon**. No Google credentials are needed for these local test sessions. Use separate browser profiles or an incognito window for two players; tabs in one profile share an identity. Sign out to switch players.

The test-login handler is registered only in Nitro development mode and is absent from production builds. Production also rejects development identities. The development server is accessible on your LAN, so anyone who can reach that development server can use these test buttons; run the production image on Coolify.

## Set up Google sign-in

1. In [Google Auth Platform](https://console.cloud.google.com/auth/overview), create/select a project and configure the app’s branding and audience. While the app is in Testing, add both allowed addresses as test users.
2. Create an OAuth client of type **Web application**. Register `http://localhost:3000/auth/google` as an authorized redirect URI for laptop development. For phone access, use a stable HTTPS domain or tunnel and register `https://YOUR-HOST/auth/google` instead. A phone cannot use the laptop’s `localhost`, and Google does not accept a normal LAN HTTP IP callback.
3. Copy `.env.example` to `.env`. Fill in the client ID, client secret, and the exact callback URL. Generate `NUXT_APP_SECRET` locally with `openssl rand -base64 32`. Keep these values private; never commit `.env` or paste secrets into chat.
4. Restart `npm run dev`, open the same configured host, and choose **Continue with Google**. Hamza and Chaewon sign in with their respective allowed accounts. Everyone else is denied by the server, independently of Google’s Testing audience.

For deployment, set the same environment variables on the server; production does not load `.env` automatically. Keep `NUXT_APP_SECRET` stable across restarts. Login lasts up to 30 days, subject to browser cookie retention. Sign-out revocation is in memory in this single-process app; rotating the secret invalidates all cookies if needed. No Google access/refresh tokens are retained in the session.

Production remains locked until credentials are configured. Validate the real Google redirect and both accounts after setup; automated tests cover application access rules without contacting Google. Reference: [Nuxt Auth Utils configuration](https://nuxt.com/modules/auth-utils).

## Run on your laptop

Use Node.js 24.15+ (or 22.22.3+) and npm.

```sh
npm install
npm run dev
```

Open **http://localhost:3000/** for the selected home. Sign in with an allowed Google account to enter the shared room as **Hamza** or **Chaewon**. The first sign-in requires Google OAuth setup below; there is no anonymous bypass. Devices remember sign-in for up to 30 days. Earlier design explorations remain available at `/examples`:

- `/examples/arcade` — charcoal, lime, playful shapes.
- `/examples/console` — light surfaces, blue accents, crisp panels.
- `/examples/terminal` — dark industrial panels, amber accents, monospace type.
- `/` — the selected, simplified arcade home.

All three full-page examples use the same live lobby and preserve your session when switching designs. Upcoming game cards are explicitly unavailable. There are no simulated players.

## Play Defusal Protocol

1. Open the home and choose **Defusal Protocol**. Your player box lights up automatically.
2. Tap **Arm bomb**. There is one game configuration, with no levels. In solo mode, no second player or ready confirmation is required.
3. Tap a panel to operate it. **Manual** opens the case-file card in solo mode; open or download the PDF from there. The timer keeps running.
4. Solve all panels before time runs out. The third strike ends the bomb. Results offer **New bomb**, **Retry same bomb**, and **Lobby**.

For two-player co-op, open the same website on both devices before arming. Both mark themselves ready in Game settings. The host becomes the defuser; the other player sees only the expert manual and shared status. Use an existing voice call or speak in person. Roles remain fixed during a match, even if lobby hosting transfers after a disconnect.

The single game configuration has eight panels, twelve minutes, three strikes, six-wire and six-glyph puzzles, five-round memory registers, linked outputs, and up to four silent movement/retune events. There is no difficulty selection or progression. The legacy stage value remains internal for protocol compatibility. Every panel has a stable ID.

The manual is a seven-page fictional federal dossier at `/manuals/defusal-field-manual.pdf`, available before arming and from the expert/solo views. It uses formal prose, numbered clauses and cross-referenced definitions instead of the old quick-reference tabs. It opens separately for phone-native PDF viewing, zooming and downloading. The glyph exhibit appears in an appendix. A complete Korean edition is available at `/manuals/defusal-field-manual-ko.pdf`; both editions preserve clause numbers and page references, and the Korean symbol exhibit includes the English names used in the game. Choose English or 한국어 on the manual card, or open either edition from the pre-game briefing. There are no hidden solutions in the PDF.

To regenerate it, run `python3 scripts/build-defusal-manual.py` with ReportLab and DejaVu Sans installed. The builder writes `output/pdf/defusal-field-manual.pdf` and the identical deployed copy in `public/manuals/`. Python is an authoring tool only; the app remains a single Nuxt application. The Korean companion is generated with `python3 scripts/build-defusal-manual-ko.py`, using ReportLab, fontTools, Noto Serif CJK and DejaVu Sans. It embeds subset Korean fonts for portable viewing. Keep both document editions and `server/utils/bomb.ts` in sync.

Panel changes are queued internally and apply after a committed action, never on a wall-clock tick alone. No advance banner or shift/retune event-log hints are shown. The currently operated panel is excluded from retuning. Solved panels and sequence progress survive movement. Stale panel revisions are rejected without a strike.

An original Web Audio soundtrack adds low suspense music and ticking that speeds up with 60, 30 and 10 seconds left. Tap once on the bomb screen to unlock phone audio; the speaker button enables/mutes it and remembers your mute preference. Audio stops when the game ends, the page is hidden, or you leave. It uses no downloaded audio assets.

Replays preserve the seed, device clues, and initial puzzle configuration while issuing a new match ID. Results expose the seed; active expert views never receive it, the bomb layout, device clues, or private memory questions.

## Play Battleship

Choose **Battleship**, then start the game. With two connected players this is a private head-to-head battle; alone, you face Captain Nemo. Place five ships (lengths 5, 4, 3, 3 and 2) on a 10×10 sea. Choose a ship and tap its stern location, rotate it, or shuffle the fleet. Ships may touch but cannot overlap. Tap **Start** beside Exit to lock the fleet. Both players deploy independently.

Once both fleets are deployed, players alternate one shot each, including after hits. Tap an enemy square to fire immediately. Misses shade the entire square. Hits burn, misses splash, and sunk ships become visible wrecks. Sink all five ships to win. Portrait phones switch between enemy waters and your own fleet; landscape and larger screens show both. Boards fit the available viewport against a dark background. Enemy positions stay server-side until sunk or the battle ends. The solo opponent hunts from public shot results without inspecting hidden ships.

Disconnects pause firing until the player reconnects. Deliberately leaving ends the battle for both players. Finished battles support rematches and a return to the shared lobby. Animations respect reduced-motion settings. Game state remains in memory, like the other games.

## Play Dual Pac-Man

Choose **Dual Pac-Man** on the home, then **Start game**. For co-op, open the website on both devices first and mark both ready. Solo testing uses one character.

Clear the original maze together with three shared lives. Player 1 is yellow and player 2 is cyan; each character also displays its number. Swipe on the maze or tap the direction pad. Desktop players can use arrow keys or WASD. A direction stays buffered until the next legal turn, and movement continues until a wall.

Pellets score 10 points, power pellets 50, and ghosts 200. Power pellets protect both players for eight seconds. Losing a life resets positions with a short countdown but keeps collected pellets and score. Clear every pellet to win; lose all three lives to end the round. Results offer another round or a return to the existing lobby.

The game pauses if a participant disconnects and resumes when that session reconnects. If someone leaves the room, the remaining player can return to the lobby and start a solo round. Players join before a round, not during it.

## Open on your phone over the hotspot

The dev script already binds to **0.0.0.0:3000**. Keep it running, then open a second laptop terminal:

```sh
npm run phone
```

This prints addresses such as `http://YOUR_LAPTOP_IP:3000/examples`. Open the address associated with the laptop's hotspot/Wi-Fi adapter in your phone browser. The phone can be the device supplying the hotspot; `localhost` on the phone refers to the phone itself, so use the laptop address.

If the page cannot be reached, check that the laptop is still connected to the hotspot and its firewall permits inbound TCP port 3000 on that network. Some hotspots isolate clients. No router port forwarding is required for devices on this local network. The development server is for local preview.

To exercise multiplayer, simply open the same website on both devices. Two tabs in the same browser share the session cookie and count as **one player**; sign in with the other allowed Google account for a second participant. Another browser signed into the same account remains the same player.

The manifest and Home Screen icons are included. HTTPS is required for full PWA capabilities outside localhost; the LAN HTTP preview is intended for layout and lobby testing. Offline support/service-worker updates are a later step.

## Architecture

```text
app/                  Vue screens, reusable UI, local Pinia state
  pages/examples/     Visual chooser and the three full-page directions
server/api/lobby/     Automatic entry/actions, session restore, live event stream
server/utils/rooms.ts Single shared room, automatic seats, validation
server/utils/bomb.ts  Seeded puzzle generation, timer, validation, mutations
server/utils/pacman.ts Maze simulation, direction validation, collisions, scoring
shared/               Game catalog and shared message/view types
public/               Manifest, SVG artwork/icon, PNG Home Screen icons
tests/                Multiplayer domain tests
```

One running Nuxt server owns temporary rooms in memory. HTTP POST requests submit actions; **Server-Sent Events (SSE)** broadcast authorized state snapshots to each player. This uses Nitro's standard event-stream support without enabling its experimental WebSocket feature. Pinia reflects the server's view and holds local UI state. The UI does not decide membership or permissions.

Dual Pac-Man also uses the existing transport. The server advances a shared simulation every 160 ms, broadcasts changed snapshots, and receives sequenced direction intents through POST. Client input is coalesced while a request is in flight. Ghosts move more slowly than players. Repeated subscribers cannot accelerate the simulation. There is no client prediction; responsiveness depends on network latency.

The site has one shared room with fixed account seats: Hamza is seat 1 and Chaewon is seat 2. Google OAuth uses Nuxt Auth Utils and sealed HttpOnly sessions. Only verified `hamzadellam@gmail.com` and `chaewon.lee.19@gmail.com` profiles are allowed; Google subject IDs bind accounts to players, and server-assigned names override Google profile names. Every lobby read, action and SSE connection checks authentication and seat ownership. Live streams stop when the login expires or is signed out. The allowlist is server-only in `server/utils/allowed-players.ts`. No database is required. Room tokens never appear in snapshots.

This is convenience access for a personal site, not authentication: anyone who can reach the website can claim an available seat. Before public hosting, add a separate one-time device sign-in or private network access if access must stay limited to the two of you.

Rooms hold exactly two players at most. **Temporary solo testing is enabled:** one connected host can select and play either available game. The shared `MIN_PLAYERS_TO_SELECT` setting in `shared/games.ts` controls eligibility in both the client and server. Mind Meld and Signal Lost remain unavailable.

The server owns the match deadline, strikes, puzzle progress, role permissions, and outcome. Each request includes a match ID, panel revision, and action ID to reject stale input and deduplicate retries. Bomb SSE snapshots synchronize clients every second; maze updates are broadcast at each simulation step. The displayed clock uses the authoritative deadline and server-clock offset; returning to the foreground also refreshes the snapshot. Bomb matches keep running during disconnects or app switching; maze matches pause when a participant disconnects.

Multiple event streams from one session still represent one player. Disconnects clear readiness and transfer host to a connected participant; short reconnects restore identity. Disconnected seats are reserved for 45 seconds. Only the assigned account can occupy each seat. Another device signed into the same account resumes that player. Expired disconnected seats can be recreated, cancelling the old match when necessary. When both seats are occupied or a solo round is in progress, newcomers wait and retry automatically every five seconds.

Abandoned rooms expire after an hour. **A server restart discards the room and matches**, and open clients automatically enter a fresh shared room. The persistent cookie does not persist game state. Run a single server process; independent instances do not share RAM.

## Check and build

```sh
npm test
npm run typecheck
npm run build
npm run preview
```

The domain tests can run before installing dependencies on Node 22.15:

```sh
node --experimental-strip-types tests/lobby.test.ts
node --experimental-strip-types tests/bomb.test.ts
```

Tests cover automatic seating, remembered sessions, capacity, reconnect grace, safe seat replacement, server restart recovery, solo/co-op start, role redaction, timer/strike failure, dependencies, memory resets, safe mutations, stale/duplicate actions, deterministic retries, and solvability of 200 generated level-10 bombs and rejection of retired levels. Maze tests cover reachable pellets, per-player movement and buffered turns, collisions, power pellets, scoring, win/loss, stale input, disconnect pause, and shared room flow. An HTTP integration test runs both games through the real H3 handlers in process without opening a listening socket. The production build and Nuxt typecheck are also checked. Dual Pac-Man has also been checked in the local browser at desktop and phone viewport sizes; actual two-phone hotspot play remains to be tested. The local Node 22.15 runtime produces a Nuxt compatibility warning; Nuxt currently requests Node 22.21+, 24.11+, or 26+.

## Design and next decisions

The dark arcade direction is selected. The home has no hero, taglines, information block, game descriptions, or design-picker navigation. Two side-by-side player boxes brighten when connected and gray out while waiting; game settings open from the selected game. The two unused themes remain as earlier design references.

The app is named `둘이서`. See [NOTES.md](NOTES.md) for the requirements, current single-configuration decision, and earlier design notes.

### Room chat

The floating chat button is available in the lobby and during games. Messages are delivered over the existing authenticated SSE room connection, with an unread badge and English/Korean controls. The server assigns sender names and keeps the latest 50 messages (500 characters each) in memory. Messages disappear when the room expires or the server restarts; no database is used.
