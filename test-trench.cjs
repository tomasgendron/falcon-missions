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
    const fly = async (to) =>
      p.evaluate((to) => {
        const input = (key, on) =>
          window[on ? "onkeydown" : "onkeyup"]({ key, preventDefault() {} });
        for (let i = 0; i < 1200 && !combat.state().over; i++) {
          const t = combat.trench();
          if (t.travel >= to) break;
          const dy = t.warning === "DIVE" ? -1 : t.warning === "CLIMB" ? 1 : 0;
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
      }, to);
    await frame();
    await click("missionsBtn");
    await click('missionChoices [data-id="trench"]');
    await click('shipChoices [data-id="xwing"]');
    await click("boardLaunchBtn");
    await step(17);
    await frame();
    assert.equal((await run()).phase, "Approach");
    assert.ok(await p.evaluate(() => voiceStarts > 0));
    await key("p");
    const paused = await run();
    await step(20);
    assert.deepEqual(await run(), paused);
    await key("p");
    await fly(7360);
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
    await step(12);
    await frame();
    assert.equal((await run()).phase, "Escape");
    await p.keyboard.down("ArrowUp");
    await step(92);
    await frame();
    await p.keyboard.up("ArrowUp");
    assert.equal((await run()).phase, "Detonation");
    await step(32);
    await frame();
    assert.equal((await state()).won, true);
    for (const id of [0, 1, 2, 3, 4, 5, 7, 8, 9, 10, 11, 12, 13])
      assert.ok((await run()).history.includes(id), "call " + id);
    console.log(
      "Pilot radio, pause, early miss, reacquisition, X-wing escape and scoring passed",
    );
    await click("replay");
    await step(1120);
    assert.equal((await state()).over, true);
    assert.equal((await state()).won, false);
    await click("changeMission");
    await click("modeTabSplit");
    await packet("upper", { down: 1 });
    await packet("lower", { down: 1 });
    await click("splitLaunchBtn");
    await step(150);
    await frame();
    assert.equal((await dual()).active, true);
    await packet("upper", { dx: 32, dy: 16, down: 1, buttons: 1 });
    await step(1);
    const first = await dual();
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
