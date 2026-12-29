# Falcon Missions changelog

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

