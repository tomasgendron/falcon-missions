const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
(async () => {
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader", "--mute-audio"],
  });
  try {
    const p = await browser.newPage({ viewport: { width: 1024, height: 640 } });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text().slice(0, 200));
    });
    p.setDefaultTimeout(4500);
    await p.addInitScript(() => {
      window.requestAnimationFrame = (f) => (window.frame = f);
      // Same independent packet format as the Windows bridge.
      window.WebSocket = class extends WebSocket {
        constructor(url, ...args) {
          if (url !== "ws://127.0.0.1:8765") return super(url, ...args);
          const ws = { readyState: 1, close() {}, send() {} };
          window.packet = (msg) => ws.onmessage({ data: JSON.stringify(msg) });
          queueMicrotask(() => {
            ws.onopen();
            packet({ type: "hello", version: 1 });
          });
          return ws;
        }
      };
      window.voiceStarts = 0;
      const play = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function (...args) {
        if (this.buffer?.sampleRate === 12000) voiceStarts++;
        return play.apply(this, args);
      };
    });
    await p.goto(pathToFileURL(require("path").resolve("index.html")).href);
    const frame = async () =>
      p.evaluate(() =>
        frame((window.now = (window.now || performance.now()) + 25)),
      );
    const step = (n) => p.evaluate((n) => combat.step(0.1, n), n);
    const run = () => p.evaluate(() => combat.trench());
    const state = () => p.evaluate(() => combat.state());
    const packet = (id, d) =>
      p.evaluate((data) => packet(data), { type: "mouse", id, ...d });
    const dual = () => p.evaluate(() => splitScreen.state());
    const click = (id) => p.locator("#" + id).click();
    const key = (k) => p.keyboard.press(k);
    const fly = async (to, defend = true) =>
      p.evaluate(
        ([to, defend]) => {
          const gun = document.querySelector("canvas");
          const split = window.splitScreen.state().active;
          let lastX = 0,
            lastY = 0;
          if (defend && !split)
            gun.onpointerdown({
              pointerId: 1,
              button: 0,
              clientX: innerWidth / 2,
              clientY: innerHeight / 2,
            });
          function track(t) {
            const [x, y] = t.incoming[0]?.screen ?? [0, 0];
            if (split) {
              for (const id of ["upper", "lower"]) {
                const [x, y] = t.incoming.find(
                  (m) => m.aft === (id === "lower"),
                )?.screen ?? [0, 0];
                window.packet({
                  type: "mouse",
                  id,
                  buttons: 1,
                  dx: Math.round(x * innerWidth * 0.16),
                  dy: Math.round(-y * innerHeight * 0.31),
                });
              }
            } else {
              gun.onpointermove({
                clientX: ((1 + x / 0.87) * innerWidth) / 2,
                clientY: ((1 - y / 0.86) * innerHeight) / 2,
                movementX: ((x - lastX) * innerWidth * 0.45) / 0.87,
                movementY: ((lastY - y) * innerHeight * 0.45) / 0.86,
              });
              lastX = x;
              lastY = y;
            }
          }
          const input = (key, on) =>
            window[on ? "onkeydown" : "onkeyup"]({ key, preventDefault() {} });
          for (let i = 0; i < 1200 && !combat.state().over; i++) {
            const t = combat.trench();
            if (t.travel >= to) break;
            if (defend) track(t);
            const dy =
              t.warning === "DIVE" ? -1 : t.warning === "CLIMB" ? 1 : 0;
            if (combat.state().ship === "xwing") {
              input("ArrowUp", dy > 0);
              input("ArrowDown", dy < 0);
            } else {
              const pitch = combat.state().helm.pitch;
              input("a", pitch > dy * 0.24 + 0.03);
              input("d", pitch < dy * 0.24 - 0.03);
            }
            combat.step(0.1);
          }
          if (split)
            for (const id of ["upper", "lower"])
              window.packet({ type: "mouse", id, buttons: 0, up: 1 });
          else
            window.dispatchEvent(new PointerEvent("pointerup", { button: 0 }));
        },
        [to, defend],
      );
    await frame();
    await click("missionsBtn");
    await click('missionChoices [data-id="trench"]');
    await click('shipChoices [data-id="xwing"]');
    await click("boardLaunchBtn");
    await step(17);
    await frame();
    assert.equal((await run()).phase, "Approach");
    assert.equal((await run()).camera, "cockpit");
    await p.keyboard.down("c");
    await frame();
    assert.equal((await run()).camera, "chase");
    await p.keyboard.down("c"); // OS key repeat must not cycle the camera.
    await p.keyboard.up("c");
    await frame();
    assert.equal((await run()).camera, "chase");
    await key("c");
    await frame();
    assert.equal((await run()).camera, "cockpit");
    assert.ok(await p.evaluate(() => voiceStarts > 0));
    await key("p");
    const paused = await run();
    await key("c");
    await step(20);
    assert.deepEqual(await run(), paused);
    await key("p");
    await fly(7360);
    assert.ok((await run()).defence.intercepted >= 5);
    await frame();
    assert.equal((await run()).phase, "Targeting");
    await key("Space");
    await step(1);
    assert.equal((await run()).pairs, 1);
    assert.ok((await run()).history.includes(10));
    await fly(7710);
    await frame();
    assert.ok((await run()).armed);
    await key("Space");
    await step(12);
    await frame();
    assert.equal((await run()).phase, "Impact");
    assert.equal((await run()).camera, "cinematic");
    await step(12);
    await frame();
    assert.equal((await run()).phase, "Escape");
    assert.equal((await run()).camera, "cockpit");
    await p.keyboard.down("ArrowUp");
    await step(92);
    await frame();
    await p.keyboard.up("ArrowUp");
    assert.equal((await run()).phase, "Detonation");
    assert.equal((await run()).camera, "cinematic");
    await step(32);
    await frame();
    assert.equal((await state()).won, true);
    for (const id of [0, 1, 2, 3, 4, 5, 7, 8, 9, 10, 11, 12, 13])
      assert.ok((await run()).history.includes(id), "call " + id);
    console.log(
      "Pilot radio, pause, early miss, reacquisition, X-wing escape and scoring passed",
    );
    await click("replay");
    // Fire from the four modelled barrels in level flight and during a bank.
    await step(159);
    await p.mouse.move(512, 320);
    const shoot = async () => {
      await p.mouse.down();
      await frame();
      await p.mouse.up();
      const rays = (await run()).wingBolts;
      assert.equal(rays.length, 4);
      for (const { origin, tip, tail, dir } of rays) {
        assert.ok(dir[2] < 0);
        for (let i = 0; i < 3; i++) {
          assert.ok(Math.abs(origin[i] - tip[i]) < 1e-5);
          assert.ok(Math.abs(tail[i] - tip[i]) < 1e-5);
        }
      }
      return rays;
    };
    assert.equal((await run()).camera, "cockpit");
    const level = await shoot();
    await key("c");
    await frame();
    assert.equal((await run()).camera, "chase");
    assert.equal((await run()).wingBolts.length, 4);
    assert.equal(
      new Set(
        level.map(({ origin: [x, y] }) => Math.sign(x) + "," + Math.sign(y)),
      ).size,
      4,
    );
    // Opposing wing rays must intersect the same aim point.
    const [a, b] = level;
    const z =
      a.origin[2] +
      (b.origin[1] - a.origin[1]) / (a.dir[1] / a.dir[2] - b.dir[1] / b.dir[2]);
    assert.ok(z < -10);
    const atZ = ({ origin, dir }, k) =>
      origin[k] + ((z - origin[2]) * dir[k]) / dir[2];
    for (const ray of level)
      for (const k of [0, 1])
        assert.ok(Math.abs(atZ(ray, k) - atZ(a, k)) < 1e-4);
    await step(16);
    await p.keyboard.down("ArrowRight");
    const bank = await shoot();
    await p.keyboard.up("ArrowRight");
    assert.ok(Math.abs(bank[0].origin[1] - level[0].origin[1]) > 0.1);
    console.log(
      "Four X-wing barrel origins, converging bolts and banked muzzle alignment passed",
    );
    await step(1120);
    assert.equal((await state()).over, true);
    assert.equal((await state()).won, false);
    await p.evaluate(() => combat.launch("xwing", "trench", "ace"));
    await step(147);
    await frame();
    const inbound = await run();
    assert.equal(inbound.incoming[0].hp, 2);
    assert.ok(inbound.frontal.some(([x, y, z]) => z < 0));
    await key("p");
    await step(10);
    assert.deepEqual(await run(), inbound);
    await key("p");
    await step(2);
    assert.ok((await run()).defence.frontShots > 0);
    const closing = (await run()).incoming[0];
    assert.ok(closing.eta < inbound.incoming[0].eta);
    assert.ok(
      Math.abs(
        closing.position[2] - inbound.incoming[0].position[2] - 256 * 0.2,
      ) < 1e-5,
    );
    await fly(1000, false);
    assert.equal((await run()).incoming.length, 2);
    await fly(7350, false);
    assert.ok(
      (await state()).over &&
        !(await state()).won &&
        (await run()).defence.impacts >= 2,
    );
    await p.evaluate(() => combat.launch("xwing", "trench", "ace"));
    await fly(1100);
    assert.ok((await run()).defence.intercepted > 0);
    await fly(7710);
    const ace = await run();
    console.log("Ace defence", ace.defence);
    assert.ok(
      ace.armed && ace.defence.intercepted === 15 && ace.defence.impacts === 0,
    );
    await key("Space");
    await step(23);
    await p.keyboard.down("ArrowUp");
    await step(124);
    await p.keyboard.up("ArrowUp");
    assert.ok((await state()).won);
    console.log(
      "Ace frontal fire, paused missiles, lethal impacts and active defence passed",
    );
    await click("changeMission");
    await click('diffChoices [data-id="pilot"]');
    await click("modeTabSplit");
    await packet("upper", { down: 1 });
    await packet("lower", { down: 1 });
    await click("splitLaunchBtn");
    await fly(105, false);
    assert.deepEqual((await run()).facing, ["forward", "aft"]);
    assert.ok((await run()).rear[0][2] > 350);
    await fly(350, false);
    const tail = await run();
    assert.ok(tail.defence.aftShots > 0);
    assert.ok(tail.incoming[0].aft && tail.incoming[0].position[2] > 360);
    await frame();
    assert.equal((await dual()).active, true);
    await key("c");
    await frame();
    assert.equal((await run()).camera, null);
    await packet("upper", { dx: 32, dy: 16, down: 1, buttons: 1 });
    await step(1);
    const first = await dual();
    assert.deepEqual((await run()).wingBolts, []);
    assert.ok(
      first.p1.fireCool > 0 &&
        !first.p2.fireCool &&
        first.p1.spin.yaw &&
        !first.p2.spin.yaw,
    );
    await packet("lower", { dx: -28, dy: -20, down: 1, buttons: 1 });
    await step(1);
    const second = await dual();
    assert.ok(
      second.p2.fireCool > 0 &&
        second.p2.spin.yaw < 0 &&
        second.p1.trigger &&
        second.p2.trigger,
    );
    await packet("upper", { up: 1 });
    await packet("lower", { up: 1 });
    await packet("lower", { wheel: -120 });
    assert.equal((await state()).helm.throttle, 9);
    await packet("lower", { wheel: 120, down: 2, buttons: 2 });
    assert.ok((await state()).helm.pitch > 0);
    await packet("lower", { up: 2 });
    await key("w");
    await fly(7710);
    const splitDefence = (await run()).defence;
    console.log("Split defence", splitDefence);
    assert.ok(
      splitDefence.aftIntercepted >= 3 &&
        splitDefence.intercepted > splitDefence.aftIntercepted &&
        splitDefence.frontShots > 0,
    );
    await frame();
    assert.ok((await run()).armed);
    await key("Space");
    await step(23);
    await p.keyboard.down("d");
    await step(124);
    await p.keyboard.up("d");
    await frame();
    assert.ok((await state()).won);
    console.log(
      "Trench split pairing, independent gun cameras and triggers, wheel helm and victory passed",
    );
    await click("changeMission");
    await click('diffChoices [data-id="ace"]');
    await click("splitLaunchBtn");
    await fly(7710);
    const aceSplit = await run();
    assert.equal(aceSplit.defence.aftIntercepted, 10);
    assert.equal(aceSplit.defence.intercepted, 15);
    assert.ok(aceSplit.defence.aftKills > 0 && aceSplit.defence.frontShots > 0);
    console.log(
      "Ace split interception of ten aft and five frontal missiles passed",
    );
    assert.ok(aceSplit.armed);
    await key("Space");
    await step(23);
    await p.keyboard.down("d");
    await step(124);
    await p.keyboard.up("d");
    await frame();
    assert.ok((await state()).won);
    await click("changeMission");
    await click('missionChoices [data-id="pursuit"]');
    await click('diffChoices [data-id="pilot"]');
    await click("splitLaunchBtn");
    const chase = () => p.evaluate(() => combat.pursuit());
    const seat = (i, name) =>
      click(
        "cloudRows .crewRow:nth-child(" + i + ') [data-role="' + name + '"]',
      );
    const board = async () => {
      await key("p");
      await p
        .getByText("Change mission", { exact: true })
        .filter({ visible: true })
        .first()
        .click();
    };
    await frame();
    assert.deepEqual((await chase()).cameras, ["cockpit", "turret"]);
    assert.deepEqual((await chase()).guns, ["upper", "lower"]);
    assert.equal((await chase()).phase, "Launch");
    assert.ok((await chase()).altitude < 4);
    await step(60);
    await frame();
    const wave = await chase();
    assert.deepEqual(wave.facing, ["forward", "aft"]);
    assert.ok(
      wave.altitude >= 48 &&
        wave.ties.length === 4 &&
        wave.ties.every((t) => t[2] > 160),
    );
    await key("p");
    await step(10);
    assert.deepEqual(await chase(), wave);
    await key("p");
    await key("Space");
    assert.deepEqual((await chase()).facing, ["forward", "forward"]);
    await key("Space");
    await packet("lower", { wheel: -120 });
    assert.equal((await state()).helm.throttle, 10);
    await packet("upper", { wheel: -120 });
    assert.equal((await state()).helm.throttle, 9);
    await packet("upper", { wheel: 120 });
    // Track an approaching TIE with only P2's independent mouse.
    const firstBurst = await p.evaluate(() => {
      let burst;
      for (let i = 0; i < 60; i++) {
        const { ties } = combat.pursuit();
        const front = ties.find((a) => a[2] > 65);
        if (!front) break;
        const [x, y, z] = front;
        const { yaw, pitch } = splitScreen.state().p2.spin;
        packet({
          type: "mouse",
          id: "lower",
          buttons: 1,
          dx: Math.round((-Math.atan2(x, z) - yaw) * 345),
          dy: Math.round((pitch - Math.atan2(y + 1.4, z)) * 300),
        });
        combat.step(0.05);
        burst ??= combat.pursuit().bursts[0];
      }
      return burst;
    });
    assert.equal(firstBurst.shards, 20);
    await packet("lower", { up: 1 });
    await frame();
    console.log("Rear gunner kills", (await chase()).kills);
    assert.ok((await chase()).kills[1] > 0);
    assert.equal((await dual()).p1.spin.yaw, 0);
    await p.keyboard.down("w");
    await step(21);
    await p.keyboard.up("w");
    await step(36);
    await frame();
    assert.equal((await chase()).phase, "In cloud");
    assert.deepEqual((await chase()).bursts, []);
    await step(12);
    assert.equal((await chase()).breaks, 1);
    assert.deepEqual((await chase()).ties, []);
    assert.equal((await state()).helm.throttle, 10);
    // Fire across the flight path at full throttle. Both barrels should
    // share the lower gunner's sight even as the ship passes beneath them.
    await key("Space");
    if ((await chase()).facing[1] !== "aft") await key("Space");
    await packet("lower", { dx: 300, dy: -42 });
    await step(6);
    await packet("lower", { buttons: 1 });
    await p.evaluate(() => combat.step(0.025));
    const offAxis = (await chase()).volleys[0];
    const { yaw, pitch } = (await dual()).p2.spin;
    assert.ok(Math.abs(yaw) > 0.3);
    assert.equal(offAxis.station, 1);
    assert.ok(Math.abs(offAxis.drift[2] + 105) < 0.01);
    const expected = [
      -Math.sin(yaw) * Math.cos(pitch),
      Math.sin(pitch),
      Math.cos(yaw) * Math.cos(pitch),
    ];
    for (const axis of [...offAxis.axes, offAxis.velocity.map((x) => x / 570)])
      axis.forEach((x, i) => assert.ok(Math.abs(x - expected[i]) < 1e-6));
    await packet("lower", { up: 1 });
    const evade = async () =>
      p.evaluate(() => {
        const key = (key, on) =>
          window[on ? "onkeydown" : "onkeyup"]({ key, preventDefault() {} });
        for (let i = 0; i < 1450 && !combat.state().over; i++) {
          const t = combat.pursuit(),
            dy = t.cloud - t.altitude;
          key("w", dy > 12);
          key("s", dy < -12);
          key("a", i % 36 < 18);
          key("d", i % 36 >= 18);
          combat.step(0.1);
        }
        for (const k of ["w", "s", "a", "d"]) key(k, false);
      });
    await evade();
    await frame();
    assert.ok((await state()).won);
    assert.equal((await chase()).breaks, 4);
    await click("changeMission");
    // Cover every other split pairing, including P2 as pilot.
    for (const [r1, r2] of [
      ["upper", "pilot"],
      ["pilot", "upper"],
      ["lower", "pilot"],
      ["upper", "lower"],
      ["lower", "upper"],
    ]) {
      await seat(1, r1);
      await seat(2, r2);
      await click("splitLaunchBtn");
      await step(63);
      await frame();
      const run = await chase(),
        roles = [r1, r2],
        pilot = roles.indexOf("pilot");
      assert.deepEqual(run.roles, roles);
      assert.equal(run.autopilot, pilot < 0);
      assert.deepEqual(
        run.guns,
        roles.map((r) =>
          r === "pilot" ? (roles.includes("upper") ? "lower" : "upper") : r,
        ),
      );
      assert.deepEqual(
        run.cameras,
        roles.map((r) => (r === "pilot" ? "cockpit" : "turret")),
      );
      const pilotsMouse = pilot === 1 ? "lower" : "upper";
      await packet(pilotsMouse, { wheel: -120, buttons: 1, dx: 95, dy: 18 });
      await step(2);
      assert.equal((await state()).helm.throttle, 9);
      const moved = await chase();
      assert.deepEqual(moved.shots, pilot === 1 ? [0, 1] : [1, 0]);
      if (pilot >= 0) {
        assert.ok(moved.sights[pilot][0] > 0);
        assert.equal(moved.facing[pilot], "forward");
        await key("c");
        assert.equal((await chase()).cameras[pilot], "chase");
        await key("c");
        await p.keyboard.down("a");
        await step(8);
        await p.keyboard.up("a");
        assert.ok((await state()).pos[0] < -10);
      } else {
        await step(135);
        assert.equal((await chase()).breaks, 1);
      }
      await packet(pilotsMouse, { buttons: 0, up: 1 });
      await board();
    }
    await click("modeTabSolo");
    for (const name of ["upper", "lower"]) {
      await seat(1, name);
      await click("boardLaunchBtn");
      await step(65);
      await frame();
      assert.deepEqual((await chase()).guns, [name]);
      assert.deepEqual((await chase()).cameras, ["turret"]);
      assert.deepEqual((await chase()).facing, ["aft"]);
      await p.mouse.move(512, 320);
      await p.mouse.down();
      await step(3);
      const first = await chase();
      assert.deepEqual(first.shots, [1]);
      assert.deepEqual(first.rows, [1]);
      await step(1);
      const second = await chase();
      assert.deepEqual(second.shots, [2]);
      assert.deepEqual(second.rows, [-1]);
      assert.equal(second.volleys.length, 2);
      for (const pair of second.volleys) {
        assert.equal(pair.beams.length, 2);
        assert.notDeepEqual(...pair.beams);
        assert.ok(Math.abs(pair.origins[0][0] - pair.origins[1][0]) > 0.3);
        // Even past the old 150 m convergence point, the beams stay parallel.
        for (let j = 0; j < 3; j++) {
          const separation = pair.beams[1][j] - pair.beams[0][j];
          const barrels = pair.origins[1][j] - pair.origins[0][j];
          assert.ok(Math.abs(separation - barrels) < 1e-6);
        }
      }
      assert.ok(
        second.volleys[0].origins[0][1] > second.volleys[1].origins[0][1],
      );
      await step(3);
      assert.deepEqual((await chase()).rows, [1]);
      await p.mouse.up();
      assert.deepEqual((await chase()).shots, [3]);
      await step(125);
      assert.ok((await chase()).breaks === 1);
      await board();
    }
    await seat(1, "pilot");
    await click("cloudView");
    await click("boardLaunchBtn");
    await step(70);
    await frame();
    assert.deepEqual((await chase()).cameras, ["cockpit"]);
    await p.mouse.wheel(0, 120);
    await p.waitForFunction(() => combat.state().helm.throttle === 9, null, {
      polling: 40,
    });
    await key("c");
    assert.deepEqual((await chase()).cameras, ["chase"]);
    await key("Space");
    assert.deepEqual((await chase()).facing, ["aft"]);
    await board();
    await click("cloudView");
    console.log(
      "All solo and split crew assignments, pilot input and autopilot passed",
    );
    await click('diffChoices [data-id="ace"]');
    await click("boardLaunchBtn");
    await step(250);
    await frame();
    assert.ok((await state()).over && !(await state()).won);
    await click("replay");
    await evade();
    await frame();
    assert.equal((await chase()).breaks, 6);
    assert.ok((await state()).won);
    console.log(
      "Cloudbreak liftoff, pursuit, rear gun, cloud cover, Ace loss and escape passed",
    );
    await click("changeMission");
    await click("modeTabSplit");

    await click('missionChoices [data-id="squadron"]');
    await click("splitLaunchBtn");
    await frame();
    assert.equal(await run(), null);
    assert.ok((await dual()).active);
    assert.equal(await p.locator("#runFlight").count(), 0);
    await key("Escape");
    await frame();
    assert.deepEqual(errors, []);
    console.log("Return to existing split-screen missions passed");
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
