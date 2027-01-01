import * as T from "three";

const { clamp, damp, smoothstep } = T.MathUtils;
const { sin, cos, PI, hypot } = Math;
const angleTo = (a, b) => Math.atan2(sin(b - a), cos(b - a));
const distance = (a, b) => hypot(a[0] - b[0], a[1] - b[1]);

// Work in metres with +Z forward. Each lock of fur has a dark root,
// a ridged centre and a tapered tip swept down over the next layer.
function buildMechanic() {
  let seed = 318;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const sphere = new T.SphereGeometry(1, 24, 16),
    cube = new T.BoxGeometry();
  const hair = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 1,
  });
  const materials = new Map();
  function group(parent, x = 0, y = 0, z = 0) {
    const g = new T.Group();
    g.position.set(x, y, z);
    parent?.add(g);
    return g;
  }
  function part(parent, geo, color, x, y, z, w, h, d) {
    if (!materials.has(color))
      materials.set(
        color,
        new T.MeshStandardMaterial({ color, roughness: 0.76 }),
      );
    const m = new T.Mesh(geo, materials.get(color));
    parent.add(m);
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    return m;
  }
  const oval = (g, c, ...p) => part(g, sphere, c, ...p),
    block = (g, c, ...p) => part(g, cube, c, ...p);
  const umber = 0x302423,
    russet = 0x674232,
    fawn = 0x936442,
    ash = 0xb59a7d,
    skin = 0x291d1a,
    leather = 0x472d22,
    brass = 0xc78642;
  function coat(g, x, y, z, w, h, d, tone, length, count, mask = () => true) {
    const positions = [],
      colors = [],
      indices = [];
    const tint = new T.Color(tone);
    for (let i = 0; i < count; i++) {
      const a = random() * PI * 2,
        v = random() * 2 - 1,
        r = Math.sqrt(1 - v * v),
        sx = r * sin(a),
        sz = r * cos(a);
      if (!mask(sx, v, sz)) continue;
      const root = new T.Vector3(w * sx, h * v, d * sz);
      const normal = new T.Vector3(sx / w, v / h, sz / d).normalize();
      const tangent = new T.Vector3(cos(a), 0, -sin(a));
      const size = length * (0.52 + 0.69 * random());
      const width = size * (0.045 + random() * 0.09);
      const swing = (random() - 0.5) * 0.36;
      const streak = 0.5 + 0.83 * random() + 0.16 * cos(a * 13);
      const offset = positions.length / 3;
      function point(s, t, b, k) {
        const p = root
          .clone()
          .addScaledVector(normal, size * b)
          .addScaledVector(tangent, s * width + swing * t * size);
        p.y -= t * size;
        positions.push(p.x, p.y, p.z);
        colors.push(
          tint.r * streak * k,
          tint.g * streak * k,
          tint.b * streak * k,
        );
      }
      point(-1, 0, 0.005, 0.38);
      point(1, 0, 0.005, 0.48);
      point(-0.76, 0.43, 0.23, 0.78);
      point(0.05, 0.45, 0.29, 1.13);
      point(0.69, 0.43, 0.22, 0.68);
      point(0, 1, 0.32, 1.22);
      for (const j of [0, 2, 3, 0, 3, 1, 1, 3, 4, 2, 5, 3, 3, 5, 4])
        indices.push(offset + j);
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
    geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    const mesh = new T.Mesh(geo, hair);
    mesh.position.set(x, y, z);
    g.add(mesh);
  }
  function shag(g, x, y, z, w, h, d, c, len, count, mask) {
    oval(g, umber, x, y, z, w, h, d);
    coat(g, x, y, z, w, h, d, c, len, count, mask);
  }
  const root = group(null),
    hips = group(root, 0, 0.875),
    chest = group(hips),
    head = group(chest, 0, 0.942, 0.056);
  shag(chest, 0, 0.36, 0, 0.306, 0.492, 0.215, russet, 0.156, 1750);
  shag(chest, 0, 0.65, -0.018, 0.362, 0.246, 0.211, umber, 0.173, 2200);
  coat(
    chest,
    0,
    0.608,
    0.02,
    0.335,
    0.247,
    0.214,
    fawn,
    0.21,
    1550,
    (x, y, z) => z > 0.23 && Math.abs(x) < 0.64 + y * 0.26,
  );
  shag(hips, 0, 0.016, 0, 0.252, 0.165, 0.181, umber, 0.093, 580);
  // A weathered tool belt, brass clasp, sockets and a blue service light.
  oval(hips, leather, 0, 0.125, 0, 0.325, 0.096, 0.253);
  for (let j = 0; j < 16; j++) {
    const a = (j * PI) / 8,
      strap = group(hips, 0.31 * sin(a), 0.117, 0.24 * cos(a));
    strap.rotation.y = a;
    block(strap, j === 0 ? brass : leather, 0, 0, 0, 0.105, 0.112, 0.041);
    block(
      strap,
      j === 0 ? 0x3e4346 : brass,
      0,
      0,
      0.023,
      j === 0 ? 0.075 : 0.012,
      j === 0 ? 0.063 : 0.012,
      0.01,
    );
  }
  const arms = [],
    legs = [];
  for (const side of [-1, 1]) {
    const leg = group(hips, side * 0.143),
      shin = group(leg, 0, -0.394),
      foot = group(shin, 0, -0.398);
    shag(leg, 0, -0.19, 0, 0.122, 0.27, 0.133, russet, 0.104, 540);
    shag(shin, 0, -0.156, 0, 0.108, 0.24, 0.111, umber, 0.122, 530);
    oval(foot, skin, 0, -0.003, 0.043, 0.111, 0.077, 0.175);
    coat(foot, 0, 0.02, 0.015, 0.104, 0.066, 0.14, russet, 0.063, 205);
    for (let j = -1; j <= 1; j++)
      oval(foot, 0x594339, j * 0.054, -0.036, 0.182, 0.023, 0.024, 0.046);
    legs.push({ side, leg, shin, foot });
    const arm = group(chest, side * 0.321, 0.659),
      elbow = group(arm, 0, -0.383),
      palm = group(elbow, 0, -0.357);
    shag(arm, 0, -0.127, 0, 0.121, 0.262, 0.13, russet, 0.146, 990);
    coat(
      arm,
      0,
      -0.077,
      0,
      0.124,
      0.179,
      0.128,
      fawn,
      0.127,
      215,
      (x, y) => x * side > 0.32 && y > -0.3,
    );
    shag(
      elbow,
      0,
      -0.145,
      0,
      0.099,
      0.228,
      0.109,
      side === 1 ? umber : russet,
      0.116,
      490,
    );
    oval(palm, skin, 0, -0.037, 0, 0.075, 0.098, 0.042);
    for (let i = 0; i < 4; i++)
      oval(
        palm,
        skin,
        (i - 1.5) * 0.033,
        -0.119 + 0.012 * Math.abs(i - 1.5),
        0.014,
        0.019,
        0.066,
        0.021,
      ).rotation.x = -0.27;
    oval(
      palm,
      skin,
      -side * 0.064,
      -0.035,
      0.032,
      0.025,
      0.067,
      0.024,
    ).rotation.z = -side * 0.62;
    arms.push({ side, arm, elbow, palm });
  }
  const cuff = arms[1].elbow;
  oval(cuff, leather, 0, -0.286, 0, 0.104, 0.083, 0.108);
  block(cuff, 0x536272, 0, -0.28, 0.095, 0.103, 0.086, 0.035);
  const display = block(cuff, 0x6ce5ff, 0, -0.28, 0.116, 0.075, 0.038, 0.009);
  display.material.emissive.setHex(0x2098bb);
  const wrench = group(arms[1].palm, 0, -0.061, 0.043);
  block(wrench, 0x8897a4, 0, 0.044, 0, 0.026, 0.295, 0.021);
  block(wrench, brass, 0, 0.185, 0, 0.096, 0.029, 0.029);
  for (const s of [-1, 1])
    block(wrench, 0xa3a6a9, s * 0.042, 0.214, 0, 0.024, 0.059, 0.026);
  // Long copper mane, pale side whiskers, expressive eyes and a moving jaw.
  oval(head, umber, 0, 0.029, 0, 0.201, 0.239, 0.179);
  coat(
    head,
    0,
    0.042,
    -0.015,
    0.204,
    0.236,
    0.182,
    russet,
    0.188,
    2480,
    (x, y, z) => z < 0.52 || y > 0.57,
  );
  coat(
    head,
    0,
    0.143,
    0.132,
    0.152,
    0.072,
    0.049,
    umber,
    0.057,
    440,
    (x, y, z) => z > 0 && y > -0.28,
  );
  coat(
    head,
    0,
    0.047,
    -0.018,
    0.208,
    0.231,
    0.184,
    fawn,
    0.112,
    840,
    (x, y, z) => y > 0.54 && z < 0.68,
  );
  oval(head, skin, 0, 0.022, 0.109, 0.156, 0.151, 0.092);
  const jaw = group(head, 0, -0.078, 0.131);
  oval(jaw, skin, 0, -0.018, 0.045, 0.103, 0.056, 0.072);
  coat(jaw, 0, -0.024, 0.04, 0.099, 0.052, 0.063, fawn, 0.092, 390);
  oval(head, 0x160e10, 0, -0.073, 0.189, 0.084, 0.049, 0.035);
  for (const side of [-1, 1]) {
    const cheek = group(head, side * 0.134, -0.007, 0.106);
    cheek.rotation.z = side * 0.15;
    shag(
      cheek,
      0,
      -0.029,
      0,
      0.058,
      0.118,
      0.061,
      side === 1 ? ash : fawn,
      0.153,
      750,
    );
    oval(head, 0x513328, side * 0.051, -0.026, 0.188, 0.069, 0.046, 0.057);
    coat(
      head,
      side * 0.065,
      -0.022,
      0.188,
      0.047,
      0.04,
      0.049,
      fawn,
      0.051,
      195,
      (x, y, z) => x * side > -0.35 && z > 0,
    );
    oval(head, 0xe3d4af, side * 0.058, -0.061, 0.221, 0.01, 0.021, 0.012);
  }
  const nose = oval(head, 0x211919, 0, 0.006, 0.227, 0.065, 0.035, 0.036);
  nose.material.roughness = 0.48;
  const eyes = group(head, 0, 0.065, 0.178);
  for (const side of [-1, 1]) {
    oval(head, 0x281818, side * 0.072, 0.077, 0.17, 0.062, 0.048, 0.03);
    oval(eyes, 0x9b561b, side * 0.07, 0, 0.018, 0.024, 0.022, 0.015);
    oval(eyes, 0x080709, side * 0.068, 0, 0.027, 0.016, 0.019, 0.013);
    oval(
      eyes,
      0xffebcd,
      side * 0.068 + 0.005,
      0.008,
      0.039,
      0.0045,
      0.0045,
      0.0045,
    );
    oval(head, 0x0e0b0b, side * 0.031, 0.003, 0.258, 0.015, 0.009, 0.006);
    const brow = group(head, side * 0.075, 0.108, 0.167);
    brow.rotation.z = -side * 0.24;
    shag(brow, 0, 0, 0, 0.087, 0.034, 0.031, russet, 0.031, 198);
  }
  // Flip-up welding goggles on the crown.
  const goggles = group(head, 0, 0.186, 0.123);
  goggles.rotation.x = -0.41;
  block(goggles, leather, 0, 0, 0, 0.33, 0.055, 0.04);
  for (const side of [-1, 1]) {
    const rim = group(goggles, side * 0.09, 0, 0.024);
    rim.rotation.y = side * 0.26;
    oval(rim, leather, 0, 0, 0, 0.083, 0.075, 0.033);
    oval(rim, brass, 0, 0, 0.013, 0.071, 0.063, 0.031);
    const lens = oval(rim, 0x183742, 0, 0, 0.028, 0.061, 0.053, 0.025);
    lens.material.roughness = 0.16;
    block(rim, 0x68a4b5, -0.013, 0.019, 0.051, 0.044, 0.006, 0.003).rotation.z =
      0.27;
  }
  // A soft contact shadow on the deck.
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext("2d"),
    grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, "rgba(0,0,0,.72)");
  grad.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const shadow = new T.Mesh(
    new T.PlaneGeometry(1.3, 1.02),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(canvas),
      transparent: true,
      depthWrite: false,
    }),
  );
  shadow.position.y = 0.025;
  shadow.rotation.x = -PI / 2;
  root.add(shadow);
  return { root, hips, chest, head, arms, legs, eyes, jaw, wrench, display };
}

// Branches follow the curved passage and stop short of benches and panels.
// Keep the forward bend outside the opening floor locker.
const routes = [
  [0, [[4.48, 1.13]], "Inspect conduits", "repair", [5.7, 1.37]],
  [
    0,
    [
      [4.09, 2.26],
      [5.5, 3.04],
      [6.83, 3.85],
      [8.28, 3.79],
    ],
    "Tune workbench",
    "repair",
    [8.55, 2.77],
  ],
  [3, [[6.87, 4.72]], "Scan cargo", "scan", [6.43, 5.93]],
  [
    1,
    [
      [3.29, 3.36],
      [2.34, 4.04],
      [3.32, 5.66],
    ],
    "Check escape hatch",
    "panel",
    [3.81, 6.51],
  ],
  [
    0,
    [
      [4.63, 0],
      [4.49, -1.24],
      [4.05, -2.26],
      [3.53, -3.78],
      [3.35, -4.42],
      [2.48, -4.97],
    ],
    "Read diagnostics",
    "scan",
    [2.66, -3.85],
  ],
  [
    14,
    [
      [3.49, -5.37],
      [3.73, -7.42],
    ],
    "Adjust regulators",
    "panel",
    [2.85, -7.42],
  ],
  [
    14,
    [
      [1.73, -4.58],
      [0.74, -4.51],
    ],
    "Run system check",
    "panel",
    [0.74, -3.14],
  ],
  [
    18,
    [
      [-0.74, -4.62],
      [-1.97, -4.73],
      [-3.19, -4.36],
    ],
    "Inspect lounge table",
    "scan",
    [-3.34, -3.19],
  ],
  [
    21,
    [
      [-4.12, -4.67],
      [-4.04, -5.57],
    ],
    "Service dispenser",
    "repair",
    [-4.94, -5.49],
  ],
  [
    21,
    [
      [-3.71, -5.72],
      [-3.83, -6.89],
      [-4.97, -6.93],
    ],
    "Check galley controls",
    "panel",
    [-5.62, -7.02],
  ],
];
export function createCrewRoutes(walk) {
  const nodes = [],
    jobs = [];
  for (const [parent, points, label, action, target] of routes) {
    let last = parent;
    for (const at of points) {
      const next = nodes.length;
      nodes.push({ at, neighbours: [] });
      if (next) {
        nodes[last].neighbours.push(next);
        nodes[next].neighbours.push(last);
      }
      last = next;
    }
    jobs.push({ id: last, label, action, target });
  }
  const hatch = nodes.length;
  nodes.push({ at: [-2.38, -5.38], neighbours: [20] });
  nodes[20].neighbours.push(hatch);
  function clear(a, b) {
    const steps = Math.ceil(distance(a, b) / 0.1);
    for (let k = 1; k < steps; k++) {
      const t = k / steps;
      if (!walk(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t))
        return false;
    }
    return true;
  }
  return {
    nodes,
    jobs,
    hatch,
    clear,
    pathTo: (from, to) => route(nodes, from, to),
  };
}
function route(nodes, from, to) {
  const queue = [[from]],
    seen = new Set([from]);
  for (const path of queue) {
    const last = path.at(-1);
    if (last === to) return path.slice(1);
    for (const k of nodes[last].neighbours)
      if (!seen.has(k)) {
        seen.add(k);
        queue.push([...path, k]);
      }
  }
  throw Error("Disconnected crew route");
}
export function createMechanic({ scene, cam, walk, greet, routes }) {
  const { root, hips, chest, head, arms, legs, eyes, jaw, wrench, display } =
    buildMechanic();
  const { nodes, jobs, clear, pathTo } = routes;
  root.name = "Wookiee mechanic";
  scene.add(root);
  root.visible = false;
  let at = 0,
    job = jobs[0],
    path = [],
    workLeft = 5,
    completed = 0;
  let clock = 0,
    stride = 0,
    moving = 0,
    working = 0,
    hello = 0,
    cooldown = 0,
    near = false,
    calls = 0;
  let x = nodes[0].at[0],
    z = nodes[0].at[1],
    yaw = 1.5;
  root.position.set(x, 0, z);
  function choose() {
    const options = jobs.filter((j) => j !== job);
    job = options[Math.floor(Math.random() * options.length)];
    path = pathTo(at, job.id);
    workLeft = 4.2 + Math.random() * 4;
  }
  function pose(dt, look) {
    const wave = smoothstep(hello, 0, 0.36) * smoothstep(2.02 - hello, 0, 0.33);
    const work = working * (1 - wave),
      bend = work * (job.action === "repair" ? 0.49 : 0.16);
    const sway = sin(stride) * moving;
    hips.position.y =
      0.875 + 0.028 * moving * Math.cos(2 * stride) - 0.11 * bend;
    hips.rotation.y = 0.11 * sway;
    chest.rotation.set(
      0.04 + 0.006 * sin(clock * 2.8) + bend,
      -0.18 * sway,
      0.024 * sway,
    );
    head.rotation.set(
      0.042 + work * 0.23 - 0.5 * bend + wave * (0.16 + 0.09 * sin(7 * clock)),
      look + 0.06 * sin(clock * 1.68),
      wave * 0.12,
    );
    jaw.rotation.x = wave * (0.21 + 0.16 * sin(16 * hello));
    eyes.scale.y = 1 - 0.94 * smoothstep(sin(clock * 1.98), 0.991, 1);
    for (const { side, leg, shin, foot } of legs) {
      const sweep = side * sway,
        flex = moving * Math.max(0, -side * cos(stride));
      leg.rotation.x = -0.48 * sweep - 0.26 * flex - 0.52 * bend;
      shin.rotation.x = 0.64 * flex + bend;
      foot.rotation.x = -leg.rotation.x - shin.rotation.x;
    }
    wrench.visible = job.action === "repair" && work > 0.42;
    display.material.emissiveIntensity =
      job.action === "scan" ? 1 + work * (2 + 2 * sin(clock * 8)) : 1;
    for (const { side, arm, elbow, palm } of arms) {
      const right = side === 1,
        reach = work * (right ? 1 : 0.66);
      arm.rotation.z =
        side * (0.135 + 0.05 * sin(clock * 2) + wave * (right ? 1.54 : 0.1));
      arm.rotation.x =
        0.41 * side * sway -
        reach * (0.94 + 0.12 * sin(clock * 5)) -
        (right ? wave * 0.42 : 0);
      elbow.rotation.x =
        -0.19 -
        0.15 * moving -
        reach * (job.action === "scan" ? 1.52 : 0.64 + 0.22 * sin(clock * 6));
      elbow.rotation.z = right ? wave * (1.12 + 0.32 * sin(clock * 9)) : 0;
      palm.rotation.z = right ? wave * 0.22 * sin(clock * 9) : 0;
      palm.rotation.y = right ? work * sin(clock * 6) * 0.6 : 0;
    }
  }
  function tick(dt, active) {
    const before = root.visible;
    if (!active) {
      root.visible = false;
      return before;
    }
    clock += dt;
    hello = Math.max(0, hello - dt);
    cooldown = Math.max(0, cooldown - dt);
    const player = [cam.position.x, cam.position.z],
      d = distance([x, z], player);
    if (d > 4.3) near = false;
    if (!near && d < 2.85 && d > 0.35 && clear([x, z], player)) {
      near = true;
      if (!cooldown) {
        hello = 2;
        cooldown = 21;
        calls++;
        const right =
          (x - player[0]) * cos(cam.rotation.y) -
          (z - player[1]) * sin(cam.rotation.y);
        greet(
          0.74 - 0.085 * d,
          0.84 + Math.random() * 0.13,
          clamp(right / d, -0.82, 0.82),
        );
      }
    }
    const destination = path.length ? nodes[path[0]].at : job.target;
    const facing = hello > 0.24 ? player : destination;
    const desired = Math.atan2(facing[0] - x, facing[1] - z);
    yaw += clamp(angleTo(yaw, desired), -dt * 4.5, dt * 4.5);
    let advance = 0;
    if (!hello) {
      if (path.length) {
        const remaining = distance([x, z], destination);
        advance = Math.min(
          remaining,
          dt * 1.09 * Math.max(0, cos(desired - yaw)),
        );
        const t = advance / (remaining || 1);
        x += (destination[0] - x) * t;
        z += (destination[1] - z) * t;
        if (remaining - advance < 0.001) at = path.shift();
      } else if ((workLeft -= dt) <= 0) {
        completed++;
        choose();
      }
    }
    moving = damp(moving, advance > 0 ? 1 : 0, 12, dt);
    working = damp(working, !path.length && !hello ? 1 : 0, 7, dt);
    stride += advance * 4.15;
    root.rotation.y = yaw;
    root.position.set(x, 0, z);
    // Yield to the player in narrow passages without modifying walk().
    if (d < 1.12 && d > 0.01) {
      const push = 1.12 - d,
        dx = (x - player[0]) / d,
        dz = (z - player[1]) / d;
      for (const scale of [1, 0.65, 0.35]) {
        const nx = x + dx * push * scale,
          nz = z + dz * push * scale;
        if (walk(nx, nz) && clear([x, z], [nx, nz])) {
          root.position.set(nx, 0, nz);
          break;
        }
      }
    }
    const seen = distance([root.position.x, root.position.z], player);
    const front =
      (player[0] - x) * sin(cam.rotation.y) +
      (player[1] - z) * cos(cam.rotation.y);
    root.visible = seen > 0.59 && seen < 14 && front > -0.6;
    if (root.visible) pose(dt, clamp(angleTo(yaw, desired), -0.78, 0.78));
    return before || root.visible;
  }
  return {
    tick,
    position: root.position,
    isGreeting: () => hello > 0,
    state: () => ({
      position: [x, z],
      task: job.label,
      walking: !!path.length,
      completed,
      greeting: hello > 0,
      calls,
      visible: root.visible,
    }),
    checkRoutes: () =>
      nodes.flatMap((n, i) =>
        n.neighbours
          .filter((j) => j < i && (!clear(n.at, nodes[j].at) || !walk(...n.at)))
          .map((j) => [i, j]),
      ),
  };
}
