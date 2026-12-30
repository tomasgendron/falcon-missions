# Working on Falcon Missions

Read CHANGELOG.md and check the latest main commit before starting. Concurrent work may have been published as a single HTML file. If index.html differs from the build produced by these sources, reconcile any new changes before publishing. Never replace a newer game with an older local build.

## Build

- Use Node 22, npm ci, npm run build, then npm test. The browser tests use installed Google Chrome via Playwright. Build from the folder containing this file.
- Edit ship.js and index.template.html. The build inlines the local PeerJS runtime from peer.js and an esbuild bundle into the template at /*bundle*/. Commit the regenerated index.html together with source changes. Keep .nojekyll. The page must still work when opened from disk.
- GAME_VERSION in ship.js drives the visible version. Update it and add a version entry to CHANGELOG.md for new releases. List the starting revision, player-facing differences, control changes and verification.
- flight.js builds the port and procedural sky. The renderLoop, beginFlight and enterOrbit functions manage flight. taskAt, operateTask, tickScan and applyPreparation manage the ship activities. holograms.js handles the table creatures.
- Keep the existing sounds in effects.json and the selection logic unless the user specifically requests audio changes. Keep peer.js intact unless updating the co-op dependency. No access tokens or user-specific paths belong in the published game.

## Protect multiplayer

- Preserve the existing window.combat and window.splitScreen diagnostics and v2.27 helm semantics. Trace onBridgeMouse, mouseHelm, launchSplit, fireSplit and renderSplit before changing aim, inputs or the game loop. Capture per-view feedback after applying that view's attitude. Do not share a pointer, trigger, cooldown or aiming quaternion between the two stations.
- Preserve the v2.28 shield-dome target and swept hit logic, including the transformed dome offsets for moving Star Destroyers.
- test-game.cjs sends two distinct mouse IDs through a simulated WebSocket at the bridge boundary. It covers duplicate pairing, independent aim and trigger release, helm, pause, the five mission types, dome damage, inspection, maintenance, hyperspace walking, sight feedback and X-wing startup. test-flight.cjs exercises the complete ascent and orbit persistence.
- For physical verification, run the existing Windows mouse bridge at ws://127.0.0.1:8765, pair two mice and fire both views at once. Check independent motion, swap, wheel controls, pause and return to deck. Test online co-op in two browsers with real networking before claiming live multiplayer verification. Browser simulations cannot establish hardware or network behavior.

## Trench mission

- ship.js starts Trench Run and Tatooine Cloudbreak through beginFlightRun. Keep the live game clock, helm, split mouse dispatch, original shot and blast selection, master audio gain, and results shared. Each player needs an independent camera, sight, spin, trigger, cooldown and recoil. Both missions support solo and local split only.
- trench.js owns the procedural sections, hazards, targeting, escape and radio timing. Dispose scene-owned resources on exit without disposing shared game models. The 14 entries in radio.json are ordered by cue ID and contain a caption and a mono 12 kHz unsigned PCM8 WAV with a 44-byte header. Check both the audio and the corresponding cue if editing.
- Run npm run build and npm test. test-trench.cjs steps the simulation through complete runs, including a missed first shot and a split-screen win. For a manual check, listen for both pilots before the port, verify a paused transmission resumes, test both real mouse triggers and return to another mission.

