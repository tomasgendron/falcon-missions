# Falcon Missions changelog

## v2.43 — Steadier clouds

Based on local v2.42, following [v2.40](https://github.com/tomasgendron/falcon-missions/commit/a1c6f5ff44a3b20f6dcdd52976d2e55ccbec79a8). This release brings [v2.37](https://github.com/tomasgendron/falcon-missions/commit/f6dbdb71564a6894e7c49fd5c6d59b1310515a21) on GitHub Pages up to date with the changes below.

- Reduced the sparkling grain on cloud edges during takeoff and Cloudbreak, including both split-screen views. Distant wisps are softer. The cloud banks, warm highlights and close mist remain volumetric.
- In flight.js, neighboring rays sample consistent distances instead of using per-pixel jitter. Mipmapped 3D noise filters detail by pixel size and ray spacing. Two samples resolve finer wisps per step. Each camera still uses its own view and depth, with no accumulated frames.
- Controls, mission timing, mouse bridge and audio are unchanged.
- Verified the climb from below, inside and above the cloud layer and checked Cloudbreak's pilot and rear gunner views. The new test-flight.cjs check measures rapid brightness changes and local contrast in the forward pane over 13 frames. Mean absolute second difference in the green channel fell from 13.18 to 3.24 on the same Chrome replay at 860 × 510. This is a sample of the climb, not a whole-game measurement.

## v2.42 — Cartoon crew pilot (local build)

Based on the local v2.41 build following [v2.40](https://github.com/tomasgendron/falcon-missions/commit/a1c6f5ff44a3b20f6dcdd52976d2e55ccbec79a8).

- Replaced the photo-colored face with a stylized 3D sculpt. The pilot has larger blue eyes, animated eyelids and brows, swept blond locks, light stubble and a half-smile. The seated camera has a slightly wider field of view.
- pilot.js generates the colors and geometry procedurally. The v2.41 portrait data is no longer part of the game or needed to build it.
- Controls, audio, nap timing and the repair sequence are unchanged. Visual checks cover the seated portrait, side profile, closed eyes and wake-up under the alarm light.

## v2.41 — Crew portrait (local prototype)

Based on [v2.40](https://github.com/tomasgendron/falcon-missions/commit/a1c6f5ff44a3b20f6dcdd52976d2e55ccbec79a8).

- The bunk sequence introduced a pilot with swept blond hair, light stubble, a navy shirt and rolled sleeves. A closer camera follows the pilot sitting down. The procedural pilot in v2.42 superseded this prototype before release.
- Controls, mission inputs, audio and repair timing are unchanged. The visual check covers the seated pose, side profile, sleep and wake-up under the alarm light.

## v2.40 — Crew quarters and emergency repairs

Based on [v2.39](https://github.com/tomasgendron/falcon-missions/commit/4e594885c70cb15974da90042f9f2eb7c2052333).

- The crew quarters door starts open. Press E on either side to slide it shut or reopen it. Both this door and the engine room door use makeSlidingDoor with independent travel, collision and threshold protection.
- Press E near the bunk during quiet exploration. The new crew member clears the satchel and datapad, climbs into bed and pulls up the covers. quarters.js handles the articulated character, bedding, props and camera. Esc skips to the wake-up alert.
- A hyperdrive fault triggers the alarm. Use deck plan 39 or the Hyperdrive activity, press E to start, then press E in the green zone three times. A miss or leaving the panel preserves completed steps. The fault prevents a new jump until fixed. A jump already underway can continue or be disengaged normally.
- Browser checks exercise two-way door travel, collision and threshold safety, the nap and alarm, return to first person, a missed input and all three repair steps. combat.quarters() exposes the door and repair state for tests. No changes to mission controls or the mouse bridge.

## v2.39 — Classic drop, Cloudbreak sights and orbital views

Based on [v2.38](https://github.com/tomasgendron/falcon-missions/commit/0274a2c06c31fbbb82dc78981bb570beb545dd01).

- At the Dejarik table, Orbit Four keeps free placement. Choose Classic drop to use gravity on the same circular board. Select a spoke to send a marker from the center to the outermost free ring. The computer follows the same rule. Full spokes reject moves. Restart keeps the mode and End game returns to mode selection. The existing winning lines and hologram duel still apply.
- In ship.js, landingCell handles both mouse selection and computer move legality. animateDrop advances a single marker until it lands, then QC scores the move. combat.orbitFour() reports the board, current mode, pending slot and winning line.
- Cloudbreak now launches parallel beam pairs along the firing sight with the Falcon's velocity at launch. Straight shots use the sight ray for swept hits. Only Aim-Assist can offset a hit toward a nearby target. The firing interval, alternating rows, sounds and independent station inputs are unchanged.
- planet.js replaces the clipped sky panels with a sphere and a shared 3D cloud texture. The circular projection preserves the limb in wide and narrow views. The globe sits within turret pitch range, hides background stars and leaves foreground targets visible.
- No new keys or mouse bindings. Browser checks cover the planet outline, two-mouse off-axis aim and beam spacing, both table modes and the existing missions.

## v2.38 — Original boarding-ramp air release

Based on [v2.37](https://github.com/tomasgendron/falcon-missions/commit/f6dbdb71564a6894e7c49fd5c6d59b1310515a21).

- Restored the original air and latch samples for the boarding ramp. The hiss plays at 0.61× on closing and 0.76× on opening. The latch follows 2.25 seconds later at 0.88× or 1× respectively. This replaces the synthesized ramp motor, noise loop and start/stop tones.
- Manual and automatic travel share the same sound trigger. Distance attenuation and the sound toggle still apply. Ramp movement, controls and all other audio samples are unchanged.
- npm run build and npm test passed. The browser test checks each sample plays once per direction at its original rate. Both directions were rendered and auditioned with Web Audio.

## v2.37 — Pip’s dome scanner

Based on [v2.36](https://github.com/tomasgendron/falcon-missions/commit/15b047cedfc56ee39d3bba3eff504243f86c3120).

- Removed Pip’s retractable probe. The smaller lens on his rotating dome lights up and projects the scan onto the deck. Press 4 after boarding to watch him scan the main-hold hatch after his greeting.
- The scan fan is attached to the lens. Its outer corners track the ends of the moving scan line. The browser test checks alignment across two head positions and verifies the light is off while greeting or rolling. Controls, sounds and routes are unchanged.

## v2.36 — Pip the astromech

Based on [v2.35](https://github.com/tomasgendron/falcon-missions/commit/c2ac1bd5ea2ad0dc8f39049f839be0c027a4add4).

- Press 4 just after boarding to meet Pip in the main hold. He swivels his dome, nods and chirps when you approach. After a greeting he returns to his job. He waits for the mechanic's greeting to finish before chiming in, and observes the game sound toggle.
- Pip starts by scanning the floor hatch. He then rolls between eight stops, extending a probe, sweeping a scan beam and checking equipment. He steers aside for the player and mechanic without changing player collision or inventory.
- astromech.js owns the model, animations and independent job schedule. createCrewRoutes in mechanic.js supplies both crew members with the same deck routes. ship.js synthesizes the electronic chirps with the existing tone player. combat.astromech() exposes droid state.
- Browser tests cover the greeting, floor scan, multiple maintenance stops and the existing crew and mission checks. No new controls or changes to mission inputs.

## v2.35 — Roaming Wookiee mechanic

Based on [v2.34](https://github.com/tomasgendron/falcon-missions/commit/001d59b22c907ceb6424203ccce6f5f46cddad3d).

- A new mechanic starts beside the boarding ramp. He picks a different job after each stop and follows the corridors to ten work areas. He uses a wrench, operates control panels and reads a wrist scanner. His work animations leave player objectives and inventory alone.
- Walk within 2.85 m on a clear path to get a wave and an original, directionally panned greeting. He resumes work afterward. For a repeat greeting, move more than 4.3 m away and let the 21-second cooldown elapse. The sound toggle applies. No new controls.
- mechanic.js builds the articulated character, fur and route graph. greeting.json holds the mono 24 kHz PCM16 effect for the existing sample player. The mechanic yields to the player and adds no collision objects. Rounds pause outside or during missions.
- npm run build and npm test passed. The browser tests check route clearance, audio playback, cooldown, movement and task progression alongside the existing ship and simulated two-mouse tests. combat.mechanic() reports his state and combat.checkCrewRoutes() checks route segments while aboard.

## v2.34 — Engine-room door beside Escape Pod Access

Based on [v2.33](https://github.com/tomasgendron/falcon-missions/commit/e31c503fb8e2bb432f9228a54e6904b380480946).

- The two sliding panels now clear a 2.24 m opening across the end of the corridor. The engine room, door frame and escape-pod partition share the same corridor endpoints. The engine console and its collision box sit against the forward wall.
- Press E from either side to open or close the door. The collision boundary follows the panels and the door stays open while someone is in the threshold.
- The browser test approaches from Escape Pod Access, checks the closed door, walks through and back along three paths, operates the door from the engine room and tries closing it while standing in the opening.

## v2.33 — Cloudbreak quad lasers and TIE explosions

Based on [v2.32](https://github.com/tomasgendron/falcon-missions/commit/7806903ccf0ccfa9b601ec532fe4cd74ea00ef76).

- Cloudbreak fires two beams per volley, alternating the top and bottom barrel pairs at the space mission interval of 0.324 seconds. Only the active barrels recoil and flash. Each player's firing cycle is independent. Pilot, chase and turret views all show paired fire.
- Each volley uses one swept hit check, one shot for scoring and one existing sound. The turret view uses the cloned space gun's muzzle positions. Cockpit trails are offset for visibility through the glass.
- Space and Cloudbreak now share the flash, expanding glow and 20 tumbling fragments in spawnTieBurst and advanceTieBursts. Cloudbreak adds drifting smoke and larger fragments for daylight. Each scene owns its effects. No audio assets or controls changed.
- npm run build and npm test passed. Browser checks include both barrel rows, separate beams, cadence, debris cleanup, a rear gunner kill and all split seat pairings. Split checks use simulated mouse bridge packets. Physical two-mouse play remains unverified.

## v2.32 — Cloudbreak crew selection

Based on [v2.31](https://github.com/tomasgendron/falcon-missions/commit/bfe9edb5b7da70c38f85e19713628f009a34ec1d).

- Choose Pilot, Gunner 1 (upper) or Gunner 2 (lower) before launching solo or local split-screen. Either player can fly. Selecting an occupied seat swaps the roles while keeping each player paired to their mouse.
- Solo pilots start in chase view by default. Split pilots start in the cockpit. C changes the pilot view. In the cockpit or with a second player, the pilot aims the free turret forward through a gunsight. A lone gunner starts facing aft. With two gunners, the upper gun starts forward and the lower gun aft.
- In Cloudbreak, W climbs, S dives, A and D steer left and right. Aim with the mouse and click to fire. Space reverses a gunner or the solo chase view. The pilot's wheel changes throttle in 10% steps. With no pilot, either gunner can adjust speed while autopilot steers and climbs into each cloud bank. Gunners still need to defend the ship on the harder settings.
- ship.js snapshots the crew at launch and routes paired mouse input by player. pursuit.js keeps each view's gun, camera, sight and firing state separate. Autopilot flies the same route and must earn cover by staying inside the cloud for two seconds. Pursuers lead its predictable course more accurately.
- Browser checks cover all six split pairings, both solo turrets, pilot controls, cloud cover and a return to other missions. The tests simulate Windows bridge packets. Physical two-mouse play remains unverified.

## v2.31 — Tatooine • Cloudbreak

Based on [v2.30](https://github.com/tomasgendron/falcon-missions/commit/a4cc59a8ffe963016c0252695c1961120c401db1).

- New Falcon mission for solo or local two-mouse play. Lift off automatically, fly over the settlements and desert, and survive to the end of the route. Cadet has 3 waves of 3 fighters, Pilot 4 of 4, Veteran 5 of 4 and Ace 6 of 5. Each wave pursues the Falcon, fires, overtakes and circles back.
- Use ↑/↓ or D/A to climb or dive, Q/E to bank, W/S for throttle, mouse to aim and left click to shoot. Space reverses P1's gun view. In split play P2 starts facing aft. Flight follows a forward route with lateral and altitude limits above the rooftops.
- The HUD shows the cloud bank's altitude and distance. Remain within 39 m of the indicated altitude for two consecutive seconds inside the bank to break pursuit. This stops new fire, while existing shots remain dangerous. Shooting down a fighter awards more points than shaking it off.
- pursuit.js owns the route, scenery, enemies, shooting and per-view HUD. The cloud pass in flight.js can also sample each chase camera's depth texture. beginFlightRun and advanceFlightRun in ship.js share the helm, clock and station inputs with the trench. combat.pursuit() exposes chase telemetry. The new mission is unavailable in online co-op.
- npm test passed, including takeoff, rear-gunner fire using simulated bridge packets, pause, solo Ace defeat and replay, cloud escapes, split victory and a return to Squadron Assault. Physical two-mouse play is unverified.

## v2.30 — Tatooine cloud ascent

Based on [v2.29-trench.4](https://github.com/tomasgendron/falcon-missions/commit/2b63ab8db93df22793340f6458796b73fb065193).

- The Falcon now flies forward and up into a bank of three-dimensional clouds. The twin suns disappear behind the cloud, the cockpit light cools and the camera moves slightly in turbulence. Sunlit cloud tops drop below the windows on the way out. The sky stays blue until 13 seconds into the 22-second climb, after the ship clears the layer. Ramp timing, Escape to skip, orbit controls, missions and sounds are unchanged.
- flight.js builds a repeatable 3D noise texture and traces the view through it. The parked view uses a cached panorama. The climb uses a separate render target capped at about 310,000 pixels. ship.js draws that pass before the normal cockpit pass. It stops once the clouds are out of view.
- test-flight.cjs samples the rendered cockpit panes during approach, cloud immersion, daylight above the clouds and orbit. It also checks that leaving and returning to the seat preserves orbit.

## v2.29-trench.4 — Forward and rear defence in two-mouse Trench Run

Based on [v2.29-trench.3](https://github.com/tomasgendron/falcon-missions/commit/22d8575da9d21c0e66cdf1f63043275db626a1bc).

- In local two-player Falcon Trench Run, P1 starts looking forward and P2 looks aft. Each turret still turns through 360°. The heading, radar, sight, warning and gunfire follow each player's view. Helm controls and mouse pairing are unchanged.
- The aft gunner now sees a full stretch of trench. Rear TIEs start about 380 m back and fire as they close in. Guided missiles launch up to 390 m behind, with shorter distances between closely spaced gates. Cadet, Pilot, Veteran and Ace have 4/6, 8/12, 11/16 and 14/22 rear fighters respectively, including the initial frontal interceptor in each total. Two thirds of missiles come from behind. Solo runs and other missions keep their existing layouts.
- trench.js applies the lower turret's initial bearing at camera and radar time, leaving both raw mouse spins independent. Aft missiles account for ship speed in closing speed and aim assist. At full throttle, missiles close equally fast from either side. The incoming screen coordinates in combat.trench() use the starting station for each direction.
- Browser checks in test-trench.cjs use simulated mouse bridge packets to verify the starting headings, rear launch range, opposing fire, both stations' interceptions, shared helm, Pilot and Ace escapes and return to another split mission. Physical two-mouse play remains unverified.

## v2.29-trench.3 — Missile defence and head-on TIE runs

Based on [v2.29-trench.2](https://github.com/tomasgendron/falcon-missions/commit/b23a0e4023862a7e181c13dd4b4a46b0b3e96d0e).

- Intercept incoming guided missiles with the guns. Amber diamonds turn red in the last 0.85 seconds. Both stations show a countdown, radar markers and remaining hit indicators on Ace. Warning beeps accelerate as the closest missile approaches. Space remains reserved for torpedoes.
- Added head-on TIEs that fire paired green lasers and bank past the player. Existing pursuers and the initial approach fighter remain. Each incoming attack starts in an open section of the trench and closes even at zero throttle.
- Cadet, Pilot, Veteran and Ace now have 6, 12, 16 and 22 fighters respectively, plus 3, 6, 9 and 15 missiles. Ace includes four staggered missile pairs. At full throttle the missile closing speeds are 128, 168, 208 and 256 m/s respectively. Ace launches paired missiles roughly 0.76 seconds apart. Each Ace missile requires two hits and inflicts 42 damage if it reaches the ship. A four-cannon volley still counts as one hit.
- The opposition table in trench.js schedules attack segments. Repeated indices launch a second missile. Collision checks include relative motion between physics steps. The built-in diagnostics at combat.trench() include incoming, frontal and defence. Missile interceptions score separately from TIE kills.
- test-trench.cjs exercises active defence via the X-wing pointer and simulated split mouse bridge, frontal fire, pause, missile impacts, all 15 Ace interceptions and escape. The tests use scripted inputs. Human difficulty and physical two-mouse hardware still need playtesting.


## v2.29-trench.2 — X-wing cockpit and laser lighting

Based on [v2.29-trench.1](https://github.com/tomasgendron/falcon-missions/commit/151b0d301c02a3ae5a93fdb5677869463223f81b).

- Press C during X-wing flight to switch between cockpit and chase. The trench shares the current session’s X-wing camera preference, initially cockpit. The torpedo camera takes over for impact, then returns to the chosen flight view for the escape. The station explosion keeps its exterior shot.
- The trench cockpit has canopy supports, a visible nose, live shield and throttle lamps and a bank indicator. The hidden exterior model still supplies the four cannon positions.
- Replaced box-shaped trench laser effects with tapered red and green pulses, bright cores, softer glow and distance falloff. X-wing volleys briefly light the hull or cockpit. Kept damage, scoring, cooldowns, audio and Falcon controls unchanged.
- npm test passed in Chrome, including C switching and key repeat, pause, cinematic handoff, gun alignment during flight, simulated dual-mouse play and all five existing split missions. Checked cockpit and chase firing in the browser. Physical mouse pairing and online play were not tested.


## v2.29-trench.1 — X-wing wingtip lasers

Based on [v2.29-trench](https://github.com/tomasgendron/falcon-missions/commit/fd06539591191d01d19cdafedb4925e750ab4aa5).

- In the trench mission each X-wing volley now starts at the four cannon tips and converges on the selected aim point. Each muzzle flash follows the wing pivot as the ship banks. The four paths share one hit, damage and accuracy event per volley. Cadence, sound selection and Falcon turret fire are unchanged.
- Keep the muzzle anchors in wing-local coordinates using the same Sn dimensions as the barrel geometry. test-trench.cjs checks all four origins, visible trail alignment in level and banked flight, convergence and isolation from split-screen gunfire.


## v2.29-trench — Death Star trench run

Based on [v2.29-exploration](https://github.com/tomasgendron/falcon-missions/commit/3440ec5458c05629df1e2623e1c70ad9c2d35d98).

- Select **Missions → Death Star • Trench Run**. Fly an X-wing or the Falcon solo, or choose the local two-mouse Falcon mode. Online co-op keeps the five existing missions.
- The approach takes 12 seconds. The 8.1 km trench takes 90 seconds at full throttle. Avoid striped bulkheads and shoot the towers and TIEs. The four difficulty levels change trench width, incoming fire, fighter count, lock time, alignment tolerance and available torpedo pairs.
- Use the mouse or arrows to steer the X-wing. The Falcon follows the channel laterally. A pitches down, D pitches up, and the mouse aims the guns. W/S control speed. P2 retains wheel speed and right-button plus wheel pitch. Left-click fires lasers. Space launches one torpedo pair during targeting. Hold the ship near the centre and wait for green (430–42 m). After impact climb at full power to clear 115 m in six seconds.
- Gold 2 and Gold 4 have 14 original voiced calls with matching captions. The recordings use narrow-band filtering, saturation and squelch. They play through the existing sound control. The published laser and explosion bank is unchanged.
- Added trench.js, radio.json and test-trench.cjs. The build still produces a standalone index.html.
- npm test passed in Chrome, including a premature launch, a successful second lock, the escape, a failed run, a two-mouse victory with simulated bridge packets, and a switch back to Squadron Assault. The original five split missions, flight and exploration checks also passed. Physical dual mice and networked co-op were not verified.


## v2.29-exploration — Ship activities and takeoff

Based on [v2.29](https://github.com/tomasgendron/falcon-missions/commit/be0dcc3f732452649c488af9d1cdb85d9c30851d), including the v2.27 flight controls, the v2.28 Star Destroyer dome damage fix and the v2.29 centered shield labels.

### Exploration

- Start on the Tatooine pad. Select **Activities → Cockpit**, press E and choose **Take off**. An open ramp closes first. Daylight fades into orbit over 22 seconds. Esc skips the ascent. Stand up and explore in orbit. Walk to ramp via the deck plan resets to the pad without a landing sequence.
- Hold the left mouse button to walk in hyperspace. Right-drag to look. Keep the v2.21 cockpit exit recovery. Show ramp travel progress until the mechanism stops.
- Use **Activities** to find the case in Hold III, open the sliding floor hatch at compartment 03 and stow or retrieve the case. The optional Imperial inspection starts in Hold III with the case in hand. Hide it and close the panel before the 45-second check. Inspection time counts while exploring on foot and pauses in menus and other modes.
- Press E to start a workbench or engine room calibration. Press E again in the green zone. The workbench gives 69 instead of 60 shield points. Tuning changes held W from 300 ms to 240 ms between upward steps. Both bonuses apply once to the next Falcon mission, including split-screen. The host owns shared bonuses in co-op. X-wing missions do not spend them. A restart is a new mission. Activities are session-only.
- Coffee and Orbit Four remain available in hyperspace. The guide includes shortcuts to the galley and Dejarik table.

### Combat

- Green sights indicate a target under the reticle before firing. Each split view evaluates its own sight. No aim adjustment is applied by the cue. Preserve the Straight and Aim-Assist settings.
- Keep 10% throttle steps, A/D pitch, mouse and arrow rotation, independent mouse IDs, P2 wheel throttle and P2 right-button + wheel pitch. Adjust the split HUD to keep the control bar clear of the radar.
- Preserve the published audio bank, firing and explosion choices, PeerJS runtime and mouse bridge protocol. The Windows mouse bridge is still a separate program.

### Source and verification

- Recovered editable game code from the public v2.28 standalone bundle. The v2.27 exploration integration was carried forward into v2.28 after checking the changed functions, including split fire and dome intersections. Applied the v2.29 marker changes to the targeting code and CSS. Many original local names and comments could not be recovered. Further source cleanup should be tested separately.
- Reintroduced the local port renderer, holograms module, activity geometry and automated browser checks. See AGENTS.md for the build workflow, test coverage and manual checks.

