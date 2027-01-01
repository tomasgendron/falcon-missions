import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const { PI, sin, cos, hypot, atan2 } = Math;
const { damp, clamp, smoothstep } = T.MathUtils;
const turn = (a, b) => atan2(sin(b - a), cos(b - a));

// Pip's chassis is built around a ring bearing. Its two offset optics,
// service probe, drive wheels and spring antenna move independently.
function build() {
  function group(parent, x = 0, y = 0, z = 0) {
    const g = new T.Group();
    g.position.set(x, y, z);
    parent?.add(g);
    return g;
  }
  const root = group(),
    drive = group(root, 0, 0.57),
    body = group(drive),
    head = group(body, 0, 0.294);
  root.name = "Pip • deck astromech";
  function paint(color, metalness = 0.28, roughness = 0.43) {
    return new T.MeshStandardMaterial({ color, metalness, roughness });
  }
  const jade = paint(0x166469),
    mint = paint(0x388381),
    ivory = paint(0xd8cfb5),
    bronze = paint(0xb57432, 0.57),
    steel = paint(0x777e80, 0.52),
    black = paint(0x161f22),
    glass = paint(0x071824, 0.43, 0.15),
    ochre = paint(0xe99130),
    rubber = paint(0x1f1c1a, 0.06, 0.9);
  const glow = (color) =>
    new T.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 1.8,
    });
  const blue = glow(0x49cdfc),
    gold = glow(0xff831c),
    cream = glow(0xffefc8);
  const mesh = (g, geo, m, x, y, z) => {
    const item = new T.Mesh(geo, m);
    item.position.set(x, y, z);
    g.add(item);
    return item;
  };
  const box = (g, m, x, y, z, w, h, d, r = 0.005) =>
    mesh(g, new RoundedBoxGeometry(w, h, d, 1, r), m, x, y, z);
  const cyl = (g, m, x, y, z, r, h, top = r, n = 40) =>
    mesh(g, new T.CylinderGeometry(top, r, h, n), m, x, y, z);
  function socket(g, m, x, y, z, r, d) {
    const obj = cyl(g, m, x, y, z, r, d);
    obj.rotation.x = PI / 2;
    return obj;
  }
  function cable(g, mat, r, points) {
    const curve = new T.CatmullRomCurve3(
      points.map((p) => new T.Vector3(...p)),
    );
    mesh(g, new T.TubeGeometry(curve, 15, r, 7), mat, 0, 0, 0);
  }
  // Turn the stationary surface details of each moving assembly into batches.
  function batch(g) {
    const groups = new Map();
    for (const part of [...g.children]) {
      if (!part.isMesh) continue;
      part.updateMatrix();
      const geo = part.geometry.applyMatrix4(part.matrix);
      if (!groups.has(part.material)) groups.set(part.material, []);
      groups.get(part.material).push(geo.index ? geo.toNonIndexed() : geo);
      g.remove(part);
    }
    for (const [m, geos] of groups) {
      mesh(g, mergeGeometries(geos), m, 0, 0, 0);
      geos.forEach((g) => g.dispose());
    }
  }
  cyl(body, black, 0, 0, 0, 0.263, 0.532);
  for (const [y, r, h, m] of [
    [-0.268, 0.242, 0.056, steel],
    [-0.224, 0.278, 0.06, jade],
    [-0.188, 0.276, 0.012, bronze],
    [0.235, 0.282, 0.042, jade],
    [0.268, 0.279, 0.017, steel],
    [0.287, 0.25, 0.023, black],
  ]) {
    cyl(body, m, 0, y, 0, r, h);
  }
  for (let i = 0; i < 12; i++) {
    const angle = (i * PI) / 6;
    const face = group(body);
    face.rotation.y = angle;
    const edge = i === 3 || i === 9;
    box(face, edge ? jade : ivory, 0, 0.016, 0.26, 0.133, 0.391, 0.026, 0.009);
    for (const y of [-0.16, 0.192])
      for (const x of [-0.049, 0.049])
        socket(face, steel, x, y, 0.274, 0.005, 0.004);
    if (i === 0 || i === 6) {
      box(face, black, 0, 0.022, 0.278, 0.104, 0.307, 0.022);
      for (let j = 0; j < 6; j++)
        box(face, steel, 0, -0.109 + 0.018 * j, 0.294, 0.079, 0.008, 0.012);
      for (const [y, mat] of [
        [0.048, jade],
        [0.125, bronze],
      ]) {
        socket(face, mat, 0, y, 0.293, 0.035, 0.023);
        socket(face, black, 0, y, 0.307, 0.025, 0.01);
        socket(face, y > 0.1 ? gold : blue, 0, y, 0.315, 0.013, 0.008);
      }
    } else if (!edge) {
      box(face, i % 2 ? jade : steel, 0, 0.047, 0.279, 0.093, 0.252, 0.013);
      if (i === 1 || i === 11) {
        for (const y of [0.09, 0.123])
          box(face, ivory, 0, y, 0.29, 0.069, 0.012, 0.01);
        box(face, black, 0, 0.002, 0.29, 0.062, 0.098, 0.01);
        for (let j = 0; j < 4; j++)
          box(
            face,
            j === 1 ? blue : steel,
            0,
            -0.031 + j * 0.022,
            0.298,
            0.042,
            0.009,
            0.006,
          );
      } else
        for (let j = 0; j < 9; j++)
          box(face, black, 0, -0.038 + j * 0.022, 0.288, 0.067, 0.012, 0.01);
      box(face, ochre, 0, -0.119, 0.277, 0.086, 0.035, 0.012);
    }
    // Bake the panel's rotation before combining the hull.
    face.updateMatrix();
    for (const p of [...face.children]) {
      p.applyMatrix4(face.matrix);
      body.add(p);
    }
    body.remove(face);
  }
  const wheels = [];
  for (const side of [-1, 1]) {
    const x = side * 0.337;
    const pivot = group(drive, x, 0.114, 0);
    pivot.rotation.y = (side * PI) / 2;
    for (const [z, r, m] of [
      [0, 0.116, steel],
      [0.032, 0.097, ivory],
      [0.047, 0.074, jade],
      [0.057, 0.047, bronze],
      [0.063, 0.032, black],
    ])
      socket(pivot, m, 0, 0, z, r, 0.026);
    box(pivot, jade, 0, -0.221, 0, 0.143, 0.471, 0.101, 0.027);
    box(pivot, ivory, 0, -0.226, 0.046, 0.112, 0.326, 0.039, 0.017);
    box(pivot, bronze, 0, -0.223, 0.069, 0.036, 0.25, 0.013);
    box(pivot, steel, 0, -0.373, 0.063, 0.083, 0.045, 0.023);
    for (const dx of [-0.03, 0.03])
      cable(pivot, bronze, 0.011, [
        [dx, -0.3, -0.05],
        [dx, -0.39, -0.1],
        [dx, -0.474, -0.099],
        [dx, -0.529, -0.05],
      ]);
    batch(pivot);
    for (const dz of [-0.091, 0.06])
      cyl(drive, steel, x, -0.354, dz, 0.016, 0.208);
  }
  for (const [x, z, w] of [
    [-0.337, -0.058, 0.164],
    [0.337, -0.058, 0.164],
    [0, 0.207, 0.137],
  ]) {
    const wheel = group(drive, x, -0.505, z);
    cyl(wheel, rubber, 0, 0, 0, 0.063, w * 0.74).rotation.z = PI / 2;
    for (let i = 0; i < 12; i++)
      box(
        wheel,
        steel,
        0,
        0.061 * cos((i * PI) / 6),
        0.061 * sin((i * PI) / 6),
        w * 0.65,
        0.004,
        0.01,
      ).rotation.x = (i * PI) / 6;
    batch(wheel);
    wheels.push(wheel);
    box(drive, black, x, -0.48, z, w, 0.065, 0.275, 0.015);
    box(drive, ivory, x, -0.444, z, w, 0.081, 0.238, 0.022);
    box(drive, jade, x, -0.407, z, w * 0.71, 0.054, 0.178, 0.012);
    box(drive, ochre, x, -0.463, z + 0.122, w * 0.55, 0.018, 0.009);
    if (!x) cyl(drive, steel, x, -0.366, z, 0.043, 0.13);
  }
  batch(body);
  batch(drive);
  // Segmented sea-green cap with an orange crown and a brass equator.
  const cap = mesh(
    head,
    new T.SphereGeometry(0.284, 48, 20, 0, PI * 2, 0, PI / 2),
    jade,
    0,
    0.03,
    0,
  );
  cap.scale.y = 0.84;
  for (let i = 0; i < 10; i++) {
    const sector = mesh(
      head,
      new T.SphereGeometry(
        0.288,
        9,
        13,
        (i * PI) / 5 + 0.022,
        PI / 5 - 0.044,
        0.32,
        0.93,
      ),
      i === 1 || i === 7 ? ochre : i % 3 ? mint : ivory,
      0,
      0.03,
      0,
    );
    sector.scale.y = 0.84;
  }
  cyl(head, steel, 0, 0.014, 0, 0.285, 0.027);
  cyl(head, bronze, 0, 0.042, 0, 0.287, 0.024);
  cyl(head, black, 0, 0.263, 0, 0.098, 0.018);
  cyl(head, ochre, 0, 0.275, 0, 0.079, 0.014);
  for (const [x, y, size] of [
    [-0.064, 0.139, 0.091],
    [0.12, 0.128, 0.046],
  ]) {
    const eye = group(head, x, y, 0.241);
    eye.rotation.x = -0.21;
    eye.rotation.y = x * 1.3;
    for (const [offset, r, m] of [
      [-0.017, 1.23, black],
      [0.007, 1.11, steel],
      [0.025, 1, bronze],
      [0.039, 0.87, black],
      [0.046, 0.74, blue],
    ])
      socket(eye, m, 0, 0, offset, size * r, 0.021);
    mesh(
      eye,
      new T.SphereGeometry(size * 0.69, 32, 16),
      glass,
      0,
      0,
      0.042,
    ).scale.z = 0.68;
    socket(
      eye,
      cream,
      -size * 0.21,
      size * 0.29,
      0.042 + size * 0.402,
      size * 0.092,
      0.006,
    );
    batch(eye);
  }
  for (let i = 0; i < 6; i++) {
    const a = -0.77 + i * 0.31;
    box(
      head,
      i === 0 || i === 5 ? gold : blue,
      sin(a) * 0.286,
      0.072,
      cos(a) * 0.286,
      0.045,
      0.011,
      0.014,
    ).rotation.y = a;
  }
  const antenna = group(head, 0.159, 0.174, -0.101);
  cyl(antenna, black, 0, 0.033, 0, 0.029, 0.071);
  cyl(antenna, steel, 0, 0.134, 0, 0.008, 0.161);
  cyl(antenna, gold, 0, 0.218, 0, 0.013, 0.022);
  batch(antenna);
  batch(head);
  const probe = group(body, 0, -0.079, 0.293);
  socket(probe, steel, 0, 0, 0, 0.031, 0.067);
  socket(probe, bronze, 0, 0, 0.092, 0.016, 0.16);
  socket(probe, black, 0, 0, 0.163, 0.026, 0.042);
  socket(probe, blue, 0, 0, 0.191, 0.016, 0.022);
  batch(probe);
  // Sweep a fan of light down to the floor from the deployed scanner.
  const fanGeometry = new T.BufferGeometry();
  fanGeometry.setAttribute(
    "position",
    new T.Float32BufferAttribute([0, 0, 0, -0.32, -1, 1, 0.32, -1, 1], 3),
  );
  const fan = mesh(
    root,
    fanGeometry,
    new T.MeshBasicMaterial({
      color: 0x32e0ff,
      side: T.DoubleSide,
      transparent: true,
      opacity: 0.22,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
    0,
    0,
    0,
  );
  const stripe = box(root, blue, 0, 0.066, 0, 0.64, 0.006, 0.012);
  const shadow = mesh(
    root,
    new T.CircleGeometry(0.48, 36),
    new T.MeshBasicMaterial({
      color: 0x120c09,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    }),
    0,
    0.015,
    0,
  );
  shadow.rotation.x = -PI / 2;
  shadow.scale.y = 0.74;
  return { root, body, head, antenna, wheels, probe, blue, gold, fan, stripe };
}

// Use the same checked passage network as the mechanic. Only the droid
// visits the floor hatch. Neither character changes player collision.
export function createAstromech({ scene, cam, walk, routes, mechanic, chirp }) {
  const { root, body, head, antenna, wheels, probe, blue, gold, fan, stripe } =
    build();
  root.visible = false;
  scene.add(root);
  const { nodes, jobs, hatch, pathTo, clear } = routes;
  const assignments = [
    { id: hatch, label: "Scan hold hatch", target: [-3.2, -6.2] },
    ...[1, 2, 3, 4, 5, 6, 9].map((i) => jobs[i]),
  ];
  let job = assignments[0],
    at = hatch,
    path = [],
    wait = 10,
    completed = 0;
  let [x, z] = nodes[at].at,
    yaw = -1.3,
    time = 0,
    speed = 0,
    hello = 0,
    cooldown = 0,
    calls = 0,
    near = false;
  let avoidX = 0,
    avoidZ = 0;
  const distance = (a, b) => hypot(x - a, z - b);
  function depart() {
    const choices = assignments.filter((option) => option !== job);
    job = choices[Math.floor(Math.random() * choices.length)];
    path = pathTo(at, job.id);
    wait = 3.4 + Math.random() * 3.2;
    completed++;
  }
  function yieldSpace(dt, player) {
    const other = mechanic.position;
    const dx = x - other.x,
      dz = z - other.z;
    const gap = hypot(dx, dz),
      toPlayer = distance(...player);
    const pressure = Math.max(1.27 - gap, 1.12 - toPlayer);
    let sx = 0,
      sz = 0;
    if (pressure > 0) {
      // Pick the clearest reachable shoulder of the passage, with a bias
      // towards the current side so the droid doesn't oscillate.
      let best = -Infinity;
      for (let i = 0; i < 12; i++) {
        const angle = (i * PI) / 6,
          step = Math.min(0.92, pressure * 1.7);
        const ax = step * sin(angle),
          az = step * cos(angle);
        const px = x + ax,
          pz = z + az;
        const score =
          Math.min(
            hypot(dx + ax, dz + az),
            hypot(px - player[0], pz - player[1]),
          ) +
          0.44 * (ax * avoidX + az * avoidZ);
        if (score > best && walk(px, pz) && clear([x, z], [px, pz])) {
          sx = ax;
          sz = az;
          best = score;
        }
      }
    }
    avoidX = damp(avoidX, sx, 9, dt);
    avoidZ = damp(avoidZ, sz, 9, dt);
    if (!walk(x + avoidX, z + avoidZ)) {
      avoidX = avoidZ = 0;
    }
    root.position.set(x + avoidX, 0, z + avoidZ);
  }
  function tick(dt, active) {
    const before = root.visible;
    if (!active) {
      root.visible = false;
      return before;
    }
    time += dt;
    hello = Math.max(0, hello - dt);
    cooldown = Math.max(0, cooldown - dt);
    const player = [cam.position.x, cam.position.z],
      dist = distance(...player);
    if (dist > 4) near = false;
    if (
      !near &&
      !cooldown &&
      !mechanic.isGreeting() &&
      dist < 3.05 &&
      clear([x, z], player)
    ) {
      near = true;
      hello = 1.85;
      cooldown = 18;
      calls++;
      chirp((1 - dist * 0.15) * 0.09, 0.94 + Math.random() * 0.15);
    }
    const dest = path.length ? nodes[path[0]].at : job.target;
    const goal = hello ? player : dest;
    const desired = atan2(goal[0] - x, goal[1] - z);
    yaw += clamp(turn(yaw, desired), -dt * 3.75, dt * 3.75);
    const remaining = distance(...dest);
    const roll =
      path.length && !hello
        ? Math.max(0, cos(yaw - desired)) * Math.min(1.38, remaining * 5 + 0.28)
        : 0;
    speed = damp(speed, roll, 9, dt);
    if (path.length && !hello) {
      const step = Math.min(remaining, speed * dt);
      x += ((dest[0] - x) * step) / (remaining || 1);
      z += ((dest[1] - z) * step) / (remaining || 1);
      for (const wheel of wheels) wheel.rotation.x += step / 0.064;
      if (remaining - step < 0.001) at = path.shift();
    } else if (!hello && (wait -= dt) <= 0) depart();
    yieldSpace(dt, player);
    root.rotation.y = yaw;
    const looking = hello > 0 ? sin(hello * 7) * 0.23 : sin(time * 1.9) * 0.52;
    head.rotation.y = damp(
      head.rotation.y,
      clamp(turn(yaw, desired), -1.45, 1.45) + looking,
      9,
      dt,
    );
    const nod = smoothstep(hello, 0, 0.27) * smoothstep(1.85 - hello, 0, 0.28);
    body.rotation.x = -0.112 * speed + nod * (-0.13 + 0.09 * sin(hello * 10));
    body.position.y = 0.008 * sin(time * 9) * speed;
    antenna.rotation.z = sin(time * 7) * (0.04 + nod * 0.19 + speed * 0.059);
    const work =
      !hello &&
      !path.length &&
      wait > 0.32 &&
      Math.abs(turn(yaw, desired)) < 0.31;
    probe.scale.z = damp(probe.scale.z, work ? 1.61 : 0.001, 10, dt);
    const scan = job.id === hatch || job.action === "scan";
    probe.visible = probe.scale.z > 0.1;
    probe.rotation.x = scan
      ? 0.58 + 0.22 * sin(time * 3)
      : -0.26 + 0.11 * sin(time * 4);
    fan.visible = stripe.visible = scan && work && probe.scale.z > 1.5;
    if (fan.visible) {
      probe.updateMatrix();
      body.updateMatrix();
      fan.position
        .set(0, 0, 0.2)
        .applyMatrix4(probe.matrix)
        .applyMatrix4(body.matrix)
        .add(body.parent.position);
      stripe.position.z = fan.position.z + 0.51 - 0.25 * sin(time * 3);
      fan.scale.set(
        1,
        fan.position.y - stripe.position.y,
        stripe.position.z - fan.position.z,
      );
    }
    blue.emissiveIntensity =
      1.15 + (hello ? 2.5 : 1.1) * (0.5 + 0.5 * cos(18 * time));
    gold.emissiveIntensity = work ? 1.9 + 1.75 * sin(12 * time) : 0.84;
    const dx = cam.position.x - root.position.x,
      dz = cam.position.z - root.position.z;
    root.visible =
      dist < 13 && dx * sin(cam.rotation.y) + dz * cos(cam.rotation.y) > -0.65;
    return before || root.visible;
  }
  return {
    tick,
    state: () => ({
      position: [root.position.x, root.position.z],
      task: job.label,
      rolling: !!path.length,
      completed,
      greeting: hello > 0,
      calls,
      visible: root.visible,
      probe: probe.visible,
      scanning: fan.visible,
    }),
  };
}
