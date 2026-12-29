const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const p = await b.newPage({ viewport: { width: 860, height: 510 } });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text().slice(0, 500));
    });
    p.setDefaultTimeout(2500);
    await p.addInitScript(
      () => (window.requestAnimationFrame = (cb) => (window.tick = cb)),
    );
    await p.goto(
      require("url").pathToFileURL(require("path").resolve("index.html")).href,
    );
    const step = (n) =>
      p.evaluate((n) => {
        window.t ??= performance.now() + 100;
        while (n--) window.tick((window.t += 85));
      }, n);
    const click = async (id) => {
      await p.locator("#" + id).click();
      await step(1);
    };
    await step(1);
    await click("jobs");
    await p.locator('[data-room="Cockpit"]').click();
    await step(1);
    await click("sit");
    await click("launch");
    for (const n of [1, 72, 60, 58, 90]) {
      await step(n);
      assert.deepEqual(errors, []);
      if (process.env.PREVIEW)
        await p.screenshot({ path: "climb" + n + ".jpg" });
    }
    await step(14);
    for (let i = 0; i < 2; i++) {
      assert.ok(await p.locator("#launch").isHidden());
      assert.ok(await p.locator("#jump").isVisible());
      await click("sit");
      if (!i) await click("sit");
    }
    assert.deepEqual(errors, []);
    console.log("Ascent and orbit passed");
  } finally {
    await b.close();
  }
})();
