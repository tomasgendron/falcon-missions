import * as T from "three";
import calls from "./radio.json";

const { clamp, smoothstep, lerp } = T.MathUtils,
  V = T.Vector3,
  TAU = Math.PI * 2;
const distance = 8100,
  speed = 90;
const levels = {
  cadet: [33, 4, 3, 0.43, 0.55, 7],
  pilot: [28, 8, 2, 0.65, 0.85, 5],
  veteran: [25, 10, 2, 0.8, 1, 4],
  ace: [22, 12, 1, 1, 1.25, 3],
};
// Each index names an open segment between successive bulkheads.
const opposition = {
  cadet: { missiles: [0, 4, 8], front: [1, 6], damage: 22, speed: 38, hp: 1 },
  pilot: {
    missiles: [0, 2, 4, 6, 8, 10],
    front: [1, 3, 5, 9],
    damage: 39,
    speed: 78,
    hp: 1,
  },
  veteran: {
    missiles: [0, 1, 2, 3, 4, 6, 7, 8, 10],
    front: [1, 2, 4, 5, 7, 9],
    damage: 40,
    speed: 118,
    hp: 1,
  },
  ace: {
    missiles: [0, 1, 1, 2, 3, 3, 4, 5, 6, 6, 7, 8, 8, 9, 10],
    front: [0, 1, 2, 3, 4, 5, 6, 8, 9, 10],
    damage: 42,
    speed: 166,
    hp: 2,
  },
};
export function threatSummary(id) {
  const t = opposition[id];
  return (
    levels[id][1] +
    t.front.length +
    " TIEs · " +
    t.missiles.length +
    " missiles"
  );
}
export const trenchBrief = (id, split = false) => {
  const pairs = levels[id][2];
  return (
    "Shoot incoming missiles inside the amber diamonds. " +
    (opposition[id].hp === 2 ? "Each takes two hits. " : "") +
    (split
      ? "P1 faces forward, P2 aft. Both turrets rotate 360°. Expect most attacks from behind. "
      : "Watch for head-on TIEs. ") +
    pairs +
    " torpedo " +
    (pairs === 1 ? "pair" : "pairs") +
    " · Align with the port, press Space on green, then climb at full power."
  );
};

// One channel shared by the two views. An urgent call can cut in, and
// pausing a transmission retains its exact sample offset.
function makeRadio(bus) {
  let current = null,
    source,
    offset = 0,
    began,
    priority = 0,
    cool = 0;
  const buffers = new Map(),
    history = [];
  function stop() {
    if (source) {
      offset += source.context.currentTime - began;
      source.stop();
      source = null;
    }
  }
  function tick(dt) {
    cool -= dt;
    if (cool <= 0) {
      stop();
      current = null;
      return;
    }
    const out = bus();
    if (!out || dt === 0) {
      stop();
      return;
    }
    if (source || !current) return;
    const ctx = out.context;
    if (!buffers.has(current)) {
      const pcm = atob(current.wav).slice(44),
        b = ctx.createBuffer(1, pcm.length, 12000),
        arr = b.getChannelData(0);
      for (let i = 0; i < arr.length; i++)
        arr[i] = (pcm.charCodeAt(i) - 128) / 128;
      buffers.set(current, b);
    }
    const buffer = buffers.get(current);
    if (offset >= buffer.duration) return;
    source = ctx.createBufferSource();
    source.buffer = buffer;
    const gain = ctx.createGain();
    gain.gain.value = 0.5;
    source.connect(gain).connect(out);
    began = ctx.currentTime;
    source.start(0, offset);
  }
  function say(id, rank = 1) {
    if (cool > 0.18 && priority >= rank) return;
    stop();
    current = calls[id];
    offset = 0;
    cool = (atob(current.wav).length - 44) / 12000 + 0.22;
    priority = rank;
    history.push(id);
    return true;
  }
  return {
    say,
    tick,
    stop,
    history,
    get caption() {
      return current;
    },
  };
}

export function createTrench({
  getView,
  renderer,
  sortie: m,
  helm,
  stations,
  ships,
  controls,
  sound,
  hit,
  hull,
  finish,
  assist,
}) {
  const falcon = m.ship === "falcon",
    dual = stations.length === 2;
  const [half, count, pairs, accuracy, lockTime, tolerance] = levels[m.diff];
  const width = half + (falcon ? 6 : 0);
  const threats = opposition[m.diff];
  const radio = makeRadio(sound.bus);
  const scene = new T.Scene(),
    sky = new T.Color(0x010410);
  scene.background = sky;
  scene.fog = new T.FogExp2(0x3b526e, 0.0032);
  const hud = document.createElement("canvas"),
    ctx = hud.getContext("2d");
  hud.id = "runFlight";
  document.body.append(hud);
  document.body.classList.add("trench");
  document.body.classList.toggle("trenchXWing", !falcon);
  let seed = 152;
  const rnd = () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const materials = new Set(),
    geometries = new Set(),
    textures = new Set();
  function keep(set, item) {
    set.add(item);
    return item;
  }
  const mat = (color, lit = false, options = {}) =>
    keep(
      materials,
      lit
        ? new T.MeshLambertMaterial({ color, ...options })
        : new T.MeshBasicMaterial({ color, ...options }),
    );
  const geo = (g) => keep(geometries, g),
    cube = geo(new T.BoxGeometry()),
    ball = geo(new T.SphereGeometry(1, 24, 16)),
    ring = geo(new T.TorusGeometry(1, 0.055, 8, 48));
  const metal = mat(0x9099a8, true),
    black = mat(0x212938, true),
    red = mat(0xff4222),
    green = mat(0x58ff92),
    white = mat(0xfff8d8),
    amber = mat(0xffb343),
    blue = mat(0x8deeff);
  function group(parent = scene) {
    const g = new T.Group();
    parent.add(g);
    return g;
  }
  function mesh(
    parent,
    g,
    material,
    x = 0,
    y = 0,
    z = 0,
    sx = 1,
    sy = sx,
    sz = sx,
  ) {
    const o = new T.Mesh(g, material);
    parent.add(o);
    o.position.set(x, y, z);
    o.scale.set(sx, sy, sz);
    return o;
  }
  const box = (p, material, ...args) => mesh(p, cube, material, ...args);
  scene.add(new T.HemisphereLight(0xdfecff, 0x6a7aa4, 1.38));
  const sun = new T.DirectionalLight(0xffecd1, 2.4);
  sun.position.set(-9, 14, 6);
  scene.add(sun);
  const flash = new T.PointLight(0xff6226, 0, 70);
  scene.add(flash);
  function pattern(space = false) {
    const c = document.createElement("canvas");
    c.width = c.height = 1024;
    const p = c.getContext("2d");
    p.fillStyle = "#182432";
    p.fillRect(0, 0, 1024, 1024);
    for (let y = 0; y < 1024; y += 64) {
      for (let x = 0; x < 1024;) {
        const w = 32 * (1 + Math.floor(rnd() * 6)),
          b = 78 + Math.floor(rnd() * 95);
        p.fillStyle = "rgb(" + b + "," + (b + 6) + "," + (b + 14) + ")";
        p.fillRect(x + 1, y + 1, w - 2, 62);
        p.fillStyle = "#fff5";
        p.fillRect(x + 1, y + 1, w - 3, 2);
        p.fillStyle = "#0d1825a6";
        if (rnd() < 0.45)
          for (let j = 0; j < 6; j++)
            p.fillRect(x + 6, y + 8 + j * 8, w * 0.36, 4);
        for (let j = 0; j < 14; j++) {
          p.fillStyle = rnd() < 0.55 ? "#090e1826" : "#e1e8fc42";
          p.fillRect(
            x + rnd() * (w - 15),
            y + rnd() * 55,
            4 + rnd() * 10,
            2 + rnd() * 7,
          );
        }
        x += w;
      }
    }
    if (space) {
      p.fillStyle = "#0b1323";
      p.fillRect(0, 506, 1024, 12);
      for (let j = 0; j < 6000; j++) {
        p.fillStyle = rnd() < 0.5 ? "#12182699" : "#fffdce";
        p.fillRect(rnd() * 1024, rnd() * 1024, 2, 1);
      }
    }
    const map = keep(textures, new T.CanvasTexture(c));
    map.colorSpace = T.SRGBColorSpace;
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.anisotropy = 4;
    if (space) map.repeat.set(3, 1);
    return map;
  }
  const panel = mat(0xffffff, true, { map: pattern() });
  const station = group(),
    surface = mat(0xb2bbc8, true, { map: pattern(true), fog: false });
  mesh(station, geo(new T.SphereGeometry(1, 96, 64)), surface);
  const dish = group(station);
  dish.position.set(-0.29, 0.34, 0.873);
  dish.lookAt(dish.position.clone().multiplyScalar(3));
  mesh(
    dish,
    ball,
    mat(0x414c5c, true, { fog: false }),
    0,
    0,
    0.012,
    0.238,
    0.238,
    0.021,
  );
  mesh(dish, ring, mat(0x8897a6, true, { fog: false }), 0, 0, 0.02, 0.231);
  for (let j = 0; j < 3; j++)
    mesh(
      dish,
      ring,
      mat(0x606f80, true, { fog: false }),
      0,
      0,
      0.034,
      0.06 + j * 0.055,
    );
  station.position.set(0, -405, -1160);
  const stars = group(),
    skyDots = [];
  for (let j = 0; j < 3000; j++)
    skyDots.push(
      (rnd() - 0.5) * 3800,
      (rnd() - 0.5) * 2700,
      -700 - rnd() * 1000,
    );
  const starMap = geo(new T.BufferGeometry());
  starMap.setAttribute("position", new T.Float32BufferAttribute(skyDots, 3));
  stars.add(
    new T.Points(
      starMap,
      keep(
        materials,
        new T.PointsMaterial({
          size: 1.25,
          sizeAttenuation: false,
          fog: false,
          color: 0xbfcdfb,
        }),
      ),
    ),
  );
  if (dual) stars.add(stars.children[0].clone().rotateY(Math.PI));
  const streaks = group();
  for (let i = 0; i < 90; i++) {
    const a = rnd() * TAU,
      l = rnd() * 80 + 8;
    box(streaks, blue, Math.sin(a) * l, Math.cos(a) * l, -65, 0.12, 0.12, 90);
  }
  // Recycle five 192 m sections. Static detail is batched by material.
  const floor = group(),
    tile = 192,
    sections = [];
  const dummy = new T.Object3D();
  for (let j = 0; j < 5; j++) {
    const section = group(floor),
      batches = new Map();
    sections.push(section);
    function add(material, x, y, z, w, h, d, angle = 0) {
      if (!batches.has(material)) batches.set(material, []);
      dummy.position.set(x, y, z);
      dummy.scale.set(w, h, d);
      dummy.rotation.z = angle;
      dummy.updateMatrix();
      batches.get(material).push(dummy.matrix.clone());
    }
    for (let k = 0; k < 4; k++) {
      const z = -24 - 48 * k;
      add(panel, 0, -26, z, 2 * width, 2, 48);
      for (let side of [-1, 1]) {
        const x = side * width;
        add(panel, x + side * 3, 0, z, 6, 50, 48);
        add(panel, x + side * 47, 18, z, 94, 14, 48);
        for (let h = 0; h < 32; h++)
          add(
            metal,
            x + side * (4 + rnd() * 85),
            25,
            z - 21 + rnd() * 42,
            4 + rnd() * 8,
            1 + rnd() * 9,
            1 + rnd() * 9,
          );
        for (let h of [-21, -11, 13, 22]) {
          add(black, x - side * 0.5, h, z, 1.5, 2.5, 48);
          for (const d of [-0.55, 0.55])
            add(metal, x - side * 1.3, h + d, z, 0.55, 0.46, 48);
        }
        for (let h of [-18, 0, 17]) {
          for (let r = 0; r < 8; r++) {
            const off = z - 21 + r * 6;
            add(
              r % 3 ? metal : panel,
              x,
              h,
              off,
              2 + rnd() * 3,
              3 + rnd() * 6,
              5.6,
            );
            if (r % 3 === 0) add(black, x - side * 2, h, off, 2, 8, 1.3);
            if (h === 0 || r % 2 === 0)
              add(
                h === 0 ? white : amber,
                x - side * 2.6,
                h - 3.5,
                off,
                0.35,
                0.32,
                3,
              );
          }
        }
        for (let r = 0; r < 42; r++)
          add(
            r % 4 ? metal : black,
            x - side * (0.7 + rnd()),
            -21 + 42 * rnd(),
            z - 23 + rnd() * 46,
            rnd() * 2.8,
            rnd() * 3,
            rnd() * 5,
          );
        add(black, x * 0.67, -25, z, 3, 1.6, 48);
        for (let r = 0; r < 6; r++)
          add(blue, x * 0.67, -24.1, z + 20 - r * 8, 0.4, 0.15, 4);
        add(metal, x * 0.94, -22.8, z, 9, 3, 48, -side * 0.8);
        for (let r = 0; r < 3; r++)
          add(white, side * (1 + r * 0.82), -24.9, z + r * 1.05, 0.9, 0.2, 0.7);
      }
    }
    for (const [material, matrices] of batches) {
      const batch = new T.InstancedMesh(cube, material, matrices.length);
      matrices.forEach((a, k) => batch.setMatrixAt(k, a));
      section.add(batch);
    }
  }
  // Extend the detailed trench behind the lower turret.
  if (dual)
    for (const original of sections.slice(0, 3)) {
      const copy = original.clone();
      floor.add(copy);
      sections.push(copy);
    }
  // Objects are positioned relative to the player to keep precision at speed.
  const gates = [],
    targets = [],
    particles = [],
    bolts = [],
    player = ships.player;
  scene.add(player);
  player.visible = true;
  const port = group(floor);
  box(port, black, 0, -24, 0, 21, 2, 25);
  for (let i = 0; i < 4; i++) {
    const r = mesh(
      port,
      ring,
      i === 2 ? red : metal,
      0,
      -22.8 + i * 0.19,
      0,
      8 - i * 1.25,
    );
    r.rotation.x = Math.PI / 2;
  }
  const core = mesh(port, ball, red, 0, -23, 0, 4, 0.8, 4);
  for (let i = 0; i < 12; i++) {
    const a = (i * TAU) / 12;
    box(port, amber, 9 * Math.cos(a), -22, 9 * Math.sin(a), 0.7, 0.5, 0.7);
  }
  const route = [
    850, 1610, 2420, 3030, 3740, 4270, 4980, 5530, 6120, 6650, 7110,
  ];
  route.forEach((at, i) => {
    const top = [
        true,
        false,
        true,
        true,
        false,
        true,
        false,
        false,
        true,
        false,
        true,
      ][i],
      side = top ? 1 : -1;
    const g = group(floor);
    box(g, panel, 0, side * 12, 0, width * 2, 26, 10);
    box(g, black, 0, side * 1, 5, width * 2, 4, 1);
    for (let x = -width + 2; x < width; x += 4) {
      box(g, amber, x, side * 1, 5.6, 1.2, 4, 0.3, -0.46);
      box(g, metal, x, side * 13, 5.2, 1.3, 18, 1);
      box(g, red, x, side * 3.6, 5.4, 2, 0.7, 0.6);
    }
    for (let s of [-1, 1])
      box(g, white, s * width * 0.84, -side * 11, 4, 0.5, 13, 0.8);
    gates.push({ at, side, g, passed: false });
  });
  for (let i = 0; i < 29; i++) {
    const at = 240 + i * 255 + rnd() * 92,
      g = group(floor),
      side = i % 2 ? 1 : -1;
    if (route.some((d) => Math.abs(d - at) < 100)) continue;
    g.position.set(side * (width - 6), i % 3 ? 9 : -12, 0);
    box(g, black, side * 2, -3, 0, 7, 9, 9);
    box(g, panel, 0, 0, 0, 6, 5, 7);
    const head = group(g);
    box(head, metal, 0, 2, 0, 5, 3, 5);
    box(head, red, 0, 2, 2.6, 3, 0.6, 0.3);
    for (let s of [-1, 1]) {
      box(head, black, 1.6 * s, 3, 4, 0.8, 0.8, 7);
      box(head, green, 1.6 * s, 3, 7.6, 0.63, 0.63, 0.3);
    }
    targets.push({ g, at, head, hp: 2, cool: rnd(), radius: 4.2 });
  }
  for (let i = 0; i < count; i++) {
    let g = ships.tie.clone();
    g.visible = false;
    scene.add(g);
    targets.push({
      g,
      at: i === 0 ? -320 : 140 + (i - 1) * (6600 / (count - 1)),
      intercept: i === 0,
      hp: 2,
      tie: true,
      cool: 0.4,
      radius: 3.5,
      side: i % 2 ? 1 : -1,
      phase: rnd() * TAU,
    });
  }

  const views = stations.map((s, i) => ({
    s,
    cam: new T.PerspectiveCamera(dual ? 76 : 68, 1, 0.2, 3400),
    slot: i,
    kick: 0,
    sight: new T.Vector2(),
  }));
  // Camera-mounted cockpit. Its instruments and the HUD read the same flight state.
  function makeCockpit(cam) {
    scene.add(cam);
    const frame = group(cam);
    frame.visible = false;
    const graphite = mat(0x151922, true),
      rubber = mat(0x080c11, true),
      steel = mat(0x485666, true),
      aluminum = mat(0x9b9c9b, true);
    const screens = mat(0x04131b),
      signal = mat(0xff572d),
      brass = mat(0xffb040);
    // A short section of the nose seen through the glass, below the gunsight.
    const nose = group(frame);
    box(nose, aluminum, 0, -0.74, -2.62, 0.54, 0.21, 2.44);
    box(nose, graphite, 0, -0.632, -2.61, 0.32, 0.008, 1.88);
    for (let i = 0; i < 6; i++)
      box(nose, steel, 0, -0.624, -2.1 - i * 0.22, 0.28, 0.014, 0.17);
    for (const side of [-1, 1]) {
      box(nose, steel, side * 0.25, -0.68, -2.62, 0.025, 0.13, 2.42);
      const rail = group(frame);
      rail.position.set(side * 1.18, 0.09, -1.52);
      rail.rotation.z = -side * 0.43;
      box(rail, rubber, 0, 0, 0, 0.117, 2.85, 0.12);
      box(rail, steel, 0, 0, 0.061, 0.087, 2.84, 0.028);
      box(rail, graphite, 0, 0, 0.08, 0.072, 2.84, 0.017);
      box(rail, aluminum, side * 0.039, 0, 0.081, 0.005, 2.84, 0.008);
      for (let i = -3; i <= 3; i++) {
        box(rail, rubber, 0, i * 0.35, 0.09, 0.098, 0.065, 0.02);
        mesh(rail, ball, steel, 0, i * 0.35, 0.102, 0.014);
      }
      const sill = group(frame);
      sill.position.set(side * 1.07, -0.52, -1.16);
      sill.rotation.z = side * 0.28;
      box(sill, graphite, 0, 0, 0, 1.24, 0.19, 0.3);
      box(sill, steel, 0, 0.102, -0.04, 1.21, 0.036, 0.09);
      box(sill, rubber, 0, 0.131, -0.04, 1.24, 0.03, 0.09);
      for (let i = 0; i < 9; i++)
        box(
          sill,
          i === 2 ? brass : steel,
          (i - 4) * 0.08,
          0.01,
          0.155,
          0.05,
          0.024,
          0.015,
        );
    }
    box(frame, rubber, 0, -0.64, -1.1, 1.44, 0.44, 0.21);
    box(frame, steel, 0, -0.45, -1.1, 1.42, 0.05, 0.22);
    box(frame, graphite, 0, -0.438, -1.08, 1.46, 0.047, 0.23);
    box(frame, graphite, 0, -0.72, -0.99, 2.7, 0.35, 0.08);
    const gauges = [];
    for (const side of [-1, 1]) {
      const bank = group(frame);
      bank.position.set(side * 0.444, -0.582, -0.982);
      bank.rotation.y = -side * 0.14;
      box(bank, steel, 0, 0, 0, 0.405, 0.203, 0.038);
      box(bank, rubber, 0, 0, 0.022, 0.395, 0.192, 0.02);
      for (let j = 0; j < 3; j++)
        for (let i = 0; i < 8; i++) {
          const x = (i - 3.5) * 0.045,
            y = 0.055 - j * 0.055;
          box(bank, graphite, x, y, 0.04, 0.038, 0.043, 0.016);
          if (j === 0)
            gauges.push({
              side,
              i,
              light: box(
                bank,
                side < 0 ? blue : brass,
                x,
                y,
                0.051,
                0.029,
                0.016,
                0.007,
              ),
            });
          else
            box(
              bank,
              (j * 9 + i + side) % 4 === 0 ? signal : i % 3 ? steel : white,
              x,
              y,
              0.051,
              0.023,
              0.012,
              0.012,
            );
        }
    }
    box(frame, graphite, 0, -0.57, -0.962, 0.42, 0.309, 0.05);
    box(frame, steel, 0, -0.559, -0.93, 0.355, 0.239, 0.012);
    box(frame, screens, 0, -0.559, -0.92, 0.338, 0.224, 0.012);
    const dial = group(frame);
    dial.position.set(0, -0.53, -0.909);
    for (const side of [-1, 1]) {
      box(dial, blue, side * 0.096, 0, 0, 0.09, 0.004, 0.005);
      box(dial, blue, side * 0.043, 0, 0, 0.003, 0.055, 0.006);
    }
    for (let i = 0; i < 9; i++)
      box(
        frame,
        blue,
        (i - 4) * 0.034,
        -0.481,
        -0.909,
        0.003,
        i % 2 ? 0.015 : 0.009,
        0.004,
      );
    const marks = mesh(dial, ring, amber, 0, 0, 0, 0.022);
    // Batch the fixed hardware by surface. Only the dial and gauge lamps move.
    const fixed = new Map(),
      moving = new Set(gauges.map((g) => g.light));
    frame.updateMatrixWorld(true);
    frame.traverse((o) => {
      if (!o.isMesh || o.parent === dial || moving.has(o)) return;
      if (!fixed.has(o.material)) fixed.set(o.material, []);
      fixed.get(o.material).push(o);
    });
    const local = frame.matrixWorld.clone().invert();
    for (const [surface, parts] of fixed) {
      const batch = new T.InstancedMesh(
        parts[0].geometry,
        surface,
        parts.length,
      );
      parts.forEach((part, i) => {
        batch.setMatrixAt(i, part.matrixWorld.premultiply(local));
        part.removeFromParent();
      });
      frame.add(batch);
    }
    frame.position.y = 0.055;
    return {
      frame,
      update() {
        frame.scale.x = cam.aspect / 1.65;
        dial.rotation.z = tip * 0.7;
        marks.material = armed ? green : amber;
        for (const { side, i, light } of gauges)
          light.visible =
            i < 8 * (side < 0 ? m.shield / m.shieldMax : helm.throttle / 10);
      },
    };
  }
  const cockpit = falcon ? null : makeCockpit(views[0].cam);
  const inCockpit = () =>
    !!cockpit &&
    getView() === "cockpit" &&
    phase !== "Impact" &&
    phase !== "Detonation";
  function setView(v, firstPerson) {
    const { cam } = v;
    const ratio = (dual ? innerWidth / 2 : innerWidth) / innerHeight;
    const fov = firstPerson ? 74 : dual ? 76 : 68;
    if (cam.aspect !== ratio || cam.fov !== fov) {
      cam.aspect = ratio;
      cam.fov = fov;
      cam.updateProjectionMatrix();
    }
    if (cockpit) {
      cockpit.frame.visible = firstPerson;
      if (firstPerson) cockpit.update();
    }
  }

  const pos = m.pos.set(0, 0, 0);
  let phase = "Approach",
    time = 0,
    travel = -1080,
    lock = 0,
    armed = false,
    launch = false,
    damage = 0,
    near = 0,
    warning = "",
    msg = "",
    msgTime = 0,
    lastHit = -30,
    escaped = false,
    exitHeight = 0,
    aligned = false,
    tip = 0,
    lastWarning = -1,
    climb = 0,
    runSpeed = speed;
  m.torpedoes = pairs;
  // Soft additive light around hot metal, bolts and the expanding debris field.
  const glowCanvas = document.createElement("canvas");
  glowCanvas.width = glowCanvas.height = 128;
  const gc = glowCanvas.getContext("2d"),
    grad = gc.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [at, color] of [
    [0, "#fff"],
    [0.12, "#ffffffb0"],
    [0.38, "#ffffff38"],
    [1, "#ffffff00"],
  ])
    grad.addColorStop(at, color);
  gc.fillStyle = grad;
  gc.fillRect(0, 0, 128, 128);
  const glowMap = keep(textures, new T.CanvasTexture(glowCanvas)),
    lights = new Map();
  function glow(parent, color, diameter, x = 0, y = 0, z = 0) {
    if (!lights.has(color))
      lights.set(
        color,
        keep(
          materials,
          new T.SpriteMaterial({
            map: glowMap,
            color,
            transparent: true,
            blending: T.AdditiveBlending,
            depthWrite: false,
            fog: false,
          }),
        ),
      );
    const o = new T.Sprite(lights.get(color));
    o.position.set(x, y, z);
    o.scale.setScalar(diameter);
    parent.add(o);
    return o;
  }
  const torps = [-1, 1].map((s) => {
    const g = group();
    mesh(g, ball, white, 0, 0, 0, 0.56);
    glow(g, 0xff5321, 4, 0, 0, 1);
    mesh(g, ball, red, 0, 0, 4, 0.28, 0.28, 4);
    g.visible = false;
    return g;
  });
  const tracker = new V(),
    dest = new V(),
    clock = new Set();
  function once(id, condition, rank = 1) {
    if (!condition || clock.has(id)) return;
    // Allow the encouragement a short retry window after a missed shot.
    if (radio.say(id, rank) || id !== 8) clock.add(id);
  }
  function change(name) {
    phase = name;
    time = 0;
  }
  function burst(p, mult = 1, stationary = true) {
    const g = group();
    g.position.copy(p);
    mesh(g, ball, white);
    mesh(g, ball, amber, 0, 0, 0, 0.85);
    for (let i = 0; i < 20; i++) {
      const vel = new V(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize();
      const o = box(
        g,
        i % 3 === 0 ? red : i % 2 ? white : amber,
        0,
        0,
        0,
        0.14,
        0.14,
        1.6,
      );
      o.lookAt(vel);
      o.userData.vel = vel.multiplyScalar(13 + rnd() * 27);
    }
    const halo = glow(g, 0xff8832, 31);
    particles.push({ g, mult, age: 0, stationary, halo });
    flash.position.copy(p);
    flash.intensity = 4500 * mult;
  }
  function effects(dt, advance) {
    flash.intensity *= Math.exp(-dt * 7);
    for (let i = particles.length - 1; i >= 0; i--) {
      const a = particles[i],
        t = (a.age += dt);
      if (t > 0.95) {
        scene.remove(a.g);
        particles.splice(i, 1);
        continue;
      }
      if (a.stationary) a.g.position.z += advance;
      a.g.scale.setScalar(a.mult);
      a.g.children[0].scale.setScalar(
        5 * Math.sin(Math.PI * clamp(t * 3, 0, 1)),
      );
      a.g.children[1].scale.setScalar(
        4 * Math.sin(Math.PI * clamp(t * 1.8, 0, 1)),
      );
      a.halo.scale.setScalar(32 * (1 - t));
      for (const o of a.g.children.slice(2, -1)) {
        o.position.addScaledVector(o.userData.vel, dt);
        o.scale.multiplyScalar(Math.exp(-dt * 2.6));
      }
    }
  }
  // Trigger in open segments with sufficient room on the launch side. An attack can never start
  // behind a solid bulkhead. Once launched, it keeps closing at zero throttle.
  const missiles = [],
    attackers = [],
    defence = {
      intercepted: 0,
      impacts: 0,
      frontShots: 0,
      frontKills: 0,
      aftShots: 0,
      aftKills: 0,
      aftIntercepted: 0,
    };
  const shell = geo(new T.CylinderGeometry(0.45, 0.53, 3.2, 12));
  const cone = geo(new T.ConeGeometry(0.5, 1.2, 12));
  const casing = mat(0xc8c8bd, true),
    exhaust = mat(0xff953e);
  const missileShape = () => {
    const g = group();
    mesh(g, shell, casing).rotation.x = Math.PI / 2;
    mesh(g, cone, red, 0, 0, 2.12).rotation.x = Math.PI / 2;
    mesh(g, ball, white, 0, 0, 2.6, 0.21);
    for (let s of [-1, 1]) {
      box(g, black, s * 0.76, 0, -1.21, 1.25, 0.12, 1.36);
      box(g, black, 0, s * 0.76, -1.21, 0.12, 1.25, 1.36);
      box(g, exhaust, s * 1.38, 0, -1.21, 0.15, 0.16, 1.3);
    }
    mesh(g, ball, amber, 0, 0, -2.9, 0.34, 0.34, 2.1);
    glow(g, 0xff5f1a, 9, 0, 0, 2.72);
    glow(g, 0xff9d36, 8, 0, 0, -3.5);
    for (let i = 0; i < 5; i++)
      glow(g, 0xee7438, 3.2 - i * 0.46, 0, 0, -6 - i * 2.4);
    return g;
  };
  for (const [i, segment] of threats.missiles.entries()) {
    const start = segment ? route[segment - 1] : 0,
      end = route[segment];
    const paired = segment === threats.missiles[i - 1];

    // Each Ace pair sends its first missile forward and second aft.
    // Segment 5 adds the fifth frontal attack. On other levels send two
    // of every three missiles up the trench from behind.
    const aft =
      dual &&
      (threats.hp === 2
        ? segment !== threats.missiles[i + 1] && segment !== 5
        : i % 3 !== 1);
    let at = start + (segment === 0 ? 160 : 70) + (paired ? 68 : 0);
    let range = Math.min(355, end - at - 35);
    if (aft) {
      // Leave room to close before the next gate at full throttle.
      range = Math.min(
        390,
        (end - start - 50) / (1 + speed / (speed + threats.speed)),
      );
      at = segment ? start + range + 22 : 350;
    }
    const g = missileShape();
    g.visible = false;
    const t = {
      g,
      missile: true,
      aft,
      sign: aft ? 1 : -1,
      speed: threats.speed + (aft ? 2 * speed : 0),
      at,
      range,
      hp: threats.hp,
      radius: 2.35,
      side: i % 2 ? 1 : -1,
      lift: [1, -1, -1, 1][i % 4],
      previous: new V(),
      eta: Infinity,
    };
    missiles.push(t);
    targets.push(t);
  }
  for (const [i, segment] of threats.front.entries()) {
    const start = segment ? route[segment - 1] : 0,
      end = route[segment];
    const g = ships.tie.clone();
    scene.add(g);
    g.visible = false;
    const at = start + Math.min(210, end - start - 333);
    const t = {
      g,
      at,
      front: true,
      tie: true,
      hp: 2,
      radius: 3.5,
      side: i % 2 ? -1 : 1,
      lift: i % 3 === 0 ? 1 : -1,
      cool: 0.2,
      flown: 0,
      previous: new V(),
    };
    attackers.push(t);
    targets.push(t);
  }

  const pursuers = [];
  if (dual) {
    // Redistribute the existing fighters without changing mission totals.
    for (const t of targets) {
      if (!t.tie || t.intercept || (t.front && attackers.indexOf(t) % 3 !== 1))
        continue;
      pursuers.push(t);
    }
    let prior = -1;
    pursuers.forEach((t, i) => {
      const segment = Math.floor((i * route.length) / pursuers.length);
      const start = segment ? route[segment - 1] : 0;
      const second = segment === prior;
      prior = segment;
      const range = Math.min(380, route[segment] - start - (second ? 165 : 70));
      Object.assign(t, {
        aft: true,
        front: false,
        range,
        at: i === 0 ? 100 : start + range + (second ? 130 : 22),
        lift: i % 2 ? 1 : -1,
        side: i % 2 ? -1 : 1,
        flown: 0,
        previous: new V(),
        cool: 0.2,
      });
    });
  }
  let warningBeep = 0;
  function advanceMissile(t, dt) {
    const g = t.g,
      p = g.position;
    if (!g.visible) {
      p.set(t.side * (width - 5), t.lift * 12, t.sign * t.range);
      g.visible = true;
      warningBeep = 0;
    }
    t.previous.copy(p);
    const closing = t.speed - t.sign * runSpeed;
    // Keep steering on final approach. Scale the remaining offset by range.
    const fraction = Math.max(0, 1 - (closing * dt) / Math.abs(p.z));
    p.z -= t.sign * closing * dt;
    const gain = 1 - Math.pow(fraction, 0.55);
    p.x = lerp(p.x, pos.x, gain);
    p.y = lerp(p.y, pos.y, gain);
    t.eta = Math.max(0, (t.sign * p.z) / closing);
    g.lookAt(pos);
    g.rotateZ(m.t * 4);
  }
  function resolveMissiles(dt) {
    warningBeep -= dt;
    let nearest = Infinity;
    for (const t of missiles) {
      if (!t.g.visible) continue;
      if (t.sign * t.g.position.z <= 2.5) {
        t.g.visible = false;
        t.hp = 0;
        defence.impacts++;
        burst(pos.clone().add(new V(0, 0, t.sign * 8)), 1.4);
        sound.blast(0.7, 0.72);
        damageShip(threats.damage, true);
        msg = "Missile hit";
        msgTime = 1;
        if (m.over) return;
      } else nearest = Math.min(nearest, t.eta);
    }
    if (nearest < Infinity && warningBeep <= 0) {
      sound.beep(nearest < 1 ? 1080 : 760);
      warningBeep = clamp(nearest * 0.25, 0.16, 0.65);
    }
  }
  function flyAttack(t, dt) {
    // sign points along the attack toward the ship.
    const p = t.g.position,
      sign = t.aft ? -1 : 1,
      range = t.range ?? 300;
    if (!t.g.visible) {
      t.g.visible = true;
      p.set(t.side * (width - 7), t.lift * 11, -sign * range);
    }
    t.previous.copy(p);
    t.flown +=
      dt *
      (t.aft ? 190 + accuracy * 26 - runSpeed : runSpeed + 54 + accuracy * 36);
    const approach = smoothstep(t.flown, 0, range - 87);
    const evade = smoothstep(t.flown, range - 76, range + 10);
    const x = lerp(t.side * (width - 7), pos.x * 0.65 + t.side * 4, approach);
    p.set(
      lerp(x, t.side * (width - 6), evade),
      lerp(t.lift * 11, pos.y * 0.64, approach) + evade * t.lift * 6,
      sign * (t.flown - range),
    );
    // A pursuing fighter can follow the Falcon through the next gate.
    if (t.aft) {
      for (const gate of gates) {
        const gap = Math.abs(travel - gate.at - p.z);
        if (gap < 82) p.y = lerp(-gate.side * 11, p.y, smoothstep(gap, 12, 82));
      }
    }
    if (sign * p.z > 95) {
      t.g.visible = false;
      t.hp = 0;
      return;
    }
    if (sign * p.z < -76) t.g.lookAt(pos);
    else t.g.lookAt(p.clone().add(new V(t.side * 0.65 * (1 - evade), 0, sign)));
    t.g.rotateZ(t.side * (0.18 * Math.sin(t.flown * 0.025) + 0.73 * evade));
    if (sign * p.z > -76 || sign * p.z < -256 || (t.cool -= dt) > 0) return;
    t.cool = 1.06 - 0.69 * accuracy;
    const spread = 1.8 + (1 - accuracy) * 9;
    dest.copy(pos);
    dest.x += (rnd() - 0.5) * spread;
    dest.y += (rnd() - 0.5) * spread;
    // Compensate for scrolling so aft bolts can catch the ship.
    const velocity = t.aft ? 160 + 2 * speed : 160;
    dest.z -= (runSpeed * Math.abs(p.z)) / (velocity + sign * runSpeed);
    const dir = dest.sub(p).normalize();
    for (const side of [-1, 1])
      fire(
        true,
        p.clone().add(new V(side * 0.5, -0.45, sign)),
        dir,
        0,
        velocity,
      );
    defence[t.aft ? "aftShots" : "frontShots"]++;
    sound.enemy();
  }

  function damageShip(amount, missile = false) {
    if (m.over || (!missile && m.t - lastHit < 0.43)) return;
    lastHit = m.t;
    damage = 0.55;
    hit(amount);
    if (m.t > 16 && m.t < 88 && !warning) once(6, true, 1);
  }
  // Expand a finite bolt into a camera-facing strip per view. The core stays
  // narrow and readable at range, while the red/green scatter fades at the edges.
  const strip = geo(new T.PlaneGeometry(2, 1));
  function pulseMaterial(color) {
    return keep(
      materials,
      new T.ShaderMaterial({
        uniforms: { tint: { value: new T.Color(color) } },
        transparent: true,
        side: T.DoubleSide,
        depthWrite: false,
        blending: T.AdditiveBlending,
        vertexShader: `
        varying vec2 beam;
        varying float intensity;
        void main(){
          vec3 a=modelViewMatrix[3].xyz;
          vec3 axis=modelViewMatrix[2].xyz;
          vec3 lateral=cross(axis,a);
          lateral=length(lateral)>.00001 ? normalize(lateral) : vec3(1.,0.,0.);
          vec3 p=a+axis*uv.y;
          float depth=max(0.,-p.z);
          float width=.52+depth*.007;
          p+=position.x*width*lateral;
          gl_Position=projectionMatrix*vec4(p,1.);
          beam=vec2(position.x,uv.y);
          intensity=1.-.88*smoothstep(45.,285.,depth);
        }`,
        fragmentShader: `
        varying vec2 beam;
        varying float intensity;
        uniform vec3 tint;
        void main(){
          float taper=smoothstep(0.,.045,beam.y)*(1.-smoothstep(.72,1.,beam.y));
          float d=abs(beam.x)/(.5+.5*taper);
          float core=1.-smoothstep(.012,.064+fwidth(beam.x)*.36,d);
          float halo=exp(-d*5.)+.32*exp(-d*2.9);
          float tail=1.-.27*beam.y;
          vec3 energy=tint*(halo+.45*exp(-d*15.))+vec3(1.,.92,.82)*core;
          gl_FragColor=vec4(energy,tail*taper*intensity);
        }`,
      }),
    );
  }
  const rebelPulse = pulseMaterial(0xff2816),
    imperialPulse = pulseMaterial(0x32ff53);
  function tracer(parent, enemy, x = 0, length = 1) {
    const beam = mesh(
      parent,
      strip,
      enemy ? imperialPulse : rebelPulse,
      x,
      0,
      0,
      1,
      1,
      length,
    );
    // The shader expands the strip beyond its untransformed plane bounds.
    beam.frustumCulled = false;
    beam.renderOrder = 2;
  }
  const muzzleLight = new T.PointLight(0xff3614, 0, 11, 1.45);
  if (!falcon) scene.add(muzzleLight);
  const cannonLights = ships.muzzles.map((tip) => glow(tip, 0xff4516, 0));

  function fireWingVolley(point) {
    // Independent paths, one damage and accuracy event per trigger pulse.
    const volley = { hit: false };
    for (const muzzle of ships.muzzles) {
      const g = group(),
        origin = muzzle.getWorldPosition(new V());
      const dir = point.clone().sub(origin).normalize();
      g.position.copy(origin);
      // The group is the leading edge. Its positive Z axis points back to the barrel.
      tracer(g, false);
      glow(g, 0xff4826, 0.75);
      bolts.push({
        g,
        dir,
        enemy: false,
        side: 0,
        life: 1.45,
        muzzle,
        origin,
        volley,
      });
    }
  }
  function stretchWingBolt(b, head) {
    // Let the tail clear the moving muzzle before the whole pulse flies free.
    const tail = b.muzzle.getWorldPosition(tracker);
    const span = tail.distanceTo(head);
    if (span > 32) tail.copy(head).sub(b.dir);
    b.g.lookAt(tail);
    b.g.scale.z = Math.min(32, span);
  }
  function fire(enemy, origin, dir, side = 0, velocity = enemy ? 160 : 460) {
    const g = group();
    g.position.copy(origin);
    g.lookAt(origin.clone().add(dir));
    for (const side of enemy ? [0] : [-0.85, 0.85]) {
      tracer(g, enemy, side, 7);
      glow(g, enemy ? 0x86ff7d : 0xff5327, 1.05, side, 0, 7);
    }
    bolts.push({ g, dir: dir.clone(), enemy, side, velocity, life: 1.45 });
  }
  function simulateBolts(dt, advance) {
    for (let i = bolts.length - 1; i >= 0; i--) {
      let b = bolts[i],
        p = b.g.position,
        old = p.clone();
      p.addScaledVector(b.dir, dt * (b.velocity ?? 460));
      p.z += advance;
      if (b.muzzle) stretchWingBolt(b, p);
      const path = new T.Line3(old, p);
      // Sweep in relative coordinates so a fast projectile cannot tunnel through a bolt.
      const contact = (t) => {
        if (!t.previous) return touches(t.g.position, t.radius);
        const a = old.clone().sub(t.previous),
          b = p.clone().sub(t.g.position);
        const delta = b.sub(a),
          f = clamp(-a.dot(delta) / Math.max(1e-8, delta.lengthSq()), 0, 1);
        return a.addScaledVector(delta, f).lengthSq() <= t.radius * t.radius;
      };
      const touches = (point, r) =>
        path.closestPointToPoint(point, true, tracker).distanceTo(point) < r;
      let remove =
        b.volley?.hit ||
        (b.life -= dt) < 0 ||
        Math.abs(p.x) > width ||
        Math.abs(p.y) > 27;
      // A surviving bulkhead stops fire on either side of the opening.
      for (const gate of gates) {
        const z = travel - gate.at;
        if ((z - old.z - advance) * (z - p.z) > 0) continue;
        if (p.y * gate.side > -1) {
          remove = true;
          break;
        }
      }
      if (remove) {
        scene.remove(b.g);
        bolts.splice(i, 1);
        continue;
      }
      if (b.enemy) {
        if (touches(pos, falcon ? 3.55 : 2.9)) {
          damageShip(2.2 + accuracy * 3.3);
          remove = true;
        }
      } else {
        for (let t of targets)
          if (t.g.visible && t.hp > 0 && contact(t)) {
            if (b.volley) b.volley.hit = true;
            m.hits++;
            m.score += 20;
            remove = true;
            if (--t.hp === 0) {
              m.score += t.missile ? 130 : t.tie ? 180 : 85;
              if (t.missile) {
                defence.intercepted++;
                if (t.aft) defence.aftIntercepted++;
                msg = "Missile intercepted  +150";
                msgTime = 0.75;
              }
              if (t.front) defence.frontKills++;
              if (t.aft && t.tie) defence.aftKills++;
              if (t.tie) {
                m.kills++;
                m.killsByPlayer++;
                m[b.side ? "p2Kills" : "p1Kills"]++;
              }
              burst(t.g.position);
              sound.blast(0.42, 0.96);
              t.g.visible = false;
            } else burst(t.g.position, 0.27);
            break;
          }
      }
      if (remove) {
        scene.remove(b.g);
        bolts.splice(i, 1);
      }
    }
  }
  function positionTargets(dt, combat) {
    for (const t of targets) {
      const g = t.g,
        p = g.position,
        z = travel - t.at;
      if (t.missile || t.front || t.aft) {
        if (!combat || z < 0 || t.hp <= 0) {
          g.visible = false;
          continue;
        }
        if (t.missile) advanceMissile(t, dt);
        else flyAttack(t, dt);
        continue;
      }
      g.visible =
        combat &&
        t.hp > 0 &&
        (t.tie ? z >= 0 && z < (t.intercept ? 340 : 1040) : z > -485 && z < 66);
      if (!g.visible) continue;
      if (t.intercept) {
        p.set(-8 + z * 0.04, 7 + pos.y * 0.84, (z - 225) * 1.4);
        g.lookAt(pos);
        g.rotateZ(z * 0.007);
      } else if (t.tie) {
        const u = z / 1040;
        p.set(
          t.side * (width * 0.39 + 3 * Math.sin(t.phase + u * 16)),
          7 * Math.cos(t.phase + u * 13),
          u < 0.58
            ? lerp(86, -125, smoothstep(u, 0, 0.58))
            : lerp(-125, 110, smoothstep(u, 0.58, 1)),
        );
        // Bank through a continuous turn after overtaking.
        const turn = smoothstep(u, 0.36, 0.57);
        g.rotation.set(
          0,
          t.side * Math.PI * (1 - turn),
          0.36 * Math.sin(u * 16),
        );
        if (u > 0.56) {
          g.lookAt(pos);
          g.rotateZ(0.36 * Math.sin(u * 16));
        }
        if (u > 0.24 && u < 0.56) continue;
      } else {
        p.z = z;
        t.head.lookAt(pos);
      }
      const range = p.distanceTo(pos);
      if (range > 215 || range < 38 || (t.cool -= dt) > 0) continue;
      t.cool = (t.tie ? 2.3 : 1.55) + (1 - accuracy) * 1.1;
      const intercept = range / (160 + Math.sign(-p.z) * runSpeed);
      dest.copy(pos);
      dest.z -= runSpeed * intercept;
      const spread = 5 + 12 * (1 - accuracy);
      dest.x += (rnd() - 0.5) * spread;
      dest.y += (rnd() - 0.5) * spread;
      fire(true, p, dest.sub(p).normalize());
      sound.enemy();
    }
  }
  function blocked(a, b) {
    return gates.some(({ at, side }) => {
      const z = travel - at;
      if ((z - a.z) * (z - b.z) >= 0) return false;
      return lerp(a.y, b.y, (z - a.z) / (b.z - a.z)) * side > -1;
    });
  }
  // Keep raw mouse offsets independent of each station’s initial bearing.
  const viewYaw = (v) =>
    (v.s.spin?.yaw || 0) + (dual && v.slot === 1 ? Math.PI : 0);
  const facesAft = (v) => Math.cos(viewYaw(v)) < 0;
  function gunView(v, dt, fireEnabled) {
    const { cam, s, slot } = v;
    v.kick = Math.max(0, v.kick - dt);
    const firstPerson = inCockpit();
    setView(v, firstPerson);
    const spin = falcon ? s.spin : null;
    const yaw = viewYaw(v),
      pitch = spin?.pitch || 0;
    const turn = dual ? 0 : clamp(-pos.x * 0.003, -0.1, 0.1);
    cam.position.copy(pos);
    const pull = phase === "Escape" ? 0.12 * smoothstep(time, 0, 2) : 0;
    cam.position.add(
      new V(
        0,
        dual ? (slot ? -2 : 2) : 4,
        dual ? 0 : falcon ? 18 : 15,
      ).applyEuler(
        new T.Euler(
          phase === "Approach"
            ? -0.42 * (1 - smoothstep(travel, -960, -180))
            : pull,
          -yaw,
          0,
          "YXZ",
        ),
      ),
    );
    cam.rotation.set(
      pitch -
        (dual ? 0 : 0.047) -
        (dual ? Math.cos(yaw) : 1) *
          (0.42 * (1 - smoothstep(travel, -960, -180)) - pull),
      -yaw,
      turn,
      "YXZ",
    );
    if (firstPerson) {
      cam.position.copy(pos);
      cam.position.y += 0.55;
      cam.position.z += 0.2;
      cam.rotation.z = -tip * 0.54;
      cam.rotation.x += 0.047 + climb * 0.026;
    }
    cam.position.x += damage * Math.sin(m.t * 104);
    cam.position.y += damage * Math.cos(m.t * 90);
    if (phase === "Impact") {
      const torpedoZ = torps[0].position.z,
        torpedoY = torps[0].position.y;
      cam.position.set(
        5,
        torpedoY + 6 + smoothstep(time, 1.6, 2.24) * 17,
        torpedoZ + 23,
      );
      cam.lookAt(0, torpedoY - 2, torpedoZ - 8);
    }
    cam.updateMatrixWorld();
    const a = controls(),
      ndc = falcon ? new T.Vector2() : new T.Vector2(a.x * 0.87, a.y * 0.86);
    v.sight = ndc;
    const ray = new T.Raycaster();
    ray.setFromCamera(ndc, cam);
    let best = Infinity,
      target = null;
    for (const t of targets) {
      if (!t.g.visible || t.hp <= 0 || blocked(cam.position, t.g.position))
        continue;
      const d = cam.position.distanceTo(t.g.position),
        delta = ray.ray.distanceToPoint(t.g.position);
      if (
        delta < t.radius + (assist ? d * (t.missile ? 0.028 : 0.041) : 0) &&
        (!target ||
          (t.missile && !target.missile) ||
          (!!t.missile === !!target.missile && d < best))
      ) {
        target = t;
        best = d;
      }
    }
    v.lock = !!target;
    s.fireCool = Math.max(0, s.fireCool - dt);
    if (fireEnabled && (s.trigger || s.tapped) && s.fireCool <= 0) {
      s.fireCool = falcon ? 0.22 : 0.132;
      m.shots++;
      const point =
        target && assist
          ? target.g.position.clone()
          : ray.ray.at(target ? best : 190, new V());
      if (target?.missile && assist) {
        // The missile continues steering toward us during laser flight.
        const lead =
          1 -
          Math.pow(
            1 - (target.speed - target.sign * runSpeed) / (460 + target.speed),
            0.55,
          );
        point.copy(target.g.position);
        point.x = lerp(point.x, pos.x, lead);
        point.y = lerp(point.y, pos.y, lead);
        point.z *= 460 / (460 + target.speed);
      }
      if (falcon) {
        const origin = pos.clone();
        origin.y += dual ? (slot ? -2 : 2) : 0;
        fire(false, origin, point.clone().sub(origin).normalize(), slot);
      } else fireWingVolley(point);
      sound.gun();
      v.kick = 0.1;
    }
    if (!falcon) {
      const pulse = Math.pow(v.kick * 10, 2);
      for (const light of cannonLights) light.scale.setScalar(1.8 * pulse);
      muzzleLight.position.copy(pos);
      muzzleLight.position.z -= firstPerson ? 0.45 : 1.9;
      muzzleLight.position.y += firstPerson ? 0.6 : 1;
      muzzleLight.intensity = pulse * (firstPerson ? 2.5 : 56);
    }
    s.tapped = false;
  }
  // Continue the trench beyond the detailed tile range into blue haze.
  const horizon = group();
  // Extend the surface under the diving camera without floating tile edges.
  const deckMap = pattern();
  deckMap.repeat.set(9, 16);
  const deck = mat(0xc6cad2, true, { map: deckMap });
  for (const side of [-1, 1])
    box(horizon, deck, side * (width + 524), 14, -350, 1048, 12, 1800);
  const farWalls = group(horizon);
  box(farWalls, black, 0, 0, -1380, 2 * width, 50, 3);
  box(farWalls, black, 0, -36, -900, 1600, 22, 1000);
  for (const side of [-1, 1])
    box(farWalls, black, (width + 350) * side, 0, -900, 700, 50, 1000);
  if (dual) {
    horizon.add(farWalls.clone().rotateY(Math.PI));
  }
  function geometry() {
    const sectionBase = Math.floor(travel / tile);
    horizon.visible = travel > -675 && phase !== "Detonation";
    sections.forEach((g, i) => {
      const idx = sectionBase - (dual ? 4 : 1) + i;
      g.position.z = travel - idx * tile;
      g.visible = dual || idx >= -2;
    });
    for (const { at, g } of gates) {
      g.position.z = travel - at;
      g.visible = g.position.z > -550 && g.position.z < (dual ? 550 : 4);
    }
    port.position.z = travel - distance;
    port.visible = Math.abs(port.position.z) < 740;
    core.scale.y = 1.2 + 0.6 * Math.sin(m.t * 12);
    floor.visible = phase !== "Detonation" && travel > -675;
    station.visible = travel < -490 || phase === "Detonation";
    if (phase === "Approach") {
      const f = smoothstep(travel, -940, -560);
      station.scale.setScalar(lerp(390, 1080, f));
      station.position.y = lerp(-250, -1100, f);
      station.position.z = lerp(-1190, -390, f);
      station.rotation.y = 0.15 * f;
      station.position.y -= smoothstep(travel, -710, -490) * 400;
    }
    streaks.visible = m.t < 1.8;
    streaks.scale.z = Math.max(0.001, 1 - smoothstep(m.t, 0, 1.8));
    stars.position.y = pos.y;
    player.position.copy(pos);
    player.rotation.set(
      (falcon ? 1 : -1) *
        (phase === "Escape"
          ? 0.32
          : phase === "Approach"
            ? -0.39 * (1 - smoothstep(travel, -960, -180))
            : falcon
              ? helm.pitch * 0.4
              : climb * 0.12),
      falcon ? 0 : Math.PI,
      tip,
      "YXZ",
    );
    player.visible =
      !inCockpit() && !dual && phase !== "Impact" && phase !== "Detonation";
  }
  const dustGeo = geo(new T.BufferGeometry());
  const coordinates = [],
    colors = [];
  for (let i = 0; i < 4100; i++) {
    const a = Math.sin(i * 1258.247) * Math.PI,
      b = Math.cos(i * 568.43) * 1.45;
    const v = 25 + ((i * 137.25) % 185);
    coordinates.push(
      v * Math.cos(b) * Math.cos(a),
      v * Math.cos(b) * Math.sin(a),
      v * Math.sin(b) * 0.48,
    );
    colors.push(1, 0.16 + (i % 13) / 16, 0.04 + (i % 8) / 16);
  }
  dustGeo.setAttribute(
    "position",
    new T.Float32BufferAttribute(coordinates, 3),
  );
  dustGeo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  const dust = new T.Points(
    dustGeo,
    keep(
      materials,
      new T.PointsMaterial({
        map: glowMap,
        size: 8,
        transparent: true,
        vertexColors: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    ),
  );
  scene.add(dust);
  dust.position.z = -420;
  dust.visible = false;
  const flare = glow(scene, 0xff8435, 600, 0, 0, -415);
  flare.visible = false;
  const ripple = mesh(
    scene,
    geo(new T.TorusGeometry(1, 0.008, 6, 180)),
    mat(0xffc98d, false, { transparent: true, fog: false }),
    0,
    0,
    -340,
  );
  ripple.visible = false;
  function ending(dt) {
    const boom = Math.max(0, time - 2.1);
    station.position.set(0, 0, -420);
    station.rotation.y = 0.17;
    station.scale.setScalar(110 * (1 - smoothstep(boom, 0.05, 0.7)));
    station.visible = boom < 0.71;
    scene.fog.density = 0.00018;
    if (boom > 0 && !escaped) {
      escaped = true;
      burst(station.position, 32, false);
      sound.blast(0.95, 0.54);
      sound.rumble();
    }
    if (time < 2 && Math.floor(time * 8) !== Math.floor((time - dt) * 8)) {
      burst(new V(rnd() * 125 - 63, rnd() * 125 - 63, -307), 4, false);
      sound.blast(0.24, 0.8);
    }
    ripple.visible = boom > 0;
    dust.visible = flare.visible = boom > 0;
    dust.scale.setScalar(0.3 + boom * 0.77);
    dust.material.opacity = clamp(1.4 - boom * 0.36, 0, 1);
    flare.scale.setScalar(630 * (1 - smoothstep(boom, 0.1, 3.5)));
    flash.position.set(0, -3, -45);
    flash.distance = 82;
    flash.intensity = 8500 * (1 - smoothstep(boom, 0.1, 2));
    ripple.scale.setScalar(40 + boom * 190);
    ripple.rotation.x = 1.23;
    ripple.rotation.y = 0.16;
    ripple.rotation.z = 0.18;
    ripple.material.opacity = Math.max(0, 1 - boom * 0.4);
    setView(views[0], false);
    player.visible = true;
    player.position.set(-6 + time * 1.5, -4 + time * 0.5, -34 + time * 5);
    player.rotation.set(0.1, falcon ? Math.PI : 0, 0.33 * Math.sin(time));
    for (const v of views) {
      v.cam.position.set(0, 0, 0);
      v.cam.rotation.set(0, 0, 0);
      v.cam.updateMatrixWorld();
    }
    once(13, time > 3, 5);
    if (time > 6) finish(true, "Death Star destroyed");
  }
  function tick(dt) {
    if (m.over || dt <= 0) {
      radio.stop();
      return;
    }
    const input = controls();
    m.t += dt;
    time += dt;
    m.sinceHit += dt;
    damage = Math.max(0, damage - dt);
    near = Math.max(0, near - dt);

    msgTime -= dt;
    if (phase === "Detonation") {
      ending(dt);
      effects(dt, 0);
      radio.tick(dt);
      return;
    }
    if (!falcon)
      helm.throttle = clamp(
        helm.throttle + (input.fast - input.slow) * dt * 5,
        3,
        10,
      );
    runSpeed = (speed * helm.throttle) / 10;
    if (phase === "Approach") runSpeed = speed;
    const advance = phase === "Impact" ? 0 : runSpeed * dt;
    travel += advance;
    m.progress = clamp(travel / distance, 0, 1);
    const px = pos.x,
      py = pos.y;
    const steerX = falcon ? 0 : clamp(input.x + input.side, -1, 1);
    const steerY = falcon
      ? clamp(helm.pitch / 0.37, -1, 1)
      : clamp(input.y + input.vertical, -1, 1);
    pos.x = lerp(pos.x, steerX * (width - 7), 1 - Math.exp(-4 * dt));
    pos.y = lerp(pos.y, steerY * 18, 1 - Math.exp(-4 * dt));
    tip = lerp(
      tip,
      clamp(((pos.x - px) / dt) * 0.012, -0.55, 0.55),
      1 - Math.exp(-6 * dt),
    );
    climb = clamp(((pos.y - py) / dt) * 0.04, -1, 1);
    if (phase === "Approach") {
      pos.y +=
        172 * (1 - smoothstep(travel, -890, -44)) * (1 - Math.exp(-4 * dt));
      once(0, m.t > 1);
      once(1, travel > -675);
      once(2, travel > -230);
      if (travel >= 0) change("Trench run");
    }
    if (phase === "Escape") {
      exitHeight += dt * runSpeed * (0.07 + Math.max(0, steerY) * 0.55);
      pos.y = exitHeight;
      if (time >= 6) {
        if (exitHeight < 115) {
          finish(false, "Caught in the blast • climb at full power");
          return;
        }
        change("Detonation");
        geometry();
        ending(dt);
        return;
      }
      if (Math.floor(time * 5) !== Math.floor((time - dt) * 5))
        burst(new V((rnd() - 0.5) * width * 2, 15, -85 - rnd() * 120), 2);
    }
    const left = distance - travel;
    const combat =
      phase === "Trench run" ||
      phase === "Targeting" ||
      (phase === "Approach" && travel > -320);
    if (phase === "Trench run" && launch) {
      msg = "Port out of range";
      msgTime = 0.8;
    }
    if (combat && left < 920 && phase !== "Targeting") change("Targeting");
    if (combat) {
      once(3, travel > 177);
      if (m.sinceHit > 2.5)
        m.shield = Math.min(m.shieldMax, m.shield + dt * (5 - accuracy * 2.5));
      warning = "";
      for (const gate of gates) {
        const gap = gate.at - travel;
        if (gap > 0 && gap < 320) {
          warning = gate.side === 1 ? "DIVE" : "CLIMB";
          if (lastWarning !== gate.at) {
            lastWarning = gate.at;
            sound.beep(380);
            once(gate.side === 1 ? 4 : 5, true, 2);
          }
        }
        if (gap <= 0 && !gate.passed) {
          gate.passed = true;
          if (pos.y * gate.side > -4) {
            damageShip(21 + accuracy * 9);
            burst(new V(pos.x, pos.y, -14), 1.4);
            sound.blast(0.65, 0.76);
            msg = "Structure hit";
            msgTime = 1;
          } else {
            m.score += 60;
            if (pos.y * gate.side > -7) {
              near = 0.54;
              burst(new V(pos.x, 0, -8), 0.42);
              sound.beep(650);
            }
          }
        }
      }
      if (m.over) return;
      if (phase === "Targeting") {
        once(7, left < 920, 3);
        once(8, left < 664 && left > 545, 3);
        aligned = Math.abs(pos.x) < tolerance && Math.abs(pos.y) < tolerance;
        lock = aligned
          ? Math.min(1, lock + dt / lockTime)
          : Math.max(0, lock - 3 * dt);
        const ready = aligned && lock >= 1 && left <= 430 && left > 42;
        if (ready && !armed) {
          sound.beep(1180);
          once(9, true, 4);
        }
        armed = ready;
        if (launch && left > 42 && m.torpedoCool <= m.t) {
          m.torpedoes--;
          m.torpedoCool = m.t + 1;
          sound.launch();
          if (armed) {
            change("Impact");
            radio.say(11, 5);
            for (const b of bolts) scene.remove(b.g);
            bolts.length = 0;
          } else if (m.torpedoes <= 0) {
            finish(false, "Last torpedoes missed the port");
            return;
          } else {
            radio.say(10, 4);
            msg = "Miss • wait for green";
            msgTime = 1.1;
          }
        }
        if (left <= 42) {
          finish(false, "Exhaust port passed");
          return;
        }
      }
    }
    launch = false;
    if (phase === "Impact") {
      const f = smoothstep(time, 0, 2.24);
      torps.forEach((o, i) => {
        o.visible = true;
        o.position.set((i ? 1 : -1) * (3 - f * 2), -3 - 20 * f ** 6, -left * f);
        o.rotation.x = -1.45 * f ** 9;
      });
      if (time > 2.24) {
        torps.forEach((o) => (o.visible = false));
        burst(new V(0, -20, -left), 3);
        sound.blast(0.85, 0.72);
        change("Escape");
        radio.say(12, 6);
      }
    }
    geometry();
    positionTargets(dt, combat && phase !== "Impact");
    for (const v of views) gunView(v, dt, combat && phase !== "Impact");
    simulateBolts(dt, advance);
    resolveMissiles(dt);
    effects(dt, advance);
    radio.tick(dt);
  }

  const ice = "#a8eaff",
    gold = "#ffc574",
    mint = "#70ffb2",
    danger = "#ff6747";
  function text(str, x, y, size = 14, color = ice, align = "center") {
    ctx.font = "bold " + size + "px Consolas, monospace";
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.fillText(str, x, y);
  }
  function line(x, y, a, b, c, w = 1) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(a, b);
    ctx.strokeStyle = c;
    ctx.lineWidth = w;
    ctx.stroke();
  }
  function circle(x, y, r, c, w = 1) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.strokeStyle = c;
    ctx.lineWidth = w;
    ctx.stroke();
  }
  function fill(x, y, w, h, c) {
    ctx.fillStyle = c;
    ctx.fillRect(x, y, w, h);
  }
  function overlay(v, w, h) {
    const cx = w / 2,
      cy = h / 2,
      small = w < 580;
    ctx.shadowColor = "#000";
    ctx.shadowBlur = 4;
    const shade = ctx.createLinearGradient(0, 0, 0, h);
    shade.addColorStop(0, "#000917ee");
    shade.addColorStop(0.27, "#01061300");
    shade.addColorStop(0.74, "#01061300");
    shade.addColorStop(1, inCockpit() ? "#00091762" : "#000917d9");
    fill(0, 0, w, h, shade);
    // Brief white-out hides the switch from the orbital sphere to the surface.
    if (phase === "Approach") {
      const light = 1 - smoothstep(Math.abs(travel + 675), 1, 42);
      if (light > 0) fill(0, 0, w, h, "rgba(189,222,255," + light + ")");
    }
    if (phase === "Detonation") {
      const light = Math.max(0, 1 - Math.abs(time - 2.38) * 1.6);
      if (light) fill(0, 0, w, h, "rgba(255,230,185," + light * 0.82 + ")");
      if (time < 2.1) text("REACTOR   /   CRITICAL", cx, 46, 17, gold);
      return;
    }
    const x = cx + v.sight.x * cx,
      y = cy - v.sight.y * cy;
    const tint = v.lock ? mint : ice;
    if (phase !== "Impact" && phase !== "Escape") {
      for (const t of targets) {
        if (!t.g.visible || blocked(v.cam.position, t.g.position)) continue;
        const point = tracker.copy(t.g.position).project(v.cam);
        if (
          point.z > 1 ||
          point.z < 0 ||
          Math.abs(point.x) > 1 ||
          Math.abs(point.y) > 0.74
        )
          continue;
        const a = cx * (1 + point.x),
          b = cy * (1 - point.y),
          r = clamp(
            (h * 3.75) / v.cam.position.distanceTo(t.g.position),
            8,
            42,
          );
        if (t.missile) {
          const radius = clamp(r * 0.49 + 6, 13, 26);
          const color = t.eta < 0.85 ? "#ff6044" : gold;
          for (const side of [-1, 1])
            for (const up of [-1, 1])
              line(a + side * radius, b, a, b + up * radius, color, 2);
          if (threats.hp > 1)
            for (let i = 0; i < t.hp; i++)
              fill(a - 7 + i * 8, b + radius + 4, 6, 3, color);
          continue;
        }
        if ((t.front && t.g.position.z < -76) || (t.aft && t.g.position.z > 76))
          text("TIE", a, b - r - 6, 11, danger);
        for (let s of [-1, 1]) {
          line(a + s * r, b - 6, a + s * r, b + 6, danger, 1.6);
          for (let j of [-1, 1])
            line(a + s * r, b + j * 6, a + s * (r - 4), b + j * 6, danger, 1.6);
        }
      }
      circle(x, y, 13 + v.kick * 48, tint, 1.5);
      circle(x, y, 1.4, tint, 2);
      for (let s of [-1, 1]) {
        line(x + 8 * s, y, x + 21 * s, y, tint, 2);
        line(x, y + 8 * s, x, y + 21 * s, tint, 2);
      }
      if (dual) {
        for (let s of [-1, 1]) {
          const a = cx + s * w * 0.25,
            b = h * 0.86 + v.s.fireCool * 80;
          line(a, b, cx + s * w * 0.46, h, "#101623", 23);
          line(a, b, cx + s * w * 0.46, h, "#758294", 9);
          circle(a, b, 10, "#212430", 5);
          if (v.s.fireCool > 0.16) circle(a, b, 12, "#ffe5b0", 7);
        }
      }
    }
    const far = Math.max(0, Math.round(distance - travel));
    text(phase.toUpperCase(), cx, 31, small ? 15 : 19, "#fff5da");
    text(
      phase === "Escape"
        ? "T − " + Math.max(0, 6 - time).toFixed(1) + " s"
        : phase === "Approach"
          ? "ENTRY   " + Math.round(-travel) + " m"
          : far + " m  /  PORT",
      cx,
      52,
      13,
      gold,
    );
    const bar = Math.min(140, w * 0.22);
    for (let i = 0; i < 2; i++) {
      const val = i ? hull() : m.shield,
        c = i ? gold : ice;
      text(
        (i ? "HULL " : "SHLD ") + Math.ceil(val),
        17,
        25 + i * 27,
        12,
        c,
        "left",
      );
      fill(17, 31 + i * 27, bar, 3, "#354858");
      fill(17, 31 + i * 27, (bar * val) / (i ? m.hullMax : m.shieldMax), 3, c);
    }
    text(
      Math.round(helm.throttle * 10) + "% THR",
      w - 17,
      25,
      13,
      ice,
      "right",
    );
    text("PAIR × " + m.torpedoes, w - 17, 45, 13, gold, "right");
    if (falcon)
      text(
        "PITCH " + Math.round((helm.pitch * 180) / Math.PI) + "°",
        w - 17,
        65,
        12,
        ice,
        "right",
      );
    line(18, 80, w - 18, 80, "#526276", 2);
    line(18, 80, 18 + (w - 36) * m.progress, 80, ice, 2);
    for (const gate of gates) {
      const a = 18 + ((w - 36) * gate.at) / distance;
      line(a, 80, a, 80 - 5 * gate.side, gate.passed ? "#577383" : gold, 2);
    }
    if (dual)
      text(
        (v.slot ? "P2 LOWER" : "P1 UPPER") +
          (facesAft(v) ? " · AFT" : " · FWD"),
        18,
        101,
        12,
        v.slot ? ice : gold,
        "left",
      );
    if (phase === "Targeting") {
      const a = cy - h * 0.15,
        c = armed ? mint : gold;
      fill(cx - 132, a - 55, 264, 106, "#04111de8");
      for (let i = 0; i < 5; i++) {
        const dy = i * 11;
        for (let s of [-1, 1])
          line(
            cx + s * (11 + dy * 1.05),
            a + 13 - dy,
            cx + s * (11 + dy * 1.05 + 10),
            a + 3 - dy,
            c,
            1.5,
          );
      }
      const bx = cx - pos.x * 3,
        by = a - pos.y * 1.65;
      circle(cx, a, tolerance * 2.6, c);
      line(bx - 6, by, bx + 6, by, ice, 2);
      line(bx, by - 6, bx, by + 6, ice, 2);
      const command = !aligned
        ? Math.abs(pos.y) >= tolerance
          ? pos.y > 0
            ? "NOSE DOWN"
            : "NOSE UP"
          : pos.x > 0
            ? "STEER LEFT"
            : "STEER RIGHT"
        : lock < 1
          ? "ACQUIRING"
          : armed
            ? "SPACE   /   FIRE"
            : "HOLD FOR RANGE";
      text(command, cx, a + 37, 15, c);
      fill(cx - 132, a + 49, 264 * lock, 2, c);
    } else {
      let note =
        phase === "Escape"
          ? (falcon ? "D + W   /   CLIMB" : "MOUSE UP + W   /   CLIMB") +
            "    " +
            Math.min(115, Math.floor(exitHeight)) +
            " / 115 m"
          : phase === "Impact"
            ? "TORPEDO CAMERA"
            : warning
              ? warning +
                "   " +
                (falcon
                  ? warning === "DIVE"
                    ? "[ A ]"
                    : "[ D ]"
                  : warning === "DIVE"
                    ? "↓"
                    : "↑")
              : phase === "Approach"
                ? "▼  TRENCH ENTRANCE"
                : "";
      if (note) {
        const good = warning && (warning === "DIVE" ? pos.y < -4 : pos.y > 4);
        const c = good ? mint : warning ? gold : ice;
        fill(cx - 145, 112, 290, 32, "#06111fc9");
        text(note, cx, 134, 16, c);
      }
    }
    const incoming = missiles
      .filter((t) => t.g.visible)
      .sort((a, b) => a.eta - b.eta);
    if (incoming.length) {
      const t =
          (dual && incoming.find((m) => m.aft === facesAft(v))) || incoming[0],
        shade = t.eta < 0.85 ? danger : gold;
      const direction = tracker.copy(t.g.position).project(v.cam);
      const offscreen =
        direction.z > 1 ||
        direction.z < 0 ||
        Math.abs(direction.x) > 1 ||
        Math.abs(direction.y) > 0.74;
      const action = offscreen ? (dual ? "INBOUND" : "FACE FRONT") : "SHOOT";
      const label =
        (dual
          ? t.aft
            ? "AFT MISSILE"
            : "FWD MISSILE"
          : incoming.length > 1
            ? "2 MISSILES"
            : "MISSILE") +
        " · " +
        t.eta.toFixed(1) +
        "s · " +
        action;
      const bannerY = dual && w < 510 ? 151 : 85;
      fill(cx - 118, bannerY, 236, 23, "#140b07ec");
      text(label, cx, bannerY + 17, 14, shade);
    }
    if (msgTime > 0)
      text(
        msg.toUpperCase(),
        cx,
        h * 0.69,
        16,
        msg.startsWith("Missile intercepted") ? mint : danger,
      );
    const radarX = 48,
      radarY = h - 119;
    if (w > 420 && h > 485) {
      circle(radarX, radarY, 30, "#9edbee99");
      line(20, radarY, 76, radarY, "#9edbee77");
      const yaw = viewYaw(v);
      for (const t of targets)
        if (t.g.visible && (t.tie || t.missile)) {
          let d = tracker
            .copy(t.g.position)
            .sub(pos)
            .applyAxisAngle(new V(0, 1, 0), yaw)
            .multiplyScalar(0.2);
          d.clampLength(0, 28);
          fill(
            radarX + d.x - 2,
            radarY + d.z - 2,
            5,
            5,
            t.missile ? gold : danger,
          );
        }
      text("▲", radarX, radarY + 4, 12);
    }
    if (damage > 0 || near > 0) {
      const g = ctx.createRadialGradient(
        cx,
        cy,
        w * 0.23,
        cx,
        cy,
        Math.hypot(cx, cy),
      );
      g.addColorStop(0, "#ff200000");
      g.addColorStop(
        1,
        damage > 0
          ? "rgba(255,62,19," + damage + ")"
          : "rgba(255,181,54," + near + ")",
      );
      fill(0, 0, w, h, g);
    }
  }
  function render() {
    const w = innerWidth,
      h = innerHeight,
      r = Math.min(1.6, devicePixelRatio);
    if (hud.width !== Math.round(w * r) || hud.height !== Math.round(h * r)) {
      hud.width = Math.round(w * r);
      hud.height = Math.round(h * r);
    }
    ctx.setTransform(r, 0, 0, r, 0, 0);
    ctx.clearRect(0, 0, w, h);
    renderer.setScissorTest(dual);
    for (const v of views) {
      const start = v.slot * Math.floor(w / 2),
        size = dual ? (v.slot ? w - start : Math.floor(w / 2)) : w;
      renderer.setViewport(start, 0, size, h);
      renderer.setScissor(start, 0, size, h);
      renderer.render(scene, v.cam);
      ctx.save();
      ctx.translate(start, 0);
      ctx.beginPath();
      ctx.rect(0, 0, size, h);
      ctx.clip();
      overlay(v, size, h);
      ctx.restore();
    }
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, w, h);
    if (dual) line(w / 2, 0, w / 2, h, "#0a121c", 4);
    if (radio.caption && !m.over) {
      const { pilot, line: words } = radio.caption;
      const ww = Math.min(430, w - 20);
      fill((w - ww) / 2, h - 132, ww, 49, "#061221e6");
      text(
        "▪  " + pilot.toUpperCase() + "   /   COMMS",
        w / 2,
        h - 115,
        12,
        gold,
      );
      text(words, w / 2, h - 94, Math.min(16, w / 25), "#fffbeb");
    }
  }
  function dispose() {
    radio.stop();
    document.body.classList.remove("trench", "trenchXWing");
    hud.remove();
    scene.traverse((o) => {
      if (o.isInstancedMesh) o.dispose();
    });
    for (const a of [geometries, materials, textures])
      for (const o of a) o.dispose();
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, innerWidth, innerHeight);
  }
  return {
    dispose,
    render,
    tick,
    fire: () => {
      launch = true;
    },
    state: () => ({
      phase,
      camera: falcon
        ? null
        : phase === "Impact" || phase === "Detonation"
          ? "cinematic"
          : cockpit.frame.visible
            ? "cockpit"
            : "chase",
      travel,
      time,
      warning,
      armed,
      aligned,
      lock,
      exitHeight,
      history: [...radio.history],
      pairs: m.torpedoes,
      bolts: bolts.length,
      wingBolts: bolts
        .filter((b) => b.muzzle)
        .map((b) => ({
          origin: b.origin.toArray(),
          dir: b.dir.toArray(),
          tail: b.g.localToWorld(new V(0, 0, 1)).toArray(),
          tip: b.muzzle.getWorldPosition(new V()).toArray(),
        })),
      defence: { ...defence },
      facing: views.map((v) => (facesAft(v) ? "aft" : "forward")),
      rear: pursuers
        .filter((t) => t.g.visible)
        .map((t) => t.g.position.toArray()),
      incoming: missiles
        .filter((t) => t.g.visible)
        .map((t) => ({
          eta: t.eta,
          aft: t.aft,
          position: t.g.position.toArray(),
          hp: t.hp,
          screen: t.g.position
            .clone()
            .project(views[t.aft ? 1 : 0].cam)
            .toArray(),
        })),
      frontal: attackers
        .filter((t) => t.front && t.g.visible)
        .map((t) => t.g.position.toArray()),
      live: targets.filter((t) => t.g.visible).length,
    }),
  };
}
