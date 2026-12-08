# Web Games — Brainstorm & Requirements

> **Current decision (2026-12-06):** Defusal Protocol is level 10 only. Earlier references below to difficulty selection or progression are historical proposals and are superseded. The expert manual is now a downloadable seven-page PDF dossier, not an inline quick-reference interface.

Status: working requirements, updated December 6, 2026. Defusal Protocol and Dual Pac-Man are implemented. The current personal-room design below supersedes earlier password-protected lobby decisions recorded in the implementation history.

## 1. Confirmed direction

- Build a mobile-first website using Vue.js.
- The website hosts multiple games, starting with a cooperative bomb-defusal game inspired by the communication and reasoning premise of *Keep Talking and Nobody Explodes*.
- Opening the website automatically enters one shared two-person room **before choosing a game**. Google sign-in is required once per remembered device. No create/join buttons, room codes, or room passwords.
- The first page shows **Hamza | Chaewon** user icons. A connected player’s box is highlighted; an absent player’s box is gray and says Waiting. Solo testing remains enabled, so game selection currently works with one player.
- Game selection becomes available once enough players have joined the lobby.
- In the bomb game, one player is the defuser; other players consult a separate expert manual and communicate instructions.
- Puzzle positions and attributes randomize for each new bomb.
- Later stages may change positions or attributes during play, with clear advance signals.
- The bomb game uses only level 10: Final protocol, with eight panels, a twelve-minute clock and a three-strike limit.
- Game state does not need to be saved across uses; persistent match storage is unnecessary for the initial scope.
- Prefer one integrated application/framework and codebase rather than separately maintained frontend and backend applications.
- Selected stack: Nuxt with TypeScript and Tailwind CSS, keeping Vue screens and server handlers in the same project.
- Selected visual style: the first theme, dark arcade with charcoal surfaces and lime accents. The home is a private utility for two players: logo, game boxes, waiting/player status, and Add to Home Screen. Remove promotional phrases and information blocks.

Everything labeled “proposed” below is a starting point for discussion.

## 2. Platform flow: lobby first, game second

Proposed flow:

`Open home → Google sign-in → fixed Hamza / Chaewon seats → game selection → game setup → match → results → same shared room`

The home and lobby share one responsive screen: game cards remain visible while the browser automatically connects. A player must belong to a lobby to select or launch a game.

### Home and lobby requirements

- Assign Hamza to seat 1 and Chaewon to seat 2 using verified Google accounts; multiple devices for one account count as one player.
- Show two compact player boxes above the games. Mark the current browser with “You” and the other connected participant with “Connected”.
- Remember the browser with a persistent HttpOnly cookie; repeated tabs/refreshes do not consume additional seats.
- Reserve disconnected seats for 45 seconds. New-device reclamation issues a fresh identity and cancels any previous match; reconnecting the original session preserves its role.
- Full-room and active-game waits retry automatically; no join form or reload is required. Server restarts recover into a fresh shared room.
- Before the minimum player count is reached, game buttons are gray and noninteractive; show “Waiting for player” as visible text, not just a color cue.
- Standard play uses **2 connected players**, with a temporary one-player testing exception. Future games declare their own minimum and maximum player counts.
- Once 2 players are connected, eligible game buttons become available. A game requiring more players stays disabled and explains its requirement.
- Proposed selection authority: the host selects the game; other players see the selection update immediately. Decide later whether to use voting instead.
- Selecting a game opens its setup inside the existing lobby; players do not need to join another room.
- Show unavailable future games as “Coming soon”; do not make a playable-looking button lead to an empty screen.
- If a player leaves and the count drops below a game's minimum before launch, disable its selection/start controls again.
- Show connection failures or occupied seats with concise waiting/reconnection messages.
- Returning from results preserves the lobby and its players, allowing another game or difficulty to be selected.

### Proposed lobby behavior

- Exactly 2 players for the bomb game: 1 defuser and 1 expert. Enforce a two-player room capacity.
- The host chooses the game, stage, and mode. Each player selects or accepts a role and marks themselves ready.
- Start requires enough connected players, valid roles, and everyone ready. Changing the game, stage, or roles resets ready status.
- The host may also be the defuser; hosting is independent of the gameplay role.
- Rejoining players recover their own session and role rather than creating duplicate participants.
- Host departure triggers a clearly announced host transfer to a connected participant. An empty lobby eventually expires.
- Late arrivals wait for the next match; they do not silently change a running match's roles or rules.
- The personal room has no authentication gate. Anyone able to reach the website can claim an available seat. Public hosting may later add one-time device sign-in or private network access. Keep session tokens private and validate all game actions on the server.

## 3. Bomb-game concept and experience

Working title: **Defusal Protocol** (placeholder).

The defuser sees a timed device containing several puzzle modules. Experts see a searchable manual containing rules and reference tables, without seeing the defuser's bomb screen. Players exchange observations, identify the applicable rules, and complete every required module before the timer expires or the strike limit is reached.

Use original module designs, wording, visuals, sounds, and manual content. The reference game establishes the broad inspiration; this project needs its own identity.

### Core loop

1. Select the bomb game from an eligible shared lobby.
2. Choose a stage, assign roles, and ready up.
3. Give everyone a short briefing: objective, controls, strike limit, and any mutation rules.
4. Start the authoritative timer after all required clients have loaded.
5. Defuser describes a module and relevant device attributes; experts locate and interpret its rules.
6. Defuser submits actions. Correct actions advance or solve the module; incorrect committed actions produce a strike.
7. Announced events may move eligible modules or change permitted attributes in later stages.
8. Win when every required module is solved. Lose when time reaches zero or the strike limit is reached.
9. Show results, then offer retry, another stage, or return to lobby.

Opening a module, browsing the manual, and inspecting clues must never count as a mistake. Rules specify exactly which interactions commit an answer.

### Communication and roles

- Proposed first release: players speak in person or use their existing voice call; built-in voice is a later option.
- The expert view opens only the assigned manual and permitted shared status, not the live bomb layout or solution state.
- Multiple experts can navigate the manual independently.
- Keep timer, strike count, connection status, and result messages consistent across participants.
- Practice mode may allow viewing both bomb and manual, pausing, and hints. Keep its results separate from standard timed play.
- Role separation supports the intended experience; preventing players from sharing their screens outside the app is out of scope.

## 4. Mobile layout and interaction

- Design portrait-first, usable from a 360 CSS-pixel-wide viewport; support landscape and larger screens too.
- Show a compact bomb overview with module tiles. Tapping a tile opens a focused, readable module view.
- Keep timer, strikes, module identity, and a return-to-overview control visible during module play.
- Proposed starting layout: a 2-column overview with scrolling when needed. Verify readability before fixing the final grid size.
- Give each module a persistent identifier such as `A7` plus a symbol. Position alone must never be its identity.
- Provide module state cues: untouched, in progress, solved, and temporarily locked by an announced event.
- Use large touch targets, ideally at least 44 × 44 CSS pixels, with space between dangerous actions.
- Prefer taps and discrete controls. Where dragging is useful, provide a tap-based alternative.
- Never require hover, right-click, precise swipes, rapid tapping, or simultaneous multi-touch.
- Pair color with labels, symbols, or patterns. Pair important sounds with visible cues.
- Honor reduced-motion preferences; make alarm volume and effects adjustable.
- Keep manual search, section navigation, and reference tables readable on another phone.
- Standard matches continue while a player switches tabs; explain this before starting. Practice mode can pause.

### Proposed phone-first visual design

- Design and review the smallest supported phone layout first, then adapt it for tablets and desktop. Keep the primary experience comfortable in portrait without requiring rotation.
- Use one shared visual system across games: spacing, typography, buttons, dialogs, player status, and connection feedback. Let individual games have distinct artwork and atmosphere.
- Home: retain the logo, a compact waiting/player-status control, game boxes, and Add to Home Screen. Tapping the status opens password-protected create/join and room controls in a dialog. Keep setup details and player readiness out of the default home view.
- Bomb game: compact timer/strike header, module overview, and a focused module screen. Keep ordinary puzzle interaction within the visible area; allow intentional scrolling for the overview and manual.
- Target 48 CSS-pixel primary touch controls, readable default text, strong contrast, and clear pressed/disabled/selected feedback. Preserve browser zoom and larger-text usability.
- Use scalable SVG artwork for symbols, wires, and diagrams, with HTML/CSS controls for interaction. Introduce canvas only for games that benefit from continuous scene rendering.
- Handle display cutouts and the home indicator with safe-area spacing; verify browser toolbars and the on-screen keyboard do not hide controls. CSS provides these device insets through [safe-area environment variables](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/env).
- Load game code on demand; preload the selected game's assets before ready/start. Favor lightweight effects and verify smooth interaction on a midrange phone.
- Verify on real iPhones in Safari and Home Screen mode, plus Android Chrome. Include a small phone, larger text, keyboard-open lobby forms, rotation, lock/unlock, and switching to a voice-call app.

### Proposed installable PWA experience

- The term is **Progressive Web App (PWA)**; the app-style launch behavior is **standalone display mode**. A PWA supports installation and app behavior; its phone layout still requires deliberate design.
- Install the entire games platform under one name and icon, opening the home/lobby entry point rather than a particular match.
- Serve over HTTPS and provide a web app manifest with a stable identity, name, launch URL, scope, theme/background colors, and app icons. Use `display: standalone` for an app-style window; see [MDN's standalone guide](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/How_to/Create_a_standalone_app).
- Include an iPhone Home Screen icon and suitable manifest icons for other supported devices.
- Offer a dismissible “Add to Home Screen” help panel outside active play. On current iPhone Safari, guide users through Share → Add to Home Screen → Open as Web App → Add; labels may differ on older iOS versions. See [Apple's instructions](https://support.apple.com/en-az/guide/iphone/iphea86e5236/26/ios/26).
- Do not rely on an automatic install popup on iPhone: the `beforeinstallprompt` mechanism is unsupported on iOS. Use guided instructions there and a native browser installation prompt only where supported; see [MDN's installation guide](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable).
- Installation is optional; the same lobby and games must work through a normal browser link.
- Proposed service worker: cache public app assets and the matching manual for faster repeat loading and offline reference. Live rooms and multiplayer matches still require a connection; never present cached room state as live.
- Download updates without interrupting play; activate a new version between matches and check client/server/manual compatibility before starting.
- Resynchronize from the server when the app returns to the foreground. Background browser timers can be throttled, so derive the countdown from the authoritative match deadline rather than counting local timer ticks; see [MDN's background behavior notes](https://developer.mozilla.org/en-US/docs/Web/API/Page_Visibility_API#policies_in_place_to_aid_background_page_performance).
- PWA acceptance: install from an iPhone, launch from its icon, use the protected lobby, finish a match, background/restore the app, and return to the same lobby without controls being obscured or game state diverging.

## 5. Puzzle system and candidate modules

Each puzzle family should support multiple rule variants, visible attribute combinations, and difficulty parameters. Complexity should come from reasoning and communication, rather than tiny controls or obscure wording.

| Candidate | Defuser sees / does | Expert reasoning | Harder variants |
| --- | --- | --- | --- |
| Signal wires | Identify and cut labeled wires | Conditional rules using order, markings, and device metadata | Ordered cuts; changing signal states; dependencies on another module |
| Glyph console | Describe symbols and enter an order | Find the correct symbol family and precedence rules | Rotations, distractors, multiple intersecting rules |
| Memory register | Read a display and press numbered positions | Track prior answers and apply history-dependent rules | Longer sequences; distinguish position from label; conditional recall |
| Routing grid | Route a signal through a small grid | Identify the grid variant and legal path constraints | One-way paths, parity requirements, controlled rerouting events |
| Frequency tuner | Observe pulses and choose a frequency | Decode a short repeating pattern | Multiple channels, interference clues, chained decoding |
| Logic switches | Set several labeled switches | Satisfy a compact set of logical conditions | Exclusive choices, counts, dependencies on device metadata |
| Cipher dial | Rotate characters or symbols into a code | Apply a supplied key and transformation rules | Multi-step keys and keys derived from another module |
| Sequence relay | Enter a sequence received in steps | Transform inputs using a rule table | Rule changes announced between rounds; longer sequences |
| Checksum panel | Enter a derived verification code | Combine observable values and solved-module outputs | More inputs and conditional operators, with bounded mental arithmetic |

These are candidates, not a commitment to build all nine immediately. Proposed first playable slice: signal wires, glyph console, and memory register.

### Shared device attributes

Proposed observable metadata: serial identifier, battery count, connector types, indicator labels, and a device symbol. Modules may reference these values through the manual.

- Attributes required for a rule must be inspectable and describable without leaving the bomb session.
- Avoid relying on color names, ambiguous fonts, or symbols that become indistinguishable at phone size.
- Cross-module clues must refer to persistent identifiers and explicitly named outputs.
- Start with independent modules; introduce dependencies only after players learn the individual rules.

## 6. Randomization, changes, and fairness

### Per-bomb variation

- Generate module selection, starting positions, allowed rule variants, device metadata, symbols, labels, and answer sequences from a seed.
- Stage constraints determine the permitted families and complexity; randomization must stay within them.
- A seed plus a rules/content version must reproduce the same starting bomb for debugging and challenge replays.
- A retry can use the same seed; a new-bomb action generates another seed. Clearly distinguish the two.

### During-play changes

- Keep stages 1–4 spatially stable. Introduce movement gradually from stage 5 as proposed below.
- Show an advance warning and affected module IDs before a change. Initial proposed warning duration: 5 seconds, subject to playtesting.
- Apply position changes only at a safe input boundary. Never move a target under a finger, mid-drag, or during an answer submission.
- An open module stays attached to its persistent identity when its overview position changes.
- Preserve progress and solved status when moving modules. Solved modules remain solved.
- Attribute changes occur only for modules designed to support them, with explicit manual rules defining what is preserved and what resets.
- Do not silently change a clue after a player has committed the answer it governs. If a sequence must restart, announce that rule and show the reset.
- Keep a short visible event history so the team can recover context after a change or reconnection.
- Cap mutation frequency and avoid overlapping changes. Exact intervals require playtesting.

### Solvability requirements

- Every generated bomb has at least one valid solution under its manual version and stage rules.
- Dependency graphs must not contain impossible cycles or require information that players cannot access.
- Later changes must preserve a valid route to completion and respect time, strikes, and module state.
- Never require remembering a transient clue unless memory is an explicit part of that module's rules.
- Experts receive the matching manual version; avoid invisible changes to rules between sessions.
- Build generator validation and reproducible failing seeds into development. Randomness should produce variation, not accidental impossibility.

## 7. Earlier ten-stage proposal (superseded by level 10 only)

Proposed starting balance: the **third strike ends the match** in standard mode. Times below are tuning hypotheses, not final balance. Increase reasoning depth before tightening time limits.

| Stage | Theme | Modules | Starting timer | New demand |
| --- | --- | --- | --- | --- |
| 1 | First contact | 2 | 5 min | Guided introduction; independent modules; stable layout; direct rules |
| 2 | Describe precisely | 3 | 6 min | More visual variants; accurate labels and symbol descriptions |
| 3 | Read the conditions | 3 | 6 min | Device metadata changes which manual rule applies |
| 4 | Hold the sequence | 4 | 7 min | Memory module and multi-step submissions; layout stays stable |
| 5 | Shifting panels | 4 | 7 min | One announced position reshuffle at a safe boundary |
| 6 | Shared evidence | 5 | 8 min | One explicit dependency between modules; announced position changes |
| 7 | Updated signals | 5 | 8 min | One mutation-capable family; distinguish stable and changeable attributes |
| 8 | Chain reaction | 6 | 9 min | Several bounded dependencies and longer conditional rules |
| 9 | Parallel pressure | 7 | 10 min | Coordinate multiple unresolved modules; bounded changes; mixed advanced variants |
| 10 | Final protocol | 8 | 12 min | Combine advanced rules, memory, dependencies, and announced changes |

- Each stage introduces a teachable idea before combining it with others.
- More modules may earn more time; difficulty should still rise through complexity and coordination.
- Do not assume a team has multiple experts: every standard stage must be feasible with 1 defuser and 1 expert.
- Proposed progression: unlock the next stage after a win, with all stages available in practice mode.
- Keep a short stage briefing describing newly introduced rules.
- Playtest completion rates, time spent finding rules, strike causes, and communication bottlenecks before locking balance.

## 8. Match lifecycle and results

- States: lobby waiting → game selected → setup/ready → loading → countdown → active → won/lost → results.
- Prevent duplicate starts, duplicate actions from retries, and submissions after the match has ended.
- The server decides action ordering. On a submission/timer boundary, accept only actions received before expiry.
- Proposed disconnect policy: standard-match time keeps running, show a connection warning, and permit reconnection. Make this policy visible before launch; practice can pause.
- On reconnect, restore the authoritative timer, strikes, role, module states, and event history.
- End the match once, and immediately communicate the same outcome to all players.
- Results include stage, outcome, elapsed/remaining time, strikes, solved modules, and seed/rules version for replay.
- Optional later debrief: explain mistakes and the relevant manual rules after the match ends.
- Avoid adding leaderboards until seeded fairness and reconnect behavior are defined.

## 9. Proposed technical direction

- Selected framework: Nuxt (Vue) + TypeScript + Tailwind CSS + Pinia, with the PWA experience added to the same project. Nuxt integrates Vue screens and server handlers.
- Shared platform shell: home, room access, lobby roster, game selection, ready state, connection status, and results navigation.
- A game registry declares each game's ID, title, description, availability, player limits, setup screen, play screen, and results behavior. Add games without hardcoding bomb-specific assumptions into the lobby.
- Each game owns its rules and gameplay state; shared room membership persists across games.
- Possible routes: `/` for home/create/join, `/lobby/:roomCode` for the shared lobby, `/lobby/:roomCode/setup/:gameId` for setup, and `/match/:matchId` for the role-appropriate game view.
- Proposed multiplayer architecture: authoritative room/match handlers inside the same Nuxt application, with realtime connections and in-memory state. Deploy as one long-running server process initially. No database is required for this option; avoid static-only hosting or independent serverless instances for process-local match state.
- The server owns room access, role assignment, selected game, readiness, seed, timer, mutations, action validation, and results. Clients render state and request actions.
- Send each role only the information it needs. Keep solutions and the full authoritative bomb state off expert clients.
- Separate deterministic puzzle generation/rule evaluation from Vue components, animations, and networking.
- Use a common module contract: generate, validate, describe visible state, apply action, report progress/solved status, and serialize permitted state.
- Validate room access on every protected operation; a room code or frontend route alone grants no access.
- Define reconnect tokens, room expiry, password hashing, attempt limits, and session handling before deploying multiplayer.
- Version the manual and puzzle rules together. Persist local preferences; defer accounts and long-term progression storage until their scope is agreed.

### State, synchronization, and storage

- **Pinia:** holds each browser's local UI state and the server-approved view of its lobby/match. It shares state between Vue components inside that app; it does not automatically synchronize different phones. See [Pinia's introduction](https://pinia.vuejs.org/introduction).
- **Realtime connection:** the initial lobby uses HTTP actions and Server-Sent Events (SSE) to broadcast authorized state snapshots. This lives inside Nuxt and avoids enabling the experimental Nitro v2 WebSocket integration. Revisit WebSockets if future gameplay needs them; room rules and message types remain separate from the transport.
- **Server RAM:** temporarily stores room membership, password hashes, reconnect sessions, selected game, readiness, and authoritative match state. Expire empty/abandoned rooms and discard completed matches when no longer needed.
- **Database:** omit initially. Add persistent/shared storage only if later requirements include restart recovery, durable progression/history, or coordination across multiple backend instances.
- Example: a player presses Ready → the client sends a command → the server checks membership and updates the room → connected players receive the permitted update → each client updates its Pinia store and UI.
- Keep purely local details, such as the currently open module or manual section, in the frontend. Validate shared gameplay outcomes on the server; a reusable TypeScript rules package can also support local previews and practice.
- A browser refresh or brief disconnect can recover while its room and reconnect session remain in server memory. A server restart/deployment loses active rooms and matches; communicate this tradeoff and start with one backend instance.
- Peer-to-peer game logic is possible using WebRTC, but requires connection setup/signaling and may require relay infrastructure. A host phone also becomes responsible for session continuity. Keep this as an alternative rather than the initial recommendation; see [WebRTC connection setup](https://webrtc.org/getting-started/peer-connections).

### Integrated and managed architecture options

- **Nuxt with integrated server handlers — leading recommendation:** one TypeScript project, shared rule types, one server deployment, and temporary rooms in RAM. We still implement room synchronization, validation, and reconnection. See [Nuxt server directory](https://nuxt.com/docs/4.x/directory-structure/server) and [server deployment](https://nuxt.com/docs/4.x/getting-started/deployment).
- **Vue/Nuxt + Convex — managed synchronization alternative:** TypeScript functions and reactive queries reduce custom synchronization work, but introduce a managed backend/database and separate service deployment. Session data can be deleted after use. The documented Nuxt integration is community-maintained. See [Convex Nuxt quickstart](https://docs.convex.dev/quickstart/nuxt) and [realtime model](https://www.convex.dev/realtime).
- **Vue/Nuxt + Cloudflare Durable Objects / PartyServer — managed room alternative:** model each lobby as a room with authoritative TypeScript logic and WebSockets. Useful for scaling room-based games, but adds Cloudflare-specific bindings and deployment concepts. Temporary session snapshots are needed for continuity through object hibernation/restarts; delete them when the session expires. See [PartyServer](https://github.com/cloudflare/partykit/blob/main/packages/partyserver/README.md) and [Durable Object lifecycle](https://developers.cloudflare.com/durable-objects/concepts/durable-object-lifecycle/).
- The integrated Nuxt option is now selected. Managed alternatives are retained here as reference, not planned dependencies.

## 10. Delivery sequence

1. **Shared lobby foundation:** mobile home, password-protected create/join, roster, disabled waiting-state game buttons, eligibility, host selection, and ready/start flow.
2. **Co-op vertical slice:** one bomb, one defuser, expert manual, three module families, authoritative timer/strikes, win/loss, and return to the same lobby.
3. **Procedural baseline:** seeded generation, variable placement/attributes, reproducible retries, and the first four stages.
4. **Advanced play:** safe announced movement, attribute mutations, dependencies, remaining puzzle families, and all 10 stages.
5. **Polish and expansion:** touch/accessibility refinement, reconnection testing, balance, practice mode, and a second playable game to verify the shared platform design.

The bomb game and Dual Pac-Man are implemented; the second game requirements are recorded in the follow-up below.

## 11. Acceptance criteria

- On a phone, opening the website automatically enters the same shared room as the second device. No form or password is shown.
- Browser refresh and multiple tabs preserve identity; a third session cannot occupy either connected seat.
- Player boxes highlight connected participants and gray out absent ones. Solo testing remains available.
- When enough players join, eligible game selection becomes available on all clients without a reload; dropping below the minimum disables starting again.
- Selecting a game preserves lobby membership; all players reach the same setup and agree on the selected game/stage.
- A match starts only once the player count, roles, and ready state are valid.
- The defuser and expert receive their respective views, and the correct matching manual is available.
- Standard play is usable in portrait orientation with touch controls, readable text, and no color-only critical clues.
- New bombs vary layout and attributes; the same seed and rules version reproduce the starting configuration.
- A known solution can complete generated bombs, and invalid dependency graphs are rejected before play.
- Mutations are announced, preserve identity/progress according to their rules, and cannot interrupt an active touch action.
- All clients agree on strikes, remaining time, mutation events, and the final outcome; reconnecting restores current state.
- Time expiry and the third strike end standard matches; solving all required modules before either condition wins.
- Only level 10 can be armed; lower levels are unavailable in both the interface and server.
- Players can finish, return to their existing lobby, and select another game or retry without rejoining.

## 12. Open design decisions

- Final platform/game names. The dark arcade visual direction is selected.
- Keep host-controlled game selection or let either of the two players choose?
- Should stages unlock within the current lobby session, or should all stages be available immediately? Persistent progression is outside the initial scope.
- Which three puzzle families make the most interesting first playable version?
- Should experts each have the full manual, or should a later optional mode split knowledge between experts?
- Is built-in voice/text chat needed, or are in-person/external calls sufficient for the first release?
- Hosting environment, backend preference, room retention, and supported browsers/devices.
- English-only first release or localized manual and UI from the start?
- Further games after Defusal Protocol and Dual Pac-Man.

## 13. First implementation slice — December 6, 2026

- Created the Nuxt application, Tailwind Vite integration, Pinia store, shared types/catalog, and integrated room handlers.
- `/examples` retains the earlier visual explorations. The user selected arcade, now applied to the simplified home at `/`. The home has no design-picker navigation.
- Common Room is a working platform name. All three directions share real room membership, not simulated players.
- Implemented password-protected create/join, invitation links, connected-player roster, host handover, ready controls, two-player selection gating, stage selection, room expiry, and session restoration while the server is alive.
- Added original code-native game artwork, touch-friendly dialogs/forms, safe-area spacing, a manifest, and Home Screen icons. Offline/service-worker behavior is not implemented yet.
- Bomb gameplay, defuser/expert role assignment, and starting a playable match are not implemented. The UI explicitly identifies the game as a preview; future game cards say Coming soon.
- Development is configured for `0.0.0.0:3000`. `npm run phone` prints the laptop's network addresses with `/examples` URLs for hotspot testing.
- Verification completed: 11 lobby domain tests, a TypeScript check of the room model/tests, Vue compiler syntax checks for 8 components/pages, and icon/JSON validation.
- Environment limitation: npm registry access and listening sockets are blocked in this session. Dependencies were not installed, and a complete Nuxt build, HTTP integration test, browser review, and actual phone access remain unverified. Run `npm install`, `npm run dev`, and `npm run phone` in the laptop terminal as described in README.md.

### Home simplification follow-up

- Removed the hero, promotional copy, info/help block, game descriptions/tags, decorative artwork phrases, and footer slogans.
- Moved room access, player roster/readiness, and game settings into dialogs. The home contains the logo, waiting/player status, game boxes, and Add to Home Screen.
- Reduced the server room capacity from four to two and updated the capacity regression test.
- Dependencies are now present. The production build, Nuxt typecheck, and lobby tests pass. Nuxt emits a Node version compatibility warning for the environment's Node 22.15. No browser is available for visual review.

### Temporary solo testing

- Permit game selection with one connected host while developing. Keep the two-player room capacity and host permissions.
- Share the eligibility threshold through `MIN_PLAYERS_TO_SELECT` in `shared/games.ts`, used by the client and server.
- Test game on the home creates a password-protected room and opens settings directly; an existing solo lobby can select the game immediately.
- This temporary testing exception supersedes the earlier two-player selection requirement. It unlocks existing game settings; bomb gameplay and the other games are still unimplemented.

### Playable bomb integration

- Defusal Protocol now runs at `/games/defusal`. Game settings arm the bomb and automatically take both participants to the game. Solo testing remains enabled, with an in-game manual; two-player play assigns the host as defuser and the guest as expert and requires both to be ready.
- Implemented four puzzle families: signal wires, glyph ordering, memory register, and logic switches. Each has a matching manual section, touch controls, rule variants, visible labels, and validated answers.
- All ten stage profiles now generate bombs with 2–8 modules and 5–12 minute limits. Later profiles introduce serial-dependent rules, longer sequences, linked solved-module outputs, announced movement, and untouched-wire retuning. Dependencies point only to prior module IDs, so no cycles are generated.
- Changes are announced five seconds ahead, then wait for a committed action boundary. The currently operated panel is excluded from retuning. Stable IDs, solved status, and accepted sequence progress survive movement.
- The server owns the deadline, three-strike limit, role assignment, module progress, mutations, and result. It rejects stale panel revisions and previous-match actions without strikes, and deduplicates action IDs. Expert snapshots exclude device clues, active seed, panel layout, and memory questions.
- Added win/loss results, same-seed retry, fresh-seed new bomb, in-memory reconnect restoration, and return to the existing lobby. Active matches continue while a device is backgrounded/disconnected. Late joiners wait until the current match ends.
- Verification includes 200 generated bombs solved independently from public manual rules, role/access tests, timer and strike boundaries, safe mutations, stale/duplicate submissions, memory reset, and a real-handler HTTP integration test. A browser is still unavailable for visual/device review.
- The other game cards remain Coming soon. Additional puzzle families, voice chat, offline practice, sound effects, and loading/countdown polish are outside this first playable slice.


### Dual Pac-Man integration

- Added a second playable card and `/games/dual-pacman`, using the existing room, password, host selection, readiness, and temporary solo mode. Both players join before starting. Choosing another game clears the previous result; only one game runs in a room.
- Cooperative maze chase: two separately controlled, numbered yellow/cyan characters; one shared score; three shared lives; three ghosts; and four power pellets. An original symmetric maze is checked for pellet reachability. Solo testing spawns one character.
- Clear all pellets to win. Regular pellets score 10, power pellets 50, and eating a ghost 200. Power applies to both players for eight seconds. A collision costs one team life, resets positions and starts a short countdown while preserving pellets and score. Zero lives ends the round.
- Phone layout has a compact score/lives display, full maze, swipe steering, and a large direction pad. Desktop supports arrow keys and WASD. Direction changes buffer until a legal turn. Color is supplemented by player numbers and names.
- The Nuxt server owns movement, collision checks (including crossed paths), ghosts, scoring, power duration, countdown, and results. Sequenced intents affect only the authenticated player's character. The existing HTTP/SSE transport advances one authoritative 160 ms simulation; ghost movement is slower. There is no database or separate service.
- Disconnections pause the simulation for all participants; reconnecting resumes the same round without a backlog. Explicit departure offers the remaining player a return to the lobby. Replay and game switching preserve the room. Multi-tab subscribers do not accelerate play.
- Domain tests cover connectivity, controls, duplicate/out-of-order and stale inputs, scoring, collision/life resets, power pellets, terminal outcomes, disconnects, and co-op/solo room transitions. Real-handler HTTP tests cover both games. Browser review covers starting a solo round, movement/scoring, results and phone layout. Real two-phone network latency and swipe feel still need device playtesting.
- This first version has one maze and one pace. Sound, additional maps/levels, competitive scoring and client interpolation are future options.


### Personal-room simplification

- Replaced create/join/password/invite dialogs with automatic entry and two side-by-side player boxes. Existing session cookies resume their seats; new sessions take Player 1 or Player 2. The live room stays in memory.
- Removed password/code entry from the API and server model, not just the UI. Cookie identities remain random, HttpOnly, SameSite=Lax, and persistent for 30 days. This identifies sessions but does not restrict who may initially access the website.
- Exactly two seats, stable numbering, host handover, readiness and all game permissions remain. Solo testing remains enabled as previously requested.
- Disconnections reserve a seat for 45 seconds. The same browser may reconnect; a new browser taking an expired seat receives a new identity and returns the room to setup. Waiting clients retry automatically every five seconds. Server restarts create a fresh shared room automatically.
- Updated room, game, and HTTP tests for automatic entry, token privacy, capacity, refresh identity, safe replacement, reconnection, and restart recovery. Browser checks cover automatic entry and the phone-sized player boxes.


### Physical bomb visual redesign

- Replaced dashboard-style module cards with an assembled bomb case, recessed panels, screws, a raised frame, a handle, status lamps, a serial sticker, and a battery pack. CSS creates a dim workshop backdrop, a workbench, and red alarm lighting.
- Added a seven-segment red timer as an instrument inside the case; inspection and expert views retain a separate live timer. Module previews show actual wire colors/counts, glyphs, memory labels, and switch targets.
- Landscape uses three columns and compact instrument previews; portrait uses two columns. Tapping a module opens larger, touch-friendly physical controls. Higher stages may scroll to accommodate extra modules.
- The expert manual is styled as a paper field guide. Original game rules, roles, server validation, timer, and safe mutation behavior remain in place.
- Checked landscape (844×390), portrait (390×844), module inspection, and the manual in the browser. Typecheck, gameplay tests, and production build are checked for regressions.


## PDF dossier and fixed difficulty (2026-12-06)

- Removed the difficulty picker and retired levels 1–9 from the generator. Lobby defaults and starts use level 10; forged lower-level requests are rejected. Solo tests and same-seed retries use the same maximum difficulty.
- Replaced inline manual tabs with a seven-page PDF: transmittal memo, operational directives, four technical sections and a definitions/symbol appendix. Formal prose, numbered clauses and cross-references demand scanning and communication while keeping every answer rule deterministic.
- Fictional Bureau of Technical Investigation styling: original seal, controlled-copy stamp, paper background, serif body text, document numbers and page folios. It is an original game document, not a real FBI publication.
- Rules retain exact wire fallback order, glyph direction, memory first-round/reset behavior, switch-target reduction and the separate serial inversion. Symbols remain legible; difficulty comes from finding and applying provisions.
- The pre-game briefing, expert screen and solo manual card open the same PDF in a separate tab and support downloading. Opening the document does not pause the clock. The previous direct section tabs and automatic module-specific shortcuts are removed.
- Source: `scripts/build-defusal-manual.py`; distributable: `public/manuals/defusal-field-manual.pdf`. Python/ReportLab are offline document-authoring dependencies, not a second application backend.

### Korean companion edition

- Added a complete seven-page Korean translation at `public/manuals/defusal-field-manual-ko.pdf`, generated from `scripts/build-defusal-manual-ko.py`. It retains the same clause numbers, page references, exact rules and formal dossier tone as the English edition.
- Korean fonts are embedded. The symbol exhibit includes Korean and English identification names; Serial, Linked, Basic and Verify remain alongside Korean explanations to match the current game interface.
- Both PDF editions are available before arming and from an English/한국어 selector on the expert and solo manual card. The game interface and rules are unchanged by this language choice.


### Silent mutations and reduced game header

- Removed the stage/role eyebrow from the defusal header, including “STAGE 10 · DEFUSER” and the solo/expert variants.
- Panel shifts and wire retunes now have no UI announcement: the queue banner, event-log entries, panel feedback and screen-reader live announcements omit these hints, including events already present in an active match. Internal timing and safe action boundaries are unchanged.
- Both PDF editions now describe changes without on-screen notice. This supersedes earlier requirements for advance mutation announcements.


### Adaptive bomb audio

- Added an original synthesized suspense score and a mechanical tick using Web Audio, with no external tracks or downloads. Low sustained tones and a minor-key motif become denser as the deadline approaches; ticking accelerates at 60, 30 and 10 seconds, with a bass pulse in the final 30 seconds.
- The first interaction on the bomb screen unlocks audio on mobile. A speaker control enables/mutes it, with mute preference remembered locally. Both roles can control their own sound independently.
- Audio stops on match completion, page exit and backgrounding. Resuming skips missed beats instead of playing a backlog. Replay uses one audio engine rather than layering tracks.


### Strike feedback

- Replaced incorrect-input text on puzzle panels with a short bomb shake and a single red lighting surge that fades out. Each new server-confirmed strike retriggers the effect; loading an existing match does not replay old strikes.
- The third strike also animates the result screen. The strike counter and a concise screen-reader announcement convey the penalty. Reduced-motion mode skips shaking and uses a subdued fade.

- Correct intermediate answers and completed panels now produce a brief green background glow instead of the “step accepted” banner. New server answer events trigger it once; existing history and repeated snapshots do not. Rapid answers restart the glow, and the latest answer replaces any previous red/green effect. Screen readers receive a concise success announcement; reduced-motion mode uses a softer glow.


### Detonation sequence

- A newly confirmed loss triggers a two-second visual sequence: single orange-white flash, expanding shockwave, case shake, displaced panels, sparks, blackout and drifting smoke. The damaged bomb remains behind the DETONATED result and replay controls.
- Timer expiry intensifies the room lighting during the final three seconds; a third strike triggers the loss sequence immediately after server confirmation. No local animation can decide the outcome.
- Reopening an ended match shows the aftermath without replaying the blast. Replays and navigation clear animation timers. Expert views use sealed decorative panels rather than receiving device clues.
- Portrait stacks the case and result; short landscape screens put them side by side. Reduced-motion mode skips the flash, shake, shockwave and drifting particles, revealing the static aftermath after a short fade interval.


### No visible level concept

- Defusal Protocol now presents one game configuration without levels. Removed the setup's “Level 10” label, the numbered case-model marking and the difficulty name on the result screen. Both manual covers and PDF metadata no longer refer to a level.
- The eight-panel, twelve-minute configuration is unchanged. The internal legacy stage field remains compatible with existing server messages; it is not shown as a player-facing progression or difficulty concept. Document identifiers such as DP-10.1 remain publication references, not level indicators.


- Home player presence now uses a compact, unboxed row of user silhouettes, Player 1 / Player 2 labels and small connection dots. Removed the numbered avatar discs, card backgrounds, borders and separate checkmarks.


### Google authentication — current decision

- Allow only verified Google accounts `hamzadellam@gmail.com` → Hamza and `chaewon.lee.19@gmail.com` → Chaewon. Google subject IDs bind the room identity; client-supplied names and old seat cookies cannot impersonate the other account.
- Nuxt Auth Utils OAuth and sealed HttpOnly cookies; remember a login for 30 days. No user database or separate service. Sign out revokes the login and stops its live streams. Revocation is held in the same single server process as game state; a server restart clears that revocation list. Rotate the app secret to invalidate all existing logins.
- Authentication and seat ownership are checked on all lobby APIs and SSE. Page middleware sends visitors to a compact Google sign-in page. Static game artwork and downloadable manuals contain no personal game state and remain public assets.
- OAuth client credentials and a stable app secret are deployment configuration, never frontend values. Use the README setup instructions and `.env.example`. Real Google login requires the owner’s OAuth client; the repository contains no credentials.


### Production packaging — Coolify

- Node 24 multi-stage Docker image, unprivileged runtime, lockfile installs and build checks.
- Runtime Google credentials and stable app secret; startup validates required settings and HTTPS callback.
- Public health endpoint and Node-based Docker health check; no database or volume.
- One replica only; deploy outside active matches. See DEPLOYMENT.md for configuration and verification.


### Battleship — implemented

- Removed Mind Meld and Signal Lost placeholders. Home now offers three playable games.
- Private two-player Battleship, plus a solo Captain Nemo opponent. Five ships, 10×10 sea, independent placement, rotate/shuffle, alternating shots, sinking, victory, rematch and return flow.
- Server validates placement, turns, stale actions, duplicates, membership and disconnects. Snapshots expose only your fleet, shots, and sunk enemy ships (all revealed on completion).
- Original vector carrier, warships and submarine; animated blue ocean, warm targeting, fire/smoke hit effects, splash/ripple misses, darkened wrecks. Phone sea tabs and desktop side-by-side boards. Reduced motion supported.
- Tests cover complete battles, solo play, fleet secrecy, invalid actions and room integration. Scene placement/targeting checked in browser at phone and desktop sizes using a temporary isolated visual fixture; fixture removed after checking.


### Battleship layout refinement

- Full-height responsive play area, including two boards in phone landscape; dark surroundings and restrained serif headings.
- Removed slogans, ship sizes, placement explanations and invalid-placement banners. Invalid placement stays highlighted on the board.
- Start sits beside Exit. Tapping enemy water fires immediately; no target-confirmation step. Misses tint their entire square.
- Browser checks: 844×390 landscape and 390×844 portrait fit without page scrolling; actual solo shot verified via an isolated development server.

- App name: **둘이서**. Used for the visible brand, browser titles, and installed home-screen name.

- English/Korean language choice beside Sign out; saved per device in a one-year preference cookie and applied to home, login, dialogs, game controls, and the default PDF manual language. Player identities and puzzle rule codes stay unchanged.

- Chaewon is the display name for seat 2. A bottom-right chat button opens a modal throughout the signed-in app, with unread messages, live SSE delivery, localized controls, and temporary room history (latest 50 messages, maximum 500 characters each).

- Defusal expert view shows only the manual, without timer, strikes, solved panels, answer feedback, countdown audio, or win/loss results. Server snapshots redact those fields and events; a neutral finished state only enables readiness for the next round.
