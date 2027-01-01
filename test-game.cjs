const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
async function main() {
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader", "--mute-audio"],
  });
  try {
    const p = await browser.newPage({ viewport: { width: 1024, height: 640 } });
    p.setDefaultTimeout(4000);
    const errors = [];
    p.on("pageerror", (e) => {
      errors.push(e.message);
      console.error(e.message.slice(0, 230));
    });
    p.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text().slice(0, 320));
    });
    // Exercise the actual pairing/dispatch logic with independent bridge packets.
    await p.addInitScript(() => {
      window.requestAnimationFrame = (f) => {
        window.frame = f;
      };
      const WS = WebSocket;
      window.WebSocket = class extends WS {
        constructor(url, ...args) {
          if (url !== "ws://127.0.0.1:8765") return super(url, ...args);
          const socket = { readyState: 1, close() {}, send() {} };
          window.packet = (m) => socket.onmessage({ data: JSON.stringify(m) });
          queueMicrotask(() => {
            socket.onopen();
            window.packet({ type: "hello", version: 1 });
          });
          return socket;
        }
      };
    });
    await p.goto(
      pathToFileURL(require("path").resolve(process.env.GAME || "index.html"))
        .href,
    );
    const step = async (n = 1) => {
      await p.evaluate((n) => {
        window.ts ??= performance.now() + 100;
        while (n--) window.frame((window.ts += 85));
      }, n);
      assert.deepEqual(errors, []);
    };
    const click = async (id) => {
      await p.locator("#" + id).click();
      await step();
    };
    const key = async (k) => {
      await p.keyboard.press(k);
      await step();
    };
    const state = () => p.evaluate(() => window.combat.state());
    const dual = () => p.evaluate(() => window.splitScreen.state());
    const mouse = async (id, props = {}) =>
      p.evaluate((m) => packet(m), { id, type: "mouse", ...props });
    const preview = async (name) => {
      if (process.env.PREVIEW)
        await p.screenshot({ path: process.env.PREVIEW + "/" + name + ".jpg" });
    };
    const task = async (name) =>
      assert.match(await p.locator("#taskButton").innerText(), name);
    const visit = async (name) => {
      await click("jobs");
      await p.locator('[data-room="' + name + '"]').click();
      await step();
    };
    const heading = () => p.locator("#heading").getAttribute("transform");
    await step();
    if (!process.env.BASELINE) {
      // Read the rendered silhouette, including the dark side, on both wide
      // and split viewports. A flat edge or stretched ellipse fails the ring.
      const globeChecks = await p.evaluate(() => {
        const { T, scene, space } = combat.dbg();
        const renderer = new T.WebGLRenderer({ alpha: true });
        const checks = [];
        for (const sky of [scene, space]) {
          const globe = sky.getObjectByName("Orbital planet").clone();
          globe.visible = true;
          for (const [w, yaw] of [
            [320, 0.27],
            [160, 0],
          ]) {
            const h = 176;
            renderer.setSize(w, h);
            const camera = new T.PerspectiveCamera(68, w / h, 0.05, 420);
            camera.lookAt(globe.position);
            camera.rotateY(yaw);
            renderer.render(globe, camera);
            const gl = renderer.getContext();
            const data = new Uint8Array(w * h * 4);
            gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, data);
            const center = globe.position.clone().project(camera);
            const radius =
              (globe.material.uniforms.radius.value *
                h *
                camera.projectionMatrix.elements[5]) /
              2;
            for (let a = 0; a < 2 * Math.PI; a += Math.PI / 24) {
              const alpha = (fraction) => {
                const x = Math.floor(
                  ((1 + center.x) * w) / 2 + Math.cos(a) * radius * fraction,
                );
                const y = Math.floor(
                  ((1 + center.y) * h) / 2 + Math.sin(a) * radius * fraction,
                );
                return data[4 * (y * w + x) + 3];
              };
              checks.push(alpha(0.96) > 245 && alpha(1.05) < 35);
            }
          }
        }
        renderer.dispose();
        return checks;
      });
      assert.ok(
        globeChecks.every(Boolean),
        "Round, uncut planet in both skies",
      );
      await preview("pad");
      const crew = () => p.evaluate(() => combat.mechanic());
      const droid = () => p.evaluate(() => combat.astromech());
      assert.equal((await crew()).calls, 0);
      assert.equal((await droid()).visible, false);
      await p.evaluate(() => {
        window.greetings = 0;
        window.rampHisses = [];
        window.rampLatches = [];
        const start = AudioBufferSourceNode.prototype.start;
        AudioBufferSourceNode.prototype.start = function (...args) {
          if (this.buffer?.sampleRate === 24000 && this.buffer.length === 12200)
            window.rampHisses.push([this.playbackRate.value, this.loop]);
          if (this.buffer?.sampleRate === 24000 && this.buffer.length === 18200)
            window.rampLatches.push([this.playbackRate.value, this.loop]);
          if (
            this.buffer?.sampleRate === 24000 &&
            Math.abs(this.buffer.duration - 1.18) < 0.001
          )
            window.greetings++;
          return start.apply(this, args);
        };
      });
      await key("4");
      await step(6);
      assert.equal((await droid()).greeting, true);
      assert.equal((await droid()).visible, true);
      assert.equal((await droid()).scanning, false);
      await preview("astromech");
      await step(28);
      assert.equal((await droid()).calls, 1);
      assert.equal((await droid()).scanning, true);
      const beam = () =>
        p.evaluate(() => {
          const { scene, V } = combat.dbg();
          const lens = scene.getObjectByName("Pip scanner lens");
          const fan = scene.getObjectByName("Pip scan fan");
          const line = scene.getObjectByName("Pip scan line");
          const vertex = (i) =>
            fan.localToWorld(
              new V().fromBufferAttribute(fan.geometry.attributes.position, i),
            );
          const anchor = lens.getWorldPosition(new V());
          return {
            anchor: anchor.toArray(),
            aligned:
              lens.visible &&
              line.visible &&
              vertex(0).distanceTo(anchor) < 1e-5 &&
              vertex(1).distanceTo(line.localToWorld(new V(-0.32, 0, 0))) <
                1e-5 &&
              vertex(2).distanceTo(line.localToWorld(new V(0.32, 0, 0))) < 1e-5,
          };
        });
      const first = await beam();
      await step(3);
      const next = await beam();
      assert.ok(first.aligned && next.aligned && next.anchor[1] > 0.95);
      assert.notDeepEqual(first.anchor, next.anchor);
      assert.equal((await crew()).calls, 0);
      await key("3");
      assert.deepEqual(await p.evaluate(() => combat.checkCrewRoutes()), []);
      assert.equal((await crew()).greeting, true);
      assert.equal(await p.evaluate(() => window.greetings), 1);
      await key("r");
      assert.equal(await p.innerText("#rampBtn"), "Closing ramp…");
      await step(29);
      await key("r");
      await step(30);
      assert.deepEqual(await p.evaluate(() => window.rampHisses), [
        [Math.fround(0.61), false],
        [Math.fround(0.76), false],
      ]);
      assert.deepEqual(await p.evaluate(() => window.rampLatches), [
        [Math.fround(0.88), false],
        [1, false],
      ]);
      console.log(
        "Original ramp hiss and latch play once each way at the correct rates",
      );
      assert.equal((await crew()).greeting, false);
      assert.equal((await crew()).calls, 1);
      await step(28);
      assert.ok((await crew()).walking);
      assert.notDeepEqual((await crew()).position, [4.48, 1.13]);
      // Approach the engine-room door from the Escape pod access map spot.
      const holdKey = async (key, frames) => {
        await p.keyboard.down(key);
        await step(frames);
        await p.keyboard.up(key);
      };
      const approach = async (turn) => {
        await p
          .locator("#menu button")
          .filter({ hasText: "Escape pod access" })
          .evaluate((b) => b.click());
        await step();
        await holdKey("ArrowRight", turn);
      };
      await approach(17);
      await holdKey("w", 12);
      assert.ok((await droid()).rolling);
      assert.equal((await droid()).scanning, false);
      assert.notDeepEqual((await droid()).position, [-2.38, -5.38]);
      assert.equal(await p.innerText("#place"), "Main corridor");
      assert.match(await p.innerText("#doorHint"), /Open door/);
      await key("e");
      await step(6);
      for (const turn of [16, 17, 18]) {
        await approach(turn);
        if (turn === 17) {
          await holdKey("w", 12);
          await key("e");
          await step(6);
          assert.ok(await p.isHidden("#doorHint"));
          await holdKey("w", 4);
        } else await holdKey("w", 16);
        assert.equal(await p.innerText("#place"), "Engine room");
        if (turn === 16) {
          await key("e");
          await step(6);
          assert.match(await p.innerText("#doorHint"), /Open door/);
          await key("e");
          await step(6);
        }
        await holdKey("s", 15);
        assert.equal(await p.innerText("#place"), "Main corridor");
      }
      await key("e");
      await step(6);
      console.log(
        "Engine door, threshold safety and three two-way walking paths passed",
      );
      assert.ok((await crew()).completed >= 1);
      await click("jobs");
      await preview("guide");
      await click("closeGuide");
      await visit("Hold III");
      await task(/Pick up/);
      await key("e");
      await visit("Secret");
      await task(/Open hidden/);
      await key("e");
      await step(10);
      await task(/Stow/);
      await preview("locker");
      await key("e");
      await step(10);
      await key("e");
      await step(10);
      await task(/Retrieve/);
      await key("e");
      await step(10);
      for (const room of ["Workbench", "Engine room"]) {
        await visit(room);
        await key("e");
        assert.ok(await p.isVisible("#meter"));
        await step(4);
        await key("e");
        assert.ok(await p.isVisible("#meter"));
        await step(5);
        await key("e");
        assert.ok(await p.isHidden("#meter"));
      }
      console.log("Cargo and maintenance passed");
      const cabin = () => p.evaluate(() => combat.quarters());
      await visit("Crew quarters");
      await holdKey("ArrowRight", 16);
      await holdKey("w", 4);
      await step();
      assert.equal((await cabin()).door, 1);
      assert.match(await p.innerText("#doorHint"), /Close quarters door/);
      await key("e");
      await step(6);
      await holdKey("w", 12);
      assert.equal((await cabin()).door, 0);
      assert.equal(await p.innerText("#place"), "Crew quarters");
      await key("e");
      await step(6);
      await holdKey("w", 3);
      await key("e");
      await step(6);
      assert.equal((await cabin()).door, 1);
      await holdKey("w", 6);
      assert.equal(await p.innerText("#place"), "Main corridor");
      await key("e");
      await step(6);
      assert.equal((await cabin()).door, 0);
      await key("e");
      await step(6);
      await holdKey("s", 17);
      assert.equal(await p.innerText("#place"), "Crew quarters");
      console.log("Crew door opens on both sides and protects the threshold");
      await visit("Crew quarters");
      const rest = () => p.evaluate(() => combat.quarters());
      const beforeNap = (await rest()).position;
      await task(/Take a nap/);
      await key("e");
      await step(93);
      assert.ok((await rest()).sleeping && !(await rest()).alert);
      await preview("bunk");
      await step(40);
      assert.match(await p.innerText("#driveAlert"), /overload/);
      await step(37);
      assert.equal((await rest()).sleeping, false);
      assert.deepEqual((await rest()).position, beforeNap);
      assert.match(await p.innerText("#driveAlert"), /Deck plan 39/);
      await visit("Hyperdrive");
      await task(/Repair hyperdrive/);
      await key("e");
      await key("e");
      assert.equal((await rest()).repairs, 0);
      for (let i = 1; i <= 3; i++) {
        await step(i === 1 ? 4 : 5);
        await key("e");
        assert.equal((await rest()).repairs, i);
      }
      assert.ok(await p.isHidden("#driveAlert"));
      assert.match(await p.innerText("#note"), /Hyperdrive online/);
      console.log(
        "Nap, wake-up alarm, failed lock and three successful repairs passed",
      );
      await click("jobs");
      await click("inspection");
      await step(10);
      await visit("Secret");
      await key("e");
      await step(11);
      await key("e");
      await step(11);
      assert.match(await p.innerText("#scan"), /Case concealed/);
      await step(520);
      assert.ok((await crew()).completed >= 3);
      assert.ok((await droid()).completed >= 2);
      console.log(
        "Astromech greeting, hatch scan and maintenance rounds passed",
      );
      console.log(
        "Crew greeting, route clearance, cooldown and multiple tasks passed",
      );
      assert.match(await p.innerText("#note"), /Inspection passed/);
      console.log("Inspection passed");
    }
    await click("missionsBtn");
    await click("modeTabSplit");
    await mouse("upper", { down: 1 });
    await mouse("upper", { down: 1 });
    assert.equal((await dual()).p2Id, null);
    await mouse("lower", { down: 1 });
    await click("splitLaunchBtn");
    assert.equal((await dual()).active, true);
    assert.equal((await state()).shield, process.env.BASELINE ? 60 : 69);
    await key("s");
    assert.equal((await state()).helm.throttle, 9);
    if (!process.env.BASELINE) {
      await key("s");
      await p.keyboard.down("w");
      await step(3);
      await p.keyboard.up("w");
      assert.equal((await state()).helm.throttle, 10);
      await key("s");
    }
    await key("w");
    assert.equal((await state()).helm.throttle, 10);
    await p.keyboard.down("a");
    await step(2);
    await p.keyboard.up("a");
    assert.ok((await state()).helm.pitch < 0);
    await mouse("lower", { wheel: -120 });
    assert.equal((await state()).helm.throttle, 9);
    let before = (await state()).helm.pitch;
    await mouse("lower", { down: 2, buttons: 2, wheel: 120 });
    await mouse("lower", { up: 2 });
    assert.ok((await state()).helm.pitch > before);
    const neutral = await dual();
    await mouse("upper", { dx: 82, dy: 34, down: 1, buttons: 1 });
    await step();
    const first = await dual();
    assert.notEqual(first.p1.spin.yaw, neutral.p1.spin.yaw);
    assert.equal(first.p2.spin.yaw, neutral.p2.spin.yaw);
    assert.ok(first.p1.fireCool > 0 && !first.p2.fireCool);
    await mouse("lower", { dx: -95, dy: -43, down: 1, buttons: 1 });
    await step();
    const second = await dual();
    assert.ok(second.p1.trigger && second.p2.trigger && second.p2.fireCool > 0);
    assert.notEqual(second.p2.spin.yaw, neutral.p2.spin.yaw);
    await preview("split");
    if (!process.env.BASELINE)
      assert.ok(
        await p.evaluate(() => {
          const rect = (id) =>
            document.getElementById(id).getBoundingClientRect();
          return (
            rect("combat").top > rect("turretRadarP1").bottom &&
            rect("combat").left >= 0
          );
        }),
      );
    await mouse("upper", { up: 1 });
    await step();
    assert.ok(!(await dual()).p1.trigger && (await dual()).p2.trigger);
    await mouse("lower", { up: 1 });
    await step();
    await key("p");
    assert.ok((await state()).paused);
    await key("p");
    assert.ok(!(await state()).paused);
    for (const id of ["hold", "escort", "asteroids", "strike"]) {
      await p.evaluate((id) => combat.launch("falcon", id, "pilot"), id);
      await step(2);
      assert.equal((await state()).mission, id);
      assert.ok((await dual()).active);
      await mouse("upper", { down: 1, buttons: 1 });
      await mouse("lower", { down: 1, buttons: 1 });
      await step();
      assert.ok(
        (await dual()).p1.fireCool > 0 && (await dual()).p2.fireCool > 0,
      );
      await mouse("upper", { up: 1 });
      await mouse("lower", { up: 1 });
    }
    // Place a live P1 bolt just before the first dome and cross it in one
    // simulation step. Use the ship's real rotation and scale.
    const damage = await p.evaluate(() => {
      const { sortie, dbgDome, V } = combat.dbg();
      const d = sortie.destroyer;
      const bolt = combat.bolts().find((b) => b.owner === "p1");
      const old = d.domes.slice();
      bolt.target = null;
      bolt.domeIntent = 0;
      bolt.dir.set(0, 0, -1);
      bolt.mesh.position
        .copy(dbgDome[0])
        .multiply(d.model.scale)
        .applyQuaternion(d.model.quaternion)
        .add(d.model.position)
        .add(new V(0, 0, 5));
      combat.step(0.06);
      return old.map((v, i) => v - d.domes[i]);
    });
    assert.ok(damage[0] > 0 && damage[1] === 0, JSON.stringify(damage));
    console.log("All split missions and shield dome hit passed");
    await key("Escape");
    await step(42);
    assert.ok(!(await dual()).active);
    console.log(
      "Independent split pairing, fire, steering, throttle, pitch, pause and exit passed",
    );
    if (process.env.BASELINE) return;
    await key("1");
    await key("e");
    await click("jump");
    await step(42);
    await key("e");
    await key("4");
    const pos = await heading();
    await p.mouse.move(512, 320);
    await p.mouse.down();
    await step(6);
    await p.mouse.up();
    assert.notEqual(await heading(), pos);
    await visit("Galley");
    assert.ok(await p.isVisible("#coffeeBtn"));
    await click("coffeeBtn");
    await step(26);
    await key("5");
    await click("coffeeBtn");
    await click("playDrop");
    const table = () => p.evaluate(() => combat.orbitFour());
    const drop = () => p.mouse.click(526, 302);
    await drop();
    await step(2);
    const slot = (await table()).dropping;
    assert.ok(slot >= 36);
    await p.mouse.click(440, 300);
    assert.equal((await table()).dropping, slot);
    await step(20);
    assert.equal((await table()).cells[slot], 1);
    // Keep selecting the same spoke until the computer blocks it or it fills.
    for (let turn = 0; turn < 3; turn++) {
      const { cells } = await table();
      for (let i = 0; i < 36; i++) {
        if (cells[i]) assert.ok(cells[i + 12], "No floating pieces");
      }
      if (cells[slot % 12]) break;
      await drop();
      await step(23);
    }
    const filled = await table();
    assert.ok(filled.cells[slot % 12]);
    await drop();
    await step(2);
    assert.deepEqual(await table(), filled);
    await preview("classic-drop");
    await click("play");
    assert.equal((await table()).mode, "drop");
    assert.ok((await table()).cells.every((x) => !x));
    await drop();
    await click("leaveGame");
    await click("play");
    await drop();
    assert.equal((await table()).mode, "free");
    assert.equal((await table()).cells[slot % 12], 1);
    await click("leaveGame");
    await click("coffeeBtn");
    console.log(
      "Orbit Four free placement, center-out drops and full spokes passed",
    );
    await key("1");
    await key("e");
    await click("jump");
    await step(30);
    await key("e");
    console.log("Hyperspace mouse walk and galley passed");
    await p.evaluate(() => combat.launch("falcon", "squadron", "pilot"));
    await step();
    assert.equal((await state()).shield, 60);
    await p.evaluate(() => {
      const { enemies, space, V } = combat.dbg();
      for (let t of enemies) t.alive = false;
      let t = enemies[0];
      t.alive = true;
      t.model.position.copy(
        new V(0, 0, -32).applyQuaternion(space.quaternion.clone().invert()),
      );
      t.vel.set(0, 0, 0);
    });
    await step();
    assert.ok(
      await p
        .locator("#reticle")
        .evaluate((el) => el.classList.contains("locked")),
    );
    await p.evaluate(() => combat.leave());
    await step();
    await p.evaluate(() => combat.launch("xwing", "squadron", "pilot"));
    await step(3);
    assert.equal((await state()).ship, "xwing");
    await p.evaluate(() => combat.leave());
    await step();
    console.log("Single-use shields, targeting and X-wing passed");
  } finally {
    await browser.close();
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
