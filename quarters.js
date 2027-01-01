import * as T from "three";
import { sculptHead, dressPilot } from "./pilot.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const { smoothstep, lerp } = T.MathUtils;
const pi = Math.PI;

export function createQuarters(scene, fabric) {
  const cube = new RoundedBoxGeometry(1, 1, 1, 3, 0.14),
    sphere = new T.SphereGeometry(1, 28, 20);
  const materials = new Map();
  function node(parent, x = 0, y = 0, z = 0) {
    const g = new T.Group();
    parent.add(g);
    g.position.set(x, y, z);
    return g;
  }
  function mesh(parent, geo, color, x, y, z, a, b, c) {
    if (typeof color === "number") {
      if (!materials.has(color))
        materials.set(
          color,
          new T.MeshStandardMaterial({ color, roughness: 0.78 }),
        );
      color = materials.get(color);
    }
    const obj = new T.Mesh(geo, color);
    obj.position.set(x, y, z);
    obj.scale.set(a, b, c);
    parent.add(obj);
    return obj;
  }
  const box = (parent, color, ...args) => mesh(parent, cube, color, ...args);
  const oval = (parent, color, ...args) => mesh(parent, sphere, color, ...args);
  const light = (color) => new T.MeshBasicMaterial({ color });
  const bed = node(scene, -8.433, 0, 2.996);
  bed.rotation.y = 0.223;
  bed.name = "Crew bunk";
  const bag = node(bed),
    pad = node(bed);
  const belt = 0x36261f,
    bronze = 0xb08850,
    dark = 0x202129,
    leather = 0x88422a;
  box(bag, leather, 0, 0.122, 0, 0.48, 0.25, 0.32);
  box(bag, 0x995b36, 0, 0.155, 0.137, 0.43, 0.16, 0.093);
  for (const s of [-1, 1]) {
    box(bag, belt, s * 0.143, 0.133, 0.178, 0.046, 0.239, 0.034);
    box(bag, bronze, s * 0.143, 0.117, 0.202, 0.068, 0.052, 0.016);
    box(bag, belt, s * 0.143, 0.247, 0, 0.047, 0.021, 0.322);
  }
  mesh(
    bag,
    new T.TubeGeometry(
      new T.CatmullRomCurve3([
        v(-0.11, 0.25),
        v(-0.08, 0.32),
        v(0.08, 0.32),
        v(0.11, 0.25),
      ]),
      24,
      0.016,
      10,
    ),
    belt,
    0,
    0,
    0,
    1,
    1,
    1,
  );
  box(pad, dark, 0, 0, 0, 0.25, 0.035, 0.326);
  box(pad, light(0x08364c), 0, 0.018, 0, 0.216, 0.006, 0.27);
  for (let j = 0; j < 8; j++)
    box(
      pad,
      light(j ? 0x68ceef : 0xffbb65),
      -0.018,
      0.023,
      -0.1 + j * 0.026,
      0.105 + 0.053 * Math.sin(1.4 * j),
      0.003,
      0.008,
    );
  // A single, stitched fabric surface changes length and drapes over the sleeper.
  const cols = 64,
    rows = 52,
    cloth = new T.PlaneGeometry(1, 1, cols, rows);
  const quilt = fabric.clone();
  quilt.side = T.DoubleSide;
  quilt.vertexColors = true;
  const colors = [];
  for (let i = 0; i < cloth.attributes.position.count; i++) {
    const x = i % (cols + 1),
      y = Math.floor(i / (cols + 1));
    const c = new T.Color(
      x === 2 || x === 5 || y === 2 || y === rows - 2
        ? 0xc6a779
        : x < 5
          ? 0x425565
          : 0x496474,
    );
    colors.push(...c.toArray());
  }
  cloth.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  const cover = new T.Mesh(cloth, quilt);
  bed.add(cover);
  cover.frustumCulled = false;
  function drape(edge, body, breathe, lift) {
    const pos = cloth.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const u = (i % (cols + 1)) / cols,
        w = Math.floor(i / (cols + 1)) / rows;
      const x = lerp(edge, 1.081, u),
        z = (w - 0.5) * 1.34;
      const shoulders = 1 - smoothstep(x, -0.32, 0.15);
      const mound =
        (0.353 + shoulders * (0.068 + breathe)) *
        body *
        (1 - smoothstep(Math.abs(z), 0.22, 0.47 + 0.044 * shoulders));
      const ripple =
        0.014 * Math.sin(u * 33 + Math.sin(z * 14)) +
        0.009 * Math.sin(28 * z + 7 * x);
      const fold = 0.058 * Math.exp(-((u - 0.045) ** 2) / 0.002);
      const y =
        0.91 +
        mound +
        ripple +
        fold +
        lift * (1 - u) ** 3 -
        0.096 * smoothstep(Math.abs(z), 0.57, 0.67);
      pos.setXYZ(i, x, y, z);
    }
    pos.needsUpdate = true;
    cloth.computeVertexNormals();
  }
  const actor = node(bed);
  actor.name = "Relief pilot";
  const hips = node(actor),
    spine = node(hips),
    head = node(spine, 0, 0.669, 0.006);
  const blink = sculptHead(head, oval);
  const sleeves = dressPilot(spine, hips, box, oval);
  const skin = 0xc78b73;
  const limbs = [];
  for (const s of [-1, 1]) {
    const arm = node(actor),
      fore = node(actor),
      hand = node(actor);
    const thigh = node(actor),
      shin = node(actor),
      boot = node(actor);
    sleeves(arm, fore, thigh, shin);
    oval(hand, skin, 0, -0.008, 0, 0.046, 0.058, 0.039);
    for (let digit = 0; digit < 4; digit++) {
      oval(
        hand,
        skin,
        (digit - 1.5) * 0.019,
        0.043,
        0.011,
        0.011,
        0.039 - 0.005 * Math.abs(1 - digit),
        0.015,
      );
    }
    oval(hand, skin, -s * 0.039, 0.009, 0.017, 0.018, 0.036, 0.019).rotation.z =
      s * 0.42;
    oval(shin, belt, 0, 0.74, 0, 0.086, 0.44, 0.086);
    oval(shin, leather, 0, 0.47, 0, 0.089, 0.081, 0.089);
    box(boot, belt, 0, -0.03, 0.038, 0.151, 0.154, 0.259);
    box(boot, dark, 0, -0.094, 0.043, 0.155, 0.041, 0.273);
    limbs.push({ s, arm, fore, hand, thigh, shin, boot });
  }
  const up = v(0, 1, 0);
  function segment(g, start, end) {
    const axis = end.clone().sub(start);
    g.position.copy(start);
    g.scale.y = axis.length();
    g.quaternion.setFromUnitVectors(up, axis.normalize());
  }
  // Two-link solver keeps wrists on the props and knees above the mattress.
  function joint(a, b, pole, length) {
    const line = b.clone().sub(a),
      distance = line.length();
    line.normalize();
    pole.addScaledVector(line, -pole.dot(line)).normalize();
    return a
      .clone()
      .lerp(b, 0.5)
      .addScaledVector(
        pole,
        Math.sqrt(Math.max(0.0001, length ** 2 - distance ** 2 / 4)),
      );
  }
  const local = (p, g) => p.applyQuaternion(g.quaternion).add(g.position);
  const lamp = new T.PointLight(0xffbb70, 0, 3.6);
  lamp.position.set(-0.35, 1.93, 0.95);
  bed.add(lamp);
  function idle(cleared = false) {
    actor.visible = false;
    lamp.intensity = 0;
    bag.position.set(...(cleared ? [1.21, 0.008, 0.99] : [0.64, 0.952, 0.054]));
    pad.position.set(...(cleared ? [0.92, 0.029, 1.23] : [0.13, 0.978, 0.367]));
    bag.rotation.set(0, -0.21, 0);
    pad.rotation.set(0, 0.37, 0);
    drape(-0.21, 0, 0, 0);
  }
  idle();
  function frame(t, cam) {
    actor.visible = true;
    const ease = (a, b) => smoothstep(t, a, b);
    const bend = ease(0.22, 1.11) - ease(1.23, 2.08);
    const turn = ease(1.42, 2.49),
      release = ease(2.31, 2.94);
    const sit = ease(2.65, 3.61) - ease(13, 13.85);
    const swing = ease(3.53, 4.99) - ease(11.91, 12.99);
    const lie = ease(4.15, 5.79) - ease(11.19, 12.46);
    const asleep = ease(6.74, 7.36) - ease(10.75, 10.93);
    const alarm = ease(10.72, 10.91);
    const breathe = 0.012 * Math.sin(3.35 * t);
    const coverPull = ease(4.78, 6.53) - ease(11.21, 12.39);
    const clear = ease(2.99, 3.86) - ease(12.95, 13.62);
    const edge = -0.21 + 0.87 * clear - 0.979 * coverPull;
    drape(
      edge,
      Math.max(lie, swing),
      breathe,
      0.1 * Math.sin(coverPull * pi) + 0.074 * Math.sin(clear * pi),
    );
    const yaw = pi * (1 - turn) + (pi / 2) * swing;
    hips.position.set(
      0.36 - 0.59 * ease(2.23, 3.45) + 0.31 * swing + 0.32 * ease(12.97, 13.85),
      0.97 - 0.096 * bend + 0.036 * sit,
      0.958 - 0.455 * sit - 0.485 * swing,
    );
    hips.rotation.y = yaw;
    spine.rotation.x =
      1.04 * bend - 1.373 * lie + 0.18 * (sit - swing) + breathe * 0.77;
    head.rotation.set(
      0.18 * bend + 0.03 * lie - 0.2 * alarm + 0.18 * Math.sin(t * 5) * alarm,
      0.27 * Math.sin(t * 2) * (1 - lie) - 0.68 * lie,
      0.08 * asleep,
    );
    blink(
      Math.max(asleep, Math.pow(Math.max(0, Math.sin(t * 3.8)), 86)),
      t,
      alarm,
    );
    // Lift the satchel by its handle and the datapad by its edge, then set
    // both down beside the foot of the bed before getting in.
    const reach = ease(0.29, 1.08) - ease(2.18, 2.62);
    const lift = ease(1.12, 1.99);
    bag.position.set(
      0.64 + 0.57 * turn,
      0.952 + 0.26 * lift - 1.2 * release * release,
      0.054 + 0.94 * turn,
    );
    pad.position.set(
      0.13 + 0.79 * turn,
      0.978 + 0.35 * lift - 1.3 * release * release,
      0.367 + 0.865 * turn,
    );
    pad.rotation.x = -0.46 * lift * (1 - release);
    bag.rotation.z = -0.19 * Math.sin(turn * pi);
    for (const { s, arm, fore, hand, thigh, shin, boot } of limbs) {
      const hip = local(v(s * 0.094, 0, 0), hips);
      const foot = v(0.36 - s * 0.126, 0.115, 0.926).lerp(
        v(-0.18 + s * 0.113, 0.116, 0.97),
        turn,
      );
      foot.lerp(v(-0.175 + s * 0.106, 0.547, 1.02), sit);
      foot.lerp(v(0.91, 1, -s * 0.114), swing);
      foot.y += 0.324 * Math.sin(swing * pi) + 0.064 * Math.sin(pi * turn);
      foot.x += 0.235 * ease(13, 13.85);
      const knee = joint(
        hip,
        foot,
        v(Math.sin(yaw), swing, Math.cos(yaw)),
        0.421,
      );
      segment(thigh, hip, knee);
      segment(shin, knee, foot);
      boot.position.copy(foot);
      boot.rotation.set(-1.4 * swing, yaw, 0, "YXZ");
      const shoulder = local(local(v(s * 0.197, 0.421, 0), spine), hips);
      const grip = local(v(s * 0.235, -0.063, 0.088), hips);
      grip.lerp(
        s < 0 ? local(v(0, 0.324, 0), bag) : local(v(0, 0.007, 0.112), pad),
        reach,
      );
      grip.lerp(v(-0.23 + s * 0.213, 0.945, 0.37), sit - swing);
      grip.lerp(v(0.06, 1.008, -s * 0.22), swing);
      const pull =
        ease(4.64, 5.17) -
        ease(6.27, 6.88) +
        ease(10.87, 11.24) -
        ease(11.97, 12.49);
      grip.lerp(
        v(edge, 1.32 + 0.11 * Math.sin(pi * coverPull), -s * 0.192),
        pull,
      );
      const elbow = joint(
        shoulder,
        grip,
        v(s * Math.cos(yaw), -1 + 1.56 * pull, -s * Math.sin(yaw) - 0.36),
        0.308,
      );
      segment(arm, shoulder, elbow);
      segment(fore, elbow, grip);
      hand.position.copy(grip);
      hand.quaternion.copy(fore.quaternion);
    }
    const close = ease(4.82, 9.95) - ease(11.13, 12.96);
    const dim = ease(6.81, 8.2) - alarm;
    lamp.color.setHex(alarm > 0 ? 0xff3b16 : 0xffc38a);
    lamp.intensity =
      0.52 - 0.42 * dim + alarm * (0.85 + 0.76 * Math.sin(t * 9));
    const eye = v(
      0.81 - 0.84 * ease(0, 3.5),
      1.77 + 0.22 * sit,
      2.41 - 0.25 * sit,
    ).lerp(v(-0.086, 1.76, 1.06), close);
    const focus = v(
      0.245 - 0.34 * ease(1.91, 4),
      1.143 + 0.077 * (1 - sit),
      0.38 + 0.27 * (1 - sit),
    ).lerp(v(-0.49, 1.115, 0), close);
    const portrait = ease(1.92, 3.04) - ease(3.52, 4.57);
    eye.lerp(v(-0.18, 1.64, 2.02), portrait);
    focus.lerp(v(-0.12, 1.442, 0.59), portrait);
    cam.position.copy(bed.localToWorld(eye));
    cam.lookAt(bed.localToWorld(focus));
    cam.fov = 54 - 11 * portrait + Math.max(0, 1.32 - cam.aspect) * 38;
    cam.updateProjectionMatrix();
    return dim;
  }
  return { idle, frame };
}
