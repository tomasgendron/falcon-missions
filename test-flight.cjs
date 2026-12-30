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
    const step = (n, sample = false) =>
      p.evaluate(
        ([n, sample]) => {
          window.t ??= performance.now() + 100;
          while (n--) window.tick((window.t += 85));
          if (!sample) return;
          // Sample the actual framebuffer before this frame is presented.
          const small = document.createElement("canvas");
          small.width = 86;
          small.height = 51;
          const ctx = small.getContext("2d");
          ctx.drawImage(document.querySelector("canvas"), 0, 0, 86, 51);
          const pane = (x, y) => Array.from(ctx.getImageData(x, y, 1, 1).data);
          return { roof: pane(46, 7), side: pane(32, 13), front: pane(46, 34) };
        },
        [n, sample],
      );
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
    const frames = {};
    let previous = 0;
    for (const n of [1, 73, 123, 161, 190, 281]) {
      frames[n] = await step(n - previous, true);
      previous = n;
      assert.deepEqual(errors, []);
      if (process.env.PREVIEW)
        await p.screenshot({ path: "climb" + n + ".jpg" });
    }
    // Blue sky, immersed in cool mist, then daylight above the deck.
    for (const n of [73, 161, 190]) {
      for (const [r, , b] of [frames[n].roof, frames[n].side])
        assert.ok(b - r > 115 && b > 195, "daylight at step " + n);
    }
    for (const [r, , b] of Object.values(frames[123]))
      assert.ok(r > 60 && b - r < 110 && b > 100, "clouds cover all panes");
    assert.ok(frames[161].front[0] > 130, "sunlit cloud tops below");
    assert.ok(frames[281].roof[2] < 145, "dark sky in orbit");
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
