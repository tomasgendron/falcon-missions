// Recovered from the published v2.28 game with v2.29 targeting changes. See CHANGELOG.md before editing.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { makeArena } from "./holograms.js";
import { createPursuit, pursuitSummary } from "./pursuit.js";
import { makePort } from "./flight.js";
import { makePlanet } from "./planet.js";
import { createQuarters } from "./quarters.js";
import effects from "./effects.json";
import { createTrench, trenchBrief, threatSummary } from "./trench.js";
import { createMechanic, createCrewRoutes } from "./mechanic.js";
import { createAstromech } from "./astromech.js";
import greeting from "./greeting.json";
var GAME_VERSION = "v2.40",
  seed = 1977,
  rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296,
  pick = (i) => i[Math.floor(rand() * i.length)],
  P = Math.PI,
  tau = P * 2,
  Vec3 = THREE.Vector3,
  scene = new THREE.Scene(),
  cam = new THREE.PerspectiveCamera(68, 1, 0.025, 150),
  renderer = new THREE.WebGLRenderer({
    antialias: !0,
    powerPreference: "high-performance",
  }),
  canvas = renderer.domElement;
document.body.prepend(canvas);
function texture(i) {
  let e = document.createElement("canvas"),
    t = (e.width = e.height = 512),
    n = e.getContext("2d");
  ((n.fillStyle = "#dedede"), n.fillRect(0, 0, t, t));
  for (let r = 4; r <= 512; r *= 2) {
    let o = document.createElement("canvas");
    o.width = o.height = r;
    let a = o.getContext("2d");
    for (let A = 0; A < r * r; A++)
      ((a.fillStyle = rand() < 0.5 ? "white" : "black"),
        a.fillRect(A % r, (A / r) | 0, 1, 1));
    ((n.globalAlpha = r == 512 ? 0.17 : 0.066), n.drawImage(o, 0, 0, t, t));
  }
  n.globalAlpha = 1;
  for (let r = 0; r < 1400; r++)
    ((n.fillStyle = rand() < 0.5 ? "#fff5" : "#0004"),
      n.fillRect(rand() * t, rand() * t, rand() ** 6 * 24 + 1, rand() * 1.3));
  for (let r = 0; r < 30; r++)
    ((n.strokeStyle = "rgba(15,11,9," + 0.22 / (r + 1) ** 0.75 + ")"),
      (n.lineWidth = r * 2 + 1),
      n.strokeRect(0, 0, t, t));
  if (i == "grate")
    for (let r = 0; r < 16; r++)
      for (let o = 0; o < 8; o++) {
        let a = r * 32 + 4,
          A = o * 64 + 5;
        ((n.fillStyle = "#fff"),
          n.fillRect(a, A, 24, 56),
          (n.fillStyle = "#111"),
          n.fillRect(a, A, 24, 52),
          (n.fillStyle = "#363431"),
          n.fillRect(a + 3, A + 6, 18, 46));
      }
  if (i == "pad")
    for (let r of [13, 499])
      ((n.strokeStyle = "#28242099"),
        n.setLineDash([5, 3]),
        n.strokeRect(12, 12, 488, 488));
  let s = new THREE.CanvasTexture(e);
  return ((s.anisotropy = 4), s);
}
var At = new THREE.MeshStandardMaterial({
    map: texture(),
    roughness: 0.58,
    metalness: 0.31,
  }),
  Kt = new THREE.MeshStandardMaterial({ map: texture("pad"), roughness: 0.85 }),
  Np = new THREE.MeshStandardMaterial({ map: texture("grate") }),
  dn = new THREE.MeshBasicMaterial(),
  qp = new THREE.MeshStandardMaterial({ metalness: 0.66, roughness: 0.26 });
for (let i of [At, Np, Kt])
  ((i.bumpMap = i.map), (i.bumpScale = i === Np ? 0.015 : 0.0017));
var box = new THREE.BoxGeometry(),
  round = new RoundedBoxGeometry(1, 1, 1, 3, 0.13),
  cylinder = new THREE.CylinderGeometry(1, 1, 1, 49),
  batches = new Map(),
  ob = new THREE.Object3D(),
  pn = ob,
  activeBatch = batches;
function groupAt(i, e, t, n, s, r, o) {
  let a = pn;
  ((pn = new THREE.Object3D()),
    pn.position.set(i, e, t),
    pn.rotation.set(n, s, r, "YXZ"),
    pn.updateMatrix(),
    pn.matrixWorld.multiplyMatrices(a.matrixWorld, pn.matrix),
    o(),
    (pn = a));
}
var instanceTransform = new THREE.Object3D();
function addInstance(i, e, t, n, s, r, o, a, A = At, c = 0, l = 0, f = 0) {
  let h =
    i.uuid +
    A.uuid +
    ":" +
    Math.round(pn.matrixWorld.elements[12] / 5) +
    ":" +
    Math.round(pn.matrixWorld.elements[14] / 5);
  (activeBatch.has(h) || activeBatch.set(h, { geo: i, mat: A, items: [] }),
    instanceTransform.position.set(e, t, n),
    instanceTransform.scale.set(s, r, o),
    instanceTransform.rotation.set(c, l, f, "YXZ"),
    instanceTransform.updateMatrix(),
    activeBatch
      .get(h)
      .items.push([
        new THREE.Matrix4().multiplyMatrices(
          pn.matrixWorld,
          instanceTransform.matrix,
        ),
        new THREE.Color(a),
      ]));
}
var boxPart = (...i) => addInstance(box, ...i),
  roundPart = (...i) => addInstance(round, ...i),
  cylinderPart = (i, e, t, n, s, r, o, a, A) =>
    addInstance(cylinder, i, e, t, n, s, n, r, o, a, 0, A),
  black = 1316121,
  iron = 4409162,
  steel = 10066068,
  xn = 13814459,
  $i = 8731172,
  Sh = 11497542,
  wn = 16773084,
  Dn = 12246527,
  amber = 16750126,
  red = 16724499,
  Vp = [];
function addLight(i, e, t, n, s, r) {
  let o = new THREE.PointLight(n, s, r, 1.65);
  (o.position.set(i, e, t).applyMatrix4(pn.matrixWorld),
    Vp.push(o),
    scene.add(o));
}
function xw(i, e, t = black) {
  let n = new THREE.CatmullRomCurve3(
      i.map((r) => new Vec3(...r).applyMatrix4(pn.matrixWorld)),
    ),
    s = new THREE.Mesh(
      new THREE.TubeGeometry(n, i.length * 9, e, 14),
      At.clone(),
    );
  (s.material.color.setHex(t), scene.add(s));
}
var P1 = [];
function panel(i, e, t, n, s, r, o) {
  (P1.push(new Vec3(i, e, t).applyMatrix4(pn.matrixWorld)),
    boxPart(i, e, t, n, s, 0.06, black),
    boxPart(
      i,
      e,
      t + 0.033,
      n - 0.017,
      s - 0.018,
      0.009,
      pick([iron, 2565928, 3289911]),
    ));
  for (let c of [-1, 1])
    for (let l of [-1, 1])
      cylinderPart(
        i + c * (n / 2 - 0.019),
        e + l * (s / 2 - 0.019),
        t + 0.04,
        0.006,
        0.006,
        steel,
        At,
        P / 2,
      );
  let a = (n - 0.06) / r,
    A = (s - 0.05) / o;
  for (let c = 0; c < o; c++) {
    let l = rand(),
      f = pick([red, Dn, amber, wn, wn, red, 6674687]);
    for (let h = 0; h < r; h++) {
      let u = i + (h - (r - 1) / 2) * a,
        d = e + (c - (o - 1) / 2) * A,
        m = Math.min(a, A);
      if (l < 0.3)
        (cylinderPart(u, d, t + 0.049, m * 0.32, 0.021, black, At, P / 2),
          cylinderPart(
            u,
            d,
            t + 0.069,
            m * 0.12,
            0.043,
            steel,
            qp,
            P / 2 + pick([0.55, -0.55]),
          ));
      else if (l < 0.46)
        (cylinderPart(u, d, t + 0.056, m * 0.39, 0.038, black, At, P / 2),
          boxPart(u, d, t + 0.077, 0.005, m * 0.5, 0.003, xn));
      else {
        boxPart(u, d, t + 0.046, a * 0.88, A * 0.75, 0.02, black);
        let g = rand() < 0.34;
        boxPart(
          u,
          d,
          t + 0.06,
          a * 0.68,
          A * (l > 0.84 ? 0.22 : 0.53),
          0.018,
          g
            ? rand() < 0.8
              ? f
              : pick([Dn, amber, red])
            : pick([iron, $i, black]),
          g ? dn : At,
        );
      }
      h % 2 === 0 &&
        boxPart(u, d - A * 0.43, t + 0.04, a * 0.65, 0.003, 0.002, xn);
    }
  }
}
function ab(i, e, t, n, s = 0) {
  boxPart(i, -0.12, e, t, 0.11, n, black);
  let r = Math.ceil(t / 0.94),
    o = Math.ceil(n / 0.94);
  for (let a = 0; a < r; a++)
    for (let A = 0; A < o; A++)
      boxPart(
        i - t / 2 + (t / r) * (a + 0.5),
        s - 0.056,
        e - n / 2 + (n / o) * (A + 0.5),
        t / r - 0.008,
        0.11,
        n / o - 0.008,
        steel,
        (a + A) % 4 ? Np : At,
      );
}
function ur(i, e, t, n, s = 32, r = 1.32, o = 0.11, a = !1) {
  for (let A = 0; A < s; A++)
    groupAt(0, r, i, 0, 0, (A * tau) / s, () =>
      (a ? roundPart : boxPart)(
        0,
        e,
        0,
        2 * Math.tan(P / s) * e + 0.005,
        o,
        t,
        n,
        a ? Kt : At,
      ),
    );
}
function T1(i, e, t) {
  let n = t ? Sh : 6446677;
  groupAt(i, 0, e, 0, 0, 0, () => {
    (cylinderPart(0, 0.2, 0, 0.19, 0.4, iron),
      cylinderPart(0, 0.08, 0, 0.32, 0.1, black),
      roundPart(0, 0.45, 0, 0.67, 0.19, 0.69, n, Kt));
    for (let s of [-1, 1])
      (boxPart(0.34 * s, 0.6, 0, 0.06, 0.3, 0.34, iron),
        roundPart(0.34 * s, 0.75, -0.05, 0.11, 0.09, 0.54, black, Kt));
    groupAt(0, 1, 0.26, 0.13, 0, 0, () => {
      roundPart(0, 0, 0, 0.7, 1.13, 0.24, n, Kt);
      for (let s = -3; s <= 3; s++)
        roundPart(0, s * 0.126, -0.121, 0.51, 0.123, 0.087, n, Kt);
      for (let s of [-1, 1])
        (roundPart(s * 0.302, 0, -0.066, 0.122, 1.03, 0.24, n, Kt),
          roundPart(s * 0.3, 0, 0.115, 0.068, 0.97, 0.025, n, Kt));
      (roundPart(0, 0.49, -0.044, 0.56, 0.26, 0.31, n, Kt),
        roundPart(0, -0.04, 0.119, 0.494, 0.81, 0.022, n, Kt));
      for (let s = 0; s < 5; s++)
        boxPart(0, -0.31 + s * 0.026, 0.132, 0.31, 0.009, 0.009, 6439987);
    });
  });
}
var Ws = 11,
  qr = -9.48,
  Sp = 1.3;
groupAt(Ws, 0, qr, 0, 0, 0, () => {
  (pn.matrixWorld.scale(new Vec3(0.736 * Sp, 1, 0.601)),
    ab(0, -1.48, 3.1, 6.6));
  for (let i of [-2.92, -1.38, 0.1, 1.68]) ur(i, 2, 0.14, iron);
  for (let i = -6; i <= 6; i++)
    groupAt(0, 1.32, 0, 0, 0, (i * P) / 8, () => {
      boxPart(0, 2.08, -0.58, 0.85, 0.15, 4.86, iron);
      for (let e = 0; e < 6; e++) {
        let t = -2.55 + e * 0.77;
        (Math.abs(i) <= 4 || e >= 4
          ? groupAt(0, 1.955, t, P / 2, 0, 0, () => {
              if ((e + Math.abs(i)) % 3 === 0 || i == 0) {
                boxPart(0, 0, 0, 0.75, 0.736, 0.07, 2500395);
                for (let n = -3; n <= 3; n++) {
                  cylinderPart(
                    n * 0.086,
                    0,
                    0.056,
                    0.027,
                    0.71,
                    n % 3 ? iron : steel,
                  );
                  for (let s of [-1, 1])
                    cylinderPart(
                      n * 0.086,
                      s * 0.23,
                      0.056,
                      0.034,
                      0.05,
                      black,
                    );
                }
                for (let n of [-1, 1])
                  (boxPart(0, n * 0.15, 0.09, 0.68, 0.035, 0.02, steel),
                    boxPart(0, n * 0.27, 0.104, 0.55, 0.045, 0.042, wn, dn));
              } else if (Math.abs(i) == 4 || Math.abs(i) == 1) {
                (panel(-0.18, 0, 0, 0.36, 0.73, 6, 9),
                  panel(0.19, -0.19, 0, 0.35, 0.34, 4, 5),
                  boxPart(0.19, 0.17, 0.014, 0.344, 0.36, 0.08, black));
                for (let n = 0; n < 9; n++)
                  boxPart(
                    0.19,
                    0.039 + n * 0.033,
                    0.062,
                    0.278,
                    0.014,
                    0.031,
                    iron,
                  );
              } else panel(0, 0, 0, 0.755, 0.73, Math.abs(i) < 3 ? 7 : 10, 7);
            })
          : roundPart(0, 1.95, t, 0.76, 0.13, 0.74, iron),
          boxPart(0.387, 1.92, t, 0.026, 0.11, 0.76, steel),
          Math.abs(i) == 2 &&
            boxPart(0.34, 1.87, t, 0.026, 0.02, 0.59, wn, dn));
      }
    });
  for (let i of [-1, 1]) {
    for (let [e, t, n] of [
      [i * 0.66, -1.32, !0],
      [i * 1.16, 0.57, !1],
    ])
      groupAt(e / Sp, 0, t, 0, 0, 0, () => {
        (pn.matrixWorld.scale(new Vec3(1 / Sp, 1, 1)), T1(0, 0, n));
      });
    groupAt(i * 0.64, 0, 0, 0, 0, 0, () => {
      (pn.matrixWorld.scale(new Vec3(1 / Sp, 1, 1)),
        groupAt(i * 1.46, 0.94, -1.45, -0.96, -i * 1.28, 0, () => {
          for (let e = -2; e <= 2; e++) panel(e * 0.49, 0, 0, 0.48, 0.62, 7, 8);
        }),
        boxPart(i * 1.46, 0.45, -1.5, 0.51, 0.9, 2.8, black));
    });
  }
  for (let [i, e] of [
    [-3, 2],
    [-4.19, 1.57],
    [-5.37, 1.13],
  ])
    (ur(i, e, 0.127, iron, 10, 1.32, 0.105),
      ur(i + 0.069, e, 0.025, steel, 10, 1.32, 0.048));
  for (let i = 0; i < 10; i++)
    groupAt(0, 1.32, -4.18, 0, 0, ((i + 0.5) * tau) / 10, () => {
      (boxPart(0, 1.65, 0, 0.118, 0.165, 2.62, iron, At, -0.367),
        boxPart(0, 1.565, 0.018, 0.048, 0.018, 2.61, steel, At, -0.367),
        i >= 3 &&
          i <= 6 &&
          boxPart(0, 1.595, 0, 1.36, 0.07, 2.6, iron, At, -0.356));
    });
  (boxPart(0, 0.49, -3.32, 3.36, 0.98, 1.27, black),
    groupAt(0, 1.13, -2.94, -0.94, 0, 0, () => {
      for (let i = -3; i <= 3; i++) panel(i * 0.47, 0, 0, 0.46, 0.77, 7, 8);
      boxPart(0, 0.4, 0, 3.35, 0.07, 0.16, black);
    }));
  for (let i of [-1, 1])
    for (let e of [0.42, 0.88])
      (cylinderPart(e * i, 0.99, -2.38, 0.026, 0.67, steel, qp, P / 2),
        cylinderPart(e * i, 1.04, -2.06, 0.043, 0.26, black, At, -0.34),
        cylinderPart(e * i, 1.17, -2.1, 0.034, 0.022, red));
  boxPart(0, 0.4, -1.8, 0.47, 0.8, 1.88, black);
  for (let i = 0; i < 3; i++)
    groupAt(0, 0.826, -2.34 + i * 0.55, -P / 2, 0, 0, () =>
      panel(0, 0, 0, 0.45, 0.54, 6, 7),
    );
  for (let i of [-1, 1])
    (boxPart(0.067 * i, 1, -1.53, 0.024, 0.41, 0.07, steel, At, 0.35),
      cylinderPart(0.067 * i, 1.18, -1.46, 0.041, 0.115, black, At, 0, P / 2));
  for (let i of [-1, 1])
    for (let e = 0; e < 3; e++)
      groupAt(i * 1.38, 1.32, 1.64, 0, P, 0, () =>
        panel(0, (e - 1) * 0.61, 0, 0.62, 0.6, 8, 8),
      );
  (ur(1.73, 1.69, 0.19, black, 32, 1.32, 0.75),
    ur(1.68, 1.29, 0.31, xn, 22, 1.24, 0.29, !0),
    addLight(0, 2.64, -1.2, 16768957, 5, 4.8),
    addLight(0, 1.95, -4.3, 9685759, 10, 5.6),
    addLight(0, 2, 1.6, 16433302, 3, 4));
});
var half = P / 2;
function S1(i, e, t, n, s = 1.12, r = 0.19, o = "#ffca86") {
  let a = document.createElement("canvas");
  ((a.width = 512), (a.height = 80));
  let A = a.getContext("2d");
  ((A.fillStyle = "#0c1118"),
    A.fillRect(0, 0, 512, 80),
    (A.font = "bold 48px monospace"),
    (A.textAlign = "center"),
    (A.fillStyle = o),
    A.fillText(i.toUpperCase(), 256, 58, 487));
  let c = new THREE.Mesh(
    new THREE.PlaneGeometry(s, r),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(a) }),
  );
  (c.position.set(e, t, n).applyMatrix4(pn.matrixWorld),
    c.quaternion.setFromRotationMatrix(
      new THREE.Matrix4().extractRotation(pn.matrixWorld),
    ),
    (c.scale.x = Math.min(1, new Vec3().setFromMatrixScale(pn.matrixWorld).x)),
    scene.add(c));
}
var un = (i, e) => [(i - 448) / 21.6, (e - 588) / 21.6],
  ys = P / 180,
  deck = [],
  walls = [],
  entrances = [],
  Pw = [],
  Tw = [],
  Aa = (i, e, t = 0, n = 0) => [
    t + i * Math.cos(e * ys),
    n + i * Math.sin(e * ys),
  ],
  pA = (i, e, t, n = 0, s = 0, r = Math.ceil(Math.abs(t - e) / 5)) =>
    Array.from({ length: r + 1 }, (o, a) => Aa(i, e + ((t - e) * a) / r, n, s)),
  Do = (i, e, t, n) => [
    [i, e],
    [t, e],
    [t, n],
    [i, n],
  ];
function b1(i, e, [[t, n], [s, r]]) {
  let o = s - t,
    a = r - n,
    A = THREE.MathUtils.clamp(
      ((i - t) * o + (e - n) * a) / (o * o + a * a || 1),
      0,
      1,
    );
  return Math.hypot(t + o * A - i, n + a * A - e);
}
function contains(i, e, t) {
  let n = !1;
  for (let s = 0, r = i.length - 1; s < i.length; r = s++) {
    let [o, a] = i[s],
      [A, c] = i[r];
    a > t != c > t && e < ((A - o) * (t - a)) / (c - a) + o && (n = !n);
  }
  return n;
}
var l0 = Np.clone(),
  bh = At.clone();
for (let i of [l0, bh])
  ((i.map = i.map.clone()),
    (i.map.wrapS = i.map.wrapT = THREE.RepeatWrapping),
    (i.map.needsUpdate = !0),
    (i.bumpMap = i.map),
    (i.side = THREE.DoubleSide));
l0.color.setHex(9802899);
bh.color.setHex(8552313);
function zone(i, e, t = 2.73) {
  if ((deck.push({ name: i, points: e }), !t)) return;
  let n = new THREE.Shape(e.map(([r, o]) => new THREE.Vector2(r, o)));
  i === "Machinery" &&
    n.holes.push(new THREE.Path().absarc(0, -1.02, 0.746, 0, tau, !0));
  const roofShape = n.clone();
  if (i === "Main corridor" && contains(e, 2.66, -3.85)) {
    const hole = new THREE.Path();
    hole.moveTo(2.16, -4.28);
    hole.lineTo(3.16, -4.28);
    hole.lineTo(3.16, -3.42);
    hole.lineTo(2.16, -3.42);
    hole.closePath();
    n.holes.push(hole);
  }
  let s = new THREE.ShapeGeometry(n);
  s.rotateX(half);
  for (let r of [0, t]) {
    let o = new THREE.Mesh(
      r && n.holes.length !== roofShape.holes.length
        ? new THREE.ShapeGeometry(roofShape).rotateX(half)
        : s,
      r ? bh : l0,
    );
    ((o.position.y = r), scene.add(o));
  }
}
function wall(i, e, t = steel) {
  let [n, s] = i,
    [r, o] = e,
    a = Math.hypot(r - n, o - s);
  a < 0.01 ||
    (walls.push([i, e]),
    groupAt(
      (n + r) / 2,
      0,
      (s + o) / 2,
      0,
      -Math.atan2(o - s, r - n),
      0,
      () => {
        boxPart(0, 1.368, 0, a + 0.035, 2.78, 0.12, iron);
        let A = Math.ceil(a / 0.91);
        for (let c = 0; c < A; c++) {
          let l = a * ((c + 0.5) / A - 0.5);
          (roundPart(l, 1.37, 0, a / A - 0.012, 2.51, 0.185, t),
            boxPart(l, 0.261, 0, a / A, 0.052, 0.2, iron));
        }
        for (let c = 0; c < 3; c++)
          cylinderPart(
            0,
            2.32 + c * 0.094,
            0,
            0.115,
            a,
            c == 1 ? iron : black,
            At,
            0,
            half,
          );
      },
    ));
}
function ki(...i) {
  for (let e = 1; e < i.length; e++) wall(i[e - 1], i[e]);
}
function Jc(i, e, t, n, s = 1.96) {
  (entrances.push([i, e, t, s]),
    groupAt(i, 0, e, 0, t, 0, () => {
      for (let r of [-1, 1])
        (boxPart((r * s) / 2, 1.21, 0, 0.143, 2.43, 0.236, iron),
          roundPart(r * (s / 2 - 0.079), 1.19, 0, 0.13, 2.12, 0.225, xn, Kt),
          boxPart(r * (s / 2 - 0.135), 1.48, 0, 0.024, 0.409, 0.206, Dn, dn));
      boxPart(0, 2.431, 0, s, 0.528, 0.231, iron);
      for (let r of [-1, 1])
        groupAt(0, 0, 0, 0, r == 1 ? 0 : P, 0, () =>
          S1(n, 0, 2.313, 0.128, Math.min(s - 0.08, 1.46), 0.209),
        );
    }));
}
function jn(i, e, t = wn, n = 0) {
  groupAt(i, 0, e, 0, n, 0, () => {
    (boxPart(0, 2.645, 0, 1.52, 0.137, 0.51, iron),
      boxPart(0, 2.562, 0, 1.39, 0.041, 0.373, t, dn));
    for (let s = -3; s <= 3; s++)
      boxPart(s * 0.195, 2.528, 0, 0.028, 0.033, 0.401, steel);
    addLight(0, 2.15, 0, t, 4, 4.65);
  });
}
function addSpot(i, e, t, n, s = -0.15) {
  Tw.push([i, e, t, n, s]);
}
function Fn(i, e, t, n, s = 0) {
  Pw.push([i, e, t, n, s]);
}
var cb = [
    [-57, "Hold II"],
    [-29, "Cockpit"],
    [0, "Boarding ramp"],
    [29, "Hold III"],
    [60, "Escape pods"],
  ],
  lb = [
    [-19, "Gun well"],
    [36, "Engineering"],
  ];
function Sw(i, e, t, n, s, r, o) {
  let a = Math.ceil(((s - n) * ys * t) / 0.49),
    A = (s - n) / a;
  zone("Main corridor", [
    ...pA(t + 1.26, n, s, i, e),
    ...pA(t - 1.26, s, n, i, e),
  ]);
  for (let c of [-1, 1]) {
    let l = t + c * 1.26,
      f = c == 1 ? r : o;
    for (let [h, u] of f) {
      let [d, m] = Aa(l, h, i, e);
      Jc(d, m, -half - h * ys, u, 1.87);
    }
    for (let h = 0; h < a; h++) {
      let u = n + A * (h + 0.5),
        [d, m] = Aa(t, u, i, e),
        g = f.some(([v]) => Math.abs(u - v) * ys * l < 0.97),
        p = 2 * Math.tan((A * ys) / 2);
      (g || walls.push([Aa(l, u - A / 2, i, e), Aa(l, u + A / 2, i, e)]),
        groupAt(d, 0, m, 0, -u * ys, 0, () => {
          (h % 6 == 2 && c == 1 && addLight(0, 1.86, 0, wn, 4.4, 3.92),
            c == 1 &&
              (boxPart(0, 2.47, 0, 0.34, 0.111, p * t, black),
              boxPart(0, 2.398, 0, 0.227, 0.035, p * t - 0.045, wn, dn)));
          for (let v = 1; v <= 7; v++) {
            if (g && v >= 2) continue;
            let B = (v * P) / 10,
              E = p * (t + c * 1.31 * Math.sin(B));
            groupAt(0, 1.22, 0, 0, 0, -c * B, () => {
              if (
                (boxPart(0, 1.397, 0, 0.475, 0.17, E + 0.085, iron),
                v == 3 || v == 6)
              ) {
                for (let x = -2; x <= 2; x++)
                  cylinderPart(
                    x * 0.073,
                    1.248,
                    0,
                    0.034,
                    E + 0.036,
                    x == 1 ? steel : black,
                    At,
                    half,
                  );
                boxPart(0, 1.208, E * 0.37, 0.416, 0.035, 0.049, steel);
              } else
                v == 7
                  ? (boxPart(0, 1.309, 0, 0.413, 0.165, E + 0.01, iron),
                    boxPart(0, 1.218, 0, 0.208, 0.034, E * 0.79, Dn, dn))
                  : roundPart(
                      0,
                      1.318,
                      0,
                      0.417,
                      0.237,
                      E + 0.008,
                      pick([xn, 13419444, 12103587]),
                      Kt,
                    );
            });
          }
        }));
    }
  }
}
// The engine-room bulkhead is the radial end of the padded corridor.
const engineAngle = 73,
  engineInner = Aa(3.4, engineAngle),
  engineOuter = Aa(5.92, engineAngle),
  engineCenter = Aa(4.66, engineAngle),
  engineWidth = 2.24;
Sw(0, 0, 4.66, -74, engineAngle, cb, lb);
Sw(0, 0, 4.66, 126, 172, [[145, "Crew quarters"]], [[143, "Refresher"]]);
Sw(-5.23, -0.785, 3.53, 180, 270, [], [[216, "Circuitry bay"]]);
zone("Main hold", Do(-5.23, -8.39, 1.34, -2.38));
ki([-5.23, -5.55], [-5.23, -6.02]);
ki([-5.23, -7.92], [-5.23, -8.39], [-4.46, -8.39]);
ki([-0.45, -8.39], [1.34, -8.39], [1.34, -5.72]);
ki([1.34, -3.3], [1.34, -2.38], [-5.23, -2.38], [-5.23, -3.03]);
Jc(-5.23, -6.97, half, "Galley");
Jc(-5.23, -4.31, half, "Port passage", 2.29);
Jc(1.34, -4.5, half, "Main hold", 2.24);
jn(-3.4, -6.44);
jn(-2.09, -3.46);
boxPart(-3.2, 0.01, -6.2, 1.91, 0.02, 1.72, black);
for (let i of [-1, 1]) {
  boxPart(-3.2 + 0.461 * i, 0.025, -6.2, 0.887, 0.026, 1.61, steel);
  for (let e of [-1, 1])
    boxPart(
      -3.2 + 0.655 * i,
      0.042,
      -6.2 + 0.57 * e,
      0.17,
      0.024,
      0.058,
      black,
    );
}
groupAt(-0.36, 0, -6.07, 0, 0, 0, () => {
  (pn.matrixWorld.scale(new Vec3(0.79, 1, 0.79)),
    groupAt(0, 0, 0, 0, -P / 2, 0, () => {
      for (let i = -7; i <= 7; i++)
        groupAt(0, 0, 0, 0, i * 0.216, 0, () => {
          (boxPart(0, 0.22, -1.29, 0.31, 0.42, 0.71, iron),
            roundPart(0, 0.47, -1.28, 0.298, 0.17, 0.67, 7951938, Kt),
            roundPart(0, 0.85, -1.57, 0.347, 0.777, 0.224, 9594442, Kt, 0.14),
            roundPart(0, 1.36, -1.68, 0.359, 0.24, 0.21, xn, Kt));
        });
      for (let [i, e, t, n] of [
        [0.42, 0.09, 0.07, black],
        [0.24, 0.59, 0.38, steel],
        [0.56, 0.15, 0.7, black],
        [0.664, 0.073, 0.81, steel],
        [0.617, 0.02, 0.858, black],
      ])
        addInstance(
          new THREE.CylinderGeometry(i, i, e, 80),
          0,
          t,
          0,
          1,
          1,
          1,
          n,
        );
      for (let i = 0; i < 20; i++)
        groupAt(0, 0, 0, 0, (i * tau) / 20, 0, () => {
          (boxPart(0, 0.7, 0.564, 0.084, 0.048, 0.02, i % 3 ? amber : Dn, dn),
            cylinderPart(0, 0.849, 0.639, 0.013, 0.009, black));
        });
      for (let i = 0; i < 5; i++) {
        let e = new THREE.RingGeometry(
          0.086 + i * 0.104,
          0.19 + i * 0.104,
          5,
          1,
          0,
          tau / 24,
        );
        for (let t = i % 2; t < 24; t += 2)
          addInstance(e, 0, 0.87, 0, 1, 1, 1, xn, At, -P / 2, (t * tau) / 24);
      }
      addLight(-0.31, 2, 0, 16764305, 5, 3.6);
    }));
});
Fn(-0.36, -6.07, 0.955, 0.955);
Fn(-0.36, -7.134, 2.22, 0.407);
for (let i of [-1, 1]) Fn(-0.36 + i * 1.073, -6.396, 0.431, 0.795);
groupAt(0.056, 0, -5.916, 0, P, 0, () => {
  (pn.matrixWorld.scale(new Vec3(0.702, 1, 0.937)),
    boxPart(0, 0.43, -3.24, 3.11, 0.86, 1, iron));
  for (let i = -2; i <= 2; i++)
    (groupAt(i * 0.607, 1.55, -3.51, -0.18, 0, 0, () =>
      panel(0, 0, 0, 0.6, 1.22, 8, 14),
    ),
      groupAt(i * 0.607, 0.923, -3.045, -1.38, 0, 0, () =>
        panel(0, 0, 0, 0.6, 0.66, 7, 8),
      ));
  for (let i of [-1, 1]) {
    (roundPart(i * 0.62, 1.68, -3.31, 0.57, 0.46, 0.31, black),
      roundPart(i * 0.62, 1.68, -3.14, 0.459, 0.35, 0.05, 2583680, dn));
    for (let e = 0; e < 13; e++)
      boxPart(
        i * 0.62,
        1.57 + e * 0.017,
        -3.11,
        0.39 * rand(),
        0.006,
        0.006,
        Dn,
        dn,
      );
  }
  (T1(0.14, -2.21, !1), addLight(0, 1.89, -2.47, Dn, 4, 3.5));
  for (let i = 0; i < 11; i++)
    xw(
      [
        [-2.6, 2.64, -1.8],
        [-1.68, 2.19 + rand() * 0.37, -2.46],
        [-1.6, 1.76, -3.1],
        [-1.81, 0.16, -2.85 + rand() * 0.37],
      ],
      0.022,
      pick([black, iron, $i]),
    );
});
Fn(0.056, -2.881, 2.218, 0.972);
Fn(-0.041, -3.857, 0.574, 0.723);
zone("Forward hold", [un(335, 365), un(407, 342), un(407, 407), un(335, 407)]);
ki(un(335, 407), un(335, 365), un(407, 342), un(407, 382));
wall([-2.83, -8.39], [-2.17, -8.39]);
zone("Forward airlock", Do(-1.9, -11.41, 1.87, -8.39));
ki([-1.9, -11.41], [1.87, -11.41], [1.87, -8.39], [1.34, -8.39]);
Jc(-3.636, -8.39, 0, "Forward hold", 1.68);
Jc(-1.328, -8.39, 0, "Airlock", 1.713);
addSpot("Forward hold", -3.513, -8.85, 0);
addSpot("Forward airlock", -0.643, -9.175, 0);
groupAt(0, 0, -11.207, 0, 0, 0, () => {
  (cylinderPart(0, 1.18, 0, 1.096, 0.139, iron, At, half),
    ur(0.074, 1.036, 0.158, xn, 24, 1.19, 0.135, !0),
    boxPart(0, 1.192, 0.084, 0.034, 1.92, 0.032, black),
    panel(0.431, 1.254, 0.102, 0.288, 0.514, 3, 6));
});
for (let i of [-4.78, -2.613])
  for (let e = 0; e < 2; e++)
    (roundPart(i, 0.402 + e * 0.81, -9.631, 0.604, 0.786, 0.849, iron),
      boxPart(i, 0.403 + e * 0.81, -9.173, 0.463, 0.067, 0.04, steel));
jn(-3.5, -9.482);
jn(0, -9.818);
var bw = [
  un(489, 342),
  un(536, 356),
  un(592, 379),
  un(638, 416),
  un(638, 434),
  ...pA(5.92, -41, -71),
  [1.87, -7.29],
];
zone("Hold II", bw);
ki(...bw.slice(0, 6));
ki(...bw.slice(-2), [1.87, -8.39]);
for (let [i, e] of [
  [4.16, -9.47],
  [5.31, -9.17],
  [6.37, -8.26],
  [6.84, -7.44],
]) {
  Fn(i, e, 0.822, 0.789);
  for (let t = 0; t < 2; t++)
    (roundPart(i, 0.463 + t * 0.876, e, 0.82, 0.851, 0.787, steel),
      boxPart(i, 0.556 + t * 0.876, e + 0.394, 0.466, 0.065, 0.019, black));
}
addSpot("Hold II", 3.33, -5.49, -0.436);
groupAt(2.57, 0, -8.09, 0, 0, 0, () => {
  for (let i = 0; i < 3; i++) {
    cylinderPart(0, 1.16, i * 0.624, 0.288, 2.27, steel);
    for (let e of [0.28, 1.66, 2.17])
      cylinderPart(0, e, i * 0.624, 0.313, 0.087, iron);
  }
  panel(0.299, 1.46, 0.68, 0.323, 0.534, 4, 5);
});
Fn(2.59, -7.46, 0.67, 1.81);
addSpot("Life support", 4.319, -6.928, 1.237, -0.134);
jn(4.496, -7.871);
jn(2.736, -9.56, Dn);
zone("Port airlock", Do(-12.19, -0.788, -3.35, 0.824));
ki([-3.35, 0.824], [-3.623, 0.824]);
ki([-5.91, 0.824], [-12.19, 0.824], [-12.19, -0.788], [-10.018, -0.788]);
ki([-7.487, -0.788], [-3.35, -0.788], [-3.35, 0.824]);
groupAt(-12.02, 0, 0, 0, half, 0, () => {
  (cylinderPart(0, 1.22, 0, 0.879, 0.145, steel, At, half),
    ur(0.074, 0.809, 0.122, iron, 24, 1.22, 0.135),
    boxPart(0, 1.21, 0.101, 0.032, 1.603, 0.05, black),
    panel(0.362, 1.3, 0.13, 0.234, 0.496, 3, 6));
});
for (let i of [-10.35, -7.581, -5.061]) jn(i, 0);
for (let i of [-7.65, -5.99])
  (cylinderPart(i, 0.024, 0, 0.659, 0.04, iron),
    cylinderPart(i, 0.05, 0, 0.588, 0.022, steel),
    cylinderPart(i, 2.67, 0, 0.65, 0.121, black));
addSpot("Port airlock", -9.373, 0, half);
zone("Circuitry bay", [[-5.23, -0.785], ...pA(2.27, 180, 270, -5.23, -0.785)]);
wall([-5.23, -0.785], [-5.23, -3.051]);
groupAt(-5.386, 0, -1.646, 0, -half, 0, () =>
  panel(0, 1.296, 0, 1.231, 1.46, 10, 12),
);
jn(-6.121, -1.674, Dn);
addSpot("Circuitry bay", -6.747, -1.738, -half);
function _h(i, e) {
  zone(
    i,
    e.map(([t, n]) => un(t, n)),
  );
}
function da(...i) {
  ki(...i.map(([e, t]) => un(e, t)));
}
var I1 = [un(574, 621), un(670, 644), un(652, 697), un(607, 757), un(532, 680)];
zone("Hold III", [...I1, ...pA(5.92, 48, 15)]);
ki(...I1);
addSpot("Hold III", 6.067, 4.081, -2.19);
groupAt(8.668, 0, 2.644, 0, -0.217, 0, () => {
  (boxPart(0, 0.448, 0, 2.694, 0.896, 0.896, iron),
    boxPart(0, 0.924, 0, 2.751, 0.073, 0.957, steel),
    boxPart(0, 1.42, -0.179, 2.07, 0.941, 0.2, iron),
    panel(0, 1.4, -0.067, 1.89, 0.818, 14, 7));
  for (let i = -2; i <= 2; i++)
    cylinderPart(i * 0.377, 1.04, 0.128, 0.091, 0.184, steel);
});
Fn(8.668, 2.644, 2.694, 0.968, P - 0.217);
addSpot("Workbench", 7.84, 4.435, -0.368, -0.269);
groupAt(6.43, 0, 5.929, 0, -2.31, 0, () => {
  for (let i of [-1, 1])
    for (let e = 0; e < 2; e++)
      (roundPart(0.451 * i, 0.395 + e * 0.763, 0, 0.857, 0.739, 0.93, 7960173),
        boxPart(
          0.451 * i,
          0.372 + e * 0.763,
          0.483,
          0.632,
          0.117,
          0.043,
          iron,
        ));
});
Fn(6.43, 5.929, 1.821, 0.934, -2.31);
for (let i = -1; i <= 1; i++)
  cylinderPart(8.687 + i * 0.38, 1.225, 5.362 - i * 0.48, 0.278, 2.38, iron);
groupAt(9.557, 0, 3.633, 0, -half, 0, () =>
  panel(0, 1.33, 0, 0.617, 0.883, 7, 8),
);
cylinderPart(9.192, 0.093, 3.633, 0.442, 0.181, steel);
jn(7.36, 4.319);
jn(6.394, 6.442, Dn);
_h("Crew quarters", [
  [326, 624],
  [237, 644],
  [274, 727],
  [337, 691],
  [359, 671],
  [341, 646],
]);
da([326, 624], [237, 644], [274, 727], [297, 714]);
da([333, 692], [359, 671]);
_h("Walk-in closet", [
  [297, 714],
  [359, 671],
  [397, 731],
  [346, 770],
]);
da([297, 714], [346, 770], [397, 731], [359, 671]);
groupAt(-8.433, 0, 2.996, 0, 0.223, 0, () => {
  (roundPart(0, 0.39, 0, 2.133, 0.568, 1.29, iron),
    roundPart(0, 0.754, 0, 2.181, 0.216, 1.361, xn, Kt),
    roundPart(-0.761, 0.941, 0, 0.46, 0.197, 1.175, steel, Kt));
  (boxPart(0, 1.525, -0.495, 2.12, 0.059, 0.314, iron),
    boxPart(0, 1.525, -0.495, 2.12, 0.059, 0.314, iron),
    boxPart(0, 1.554, -0.343, 2.14, 0.052, 0.02, steel));
  for (let t of [-1, 1])
    boxPart(t * 0.85, 1.398, -0.544, 0.037, 0.33, 0.039, iron, 0.66);
  for (let t = 0; t < 8; t++) {
    let n = 0.176 + 0.038 * Math.sin(t * 13),
      s = -0.94 + t * 0.061;
    (roundPart(
      s,
      1.556 + n / 2,
      -0.5,
      0.059,
      n,
      0.155,
      [$i, iron, xn, 3164756][t % 4],
    ),
      boxPart(s, 1.59, -0.418, 0.039, 0.018, 0.006, t % 2 ? wn : amber));
  }
  for (let t = 0; t < 3; t++)
    boxPart(
      0.733,
      1.579 + t * 0.05,
      -0.5,
      0.328,
      0.046,
      0.199,
      t % 2 ? xn : $i,
      At,
      0,
      0.14 * t,
    );
  (cylinderPart(0.359, 1.641, -0.49, 0.072, 0.17, xn),
    cylinderPart(0.359, 1.727, -0.49, 0.061, 0.003, 2364941),
    addInstance(
      new THREE.TorusGeometry(0.051, 0.012, 10, 24),
      0.435,
      1.643,
      -0.49,
      1,
      1,
      1,
      xn,
    ));
  for (let t = 0; t < 3; t++)
    groupAt(
      -0.36 + t * 0.218,
      1.95 + 0.046 * Math.cos(t * 4),
      -0.571,
      0,
      0,
      0.13 * Math.sin(t + 4),
      () => {
        (boxPart(0, 0, 0, 0.193, 0.242, 0.008, xn),
          boxPart(
            0,
            0.014,
            0.007,
            0.17,
            0.178,
            0.008,
            [2111047, 5784633, 2110021][t],
          ),
          addInstance(
            new THREE.CircleGeometry(0.054, 28),
            0.021,
            0.031,
            0.014,
            1,
            1,
            1,
            [amber, Dn, xn][t],
          ),
          boxPart(0, 0.113, 0.016, 0.055, 0.038, 0.002, 10061147));
      },
    );
  (boxPart(-0.59, 1.475, -0.408, 0.621, 0.019, 0.055, wn, dn),
    addLight(-0.52, 1.414, -0.386, 16756070, 0.56, 1.65));
  for (let t of [-1, 1])
    (roundPart(t * 0.515, 0.402, 0.646, 0.98, 0.431, 0.037, 3487546),
      boxPart(t * 0.515, 0.441, 0.676, 0.226, 0.053, 0.031, steel));
  for (let t of [-1, 1])
    groupAt(0.66 + 0.185 * t, 0, 0.767, 0, -0.15 + 0.13 * t, 0, () => {
      (roundPart(0, 0.073, 0.057, 0.154, 0.125, 0.306, 4598047, Kt),
        roundPart(0, 0.027, 0.057, 0.163, 0.048, 0.316, black),
        cylinderPart(0, 0.185, -0.03, 0.083, 0.275, Sh),
        cylinderPart(0, 0.323, -0.03, 0.074, 0.005, black));
      for (let n = 0; n < 3; n++)
        cylinderPart(0, 0.147 + n * 0.056, -0.03, 0.086, 0.019, 4008740);
    });
});
Fn(-8.433, 2.996, 2.19, 1.35, 0.223);
jn(-7.432, 4.235);
jn(-4.545, 6.175);
addSpot("Crew quarters", -6.446, 4.24, 1.102, -0.34);
addSpot("Walk-in closet", -4.798, 5.962, -2.51);
groupAt(-4.237, 0, 6.978, 0, -2.49, 0, () => {
  for (let i = -1; i <= 1; i++) {
    (roundPart(i * 0.542, 1.17, 0, 0.52, 2.26, 0.643, steel),
      boxPart(i * 0.542, 1.214, 0.346, 0.066, 0.327, 0.032, black));
    for (let e = 0; e < 4; e++)
      boxPart(i * 0.542, 1.764 + e * 0.068, 0.345, 0.368, 0.025, 0.024, iron);
  }
});
Fn(-4.237, 6.978, 1.694, 0.657, -2.49);
zone("Engine room", [
  un(370, 689),
  un(405, 644),
  engineInner,
  engineOuter,
  un(454, 742),
  un(436, 735),
  un(422, 750),
]);
da([370, 689], [412, 742], [423, 733]);
wall(un(405, 644), engineInner);
wall(engineOuter, un(464, 735));
_h("Engine room", [
  [436, 726],
  [459, 725],
  [476, 781],
  [367, 771],
  [400, 738],
]);
da([423, 733], [400, 738], [367, 771], [476, 781], [464, 735]);
zone("Engine room", Do(-1.18, 6.184, 0.734, 7.159));
// Keep the console and its collision box against the forward wall.
const consoleX = -0.62,
  consoleZ = 3.23,
  consoleYaw = -0.22;
groupAt(consoleX, 0, consoleZ, 0, consoleYaw, 0, () => {
  boxPart(0, 1.25, 0, 1.85, 2.49, 0.352, iron);
  for (let i = -1; i <= 1; i++) {
    panel(i * 0.597, 1.37, 0.191, 0.579, 1.018, 6, 9);
    for (let e of [-1, 1])
      cylinderPart(i * 0.597 + e * 0.19, 0.44, 0.189, 0.065, 0.872, steel);
  }
});
Fn(consoleX, consoleZ, 1.85, 0.352, consoleYaw);
for (let i = 0; i < 6; i++)
  xw(
    [
      [-2.71, 2.56, 4.58],
      [-1.78, 2.306 + i * 0.056, 5.47],
      [-0.448, 2.146 + i * 0.056, 5.951],
      [0.124, 2.41, 6.835],
      [0.14, 2.33, 7.667],
    ],
    0.036,
    i == 1 ? $i : i % 2 ? iron : black,
  );
jn(-0.921, 5.166, wn);
jn(-0.693, 7.62, amber);
addSpot("Engine room", -2.221, 4.861, -1.682);
groupAt(0.169, 0, 7.674, 0, 0, 0, () => {
  cylinderPart(0, 1.13, 0, 0.574, 2.244, iron);
  for (let i = 0; i < 12; i++)
    groupAt(0, 0, 0, 0, (i * tau) / 12, 0, () => {
      (cylinderPart(0, 1.13, 0.577, 0.046, 1.997, steel),
        boxPart(0.119, 1.108, 0.59, 0.064, 1.497, 0.03, amber, dn));
    });
});
Fn(0.169, 7.674, 1.16, 1.16);
groupAt(-2.298, 1.272, 7.579, 0, 1.08, 0, () => {
  cylinderPart(0, 0, 0, 0.549, 1.98, steel);
  for (let i of [-0.78, -0.623, 0.512, 0.72])
    cylinderPart(0, i, 0, 0.61, 0.098, Dn, dn);
  panel(0, 0, 0.538, 0.536, 0.495, 6, 6);
});
Fn(-2.298, 7.579, 0.982, 0.982);
addSpot("Hyperdrive", -0.823, 7.718, 1.543);
zone("Escape pod access", [
  ...pA(5.92, engineAngle, 49),
  un(546, 656),
  un(561, 741),
  un(515, 762),
]);
ki(engineOuter, un(515, 762), un(561, 741), un(546, 656));
groupAt(3.814, 0, 6.515, 0, -2.673, 0, () => {
  (cylinderPart(0, 1.231, 0, 0.934, 0.156, steel, At, half),
    ur(0.121, 0.983, 0.193, xn, 22, 1.206, 0.123, !0),
    panel(-0.287, 1.282, 0.11, 0.23, 0.466, 3, 5));
});
jn(3.461, 5.796, Dn);
addSpot("Escape pod access", 3.079, 5.015, -2.673);
zone("Service bay", Do(-6.113, -8.003, -5.23, -6.057));
ki([-5.23, -8.003], [-6.113, -8.003], [-6.113, -6.057], [-5.23, -6.057]);
groupAt(-5.831, 0, -7.043, 0, half, 0, () => {
  (boxPart(0, 0.483, 0, 1.71, 0.943, 0.461, iron),
    boxPart(0, 0.986, 0, 1.814, 0.075, 0.614, steel));
  for (let i of [-1, 1])
    (cylinderPart(0.43 * i, 1.036, 0, 0.225, 0.042, black),
      cylinderPart(0.43 * i, 1.067, 0, 0.162, 0.025, red, dn));
  (roundPart(-0.43, 1.325, -0.105, 0.334, 0.536, 0.177, $i),
    roundPart(-0.43, 1.507, 0.041, 0.362, 0.161, 0.343, iron),
    cylinderPart(-0.43, 1.416, 0.117, 0.053, 0.063, steel),
    cylinderPart(-0.43, 1.086, 0.117, 0.146, 0.008, iron),
    boxPart(-0.43, 1.49, 0.216, 0.158, 0.037, 0.012, amber, dn),
    cylinderPart(-0.304, 1.49, 0.22, 0.017, 0.01, Dn, dn, half),
    cylinderPart(0.43, 1.182, 0, 0.155, 0.213, steel));
  for (let i = 0; i < 4; i++)
    roundPart(-0.657 + 0.438 * i, 1.916, 0, 0.415, 0.6, 0.335, xn);
  panel(0, 1.373, -0.113, 0.43, 0.329, 4, 4);
});
Fn(-5.831, -7.043, 0.599, 1.755);
jn(-4.662, -7.024);
addSpot("Galley", -4.01, -6.913, half, -0.292);
groupAt(-4.939, 0, -5.492, 0, half, 0, () => {
  (boxPart(0, 0.532, 0, 0.851, 1.064, 0.451, iron),
    roundPart(0, 1.073, 0, 0.953, 0.103, 0.574, steel));
  for (let i = -1; i <= 1; i++)
    (cylinderPart(i * 0.23, 1.251, 0, 0.069, 0.262, i ? $i : steel),
      cylinderPart(i * 0.23, 1.403, 0, 0.029, 0.09, iron));
});
Fn(-4.939, -5.492, 0.47, 0.812);
groupAt(0.213, 0, -7.95, 0, 0, 0, () => {
  (roundPart(0, 0.42, 0, 1.832, 0.693, 0.713, iron),
    roundPart(0, 0.823, 0, 1.842, 0.147, 0.766, xn, Kt),
    roundPart(0.661, 0.956, 0, 0.408, 0.163, 0.697, xn, Kt),
    roundPart(-0.366, 0.919, 0, 1.07, 0.096, 0.74, 5470854, Kt),
    panel(0.581, 1.576, -0.261, 0.511, 0.521, 6, 5),
    boxPart(-0.331, 1.586, -0.241, 0.723, 0.486, 0.122, black));
  for (let i = -12; i <= 12; i++)
    boxPart(
      -0.331 + i * 0.025,
      1.566 + 0.043 * Math.sin(i * 0.66),
      -0.163,
      0.022,
      i == 1 ? 0.245 : 0.035,
      0.009,
      5898154,
      dn,
    );
});
Fn(0.213, -7.95, 1.83, 0.772);
addSpot("Medical bay", -1.821, -7.303, -1.265, -0.296);
groupAt(-3.341, 0, -3.194, 0, 0, 0, () => {
  for (let i = -3; i <= 3; i++)
    groupAt(0, 0, 0, 0, i * 0.321, 0, () => {
      (roundPart(0, 0.39, 0.586, 0.291, 0.29, 0.519, Sh, Kt),
        roundPart(0, 0.789, 0.741, 0.312, 0.654, 0.153, Sh, Kt));
    });
  (cylinderPart(0, 0.27, 0.018, 0.143, 0.536, iron),
    cylinderPart(0, 0.557, 0.018, 0.374, 0.084, steel));
  for (let i of [-1, 1]) {
    boxPart(0.802 * i, 1.683, 0.695, 0.304, 0.654, 0.168, iron);
    for (let e of [1.547, 1.831])
      cylinderPart(0.802 * i, e, 0.591, 0.106, 0.062, black, At, half);
  }
});
Fn(-3.341, -2.977, 1.72, 1.114);
addSpot("Lounge", -2.349, -4.263, 2.409, -0.364);
jn(-0.483, -7.361, Dn);
zone("Machinery", [
  [1.34, -2.38],
  ...pA(3.4, -47, 167),
  [-3.35, -0.788],
  [-3.35, -2.38],
]);
wall([-3.35, -0.788], [-3.35, -2.38]);
groupAt(0, 0, -1.02, 0, 0, 0, () => {
  for (let i of [-1, 1]) {
    let e = i === 1 ? 2.73 : 0,
      t = At.clone();
    ((t.side = THREE.BackSide),
      addInstance(
        new THREE.CylinderGeometry(0.755, 0.755, 1.24, 48, 1, !0),
        0,
        e + i * 0.62,
        0,
        1,
        1,
        1,
        steel,
        t,
      ));
    for (let n = 0; n < 4; n++)
      addInstance(
        new THREE.TorusGeometry(0.748, 0.049, 9, 48),
        0,
        e + i * n * 0.32,
        0,
        1,
        1,
        1,
        iron,
        At,
        half,
      );
    for (let n = 0; n < 6; n++)
      addInstance(
        new THREE.TorusGeometry(0.67 - n * 0.083, 0.046, 8, 40),
        0,
        e + i * (1.17 + n * 0.005),
        0,
        1,
        1,
        1,
        n % 2 ? iron : steel,
        At,
        half,
      );
    (cylinderPart(0, e + i * 1.23, 0, 0.76, 0.06, black),
      cylinderPart(0.36 * i, 1.36, -0.48, 0.042, 5.14, steel));
    for (let n = -4; n <= 13; n++)
      cylinderPart(0.36 * i, n * 0.29, -0.48, 0.06, 0.064, $i);
  }
  for (let i = -4; i <= 13; i++)
    (cylinderPart(0, i * 0.29, -0.48, 0.033, 0.76, steel, At, 0, half),
      cylinderPart(0, i * 0.29, -0.48, 0.039, 0.53, black, At, 0, half));
});
Fn(0, -1.5, 0.86, 0.14);
jn(1.748, -1.03, Dn);
groupAt(0, 0, 0.735, 0, 0, 0, () => {
  cylinderPart(0, 1.22, 0, 0.601, 2.433, iron);
  for (let i = 0; i < 16; i++)
    groupAt(0, 0, 0, 0, (i * tau) / 16, 0, () => {
      (cylinderPart(0, 1.24, 0.615, 0.049, 2.161, steel),
        boxPart(0.117, 1.214, 0.601, 0.048, 1.676, 0.037, amber, dn));
    });
});
Fn(0, 0.735, 1.312, 1.312);
jn(-1.49, 0.927, amber);
addSpot("Power core", -1.816, 0.075, -1.994);
groupAt(1.641, 0, 1.855, 0, -2.45, 0, () => {
  for (let i of [-1, 1]) cylinderPart(0.319 * i, 1.23, 0, 0.042, 2.41, steel);
  for (let i = 0; i < 8; i++)
    cylinderPart(0, 0.237 + i * 0.292, 0, 0.033, 0.66, iron, At, 0, half);
});
Fn(1.641, 1.855, 0.756, 0.134, -2.45);
addSpot("Engineering ladder", 1.267, 0.687, -2.781);
groupAt(-1.549, 0, 2.023, 0, 2.37, 0, () => {
  (cylinderPart(0, 0.355, 0, 0.423, 0.68, xn),
    cylinderPart(0, 0.718, 0, 0.362, 0.062, black),
    roundPart(0, 0.882, -0.395, 0.823, 1.634, 0.164, iron));
});
Fn(-1.549, 2.023, 0.806, 0.866);
addSpot("Refresher", -2.341, 1.208, -2.431, -0.462);
var fb = [11, -6.1],
  zp = Aa(5.92, -29),
  Op = [0.4848, 0.8746],
  hb = [zp[0] - Op[0] * 1.22, zp[1] - Op[1] * 1.22],
  ub = [zp[0] + Op[0] * 1.22, zp[1] + Op[1] * 1.22],
  Iw = [hb, [9.78, -6.833], [9.78, -8.41], [12.22, -8.41], [12.22, -5.371], ub];
zone("Passage", Iw);
ki(...Iw.slice(0, 3));
ki(...Iw.slice(3));
for (let i = 0; i < 8; i++) {
  let [e, t] = Aa(6.27 + i * 0.635, -29);
  groupAt(e, 0, t, 0, -61 * ys, 0, () => {
    for (let n of [-1, 1]) {
      for (let s = 0; s < 3; s++)
        roundPart(n * 1.112, 0.624 + s * 0.455, 0, 0.177, 0.439, 0.621, xn, Kt);
      for (let s = 0; s < 4; s++)
        cylinderPart(
          n * 1.1,
          1.813 + s * 0.074,
          0,
          0.033,
          0.65,
          s % 2 ? steel : iron,
          At,
          half,
        );
      (roundPart(
        n * 0.847,
        2.357,
        0,
        0.67,
        0.159,
        0.622,
        xn,
        Kt,
        0,
        0,
        n * 0.729,
      ),
        boxPart(
          n * 0.949,
          0.304,
          0,
          0.184,
          0.051,
          0.473,
          Dn,
          dn,
          0,
          0,
          n * 0.75,
        ));
    }
    (boxPart(0, 2.477, 0, 0.372, 0.082, 0.536, wn, dn),
      i % 4 == 1 && addLight(0, 1.976, 0, wn, 4, 3.7));
  });
}
jn(...fb);
zone("Cockpit", Do(9.28, -11.39, 12.72, -8.31), 0);
var lip = 5.897,
  toe = 15.59,
  ground = -4.7,
  Q1 = -ground / (toe - lip),
  landingGear = [
    [5.7, 5.78],
    [-5.7, 5.78],
    [-4.59, -7.5],
    [4.59, -7.5],
    [0, -10.7],
  ],
  _p = (i) => THREE.MathUtils.clamp((lip - i) * Q1, ground, 0);
zone("Boarding ramp", Do(lip, -1.026, toe, 1.026), 0);
var rampPivot = new THREE.Group(),
  Qw = new THREE.Group(),
  rampBatch = new Map();
scene.add(rampPivot);
rampPivot.position.x = lip;
rampPivot.add(Qw);
var rampProgress = 0,
  rampGoal = 0;
activeBatch = rampBatch;
groupAt(Math.hypot(toe - lip, ground) / 2, 0, 0, 0, 0, 0, () => {
  let i = Math.hypot(toe - lip, ground);
  boxPart(0, -0.122, 0, i, 0.242, 2.224, iron);
  for (let e = 0; e < 44; e++) {
    let t = i * ((e + 0.5) / 44 - 0.5);
    (boxPart(t, 0.004, 0, i / 44 - 0.009, 0.024, 1.973, e % 3 ? steel : iron),
      boxPart(t, 0.023, 0, 0.029, 0.025, 1.797, black));
    for (let n of [-1, 1])
      boxPart(t, 0.092, n * 1.033, 0.193, 0.031, 0.067, e % 5 ? wn : amber, dn);
  }
  for (let e of [-1, 1]) boxPart(0, 0.013, e * 1.067, i, 0.144, 0.154, black);
});
activeBatch = batches;
for (let { geo: i, mat: e, items: t } of rampBatch.values()) {
  let n = new THREE.InstancedMesh(i, e, t.length);
  (t.forEach(([s, r], o) => {
    (n.setMatrixAt(o, s), n.setColorAt(o, r));
  }),
    Qw.add(n));
}
var rampDoor = new THREE.Group();
scene.add(rampDoor);
function Ch(i, e, t, n, s, r, o = !1) {
  let a = new THREE.Mesh(
    box,
    o
      ? new THREE.MeshBasicMaterial({ color: r })
      : new THREE.MeshStandardMaterial({
          color: r,
          roughness: 0.54,
          metalness: 0.45,
        }),
  );
  (a.position.set(0.1, i, e), a.scale.set(t, n, s), rampDoor.add(a));
}
Ch(1.3, 0, 0.12, 2.62, 2.12, 3488316);
for (let i of [-1, 1]) {
  (Ch(1.33, i * 0.49, 0.155, 2.39, 0.904, steel),
    Ch(1.4, i * 0.49, 0.17, 1.91, 0.746, iron),
    Ch(1.58, i * 0.49, 0.18, 0.047, 0.48, amber, !0));
  for (let e = 0; e < 6; e++)
    Ch(0.58 + 0.086 * e, i * 0.49, 0.185, 0.042, 0.51, black);
}
var U1 = [];
for (let i of [-1, 1])
  for (let e of [11.83, 13.15]) {
    let t = new THREE.Mesh(
      cylinder,
      new THREE.MeshStandardMaterial({ color: steel, metalness: 0.6 }),
    );
    (scene.add(t), U1.push({ arm: t, x: e, side: i }));
  }
var rampMask = new THREE.Group();
scene.add(rampMask);
for (let i = 0; i < 13; i++) {
  let e = new THREE.Mesh(
    box,
    new THREE.MeshStandardMaterial({
      color: i % 3 ? steel : iron,
      roughness: 0.72,
    }),
  );
  (e.position.set(0, 0.082 + i * 0.156, 0),
    e.scale.set(0.155, 0.153, 2.225),
    rampMask.add(e));
}
function setRampPose() {
  let i = smooth(rampProgress),
    e = mode === "hull" || mode === "pilot" || mode === "gun";
  ((rampPivot.rotation.z = -Math.atan(Q1) * (1 - i)),
    (Qw.scale.x = 1 - 0.36 * i),
    (rampPivot.visible = !(i >= 0.99 && e)),
    rampDoor.position.set(lip + 0.12, 2.72 * (1 - i), 0),
    (rampDoor.visible = i > 0),
    rampMask.position.set(11.47, -2.35 - 2.1 * (1 - i), 0),
    (rampMask.visible = i > 0 && !e),
    (rampMask.scale.y = i),
    (rampMask.position.y = -0.32 - 2.03 * i));
  for (let { arm: t, x: n, side: s } of U1) {
    let r = (n - lip) * Math.tan(rampPivot.rotation.z);
    (t.position.set(n, (0.5 + r) / 2, s * 1.104),
      t.scale.set(0.081, 0.5 - r, 0.081),
      (t.visible = i < 0.99 && !e));
  }
  dirty = !0;
}
function canOperateRamp() {
  if (mode || standing || inOrbit || jump || flight) return !1;
  let { x: i, z: e } = cam.position;
  return (
    Math.abs(e) < 1.18 &&
    (onGround ? i >= toe && i < toe + 5.25 : i > lip - 2.3 && i <= lip)
  );
}
function toggleRamp() {
  canOperateRamp() &&
    rampGoal === rampProgress &&
    ((rampGoal = 1 - rampGoal), (dirty = !0));
}
function updateRamp(i) {
  (rampGoal !== rampProgress &&
    ((rampProgress +=
      Math.sign(rampGoal - rampProgress) *
      Math.min(Math.abs(rampProgress - rampGoal), i / 2.3)),
    setRampPose()),
    EM());
  let e = $("rampBtn");
  ((e.hidden = !canOperateRamp()),
    (e.disabled = rampProgress !== rampGoal),
    (e.textContent = e.disabled
      ? rampGoal
        ? "Closing ramp\u2026"
        : "Opening ramp\u2026"
      : rampGoal
        ? "R \xB7 Open ramp"
        : "R \xB7 Close ramp"));
}
for (let i of [-1, 1]) {
  for (let e = 0; e < 12; e++) {
    let t = lip + (e + 0.5) * 0.455,
      n = _p(t);
    (boxPart(t, 1.21 + n / 2, 1.154 * i, 0.461, 2.706 - n, 0.143, iron),
      roundPart(
        t,
        1.189 + n,
        i * 1.064,
        0.443,
        1.971,
        0.113,
        e % 2 ? xn : steel,
        Kt,
      ),
      boxPart(t, n + 1.89, i * 0.983, 0.361, 0.046, 0.058, wn, dn));
  }
  for (let e of [11.83, 13.15]) {
    let t = _p(e);
    (cylinderPart(e, 0.41, i * 1.104, 0.131, 1.12, iron),
      cylinderPart(e, -0.13, i * 1.104, 0.158, 0.164, $i));
  }
}
boxPart(9.161, 2.596, 0, 6.12, 0.147, 2.54, iron);
boxPart(13.68, 1.58, 0, 3.39, 0.33, 2.58, iron);
for (let i of [-1, 1])
  boxPart(13.165, 0.48, 1.212 * i, 3.354, 2.12, 0.152, steel);
cylinderPart(14.91, 1.32, 0, 1.39, 1.694, steel, At, 0, half);
cylinderPart(15.797, 1.32, 0, 1.09, 0.117, iron, At, 0, half);
cylinderPart(15.891, 1.32, 0, 0.922, 0.092, steel, At, 0, half);
for (let i = 0; i < 9; i++)
  boxPart(12.11 + i * 0.313, 1.347, 0, 0.098, 0.226, 2.54, black);
for (let i of [7.21, 9.57, 11.98])
  addLight(i, _p(i) + 1.907, 0, 16768701, 5, 3.77);
addSpot("Starboard lock", 10.64, 0, -half, 0.378);
for (let i of [-4.17, 4.52])
  groupAt(i, 0, i < 0 ? -10.385 : -10.571, 0, 0, 0, () => {
    (boxPart(0, 1.31, 0.019, 1.187, 1.86, 0.14, iron),
      panel(0, 1.317, 0.093, 1.11, 1.288, 9, 11),
      S1("Deflectors", 0, 2.076, 0.145, 1.058, 0.165));
  });
addSpot("Deflectors", -3.708, -9.437, 0.459);
for (let [i, e] of landingGear) {
  (cylinderPart(i, -2.91, e, 0.423, 3.29, iron),
    cylinderPart(i, -4.37, e, 0.677, 0.231, steel),
    roundPart(i, -4.58, e, 1.83, 0.277, 2.238, iron));
  for (let t of [-1, 1])
    cylinderPart(
      i + t * 0.524,
      -3.289,
      e,
      0.129,
      2.341,
      steel,
      At,
      0,
      0.234 * t,
    );
}
const landingSurface = new THREE.Group();
scene.add(landingSurface);
activeBatch = new Map();
boxPart(0, ground - 0.19, 0, 96, 0.362, 96, 6515061);
for (let i = -10; i <= 10; i++)
  (boxPart(i * 4.58, ground - 0.005, 0, 0.03, 0.018, 94, black),
    boxPart(0, ground - 0.005, i * 4.58, 94, 0.018, 0.03, black));
for (let i of [-1, 1]) {
  boxPart(20, ground + 0.012, i * 1.455, 10, 0.019, 0.086, 14789199);
  for (let e = 0; e < 32; e++) {
    let t = (e * tau) / 32;
    (boxPart(
      Math.cos(t) * 24,
      ground + 0.01,
      Math.sin(t) * 24,
      0.13,
      0.025,
      4.12,
      steel,
      At,
      0,
      -t,
    ),
      cylinderPart(
        Math.cos(t) * 23.67,
        ground + 0.03,
        Math.sin(t) * 23.67,
        0.117,
        0.052,
        Dn,
        dn,
      ));
  }
}
for (let { geo: i, mat: e, items: t } of activeBatch.values()) {
  let n = new THREE.InstancedMesh(i, e, t.length);
  (t.forEach(([s, r], o) => {
    (n.setMatrixAt(o, s), n.setColorAt(o, r));
  }),
    landingSurface.add(n));
}
activeBatch = batches;
for (let { geo: i, mat: e, items: t } of batches.values()) {
  let n = new THREE.InstancedMesh(i, e, t.length);
  (t.forEach(([s, r], o) => {
    (n.setMatrixAt(o, s), n.setColorAt(o, r));
  }),
    scene.add(n));
}
scene.add(new THREE.HemisphereLight(15265279, 11573896, 0.63));
var Fw = [];
for (let i = 0; i < 24e3; i++) {
  let e = new Vec3().randomDirection().multiplyScalar(94);
  Fw.push(...e.toArray());
}
scene.add(
  new THREE.Points(
    new THREE.BufferGeometry().setAttribute(
      "position",
      new THREE.Float32BufferAttribute(Fw, 3),
    ),
    new THREE.PointsMaterial({
      size: 0.093,
      color: 12374783,
      transparent: !0,
      opacity: 0.83,
    }),
  ),
);
scene.background = new THREE.Color(66570);
const spaceStars = scene.children.find((o) => o.isPoints);
var planet = makePlanet(new Vec3(-11, -28, -36), 0.5, spaceStars);
scene.add(planet);
var $ = (i) => document.getElementById(i),
  menu = $("menu"),
  spots = [
    ["Cockpit", Ws, qr + 0.62, 0, -0.053],
    ["Passage", 11, -6.1, 2.074, -0.05],
    ["Boarding ramp", lip - 0.7, 0, -half, -0.36],
    ["Main hold", -4.41, -4.02, -0.992, -0.127],
    ["Dejarik", -1.62, -5.453, -0.881, -0.401],
    ["Engineering station", 0.156, -4.974, P, -0.148],
    ["Gun well", 0.091, -0.105, 0, -0.211],
    ["Upper turret"],
    ["Lower turret"],
    ...Tw,
    ["Main corridor", 4.511, 1.06, 2.727, -0.06],
    ["Landing pad", 20.51, 0, half, 0.108],
    ["Exterior"],
  ],
  onGround = !1,
  yaw,
  pitch,
  index = 0,
  fov = 68,
  dirty = !0;
function label(i) {
  ((index = i),
    ($("place").textContent = spots[i][0]),
    Array.from(menu.children).forEach((e, t) =>
      e.classList.toggle("active", i === t),
    ));
}
function go(i) {
  mouseWalk = null;
  if (
    ((i = (i + spots.length) % spots.length),
    closeMap(),
    leaveMode(),
    (keys = {}),
    (drag = null),
    (menu.hidden = !0),
    i == 7 || i == 8)
  ) {
    enterGun(i);
    return;
  }
  if (((lA = null), i == spots.length - 1)) {
    xb();
    return;
  }
  let [, e, t, n, s] = spots[i];
  (rampGoal + rampProgress > 0 &&
    e >= lip &&
    e < toe &&
    Math.abs(t) < 1.18 &&
    ((e = lip - 0.7), (n = -half), (s = -0.32)),
    (onGround = spots[i][0] === "Landing pad"),
    onGround && returnToPad(),
    cam.position.set(e, 1.69 + (onGround ? ground : deckAt(e, t)), t),
    (yaw = n),
    (pitch = s),
    label(i),
    (menu.hidden = !0),
    (fov = 68),
    (dirty = !0));
}
spots.forEach(([i], e) => {
  let t = document.createElement("button");
  ((t.innerHTML = "<span>" + String(e + 1).padStart(2, "0") + "</span>" + i),
    (t.onclick = () => go(e)),
    menu.append(t));
});
$("room").onclick = () => (menu.hidden = !menu.hidden);
$("prev").onclick = () => go(index - 1);
$("next").onclick = () => go(index + 1);
$("full").onclick = () =>
  document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen();
var keys = {},
  drag,
  mouseWalk = null;
function canWalkWithMouse() {
  return (
    !mode &&
    !standing &&
    !sortie &&
    !flight &&
    !$("guide").open &&
    $("chart").hidden &&
    $("board2").hidden
  );
}
var ZE = new THREE.Raycaster();
function walkMouse(i) {
  if (!mouseWalk) return;
  if (!canWalkWithMouse()) {
    mouseWalk = null;
    return;
  }
  let e = canvas.getBoundingClientRect(),
    t = new THREE.Vector2(
      ((mouseWalk.x - e.left) / e.width) * 2 - 1,
      -((mouseWalk.y - e.top) / e.height) * 2 + 1,
    );
  (cam.updateMatrixWorld(), ZE.setFromCamera(t, cam));
  let n = ZE.ray.direction,
    s = n.x,
    r = n.z,
    o = Math.hypot(s, r);
  (o < 1e-4 && ((s = -Math.sin(yaw)), (r = -Math.cos(yaw)), (o = 1)),
    (s /= o),
    (r /= o));
  let A = Math.atan2(-s, -r) - yaw;
  A = Math.atan2(Math.sin(A), Math.cos(A));
  let c = THREE.MathUtils.clamp(Math.atan2(n.y, o), -1.54, 1.54),
    l = 1 - Math.exp(-i * 3.2);
  ((yaw += A * l), (pitch += (c - pitch) * l));
  let f = i * (keys.shift ? 3.5 : 1.86),
    h = cam.position,
    u = s * f,
    d = r * f,
    m = h.x,
    g = h.z;
  (walk(h.x + u, h.z) && (h.x += u),
    walk(h.x, h.z + d) && (h.z += d),
    walk(m, g) || restoreWalkPosition(m, g, u, d),
    moved(),
    AC(Math.hypot(h.x - m, h.z - g)),
    (dirty = !0));
}
onkeydown = (i) => {
  if (nap) {
    i.preventDefault();
    if (i.key === "Escape" && !i.repeat) wakeUp();
    return;
  }
  if ($("guide").open) return;
  if (flight) {
    if (i.key === "Escape") enterOrbit();
    return;
  }
  let e = i.key.toLowerCase();
  if (
    ((e === "arrowleft" || e === "arrowright") &&
      ((_c[e] = !0),
      (e === "arrowleft" || e === "arrowright") &&
        d0() &&
        $("board2").hidden &&
        i.preventDefault()),
    !helmKeyDown(e, i))
  ) {
    if (!$("board2").hidden) {
      (e === "escape" || e === "p") &&
        (boardMode === "pause" || (sortie && !sortie.over)
          ? resumeMission()
          : hideBoard());
      return;
    }
    if (e === "c" && sortie && mode === "pilot" && !sortie.over) {
      if (!i.repeat) viewMode = viewMode === "cockpit" ? "chase" : "cockpit";
      return;
    }
    if (flightRun) {
      if ([" ", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(e))
        i.preventDefault();
      Ns[e] = true;
      if (!i.repeat) {
        if (e === "escape") leaveMission();
        else if (e === "p") pauseMission();
        else if (e === "c" && !sortie.over) flightRun.switchView?.();
        else if (e === " " && !sortie.over) flightRun.fire();
        else if (e === "r" && sortie.over) launchMission();
      }
      return;
    }
    if (sortie && mode === "pilot") {
      if (((Ns[e] = !0), i.repeat)) return;
      (e === "escape" && leaveMission(),
        e === "p" && pauseMission(),
        e === "x" && ((sortie.foils = !sortie.foils), el(gr, sortie.foils)),
        e === "f" && launchTorpedo(),
        e === "g" && cM(),
        e === " " && (i.preventDefault(), _r(), (Bi = !0)));
      return;
    }
    if (sortie && e === "p" && mode === "gun") {
      pauseMission();
      return;
    }
    if (sortie && e === "escape" && mode === "gun") {
      leaveMission();
      return;
    }
    if (mode === "ride") {
      if (i.repeat) return;
      (e === "escape" && g0(),
        e === "e" && MC(),
        (e === "8" || e === "9") && go(+e - 1));
      return;
    }
    if (standing && e === "escape" && $("chart").hidden) {
      standUp();
      return;
    }
    if (e === "escape" && (mode || !$("chart").hidden)) {
      $("chart").hidden
        ? mode === "gun"
          ? beginRide(index, !0)
          : go(0)
        : closeMap();
      return;
    }
    if (e === "m") {
      i.repeat || kw();
      return;
    }
    if ($("chart").hidden) {
      if (mode === "gun") {
        if (splitPlaying()) {
          (e === " " && i.preventDefault(),
            e === "r" && outcome && !jump && startRound());
          return;
        }
        (e === " " && (i.preventDefault(), _r(), (Mo = !0), (Bi = !0)),
          e === "r" && outcome && !jump && startRound(),
          (e === "8" || e === "9") && go(+e - 1));
        return;
      }
      if (
        ((keys[e] = !0),
        !i.repeat &&
          (e === "r" && !mode && toggleRamp(),
          !(e === "e" && useCoffee()) &&
            !(e === "e" && operateTask()) &&
            !(e === "e" && useDoor())))
      ) {
        if (!mode && index === 0 && e === "e") {
          pilotSeat();
          return;
        }
        if (!mode && nearLadder() && (e === "e" || e === "q")) {
          beginRide(e === "e" ? 7 : 8);
          return;
        }
        (e === "h" && document.body.classList.toggle("clean"),
          e === "escape" &&
            (document.body.classList.remove("clean"), (menu.hidden = !0)),
          +e > 0 && +e <= spots.length && go(+e - 1));
      }
    }
  }
};
onkeyup = (i) => {
  (helmKeyUp(i.key.toLowerCase()),
    (_c[i.key.toLowerCase()] = !1),
    (keys[i.key.toLowerCase()] = !1),
    (Ns[i.key.toLowerCase()] = !1),
    i.key === " " && (Bi = !1));
};
onblur = () => {
  resetHelmKeys();
  for (let i in _c) _c[i] = !1;
  ((Ns = {}), (Bi = !1), (keys = {}), (drag = null), (mouseWalk = null));
};
for (let i of document.querySelectorAll("[data-k]"))
  ((i.onpointerdown = (e) => {
    ((keys[i.dataset.k] = !0), i.setPointerCapture(e.pointerId));
  }),
    (i.onlostpointercapture = () => (keys[i.dataset.k] = !1)));
canvas.onpointerdown = (i) => {
  if (flight) return;
  if (!(tableClick(i) || us || oi) && mode !== "ride") {
    if (mode === "gun" || (mode === "pilot" && sortie)) {
      if (splitPlaying()) {
        (_r(), rw());
        return;
      }
      if (i.button !== 0) return;
      try {
        canvas.setPointerCapture(i.pointerId);
      } catch {}
      (document.pointerLockElement !== canvas && !d0() && rC(i),
        _r(),
        (Mo = !0),
        (Bi = !0),
        rw());
      return;
    }
    if (
      (canvas.setPointerCapture(i.pointerId),
      i.button === 0 && canWalkWithMouse())
    ) {
      ((mouseWalk = { x: i.clientX, y: i.clientY }),
        (drag = null),
        (dirty = !0),
        (menu.hidden = !0));
      return;
    }
    ((drag = i), (menu.hidden = !0));
  }
};
canvas.addEventListener("contextmenu", (i) => i.preventDefault());
canvas.onpointermove = (i) => {
  if (standing?.table) {
    let e = RC(i);
    if (
      ((canvas.style.cursor = e !== -1 ? "pointer" : ""),
      us && Wc !== e && ((Wc = e), iv()),
      us || oi)
    )
      return;
  }
  if (mode === "gun" || mode === "pilot") {
    if (splitPlaying()) return;
    if (
      flightRun?.forwardSight?.(0) &&
      document.pointerLockElement !== canvas
    ) {
      spin.tYaw = (i.clientX / innerWidth - 0.5) * 1.5;
      spin.tPitch = (0.5 - i.clientY / innerHeight) * 1.15;
      return;
    }
    if (d0()) {
      document.pointerLockElement === canvas && sw()
        ? ((spin.tYaw +=
            (i.movementX || 0) *
            Aw(innerWidth, 0.45, gunCam.aspect || cam.aspect)),
          (spin.tPitch = Jp(spin.tPitch - (i.movementY || 0) * eC())),
          (spin.cx = spin.cy = null))
        : (spin.cx !== null &&
            (spin.tYaw +=
              (i.clientX - spin.cx) *
              Aw(innerWidth, 0.45, gunCam.aspect || cam.aspect)),
          (spin.cx = i.clientX),
          (spin.cy = i.clientY),
          (spin.nx = (2 * i.clientX) / innerWidth - 1),
          (spin.tPitch = Jp(Nb(1 - (2 * i.clientY) / innerHeight))));
      return;
    }
    if (document.pointerLockElement === canvas && sw()) {
      let e = sC();
      ((aim.x = THREE.MathUtils.clamp(
        aim.x + (i.movementX || 0) / (innerWidth * 0.45),
        -e,
        e,
      )),
        (aim.y = THREE.MathUtils.clamp(
          aim.y - (i.movementY || 0) / (innerHeight * 0.45),
          -e,
          e,
        )));
    } else rC(i);
    return;
  }
  (mouseWalk &&
    ((mouseWalk.x = i.clientX), (mouseWalk.y = i.clientY), (dirty = !0)),
    drag &&
      ((yaw -= (i.clientX - drag.clientX) * 0.004),
      (pitch -= (i.clientY - drag.clientY) * 0.004),
      (drag = i),
      (dirty = !0)));
};
canvas.onlostpointercapture = () => {
  ((drag = null),
    (mouseWalk = null),
    document.pointerLockElement !== canvas && (Bi = !1));
};
window.addEventListener("pointerup", (i) => {
  splitPlaying() ||
    (i.button === 0 && (mode === "gun" || mode === "pilot") && (Bi = !1),
    i.button === 0 && (mouseWalk = null));
});
window.addEventListener("pointercancel", () => {
  splitPlaying() ||
    ((mode === "gun" || mode === "pilot") && (Bi = !1), (mouseWalk = null));
});
function sw() {
  return (
    !!sortie &&
    !sortie.over &&
    !combatPaused &&
    !boardMode &&
    ((mode === "gun" && sortie.ship !== "xwing") || mode === "pilot")
  );
}
function rw() {
  if (!(!sw() || document.pointerLockElement === canvas))
    try {
      let i = canvas.requestPointerLock?.();
      i && typeof i.catch == "function" && i.catch(() => {});
    } catch {}
}
function unlockPointer() {
  try {
    document.pointerLockElement && document.exitPointerLock?.();
  } catch {}
}
document.addEventListener("pointerlockchange", () => {
  document.pointerLockElement !== canvas && (Bi = !1);
});
document.addEventListener("pointerlockerror", () => {});
canvas.onwheel = (i) => {
  if (
    sortie?.mission === "pursuit" &&
    flightRun &&
    !sortie.over &&
    !boardMode
  ) {
    i.preventDefault();
    if (!split.active && !combatPaused && i.deltaY)
      stepThrottle(-Math.sign(i.deltaY));
    return;
  }
  if (!(us || oi) && mode !== "ride") {
    if (mode === "hull") {
      ((Kp = THREE.MathUtils.clamp(Kp + i.deltaY * 0.025, 18, 85)),
        (dirty = !0));
      return;
    }
    ((fov = THREE.MathUtils.clamp(fov + i.deltaY * 0.037, 32, 86)),
      (dirty = !0));
  }
};
function locate(i, e) {
  return deck.findLast((t) => contains(t.points, i, e))?.name;
}
function deckAt(i, e) {
  return Math.abs(e) < 1.02 && i >= lip ? _p(i) : 0;
}
function walk(i, e) {
  if (
    (lidGoal || lid > 0) &&
    Math.abs(i - 2.66) < 0.57 &&
    Math.abs(e + 3.85) < 0.5
  )
    return false;
  if ((rampGoal || rampProgress) && Math.abs(e) < 1.18 && i >= lip && i < toe)
    return !1;
  if (onGround)
    return Math.hypot(i, e) > 33 ||
      landingGear.some(
        ([n, s]) => Math.abs(n - i) < 1.12 && Math.abs(s - e) < 1.35,
      )
      ? !1
      : i < toe && i > lip && Math.abs(e) < 1.41
        ? i > toe - 0.52 && Math.abs(e) < 0.85
        : Math.hypot(i, e) > 7.28;
  if (Math.hypot(i, e + 1.02) < 0.69) return !1;
  if (i >= toe && Math.abs(e) < 1.08) return !0;
  if (i >= lip && Math.abs(e) < 1.18) return Math.abs(e) < 0.835;
  let t = locate(i, e);
  if (
    (!t && !entrances.some(([n, s]) => Math.hypot(i - n, e - s) < 0.785)) ||
    walls.some((n) => b1(i, e, n) < 0.307) ||
    doorBlocks(i, e) ||
    Pw.some(([n, s, r, o, a]) => {
      let A = i - n,
        c = e - s;
      return (
        Math.abs(A * Math.cos(a) - c * Math.sin(a)) < r / 2 + 0.144 &&
        Math.abs(A * Math.sin(a) + c * Math.cos(a)) < o / 2 + 0.144
      );
    }) ||
    (t === "Passage" && e < -7.92 && Math.abs(i - Ws) > 0.69)
  )
    return !1;
  if (t === "Cockpit") {
    let n = (i - Ws) / 0.736,
      s = (e - qr) / 0.601;
    return (
      s > -2.23 &&
      Math.abs(n) < 1.98 &&
      !(Math.abs(n) < 0.36 && s < -0.79) &&
      [-1, 1].every(
        (r) =>
          Math.hypot(n - r * 0.66, s + 1.24) > 0.5 &&
          Math.hypot(n - r * 1.16, s - 0.68) > 0.46,
      )
    );
  }
  return !0;
}
function moved() {
  let { x: i, z: e } = cam.position;
  (onGround && i < toe && i > toe - 0.52 && Math.abs(e) < 0.84
    ? (onGround = !1)
    : !onGround && i >= toe && (onGround = !0),
    (cam.position.y = 1.69 + (onGround ? ground : deckAt(i, e))));
  let t = onGround ? "Landing pad" : locate(i, e);
  (!onGround && Math.hypot(i, e + 1.38) < 1.34 && (t = "Gun well"),
    t === "Main hold" && e < -7.12 && i > -1.85 && (t = "Medical bay"),
    t === "Main hold" && i < -4.1 && e < -5.83 && (t = "Galley"),
    t === "Main hold" &&
      Math.hypot(i + 3.341, e + 3.194) < 1.58 &&
      (t = "Lounge"),
    t === "Main hold" &&
      Math.hypot(i + 0.36, e + 6.07) < 1.68 &&
      (t = "Dejarik"),
    t === "Main hold" &&
      Math.hypot(i - 0.12, e + 3.56) < 1.49 &&
      (t = "Engineering station"),
    [
      "Machinery",
      "Aft hold",
      "Service bay",
      "Crew quarters",
      "Hold II",
    ].includes(t) &&
      (t =
        Tw.filter(([, r, o]) => locate(r, o) == t).sort(
          (r, o) =>
            Math.hypot(r[1] - i, r[2] - e) - Math.hypot(o[1] - i, o[2] - e),
        )[0]?.[0] || t));
  let n = spots.findIndex((s) => s[0] === t);
  n >= 0 && label(n);
}
onresize = () => {
  (renderer.setPixelRatio(
    Math.min(
      devicePixelRatio,
      1.6,
      Math.sqrt(25e5 / (innerWidth * innerHeight)),
    ),
  ),
    renderer.setSize(innerWidth, innerHeight),
    renderer.setScissorTest(!1),
    renderer.setViewport(0, 0, innerWidth, innerHeight),
    (cam.aspect = innerWidth / innerHeight),
    (dirty = !0));
};
var Wp = new THREE.WebGLRenderTarget(1, 1, {
    samples: 4,
    depthTexture: new THREE.DepthTexture(1, 1),
    generateMipmaps: !0,
    minFilter: THREE.LinearMipMapLinearFilter,
  }),
  H1 = new THREE.Scene(),
  pb = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 2),
  postUniforms = {
    colorMap: { value: Wp.texture },
    depthMap: { value: Wp.depthTexture },
    inv: { value: cam.projectionMatrixInverse },
    size: { value: new THREE.Vector2() },
  };
H1.add(
  new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      uniforms: postUniforms,
      vertexShader: `
varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}`,
      fragmentShader: `
uniform sampler2D colorMap,depthMap;
uniform mat4 inv;
uniform vec2 size;
varying vec2 u;
vec3 view(vec2 uv){vec4 v=inv*vec4(uv*2.-1.,texture2D(depthMap,uv).r*2.-1.,1.);return v.xyz/v.w;}
void main(){
 vec3 p=view(u),n=normalize(cross(dFdx(p),dFdy(p)));
 float rnd=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
 float occ=0.;
 if(p.z> -12.){
 float angle=rnd*6.283;
 vec2 dir=vec2(sin(angle),cos(angle));
 for(int i=0;i<20;i++){
 float a=(float(i)+.6)/20.;
 vec2 delta=dir*(1.5+a*a*min(size.y*.125,-.36*size.y/p.z))/size;
 vec3 v=view(u+delta)-p;
 float r=length(v);
 occ+=max(0.,dot(n,v)/max(r,.0001)-.115)*max(0.,1.-r*1.95);
 dir=mat2(-.737,.676,-.676,-.737)*dir;
 }
 }
 vec3 col=textureLod(colorMap,u,0.).rgb;
 vec3 glow=vec3(0.);
 for(int i=1;i<6;i++){
 vec3 c=textureLod(colorMap,u,float(i)).rgb;
 glow+=max(c-.14,vec3(0.))*.23;
 }
 col=col*exp(-occ*.22)+glow;
 col=pow(col,vec3(.465));
 col*=1.07-.73*dot(u-.5,u-.5);
 col+=(rnd-.5)*.025;
 gl_FragColor=vec4(col,1.);
}`,
    }),
  ),
);
function G1(i, e, t) {
  if (!impact) {
    renderer.render(i, e);
    return;
  }
  let n = e.quaternion.clone(),
    s = impact > 0.32 || (impact > 0.12 && impact < 0.21) ? 0.18 : 1;
  (e.rotateX(0.044 * impact * Math.sin(impact * 74)),
    e.rotateZ(0.062 * impact * Math.sin(impact * 57)));
  for (let r of t) r.intensity *= s;
  renderer.render(i, e);
  for (let r of t) r.intensity /= s;
  e.quaternion.copy(n);
}
function finishFrame() {
  port.drawClouds(renderer, cam);
  mb();
  let i = renderer.getDrawingBufferSize(postUniforms.size.value);
  (Wp.setSize(i.x, i.y), renderer.setRenderTarget(Wp));
  let e = cam
    .getWorldDirection(new Vec3())
    .multiplyScalar(1.6)
    .add(cam.position);
  (Vp.sort(
    (t, n) => t.position.distanceToSquared(e) - n.position.distanceToSquared(e),
  ),
    Vp.forEach((t, n) => (t.visible = n < 8)),
    exteriorLights.forEach(
      (t) => (t.visible = onGround || cam.position.y < 0.5),
    ),
    A2(),
    G1(scene, cam, Vp),
    !nap &&
      coffee === "carrying" &&
      ri.visible &&
      ((renderer.autoClear = !1),
      renderer.clearDepth(),
      renderer.render(tv, cupCamera),
      (renderer.autoClear = !0)),
    renderer.setRenderTarget(null),
    renderer.render(H1, pb));
}
var mode = "",
  Kp = 40,
  Mo = !1,
  Bi = !1;
function leaveMode() {
  (unlockPointer(),
    sortie &&
      mode === "pilot" &&
      (clearCombatObjects(),
      (sortie = null),
      ($("combatHud").hidden = !0),
      document.body.classList.remove("combat"),
      (Zi.visible = !0),
      (Po.visible = !0)),
    standUp(),
    ($("coffeeBtn").hidden = $("coffeeHint").hidden = !0),
    ($("pilot").hidden = !0),
    ($("result").hidden = !0),
    quietPasses(),
    (mode = ""),
    (Bi = !1),
    document.body.classList.remove("special", "gun", "clean", "riding"),
    (Hi.visible = !1),
    (bo.visible = !0),
    (Mo = !1));
  for (let i of ["game", "orbit", "climb", "ride"]) $(i).hidden = !0;
}
function closeMap() {
  (($("chart").hidden = !0), (dirty = !0));
}
var ar = (i) => 540 + i * 18.4,
  Ar = (i) => 426 + i * 18.4,
  ow = (i) => i.map(([e, t]) => ar(e) + "," + Ar(t)).join(" ");
function q1(i) {
  let e = i
      ? ""
      : '<defs><pattern id="grid" width="22" height="22" patternUnits="userSpaceOnUse"><path d="M22 0H0V22" stroke="#375067" fill="none" stroke-width=".65"/></pattern></defs><rect width="1080" height="720" fill="url(#grid)"/>',
    t = (n) =>
      '<polygon points="' +
      ow(n) +
      '" fill="#162431" stroke="#9bb0c1" stroke-width="1.8"/>';
  e += t(pA(13.69, 0, 360));
  for (let n of [-1, 1]) {
    ((e += t([
      [2.17 * n, -10],
      [2.17 * n, -22.48],
      [3.27 * n, -22.48],
      [10.04 * n, -7.47],
    ])),
      (e += t(Do(11.2 * n, -2.32, 15.85 * n, 2.32))));
    for (let s of [-17.19, -13.79])
      e +=
        '<circle cx="' +
        ar((s < -15 ? 3.79 : 4.84) * n) +
        '" cy="' +
        Ar(s) +
        '" r="25" fill="#09151f" stroke="#6c8497" stroke-width="3"/>';
  }
  ((e += t(Do(-2.18, -14.72, 2.18, -10.73))),
    (e += t([
      [4.96, -4.93],
      [9.46, -7.481],
      [9.46, -10.1],
      [10.11, -12.63],
      [11.92, -12.63],
      [12.59, -10.1],
      [12.59, -5.012],
      [6.46, -1.757],
    ])));
  for (let { points: n, name: s } of deck) {
    let r = spots.findIndex((o) => o[0] === s);
    e +=
      "<polygon " +
      (!i && r >= 0 ? 'data-i="' + r + '" class="area" ' : "") +
      'points="' +
      ow(n) +
      '" stroke="#96b4c9" stroke-width="1.25" fill="' +
      (!i && index === r
        ? "#946031"
        : s === "Main corridor" || s === "Passage"
          ? "#46647b"
          : "#243d50") +
      '"/>';
  }
  return e;
}
var z1 = $("miniShip");
z1.innerHTML =
  q1(!0) +
  '<circle id="beacon" cx="540" cy="407" r="44" fill="none" stroke="#ff5533" stroke-width="12" style="display:none"/><g id="heading"><path fill="#68ffe5" opacity=".33" d="M0 0L-48 -80Q0 -103 48 -80Z"/><circle r="31" fill="#0b1c28" stroke="#6fffe1" stroke-width="3"/><path d="M0 -29L18 18L0 10L-18 18Z" fill="#7fffe1"/></g>';
var gb = $("heading");
$("mini").onclick = kw;
function mb() {
  let i = ar(cam.position.x),
    e = Ar(cam.position.z),
    t = Math.min(219, i - 61),
    n = Math.min(-12, e - 60),
    s = Math.max(861, i + 61),
    r = Math.max(713, e + 60);
  (z1.setAttribute("viewBox", [t, n, s - t, r - n].join(" ")),
    gb.setAttribute(
      "transform",
      "translate(" +
        i +
        " " +
        e +
        ") rotate(" +
        -yaw / ys +
        ") scale(" +
        Math.max(1, (s - t) / 745) +
        ")",
    ));
}
var O1 = [
  [1, "Cockpit", 685, 369, "Cockpit"],
  [3, "Secret compartments", 504, 506, "Main corridor"],
  [4, "Tractor beam projector", 503, 168],
  [5, "Passive sensor antenna", 519, 194],
  [6, "Landing jet", 536, 219],
  [7, "Streamlined plating", 573, 232],
  [8, "Anti-concussion field generator", 577, 294],
  [9, "Deflector shield generator", 358, 331, "Deflectors"],
  [10, "Forward airlock", 448, 357, "Forward airlock"],
  [11, "Forward hold", 384, 366, "Forward hold"],
  [12, "Number two hold", 542, 382, "Hold II"],
  [13, "Life support systems", 514, 414, "Life support"],
  [14, "Distilled water tanks", 351, 397, "Forward hold"],
  [15, "Main hold", 353, 475, "Main hold"],
  [16, "Holographic game table", 435, 465, "Dejarik"],
  [17, "Bunk", 454, 416, "Medical bay"],
  [18, "Engineering station", 442, 520, "Engineering station"],
  [19, "Maintenance access", 397, 440, "Main hold"],
  [20, "Concealed exit hatch", 373, 411, "Main hold"],
  [21, "Heavy laser turret", 459, 566, "Gun well"],
  [22, "Quadex power core", 452, 605, "Power core"],
  [23, "Subspace radio", 233, 468],
  [24, "Sensor array", 278, 447],
  [25, "Sensor array controller", 250, 496],
  [26, "Water recycling unit", 218, 528],
  [27, "Port airlock", 213, 588, "Port airlock"],
  [28, "Ventral docking hatch", 282, 589, "Port airlock"],
  [29, "Upper hatch lift", 326, 589, "Port airlock"],
  [30, "Circuitry bay", 318, 544, "Circuitry bay"],
  [31, "Boarding ramp", 652, 589, "Boarding ramp"],
  [32, "Docking ring", 705, 586, "Starboard lock"],
  [33, "Hydraulic system", 658, 527],
  [34, "Main corridor", 537, 632, "Main corridor"],
  [35, "Engineering access ladder", 491, 628, "Engineering ladder"],
  [36, "Fresh-water tanks", 221, 696],
  [37, "Auxiliary cooling system", 290, 738],
  [38, "Engine room", 406, 705, "Engine room"],
  [39, "Hyperdrive", 397, 755, "Hyperdrive"],
  [40, "Fuel pump", 452, 765, "Engine room"],
  [41, "Sublight engines", 329, 789],
  [42, "Escape pod access", 524, 726, "Escape pod access"],
  [43, "L3-37\u2019s recharging station", 669, 667, "Workbench"],
  [44, "Power converter and batteries", 628, 714, "Hold III"],
  [45, "Number three hold", 562, 688, "Hold III"],
  [46, "Refresher", 412, 630, "Refresher"],
  [47, "Crew quarters", 302, 677, "Crew quarters"],
  [48, "Extra-wide bunk", 268, 646, "Crew quarters"],
  [49, "Walk-in closet", 342, 720, "Walk-in closet"],
  [50, "Lounge with sound system", 381, 498, "Lounge"],
  [51, "Drinks bar", 350, 449, "Galley"],
  [52, "Workbench", 633, 638, "Workbench"],
];
function wb() {
  let i = $("locations");
  i.replaceChildren();
  for (let [e, t, n, s, r] of O1) {
    let o = document.createElement("button");
    o.innerHTML = "<b>" + e + "</b><span>" + t + "</span>";
    let a = $("pin" + e),
      A = () => {
        for (let c of document.querySelectorAll(".chosen"))
          c.classList.remove("chosen");
        (a.classList.add("chosen"),
          o.classList.add("chosen"),
          ($("legend").textContent =
            e + "  /  " + t + (r ? "" : " \xB7 equipment")));
      };
    ((o.onmouseenter = o.onfocus = a.onmouseenter = A),
      (a.onclick = o.onclick =
        () => {
          (A(),
            r
              ? go(spots.findIndex((c) => c[0] === r))
              : o.scrollIntoView({ block: "nearest" }));
        }),
      (a.onkeydown = (c) => {
        (c.key === "Enter" || c.key === " ") && a.onclick();
      }),
      i.append(o));
  }
}
function kw() {
  if (((Bi = !1), !$("chart").hidden)) return closeMap();
  ((menu.hidden = !0), (keys = {}), (drag = null), ($("chart").hidden = !1));
  let i = q1(!1);
  for (let [e, t, n, s, r] of Pw)
    i +=
      '<rect pointer-events="none" transform="translate(' +
      ar(e) +
      " " +
      Ar(t) +
      ") rotate(" +
      -r / ys +
      ')" x="' +
      -n * 9.2 +
      '" y="' +
      -s * 9.2 +
      '" width="' +
      n * 18.4 +
      '" height="' +
      s * 18.4 +
      '" fill="#122736" stroke="#7394a9" stroke-width=".7" rx="2"/>';
  for (let [e, t, n] of [
    [0, -1.34, 1.09],
    [-0.36, -6.07, 0.65],
    [-7.65, 0, 0.659],
    [-5.99, 0, 0.637],
    [0, 0.735, 0.55],
  ])
    i +=
      '<circle pointer-events="none" cx="' +
      ar(e) +
      '" cy="' +
      Ar(t) +
      '" r="' +
      n * 18.4 +
      '" fill="#122736" stroke="#829fb4" stroke-width="1.6"/>';
  for (let [e, t] of walls)
    i +=
      '<polyline points="' +
      ow([e, t]) +
      '" stroke="#a6bbcc" stroke-width="1.45" pointer-events="none"/>';
  for (let [e, t, n, s] of entrances)
    i +=
      '<path transform="translate(' +
      ar(e) +
      " " +
      Ar(t) +
      ") rotate(" +
      -n / ys +
      ')" d="M-13 0h26" stroke="#9edfd7" stroke-width="4" pointer-events="none"/>';
  for (let [e, t, n] of [
    [377, 513, 1.12],
    [441, 458, 0.93],
    [448, 562, 1.06],
    [449, 605, 0.64],
    [397, 755, 0.647],
    [449, 752, 0.615],
    [329, 290, 0.422],
    [575, 304, 0.416],
    [280, 445, 0.62],
    [657, 523, 0.459],
    [274, 589, 0.665],
    [315, 588, 0.637],
  ]) {
    let [s, r] = un(e, t);
    i +=
      '<g transform="translate(' +
      ar(s) +
      " " +
      Ar(r) +
      ')" fill="#122631" stroke="#7695aa" stroke-width="1.4" pointer-events="none"><circle r="' +
      18.4 * n +
      '"/><circle r="' +
      12.3 * n +
      '"/><circle r="' +
      6 * n +
      '"/></g>';
  }
  for (let e of [-1, 1])
    for (let t = 0; t < 9; t++) {
      let n = -12.11 - t * 0.976,
        s = (2.51 + (8 - t) * 0.142) * e;
      i +=
        '<rect x="' +
        (ar(s) - 9) +
        '" y="' +
        Ar(n) +
        '" width="18" height="12" rx="2" stroke="#728fa3" fill="#263847" pointer-events="none"/>';
    }
  for (let e = 0; e < 24; e++) {
    let t = 49 + e * 3.55,
      [n, s] = Aa(10.31, t);
    i +=
      '<g transform="translate(' +
      ar(n) +
      " " +
      Ar(s) +
      ") rotate(" +
      t +
      ')" stroke="#7495ad" fill="#102330" pointer-events="none"><rect x="-14" y="-5" width="28" height="10"/><rect x="-5" y="-6" width="12" height="12"/></g>';
  }
  for (let [e, t, n, s, r] of O1) {
    let [o, a] = un(n, s);
    i +=
      '<g tabindex="0" role="button" class="pin" id="pin' +
      e +
      '" transform="translate(' +
      ar(o) +
      " " +
      Ar(a) +
      ')"><title>' +
      t +
      '</title><circle r="9.4"/><text y=".7">' +
      e +
      "</text></g>";
  }
  (!mode &&
    cam.position.z < 15.5 &&
    (i +=
      '<g pointer-events="none" transform="translate(' +
      ar(THREE.MathUtils.clamp(cam.position.x, -16.7, 16.7)) +
      " " +
      Ar(cam.position.z) +
      ") rotate(" +
      -yaw / ys +
      ')"><path d="M0-13L8 7L0 4L-8 7Z" stroke="#06101a" stroke-width="2" fill="#75ffeb"/></g>'),
    ($("plan").innerHTML = i),
    wb());
  for (let e of $("plan").querySelectorAll(".area"))
    ((e.onclick = () => go(+e.dataset.i)),
      (e.onkeydown = (t) => {
        (t.key === "Enter" || t.key === " ") && e.onclick();
      }));
}
$("mapBtn").onclick = kw;
$("dismiss").onclick = closeMap;
function nearLadder() {
  return !onGround && Math.hypot(cam.position.x, cam.position.z + 1.02) < 1.73;
}
$("up").onclick = () => beginRide(7);
$("down").onclick = () => beginRide(8);
$("gunsBtn").onclick = $("upper").onclick = () => go(7);
$("lower").onclick = () => go(8);
$("outside").onclick = () => go(spots.length - 1);
$("board").onclick = () => go(spots.length - 2);
$("land").onclick = $("landing").onclick = () => go(spots.length - 2);
$("back").onclick = () => {
  if (sortie) {
    leaveMission();
    return;
  }
  beginRide(index, !0);
};
$("switchGun").onclick = () => go(index == 7 ? 8 : 7);
$("replay").onclick = startRound;
$("standDown").onclick = () => {
  if (sortie) {
    leaveMission();
    return;
  }
  (($("result").hidden = !0),
    mode === "gun" ? beginRide(index, !0) : mode === "ride" && g0());
};
var Eh = new THREE.PerspectiveCamera(49, 1, 0.2, 240);
function vb(i) {
  let e = new THREE.Points(
    new THREE.BufferGeometry().setAttribute(
      "position",
      new THREE.Float32BufferAttribute(Fw, 3),
    ),
    new THREE.PointsMaterial({ color: 13559295, size: 0.121 }),
  );
  return (i.add(e), (i.background = new THREE.Color(198415)), e);
}
var kc = [],
  zm = (() => {
    let i = 28051977,
      e = () => (i = (Math.imul(i, 1664525) + 1013904223) >>> 0) / 4294967296,
      t = 2048,
      n = 26,
      s = () => {
        let T = document.createElement("canvas");
        return ((T.width = T.height = t), [T, T.getContext("2d")]);
      },
      [r, o] = s(),
      [a, A] = s(),
      [c, l] = s(),
      f = (T) => ((T + n) / (2 * n)) * t,
      h = (T) => ((T + n) / (2 * n)) * t,
      u = t / (2 * n),
      d = (T) => {
        for (let L of [o, A, l])
          (L.save(), L.translate(f(0), h(0)), L.scale(u, u), T(L), L.restore());
      };
    ((o.fillStyle = "#dfdcd3"),
      o.fillRect(0, 0, t, t),
      (A.fillStyle = "#808080"),
      A.fillRect(0, 0, t, t),
      (l.fillStyle = "#bababa"),
      l.fillRect(0, 0, t, t));
    let m = "rgba(92,88,82,0.26)",
      g = 0.018,
      p = () => {
        let T = e();
        return T < 0.14
          ? "#d2cfc6"
          : T < 0.3
            ? "#dad7ce"
            : T < 0.56
              ? "#e4e1d8"
              : T < 0.78
                ? "#dedbd2"
                : "#e8e6de";
      },
      v = ["#8e4740", "#823f39", "#954d45", "#7a3b36"],
      B = "#bab8b0",
      E = [3.1, 4.45, 5.8, 7.15, 8.5, 9.8, 11.1, 12.25, 12.95],
      x = [20, 28, 32, 36, 44, 48, 56, 64],
      P = [
        [2, -52, -40],
        [4, 134, 144],
        [5, -148, -138],
        [5, 22, 30],
      ],
      b = [
        [3, 78, 92],
        [4, -172, -160],
        [3, -18, -6],
        [6, 102, 112],
      ],
      Q = (T, L, U) => T.some(([N, k, H]) => N === L && U >= k && U < H);
    for (let T = 0; T < E.length - 1; T++) {
      let L = E[T],
        U = E[T + 1],
        N = x[T],
        k = (T % 2) * 0.5;
      for (let H = 0; H < N; H++) {
        let W = ((H + k) / N) * tau,
          O = ((H + 1 + k) / N) * tau,
          Ae = ((((W + O) / 2) * 180) / P) % 360;
        Ae > 180 && (Ae -= 360);
        let ue = p();
        (Q(P, T, Ae)
          ? (ue = v[Math.floor(e() * v.length)])
          : Q(b, T, Ae) && (ue = B),
          d((xe) => {
            (xe.beginPath(),
              xe.arc(0, 0, U, W, O),
              xe.arc(0, 0, L, O, W, !0),
              xe.closePath(),
              xe === o
                ? ((xe.fillStyle = ue), xe.fill())
                : xe === A
                  ? ((xe.fillStyle = "#848484"), xe.fill())
                  : ((xe.fillStyle =
                      ue.startsWith("#8") ||
                      ue.startsWith("#7") ||
                      ue.startsWith("#9")
                        ? "#a8a8a8"
                        : "#bdbdbd"),
                    xe.fill()));
          }));
      }
    }
    d((T) => {
      T === o
        ? ((T.strokeStyle = m), (T.lineWidth = g))
        : T === A
          ? ((T.strokeStyle = "#484848"), (T.lineWidth = g * 1.2))
          : ((T.strokeStyle = "#d4d4d4"), (T.lineWidth = g * 1.2));
      for (let L of E) (T.beginPath(), T.arc(0, 0, L, 0, tau), T.stroke());
      for (let L = 0; L < E.length - 1; L++) {
        let U = x[L],
          N = (L % 2) * 0.5;
        for (let k = 0; k < U; k++) {
          let H = ((k + N) / U) * tau;
          (T.beginPath(),
            T.moveTo(Math.cos(H) * E[L], Math.sin(H) * E[L]),
            T.lineTo(Math.cos(H) * E[L + 1], Math.sin(H) * E[L + 1]),
            T.stroke());
        }
      }
    });
    for (let T = 0; T < 65; T++) {
      let L = e() * tau,
        U = 4 + e() * 8,
        N = Math.cos(L) * U,
        k = Math.sin(L) * U;
      d((H) => {
        (H.save(),
          H.translate(N, k),
          H.rotate(L),
          (H.strokeStyle =
            H === o ? "rgba(95,91,84,0.28)" : H === A ? "#626262" : "#cccccc"),
          (H.lineWidth = 0.02),
          H.strokeRect(-0.24, -0.15, 0.48, 0.3),
          H.restore());
      });
    }
    let C = (T) => [
      [T * 2.24, -6.6],
      [T * 9.5, -6.6],
      [T * 3.18, -21.05],
      [T * 2.24, -21.05],
    ];
    for (let T of [-1, 1]) {
      let L = C(T);
      d((U) => {
        (U.beginPath(),
          L.forEach(([k, H], W) => (W ? U.lineTo(k, H) : U.moveTo(k, H))),
          U.closePath(),
          (U.fillStyle = U === o ? "#ece9e1" : U === A ? "#848484" : "#bcbcbc"),
          U.fill(),
          U.save(),
          U.clip());
        let N = (k) => 9.5 + ((-6.6 - k) / 14.45) * (3.18 - 9.5);
        for (let k = 0; k < 15; k++) {
          let H = -7 - k * 0.93,
            W = H - 0.93,
            O = 3;
          for (let Ae = 0; Ae < O; Ae++) {
            let ue = 2.24 + ((N(H) - 2.24) * Ae) / O,
              xe = 2.24 + ((N(H) - 2.24) * (Ae + 1)) / O,
              ft = 2.24 + ((N(W) - 2.24) * Ae) / O,
              St = 2.24 + ((N(W) - 2.24) * (Ae + 1)) / O,
              Qt = e(),
              Dt =
                Qt < 0.2
                  ? "#e2dfd7"
                  : Qt < 0.55
                    ? "#ece9e1"
                    : Qt < 0.8
                      ? "#e7e4dc"
                      : "#f0ede6";
            (Ae === 1 && k >= 2 && k <= 4 && (Dt = v[k % v.length]),
              Ae === 2 && k === 9 && (Dt = v[(k + 1) % v.length]),
              Ae === 0 && (k === 6 || k === 12) && (Dt = B),
              U.beginPath(),
              U.moveTo(T * ue, H),
              U.lineTo(T * xe, H),
              U.lineTo(T * St, W),
              U.lineTo(T * ft, W),
              U.closePath(),
              U === o
                ? (U.fillStyle = Dt)
                : U === A
                  ? (U.fillStyle = "#848484")
                  : (U.fillStyle = "#bababa"),
              U.fill(),
              (U.strokeStyle = U === o ? m : U === A ? "#4a4a4a" : "#d4d4d4"),
              (U.lineWidth = g),
              U.stroke());
          }
        }
        (U.restore(),
          (U.strokeStyle =
            U === o ? "rgba(95,91,84,0.40)" : U === A ? "#585858" : "#d4d4d4"),
          (U.lineWidth = 0.025),
          U.beginPath(),
          L.forEach(([k, H], W) => (W ? U.lineTo(k, H) : U.moveTo(k, H))),
          U.closePath(),
          U.stroke());
      });
    }
    for (let T of [-1, 1])
      for (let L = 0; L < 3; L++) {
        let U = T * (1.37 + L * 2.56),
          N = 8.35 - L * 0.85;
        d((k) => {
          if (k !== o && k !== l) return;
          let H = 3.8 + L * 0.4,
            W = k.createLinearGradient(U, N + 0.3, U, N + H);
          (k === o
            ? (W.addColorStop(0, "rgba(58,52,46,0.34)"),
              W.addColorStop(0.45, "rgba(74,66,58,0.18)"),
              W.addColorStop(1, "rgba(74,66,58,0)"))
            : (W.addColorStop(0, "rgba(225,225,225,0.4)"),
              W.addColorStop(1, "rgba(200,200,200,0)")),
            (k.fillStyle = W),
            k.beginPath(),
            k.moveTo(U - 0.85, N + 0.2),
            k.lineTo(U + 0.85, N + 0.2),
            k.lineTo(U + 1.15, N + H),
            k.lineTo(U - 1.15, N + H),
            k.closePath(),
            k.fill());
        });
      }
    for (let T = 0; T < 180; T++) {
      let L = e() * tau,
        U = 2.6 + e() * 10.2,
        N = Math.cos(L) * U,
        k = Math.sin(L) * U,
        H = 0.5 + e() * 2,
        W = (e() - 0.5) * 0.2;
      d((O) => {
        if (O !== o) return;
        let Ae = O.createLinearGradient(N, k, N + W, k + H);
        (Ae.addColorStop(0, "rgba(88,80,70," + (0.05 + e() * 0.08) + ")"),
          Ae.addColorStop(1, "rgba(88,80,70,0)"),
          (O.strokeStyle = Ae),
          (O.lineWidth = 0.04 + e() * 0.14),
          O.beginPath(),
          O.moveTo(N, k),
          O.lineTo(N + W, k + H),
          O.stroke());
      });
    }
    for (let [T, L] of [
      [o, 0.035],
      [A, 0.03],
      [l, 0.04],
    ])
      for (let U = 0; U < 18e3; U++)
        ((T.fillStyle =
          e() < 0.5 ? `rgba(255,255,255,${L})` : `rgba(0,0,0,${L})`),
          T.fillRect(e() * t, e() * t, 2, 2));
    let M = (T, L) => {
      let U = new THREE.CanvasTexture(T);
      return (
        (U.flipY = !1),
        L && (U.colorSpace = THREE.SRGBColorSpace),
        (U.anisotropy = 8),
        (U.needsUpdate = !0),
        U
      );
    };
    return {
      map: M(r, !0),
      bump: M(a, !1),
      rough: M(c, !1),
      canvases: [r, a, c],
    };
  })(),
  Bb = `#include <project_vertex>
{
  vec3 fw = (instanceMatrix * vec4(transformed, 1.0)).xyz;
  vFalconHull = vec3(fw.x / 1.066, (fw.y - 1.33) / 1.339, fw.z / 1.066);
  vFalconWorld = fw;
}`;
function Eb(i, e) {
  i.userData.falconDress = e;
  let t = i.onBeforeCompile;
  ((i.onBeforeCompile = (n, s) => {
    (t && t(n, s),
      (n.uniforms.falconMap = { value: zm.map }),
      (n.uniforms.falconBump = { value: zm.bump }),
      (n.uniforms.falconRough = { value: zm.rough }),
      (n.vertexShader =
        `varying vec3 vFalconHull;
varying vec3 vFalconWorld;
` + n.vertexShader.replace("#include <project_vertex>", Bb)));
    let r = n.fragmentShader;
    r =
      `varying vec3 vFalconHull;
varying vec3 vFalconWorld;
uniform sampler2D falconMap;
uniform sampler2D falconBump;
uniform sampler2D falconRough;
` + r;
    let o = e === "cockpit" ? "vFalconWorld" : "vFalconHull";
    ((r = r.replace(
      "#include <map_fragment>",
      `#include <map_fragment>
      vec3 fhp = ${o};
      vec2 fuv = (fhp.xz + 26.0) / 52.0;
      vec4 ftex = texture2D(falconMap, fuv);
      float flum = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
      // Only repaint light hull plating; keep dark machinery, glass, vents and lights.
      float flight = smoothstep(0.24, 0.40, flum);
      float ftop = smoothstep(0.20, 0.55, abs(normalize(cross(dFdx(fhp), dFdy(fhp))).y));
      float fmask = flight * mix(0.45, 1.0, ftop);
      // Radar dish keeps its own clean finish.
      float fdish = step(3.0, vFalconWorld.y) * (1.0 - smoothstep(1.5, 2.2, length(fhp.xz - vec2(-6.8, -4.2))));
      fmask *= 1.0 - fdish;
      diffuseColor.rgb = mix(diffuseColor.rgb, ftex.rgb * 1.01, fmask);
      `,
    )),
      (r = r.replace(
        "#include <roughnessmap_fragment>",
        `#include <roughnessmap_fragment>
      roughnessFactor = mix(roughnessFactor, texture2D(falconRough, ( ${o} ).xz / 52.0 + 0.5).g, 0.65);
      `,
      )),
      (r = r.replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>
      {
        vec3 bp = ${o};
        vec2 buv = (bp.xz + 26.0) / 52.0;
        vec2 dHx = dFdx(buv), dHy = dFdy(buv);
        float hL = texture2D(falconBump, buv - dHx).g, hR = texture2D(falconBump, buv + dHx).g;
        float hD = texture2D(falconBump, buv - dHy).g, hU = texture2D(falconBump, buv + dHy).g;
        vec3 sN = normalize(cross(dFdx(-vViewPosition), dFdy(-vViewPosition)));
        vec3 r1 = cross(dFdy(-vViewPosition), sN);
        vec3 r2 = cross(sN, dFdx(-vViewPosition));
        float det = dot(dFdx(-vViewPosition), r1);
        vec3 grad = sign(det) * ((hR - hL) * r1 + (hU - hD) * r2);
        float bdish = step(3.0, vFalconWorld.y) * (1.0 - smoothstep(1.5, 2.2, length(bp.xz - vec2(-6.8, -4.2))));
        normal = normalize(abs(det) * normal - grad * 0.65 * (1.0 - bdish) * ${e === "cockpit" ? "0.45" : "1.0"});
      }
      `,
      )),
      (n.fragmentShader = r));
  }),
    (i.customProgramCacheKey = () => "falcon-v29-" + e),
    (i.needsUpdate = !0));
}
function Cb() {
  batches.clear();
  let i = 14671059,
    e = 14078922,
    t = (A) =>
      A < 9.8
        ? 2.63 - ((A - 3.05) / 6.75) * 0.88
        : 1.775 - ((A - 9.75) / 3.09) * 1.21,
    n = (A) => (A < 9.8 ? 0.13 : 0.373);
  groupAt(0, 1.33, 0, 0, 0, 0, () => {
    pn.matrixWorld.scale(new Vec3(1.066, 1.339, 1.066));
    let A = (c, l, f, h, u) =>
      addInstance(
        new THREE.CylinderGeometry(c, l, f, 224, 1, !0),
        0,
        h,
        0,
        1,
        1,
        1,
        u,
      );
    (A(12.6, 12.6, 1.27, 0, iron),
      A(9.72, 12.92, 1.26, 1.16, i),
      A(12.84, 9.75, 1.21, -1.17, e),
      A(3.05, 9.8, 0.88, 2.19, i));
    for (let c of [-1, 1]) cylinderPart(0, 2.605 * c, 0, 3.1, 0.098, i);
    A(9.8, 3.05, 0.88, -2.19, e);
    for (let c = 0; c < 112; c++)
      groupAt(0, 0, 0, 0, (c * tau) / 112, 0, () => {
        boxPart(0, 0, 12.57, 0.64, 0.81, 0.31, iron);
        for (let l = -1; l <= 1; l++)
          boxPart(
            0.196 * l,
            0,
            12.74,
            0.14,
            0.24 + ((c + l + 4) % 3) * 0.16,
            0.18,
            8092278,
          );
        (c < 13 || c > 99) &&
          (boxPart(0, 0, 12.84, 0.74, 0.64, 0.12, 8644607, dn),
          boxPart(0, 0, 12.92, 0.055, 0.68, 0.06, 5659232));
        for (let l of [-1, 1]) boxPart(0, 0.54 * l, 12.82, 0.72, 0.2, 0.42, i);
      });
    for (let c of [-1, 1]) {
      let l = new THREE.Shape();
      (c > 0
        ? (l.moveTo(2.24, -7),
          l.lineTo(9.45, -7),
          l.lineTo(3.18, -20.98),
          l.lineTo(2.24, -20.98))
        : (l.moveTo(-2.24, -7),
          l.lineTo(-2.24, -20.98),
          l.lineTo(-3.18, -20.98),
          l.lineTo(-9.45, -7)),
        l.closePath());
      let f = new THREE.ExtrudeGeometry(l, {
        depth: 1.92,
        bevelSize: 0.12,
        bevelThickness: 0.14,
      });
      addInstance(f, 0, 0.94, 0, 1, 1, 1, 15921128, At, half);
      for (let h = 0; h < 11; h++) {
        let u = -12.6 - h * 0.74;
        (boxPart(c * 2.22, 0, u, 0.06, 0.92, 0.66, h % 2 ? 9276292 : 7631726),
          h % 2 === 0 && boxPart(c * 2.18, 0.04, u, 0.05, 0.36, 0.42, 4540235));
      }
      for (let h of [-12.85, -16.15]) {
        let u = c * (h < -14 ? 3.72 : 4.78);
        (cylinderPart(u, 1.075, h, 0.56, 0.025, 11249824),
          cylinderPart(u, 1.084, h, 0.44, 0.018, 2500652),
          boxPart(u - c * 0.12, 1.092, h, 0.12, 0.02, 0.52, 7697262),
          boxPart(u + c * 0.14, 1.092, h + 0.08, 0.14, 0.02, 0.24, 9473672));
      }
      boxPart(c * 2.71, 0, -21.02, 0.96, 0.96, 0.26, 9078914);
      for (let h = 0; h < 3; h++)
        boxPart(c * (2.4 + h * 0.31), 0, -21.14, 0.18, 0.48, 0.14, 4211786);
      boxPart(c * 11.13, 0, 0, 4.97, 2.84, 4.38, i);
      for (let h = 0; h < 5; h++)
        cylinderPart(
          c * (13.4 + h * 0.292),
          0,
          0,
          1.906 - h * 0.117,
          0.358,
          h % 2 ? 8947328 : 12105133,
          At,
          0,
          half,
        );
      (cylinderPart(c * 14.87, 0, 0, 1.134, 0.19, black, At, 0, half),
        cylinderPart(c * 15, 0, 0, 0.928, 0.17, 11052702, At, 0, half),
        cylinderPart(0, c * 2.66, 0, 2.28, 0.18, 11249824),
        cylinderPart(0, c * 2.76, 0, 1.76, 0.14, 8289399),
        cylinderPart(0, c * 2.82, 0, 1.28, 0.1, i),
        boxPart(0, c * 2.96, -0.05, 0.76, 0.26, 1.12, 12236719));
      for (let h of [-1, 1])
        for (let u of [-1, 1])
          (cylinderPart(
            h * 0.24,
            c * 3 + u * 0.11,
            -1.78,
            0.048,
            3.25,
            6974576,
            At,
            half,
          ),
            cylinderPart(
              h * 0.24,
              c * 3 + u * 0.11,
              -3.42,
              0.062,
              0.18,
              4606028,
              At,
              half,
            ));
      for (let h = 0; h < 3; h++) {
        let u = c * (1.37 + h * 2.56),
          d = 8.35 - h * 0.85,
          m = Math.hypot(u, d),
          g = t(m) + 0.025,
          p = Math.atan2(u, d);
        groupAt(u, g, d, 0, p, 0, () => {
          groupAt(0, 0, 0, n(m), 0, 0, () => {
            (cylinderPart(0, 0, 0, 1.14, 0.035, 9276292),
              cylinderPart(0, 0.015, 0, 0.99, 0.022, 1974308));
            for (let v = -5; v <= 5; v++)
              boxPart(
                v * 0.165,
                0.028,
                0,
                0.055,
                0.016,
                2 * Math.sqrt(Math.max(0.05, 1 - (v * 0.168) ** 2)) * 0.95,
                5395544,
              );
          });
        });
      }
    }
    (boxPart(0, 0, -11.05, 4.48, 2.48, 3.2, i),
      boxPart(0, 0.04, -12.68, 3.5, 0.84, 0.14, 2500910));
    for (let c = -2; c <= 2; c++)
      boxPart(c * 0.65, 0.04, -12.74, 0.09, 0.88, 0.08, 9078914);
    groupAt(-6.8, 2.15, -4.2, 0, 0.18, 0, () => {
      (boxPart(0, 0.08, 0, 0.72, 0.24, 0.72, 11249824),
        boxPart(0, 0.48, 0.08, 0.22, 0.68, 0.26, 10262929, At, -0.22),
        cylinderPart(0, 0.84, 0, 0.18, 0.24, 8947328, At, 0, half),
        groupAt(0, 0.95, 0, -0.78, 0, 0, () => {
          let l = new THREE.SphereGeometry(2.397, 72, 24, 0, tau, 0, 0.54),
            f = At.clone();
          ((f.side = THREE.DoubleSide),
            addInstance(l, 0, 5 * 0.47 + 0.12, 0, 1, 1, 1, 15263197, f, P),
            cylinderPart(0, 0.1, 0, 0.45 * 0.47, 0.14, 11052445),
            cylinderPart(
              0,
              0.76 * 0.47 + 0.12,
              0,
              0.09 * 0.47,
              1.48 * 0.47,
              9078914,
            ),
            cylinderPart(0, 1.5 * 0.47 + 0.12, 0, 0.055, 0.14, 6053474));
          for (let h = 0; h < 3; h++)
            groupAt(0, 0, 0, 0, (h * tau) / 3, 0, () =>
              boxPart(
                0,
                0.74 * 0.47 + 0.12,
                0.62 * 0.47,
                0.028,
                1.52 * 0.47,
                0.028,
                10131600,
                At,
                0.56,
              ),
            );
          for (let h = 0; h < 12; h++)
            groupAt(0, 0, 0, 0, (h * tau) / 12, 0, () =>
              boxPart(
                0,
                0.31 * 0.47 + 0.12,
                1.32 * 0.47,
                0.03,
                0.035,
                2.55 * 0.47,
                12763063,
                At,
                -0.275,
              ),
            );
        }));
    });
  });
  for (let { geo: A, mat: c, items: l } of batches.values()) {
    let f = new THREE.InstancedMesh(A, c, l.length);
    (l.forEach(([h, u], d) => {
      (f.setMatrixAt(d, h), f.setColorAt(d, u));
    }),
      (f.material = c.clone()),
      kc.push(f),
      (f.material.onBeforeCompile = (h) => {
        ((h.vertexShader =
          `varying vec3 shellPos;
` +
          h.vertexShader.replace(
            "#include <project_vertex>",
            `#include <project_vertex>
shellPos=(instanceMatrix*vec4(transformed,1.)).xyz;`,
          )),
          (h.fragmentShader =
            `varying vec3 shellPos;
` +
            h.fragmentShader.replace(
              "#include <clipping_planes_fragment>",
              `#include <clipping_planes_fragment>
      vec3 p=shellPos;
      if(p.x>5.82&&abs(p.z)<1.23&&p.y<2.56)discard;
      if(length(p.xz)<12.4&&p.y>-.11&&p.y<2.771)discard;
      if(p.x< -10.&&p.x> -12.71&&abs(p.z)<1.06&&p.y>-.11&&p.y<2.77)discard;
      if(p.x>5.1&&p.x<12.1&&length(p.xz)<12.55&&abs(p.z+p.x*.554)<1.32&&p.y>-.1&&p.y<2.68)discard;
      if(p.x>9.15&&p.x<12.85&&p.z< -5.31&&p.y>-.2&&p.y<3.31)discard;`,
            )));
      }),
      scene.add(f));
  }
  batches.clear();
  let s = At.clone();
  ((s.side = THREE.FrontSide),
    (s.color = new THREE.Color(16777215)),
    groupAt(Ws, 1.322, qr, 0, 0, 0, () => {
      (pn.matrixWorld.scale(new Vec3(0.88, 1, 0.78)),
        addInstance(
          new THREE.CylinderGeometry(2.24, 2.24, 6.85, 48, 1, !0),
          0,
          0,
          0.97,
          1,
          1,
          1,
          i,
          s,
          half,
        ),
        addInstance(
          new THREE.CircleGeometry(2.24, 36),
          0,
          0,
          4.39,
          1,
          1,
          1,
          e,
          s,
        ));
      for (let A = 0; A < 9; A++)
        ur(3.65 - A * 0.72, 2.26, 0.055, 12105133, 36, 0, 0.03);
      (addInstance(
        new THREE.CylinderGeometry(2.24, 1.88, 0.42, 36, 1, !0),
        0,
        0,
        -2.64,
        1,
        1,
        1,
        i,
        s,
        half,
      ),
        addInstance(
          new THREE.CylinderGeometry(1.88, 1.02, 1.94, 10, 1, !0),
          0,
          0,
          -3.78,
          1,
          1,
          1,
          1582386,
          qp,
          half,
        ));
      for (let A = 0; A < 10; A++)
        groupAt(0, 0, 0, 0, 0, ((A + 0.5) * tau) / 10, () =>
          boxPart(0, 1.5, -3.78, 0.11, 0.12, 2.18, 13947337, At, -0.415),
        );
      (ur(-4.74, 1.05, 0.14, 13947337, 10, 0),
        addInstance(
          new THREE.CircleGeometry(1.01, 32),
          0,
          0,
          -4.73,
          1,
          1,
          1,
          1319472,
          qp,
          0,
          P,
        ));
    }),
    groupAt(8.75, 1.38, -4.85, 0, -61 * ys, 0, () => {
      addInstance(
        new THREE.CylinderGeometry(2.2, 2.2, 8.2, 40, 1, !0),
        0,
        0,
        0,
        1,
        1,
        1,
        i,
        s,
        half,
      );
      for (let A = -4; A <= 4; A++)
        ur(A * 0.88, 2.23, 0.055, 12105133, 36, 0, 0.035);
    }));
  for (let { geo: A, mat: c, items: l } of batches.values()) {
    let f = new THREE.InstancedMesh(A, c, l.length);
    (l.forEach(([h, u], d) => {
      (f.setMatrixAt(d, h), f.setColorAt(d, u));
    }),
      (f.material = c.clone()),
      kc.push(f),
      (f.material.userData.falconCockpit = !0),
      (f.material.onBeforeCompile = (h) => {
        ((h.vertexShader =
          `varying vec3 exteriorPoint;
` +
          h.vertexShader.replace(
            "#include <project_vertex>",
            `#include <project_vertex>
exteriorPoint=(instanceMatrix*vec4(transformed,1.)).xyz;`,
          )),
          (h.fragmentShader =
            `varying vec3 exteriorPoint;
` +
            h.fragmentShader.replace(
              "#include <clipping_planes_fragment>",
              `#include <clipping_planes_fragment>
 vec3 p=exteriorPoint;
 if(length(p.xz)<9.6&&p.y>-.12&&p.y<2.75)discard;
 // v2.20: also clear the angled Cockpit access corridor (COCKPIT arch to the elbow)
 // and the passage/cockpit beyond it; these lie outside radius 9.6.
 if(p.x>4.6&&p.x<12.3&&abs(p.z+p.x*0.554)<1.42&&p.y>-.12&&p.y<2.75)discard;
 if(p.x>9.15&&p.x<12.85&&p.z<-5.2&&p.z>-12.2&&p.y>-.2&&p.y<3.3)discard;`,
            )));
      }),
      scene.add(f));
  }
  (batches.clear(),
    kc.forEach((A) =>
      Eb(A.material, A.material.userData.falconCockpit ? "cockpit" : "hull"),
    ));
  let r = new THREE.DirectionalLight(16774374, 2.9);
  (r.position.set(16, 20, -14), scene.add(r));
  let o = new THREE.DirectionalLight(10271999, 0.55);
  (o.position.set(-8, 3, 6), scene.add(o));
  let a = new THREE.DirectionalLight(14674175, 0.7);
  (a.position.set(-10, 8, 16), scene.add(a), exteriorLights.push(r, o, a));
}
var exteriorLights = [];
{
  let i = [
    [
      "flat",
      [
        [0.903, 3.259],
        [1.524, 5.025],
        [1.55, 5.017],
        [1.013, 3.26],
        [1.075, 3.239],
        [1.068, 3.215],
      ],
    ],
    [
      "flat",
      [
        [-3.333, 0.745],
        [-3.309, 0.835],
        [-3.296, 0.834],
        [-3.337, -0.863],
        [-3.365, -0.863],
        [-3.365, 0.568],
      ],
    ],
    [
      "flat",
      [
        [1.325, -3.144],
        [1.325, -2.363],
        [2.348, -2.475],
        [2.218, -2.596],
        [1.988, -2.777],
        [1.744, -2.936],
        [1.487, -3.075],
      ],
    ],
    [
      "solid",
      [
        [-2.543, 7.286],
        [-2.214, 6.957],
        [-1.772, 6.81],
        [-3.575, 4.695],
        [-3.591, 4.707],
        [-2.381, 6.616],
        [-2.829, 6.959],
      ],
    ],
    [
      "flat",
      [
        [5.912, 1.041],
        [5.912, 0.429],
        [5.891, 0.428],
        [5.827, 0.955],
        [5.809, 1.041],
      ],
    ],
    [
      "flat",
      [
        [5.844, -1.041],
        [5.823, -1.135],
        [5.8, -1.131],
        [5.879, -0.556],
        [5.886, -0.423],
        [5.912, -0.424],
        [5.912, -1.041],
      ],
    ],
    [
      "flat",
      [
        [1.855, -11.417],
        [1.855, -8.405],
        [1.325, -8.405],
        [1.325, -4.599],
        [1.334, -4.598],
        [1.642, -5.672],
        [2.079, -5.525],
        [2.088, -5.55],
        [1.942, -5.607],
        [1.885, -7.29],
        [1.913, -11.4],
      ],
    ],
    [
      "flat",
      [
        [-6.138, -5.501],
        [-6.134, -5.477],
        [-5.646, -5.542],
        [-5.215, -5.561],
        [-5.215, -5.704],
      ],
    ],
  ];
  for (let [e, t] of i) {
    let n = new THREE.Shape(t.map(([r, o]) => new THREE.Vector2(r, o))),
      s = new THREE.ShapeGeometry(n);
    s.rotateX(half);
    for (let r of [0.002, 2.728]) {
      let o = new THREE.Mesh(s, r < 1 ? l0 : bh);
      ((o.position.y = r), scene.add(o));
    }
    if (e === "solid") {
      let r = new THREE.ExtrudeGeometry(n, { depth: 2.73, bevelEnabled: !1 });
      (r.rotateX(half), r.translate(0, 2.73, 0));
      let o = new THREE.Mesh(r, bh);
      scene.add(o);
    }
  }
}
function Mb() {
  batches.clear();
  let i = 2829616;
  groupAt(0, 1.33, 0, 0, 0, 0, () => {
    pn.matrixWorld.scale(new Vec3(1.066, 1.339, 1.066));
    let t = (n) => 9.45 + ((-7 - n) / 13.98) * (3.18 - 9.45);
    for (let n of [-1, 1]) {
      for (let s of [-12.2, -17.4]) {
        let r = t(s) - 0.02;
        (boxPart(n * r, 0.04, s, 0.08, 0.58, 1.22, i),
          boxPart(n * (r + 0.03), 0.04, s, 0.05, 0.44, 1.02, 1382170));
      }
      boxPart(n * 2.71, 0.02, -21.18, 0.66, 0.46, 0.06, 1778480);
    }
    for (let n = 0; n < 48; n++) {
      let s = (n / 48) * tau;
      Math.sin(s) < -0.55 ||
        groupAt(0, 0, 0, 0, -s, 0, () => {
          (n % 3 === 0 && boxPart(0, 0.02, 12.88, 0.4, 0.28, 0.08, 7763054),
            n % 4 === 1 &&
              cylinderPart(0, 0.4, 12.86, 0.045, 1.35, 7302504, At, 0, half));
        });
    }
  });
  let e = [];
  for (let { geo: t, mat: n, items: s } of batches.values()) {
    let r = new THREE.InstancedMesh(t, n, s.length);
    (s.forEach(([o, a], A) => {
      (r.setMatrixAt(A, o), r.setColorAt(A, a));
    }),
      scene.add(r),
      kc.push(r),
      e.push(r));
  }
  return (batches.clear(), e);
}
Cb();
Mb();
function closeRampImmediately() {
  ((rampProgress = 1), (rampGoal = 1), setRampPose());
}
function xb() {
  ((mode = "hull"),
    closeRampImmediately(),
    label(spots.length - 1),
    document.body.classList.add("special"),
    ($("orbit").hidden = !1),
    (yaw = 0.51),
    (pitch = 0.69),
    (Kp = 56),
    (dirty = !0));
}
function hullFrame() {
  if (!dirty) return;
  ((dirty = !1),
    (pitch = THREE.MathUtils.clamp(pitch, -0.05, 1.54)),
    (Eh.aspect = cam.aspect),
    Eh.updateProjectionMatrix());
  let i = Kp / Math.min(cam.aspect, 1);
  (Eh.position.set(
    Math.sin(yaw) * Math.cos(pitch) * i,
    Math.sin(pitch) * i,
    -3 - Math.cos(yaw) * Math.cos(pitch) * i,
  ),
    Eh.lookAt(0, 0, -3),
    exteriorLights.forEach((e) => (e.visible = !0)),
    renderer.render(scene, Eh));
}
var arena = new THREE.Scene(),
  gunCam = new THREE.PerspectiveCamera(68, 1, 0.05, 420),
  zr = vb(arena),
  targets = [],
  Kh = [],
  beams = [],
  aim = new THREE.Vector2(),
  ji = 0,
  Eo = 0,
  qw = 0,
  Jh = 0,
  gA = 0,
  Qh = 0,
  aw = 0,
  boardingTime = 0,
  zw = new THREE.DirectionalLight(16773594, 3.3);
zw.position.set(-4, 6, 4);
arena.add(zw, new THREE.HemisphereLight(10932223, 5259576, 1.6));
var Om = new Map();
function part(i, e, t, n, s, r, o, a, A, c = !1) {
  let l = A + ":" + c;
  Om.has(l) ||
    Om.set(
      l,
      c
        ? new THREE.MeshBasicMaterial({ color: A })
        : new THREE.MeshStandardMaterial({
            color: A,
            metalness: 0.35,
            roughness: 0.58,
          }),
    );
  let f = new THREE.Mesh(e, Om.get(l));
  return (f.scale.set(r, o, a), f.position.set(t, n, s), i.add(f), f);
}
var vr = new THREE.Group();
// Keep the center within the downward travel of either gun station.
vr.add(makePlanet(new Vec3(-68, -24, -72), 0.43, zr));
var Po = new THREE.Group(),
  space = new THREE.Group();
arena.add(Po, space);
space.add(zr, vr);
var Hp = new THREE.SphereGeometry(1, 36, 28),
  traverse = new THREE.Vector2(),
  Rh = 0,
  Gc = 0,
  Xc = new THREE.PointLight(16738327, 0, 4);
Xc.position.set(0, 0.51, -2.18);
arena.add(Xc);
var Ow = 5593697,
  u0 = 9999758,
  Zi = new THREE.Group();
arena.add(Zi);
var Pb = new THREE.RingGeometry(1.298, 5.4, 96);
part(Zi, Pb, 0, 0, -1.88, 1, 1, 1, 1382170);
for (let [i, e, t] of [
  [0.957, 0.032, Ow],
  [1.014, 0.035, iron],
  [1.289, 0.064, u0],
  [1.371, 0.081, iron],
])
  part(Zi, new THREE.TorusGeometry(i, e, 10, 96), 0, 0, -1.878, 1, 1, 1, t);
for (let i = 0; i < 8; i++) {
  let e = new THREE.Group();
  (Zi.add(e),
    (e.rotation.z = ((i + 0.5) * tau) / 8),
    part(e, box, 0, 1.146, -1.853, 0.048, 0.359, 0.086, iron),
    part(e, box, 0, 1.238, -1.792, 0.077, 0.09, 0.062, u0));
}
for (let i = 0; i < 32; i++) {
  let e = (i * tau) / 32,
    t = new THREE.Group();
  (Zi.add(t),
    (t.rotation.z = e),
    part(
      t,
      box,
      0,
      1.501,
      -1.82,
      0.275,
      0.33,
      0.151,
      i % 6 === 1 ? $i : 3487804,
    ));
  for (let n = -1; n <= 1; n++)
    (part(t, box, 0.08 * n, 1.462, -1.729, 0.055, 0.103, 0.051, black),
      (i + n) % 3 &&
        part(
          t,
          box,
          0.08 * n,
          1.462,
          -1.699,
          0.036,
          0.064,
          0.028,
          [red, amber, wn, Dn][(i + 4 + n) % 4],
          !0,
        ));
  for (let n of [-1, 1])
    part(
      t,
      cylinder,
      n * 0.096,
      1.591,
      -1.706,
      0.02,
      0.11,
      0.02,
      steel,
    ).rotation.x = half;
}
for (let i of [-1, 1]) {
  let e = new THREE.Group();
  (Zi.add(e), e.position.set(1.614 * i, 0, -1.773), (e.rotation.y = -i * 0.35));
  for (let t = -2; t <= 2; t++) {
    part(e, box, 0, t * 0.419, 0, 0.413, 0.393, 0.083, t == 0 ? $i : Ow);
    for (let n = -2; n <= 2; n++) {
      part(e, box, 0, t * 0.419 + n * 0.064, 0.066, 0.316, 0.042, 0.042, black);
      for (let s = -2; s <= 2; s++)
        part(
          e,
          box,
          s * 0.059,
          t * 0.419 + n * 0.064,
          0.101,
          0.04,
          0.033,
          0.038,
          rand() < 0.19 ? pick([wn, red, red, amber]) : iron,
          !0,
        );
    }
  }
}
var So = new THREE.Group();
Po.add(So);
So.position.set(-0.41, 1.641, -2.91);
So.rotation.set(-0.337, -0.169, -0.06);
for (let [i, e, t, n, s, r] of [
  [1.14, 0.87, 1.74, 0, 0, steel],
  [1.238, 0.119, 1.81, -0.342, 0, iron],
  [1.116, 0.67, 1.14, 0, -1.099, u0],
  [0.811, 0.127, 1.737, -0.444, 0.056, Ow],
  [0.55, 0.058, 0.861, -0.534, 0.162, steel],
])
  part(So, box, 0, n, s, i, e, t, r);
for (let i = -4; i <= 4; i++)
  part(So, box, 0, -0.526, i * 0.162 - 0.16, 0.738, 0.052, 0.054, iron);
for (let i of [-1, 1])
  for (let e of [-1, 1]) {
    let t = new THREE.Group();
    (So.add(t), t.position.set(0.314 * i, e * 0.209, -1.364));
    for (let [r, o, a, A] of [
      [0, 0.181, 0.76, iron],
      [-0.281, 0.174, 0.37, steel],
      [-0.83, 0.087, 1.06, u0],
      [-1.33, 0.114, 0.238, iron],
      [-1.473, 0.104, 0.12, steel],
    ])
      part(t, cylinder, 0, 0, r, o, a, o, A).rotation.x = half;
    let n = part(arena, cylinder, 0, 0, 0, 0.048, 1, 0.048, 16760158, !0),
      s = part(arena, cylinder, 0, 0, 0, 0.115, 1, 0.115, 16729096, !0);
    ((s.material = s.material.clone()),
      Object.assign(s.material, {
        transparent: !0,
        opacity: 0.57,
        blending: THREE.AdditiveBlending,
        depthWrite: !1,
      }),
      (n.material = n.material.clone()),
      (n.visible = s.visible = !1),
      beams.push({
        gun: t,
        b: n,
        halo: s,
        row: e,
        life: 0,
        src: new Vec3(),
        dir: new Vec3(),
      }));
  }
function Tb() {
  let i = document.createElement("canvas");
  i.width = i.height = 128;
  let e = i.getContext("2d"),
    t = e.createRadialGradient(64, 64, 1, 64, 64, 64);
  for (let [n, s] of [
    [0, 1],
    [0.17, 0.88],
    [0.38, 0.34],
    [0.73, 0.081],
    [1, 0],
  ])
    t.addColorStop(n, "rgba(255,255,255," + s + ")");
  return (
    (e.fillStyle = t),
    e.fillRect(0, 0, 128, 128),
    new THREE.CanvasTexture(i)
  );
}
var Sb = Tb();
function Fh(i, e) {
  let t = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: Sb,
      color: e,
      depthWrite: !1,
      blending: THREE.AdditiveBlending,
    }),
  );
  return (i.add(t), (t.visible = !1), t);
}
for (let i of beams)
  ((i.flash = Fh(i.gun, 16746547)),
    (i.flash.position.z = -1.537),
    i.flash.scale.setScalar(0.884));
var Xh = Array.from({ length: 5 }, () => ({
  star: Fh(space, wn),
  cloud: Fh(space, 11196415),
  age: 2,
}));
function bb() {
  let i = new THREE.Group(),
    e = new Map(),
    t = 6318194,
    n = 4344148;
  function s(f, h, u, d, m, g, p, v, B = !1) {
    return part(i, f, h, u, d, m, g, p, v, B);
  }
  function r(f, h, u, d) {
    let m = new Vec3(...f),
      g = new Vec3(...h),
      p = m.clone().lerp(g, 0.5);
    s(
      cylinder,
      ...p.toArray(),
      u,
      m.distanceTo(g),
      u,
      d,
    ).quaternion.setFromUnitVectors(new Vec3(0, 1, 0), g.sub(m).normalize());
  }
  let o = new THREE.TorusGeometry(1, 0.074, 6, 32);
  (s(Hp, 0, 0, 0, 0.586, 0.586, 0.586, 4278099),
    s(Hp, 0, 0, 0.476, 0.352, 0.352, 0.078, 527637));
  for (let f of [0.347, 0.153]) s(o, 0, 0, 0.552, f, f, f, 10264997);
  for (let f = 0; f < 8; f++) {
    let h = ((f + 0.5) * tau) / 8;
    r(
      [0.15 * Math.cos(h), 0.15 * Math.sin(h), 0.55],
      [0.34 * Math.cos(h), 0.34 * Math.sin(h), 0.55],
      0.014,
      t,
    );
  }
  s(cylinder, 0, 0.564, 0, 0.219, 0.074, 0.219, n);
  let a = [
      [0, 1.925],
      [1.536, 1.571],
      [1.536, -1.571],
      [0, -1.925],
      [-1.536, -1.571],
      [-1.536, 1.571],
    ],
    A = new THREE.Shape(a.map(([f, h]) => new THREE.Vector2(f, h))),
    c = new THREE.ExtrudeGeometry(A, { depth: 0.048, bevelEnabled: !1 });
  for (let f of [-1, 1]) {
    let h = f * 1.39;
    s(c, h - 0.024, 0, 0, 1, 1, 1, 1382950).rotation.y = half;
    for (let u = 0; u < 6; u++) {
      let [d, m] = a[u],
        [g, p] = a[(u + 1) % 6];
      r([h, m, d], [h, p, g], 0.044, t);
      for (let v of [-1, 1])
        r([h + v * 0.031, 0, 0], [h + v * 0.031, m, d], 0.031, n);
    }
    r([f * 0.41, 0, 0], [h, 0, 0], 0.129, 2698808);
    for (let u of [-1, 1])
      r([f * 0.49, u * 0.148, 0], [h, u * 0.09, 0], 0.046, n);
    for (let [u, d] of [
      [0.613, 0.197],
      [1.204, 0.203],
      [1.381, 0.282],
      [1.476, 0.151],
    ])
      r([f * (u - 0.069), 0, 0], [f * (u + 0.069), 0, 0], d, t);
    s(Hp, f * 0.22, -0.334, 0.455, 0.029, 0.029, 0.026, red, !0);
  }
  for (let f of i.children) {
    f.updateMatrix();
    let h = f.geometry.uuid + f.material.uuid;
    (e.has(h) || e.set(h, []), e.get(h).push(f));
  }
  let l = new THREE.Group();
  for (let f of e.values()) {
    let h = new THREE.InstancedMesh(f[0].geometry, f[0].material, f.length);
    (f.forEach((u, d) => h.setMatrixAt(d, u.matrix)), l.add(h));
  }
  return l;
}
var bo = new THREE.Group();
space.add(bo);
var Y1 = bb();
for (let i = 0; i < 5; i++) {
  let e = Y1.clone();
  (bo.add(e), targets.push({ drone: e, j: i }));
}
for (let i = 0; i < 80; i++) {
  let e = part(
    space,
    box,
    0,
    0,
    0,
    0.102,
    0.087,
    0.122,
    i % 3 ? amber : wn,
    !0,
  );
  ((e.visible = !1), Kh.push(e));
}
function Ib(i) {
  let e = i.j - 2,
    t = e > 0 ? -1 : 1;
  ((i.side = t),
    (i.range = 72 + rand() * 18),
    (i.lastShot = -1 / 0),
    (i.drone.visible = !0));
  let n = e * 2.8,
    s = t * (26 + rand() * 9),
    r = new Vec3(e * 4, n, -36),
    o = new Vec3(t * (8 + rand() * 3), 4 + rand() * 3, 0);
  ((i.course = new THREE.CatmullRomCurve3(
    [
      r,
      new Vec3(e * 2 + t * 3, n * 0.63, -18),
      o,
      new Vec3(s * 0.65, 10, 15 + rand() * 5),
      new Vec3(s, 10 + e * 2, 5),
      new Vec3(s, 6 + e * 3, -31),
      new Vec3(s * 0.6, n + 4, -50),
      new Vec3(e * 4 - t * 4, n, -52),
    ],
    !0,
  )),
    (i.period = (6.25 + rand() * 1.4) / (1 + 0.07 * (gA - 1))),
    (i.waveStart = ji),
    (i.arrival = ji + (1.28 + i.j * 1.07) / (1 + 0.07 * (gA - 1))),
    (i.attack = i.arrival));
  let a = new Vec3(
    e * i.range * 0.235,
    (rand() - 0.5) * i.range * 0.48,
    -i.range,
  );
  ((i.approach = new THREE.CubicBezierCurve3(
    a,
    a
      .clone()
      .lerp(r, 0.36)
      .add(new Vec3(t * 8, e * 1.6, 0)),
    r.clone().addScaledVector(i.course.getTangentAt(0), -13),
    r,
  )),
    (i.tangent = new Vec3()),
    (i.roll = 0),
    (i.sounded = !1));
}
function Qb(i, e) {
  let t = ji - i.arrival,
    n = t < 0 ? i.approach : i.course,
    s =
      t < 0
        ? (ji - i.waveStart) / (i.arrival - i.waveStart)
        : (t / i.period) % 1;
  (n.getPointAt(s, i.drone.position), n.getTangentAt(s, i.tangent));
  let r = n.getTangentAt(t < 0 ? Math.min(1, s + 0.035) : (s + 0.035) % 1),
    o = i.tangent.z * r.x - i.tangent.x * r.z;
  ((i.roll = -Math.atan(o * 2.4)),
    W1(i, i.drone, i.tangent, Ww),
    i.drone.position.z < -28 && (i.sounded = !1),
    !i.sounded &&
      i.drone.position.z >= -22 &&
      i.drone.position.z < 0 &&
      i.tangent.z > 0 &&
      e &&
      (Ob(i), (i.sounded = !0)));
}
function W1(i, e, t, n) {
  (mA.lookAt(t, Ww, jh),
    e.quaternion.setFromRotationMatrix(mA),
    e.rotateZ(i.roll),
    Ub(i, e, n));
}
var initialized = !1,
  hull = 100,
  impact = 0,
  outcome = "",
  jc = targets.map(() => {
    let i = new THREE.Group();
    for (let e of [-1, 1])
      (part(i, cylinder, 0.22 * e, 0, 0, 0.028, 1.16, 0.028, 3342168, !0),
        part(i, cylinder, 0.22 * e, 0, 0, 0.015, 1.19, 0.015, 14548957, !0));
    return (
      bo.add(i),
      (i.visible = !1),
      { pair: i, from: new Vec3(), to: new Vec3(), age: 0 }
    );
  }),
  attackDelay = 90 + Math.random() * 150,
  _w = 4,
  totalTies = _w * targets.length;
function launchWave(i) {
  ((gA = i), (Qh = 0));
  for (let e of targets) Ib(e);
  gA > 1 && tone(390, 820, 0.065, 0.42, "triangle");
}
function advanceBattle(i) {
  if (sortie) {
    stepMission(i);
    return;
  }
  if (
    (!initialized &&
      !driveFault &&
      !mode &&
      !onGround &&
      deckAt(cam.position.x, cam.position.z) === 0 &&
      (boardingTime += i) >= attackDelay &&
      startRound(),
    impact > 0 && ((impact = Math.max(0, impact - i)), (dirty = !0)),
    initialized && !outcome)
  ) {
    ((ji += i), (Jh -= i), Qh && ji >= Qh && launchWave(gA + 1));
    let t =
      !mode && cam.position.z < -7.8 && Math.abs(cam.position.x - Ws) < 1.5;
    for (let n of targets) n.drone.visible && Qb(n, mode === "gun" || t);
    (Hb(i),
      Vb(t),
      !outcome &&
        mode !== "gun" &&
        ji >= aw &&
        ((aw = ji + 3.2),
        tone(390, 715, 0.081, 0.52, "triangle"),
        tone(715, 390, 0.078, 0.51, "triangle", 0.42)));
  }
  mode && (viewportFlight.visible = !1);
  let e = initialized && !outcome && mode !== "gun";
  (($("warning").hidden = !e),
    ($("beacon").style.display = e ? "" : "none"),
    e &&
      (($("damage").textContent = hull + "% HULL \xB7 WAVE " + gA + "/" + _w),
      ($("orders").textContent =
        mode === "ride"
          ? "Man the turret"
          : mode === "hull"
            ? "Board the Falcon"
            : nearLadder()
              ? "E \u2191  /  Q \u2193  \xB7  Climb"
              : "Run to gun well \xB7 Shift + W")),
    ($("hit").style.opacity = impact * 1.68));
}
var Ww = new Vec3(),
  $E = new Vec3(0, -0.15, 3.72),
  mA = new THREE.Matrix4(),
  e1 = new THREE.Quaternion(),
  jh = new Vec3(0, 1, 0);
function Ub(i, e, t) {
  let n = smooth(1 - (i.attack - ji) / 0.72),
    s = 1 - smooth((ji - i.lastShot - 0.32) / 0.55),
    r = Math.max(n, s);
  r &&
    (mA.lookAt(t, e.position, jh),
    e1.setFromRotationMatrix(mA),
    e.quaternion.slerp(e1, r));
}
function J1(i, e, t, n, s) {
  (t.set(0, -0.334, 0.455).applyQuaternion(i.quaternion).add(i.position),
    n.copy(s));
  let r = s.clone().sub(t).normalize();
  (e.quaternion.setFromRotationMatrix(mA.lookAt(s, t, jh)),
    e.rotateX(half),
    t.addScaledVector(r, 0.59));
}
var viewportFlight = new THREE.Group();
scene.add(viewportFlight);
viewportFlight.position.set(Ws, 1.84, qr - 3.1);
viewportFlight.visible = !1;
var Lb = targets.map((i) => {
  let e = i.drone.clone(),
    t = jc[i.j].pair.clone();
  for (let n of e.children)
    n.material.isMeshStandardMaterial &&
      ((n.material = n.material.clone()),
      n.material.emissive.copy(n.material.color).multiplyScalar(0.55));
  return (
    t.scale.set(1, 1, 1),
    viewportFlight.add(e, t),
    { ship: e, bolt: t, origin: new Vec3(), destination: new Vec3() }
  );
});
function Vb(i) {
  if (
    ((viewportFlight.visible || i) && (dirty = !0),
    (viewportFlight.visible = i && !outcome),
    !!viewportFlight.visible)
  )
    for (let e of targets) {
      let { ship: t, bolt: n, origin: s, destination: r } = Lb[e.j],
        o = jc[e.j];
      t.visible = e.drone.visible;
      let a = e.drone.position;
      t.position.set(a.x * 0.83, 3.4 + a.y * 0.54, a.z * 0.85);
      let A = e.tangent;
      (W1(e, t, new Vec3(A.x * 0.83, A.y * 0.54, A.z * 0.85), $E),
        o.pair.visible && (!n.visible || o.age === 0) && J1(t, n, s, r, $E),
        (n.visible = o.pair.visible),
        n.visible && n.position.lerpVectors(s, r, o.age / 0.925));
    }
}
function X1(i) {
  ((outcome = i ? "Squadron destroyed" : "Falcon destroyed"), quietPasses());
  for (let e of jc) e.pair.visible = !1;
  ((Bi = !1),
    ($("result").hidden = !1),
    ($("summary").textContent = outcome),
    ($("report").textContent =
      Eo +
      " / " +
      totalTies +
      " destroyed \xB7 " +
      hull +
      "% hull \xB7 " +
      Math.round((Eo / Math.max(qw, 1)) * 100) +
      "% accuracy"),
    i || Zh(!0));
}
function Hb(i) {
  for (let e of targets) {
    let t = jc[e.j];
    if (
      (e.drone.visible &&
        ji >= e.attack &&
        ((e.attack += e.period),
        (t.age = 0),
        (e.lastShot = ji),
        J1(e.drone, t.pair, t.from, t.to, Ww),
        (t.pair.visible = !0),
        lC(e.drone.position, 0.26)),
      !!t.pair.visible &&
        (e.lastShot !== ji && (t.age += i),
        t.pair.position.lerpVectors(t.from, t.to, t.age / 0.925),
        !(t.age < 0.925) &&
          ((t.pair.visible = !1),
          (hull = Math.max(0, hull - 3)),
          (impact = 0.46),
          sample("blast", 0.38, 0.64),
          (dirty = !0),
          tone(164, 28, 0.32, 0.48, "triangle"),
          tone(87, 31, 0.13, 0.32, "sawtooth"),
          !hull)))
    ) {
      X1(!1);
      return;
    }
  }
}
function enterGun(i) {
  $("reticle").classList.remove("locked");
  (gunCam.position.set(0, 0, 0),
    gunCam.rotation.set(0, 0, 0),
    (gunCam.fov = 68),
    traverse.set(0, 0),
    label(i),
    (mode = "gun"),
    document.body.classList.add("special", "gun"),
    ($("game").hidden = !1),
    ($("station").textContent = spots[i][0].toUpperCase()),
    ($("switchGun").textContent =
      i == 7 ? "\u2193 Lower turret" : "\u2191 Upper turret"),
    (vr.rotation.z = zr.rotation.z = i == 7 ? 0 : P),
    aim.set(0, 0),
    Kw(spin),
    !jump && (!initialized || outcome) && startRound(),
    ($("result").hidden = !!jump || !outcome));
}
function startRound() {
  if (sortie) {
    launchMission();
    return;
  }
  ((initialized = !0), (hull = 100), (impact = 0), (outcome = ""));
  for (let i of jc) i.pair.visible = !1;
  (quietPasses(), traverse.set(0, 0), aim.set(0, 0), (Rh = -1), (Gc = 0));
  for (let i of Xh) i.age = 2;
  ((aw = 0),
    (Mo = !1),
    (Bi = !1),
    (ji = Eo = qw = Jh = 0),
    launchWave(1),
    ($("result").hidden = !0));
  for (let i of Kh) i.visible = !1;
  for (let i of beams)
    ((i.life = 0), (i.flash.visible = i.b.visible = i.halo.visible = !1));
}
var Gb = 1.3,
  t1 = 2,
  j1 = -0.35,
  Z1 = 1.35,
  _m = 0.72,
  _c = {};
function d0() {
  return !!sortie && sortie.ship === "falcon" && mode === "gun";
}
function $1() {
  return { yaw: 0, pitch: 0, tYaw: 0, tPitch: 0, cx: null, cy: null, nx: 0 };
}
var spin = $1();
function Kw(i) {
  ((i.yaw = i.pitch = i.tYaw = i.tPitch = 0), (i.cx = i.cy = null), (i.nx = 0));
}
function Jp(i) {
  return THREE.MathUtils.clamp(i, j1, Z1);
}
function Aw(i, e, t) {
  return (Math.tan((gunCam.fov * P) / 360) * Math.min(1.56, t)) / (i * e);
}
function eC() {
  return Math.tan((gunCam.fov * P) / 360) / (innerHeight * 0.45);
}
function Nb(i) {
  return i >= 0 ? i * Z1 : i * -j1;
}
function tC(i, e) {
  return (_c[e] ? 1 : 0) - (_c[i] ? 1 : 0);
}
function updateSpin(i, e, t, n) {
  if (e > 0) {
    let r = t * t1;
    if (n !== null && Math.abs(n) > _m) {
      let o = Math.min(1, (Math.abs(n) - _m) / (1 - _m));
      r += Math.sign(n) * t1 * 1.25 * o;
    }
    i.tYaw += r * e;
  }
  i.tPitch = Jp(i.tPitch);
  let s = 1 - Math.exp(-14 * Math.max(0.001, Math.min(0.12, e || 0.016)));
  ((i.yaw += (i.tYaw - i.yaw) * s), (i.pitch += (i.tPitch - i.pitch) * s));
}
function applySpin(i) {
  space.rotation.set(-i.pitch, i.yaw, 0, "XYZ");
}
function qb() {
  return tC("arrowleft", "arrowright");
}
function sC() {
  return sortie && sortie.ship === "falcon" ? Gb : 1;
}
function rC(i) {
  let e = sC();
  aim.set(
    ((2 * i.clientX) / innerWidth - 1) * e,
    (1 - (2 * i.clientY) / innerHeight) * e,
  );
}
function fireTurret() {
  if (sortie) {
    fireMission();
    return;
  }
  ((Jh = 0.162), qw++, (Rh *= -1));
  let i = new Vec3(0, 0, -1).applyQuaternion(space.quaternion.clone().invert()),
    e = null,
    t = 1 / 0;
  for (let n of targets) {
    if (!n.drone.visible) continue;
    let s = i.dot(n.drone.position);
    if (s <= 0) continue;
    let r = i.clone().multiplyScalar(s).distanceTo(n.drone.position);
    r < 1.08 && r < t && ((t = r), (e = n));
  }
  (So.updateWorldMatrix(!0, !0), (Gc = 0.076));
  for (let n of beams)
    n.row === Rh &&
      (n.gun.localToWorld(n.src.set(0, 0, -1.537)),
      n.dir
        .set(0, 0, e ? -e.drone.position.length() : -37)
        .sub(n.src)
        .normalize(),
      (n.life = 0.209));
  if (e) {
    Eo++;
    let n = e.drone.position,
      s = Xh[Eo % 5];
    (s.star.position.copy(n),
      s.cloud.position.copy(n),
      (s.age = -0.045),
      (e.drone.visible = !1),
      Eo === totalTies
        ? X1(!0)
        : Eo % targets.length === 0 && (Qh = ji + 1.85));
    for (let r = 0; r < 20; r++) {
      let o = Kh[(Eo % 4) * 20 + r];
      ((o.visible = !0),
        o.position.copy(n),
        (o.vel = new Vec3().randomDirection().multiplyScalar(2 + rand() * 10)),
        (o.life = 0.34 + rand() * 0.544),
        o.scale.set(0.049, 0.047, 0.265),
        o.lookAt(n.clone().add(o.vel)));
    }
  }
  (playTurretShot(), e && Zh(!0, !0, p0()));
}
var n1 = null;
function oC(i) {
  if (((i = !!i), n1 !== i)) {
    n1 = i;
    for (let e of beams)
      (e.b.material.color.setHex(i ? 16773258 : 16760158),
        e.halo.material.color.setHex(i ? 16768290 : 16729096),
        e.flash.material.color.setHex(i ? 16771149 : 16746547));
    Xc.color.setHex(i ? 16771149 : 16738327);
  }
}
function i1(i) {
  ((Gc = Math.max(0, Gc - i)), (Xc.intensity = Gc * 158));
  for (let e of beams) {
    if (
      ((e.life = Math.max(0, e.life - i)),
      (e.gun.position.z = -1.364 + Math.max(0, e.life - 0.097) * 1.24),
      (e.flash.visible = e.life > 0.145),
      (e.b.visible = e.halo.visible = e.life > 0),
      !e.life)
    )
      continue;
    let t = 0.209 - e.life,
      n = Math.max(0, t * 475 - 4.7),
      s = t * 475 + 0.71 - n;
    (e.b.position.copy(e.src).addScaledVector(e.dir, n + s / 2),
      (e.b.scale.y = s),
      e.b.quaternion.setFromUnitVectors(new Vec3(0, 1, 0), e.dir),
      e.halo.position.copy(e.b.position),
      e.halo.quaternion.copy(e.b.quaternion),
      (e.halo.scale.y = s));
  }
  for (let e of Xh) {
    e.age += i;
    let t = e.age;
    ((e.star.visible = t >= 0 && t < 0.53),
      (e.cloud.visible = t >= 0 && t < 1.19),
      e.cloud.visible &&
        (e.star.scale.setScalar(4 + Math.min(0.24, t) * 20),
        (e.star.material.opacity = Math.max(0, 1 - t * 1.89)),
        e.cloud.scale.setScalar(2 + Math.sqrt(t) * 10),
        (e.cloud.material.opacity = Math.max(0, 1 - t * 0.84))));
  }
}
var yh = new Set();
function quietPasses() {
  for (let i of yh) i.disconnect();
  yh.clear();
}
function Ob(i) {
  if (!fx || muted || yh.size >= 2) return;
  let e = fx.currentTime,
    t = fx.createStereoPanner(),
    n = fx.createGain(),
    s = fx.createBiquadFilter();
  ((s.type = "bandpass"),
    (s.Q.value = 2.45),
    s.frequency.setValueAtTime(512, e),
    s.frequency.exponentialRampToValueAtTime(1460, e + 0.59),
    s.frequency.exponentialRampToValueAtTime(294, e + 1.53));
  let r = i.side;
  (t.pan.setValueAtTime(-0.89 * r, e),
    t.pan.linearRampToValueAtTime(r * 0.932, e + 1.43),
    n.gain.setValueAtTime(1e-4, e),
    n.gain.exponentialRampToValueAtTime(0.127, e + 0.469),
    n.gain.exponentialRampToValueAtTime(0.059, e + 0.88),
    n.gain.exponentialRampToValueAtTime(1e-4, e + 1.62),
    s.connect(n).connect(t).connect(vi),
    yh.add(t));
  for (let o of [105, 149, 222, 309]) {
    let a = fx.createOscillator(),
      A = fx.createOscillator(),
      c = fx.createGain();
    ((a.type = "sawtooth"),
      (A.frequency.value = 24 + rand() * 16),
      (c.gain.value = o * 0.135),
      A.connect(c).connect(a.frequency),
      a.frequency.setValueAtTime(o, e),
      a.frequency.exponentialRampToValueAtTime(o * 1.7, e + 0.49),
      a.frequency.exponentialRampToValueAtTime(o * 0.64, e + 1.57),
      a.connect(s),
      A.start(e),
      a.start(e),
      a.stop(e + 1.63),
      A.stop(e + 1.64),
      (a.onended = () => yh.delete(t)));
  }
}
var fx = null,
  muted = !1,
  la;
function _r() {
  if (!(muted || !window.AudioContext)) {
    if (!fx) {
      ((fx = new AudioContext()), (vi = fx.createGain()));
      let i = fx.createDynamicsCompressor();
      ((i.threshold.value = -12),
        (i.knee.value = 6),
        (i.ratio.value = 8),
        (i.attack.value = 0.002),
        (i.release.value = 0.18),
        vi.connect(i).connect(fx.destination),
        (Mh = fx.createGain()),
        (Mh.gain.value = 0),
        Mh.connect(vi));
      for (let t of [43, 44.1, 65, 87.7, 130.5, 175.2]) {
        let n = fx.createOscillator();
        ((n.frequency.value = t), n.connect(Mh), n.start());
      }
      la = fx.createBuffer(1, fx.sampleRate, fx.sampleRate);
      let e = la.getChannelData(0);
      for (let t = 0; t < e.length; t++) e[t] = Math.random() * 2 - 1;
    }
    (dC().catch(() => {}),
      mC().catch(() => {}),
      fx.state === "suspended" && fx.resume());
  }
}
var vi,
  Mh,
  Ym = 0.29,
  s1 = 1.4;
window.addEventListener("pointerdown", _r, !0);
window.addEventListener("keydown", _r, !0);
function aC() {
  vi &&
    vi.gain.setTargetAtTime(
      muted || document.hidden ? 0 : 1,
      fx.currentTime,
      0.018,
    );
}
document.addEventListener("visibilitychange", aC);
$("sound").onclick = $("fx").onclick = () => {
  ((muted = !muted),
    muted ? quietPasses() : _r(),
    aC(),
    ($("fx").textContent = muted ? "Sound off" : "Sound on"),
    $("sound").setAttribute("aria-pressed", !muted),
    $("waves").setAttribute(
      "d",
      muted ? "m16 10 5 5m0-5-5 5" : "M16 8q4 4 0 8M19 5q7 7 0 14",
    ));
};
function shipAudio(i) {
  if (!fx || muted || document.hidden) return;
  let e =
    mode === "hull"
      ? 0
      : mode
        ? 0.009
        : onGround
          ? 0.005
          : 0.018 + 0.012 * THREE.MathUtils.clamp(cam.position.z / 9, 0, 1);
  if (
    (e !== r1 && (Mh.gain.setTargetAtTime(e, fx.currentTime, 0.24), (r1 = e)),
    mode || onGround || !$("chart").hidden)
  )
    return;
  let t = Math.min(...P1.map((r) => r.distanceTo(cam.position)));
  if (t > 2.35 || (s1 -= i) > 0) return;
  s1 = 2 + Math.random() * 5;
  let n = 640 + Math.random() * 510,
    s = 0.033 * (1 - t / 2.8);
  (tone(n, n, s, 0.134, "sine"),
    Math.random() < 0.58 && tone(n * 1.32, n * 1.32, s, 0.102, "sine", 0.151));
}
var r1;
function AC(i) {
  ((Ym += i), Ym >= 0.73 && ((Ym -= 0.73), cC(!1)));
}
function cC(i) {
  if (!fx || muted) return;
  let e = (i ? 336 : 131) * (Math.random() * 0.16 + 0.92);
  (tone(e, i ? 207 : 49, 0.106, 0.157, "triangle"),
    tone(i ? 865 : 343, i ? 716 : 222, 0.021, 0.119, "sine", 0.017));
  let t = fx.currentTime,
    n = fx.createBufferSource(),
    s = fx.createBiquadFilter(),
    r = fx.createGain();
  ((n.buffer = la),
    (s.type = "bandpass"),
    (s.frequency.value = i ? 1730 : 750),
    r.gain.setValueAtTime(0.106, t),
    r.gain.exponentialRampToValueAtTime(1e-4, t + 0.132),
    n.connect(s).connect(r).connect(vi),
    n.start(t, Math.random() * 0.7, 0.14));
}
var fa = null;
function tone(i, e, t, n, s, r = 0) {
  if (!fx || muted) return;
  let o = fx.currentTime,
    a = fx.createOscillator(),
    A = fx.createGain(),
    c = o + r;
  return (
    (a.type = s),
    a.frequency.setValueAtTime(i, c),
    a.frequency.exponentialRampToValueAtTime(e, c + n),
    A.gain.setValueAtTime(1e-4, c),
    A.gain.exponentialRampToValueAtTime(t, c + 0.006),
    A.gain.exponentialRampToValueAtTime(1e-4, c + n),
    a.connect(A).connect(fa || vi),
    a.start(c),
    a.stop(c + n),
    a
  );
}
var Wm = new Map();
function sample(i, e, t, n = 0, s = 0) {
  if (!fx || muted) return;
  if (!Wm.has(i)) {
    let a = new Int16Array(
        Uint8Array.from(atob(effects[i]), (c) => c.charCodeAt(0)).buffer,
      ),
      A = fx.createBuffer(1, a.length, 24e3);
    (A.getChannelData(0).set(Float32Array.from(a, (c) => c / 32768)),
      Wm.set(i, A));
  }
  let r = fx.createBufferSource(),
    o = fx.createGain();
  if (
    ((r.buffer = Wm.get(i)),
    (r.playbackRate.value = t),
    (o.gain.value = e),
    s && fx.createStereoPanner)
  ) {
    let a = fx.createStereoPanner();
    ((a.pan.value = Math.max(-1, Math.min(1, s))),
      r
        .connect(o)
        .connect(a)
        .connect(fa || vi));
  } else r.connect(o).connect(fa || vi);
  r.start(fx.currentTime + n);
}
function lC(i, e = 0.28) {
  let t = sortie ? ha() : new Vec3(),
    n = i.distanceTo(t),
    s = e * Math.max(0.08, Math.min(1, 28 / (n + 12))),
    r = Math.max(-0.9, Math.min(0.9, (i.x - t.x) / 55));
  sample("tieLaser", s, 0.96 + Math.random() * 0.08, 0, r);
}
var fC = { heavyTwin: 0.52, ionBolt: 0.57 },
  hC = new Map(),
  uC = () => 30 + Math.floor(Math.random() * 21),
  bp = null,
  Km = null,
  Jm = 0,
  o1 = uC();
function dC() {
  if (!fx) return Promise.resolve();
  if (!bp) {
    let i = fx;
    bp = Promise.all(
      Object.keys(fC).map(async (e) => {
        let t = Uint8Array.from(atob(effects[e].split(",")[1]), (s) =>
            s.charCodeAt(0),
          ),
          n = await new Promise((s, r) => {
            let o = i.decodeAudioData(t.buffer, s, r);
            o && o.catch && o.catch(r);
          });
        hC.set(e, n);
      }),
    ).catch((e) => {
      throw ((bp = null), e);
    });
  }
  return bp;
}
function Yb() {
  if (!Km) {
    let i = fx.createGain(),
      e = fx.createWaveShaper();
    i.gain.value = 0.25;
    let t = new Float32Array(4097);
    for (let n = 0; n < t.length; n++) {
      let s = ((n / (t.length - 1)) * 2 - 1) * 4,
        r = Math.abs(s),
        o = r <= 0.6 ? r : 0.6 + 0.25 * Math.tanh((r - 0.6) / 0.25);
      t[n] = Math.sign(s) * o;
    }
    ((e.curve = t), i.connect(e).connect(vi), (Km = i));
  }
  return Km;
}
function pC(i) {
  if (!fx || muted) return;
  let e = hC.get(i);
  if (!e) {
    let s = performance.now();
    dC()
      .then(() => {
        performance.now() - s < 150 && pC(i);
      })
      .catch(() => {});
    return;
  }
  let t = fx.createBufferSource(),
    n = fx.createGain();
  ((t.buffer = e),
    (t.playbackRate.value = 1),
    (n.gain.value = fC[i]),
    t.connect(n).connect(Yb()),
    (t.onended = () => {
      (t.disconnect(), n.disconnect());
    }),
    t.start(fx.currentTime));
}
function playTurretShot() {
  Jm++;
  let i = "heavyTwin";
  (Jm >= o1 && ((i = "ionBolt"), (Jm = 0), (o1 = uC())), pC(i));
}
var Xp = { tieShatter: 1.04, tieReactor: 0.96 },
  cw = ["blast", ...Object.keys(Xp)],
  gC = new Map(),
  Ip = null,
  Qp = null;
function mC() {
  if (!fx) return Promise.resolve();
  if (!Ip) {
    let i = fx;
    Ip = Promise.all(
      Object.keys(Xp).map(async (e) => {
        let t = Uint8Array.from(atob(effects[e].split(",")[1]), (s) =>
            s.charCodeAt(0),
          ),
          n = await new Promise((s, r) => {
            let o = i.decodeAudioData(t.buffer, s, r);
            o && o.catch && o.catch(r);
          });
        gC.set(e, n);
      }),
    ).catch((e) => {
      throw ((Ip = null), e);
    });
  }
  return Ip;
}
function p0() {
  return cw[Math.floor(Math.random() * cw.length)];
}
function a1(i) {
  return cw.includes(i) ? i : p0();
}
function Xw() {
  if (!Qp || Qp.context !== fx) {
    let i = fx.createGain(),
      e = fx.createWaveShaper();
    i.gain.value = 0.25;
    let t = new Float32Array(4097);
    for (let n = 0; n < t.length; n++) {
      let s = ((n / (t.length - 1)) * 2 - 1) * 4,
        r = Math.abs(s),
        o = r <= 0.8 ? r : 0.8 + 0.15 * Math.tanh((r - 0.8) / 0.15);
      t[n] = Math.sign(s) * o;
    }
    ((e.curve = t), i.connect(e).connect(vi), (Qp = i));
  }
  return Qp;
}
function wC(i, e, t = 0) {
  if (!fx || muted) return !0;
  if (!Object.prototype.hasOwnProperty.call(Xp, i)) return !1;
  let n = gC.get(i);
  if (!n) return (mC().catch(() => {}), !1);
  let s = fx.createBufferSource(),
    r = fx.createGain();
  return (
    (s.buffer = n),
    (s.playbackRate.value = 1),
    (r.gain.value = e * Xp[i]),
    s.connect(r).connect(Xw()),
    (s.onended = () => {
      (s.disconnect(), r.disconnect());
    }),
    s.start(fx.currentTime + t),
    !0
  );
}
function vC(i, e, t = p0()) {
  if (!(!fx || muted) && !wC(t, i)) {
    fa = Xw();
    try {
      sample("blast", i, e);
    } finally {
      fa = null;
    }
  }
}
function Zh(i, e = !1, t = null) {
  if (!fx || muted) return;
  let n = fx.currentTime;
  if (
    (e ||
      (sample("laser", 0.65, 0.97 + Math.random() * 0.06),
      tone(236, 52, 0.087, 0.153, "triangle", 0.017)),
    !!i)
  ) {
    if (!t) {
      A1(n);
      return;
    }
    if (!wC(t, 0.82, 0.042)) {
      fa = Xw();
      try {
        A1(n);
      } finally {
        fa = null;
      }
    }
  }
}
function A1(i) {
  (sample("blast", 0.82, 0.79 + Math.random() * 0.12, 0.042),
    tone(147, 32, 0.28, 0.74, "sine", 0.047));
  let e = fx.createBufferSource(),
    t = fx.createBiquadFilter(),
    n = fx.createGain();
  ((e.buffer = la),
    (t.type = "lowpass"),
    t.frequency.setValueAtTime(4100, i + 0.064),
    t.frequency.exponentialRampToValueAtTime(85, i + 0.834),
    n.gain.setValueAtTime(0.126, i + 0.06),
    n.gain.exponentialRampToValueAtTime(0.001, i + 0.879),
    e
      .connect(t)
      .connect(n)
      .connect(fa || vi),
    e.start(i + 0.06));
}
function gunFrame(i) {
  (i0(), (gunCam.aspect = cam.aspect), gunCam.updateProjectionMatrix());
  let e = Math.max(0.001, Math.min(0.12, i));
  if (jump && !sortie) {
    ((bo.visible = !1),
      ($("score").textContent = "HYPERSPACE"),
      ($("time").textContent = "STANDBY"),
      ($("hp").textContent = hull + "%"),
      ($("health").style.width = hull + "%"),
      (Mo = Bi = !1),
      (Zi.scale.x = Po.scale.x = Math.min(1, cam.aspect * 0.74)),
      renderer.render(arena, gunCam));
    return;
  }
  outcome && (i = 0);
  let t = Math.tan((gunCam.fov * P) / 360),
    n = 1 - Math.exp(-14 * e);
  if (d0()) {
    let s = !sortie.over && !combatPaused && !boardMode,
      r = document.pointerLockElement === canvas,
      o = s && !r && spin.cx !== null ? spin.nx : null;
    (updateSpin(spin, s ? e : 0, s ? qb() : 0, o), applySpin(spin));
  } else
    (traverse.lerp(aim, n),
      space.rotation.set(
        -Math.atan(traverse.y * t),
        Math.atan(traverse.x * t * Math.min(1.56, gunCam.aspect)),
        0,
        "XYZ",
      ));
  (applyShipAttitude(),
    sightCue($("reticle"), index),
    (Zi.scale.x = Math.min(1, gunCam.aspect * 0.74)),
    (Po.scale.x = Zi.scale.x),
    (zr.rotation.y += i * 0.033),
    i1(e));
  for (let s of Kh)
    s.visible &&
      (s.position.addScaledVector(s.vel, i),
      (s.life -= i),
      (s.visible = s.life > 0),
      (s.rotation.x += i * 7));
  ((Bi || Mo) &&
    (sortie ? !sortie.over : Jh <= 0 && !outcome) &&
    (fireTurret(), i1(0)),
    (Mo = !1),
    gunCam.position.set(
      0.054 * impact * Math.sin(impact * 91),
      0.061 * impact * Math.cos(impact * 80),
      0,
    ),
    ($("hp").textContent = hull + "%"),
    ($("health").style.width = hull + "%"),
    ($("health").style.background =
      hull <= 30 ? "#ff4933" : hull <= 60 ? "#ffab45" : "#79e8cf"),
    sortie || ($("score").textContent = totalTies - Eo + " LEFT"),
    sortie ||
      ($("time").textContent = outcome
        ? hull
          ? "CLEAR"
          : "LOST"
        : Qh
          ? "INCOMING"
          : "WAVE " + gA + "/" + _w),
    renderer.render(arena, gunCam));
}
var Hi = new THREE.Group(),
  Li = new THREE.Group(),
  Nc = new THREE.Group();
arena.add(Hi);
Hi.add(Li, Nc);
var jw = At.clone();
jw.color.setHex(11776941);
jw.side = THREE.BackSide;
var Zw = new THREE.Mesh(
  new THREE.CylinderGeometry(0.755, 0.755, 3.44, 48, 1, !0),
  jw,
);
Zw.rotation.x = half;
Zw.position.z = 3.69;
Hi.add(Zw);
var Wb = new THREE.TorusGeometry(0.736, 0.044, 8, 48);
for (let i = 0; i <= 10; i++) {
  let e = 2.024 + i * 0.331;
  (part(Hi, Wb, 0, 0, e, 1, 1, 1, i % 3 ? steel : iron),
    (part(Nc, cylinder, 0, 0.529, e, 0.028, 0.656, 0.028, steel).rotation.z =
      half),
    (part(Nc, cylinder, 0, 0.529, e, 0.036, 0.408, 0.036, black).rotation.z =
      half));
  for (let t of [-1, 1])
    ((part(
      Nc,
      cylinder,
      t * 0.322,
      0.529,
      e,
      0.048,
      0.092,
      0.048,
      $i,
    ).rotation.x = half),
      part(
        Hi,
        box,
        t * 0.724,
        0,
        e + 0.13,
        0.029,
        0.098,
        0.23,
        i % 2 ? wn : Dn,
        !0,
      ));
}
for (let i of [-1, 1])
  part(
    Nc,
    cylinder,
    0.322 * i,
    0.529,
    3.67,
    0.035,
    3.45,
    0.035,
    iron,
  ).rotation.x = half;
var Kb = part(Hi, cylinder, 0, 0, 5.35, 0.748, 0.055, 0.748, iron);
Kb.rotation.x = half;
var lw = new THREE.PointLight(16771526, 1.6, 3.7);
Hi.add(lw);
var $w = At.clone();
$w.color.setHex(5658203);
$w.side = THREE.BackSide;
var EC = new THREE.Mesh(
  new THREE.CylinderGeometry(1.67, 1.67, 3.94, 20, 1, !0),
  $w,
);
EC.rotation.x = half;
Hi.add(EC);
part(
  Hi,
  new THREE.RingGeometry(0.711, 1.708, 40),
  0,
  0,
  1.974,
  1,
  1,
  1,
  iron,
).rotation.y = P;
var Jb = new THREE.TorusGeometry(1.642, 0.064, 7, 40);
for (let i = 0; i < 4; i++) part(Hi, Jb, 0, 0, 1.83 - i * 1.035, 1, 1, 1, iron);
part(Hi, box, 0, -1.242, 0.029, 2.336, 0.115, 3.76, iron);
for (let i of [-1, 1]) {
  for (let e = -1; e <= 1; e++) {
    let t = new THREE.Group();
    (t.position.set(1.424 * i, 0.035, e * 0.938),
      (t.rotation.y = -i * half),
      Hi.add(t),
      part(t, box, 0, 0, 0, 0.86, 1.32, 0.119, e ? iron : $i));
    for (let n = -3; n <= 3; n++) {
      part(t, box, 0, n * 0.155, 0.077, 0.732, 0.132, 0.044, black);
      for (let s = -3; s <= 3; s++)
        part(
          t,
          box,
          s * 0.096,
          n * 0.155,
          0.114,
          0.054,
          0.063,
          0.037,
          (s + n) % 3 ? steel : pick([wn, red, amber]),
          (s + n) % 3 === 0,
        );
    }
  }
  for (let e = 0; e < 5; e++)
    part(
      Hi,
      box,
      i * 0.721,
      1.408,
      1.53 - e * 0.701,
      0.167,
      0.066,
      0.525,
      e == 2 ? Dn : wn,
      !0,
    );
}
var CC = 7426364;
part(Li, cylinder, 0, -0.962, 0.043, 0.249, 0.513, 0.249, iron);
part(Li, cylinder, 0, -1.14, 0.043, 0.428, 0.08, 0.428, black);
part(Li, round, 0, -0.711, 0, 0.81, 0.192, 0.841, CC);
part(Li, round, 0, -0.151, 0.376, 0.774, 1.14, 0.164, CC).rotation.x = 0.1;
part(Li, round, 0, 0.314, 0.393, 0.523, 0.304, 0.226, black);
part(Li, round, 0, -0.139, 0.481, 0.659, 0.944, 0.085, iron).rotation.x = 0.1;
for (let i = -3; i <= 3; i++)
  part(Li, box, 0, -0.121 + 0.042 * i, 0.555, 0.449, 0.016, 0.035, black);
for (let i of [-1, 1])
  (part(Li, round, 0.378 * i, -0.171, 0.366, 0.092, 1.076, 0.189, black),
    part(Li, box, 0.394 * i, -0.555, -0.063, 0.073, 0.335, 0.416, iron),
    part(Li, round, 0.391 * i, -0.39, -0.108, 0.109, 0.104, 0.658, black),
    (part(
      Li,
      cylinder,
      0.317 * i,
      -0.352,
      -0.561,
      0.047,
      0.361,
      0.047,
      iron,
    ).rotation.x = -0.321),
    part(
      Li,
      cylinder,
      0.317 * i,
      -0.195,
      -0.611,
      0.043,
      0.039,
      0.043,
      red,
      !0,
    ));
part(Li, box, 0, -0.764, -0.643, 0.18, 0.913, 0.167, iron);
part(Li, round, 0, -0.309, -0.723, 0.401, 0.191, 0.131, black);
for (let i = -2; i <= 2; i++)
  part(
    Li,
    box,
    i * 0.064,
    -0.311,
    -0.65,
    0.044,
    0.063,
    0.024,
    i % 2 ? red : amber,
    !0,
  );
Hi.visible = !1;
var pi = 0,
  qs = 0,
  fw = 7,
  lA = null,
  smooth = (i) => ((i = THREE.MathUtils.clamp(i, 0, 1)), i * i * (3 - 2 * i)),
  Xb = new THREE.CatmullRomCurve3([
    new Vec3(0.36, 0.31, 1.797),
    new Vec3(0.423, 0.18, 1.136),
    new Vec3(0.683, 0.197, 0.541),
    new Vec3(0.572, 0.085, 0.014),
    new Vec3(0.214, 0.034, -0.047),
    new Vec3(),
  ]);
function beginRide(i, e = !1) {
  (e ||
    (lA = { position: cam.position.clone(), rotation: cam.quaternion.clone() }),
    leaveMode(),
    (fw = i),
    (mode = "ride"),
    (keys = {}),
    (drag = null),
    (menu.hidden = !0),
    (pi = e ? 2 : 0),
    (qs = e ? 0 : 1),
    lA ||
      (lA = {
        position: new Vec3(0.091, 1.69, -0.105),
        rotation: new THREE.Quaternion().setFromEuler(
          new THREE.Euler(-0.211, 0, 0, "YXZ"),
        ),
      }),
    document.body.classList.add("special", "riding"),
    ($("ride").hidden = !1),
    ($("rideName").textContent = i === 7 ? "UPPER TURRET" : "LOWER TURRET"),
    ($("rideAction").hidden = !0),
    ($("return").hidden = e),
    (vr.rotation.z = zr.rotation.z = i === 7 ? 0 : P),
    (Nc.rotation.z = i === 7 ? P : 0),
    (zr.rotation.y = 0),
    space.rotation.set(0, 0, 0),
    (bo.visible = !1));
  for (let t of Xh) t.star.visible = t.cloud.visible = !1;
  for (let t of beams) t.b.visible = t.flash.visible = t.halo.visible = !1;
  Xc.intensity = 0;
}
function MC() {
  mode === "ride" && pi === 1 && qs === 1 && (qs = 2);
}
function g0() {
  ((qs = 0), ($("return").hidden = !0), ($("rideAction").hidden = !0));
}
function rideFrame(i) {
  let e = fw === 7 ? 1 : -1,
    t = pi > 1 || qs === 2 ? 1.56 : 0.414,
    n = pi;
  if (
    ((pi += Math.sign(qs - pi) * Math.min(Math.abs(qs - pi), i * t)),
    Math.floor(pi * 9) !== Math.floor(n * 9) && pi <= 1 && cC(!0),
    pi === 0 && qs === 0)
  ) {
    let A = lA;
    if ((go(6), A)) {
      cam.position.copy(A.position);
      let c = new THREE.Euler().setFromQuaternion(A.rotation, "YXZ");
      ((yaw = c.y), (pitch = c.x), moved());
    }
    return;
  }
  if (pi === 2 && qs === 2) {
    go(fw);
    return;
  }
  let s = pi === 1 && qs === 1;
  if (
    (($("rideAction").hidden = !s),
    ($("progress").textContent = s
      ? "Gunner seat"
      : qs === 2
        ? "Taking seat"
        : qs === 0
          ? "Returning to deck"
          : e > 0
            ? "Climbing up"
            : "Climbing down"),
    ($("travel").style.width = 100 * Math.min(1, pi) + "%"),
    pi < 0.376)
  ) {
    let A = smooth(pi / 0.376),
      c = new THREE.Quaternion().setFromEuler(new THREE.Euler(e * half, 0, 0));
    (cam.position.lerpVectors(
      lA.position,
      new Vec3(0, e === 1 ? 2.754 : -0.021, -1.02),
      A,
    ),
      cam.quaternion.slerpQuaternions(lA.rotation, c, A),
      (cam.fov = 68),
      cam.updateProjectionMatrix(),
      finishFrame());
    return;
  }
  let r = THREE.MathUtils.clamp((pi - 0.376) / 0.624, 0, 1),
    o = smooth(pi - 1),
    a = Math.sin(r * P) * Math.sin(10 * P * r);
  ((Hi.visible = !0),
    lw.position.set(0, -0.16, Math.max(0.822, 4.72 - r * 3.5)),
    (gunCam.aspect = cam.aspect),
    (gunCam.fov = 78 - 10 * o),
    gunCam.updateProjectionMatrix(),
    pi <= 1
      ? gunCam.position.set(
          0.36 * smooth(r) + 0.034 * a,
          0.31 * smooth(r) + 0.031 * a,
          5.147 - 3.35 * r,
        )
      : gunCam.position.copy(Xb.getPoint(o)),
    gunCam.rotation.set(
      -0.207 * smooth(r) * (1 - o),
      0.115 * smooth(r) * (1 - o) + 0.247 * Math.sin(o * P),
      0.025 * a,
      "YXZ",
    ),
    (Zi.scale.x = Po.scale.x = Math.min(1, cam.aspect * 0.74)),
    G1(arena, gunCam, [lw, zw]));
}
$("rideAction").onclick = MC;
$("return").onclick = g0;
var pilotEye = new Vec3(Ws - 0.486, 1.59, qr - 0.83),
  warpMaterial = new THREE.ShaderMaterial({
    transparent: !0,
    depthWrite: !1,
    uniforms: { clock: { value: 0 }, flightTime: { value: 0 } },
    vertexShader:
      "varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `
 varying vec2 p;uniform float clock,flightTime;
 float hash(vec2 n){return fract(sin(dot(n,vec2(91.7,311.3)))*43758.5453);}
 float noise(vec2 n){
 vec2 i=floor(n),f=fract(n);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
 }
 void main(){
 float t=clock,warp=smoothstep(.9,2.,t)*(1.-smoothstep(5.4,6.7,t));
 float tunnel=smoothstep(1.7,2.6,t)*(1.-smoothstep(5.15,5.9,t));
 vec2 q=p/5.;
 float r=max(.001,length(q)),a=atan(q.y,q.x);
 float z=log(r)-flightTime*2.7;
 vec2 v=vec2(cos(a+.7*r+flightTime*.46),sin(a+.7*r+flightTime*.46))*3.;
 float cloud=0.,amp=.52;
 for(int i=0;i<5;i++){
 cloud+=amp*noise(v+vec2(z,.5*z));
 amp*=.53;v=v*2.13+vec2(.4*z,-.32*z);
 }
 vec3 color=vec3(.001,.004,.016);
 float glow=pow(cloud,3.)*3.8;
 color+=tunnel*(vec3(.035,.29,1.)*glow+vec3(.52,.94,1.)*pow(glow,3.))*smoothstep(.01,.36,r);
 for(int i=0;i<3;i++){
 float layer=float(i),lane=(a+3.142)*61.+layer*.37;
 vec2 key=vec2(floor(lane),layer);
 float k=hash(key),speed=.19+k*.22;
 float radius=fract(hash(key+9.)+(flightTime+warp*1.2)*speed);
 float head=radius*radius*1.72+.014;
 float across=abs(fract(lane)-.5)*r;
 float trail=max(.002,head*(.014+warp*.78));
 float streak=(1.-smoothstep(.022,.195,across))*(1.-smoothstep(0.,.005,r-head))*smoothstep(head-trail,head,r);
 color+=vec3(.58,.84,1.)*streak*(.18+1.3*k)*smoothstep(.03,.19,head);
 }
 float flash=exp(-32.*pow(abs(t-2.15),2.))+exp(-22.*pow(abs(t-5.75),2.));
 color+=vec3(.52,.85,1.)*flash/(.54+r);
 gl_FragColor=vec4(color,smoothstep(0.,.8,t)*(1.-smoothstep(6.35,7.,t)));
 }`,
  }),
  Io = new THREE.Mesh(new THREE.PlaneGeometry(55, 38), warpMaterial);
Io.position.copy(pilotEye);
Io.position.z -= 5;
Io.position.y += 0.34;
Io.position.x += 0.36;
Io.visible = !1;
scene.add(Io);
var m0 = Io.clone();
m0.position.set(0, 0, -7);
arena.add(m0);
var $c = new THREE.PointLight(6343423, 0, 5);
$c.position.copy(pilotEye);
$c.position.z -= 1.35;
scene.add($c);
var standing = null,
  jump = 0,
  exiting = !1,
  Uc = [];
function stopJump() {
  for (let i of Uc.splice(0)) i?.disconnect();
  ((jump = 0),
    (Io.visible = !1),
    (m0.visible = !1),
    ($c.intensity = 0),
    ($("jump").disabled = !1),
    ($("jump").textContent = "Engage hyperdrive"),
    (dirty = !0));
}
function restoreWalkPosition(i, e, t, n) {
  let s = cam.position;
  if (walk(s.x, s.z)) return;
  let r = i + t,
    o = e + n,
    a = hw(i, e),
    A = hw(r, o);
  if (
    a &&
    A &&
    Math.hypot(A[0] - r, A[1] - o) < Math.hypot(a[0] - i, a[1] - e) - 1e-4
  ) {
    ((s.x = r), (s.z = o));
    return;
  }
  let c = DC(i, e);
  ((s.x = c[0]), (s.z = c[1]));
}
function hw(i, e, t = 3.5) {
  if (walk(i, e)) return [i, e];
  for (let n = 0.06; n <= t; n += 0.06)
    for (let s = 0; s < 32; s++) {
      let r = (s / 32) * tau,
        o = i + Math.cos(r) * n,
        a = e + Math.sin(r) * n;
      if (walk(o, a)) return [o, a];
    }
  return null;
}
function yC(i, e) {
  let n = Ws,
    s = qr + 0.62;
  if (!walk(n, s)) return !0;
  let r = (l, f) => l + "," + f,
    o = [Math.round(n / 0.1), Math.round(s / 0.1)],
    a = [Math.round(i / 0.1), Math.round(e / 0.1)],
    A = new Set([r(...o)]),
    c = [o];
  for (let l = 0; l < c.length && l < 2e4; l++) {
    let [f, h] = c[l];
    if (Math.abs(f - a[0]) <= 1 && Math.abs(h - a[1]) <= 1) return !0;
    for (let [u, d] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      let m = f + u,
        g = h + d,
        p = r(m, g);
      if (A.has(p)) continue;
      let v = m * 0.1,
        B = g * 0.1;
      Math.hypot(v - n, B - s) > 9 ||
        (walk(v, B) && (A.add(p), c.push([m, g])));
    }
  }
  return !1;
}
function DC(i, e) {
  let t = hw(i, e);
  return t
    ? locate(t[0], t[1]) !== "Cockpit" || yC(t[0], t[1])
      ? t
      : [Ws, qr + 0.62]
    : [Ws, qr + 0.62];
}
function standUp() {
  if ((standing?.table && o2(), !!standing)) {
    if (
      (cam.position.copy(standing.pos),
      ({ yaw: yaw, pitch: pitch, fov: fov } = standing),
      !standing.table && !onGround)
    ) {
      let i = cam.position.x,
        e = cam.position.z;
      if (!walk(i, e) || (locate(i, e) === "Cockpit" && !yC(i, e))) {
        let [n, s] = DC(i, e);
        ((cam.position.x = n),
          (cam.position.z = s),
          (yaw = Math.atan2(-(Ws - n), -(qr - 1.2 - s))));
      }
    }
    ((standing = null),
      (keys = { shift: keys.shift }),
      (dirty = !0),
      document.body.classList.remove("seated"));
  }
}
function pilotSeat() {
  if (standing) {
    standUp();
    return;
  }
  mode ||
    index !== 0 ||
    onGround ||
    ((standing = {
      pos: cam.position.clone(),
      yaw: yaw,
      pitch: pitch,
      fov: fov,
    }),
    document.body.classList.add("seated"),
    cam.position.copy(pilotEye),
    (keys = { shift: keys.shift }),
    (yaw = 0),
    (pitch = inOrbit ? 0.055 : -0.084),
    (fov = 77),
    (dirty = !0));
}
function engage() {
  if (flight) return;
  if (driveFault && !jump) {
    notifyCrew("Repair the hyperdrive first · Deck plan 39");
    return;
  }
  if (!(!standing || standing.table || exiting)) {
    if (jump) {
      ((exiting = !0),
        ($("jump").disabled = !0),
        ($("jump").textContent = "Returning\u2026"),
        Uc.push(tone(133, 39, 0.18, 1.1, "triangle", 0.45)));
      return;
    }
    ((warpMaterial.uniforms.flightTime.value = 0),
      (jump = 0.001),
      (Io.visible = !0),
      (m0.visible = !0),
      (viewportFlight.visible = !1),
      (yaw = 0),
      (pitch = -0.04),
      (fov = 77),
      (drag = null),
      (keys = { shift: keys.shift }),
      ($("jump").disabled = !1),
      ($("jump").textContent = "Exit hyperspace"),
      ($("warning").hidden = !0),
      ($("beacon").style.display = "none"),
      ($("hit").style.opacity = 0),
      Uc.push(tone(46, 426, 0.128, 1.9, "triangle")),
      Uc.push(tone(81, 239, 0.08, 2.05, "sine")),
      Uc.push(tone(235, 36, 0.34, 1.7, "triangle", 1.85)),
      Uc.push(tone(118, 55, 0.14, 4.42, "sine", 1.9)));
  }
}
function travelFrame(i) {
  if (
    ((warpMaterial.uniforms.flightTime.value += i),
    (jump =
      jump < 3 ? Math.min(3, jump + i) : exiting ? Math.max(5.1, jump) + i : 3),
    jump >= 7)
  ) {
    ((exiting = !1), stopJump());
    return;
  }
  warpMaterial.uniforms.clock.value = jump;
  let e = smooth((jump - 1) / 1.15) * smooth((6.6 - jump) / 0.9),
    t = warpMaterial.uniforms.flightTime.value;
  (($c.intensity = e * (5 + Math.sin(28 * t) + 0.8 * Math.cos(15 * t))),
    (dirty = !0));
}
$("rampBtn").onclick = toggleRamp;
setRampPose();
var ri = new THREE.Group(),
  tv = new THREE.Scene(),
  cupCamera = new THREE.PerspectiveCamera(62, 1, 0.01, 2),
  TC = 14603709,
  t2 = [
    [0, 0],
    [0.058, 0],
    [0.067, 0.012],
    [0.074, 0.132],
    [0.073, 0.14],
    [0.067, 0.14],
    [0.063, 0.129],
    [0.058, 0.017],
    [0, 0.017],
  ];
part(
  ri,
  new THREE.LatheGeometry(
    t2.map((i) => new THREE.Vector2(...i)),
    48,
  ),
  0,
  0,
  0,
  1,
  1,
  1,
  TC,
);
for (let [i, e, t, n] of [
  [0.14, 0.07, 0.004, steel],
  [0.113, 0.073, 0.004, $i],
  [0.104, 0.073, 0.002, $i],
  [0.015, 0.067, 0.004, iron],
])
  part(
    ri,
    new THREE.TorusGeometry(e, t, 8, 48),
    0,
    i,
    0,
    1,
    1,
    1,
    n,
  ).rotation.x = half;
part(
  ri,
  new THREE.TorusGeometry(0.044, 0.011, 10, 36, P),
  0.07,
  0.076,
  0,
  1,
  1,
  1,
  TC,
).rotation.z = -half;
var ra = part(ri, cylinder, 0, 0.125, 0, 0.066, 0.003, 0.066, 3216646),
  n2 = part(
    ra,
    new THREE.TorusGeometry(0.88, 0.04, 6, 48),
    0,
    0.62,
    0,
    1,
    1,
    1,
    11363893,
  );
n2.rotation.x = half;
var Dh = [];
for (let i = 0; i < 9; i++) {
  let e = part(ri, Hp, 0, 0, 0, 1, 1, 1, wn, !0);
  ((e.material = new THREE.MeshBasicMaterial({
    color: 16772568,
    transparent: !0,
    depthWrite: !1,
  })),
    Dh.push(e));
}
var Rp = part(
    scene,
    cylinder,
    -5.714,
    1.32,
    -6.613,
    0.006,
    0.1,
    0.006,
    5579797,
  ),
  SC = new THREE.DirectionalLight(16768428, 2.35);
SC.position.set(-1, 2, 1);
tv.add(SC, new THREE.HemisphereLight(16379609, 7496279, 1.6));
var coffee = "empty",
  bC = 0,
  pr = new THREE.Group(),
  nv = [],
  jp = [],
  zs = new Uint8Array(48);
scene.add(pr);
pr.position.set(-0.36, 0.879, -6.07);
pr.visible = !1;
var us = !1,
  vA = 0,
  fr = null,
  Wc = -1,
  dw = (i, e) => i * 12 + ((e + 12) % 12);
for (let i = 0; i < 4; i++)
  for (let e = 0; e < 12; e++) {
    let t = (e * tau) / 12,
      n = 0.066 + 0.081 * i,
      s = part(
        pr,
        new THREE.RingGeometry(
          n,
          n + 0.077,
          12,
          1,
          t + 0.018,
          tau / 12 - 0.036,
        ),
        0,
        0,
        0,
        1,
        1,
        1,
        black,
        !0,
      );
    ((s.rotation.x = -half), (s.material = s.material.clone()));
    let r = n + 0.039,
      o = t + tau / 24,
      a = r * Math.cos(o),
      A = -r * Math.sin(o),
      c = part(pr, cylinder, a, 0.011, A, 0.026, 0.02, 0.026, Dn, !0);
    c.material = c.material.clone();
    let l = part(
      pr,
      new THREE.TorusGeometry(0.019, 0.003, 6, 24),
      a,
      0.023,
      A,
      1,
      1,
      1,
      wn,
      !0,
    );
    if (
      ((l.rotation.x = half),
      nv.push({ tile: s, token: c, crown: l, home: c.position.clone() }),
      jp.push([0, 1, 2, 3].map((f) => dw(i, e + f))),
      !i)
    )
      for (let f of [-1, 0, 1])
        jp.push([0, 1, 2, 3].map((h) => dw(h, e + h * f)));
  }
var IC = makeArena(pr, nv, zs);
let dropMode = false,
  falling = null;
// A spoke is one column. The innermost ring (0) is the entry, ring 3 the floor.
function landingCell(cell) {
  if (!dropMode) return zs[cell] ? -1 : cell;
  for (let ring = 3; ring >= 0; ring--) {
    const slot = dw(ring, cell % 12);
    if (!zs[slot]) return slot;
  }
  return -1;
}
function placePiece(cell, side) {
  const slot = landingCell(cell);
  if (slot < 0 || fr || falling) return;
  if (!dropMode) return QC(slot, side);
  Wc = -1;
  vA = 0;
  falling = {
    slot,
    side,
    start: warpMaterial.uniforms.flightTime.value,
    duration: 0.22 + 0.085 * Math.floor(slot / 12),
  };
  iv();
  animateDrop(falling.start);
}
function animateDrop(time) {
  const { slot, side, start, duration } = falling;
  const progress = THREE.MathUtils.clamp((time - start) / duration, 0, 1);
  const { token, crown, home } = nv[slot];
  const distance = 0.034 / Math.hypot(home.x, home.z);
  const fraction = distance + (1 - distance) * progress * progress;
  token.position.set(home.x * fraction, 0.008, home.z * fraction);
  crown.position.copy(token.position);
  crown.position.y = 0.012;
  token.visible = crown.visible = true;
  token.material.color.setHex(side === 1 ? 5435391 : 16741177);
  if (progress === 1) {
    falling = null;
    QC(slot, side);
  }
}
function iv() {
  const preview = falling?.slot ?? Wc;
  function tileColor(n) {
    if (fr?.includes(n)) return 16446397;
    if (zs[n]) return zs[n] === 1 ? 1201784 : 8729384;
    if (dropMode && preview >= 0 && n % 12 === preview % 12) {
      if (n !== preview) return 0x205273;
      return falling?.side === 2 ? 0xc35628 : 0x179cc4;
    }
    if (Wc === n) return 4420229;
    return (n + Math.floor(n / 12)) % 2 ? 2505029 : 1057069;
  }
  (nv.forEach(({ tile: i, token: e, crown: t, home }, n) => {
    let s = zs[n];
    (i.material.color.setHex(tileColor(n)),
      e.position.copy(home),
      t.position.copy(home),
      (e.visible = !!s),
      (e.scale.y = 0.006),
      (e.position.y = 0.005),
      (t.visible = !!s),
      (t.position.y = 0.009),
      e.material.color.setHex(s === 1 ? 5435391 : 16741177));
  }),
    IC.sync(fr, warpMaterial.uniforms.flightTime.value),
    ($("turn").textContent = fr
      ? fr.length
        ? zs[fr[0]] === 1
          ? "You win"
          : "Computer wins"
        : "Draw"
      : falling
        ? falling.side === 1
          ? "Your drop"
          : "Computer's drop"
        : vA
          ? "Computer thinking\u2026"
          : dropMode
            ? "Your turn · Choose a spoke"
            : "Your turn \xB7 Place a blue piece"),
    ($("play").textContent = us
      ? fr
        ? "Play again"
        : "Restart"
      : "Orbit Four"));
}
function QC(i, e) {
  zs[i] ||
    fr ||
    ((zs[i] = e),
    (Wc = -1),
    (fr =
      jp.find((t) => t.every((n) => zs[n] === e)) ||
      (zs.includes(0) ? null : [])),
    (vA = e === 1 && !fr ? warpMaterial.uniforms.flightTime.value + 0.55 : 0),
    iv());
}
function i2() {
  let i = -1,
    e = -1;
  for (let t = 0; t < 48; t++) {
    if (landingCell(t) !== t) continue;
    let n = Math.random() * 4;
    for (let s of jp) {
      if (!s.includes(t)) continue;
      let r = s.filter((a) => zs[a] === 2).length,
        o = s.filter((a) => zs[a] === 1).length;
      (o || (n += [0, 2, 12, 1e5][r]), r || (n += [0, 1, 7, 1e3][o]));
    }
    n > e && ((e = n), (i = t));
  }
  i >= 0 && placePiece(i, 2);
}
function sv(i, drop = false) {
  dropMode = i && drop;
  falling = null;
  $("playDrop").hidden = i;
  $("tableRule").textContent = dropMode
    ? "Classic drop · Center to rim · Connect four"
    : "Connect four along a ring, spoke or diagonal";
  ((us = pr.visible = i),
    ($("rules").hidden = !i),
    ($("leaveGame").hidden = !i),
    document.body.classList.toggle("playing", i),
    cam.position.set(i ? 0.24 : 0.596, i ? 1.77 : 1.43, -6.07),
    (yaw = half),
    (pitch = i ? -0.94 : -0.392),
    (fov = i ? 57 : 74),
    (drag = null),
    (Wc = -1),
    i && (zs.fill(0), (fr = null), (vA = 0)),
    iv());
}
$("play").onclick = () => sv(true, dropMode);
$("playDrop").onclick = () => sv(true, true);
$("leaveGame").onclick = () => sv(!1);
var Xm = new THREE.Raycaster(),
  oi = null,
  aa = 0;
function RC(i) {
  if (!standing?.table || oi) return -1;
  if (
    (Xm.setFromCamera(
      new THREE.Vector2(
        (i.clientX / innerWidth) * 2 - 1,
        1 - (i.clientY / innerHeight) * 2,
      ),
      cam,
    ),
    aa < 5 &&
      Xm.intersectObjects(
        ri.children.filter((s) => !Dh.includes(s)),
        !1,
      ).length)
  )
    return -2;
  if (!us || fr || vA || falling) return -1;
  let e = Xm.ray.intersectPlane(
    new THREE.Plane(new Vec3(0, 1, 0), -pr.position.y),
    new Vec3(),
  );
  if (!e) return -1;
  e.sub(pr.position);
  const radius = Math.hypot(e.x, e.z);
  let t =
    dropMode && radius > 0.012 && radius < 0.066
      ? 0
      : Math.floor((radius - 0.066) / 0.081);
  if (t < 0 || t > 3) return -1;
  let n = dw(t, Math.floor((Math.atan2(-e.z, e.x) * 12) / tau));
  return landingCell(n);
}
function tableClick(i) {
  if (i.button !== 0 || !standing?.table) return !1;
  let e = RC(i);
  return (
    e === -2
      ? ((oi = {
          start: warpMaterial.uniforms.flightTime.value,
          drank: !1,
          sounded: !1,
        }),
        (drag = null))
      : e >= 0 && placePiece(e, 1),
    e !== -1 || us || !!oi
  );
}
function r2(i) {
  if (!oi) return 0;
  let e = i - oi.start,
    t = smooth(e / 0.63) * (1 - smooth((e - 1.46) / 0.68)),
    n = smooth((e - 0.47) / 0.47) * (1 - smooth((e - 1.18) / 0.39)),
    s = new Vec3(0.02, -0.069, -0.215)
      .applyQuaternion(cam.quaternion)
      .add(cam.position),
    r = cam.quaternion
      .clone()
      .multiply(
        new THREE.Quaternion().setFromAxisAngle(
          new Vec3(1, 0, 0),
          -0.58 + n * 0.89,
        ),
      ),
    o = s.sub(new Vec3(0, 0.14, 0).applyQuaternion(r));
  return (
    ri.position.lerp(o, t),
    (ri.position.y += 0.082 * Math.sin(t * P)),
    ri.quaternion.slerp(r, t),
    e >= 0.56 &&
      !oi.sounded &&
      (sample("slurp", 0.93, 0.82), (oi.sounded = !0)),
    e >= 1.22 &&
      !oi.drank &&
      (aa++, (oi.drank = !0), sample("sigh", 0.56, 0.89)),
    e >= 2.14
      ? ((oi = null), sample("cup", 0.56, 1), 0)
      : oi.drank
        ? 0
        : smooth((e - 0.75) / 0.47)
  );
}
function o2() {
  falling = null;
  ((oi = null),
    (us = pr.visible = !1),
    (vA = 0),
    (Wc = -1),
    ($("tableTools").hidden = !0),
    ($("rules").hidden = !0),
    document.body.classList.remove("playing"),
    (canvas.style.cursor = ""));
}
function FC() {
  return (
    Math.hypot(cam.position.x + 5.714, cam.position.z + 6.613) < 2.04 &&
    cam.position.z < -5.98
  );
}
function a2() {
  return (
    Math.hypot(cam.position.x + 0.36, cam.position.z + 6.07) < 1.78 &&
    cam.position.z > -7.13
  );
}
function coffeeAction() {
  return !jump || jump < 2.6 || exiting || mode || onGround
    ? ""
    : standing
      ? standing.table
        ? "Stand up"
        : ""
      : coffee === "brewing"
        ? ""
        : FC() && coffee !== "carrying"
          ? "Make space-coffee"
          : a2() && (coffee === "carrying" || coffee === "served")
            ? "Sit at Dejarik table"
            : "";
}
function useCoffee() {
  return coffeeAction()
    ? standing
      ? (standUp(), !0)
      : ((drag = null),
        FC()
          ? ((coffee = "brewing"),
            (aa = 0),
            (bC = warpMaterial.uniforms.flightTime.value))
          : ((coffee = "served"),
            (standing = {
              pos: cam.position.clone(),
              yaw: yaw,
              pitch: pitch,
              fov: fov,
              table: !0,
            }),
            document.body.classList.add("seated"),
            sv(!1),
            ($("tableTools").hidden = !1),
            (yaw = half),
            (pitch = -0.392),
            (fov = 74),
            (keys = { shift: keys.shift })),
        (dirty = !0),
        !0)
    : !1;
}
$("coffeeBtn").onclick = useCoffee;
function A2() {
  let i = warpMaterial.uniforms.flightTime.value;
  if (us && falling) animateDrop(i);
  (us && IC.animate(i), (!jump || exiting) && (coffee = "empty"));
  let e = smooth((i - bC) / 1.45);
  coffee === "brewing" && e === 1 && (coffee = "carrying");
  let t = coffee === "carrying",
    n = coffee === "served",
    s = coffee === "brewing",
    r = t ? tv : scene;
  if (
    (ri.parent !== r && r.add(ri),
    (Rp.visible = s),
    (ra.visible = coffee !== "empty"),
    (ra.position.y = s ? 0.022 + e * 0.103 : 0.125),
    (Rp.scale.y = 1.39 - (1.09 + ra.position.y)),
    (Rp.position.y = 1.39 - Rp.scale.y / 2),
    (ri.visible = !t || (!mode && !standing)),
    t
      ? ((cupCamera.aspect = cam.aspect),
        cupCamera.updateProjectionMatrix(),
        ri.position.set(
          0.37 * Math.min(1, cam.aspect * 0.68),
          -0.335 + 0.004 * Math.sin(i * 3),
          -0.69,
        ),
        ri.rotation.set(0.11, -0.23, -0.025))
      : n
        ? (ri.position.set(us ? -0.185 : -0.067, 0.874, us ? -6.491 : -6.175),
          ri.rotation.set(0, half, 0))
        : (ri.position.set(-5.714, 1.09, -6.613), ri.rotation.set(0, half, 0)),
    n)
  ) {
    let A = r2(i),
      c = 1 - (aa + A) / 5;
    ((ra.position.y = 0.021 + c * 0.104),
      (ra.scale.x = ra.scale.z = 0.059 + c * 0.007),
      (ra.visible = c > 0),
      standing?.table &&
        (($("play").disabled =
          $("playDrop").disabled =
          $("leaveGame").disabled =
            !!oi),
        ($("sipHint").textContent = oi
          ? "Sipping\u2026"
          : aa === 5
            ? "Empty mug"
            : "Click mug \xB7 " + (5 - aa) + " sip" + (aa === 4 ? "" : "s")),
        us && vA && i >= vA && i2()));
  }
  for (let A = 0; A < Dh.length; A++) {
    let c = (i * 0.81 + A / Dh.length) % 1,
      l = Dh[A];
    ((l.visible = t || (n && aa < 5 && !oi)),
      l.position.set(
        0.015 * Math.sin(7 * c + i * 2),
        0.15 + c * 0.158,
        0.013 * Math.cos(c * 5 + i),
      ),
      l.scale.set(0.006 + c * 0.015, 0.022, 0.008 + c * 0.009),
      (l.material.opacity = 0.085 * Math.sin(c * P)));
  }
  let o = coffeeAction(),
    a = t
      ? "Bring coffee to the Dejarik table"
      : s
        ? "Brewing space-coffee\u2026"
        : "";
  (($("coffeeBtn").hidden = !o),
    ($("coffeeBtn").textContent = "E \xB7 " + o),
    ($("coffeeHint").hidden = !a || !!o || !!standing),
    ($("coffeeHint").textContent = a));
}
$("sit").onclick = pilotSeat;
$("jump").onclick = engage;
// Exploration, ascent and crew activities.
const port = makePort(scene);
let flight = null,
  shieldKit = false,
  tuned = false,
  noticeTime = 0;
function notifyCrew(message) {
  $("note").textContent = message;
  noticeTime = 4;
}
let inOrbit = false;
function setEnvironment(landed) {
  if (mode === "gun" || mode === "pilot") return;
  const legacySpace = !inOrbit && !landed;
  planet.visible = spaceStars.visible = legacySpace;
  landingSurface.visible = landed && !inOrbit;
  if (legacySpace) port.hide();
  else port.show(inOrbit ? 1 : 0);
}
function beginFlight() {
  if (
    mode ||
    (initialized && !outcome) ||
    !standing ||
    standing.table ||
    jump ||
    flight ||
    inOrbit ||
    rampGoal !== rampProgress
  )
    return;
  flight = {
    time: 0,
    yaw: Math.atan2(Math.sin(yaw), Math.cos(yaw)),
    pitch,
    fov,
    preflight: rampGoal ? 0 : 2.3,
  };
  rampGoal = 1;
  mouseWalk = null;
  lidGoal = 0;
  quietPasses();
  keys = {};
  drag = null;
  impact = 0;
  document.body.classList.add("flying");
  $("warning").hidden = $("shipTask").hidden = true;
  viewportFlight.visible = false;
  $("hit").style.opacity = 0;
  setEnvironment(true);
  dirty = true;
}
function enterOrbit() {
  inOrbit = true;
  flight = null;
  landingSurface.visible = false;
  document.body.classList.remove("flying");
  setEnvironment(false);
  yaw = 0;
  pitch = 0.055;
  fov = 77;
  keys = {};
  dirty = true;
}
function flyFrame(dt) {
  flight.time += dt;
  const t = Math.max(0, flight.time - flight.preflight);
  const progress = Math.min(1, t / 22);
  const altitude = smooth(progress);
  const rise = 76 * smooth(t / 11);
  const lift = smooth(t / 7);
  const coast = smooth((t - 11) / 11);
  landingSurface.position.y = -rise;
  landingSurface.visible = rise < 70;
  port.show(altitude, rise, t);
  // Ease up through the clouds, then level out without a cut.
  const sway = Math.sin(progress * P) ** 2;
  const settle = 1 - smooth(flight.time / 2.3);
  const buffet = smooth((t - 6.8) / 1.4) * (1 - smooth((t - 9.6) / 1.5));
  cam.rotation.set(
    -0.084 +
      0.43 * lift -
      0.291 * coast +
      settle * (flight.pitch + 0.084) +
      0.004 * buffet * Math.sin(t * 8.7),
    settle * flight.yaw - 0.045 * sway,
    -0.042 * sway * Math.sin(progress * tau) +
      0.009 * buffet * Math.sin(t * 5.3),
    "YXZ",
  );
  cam.fov = 77 + 6 * sway + settle * (flight.fov - 77);
  cam.updateProjectionMatrix();
  if (progress === 1) enterOrbit();
  finishFrame();
}

$("launch").onclick = beginFlight;
$("jobs").onclick = () => {
  keys = {};
  drag = mouseWalk = null;
  menu.hidden = true;
  $("guide").showModal();
};
$("closeGuide").onclick = () => $("guide").close();
$("guide")
  .querySelectorAll("[data-room]")
  .forEach(
    (b) =>
      (b.onclick = () => {
        $("guide").close();
        if (b.dataset.room === "Secret") {
          go(spots.length - 3);
          cam.position.set(3.69, 1.69, -3.08);
          yaw = 0.93;
          pitch = -0.91;
        } else go(spots.findIndex((a) => a[0] === b.dataset.room));
      }),
  );
let cargo = 0,
  lid = 0,
  job = "",
  taskTime = 0;
const locker = new THREE.Group(),
  cover = new THREE.Group(),
  caseBox = new THREE.Group();
scene.add(locker, caseBox);
locker.position.set(2.66, 0, -3.85);
locker.add(cover);
part(locker, box, 0, -0.51, 0, 1.1, 0.06, 0.93, black);
for (const s of [-1, 1]) {
  part(locker, box, 0.506 * s, -0.25, 0, 0.064, 0.52, 0.91, iron);
  part(locker, box, 0, -0.25, 0.43 * s, 1.06, 0.52, 0.058, iron);
  part(locker, box, 0.484 * s, -0.19, 0, 0.04, 0.035, 0.67, amber, true);
  part(locker, box, 0.533 * s, 0.014, 0, 0.065, 0.023, 0.98, steel);
  part(locker, box, 0, 0.014, 0.455 * s, 1.12, 0.023, 0.068, steel);
  part(cover, box, 0.36 * s, 0.029, 0, 0.07, 0.018, 0.23, black);
}
part(cover, box, 0, -0.009, 0, 1.02, 0.055, 0.88, iron);
for (let i = -4; i <= 4; i++)
  part(cover, box, 0, 0.021, i * 0.085, 0.55, 0.007, 0.018, black);
part(cover, box, 0, 0.026, 0.37, 0.15, 0.01, 0.029, amber, true);
part(caseBox, round, 0, 0.163, 0, 0.714, 0.315, 0.423, 0x573324);
for (let i = -1; i <= 1; i++) {
  part(caseBox, box, 0.248 * i, 0.165, 0, 0.05, 0.329, 0.435, iron);
  part(
    caseBox,
    box,
    0.248 * i,
    0.227,
    -0.221,
    0.034,
    0.042,
    0.018,
    amber,
    true,
  );
}
part(caseBox, box, 0, 0.335, 0, 0.47, 0.014, 0.156, black);
for (let j = -2; j <= 2; j++)
  part(
    caseBox,
    box,
    j * 0.071,
    0.345,
    0,
    0.039,
    0.01,
    0.084,
    j === 0 ? red : amber,
    true,
  );
const quarters = createQuarters(scene, Kt);
const repairSteps = ["Reset breaker", "Align coils", "Restart drive"];
let nap = null,
  driveFault = false,
  repairStep = 0,
  alarmDelay = 0;
function startNap() {
  _r();
  keys = {};
  mouseWalk = drag = null;
  menu.hidden = true;
  nap = { time: 0, position: cam.position.clone() };
  quarters.idle();
  $("napScene").hidden = false;
  document.body.classList.add("napping");
}
function tripDrive() {
  if (driveFault) return;
  driveFault = true;
  repairStep = 0;
  alarmDelay = 0;
  updateDriveAlert(0);
}
function updateDriveAlert(dt) {
  const badge = $("driveAlert");
  badge.hidden =
    !driveFault ||
    !!mode ||
    !!boardMode ||
    !!sortie ||
    !!flight ||
    onGround ||
    !$("chart").hidden;
  if (badge.hidden) return;
  const msg = nap
    ? "ALERT · Hyperdrive overload"
    : "Hyperdrive offline · " +
      (job === "Repair hyperdrive"
        ? repairSteps[repairStep] + " · " + (repairStep + 1) + "/3"
        : "Deck plan 39 · " + repairStep + "/3");
  if (badge.textContent !== msg) badge.textContent = msg;
  if ((alarmDelay -= dt) <= 0 && job !== "Repair hyperdrive") {
    alarmDelay = nap ? 1.4 : 6;
    tone(482, 845, 0.062, 0.27, "triangle");
    tone(845, 482, 0.056, 0.32, "triangle", 0.28);
  }
}
function wakeUp() {
  if (!nap) return;
  tripDrive();
  quarters.idle(true);
  cam.position.copy(nap.position);
  nap = null;
  $("napScene").hidden = true;
  document.body.classList.remove("napping");
  keys = {};
  drag = mouseWalk = null;
  dirty = true;
}
$("wake").onclick = wakeUp;
function napFrame(dt) {
  nap.time += dt;
  if (nap.time >= 10.72) tripDrive();
  if (nap.time >= 14.15) {
    wakeUp();
    return;
  }
  const shade = quarters.frame(nap.time, cam);
  $("napScene").style.setProperty("--dim", String(Math.max(0, shade * 0.37)));
  finishFrame();
}
function taskAt() {
  if (
    nap ||
    onGround ||
    mode ||
    standing ||
    flight ||
    sortie ||
    boardMode ||
    coffeeAction()
  )
    return "";
  const near = (x, z, r) =>
    Math.hypot(cam.position.x - x, cam.position.z - z) < r;
  if (driveFault && near(-0.823, 7.718, 1.19)) return "Repair hyperdrive";
  if (
    !driveFault &&
    !(initialized && !outcome && !jump) &&
    !scanTime &&
    !exiting &&
    !crewDoor.near() &&
    near(-8.433, 2.996, 2.43) &&
    locate(cam.position.x, cam.position.z) === "Crew quarters"
  )
    return "Take a nap";
  if (cargo === 0 && near(6.067, 4.081, 1.38)) return "Pick up contraband";
  if (near(2.66, -3.85, 1.74)) {
    if (lid > 0 && lid < 1) return "";
    if (!lid) return "Open hidden floor panel";
    if (cargo === 1) return "Stow contraband";
    if (cargo === 2) return "Retrieve contraband";
    return "Close floor panel";
  }
  if (near(7.84, 4.435, 1.19) && !shieldKit) return "Calibrate shields";
  if (near(-2.221, 4.861, 1.06) && !tuned) return "Tune engines";
  return "";
}
let lidGoal = 0;
function operateTask() {
  const act = taskAt();
  if (!act) return false;
  if (act === "Take a nap") startNap();
  else if (act === "Repair hyperdrive") {
    if (!job) {
      job = act;
      taskTime = -0.49;
    } else if (Math.abs(Math.sin(taskTime * 3.2)) < 0.28) {
      repairStep++;
      tone(520, 840, 0.06, 0.16, "sine");
      taskTime = -0.49;
      if (repairStep === 3) {
        job = "";
        driveFault = false;
        notifyCrew("Hyperdrive online · All systems nominal");
        tone(80, 310, 0.08, 0.76, "triangle");
      }
    } else notifyCrew("Missed · Try again in the green zone");
  } else if (act.includes("panel")) {
    lidGoal = 1 - lidGoal;
    if (lidGoal) {
      if (Math.hypot(cam.position.x - 2.66, cam.position.z + 3.85) < 0.98)
        cam.position.set(3.69, 1.69, -3.08);
      pitch = -0.95;
      yaw = Math.atan2(cam.position.x - 2.66, cam.position.z + 3.85);
    }
  } else if (act.includes("contraband")) {
    cargo = act.startsWith("Stow") ? 2 : 1;
    if (cargo === 2) {
      lidGoal = 0;
      notifyCrew("Contraband secured · Ready for takeoff");
    } else
      notifyCrew("Carrying contraband · Deck plan 03 · Secret compartments");
  } else if (!job) {
    job = act;
    taskTime = 0;
  } else if (Math.abs(Math.sin(taskTime * 3.2)) < 0.28) {
    if (job === "Calibrate shields") shieldKit = true;
    else tuned = true;
    notifyCrew(
      job === "Calibrate shields"
        ? "Next Falcon mission · +15% shields"
        : "Next Falcon mission · 25% faster throttle-up",
    );
    job = "";
  } else notifyCrew("Missed · Press E in the green zone");
  dirty = true;
  return true;
}
$("taskButton").onclick = operateTask;
$("seal").onclick = () => {
  lidGoal = 0;
  dirty = true;
};
function updateTasks(dt) {
  updateDriveAlert(dt);
  tickScan(dt);
  if (noticeTime > 0) noticeTime -= dt;
  if (cargo === 1 && noticeTime <= 0)
    $("note").textContent = "Contraband in hand · Stow at compartment 03";
  $("note").hidden =
    (noticeTime <= 0 && cargo !== 1) ||
    !!flight ||
    !!mode ||
    !!standing ||
    !!boardMode;
  if (lid !== lidGoal) {
    lid +=
      Math.sign(lidGoal - lid) * Math.min(Math.abs(lidGoal - lid), dt * 1.4);
    cover.position.set(-1.1 * smooth(lid), 0.04 * Math.sin(P * lid), 0);
    dirty = true;
  }
  caseBox.visible = cargo !== 1;
  if (cargo === 0) caseBox.position.set(6.93, 0.02, 4.83);
  if (cargo === 2) caseBox.position.set(2.66, -0.47, -3.85);
  const action = taskAt();
  if (job !== action) job = "";
  $("shipTask").hidden = !action;
  $("taskButton").textContent = "E · " + (job ? "Lock in green" : action);
  $("seal").hidden = lid !== 1 || action !== "Retrieve contraband";
  $("meter").hidden = !job;
  if (job) {
    taskTime += dt;
    $("needle").style.left = 50 + 48 * Math.sin(taskTime * 3.2) + "%";
  }
}

// Deck plan travel back to the pad is an explicit reset, never a landing mission.
function returnToPad() {
  if (jump) {
    exiting = false;
    stopJump();
  }
  if (!inOrbit) return;
  inOrbit = false;
  landingSurface.position.y = 0;
  rampGoal = 0;
}
function applyPreparation(mission) {
  if (mission.ship !== "falcon" || (coop.inMission && coop.role === "guest"))
    return;
  if (shieldKit) mission.shieldMax = Math.round(mission.shieldMax * 1.15);
  mission.tuned = tuned;
  shieldKit = tuned = false;
}
// Discrete lever, as in v2.27. Make held W repeat faster without changing
// the 10% increments, top speed, P2 wheel detents, or A/D pitch.
function throttleDelay(key) {
  return key === "w" && sortie?.tuned ? XC / 1.25 : XC;
}

// A visual cue only. The firing code still owns target selection and assistance.
// Each split view has its own aim and origin after the view transform.
const sightDir = new Vec3(),
  sightOrigin = new Vec3(),
  sightDelta = new Vec3(),
  sightInverse = new THREE.Quaternion();
function sightCue(reticle, station, splitView = false) {
  sightDir
    .set(0, 0, -1)
    .applyQuaternion(sightInverse.copy(space.quaternion).invert());
  sightOrigin.set(0, 0, 0);
  if (sortie) {
    sightOrigin.copy(sightDir).multiplyScalar(2);
    if (
      splitView ||
      (coop.inMission &&
        coop.hostShip === "falcon" &&
        coop.guestShip === "falcon")
    )
      sightOrigin.addScaledVector(shipUp(), station === 8 ? -1.8 : 1.8);
  }
  const aligned = (point, radius) => {
    sightDelta.copy(point).sub(sightOrigin);
    const distance = sightDelta.dot(sightDir);
    return (
      distance > 0 &&
      sightDelta.addScaledVector(sightDir, -distance).lengthSq() <
        radius * radius
    );
  };
  const locked = sortie
    ? !sortie.over &&
      !combatPaused &&
      !boardMode &&
      (enemies.some((e) => e.alive && aligned(e.model.position, e.radius)) ||
        !!findDestroyerTarget(null, sightOrigin, sightDir))
    : !outcome &&
      targets.some((e) => e.drone.visible && aligned(e.drone.position, 1.08));
  reticle.classList.toggle("locked", !!locked);
}

let scanTime = 0;
$("inspection").onclick = () => {
  $("guide").close();
  if (scanTime > 0) return;
  go(spots.findIndex((s) => s[0] === "Hold III"));
  cargo = 1;
  lidGoal = 0;
  scanTime = 45;
  noticeTime = 0;
  dirty = true;
};
function tickScan(dt) {
  const panel = $("scan");
  const active = scanTime > 0;
  $("inspection").disabled = active;
  panel.hidden = !active || !!mode || !!flight || !!boardMode || !!standing;
  if (!active || panel.hidden || standing) return;
  scanTime = Math.max(0, scanTime - dt);
  const secured = cargo === 2 && lid === 0 && !lidGoal;
  panel.textContent =
    "IMPERIAL SCAN  ·  " +
    Math.ceil(scanTime) +
    " s  ·  " +
    (secured
      ? "Case concealed"
      : cargo === 2
        ? "Seal the panel"
        : "Stow the case in compartment 03");
  panel.classList.toggle("safe", secured);
  if (!scanTime) {
    panel.hidden = true;
    notifyCrew(
      secured
        ? "Inspection passed · Manifest cleared"
        : "Inspection failed · Contraband detected",
    );
    dirty = true;
  }
}

go(spots.length - 2);
onresize();
var combatRoot = new THREE.Group();
space.add(combatRoot);
var c2 = new THREE.Group();
arena.add(c2);
var difficulties = [
    {
      id: "cadet",
      name: "Cadet",
      blurb: "Slow, sloppy TIEs. Shields recharge fast. Three wingmen.",
      speed: 0.78,
      fire: 1.5,
      damage: 1.6,
      aim: 2.6,
      hull: 0.8,
      regen: 2.2,
      regenDelay: 3,
      extra: -1,
      allies: 3,
      allyAim: 0.3,
      tieOnAlly: 0.25,
      mult: 0.75,
    },
    {
      id: "pilot",
      name: "Pilot",
      blurb: "Standard Imperial opposition and two wingmen.",
      speed: 1,
      fire: 1.1,
      damage: 1,
      aim: 1.3,
      hull: 1,
      regen: 4.5,
      regenDelay: 3.2,
      extra: 0,
      allies: 2,
      allyAim: 0.3,
      tieOnAlly: 0.35,
      mult: 1,
    },
    {
      id: "veteran",
      name: "Veteran",
      blurb: "Faster, more accurate TIEs that hunt your wingmen.",
      speed: 1.18,
      fire: 0.85,
      damage: 1.25,
      aim: 0.7,
      hull: 1.15,
      regen: 3,
      regenDelay: 4,
      extra: 1,
      allies: 2,
      allyAim: 0.36,
      tieOnAlly: 0.45,
      mult: 1.35,
    },
    {
      id: "ace",
      name: "Ace",
      blurb: "Relentless aces, heavy hits, slow shields. One wingman.",
      speed: 1.36,
      fire: 0.85,
      damage: 0.95,
      aim: 0.3,
      hull: 1.3,
      regen: 1.8,
      regenDelay: 5,
      extra: 2,
      allies: 1,
      allyAim: 0.3,
      tieOnAlly: 0.5,
      mult: 1.8,
    },
  ],
  Vh = [
    {
      id: "squadron",
      name: "Squadron Assault",
      goal: "Destroy every TIE in four waves.",
      brief:
        "Imperial patrol squadrons have found the Falcon. Break all four waves, including the bombers that escort the later ones, before the hull gives out.",
    },
    {
      id: "hold",
      name: "Hold the Line",
      goal: "Survive the ambush until the hyperdrive is ready.",
      brief:
        "An ambush caught the Falcon with a cold hyperdrive. Hold off everything the Empire throws at you until the drive is charged, then jump clear.",
    },
    {
      id: "escort",
      name: "Escort Duty",
      goal: "Keep the CR90 corvette alive until it jumps.",
      brief:
        "A Rebel corvette is stranded with a damaged drive. TIEs and bombers will try to finish it. Keep its attackers off until it can jump to safety.",
    },
    {
      id: "strike",
      name: "Star Destroyer Strike",
      goal: "Destroy both shield domes, then the bridge.",
      brief:
        "A Star Destroyer blocks the escape route. Knock out its two shield generator domes first; only then is the bridge exposed to your guns.",
    },
    {
      id: "asteroids",
      name: "Asteroid Run",
      goal: "Reach the rendezvous. Keep the Falcon and yourself intact.",
      brief:
        "The chase leads into a dense asteroid field. Shoot the rocks in your path, fight off the TIEs following you, and reach the rendezvous point.",
    },
    {
      id: "pursuit",
      name: "Tatooine • Cloudbreak",
      goal: "Escape the patrols over Tatooine.",
      brief:
        "Lift off in the Falcon and outrun the patrols over the desert towns. Shoot the TIEs or fly at the marked altitude inside each cloud for two seconds to lose the wave.",
    },
    {
      id: "trench",
      name: "Death Star • Trench Run",
      goal: "Destroy the station and escape.",
      brief:
        "Follow the channel. Dodge the striped gates, shoot batteries and fighters, then line up the exhaust port.",
    },
  ],
  ships = [
    {
      id: "falcon",
      name: "Millennium Falcon",
      blurb: "Gun turret \xB7 heavy hull",
    },
    {
      id: "xwing",
      name: "X-wing",
      blurb: "Fly it yourself \xB7 fast, fragile",
    },
  ],
  difficultyById = (i) =>
    difficulties.find((e) => e.id === i) || difficulties[1],
  BA = (i) => Vh.find((e) => e.id === i) || Vh[0],
  v0 = "falcon.combat.records.v1";
function B0() {
  try {
    let i = localStorage.getItem(v0);
    if (!i) return {};
    let e = JSON.parse(i);
    if (!e || typeof e != "object" || Array.isArray(e)) return {};
    let t = {};
    for (let [n, s] of Object.entries(e))
      s &&
        typeof s == "object" &&
        Number.isFinite(s.score) &&
        /^[a-z]+\|[a-z]+\|[a-z]+$/.test(n) &&
        (t[n] = {
          score: Math.max(0, Math.round(s.score)),
          rating: ["S", "A", "B", "C", "D"].includes(s.rating) ? s.rating : "-",
          won: !!s.won,
        });
    return t;
  } catch {
    return {};
  }
}
function l2(i, e) {
  try {
    let t = B0(),
      n = t[i];
    return (
      (!n || e.score > n.score || (e.won && !n.won)) &&
        (t[i] = {
          score: Math.max(e.score, n ? n.score : 0),
          rating: !n || e.score > n.score || !n.won ? e.rating : n.rating,
          won: e.won || !!(n && n.won),
        }),
      localStorage.setItem(v0, JSON.stringify(t)),
      !n || e.score > n.score
    );
  } catch {
    return !1;
  }
}
function loadChoice() {
  let i = {
    ship: "falcon",
    mission: "squadron",
    diff: "pilot",
    lasers: "assist",
  };
  try {
    let e = JSON.parse(localStorage.getItem(v0 + ".choice"));
    if (!e || typeof e != "object") return (saveChoice(i), i);
    let t = e.lasersDefault === "v2.24",
      n = {
        ship: ships.some((s) => s.id === e.ship) ? e.ship : i.ship,
        mission: Vh.some((s) => s.id === e.mission) ? e.mission : i.mission,
        diff: difficulties.some((s) => s.id === e.diff) ? e.diff : i.diff,
        lasers: t && e.lasers === "straight" ? "straight" : "assist",
      };
    return (t || saveChoice(n), n);
  } catch {
    return i;
  }
}
var qc = null;
function saveChoice(i) {
  try {
    let e = { ...i, lasersDefault: "v2.24" };
    (qc && (e.lasers = qc),
      localStorage.setItem(v0 + ".choice", JSON.stringify(e)));
  } catch {}
}
function HC(i, e = !1) {
  i.updateMatrixWorld(!0);
  let t = [],
    n = [],
    s = [],
    r = new THREE.Color();
  i.traverse((a) => {
    if (!a.isMesh) return;
    let A = a.geometry.index ? a.geometry.toNonIndexed() : a.geometry.clone();
    A.applyMatrix4(a.matrixWorld);
    let c = A.attributes.position,
      l = A.attributes.normal;
    r.copy(a.material.color);
    for (let f = 0; f < c.count; f++)
      (t.push(c.getX(f), c.getY(f), c.getZ(f)),
        n.push(l.getX(f), l.getY(f), l.getZ(f)),
        s.push(r.r, r.g, r.b));
  });
  let o = new THREE.BufferGeometry();
  return (
    o.setAttribute("position", new THREE.Float32BufferAttribute(t, 3)),
    o.setAttribute("normal", new THREE.Float32BufferAttribute(n, 3)),
    o.setAttribute("color", new THREE.Float32BufferAttribute(s, 3)),
    new THREE.Mesh(
      o,
      e
        ? new THREE.MeshBasicMaterial({ vertexColors: !0 })
        : new THREE.MeshStandardMaterial({
            vertexColors: !0,
            metalness: 0.35,
            roughness: 0.55,
          }),
    )
  );
}
var f2 = (i, e, t, n, s, r, o) => (
  i.position.set(e, t, n),
  i.scale.set(s, r, o),
  i
);
function cs(i, e, t, n, s, r, o, a, A) {
  let c = new THREE.Mesh(e, new THREE.MeshBasicMaterial({ color: A }));
  return (i.add(f2(c, t, n, s, r, o, a)), c);
}
var rn = 7.68 / 442,
  Fi = (i) => 4.25 - (i - 262) * rn,
  Sn = {
    foil: 0.24,
    foilClosed: 0.035,
    pivotX: 30 * rn,
    pivotY: 9.5 * rn,
    pivotZ: Fi(608),
    muzzleX: 158.2 * rn,
    muzzleY: 9.1 * rn,
    muzzleZ: Fi(391.5) - Fi(608),
  },
  Y = {
    hull: 14079695,
    hull2: 13027265,
    cap: 15132126,
    panel: 11448751,
    grey: 8751500,
    steel: 6514797,
    dark: 2829874,
    black: 790034,
    glass: 461069,
    frame: 9149613,
    red: 10758692,
    tan: 12887911,
    blue: 3100584,
  },
  c1 = (() => {
    let i = 65,
      e = () => (i = (i * 16807) % 2147483647) / 2147483647,
      t = document.createElement("canvas");
    t.width = t.height = 1024;
    let n = t.getContext("2d");
    ((n.fillStyle = "#f4f4f2"), n.fillRect(0, 0, 1024, 1024));
    let s = (o, a, A, c, l) => {
      if (l === 0 || (A < 90 && c < 90) || (l < 3 && e() < 0.18)) {
        let h = 234 + Math.floor(e() * 20);
        if (
          ((n.fillStyle = `rgb(${h},${h},${h - 3})`),
          n.fillRect(o, a, A, c),
          (n.strokeStyle = "rgba(48,50,54,0.42)"),
          (n.lineWidth = 1.8),
          n.strokeRect(o, a, A, c),
          e() < 0.35 &&
            A > 60 &&
            c > 60 &&
            ((n.strokeStyle = "rgba(60,62,66,0.3)"),
            (n.lineWidth = 2),
            n.strokeRect(o + A * 0.25, a + c * 0.3, A * 0.4, c * 0.3)),
          e() < 0.3)
        ) {
          n.fillStyle = "rgba(50,52,56,0.55)";
          for (let u = 0; u < 4; u++) n.fillRect(o + 10 + u * 9, a + 9, 4, 4);
        }
        return;
      }
      let f = 0.3 + e() * 0.4;
      A > c * (0.8 + e() * 0.5)
        ? (s(o, a, A * f, c, l - 1), s(o + A * f, a, A * (1 - f), c, l - 1))
        : (s(o, a, A, c * f, l - 1), s(o, a + c * f, A, c * (1 - f), l - 1));
    };
    s(0, 0, 1024, 1024, 6);
    for (let o = 0; o < 260; o++) {
      let a = e() * 1024,
        A = e() * 1024,
        c = 14 + e() * 120;
      ((n.fillStyle = `rgba(70,64,56,${0.02 + e() * 0.06})`),
        n.fillRect(a, A, c, 1 + e() * 7));
    }
    for (let o = 0; o < 40; o++) {
      let a = e() * 1024,
        A = e() * 1024,
        c = 20 + e() * 60,
        l = n.createRadialGradient(a, A, 0, a, A, c);
      (l.addColorStop(0, "rgba(60,54,46,0.15)"),
        l.addColorStop(1, "rgba(60,54,46,0)"),
        (n.fillStyle = l),
        n.fillRect(a - c, A - c, c * 2, c * 2));
    }
    let r = new THREE.CanvasTexture(t);
    return (
      (r.wrapS = r.wrapT = THREE.RepeatWrapping),
      (r.colorSpace = THREE.SRGBColorSpace),
      (r.anisotropy = 4),
      r
    );
  })(),
  rv = new THREE.MeshStandardMaterial({
    vertexColors: !0,
    map: c1,
    metalness: 0.08,
    roughness: 0.68,
    emissive: 16777215,
    emissiveMap: c1,
    emissiveIntensity: 0.075,
  });
rv.onBeforeCompile = (i) => {
  i.fragmentShader = i.fragmentShader.replace(
    "#include <emissivemap_fragment>",
    `#include <emissivemap_fragment>
  totalEmissiveRadiance *= vColor.rgb;`,
  );
};
var h2 = new THREE.MeshBasicMaterial({
  vertexColors: !0,
  transparent: !0,
  blending: THREE.AdditiveBlending,
  depthWrite: !1,
});
function pw() {
  let i = [],
    e = [],
    t = [],
    n = [],
    s = new THREE.Color(),
    r = new Vec3(),
    o = new Vec3(),
    a = new Vec3();
  function A(u, d, m, g, p, v) {
    if (
      (o.set(d[0] - u[0], d[1] - u[1], d[2] - u[2]),
      a.set(m[0] - u[0], m[1] - u[1], m[2] - u[2]),
      r.crossVectors(o, a),
      r.lengthSq() < 1e-14)
    )
      return;
    let B = [u, d, m],
      E = v;
    (r.x * p[0] + r.y * p[1] + r.z * p[2] < 0 &&
      ((B = [u, m, d]), v && (E = [v[0], v[2], v[1]]), r.negate()),
      r.normalize(),
      s.set(g));
    let x = Math.abs(r.x),
      P = Math.abs(r.y),
      b = Math.abs(r.z);
    B.forEach((Q, C) => {
      (i.push(Q[0], Q[1], Q[2]),
        E ? e.push(E[C][0], E[C][1], E[C][2]) : e.push(r.x, r.y, r.z),
        t.push(s.r, s.g, s.b),
        b > x && b > P
          ? n.push(Q[0] / 1.9, Q[1] / 1.9)
          : P > x
            ? n.push(Q[2] / 1.9, Q[0] / 1.9 + 0.37)
            : n.push(Q[2] / 1.9 + 0.5, Q[1] / 1.9 + 0.13));
    });
  }
  function c(u, d, m, g, p, v, B) {
    (A(u, d, m, p, v, B && [B[0], B[1], B[2]]),
      A(u, m, g, p, v, B && [B[0], B[2], B[3]]));
  }
  function l(u, d) {
    let m = [0, 0, 0];
    for (let g of u) for (let p = 0; p < 3; p++) m[p] += g[p] / 8;
    for (let g of [
      [0, 1, 2, 3],
      [4, 5, 6, 7],
      [0, 1, 5, 4],
      [1, 2, 6, 5],
      [2, 3, 7, 6],
      [3, 0, 4, 7],
    ]) {
      let p = [0, 1, 2].map(
        (v) => (u[g[0]][v] + u[g[1]][v] + u[g[2]][v] + u[g[3]][v]) / 4 - m[v],
      );
      c(u[g[0]], u[g[1]], u[g[2]], u[g[3]], d, p);
    }
  }
  function f(u, d, m, g, p) {
    for (let v = 0; v < m.length - 1; v++) {
      let [B, E, x] = m[v],
        [P, b] = m[v + 1],
        Q = P - B,
        C = b - E,
        M = Math.hypot(Q, C) || 1,
        T = -Q / M,
        L = C / M;
      for (let U = 0; U < g; U++) {
        let N = (U / g) * tau,
          k = ((U + 1) / g) * tau,
          H = Math.cos(N),
          W = Math.sin(N),
          O = Math.cos(k),
          Ae = Math.sin(k),
          ue = [H * T, W * T, L],
          xe = [O * T, Ae * T, L];
        c(
          [u + H * E, d + W * E, B],
          [u + O * E, d + Ae * E, B],
          [u + O * b, d + Ae * b, P],
          [u + H * b, d + W * b, P],
          p ? p(v, U, x) : x,
          [ue[0] + xe[0], ue[1] + xe[1], L * 2],
          [ue, xe, xe, ue],
        );
      }
    }
  }
  function h() {
    let u = new THREE.BufferGeometry();
    return (
      u.setAttribute("position", new THREE.Float32BufferAttribute(i, 3)),
      u.setAttribute("normal", new THREE.Float32BufferAttribute(e, 3)),
      u.setAttribute("color", new THREE.Float32BufferAttribute(t, 3)),
      u.setAttribute("uv", new THREE.Float32BufferAttribute(n, 2)),
      u
    );
  }
  return { tri: A, quad: c, hexa: l, lathe: f, geometry: h };
}
var oA = [
  [262, 7.5, 5.5, 0.4, -2.6],
  [264, 8.6, 6.6, 2.2, -4],
  [272, 9.8, 7.4, 5.4, -6.4],
  [285, 10.8, 8, 8.6, -8.6],
  [307, 12.2, 8.6, 11.4, -10.4],
  [309, 12.2, 8.6, 11.4, -10.4],
  [310.5, 13.2, 9.2, 12.4, -11.2],
  [380, 17.8, 10.2, 18.4, -13.6],
  [438, 21.6, 10.8, 22.4, -15.6],
  [505, 26.8, 15.6, 32.4, -18],
  [519, 27.8, 15.8, 32, -22.5],
  [525, 28.4, 17, 28.6, -25],
  [555, 31, 18, 29.6, -36],
  [565, 32, 18, 31, -36.4],
  [642, 32, 18, 31, -36.4],
  [667, 30, 17, 29.5, -33.5],
];
function gw(i) {
  let e = 0;
  for (; e < oA.length - 2 && i > oA[e + 1][0];) e++;
  let t = oA[e],
    n = oA[e + 1],
    s = Math.min(1, Math.max(0, (i - t[0]) / (n[0] - t[0]))),
    r = (o) => t[o] + (n[o] - t[o]) * s;
  return { hw: r(1), tw: r(2), top: r(3), bot: r(4) };
}
function jm(i, e, t, n = 0) {
  let s = gw(e),
    r = s.hw * 0.62,
    o =
      t >= -1
        ? s.hw + (s.tw - s.hw) * Math.min(1, (t + 1) / (s.top + 1))
        : s.hw + (r - s.hw) * Math.min(1, (-1 - t) / (-1 - s.bot)),
    a = Math.max(0, 1 - Math.abs(e - 309) / 42) * (s.top - t) * 0.75;
  return [
    i * (o + n) * rn,
    (t + (t >= -1 ? n * 0.4 : -n * 0.4)) * rn,
    Fi(e + a),
  ];
}
function u2(i) {
  let e = [];
  for (let h = 0; h < oA.length - 1; h++) {
    let u = oA[h][0],
      d = oA[h + 1][0],
      m = Math.max(1, Math.round((d - u) / 11));
    for (let g = 0; g < m; g++) e.push(u + ((d - u) * g) / m);
  }
  e.push(667);
  let t = (h) => {
    let u = gw(h),
      d = u.top > 11 ? 9 : -1 + (u.top + 1) * 0.72,
      m = u.top > 20 ? 15.5 : d + (u.top - d) * 0.5,
      g = [u.top, m, d, -1, u.bot];
    return [
      ...g.map((p) => jm(1, h, p)),
      ...g.reverse().map((p) => jm(-1, h, p)),
    ];
  };
  for (let h = 0; h < e.length - 1; h++) {
    let u = t(e[h]),
      d = t(e[h + 1]),
      m = (e[h] + e[h + 1]) / 2;
    for (let g = 0; g < 10; g++) {
      let p = (g + 1) % 10,
        v = g < 4 ? g : g === 4 ? 4 : g === 9 ? 9 : 8 - g,
        B = m < 307 ? Y.cap : Y.hull;
      ((v === 3 || v === 4) && (B = m < 307 ? Y.cap : Y.hull2),
        m > 307 && m < 309 && (B = Y.steel),
        v === 2 && m > 310.5 && m < 525 && (B = Y.red),
        m > 438 && m < 525 && (v === 0 || v === 9) && (B = Y.frame),
        m > 572 && (v === 2 || v === 3) && (B = Y.steel));
      let E = [0, 1].map((x) => (u[g][x] + u[p][x] + d[g][x] + d[p][x]) / 4);
      i.quad(u[g], u[p], d[p], d[g], B, [E[0], E[1], 0]);
    }
  }
  let n = t(e[0]);
  for (let h = 0; h < 10; h++)
    i.tri([0, -1.1 * rn, Fi(261)], n[h], n[(h + 1) % 10], Y.cap, [0, 0, 1]);
  let s = (h, u, d = 0.5) => {
      for (let m of [-1, 1]) {
        let g = h.map(([v, B]) => jm(m, v, B, d)),
          p = [m, h[0][1] > -1 ? 0.4 : -0.4, 0];
        for (let v = 1; v < g.length - 1; v++)
          i.tri(g[0], g[v], g[v + 1], u, p);
      }
    },
    r = (h, u, d, m, g, p = 0.5) => {
      let v = (B) => (gw(B).top + p) * rn;
      i.quad(
        [-d * rn, v(h), Fi(h)],
        [d * rn, v(h), Fi(h)],
        [m * rn, v(u), Fi(u)],
        [-m * rn, v(u), Fi(u)],
        g,
        [0, 1, 0],
      );
    },
    o = (h, u, d, m, g, p, v) => {
      let B = (E, x, P) => [(d + x * m) * rn, P * rn, Fi(E)];
      i.hexa(
        [
          B(h, -1, g),
          B(h, 1, g),
          B(h, 1, p),
          B(h, -1, p),
          B(u, -1, g),
          B(u, 1, g),
          B(u, 1, p),
          B(u, -1, p),
        ],
        v,
      );
    },
    a = (h, u, d, m, g, p, v = p, B = 18) => {
      let E = (x, P, b) => [
        (u + Math.cos(x) * P) * rn,
        b * rn,
        Fi(h + Math.sin(x) * P),
      ];
      for (let x = 0; x < B; x++) {
        let P = (x / B) * tau,
          b = ((x + 1) / B) * tau,
          Q = (P + b) / 2;
        (i.quad(E(P, d, m), E(b, d, m), E(b, d, g), E(P, d, g), p, [
          Math.cos(Q),
          0,
          -Math.sin(Q),
        ]),
          i.tri(E(0, 0, g), E(P, d, g), E(b, d, g), v, [0, 1, 0]));
      }
    };
  (s(
    [
      [342, -5.8],
      [381, -5.8],
      [381, -9.2],
      [342, -9.2],
    ],
    Y.tan,
  ),
    s(
      [
        [387, -4.6],
        [392, -3.4],
        [428, -3.4],
        [434, -4.8],
        [431, -7.4],
        [398, -7.4],
      ],
      Y.black,
    ),
    s(
      [
        [438.5, -7],
        [443.5, -4.2],
        [448.5, -7],
        [443.5, -9.8],
      ],
      Y.red,
    ),
    r(280, 299, 3.6, 4, Y.tan),
    r(312, 346, 4.8, 5.2, Y.tan),
    r(380, 436, 5.4, 5.8, Y.tan),
    r(451, 502.5, 8.2, 13.2, Y.glass),
    r(508, 511, 12.5, 12.5, Y.steel),
    r(513, 516, 12.5, 12.5, Y.steel),
    s(
      [
        [462, 23],
        [502.5, 30.2],
        [502.5, 17.8],
        [470, 18],
      ],
      Y.glass,
    ),
    s(
      [
        [507.5, 30.4],
        [516, 30.2],
        [519, 26.5],
        [510, 17.8],
        [507.5, 17.8],
      ],
      Y.glass,
    ),
    s(
      [
        [529, -8],
        [533, -5],
        [537, -8],
        [533, -11],
      ],
      Y.black,
    ),
    s(
      [
        [540, 6],
        [553, 6],
        [553, -0.4],
        [540, -0.4],
      ],
      Y.panel,
    ),
    a(542, 0, 8.6, 27, 30.8, Y.steel, Y.dark, 24),
    a(542, 0, 7, 28, 33.5, 14277600, 14277600, 24));
  let A = (h, u) => [
    Math.cos(h) * Math.cos(u) * 7 * rn,
    (33.5 + Math.sin(h) * 7) * rn,
    Fi(542) + Math.cos(h) * Math.sin(u) * 7 * rn,
  ];
  for (let h = 0; h < 6; h++)
    for (let u = 0; u < 24; u++) {
      let d = (h / 6) * half,
        m = ((h + 1) / 6) * half,
        g = (u / 24) * tau,
        p = ((u + 1) / 24) * tau,
        v = (d + m) / 2,
        B = (g + p) / 2,
        E = h === 0 || h === 5 || ((h === 2 || h === 3) && u % 6 > 1);
      i.quad(A(d, g), A(d, p), A(m, p), A(m, g), E ? Y.blue : 14869736, [
        Math.cos(v) * Math.cos(B),
        Math.sin(v),
        Math.cos(v) * Math.sin(B),
      ]);
    }
  (o(535, 536.5, 0, 1.4, 34, 37.4, Y.black),
    r(551, 661, 11.5, 11.5, Y.dark, 0.6));
  let c = (h, u, d) => {
    (a(h, u, d, 31, 33, Y.grey, Y.steel),
      a(h, u, d * 0.72, 33, 33.6, Y.panel, Y.dark),
      a(h, u, d * 0.34, 33.6, 35, Y.grey, Y.panel, 12));
  };
  (c(561, 0, 8),
    c(574, -5, 4.6),
    c(576, 5.4, 4),
    c(593, 0, 8.6),
    c(607, 5.6, 4),
    c(608, -5.4, 4.4),
    c(626, 0, 5));
  for (let h of [-1, 1])
    (o(556, 637, h * 10.4, 0.7, 31, 33, Y.grey),
      o(616, 635, h * 7.4, 1.4, 31, 33.4, Y.panel),
      o(582, 585, h * 8, 2, 31, 34, Y.panel));
  for (let h = 0; h < 7; h++)
    o(638 + h * 3, 639.4 + h * 3, 0, 9.6, 31, 32.8, Y.grey);
  let l = t(667),
    f = l[0][2];
  for (let h = 0; h < 10; h++)
    i.tri([0, 0, f], l[h], l[(h + 1) % 10], Y.dark, [0, 0, -1]);
  i.lathe(
    0,
    1 * rn,
    [
      [f + 0.01, 15 * rn, Y.grey],
      [f - 0.05, 14.4 * rn, Y.panel],
      [f - 0.05, 12 * rn, Y.steel],
      [f - 0.012, 11.5 * rn, Y.dark],
      [f - 0.012, 5 * rn, Y.grey],
      [f - 0.06, 4.6 * rn, Y.steel],
      [f - 0.06, 0, Y.steel],
    ],
    24,
  );
  for (let h of [-1, 1])
    (o(667, 670, h * 7, 0.8, -7, 9, Y.steel),
      o(667, 671, h * 20, 1.4, -14, 12, Y.steel),
      o(667, 670, h * 24.5, 1, -8, 6, Y.grey),
      o(667, 670, h * 9, 3.4, 20, 25, Y.steel),
      o(667, 671, h * 12, 3.4, -31, -24, Y.grey));
  (o(667, 671, 0, 17, -19, -16.6, Y.grey),
    o(667, 670, 0, 18, -22.6, -20.6, Y.steel),
    o(667, 671.5, 0, 6, -31, -23, Y.steel));
}
function d2(i, e) {
  let t = pw(),
    n = pw(),
    s = rn,
    r = (C, M, T) => [i * C * s, e * M * s, Fi(T) - Sn.pivotZ],
    o = (C, M, T, L, U, N, k) =>
      t.hexa(
        [
          r(C, T, U),
          r(M, T, U),
          r(M, L, U),
          r(C, L, U),
          r(C, T, N),
          r(M, T, N),
          r(M, L, N),
          r(C, L, N),
        ],
        k,
      ),
    a = (C, M, T, L) => {
      let U = (N, k, H) => r(N[0] + k * T, N[1] + H * T, N[2]);
      t.hexa(
        [
          U(C, -1, -1),
          U(C, 1, -1),
          U(C, 1, 1),
          U(C, -1, 1),
          U(M, -1, -1),
          U(M, 1, -1),
          U(M, 1, 1),
          U(M, -1, 1),
        ],
        L,
      );
    },
    A = (C, M, T, L, U) =>
      t.lathe(
        i * C * s,
        e * M * s,
        T.map(([N, k, H]) => [Fi(N) - Sn.pivotZ, k * s, H]),
        L,
        U,
      ),
    c = (C) => 650 - (C - 6) * 0.16,
    l = (C) => 2.1 - (C / 165) * 0.8,
    f = 10;
  for (let C = 0; C < f; C++) {
    let M = 1 + (C * 164) / f,
      T = 1 + ((C + 1) * 164) / f,
      L = (H) => {
        let W = l(H);
        return [
          r(H, 0.5, 567),
          r(H, W, 570),
          r(H, W, c(H) - 4),
          r(H, 0.4, c(H)),
          r(H, -0.4, c(H)),
          r(H, -W, c(H) - 4),
          r(H, -W, 570),
          r(H, -0.5, 567),
        ];
      },
      U = L(M),
      N = L(T),
      k = [
        [0, 1, 1],
        [0, 1, 0],
        [0, 1, -1],
        [0, 0, -1],
        [0, -1, -1],
        [0, -1, 0],
        [0, -1, 1],
        [0, 0, 1],
      ];
    for (let H = 0; H < 8; H++) {
      let W = (H + 1) % 8,
        O = k[H];
      t.quad(U[H], U[W], N[W], N[H], H === 1 || H === 5 ? Y.hull : Y.panel, [
        0,
        O[1] * e,
        O[2],
      ]);
    }
    for (let [H, W] of [
      [U, -1],
      [N, 1],
    ])
      if ((W < 0 && C === 0) || (W > 0 && C === f - 1))
        for (let O = 1; O < 7; O++)
          t.tri(H[0], H[O], H[O + 1], Y.panel, [W * i, 0, 0]);
  }
  let h = (C, M = Y.red) => {
    let T = C.map(([L, U]) => r(L, l(L) + 0.35, U));
    t.quad(T[0], T[1], T[2], T[3], M, [0, e, 0]);
  };
  (h([
    [125.6, 571],
    [125.6, 604],
    [101, 608.5],
    [101, 571],
  ]),
    h([
      [101, 603],
      [101, 608.5],
      [79.5, 614.5],
      [79.5, 609.5],
    ]),
    [116, 107.2, 98.4, 89.6, 81].forEach((C, M) =>
      h([
        [C + 1.9, 611.5 + M * 2],
        [C + 1.9, c(C) - 5],
        [C - 1.9, c(C) - 4.6],
        [C - 1.9, 612 + M * 2],
      ]),
    ),
    o(2, 34, -5, 5, 572, 652, Y.panel),
    o(32, 60, -4, 6.4, 566, 624, Y.hull2),
    o(33, 59, -3.4, 5.4, 624, 645, Y.panel),
    o(60, 71, -2.8, 4.4, 590, 625, Y.hull2),
    o(63, 69, 4, 5.2, 596, 618, Y.panel),
    o(36, 57, 6.2, 7.3, 570, 588, Y.hull),
    o(40, 54, 6.2, 7, 592, 618, Y.panel));
  for (let C = 0; C < 5; C++)
    o(34, 58, 5, 7, 625.5 + C * 4, 627.6 + C * 4, C % 2 ? Y.grey : Y.hull2);
  for (let C = 0; C < 4; C++)
    o(
      36 + C * 6,
      39 + C * 6,
      -5.2,
      -3.6,
      574 + C * 2,
      638,
      C % 2 ? Y.steel : Y.grey,
    );
  o(8, 26, -6.4, -4.8, 590, 640, Y.grey);
  let u = 18.2,
    d = 13.6;
  (A(
    u,
    d,
    [
      [572, 0, Y.black],
      [572, 13.6, Y.dark],
      [554, 15, Y.hull],
      [553, 15.6, Y.cap],
      [553.6, 16.5, Y.hull],
      [555.6, 16.7, Y.red],
      [558.8, 16.7, Y.hull],
      [575, 16.7, Y.steel],
      [576, 16.2, Y.hull],
      [577, 16.7, Y.hull],
      [598, 16.7, Y.hull2],
      [612, 16.6, Y.steel],
      [613, 15.9, Y.hull2],
      [614, 16.6, Y.hull2],
      [624, 16.2, Y.grey],
      [631, 12.8, Y.steel],
      [634, 11, Y.dark],
      [634, 0, Y.dark],
    ],
    24,
  ),
    A(
      u,
      d,
      [
        [555, 0, Y.grey],
        [555, 2, Y.panel],
        [557, 3.2, Y.grey],
        [571, 3.2, Y.grey],
      ],
      14,
    ));
  for (let [C, M] of [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ]) {
    let L = [u + C * 2, d + M * 2],
      U = [u + C * 14.6, d + M * 14.6];
    o(
      Math.min(L[0], U[0]) - (C ? 0 : 0.75),
      Math.max(L[0], U[0]) + (C ? 0 : 0.75),
      Math.min(L[1], U[1]) - (M ? 0 : 0.75),
      Math.max(L[1], U[1]) + (M ? 0 : 0.75),
      555.5,
      558,
      Y.panel,
    );
  }
  (o(u - 6, u + 6, d + 15, d + 17.2, 579, 595, Y.hull2),
    o(u - 5, u + 5, d + 15, d + 17, 600, 610, Y.panel),
    o(u + 14.6, u + 17.1, d - 4, d + 7, 580, 606, Y.hull2));
  let m = 19.3,
    g = 26;
  A(
    m,
    g,
    [
      [598, 0, Y.grey],
      [600, 7.5, Y.grey],
      [614, 10.4, Y.panel],
      [638, 10.6, Y.steel],
      [639, 9.6, Y.grey],
      [656, 9.6, Y.steel],
      [656.6, 10.7, Y.panel],
      [666, 10.7, Y.steel],
      [667, 10.1, Y.panel],
      [668, 10.7, Y.panel],
      [676, 10.7, Y.dark],
      [677, 9.8, Y.dark],
      [679, 11.4, Y.panel],
      [683, 12, Y.hull2],
      [686, 11.6, Y.panel],
      [700, 11.2, Y.grey],
      [704, 10.4, Y.panel],
      [704, 9.4, Y.dark],
      [697, 8.6, Y.black],
      [697, 0, Y.black],
    ],
    20,
    (C, M, T) => (C === 15 && M % 2 ? Y.grey : T),
  );
  for (let C = 0; C < 9; C++) {
    let M = (C / 9) * tau,
      T = m + Math.cos(M) * 9.7,
      L = g + Math.sin(M) * 9.7;
    o(
      T - 1,
      T + 1,
      L - 1,
      L + 1,
      641 + (C % 3) * 2,
      654 - (C % 2) * 4,
      C % 2 ? Y.panel : Y.steel,
    );
  }
  let p = [i * m * s, e * g * s],
    v = Fi(698) - Sn.pivotZ;
  n.lathe(
    p[0],
    p[1],
    [
      [v, 8.6 * s, 14693530],
      [v, 7 * s, 16754396],
      [v, 3 * s, 16769268],
      [v, 0, 0],
    ],
    24,
    (C, M, T) => (C === 1 && M % 2 ? 15757248 : T),
  );
  let B = Fi(705) - Sn.pivotZ;
  for (let [C, M, T] of [
    [7, 10.5, 6951492],
    [10.5, 13, 3803686],
    [13, 16, 1508368],
  ])
    n.lathe(
      p[0],
      p[1],
      [
        [B, M * s, T],
        [B, C * s, T],
      ],
      20,
    );
  let E = Sn.muzzleX / s,
    x = Sn.muzzleY / s,
    P = i * e > 0,
    b = i < 0 && e > 0 ? Y.tan : Y.hull2,
    Q = [];
  for (let C = 0; C <= 24; C++) Q.push([475 + C * 2.96, 3, Y.hull]);
  (A(
    E,
    x,
    [
      [391.5, 0, Y.steel],
      [391.5, 0.75, Y.steel],
      [419, 1.1, Y.grey],
      [419, 2.6, Y.hull],
      [421, 4.9, Y.hull],
      [426, 4.9, Y.grey],
      [426, 2, Y.hull],
      [474, 2, Y.hull],
    ],
    10,
  ),
    A(E, x, [[474, 2, Y.grey], ...Q], 12, (C, M, T) =>
      C > 0 && P ? ((M / 12 + C / 6) % 1 < 0.45 ? 7570063 : Y.cap) : T,
    ),
    A(
      E,
      x,
      [
        [546, 3, b],
        [546, 8.8, b],
        [547, 9.6, b],
        [552, 9.6, Y.steel],
        [552, 7, Y.grey],
        [558, 7, Y.steel],
        [558.6, 8.2, Y.hull],
        [576, 8.4, Y.steel],
        [577, 8, Y.hull],
        [578, 8.4, Y.hull2],
        [606, 8.4, Y.steel],
        [607, 7.9, Y.hull],
        [608, 8.4, Y.hull],
        [620, 8.2, Y.steel],
        [620.6, 5.6, Y.frame],
        [627, 5.2, Y.steel],
        [630, 3.6, Y.dark],
        [630, 0, Y.dark],
      ],
      18,
      (C, M, T) => (C === 4 ? (M % 2 ? Y.dark : Y.panel) : T),
    ));
  for (let C of [-1, 1])
    (a([E, x + C * 4, 420], [E, x + C * 7.4, 416], 0.7, Y.panel),
      a([E, x + C * 7.4, 416], [E, x + C * 7.8, 412], 0.6, Y.panel),
      a([E, x + C * 7.8, 412], [E, x + C * 6.6, 409.5], 0.45, Y.panel));
  return (
    o(E - 2.6, E + 2.6, x + 7.4, x + 9.4, 562, 604, Y.panel),
    o(E - 1.2, E + 1.2, x + 9, x + 10.2, 570, 598, Y.grey),
    o(E + 7, E + 9.2, x - 2, x + 2, 564, 602, Y.hull2),
    o(E + 8.8, E + 9.8, x - 1, x + 1, 580, 596, Y.steel),
    o(E - 4, E + 4, 0, 3, 568, 622, Y.panel),
    {
      mesh: new THREE.Mesh(t.geometry(), rv),
      glowMesh: new THREE.Mesh(n.geometry(), h2),
    }
  );
}
function p2() {
  let i = pw();
  u2(i);
  let e = new THREE.Mesh(i.geometry(), rv),
    t = new THREE.Group();
  t.add(e);
  for (let n of [-1, 1])
    for (let s of [-1, 1]) {
      let r = new THREE.Group();
      ((r.name = "xwPivot"),
        r.position.set(n * Sn.pivotX, s * Sn.pivotY, Sn.pivotZ),
        (r.rotation.z = n * s * Sn.foil));
      let o = d2(n, s);
      (r.add(o.mesh, o.glowMesh), t.add(r));
    }
  return t;
}
var g2 = p2();
function ov() {
  let i = g2.clone();
  return (
    (i.userData.wings = i.children.filter((e) => e.name === "xwPivot")),
    i
  );
}
function el(i, e) {
  for (let t of i.userData.wings || [])
    t.rotation.z =
      Math.sign(t.position.x) *
      Math.sign(t.position.y) *
      (e ? Sn.foil : Sn.foilClosed);
}
var sortie = null,
  combatPaused = !1,
  boardMode = "",
  choice = loadChoice(),
  e0 = { index: 0, mode: "" },
  battleRandom = () => Math.random(),
  bolts = [],
  m2 = new THREE.CylinderGeometry(1, 1, 1, 6),
  w2 = new THREE.CylinderGeometry(1, 1, 1, 16),
  v2 = {
    red: new THREE.MeshBasicMaterial({ color: 5111642 }),
    green: new THREE.MeshBasicMaterial({ color: 5111642 }),
    player: new THREE.MeshBasicMaterial({ color: 16726826 }),
    ally: new THREE.MeshBasicMaterial({ color: 16726826 }),
    tie: new THREE.MeshBasicMaterial({ color: 5111642 }),
    capital: new THREE.MeshBasicMaterial({ color: 5111642 }),
    torpedo: new THREE.MeshBasicMaterial({ color: 14218239 }),
  },
  enemies = [],
  allies = [],
  mi = [],
  fA = [],
  B2 = new THREE.IcosahedronGeometry(1, 1),
  E2 = new THREE.MeshStandardMaterial({
    color: 8222059,
    roughness: 0.95,
    flatShading: !0,
  }),
  C2 = Y1,
  FQ = (() => {
    let i = document.createElement("canvas");
    i.width = i.height = 64;
    let e = i.getContext("2d");
    return (
      (e.strokeStyle = "white"),
      (e.lineWidth = 5),
      e.strokeRect(8, 8, 48, 48),
      new THREE.CanvasTexture(i)
    );
  })();
function xs(i, e = 1, t = 16756810, n = !1) {
  !n &&
    coop.role === "host" &&
    coop.connected &&
    coop.inMission &&
    Rn({ t: "boom", p: [pt(i.x), pt(i.y), pt(i.z)], sz: pt(e), col: t });
  let s = new THREE.Mesh(
    new THREE.SphereGeometry(1, 10, 8),
    new THREE.MeshBasicMaterial({
      color: t,
      transparent: !0,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: !1,
    }),
  );
  (s.position.copy(i),
    (s.userData = { age: 0, size: e }),
    combatRoot.add(s),
    fA.push(s));
}
var hA = [],
  M2 = [
    new THREE.MeshBasicMaterial({ color: wn }),
    new THREE.MeshBasicMaterial({ color: amber }),
  ];
function kC(i, e = !1, t = null) {
  !e &&
    coop.role === "host" &&
    coop.connected &&
    coop.inMission &&
    Rn({ t: "boom", fx: "tie", p: [pt(i.x), pt(i.y), pt(i.z)], sound: t });
  spawnTieBurst(i, combatRoot, hA, battleRandom);
}
function spawnTieBurst(i, root, bursts, random) {
  let n = Fh(root, wn),
    s = Fh(root, 11196415);
  (n.position.copy(i), s.position.copy(i));
  let r = [];
  for (let o = 0; o < 20; o++) {
    let a = new THREE.Mesh(box, M2[o % 3 ? 1 : 0]);
    (a.scale.set(0.049, 0.047, 0.265),
      a.position.copy(i),
      (a.vel = new Vec3().randomDirection().multiplyScalar(2 + random() * 10)),
      (a.life = 0.34 + random() * 0.544),
      a.lookAt(i.clone().add(a.vel)),
      root.add(a),
      r.push(a));
  }
  bursts.push({ star: n, cloud: s, shards: r, age: -0.045 });
}
function advanceTieBursts(i, root, bursts) {
  for (let e = bursts.length - 1; e >= 0; e--) {
    let t = bursts[e];
    t.age += i;
    let n = t.age;
    ((t.star.visible = n >= 0 && n < 0.53),
      (t.cloud.visible = n >= 0 && n < 1.19),
      t.cloud.visible &&
        (t.star.scale.setScalar(4 + Math.min(0.24, n) * 20),
        (t.star.material.opacity = Math.max(0, 1 - n * 1.89)),
        t.cloud.scale.setScalar(2 + Math.sqrt(n) * 10),
        (t.cloud.material.opacity = Math.max(0, 1 - n * 0.84))));
    let s = !1;
    for (let r of t.shards)
      r.visible &&
        (r.position.addScaledVector(r.vel, i),
        (r.life -= i),
        (r.visible = r.life > 0),
        (r.rotation.x += i * 7),
        r.visible && (s = !0));
    n >= 1.19 &&
      !s &&
      (root.remove(t.star, t.cloud, ...t.shards),
      t.star.material.dispose(),
      t.cloud.material.dispose(),
      bursts.splice(e, 1));
  }
}
function y2() {
  for (let i of hA) combatRoot.remove(i.star, i.cloud, ...i.shards);
  hA.length = 0;
}
function GC(i) {
  advanceTieBursts(i, combatRoot, hA);
  for (let e = fA.length - 1; e >= 0; e--) {
    let t = fA[e],
      n = t.userData;
    n.age += i;
    let s = n.age / 0.7;
    (t.scale.setScalar(n.size * (0.4 + s * 2.4)),
      (t.material.opacity = Math.max(0, 0.95 * (1 - s))),
      s >= 1 && (combatRoot.remove(t), t.material.dispose(), fA.splice(e, 1)));
  }
}
var t0 = {
  fighter: { hp: 2, speed: 15, damage: 4, radius: 1.9, score: 100, scale: 1 },
  interceptor: {
    hp: 2,
    speed: 22,
    damage: 3,
    radius: 1.9,
    score: 150,
    scale: 0.95,
  },
  bomber: { hp: 3, speed: 10, damage: 7, radius: 2.3, score: 250, scale: 1.15 },
};
function av(i, e, t) {
  let n = t0[i],
    s = difficultyById(sortie.diff),
    r = C2.clone();
  (r.scale.setScalar(n.scale),
    i === "bomber" && r.scale.set(1.15, 1.15, 1.35),
    i === "interceptor" &&
      r.traverse((a) => {
        a.isInstancedMesh || a.isMesh;
      }),
    r.position.copy(e),
    combatRoot.add(r));
  let o = {
    id: ++MM,
    kind: i,
    model: r,
    hp: Math.ceil(n.hp * s.hull),
    maxHp: Math.ceil(n.hp * s.hull),
    alive: !0,
    vel: new Vec3(),
    cool: 1 + battleRandom() * 2,
    target: null,
    phase: battleRandom() * tau,
    radius: n.radius,
    hitFlash: 0,
    pref: t || null,
    age: 0,
  };
  return (
    e && e.dualSide !== void 0 && (o.dualSide = e.dualSide),
    enemies.push(o),
    o
  );
}
function D2(i) {
  let e = ov();
  (el(e, !0), combatRoot.add(e));
  let t = i % 2 ? 1 : -1;
  e.position.set(t * (14 + i * 5), 4 + i * 2, 16 + i * 4);
  let n = {
    model: e,
    hp: 4,
    alive: !0,
    cool: 1 + i,
    target: null,
    vel: new Vec3(),
    radius: 2.2,
    phase: i * 2.1,
    respawn: 0,
  };
  return (allies.push(n), n);
}
function NC(i, e, t) {
  let n = new THREE.Mesh(B2, E2);
  (n.position.copy(i),
    n.scale.setScalar(t),
    n.rotation.set(battleRandom() * 3, battleRandom() * 3, 0),
    combatRoot.add(n));
  let s = {
    id: ++MM,
    model: n,
    vel: e,
    size: t,
    hp: t > 3 ? 2 : 1,
    alive: !0,
    spin: battleRandom() - 0.5,
  };
  return (mi.push(s), s);
}
function P2() {
  let i = new THREE.Group();
  (cs(i, box, 0, 0, 0, 3.2, 1.6, 16, 13225165),
    cs(i, box, 0, 0, 8.6, 1.6, 1, 2.4, 11909563),
    cs(i, box, 0, 1.5, -4.5, 1.4, 1.6, 2.6, 14146010));
  for (let n of [-1, 1])
    (cs(i, box, n * 2.4, 0, -3, 1.8, 0.5, 5, 10396582),
      (cs(i, cylinder, n * 1, 0, -8.3, 0.6, 0.5, 0.6, 6469375).rotation.x =
        half));
  cs(i, box, 0, 0.1, 1, 3.3, 0.3, 6, 9120292);
  let e = HC(i),
    t = new THREE.Group();
  return (t.add(e), t);
}
var Fp = null;
function T2() {
  if (Fp) return Fp;
  let i = 19800521,
    e = () => (i = (Math.imul(i, 1664525) + 1013904223) >>> 0) / 4294967296,
    t = 1024,
    n = () => {
      let d = document.createElement("canvas");
      return ((d.width = d.height = t), [d, d.getContext("2d")]);
    },
    [s, r] = n(),
    [o, a] = n(),
    [A, c] = n();
  ((r.fillStyle = "#d2d8df"),
    r.fillRect(0, 0, t, t),
    (a.fillStyle = "#808080"),
    a.fillRect(0, 0, t, t),
    (c.fillStyle = "#989898"),
    c.fillRect(0, 0, t, t));
  let l = ["#bfc7d0", "#c8cfd8", "#d2d8df", "#dbe0e6", "#e2e6eb", "#b4bcc6"],
    f = 32,
    h = 48;
  for (let d = 0; d < t; d += h)
    for (let m = 0; m < t; m += f) {
      let g = e() < 0.35 ? f * 2 : f,
        p = e() < 0.25 ? h * 2 : h,
        v = l[Math.floor(e() * l.length)];
      ((r.fillStyle = v), r.fillRect(m + 1, d + 1, g - 2, p - 2));
      let B = 114 + Math.floor(e() * 28);
      ((a.fillStyle = `rgb(${B},${B},${B})`),
        a.fillRect(m + 1, d + 1, g - 2, p - 2));
      let E = 136 + Math.floor(e() * 36);
      ((c.fillStyle = `rgb(${E},${E},${E})`),
        c.fillRect(m + 1, d + 1, g - 2, p - 2));
    }
  ((r.strokeStyle = "rgba(58,66,76,0.42)"),
    (r.lineWidth = 1.4),
    (a.strokeStyle = "#3a3a3a"),
    (a.lineWidth = 1.6));
  for (let d = 0; d <= t; d += f)
    (r.beginPath(),
      r.moveTo(d, 0),
      r.lineTo(d, t),
      r.stroke(),
      a.beginPath(),
      a.moveTo(d, 0),
      a.lineTo(d, t),
      a.stroke());
  for (let d = 0; d <= t; d += h)
    (r.beginPath(),
      r.moveTo(0, d),
      r.lineTo(t, d),
      r.stroke(),
      a.beginPath(),
      a.moveTo(0, d),
      a.lineTo(t, d),
      a.stroke());
  for (let d = 0; d < 220; d++) {
    let m = Math.floor(e() * (t / 16)) * 16,
      g = Math.floor(e() * (t / 16)) * 16,
      p = 8 + Math.floor(e() * 24),
      v = 6 + Math.floor(e() * 18);
    ((r.fillStyle =
      e() < 0.5 ? "rgba(110,120,132,0.28)" : "rgba(235,240,246,0.32)"),
      r.fillRect(m, g, p, v),
      (a.fillStyle = e() < 0.5 ? "#666666" : "#9c9c9c"),
      a.fillRect(m, g, p, v));
  }
  let u = (d, m) => {
    let g = new THREE.CanvasTexture(d);
    return (
      (g.wrapS = g.wrapT = THREE.RepeatWrapping),
      (g.anisotropy = 4),
      m && (g.colorSpace = THREE.SRGBColorSpace),
      g
    );
  };
  return (
    (Fp = { map: u(s, !0), bumpMap: u(o, !1), roughnessMap: u(A, !1) }),
    Fp
  );
}
function buildFalcon() {
  let i = new THREE.Group(),
    e = T2(),
    t = new THREE.MeshStandardMaterial({
      color: 15133680,
      map: e.map,
      bumpMap: e.bumpMap,
      bumpScale: 0.14,
      roughnessMap: e.roughnessMap,
      metalness: 0.22,
      roughness: 0.6,
    }),
    n = new THREE.MeshStandardMaterial({
      color: 14476008,
      map: e.map,
      bumpMap: e.bumpMap,
      bumpScale: 0.1,
      roughnessMap: e.roughnessMap,
      metalness: 0.24,
      roughness: 0.56,
    }),
    s = new THREE.MeshStandardMaterial({
      color: 3423044,
      metalness: 0.42,
      roughness: 0.68,
    }),
    r = new THREE.MeshStandardMaterial({
      color: 5133920,
      metalness: 0.48,
      roughness: 0.5,
    }),
    o = new THREE.MeshStandardMaterial({
      color: 9344930,
      metalness: 0.3,
      roughness: 0.54,
    }),
    a = new THREE.MeshStandardMaterial({
      color: 14213094,
      metalness: 0.28,
      roughness: 0.44,
      flatShading: !0,
    }),
    A = new THREE.MeshStandardMaterial({
      color: 1186082,
      metalness: 0.65,
      roughness: 0.25,
    }),
    c = new THREE.MeshStandardMaterial({
      color: 592913,
      metalness: 0.2,
      roughness: 0.92,
    }),
    l = new THREE.MeshBasicMaterial({ color: 13430015 }),
    f = new THREE.MeshBasicMaterial({ color: 16772296 }),
    h = new THREE.MeshBasicMaterial({ color: 5817599 }),
    u = new THREE.MeshBasicMaterial({ color: 15399423 });
  function d(j, ee, K, we, ye) {
    let ve = K[0] - ee[0],
      Ie = K[1] - ee[1],
      Ge = K[2] - ee[2],
      rt = we[0] - ee[0],
      Bt = we[1] - ee[1],
      mt = we[2] - ee[2],
      $e = Ie * mt - Ge * Bt,
      Vt = Ge * rt - ve * mt,
      Mt = ve * Bt - Ie * rt;
    $e * ye[0] + Vt * ye[1] + Mt * ye[2] >= 0
      ? j.push([ee, K, we])
      : j.push([ee, we, K]);
  }
  function m(j, ee, K, we, ye, ve) {
    (d(j, ee, K, we, ve), d(j, ee, we, ye, ve));
  }
  function g(j, ee, K = 1 / 26) {
    let we = [],
      ye = [];
    for (let [Ie, Ge, rt] of j) {
      we.push(Ie[0], Ie[1], Ie[2], Ge[0], Ge[1], Ge[2], rt[0], rt[1], rt[2]);
      let Bt = Ge[0] - Ie[0],
        mt = Ge[1] - Ie[1],
        $e = Ge[2] - Ie[2],
        Vt = rt[0] - Ie[0],
        Mt = rt[1] - Ie[1],
        Cn = rt[2] - Ie[2],
        li = Math.abs(mt * Cn - $e * Mt),
        Pn = Math.abs($e * Vt - Bt * Cn),
        Ks = Math.abs(Bt * Mt - mt * Vt);
      Pn >= li && Pn >= Ks
        ? ye.push(
            Ie[0] * K + 0.5,
            Ie[2] * K + 0.5,
            Ge[0] * K + 0.5,
            Ge[2] * K + 0.5,
            rt[0] * K + 0.5,
            rt[2] * K + 0.5,
          )
        : li >= Ks
          ? ye.push(
              Ie[2] * K + 0.5,
              Ie[1] * K + 0.5,
              Ge[2] * K + 0.5,
              Ge[1] * K + 0.5,
              rt[2] * K + 0.5,
              rt[1] * K + 0.5,
            )
          : ye.push(
              Ie[0] * K + 0.5,
              Ie[1] * K + 0.5,
              Ge[0] * K + 0.5,
              Ge[1] * K + 0.5,
              rt[0] * K + 0.5,
              rt[1] * K + 0.5,
            );
    }
    let ve = new THREE.BufferGeometry();
    return (
      ve.setAttribute("position", new THREE.Float32BufferAttribute(we, 3)),
      ve.setAttribute("uv", new THREE.Float32BufferAttribute(ye, 2)),
      ve.computeVertexNormals(),
      new THREE.Mesh(ve, ee)
    );
  }
  function p(j, ee, K, we, ye, ve, Ie, Ge, rt) {
    let Bt = [-we, Ge, ee],
      mt = [we, Ge, ee],
      $e = [-ye, rt, K],
      Vt = [ye, rt, K],
      Mt = [-we, ve, ee],
      Cn = [we, ve, ee],
      li = [-ye, Ie, K],
      Pn = [ye, Ie, K];
    (m(j, Bt, $e, Vt, mt, [0, 1, 0]),
      m(j, Mt, Cn, Pn, li, [0, -1, 0]),
      m(j, Bt, mt, Cn, Mt, [0, 0, 1]),
      m(j, Vt, $e, li, Pn, [0, 0, -1]),
      m(j, mt, Vt, Pn, Cn, [1, 0, 0]),
      m(j, $e, Bt, Mt, li, [-1, 0, 0]));
  }
  let v = 34,
    B = -32,
    E = 0.55,
    x = 20.5,
    P = 0.3,
    b = 3.25,
    Q = 0.16,
    C = 0.62,
    M = -0.26,
    T = -2.65,
    L = 1.1,
    U = 0.16,
    N = 0.56,
    k = [],
    H = [],
    W = [0, P, v],
    O = [0, b, B],
    Ae = [0, M, v],
    ue = [0, T, B],
    xe = [E, Q, v],
    ft = [x, C, B],
    St = [-E, Q, v],
    Qt = [-x, C, B],
    Dt = [E, -Q, v],
    se = [x, -C, B],
    fe = [-E, -Q, v],
    Oe = [-x, -C, B],
    st = [E - U, Q * N, v - 0.15],
    Ze = [x - L, C * N, B + 0.15],
    bt = [E - U, -Q * N, v - 0.15],
    tn = [x - L, -C * N, B + 0.15],
    V = [-(E - U), Q * N, v - 0.15],
    he = [-(x - L), C * N, B + 0.15],
    ce = [-(E - U), -Q * N, v - 0.15],
    oe = [-(x - L), -C * N, B + 0.15];
  (m(k, W, xe, ft, O, [0.15, 1, 0.05]),
    m(k, W, O, Qt, St, [-0.15, 1, 0.05]),
    m(k, Ae, ue, se, Dt, [0.15, -1, 0.05]),
    m(k, Ae, fe, Oe, ue, [-0.15, -1, 0.05]),
    d(k, W, xe, Dt, [0, 0, 1]),
    d(k, W, Dt, Ae, [0, 0, 1]),
    d(k, W, Ae, fe, [0, 0, 1]),
    d(k, W, fe, St, [0, 0, 1]),
    d(k, O, Qt, Oe, [0, 0, -1]),
    d(k, O, Oe, ue, [0, 0, -1]),
    d(k, O, ue, se, [0, 0, -1]),
    d(k, O, se, ft, [0, 0, -1]),
    m(H, xe, ft, Ze, st, [0, -1, 0]),
    m(H, st, Ze, tn, bt, [1, 0, 0]),
    m(H, bt, tn, se, Dt, [0, 1, 0]),
    m(H, Qt, St, V, he, [0, -1, 0]),
    m(H, he, V, ce, oe, [-1, 0, 0]),
    m(H, oe, ce, fe, Oe, [0, 1, 0]));
  let re = g(k, t, 1 / 24),
    Se = g(H, s, 1 / 20);
  (i.add(re, Se), (i.userData.hullMesh = re));
  let de = new THREE.Group(),
    De = new THREE.Group(),
    ht = new THREE.Group(),
    wt = new THREE.BoxGeometry(0.45, 0.55, 0.24),
    R = new THREE.BoxGeometry(0.14, 0.14, 0.65),
    y = Math.atan2(x - E, v - B);
  for (let j of [-1, 1])
    for (let ee = 2; ee <= 15; ee++) {
      let K = ee / 16,
        we = v + (B - v) * K,
        ye = E + (x - E) * K,
        ve = U + (L - U) * K,
        Ie = Q + (C - Q) * K,
        Ge = new THREE.Mesh(wt, r);
      if (
        (Ge.position.set(j * (ye - ve * 0.65), 0, we),
        Ge.scale.set(1, Ie * 1.25, 1),
        (Ge.rotation.y = j * -y),
        de.add(Ge),
        ee >= 3 && ee <= 14)
      ) {
        let rt = new THREE.Mesh(R, ee % 3 === 0 ? f : l);
        (rt.position.set(j * (ye - ve * 0.92), ee % 2 ? 0.08 : -0.08, we + 1.4),
          (rt.rotation.y = j * -y),
          (ee % 3 === 0 ? ht : De).add(rt));
      }
    }
  i.add(de);
  let _ = [],
    Z = 27.5,
    le = 6.5,
    te = (j) => P + ((v - j) / (v - B)) * (b - P);
  (p(
    _,
    Z,
    le,
    0.35,
    1.55,
    te(Z) - 0.35,
    te(le) - 0.45,
    te(Z) + 0.25,
    te(le) + 0.55,
  ),
    i.add(g(_, n, 1 / 20)));
  let Je = new THREE.Group(),
    Be = [],
    et = [
      [7.5, -29.4, 3.1, 12.2, 1.25, 4.55],
      [-0.5, -27.8, 2.7, 9.3, 4.55, 5.95],
      [-7.8, -26.2, 2.4, 6.7, 5.95, 7.2],
      [-13, -24.6, 2.1, 4.7, 7.2, 8.3],
    ];
  for (let [j, ee, K, we, ye, ve] of et) {
    let Ie = [-K * 0.94, ve, j - 0.35],
      Ge = [K * 0.94, ve, j - 0.35],
      rt = [-we * 0.96, ve, ee + 0.25],
      Bt = [we * 0.96, ve, ee + 0.25],
      mt = [-K, ye, j],
      $e = [K, ye, j],
      Vt = [-we, ye, ee],
      Mt = [we, ye, ee];
    (m(Be, Ie, rt, Bt, Ge, [0, 1, 0]),
      m(Be, Ie, Ge, $e, mt, [0, 0, 1]),
      m(Be, Bt, rt, Vt, Mt, [0, 0, -1]),
      m(Be, Ge, Bt, Mt, $e, [1, 0, 0]),
      m(Be, rt, Ie, mt, Vt, [-1, 0, 0]));
    let Cn = ye + (ve - ye) * 0.55,
      li = j - ee,
      Pn = Math.atan2(we - K, li);
    for (let cn of [-1, 1]) {
      let Gi = Math.max(3, Math.floor(li / 4.2));
      for (let fi = 0; fi < Gi; fi++) {
        let Ci = (fi + 0.5) / Gi,
          Mi = j - 1.4 - Ci * (li - 2.8),
          ol = (j - Mi) / li,
          Xr = K + (we - K) * ol,
          VM = cn * (Xr * 0.975),
          S0 = new THREE.Mesh(
            new THREE.BoxGeometry(0.14, 0.14, 0.62),
            fi % 3 === 0 ? f : l,
          );
        (S0.position.set(VM, Cn, Mi),
          (S0.rotation.y = cn * -Pn),
          (fi % 3 === 0 ? ht : De).add(S0));
      }
    }
    let Ks = new THREE.Mesh(new THREE.BoxGeometry(K * 1.15, 0.12, 0.12), l);
    (Ks.position.set(0, Cn, j - 0.12), De.add(Ks));
  }
  i.add(g(Be, n, 1 / 20));
  let tt = [
    [0, 4.74, 3.2, 2.2, 0.38, 3.6],
    [0, 6.12, -4.5, 2.6, 0.36, 3.2],
    [0, 7.38, -10.8, 2.4, 0.38, 2.8],
    [-4.8, 4.72, -14, 1.3, 0.38, 8.5],
    [4.8, 4.72, -14, 1.3, 0.38, 8.5],
    [-3.6, 6.1, -18.5, 1, 0.34, 6],
    [3.6, 6.1, -18.5, 1, 0.34, 6],
    [0, 4.72, -26.5, 9, 0.48, 2],
    [0, 6.1, -25.2, 6.6, 0.44, 1.6],
  ];
  for (let [j, ee, K, we, ye, ve] of tt) {
    let Ie = new THREE.Mesh(new THREE.BoxGeometry(we, ye, ve), o);
    (Ie.position.set(j, ee, K), Je.add(Ie));
  }
  let ge = new THREE.BoxGeometry(1.15, 0.65, 1.35),
    He = new THREE.CylinderGeometry(0.09, 0.11, 1.4, 6);
  He.rotateX(half);
  let ct = [-5, -9.8, -14.6, -19.4];
  for (let j of [-1, 1])
    for (let ee = 0; ee < ct.length; ee++) {
      let K = ct[ee],
        we = (7.5 - K) / (7.5 - -29.4),
        ye = j * (3.1 + (12.2 - 3.1) * we - 0.85),
        ve = new THREE.Mesh(ge, r);
      (ve.position.set(ye, 4.82, K), Je.add(ve));
      for (let Ie of [-0.24, 0.24]) {
        let Ge = new THREE.Mesh(He, o);
        (Ge.position.set(ye + Ie, 4.95, K + 0.9), Je.add(Ge));
      }
    }
  i.add(Je);
  let qe = new THREE.Group(),
    Re = [],
    Ct = [-2.05, 8.2, -19.8],
    G = [2.05, 8.2, -19.8],
    Ee = [-1.85, 8.2, -16],
    be = [1.85, 8.2, -16],
    We = [-1.65, 11.75, -19],
    pe = [1.65, 11.75, -19],
    ae = [-1.5, 11.75, -15.6],
    Xe = [1.5, 11.75, -15.6];
  (m(Re, ae, Xe, be, Ee, [0, 0, 1]),
    m(Re, pe, We, Ct, G, [0, 0, -1]),
    m(Re, Xe, pe, G, be, [1, 0, 0]),
    m(Re, We, ae, Ee, Ct, [-1, 0, 0]),
    m(Re, ae, We, pe, Xe, [0, 1, 0]),
    qe.add(g(Re, n, 1 / 14)));
  for (let j of [-1, 1])
    for (let ee of [-18.6, -17.4, -16.4]) {
      let K = new THREE.Mesh(new THREE.BoxGeometry(0.26, 3.3, 0.34), o);
      (K.position.set(j * 1.72, 9.95, ee), (K.rotation.x = 0.14), qe.add(K));
    }
  let vt = new THREE.Mesh(new THREE.BoxGeometry(0.88, 3.1, 0.24), s);
  (vt.position.set(0, 9.95, -15.72), (vt.rotation.x = 0.11), qe.add(vt));
  let Nt = [],
    Rt = 11.65,
    Ti = 13.45,
    ts = -19.3,
    yA = -15.5;
  p(Nt, yA, ts, 4.2, 4.2, Rt, Rt, Ti, Ti);
  for (let j of [-1, 1]) {
    let ee = j * 4.15,
      K = j * 6.45,
      we = [ee, Ti, yA],
      ye = [ee, Ti, ts],
      ve = [ee, Rt, yA],
      Ie = [ee, Rt, ts],
      Ge = [K, Ti - 0.32, -16.25],
      rt = [K, Ti - 0.32, -18.55],
      Bt = [K, Rt + 0.32, -16.25],
      mt = [K, Rt + 0.32, -18.55];
    (m(Nt, we, ye, rt, Ge, [0, 1, 0]),
      m(Nt, ve, Bt, mt, Ie, [0, -1, 0]),
      m(Nt, we, Ge, Bt, ve, [0, 0, 1]),
      m(Nt, rt, ye, Ie, mt, [0, 0, -1]),
      m(Nt, Ge, rt, mt, Bt, [j, 0, 0]));
  }
  qe.add(g(Nt, t, 1 / 16));
  let Br = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.28, 0.65), o);
  (Br.position.set(0, 13.38, -15.32), qe.add(Br));
  let DA = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.48, 0.22), A);
  (DA.position.set(0, 12.52, -15.44), qe.add(DA));
  for (let j = -3; j <= 3; j++) {
    let ee = new THREE.Mesh(
      new THREE.BoxGeometry(0.72, 0.16, 0.08),
      j === 0 ? f : l,
    );
    (ee.position.set(j * 1.02, 12.52, -15.32), (j === 0 ? ht : De).add(ee));
  }
  let il = new THREE.Mesh(new THREE.BoxGeometry(6.8, 1.15, 0.85), r);
  (il.position.set(0, 12.5, -19.55), qe.add(il));
  let sl = new THREE.Mesh(new THREE.BoxGeometry(0.72, 2.85, 0.68), o);
  (sl.position.set(0, 14.85, -17.4), qe.add(sl));
  let ga = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.24, 0.26), r);
  (ga.position.set(0, 15.85, -17.4), qe.add(ga));
  let rl = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.18, 0.22), o);
  (rl.position.set(0, 16.32, -17.4), qe.add(rl));
  for (let j of [-1, 1]) {
    let ee = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.65, 0.16), r);
    (ee.position.set(j * 1.22, 15.85, -17.4), qe.add(ee));
  }
  let PA = new THREE.CylinderGeometry(0.95, 1.12, 0.34, 8),
    ru = new THREE.CylinderGeometry(0.68, 0.8, 0.72, 8),
    ou = new THREE.IcosahedronGeometry(1.38, 1),
    au = new THREE.TorusGeometry(1.36, 0.08, 6, 16);
  for (let j of [-1, 1]) {
    let ee = j * 3.8,
      K = -17.4,
      we = new THREE.Mesh(PA, r);
    we.position.set(ee, 13.55, K);
    let ye = new THREE.Mesh(ru, o);
    ye.position.set(ee, 13.95, K);
    let ve = new THREE.Mesh(ou, a);
    ve.position.set(ee, 14.95, K);
    let Ie = new THREE.Mesh(au, r);
    (Ie.position.set(ee, 14.95, K), (Ie.rotation.x = half));
    let Ge = new THREE.Mesh(au, r);
    (Ge.position.set(ee, 14.95, K), qe.add(we, ye, ve, Ie, Ge));
  }
  i.add(qe);
  let Jr = new THREE.Group(),
    T0 = new THREE.MeshStandardMaterial({
      color: 4936541,
      metalness: 0.52,
      roughness: 0.46,
      side: THREE.DoubleSide,
    }),
    Au = new THREE.Mesh(new THREE.BoxGeometry(20.6, 2.8, 2.4), s);
  (Au.position.set(0, 0.05, -31.1), Jr.add(Au));
  let cu = new THREE.Mesh(new THREE.BoxGeometry(19, 0.36, 1.6), o);
  cu.position.set(0, 1.62, -31.5);
  let lu = new THREE.Mesh(new THREE.BoxGeometry(19, 0.36, 1.6), o);
  (lu.position.set(0, -1.48, -31.5), Jr.add(cu, lu));
  let S = (j, ee, K, we) => {
    let ve = -32.85 + we * 0.5,
      Ie = new THREE.Mesh(
        new THREE.CylinderGeometry(K * 1.06, K * 0.96, we, 24, 1, !0),
        T0,
      );
    ((Ie.rotation.x = half), Ie.position.set(j, ee, ve), Jr.add(Ie));
    let Ge = new THREE.Mesh(
      new THREE.TorusGeometry(K * 0.98, K * 0.11, 8, 24),
      o,
    );
    (Ge.position.set(j, ee, -32.85), Jr.add(Ge));
    let rt = new THREE.Mesh(new THREE.CircleGeometry(K * 0.94, 24), c);
    ((rt.rotation.y = P), rt.position.set(j, ee, -32.85 + 0.38), Jr.add(rt));
    let Bt = new THREE.Mesh(new THREE.CircleGeometry(K * 0.8, 24), h);
    ((Bt.rotation.y = P), Bt.position.set(j, ee, -32.85 + 0.28));
    let mt = new THREE.Mesh(new THREE.CircleGeometry(K * 0.52, 20), u);
    ((mt.rotation.y = P),
      mt.position.set(j, ee, -32.85 + 0.22),
      Jr.add(Bt, mt));
  };
  for (let j of [-6.8, 0, 6.8]) S(j, 0.05, 1.85, 2.2);
  for (let j of [-3.4, 3.4]) for (let ee of [-0.95, 1.02]) S(j, ee, 0.66, 1.9);
  i.add(Jr);
  let q = new THREE.Group(),
    J = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.5, 0.65, 12), o);
  (J.position.set(0, -2.05, -16.5), q.add(J));
  let X = new THREE.Mesh(new THREE.SphereGeometry(3.85, 20, 12), a);
  (X.scale.set(1, 0.74, 1), X.position.set(0, -2.25, -16.5), q.add(X));
  let z = new THREE.Mesh(new THREE.TorusGeometry(3.82, 0.14, 8, 24), r);
  ((z.rotation.x = half), z.position.set(0, -2.45, -16.5), q.add(z));
  let me = (j, ee, K, we) => {
    let ye = new THREE.Mesh(new THREE.BoxGeometry(ee + 1.1, 0.45, K + 1.1), o);
    ye.position.set(0, we, j);
    let ve = new THREE.Mesh(new THREE.BoxGeometry(ee, 0.52, K), c);
    (ve.position.set(0, we - 0.04, j), q.add(ye, ve));
    for (let Ie of [-1, 1]) {
      let Ge = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, K * 0.78), f);
      (Ge.position.set(Ie * (ee * 0.44), we - 0.28, j), ht.add(Ge));
    }
  };
  return (
    me(-2.2, 5.4, 8.6, -1.65),
    me(10, 3, 4.6, -1.05),
    i.add(q),
    i.add(De, ht),
    i
  );
}
function b2() {
  if (kc.length) {
    let t = new THREE.Group();
    for (let n of kc) {
      let s = n.clone();
      ((s.frustumCulled = !1), t.add(s));
    }
    return t;
  }
  let i = new THREE.Group();
  cs(i, cylinder, 0, 0, 0, 11, 2.6, 11, 13157562);
  for (let t of [-1, 1]) cs(i, box, t * 2.6, 0, -12, 2.2, 1.6, 7, 12433839);
  (cs(i, box, 0, 0, -12.5, 3.2, 1.2, 5, 3950160),
    cs(i, cylinder, 10.5, 0.4, -3.5, 1.6, 1.2, 2.4, 13157562));
  let e = new THREE.Group();
  return (e.add(HC(i)), e);
}
var l1 = [
  {
    id: "straight",
    name: "Straight",
    blurb: "Pure straight bolts \xB7 no homing curve",
  },
  {
    id: "assist",
    name: "Aim-Assist",
    blurb: "Gentle forward assist \xB7 no U-turns",
  },
];
function $h() {
  return choice && choice.lasers === "assist";
}
function eu(i) {
  return $h() ? i : null;
}
var f1 = {
    player: { core: 16770026, glow: 16722462 },
    ally: { core: 16770026, glow: 16722462 },
    tie: { core: 14876632, glow: 3014458 },
    capital: { core: 14876632, glow: 3014458 },
    red: { core: 14876632, glow: 3014458 },
    green: { core: 14876632, glow: 3014458 },
    ventral: { core: 16775088, glow: 16769050 },
    torpedo: { core: 16777215, glow: 12577023 },
  },
  mw = 0.324;
function I2() {
  return !!sortie && sortie.ship === "falcon" && index == 8;
}
function Zm(i, e, t) {
  return new THREE.Mesh(
    w2,
    new THREE.MeshBasicMaterial({
      color: i,
      transparent: t,
      opacity: e,
      blending: t ? THREE.AdditiveBlending : THREE.NormalBlending,
      depthWrite: !t,
    }),
  );
}
function qC() {
  return coop.inMission && coop.role === "guest" ? "guest" : "host";
}
function shootBolt(i, e, t, n, s, r, o = 0, a = !1, A = null, c = null) {
  if (!a && coop.role === "host" && coop.connected && coop.inMission) {
    let d = e.clone().normalize();
    Rn({
      t: "bolt",
      o: [pt(i.x), pt(i.y), pt(i.z)],
      d: [zt(d.x), zt(d.y), zt(d.z)],
      spd: Math.round(t),
      team: n,
      dmg: s,
      look: c || void 0,
    });
  }
  let l = e.clone().normalize(),
    f,
    h = (c && f1[c]) || f1[n];
  if (h) {
    f = new THREE.Group();
    let d = Zm(h.glow, 0.2, !0),
      m = Zm(h.glow, 0.5, !0),
      g = Zm(h.core, 1, !1);
    ((d.userData.r = 0.46),
      (m.userData.r = 0.27),
      (g.userData.r = 0.13),
      d.scale.set(0.46, 8.4, 0.46),
      m.scale.set(0.27, 8, 0.27),
      g.scale.set(0.13, 8, 0.13),
      f.add(d, m, g),
      (f.userData.laser = !0));
  } else ((f = new THREE.Mesh(m2, v2[n])), f.scale.set(0.32, 2.2, 0.32));
  (f.quaternion.setFromUnitVectors(new Vec3(0, 1, 0), l),
    f.position.copy(i),
    combatRoot.add(f));
  let u = {
    mesh: f,
    dir: l,
    speed: t,
    team: n,
    damage: s,
    life: 3.2,
    target: r,
    miss: new Vec3(
      (battleRandom() - 0.5) * o,
      (battleRandom() - 0.5) * o,
      (battleRandom() - 0.5) * o,
    ),
    owner:
      A ||
      (n === "ally" ? "ally" : n === "player" || n === "torpedo" ? qC() : n),
  };
  if (sortie && sortie.destroyer && (n === "player" || n === "torpedo")) {
    if (r && r.destroyerPart !== void 0)
      r.destroyerPart < 2 && (u.domeIntent = r.destroyerPart);
    else if (n === "player") {
      let d = firstDomeHit(u.mesh.position, u.dir, sortie.destroyer, 1.6);
      d >= 0 && (u.domeIntent = d);
    }
  }
  return (bolts.push(u), Av(u), u);
}
var h1 = new Vec3(),
  Q2 = new Vec3(),
  u1 = 2.4;
function Av(i) {
  let e = i.mesh;
  if (!e.userData.laser) return;
  let t = sortie && sortie.ship === "xwing" ? gi : gunCam,
    n = e.position.distanceTo(t.getWorldPosition(h1)),
    s =
      (innerHeight || 800) /
      (2 * Math.tan(THREE.MathUtils.degToRad(t.fov) / 2)),
    r = (n * 1.15) / s,
    o = (n * 2.6) / s,
    a = Math.min(Math.max(0.13, r), Math.max(o, 0.02));
  for (let p of e.children) {
    let v = p.userData.r;
    p.scale.x = p.scale.z = a * (v / 0.13);
  }
  let A = 4,
    c = Q2.copy(e.position).sub(h1),
    l = c.dot(i.dir),
    f = c.lengthSq() - u1 * u1,
    h = l * l - f,
    u = -A,
    d = A;
  if (f < 0)
    ((d = h > 0 ? -l + Math.sqrt(h) : -A - 1), (u = d), h > 0 && (d = A));
  else if (h > 0) {
    let p = -l - Math.sqrt(h),
      v = -l + Math.sqrt(h);
    if (p < A && v > -A) {
      let B = Math.max(0, Math.min(A, p) - -A);
      Math.max(0, A - Math.max(-A, v)) >= B
        ? (u = Math.max(-A, v))
        : (d = Math.min(A, p));
    }
  }
  let m = d - u,
    g = m > 0.6;
  for (let p of e.children) {
    if (((p.visible = g), !g)) continue;
    let v = p.userData.len || (p.userData.len = p.scale.y);
    ((p.scale.y = v * (m / (A * 2))), (p.position.y = (u + d) / 2));
  }
}
function zC(i) {
  (combatRoot.remove(bolts[i].mesh), bolts.splice(i, 1));
}
var gr = ov();
gr.visible = !1;
combatRoot.add(gr);
var gi = new THREE.PerspectiveCamera(72, 1, 0.1, 900),
  Ns = {},
  viewMode = "cockpit",
  Vr = new THREE.Group();
gi.add(Vr);
arena.add(gi);
{
  (cs(Vr, box, 0, -0.4, -1, 1.7, 0.16, 0.3, 2764081),
    cs(Vr, box, 0, -0.5, -0.92, 1.9, 0.1, 0.3, 1776928));
  for (let e of [-1, 1]) {
    let t = cs(Vr, box, e * 0.62, 0.12, -1.05, 0.025, 1.1, 0.03, 2764081);
    t.rotation.z = -e * 0.38;
  }
  for (let e = -3; e <= 3; e++)
    cs(
      Vr,
      box,
      e * 0.14,
      -0.37,
      -0.84,
      0.07,
      0.025,
      0.01,
      [16750126, 5111642, 16724499][(e + 3) % 3],
    );
  ((Vr.visible = !1), Vr.scale.setScalar(1), (Vr.position.z = -1.6));
}
function inBattle() {
  return !!sortie && !sortie.over;
}
// Dedicated scene, with the same helm, raw mouse bridge, audio bus and scorecard as other missions.
// Trench Run and Cloudbreak share the helm, station inputs and mission lifecycle.
let flightRun = null,
  soloStation;
// Draw the existing Falcon interior over the completed exterior. The near
// cockpit camera clips out the port. Neither view rotates the shared world.
function cloudStationArt() {
  const cabin = new THREE.PerspectiveCamera(74, 1, 0.025, 4.9);
  cabin.position.copy(pilotEye);
  cabin.position.x = Ws;
  cabin.rotation.x = 0.09;
  const turret = new THREE.Scene(),
    frame = Zi.clone(),
    cannons = Po.clone();
  const gunEye = new THREE.PerspectiveCamera(68, 1, 0.025, 7);
  const flash = new THREE.PointLight(0xff6644, 0, 5);
  flash.position.set(0, 1, -2);
  const key = new THREE.DirectionalLight(0xffebcf, 1.9);
  key.position.set(2, 3, 4);
  turret.add(
    frame,
    cannons,
    key,
    flash,
    new THREE.HemisphereLight(0xdbeaff, 0x736460, 1.6),
  );
  frame.visible = cannons.visible = true;
  // Match the cloned barrels to the original space turret. Keep flash
  // materials private so each viewport can use its own colour and timing.
  const mount = cannons.children[Po.children.indexOf(So)];
  const guns = beams.map(({ gun, row, flash }) => {
    const barrel = mount.children[So.children.indexOf(gun)];
    const flare = barrel.children[gun.children.indexOf(flash)];
    flare.material = flare.material.clone();
    barrel.position.z = -1.364;
    return { barrel, flare, row };
  });
  function tips(row, aspect) {
    cannons.scale.x = Math.min(1, aspect * 0.74);
    return guns
      .filter((g) => g.row === row)
      .map(({ barrel, flare }) => {
        barrel.position.z = -1.364;
        return flare.getWorldPosition(new Vec3());
      });
  }
  function draw(pilot, aspect, row, age, lower) {
    const view = pilot ? cabin : gunEye;
    view.aspect = aspect;
    view.updateProjectionMatrix();
    frame.scale.x = cannons.scale.x = Math.min(1, aspect * 0.74);
    for (const g of guns) {
      const active = row === g.row;
      g.barrel.position.z =
        -1.364 + (active ? Math.max(0, 0.112 - age) * 1.24 : 0);
      g.flare.visible = active && age < 0.064;
      g.flare.material.color.setHex(lower ? 0xffe84d : 0xff8833);
    }
    flash.color.setHex(lower ? 0xffe84d : 0xff6817);
    flash.intensity = Math.max(0, 0.076 - age) * 158;
    const background = scene.background,
      clear = renderer.autoClear;
    try {
      renderer.autoClear = false;
      renderer.clearDepth();
      if (pilot) scene.background = null;
      renderer.render(pilot ? scene : turret, view);
    } finally {
      scene.background = background;
      renderer.autoClear = clear;
    }
  }
  return {
    draw,
    tips,
    interval: mw,
    glow: Sb,
    spawnTieBurst,
    advanceTieBursts,
    dispose() {
      for (const g of guns) g.flare.material.dispose();
    },
  };
}
function beginFlightRun() {
  Bi = Mo = false;
  Ns = {};
  $("back").textContent = "Exit mission";
  resetHelmKeys();
  soloStation = { spin, fireCool: 0 };
  const falcon = sortie.ship === "falcon";
  const player = falcon ? b2() : ov();
  if (!falcon) el(player, true);
  const sized = (model, size) => {
    const bounds = new THREE.Box3().setFromObject(model);
    const g = new THREE.Group();
    g.add(model);
    model.position.sub(bounds.getCenter(new Vec3()));
    g.scale.setScalar(size / Math.max(...bounds.getSize(new Vec3()).toArray()));
    return g;
  };
  if (sortie.mission === "pursuit") {
    sortie.crew = [...(split.active ? cloudCrew.split : cloudCrew.solo)];
    sortie.cockpit = split.active || cloudCrew.cockpit;
  }
  const createRun = sortie.mission === "pursuit" ? createPursuit : createTrench;
  flightRun = createRun({
    getView: () => viewMode,
    stationsArt: sortie.mission === "pursuit" ? cloudStationArt() : null,
    renderer,
    sortie,
    helm,
    stations: split.active ? [split.p1, split.p2] : [soloStation],
    ships: {
      player: sized(player, falcon ? 13 : 9),
      // Use the barrel profile in d2, in each rotating wing’s local frame.
      muzzles: falcon
        ? []
        : player.userData.wings.map((wing) => {
            const tip = new THREE.Object3D();
            tip.position.set(
              Math.sign(wing.position.x) * Sn.muzzleX,
              Math.sign(wing.position.y) * Sn.muzzleY,
              Sn.muzzleZ,
            );
            wing.add(tip);
            return tip;
          }),
      tie: sized(C2.clone(), 6.5),
    },
    controls: () => ({
      x: aim.x,
      y: aim.y,
      vertical: +!!Ns.arrowup - !!Ns.arrowdown,
      side: +!!Ns.arrowright - !!Ns.arrowleft,
      bank: +!!Ns.e - !!Ns.q,
      steer: +!!Ns.d - !!Ns.a,
      fast: +!!Ns.w,
      slow: +!!Ns.s,
    }),
    sound: {
      bus: () => (muted ? null : vi),
      gun: () => (falcon ? playTurretShot() : sample("xwingDual", 0.36, 1)),
      enemy: () => sample("tieLaser", 0.18, 0.98),
      blast: vC,
      rumble: () => A1(fx?.currentTime),
      beep: (f) => tone(f, 1.13 * f, 0.07, 0.15, "sine"),
      launch: () => {
        tone(1100, 48, 0.21, 1.2, "sawtooth");
        tone(680, 82, 0.19, 1, "triangle", 0.12);
      },
    },
    hit: kh,
    hull: () => hull,
    finish: Co,
    assist: choice.lasers === "assist",
  });
}
function advanceFlightRun(dt) {
  if (boardMode || combatPaused || sortie.over) {
    flightRun.tick(0);
    return;
  }
  if (!split.active) {
    soloStation.trigger = Bi;
    soloStation.tapped = Mo;
    Mo = false;
  }
  while (dt > 0 && !sortie.over) {
    const step = Math.min(dt, 0.025);
    dt -= step;
    if (sortie.ship === "falcon") {
      if (sortie.mission !== "pursuit") updateHelm(step);
      if (split.active) {
        updateSpin(split.p1.spin, step, 0, null);
        updateSpin(split.p2.spin, step, qb(), null);
      } else
        updateSpin(
          spin,
          step,
          qb(),
          document.pointerLockElement || flightRun.forwardSight?.(0)
            ? null
            : spin.nx,
        );
    }
    flightRun.tick(step);
  }
}

function clearCombatObjects() {
  if (flightRun) $("back").textContent = "Exit to gun well";
  flightRun?.dispose();
  flightRun = null;
  for (let i of [enemies, allies, mi]) {
    for (let e of i) combatRoot.remove(e.model);
    i.length = 0;
  }
  for (let i of bolts) combatRoot.remove(i.mesh);
  bolts.length = 0;
  for (let i of fA) (combatRoot.remove(i), i.material.dispose());
  ((fA.length = 0), y2());
  for (let i of ["corvette", "destroyer", "falconAlly"])
    sortie &&
      sortie[i] &&
      (combatRoot.remove(sortie[i].model), (sortie[i] = null));
  ((gr.visible = !1), D0());
}
function startMission(i = choice.ship, e = choice.mission, t = choice.diff) {
  (closeRampImmediately(), sortie && clearCombatObjects());
  let n =
    choice && (choice.lasers === "assist" || choice.lasers === "straight")
      ? choice.lasers
      : loadChoice().lasers;
  ((choice = { ...choice, ship: i, mission: e, diff: t, lasers: n }),
    saveChoice(choice));
  let s = difficultyById(t);
  ((sortie = {
    ship: i,
    mission: e,
    diff: t,
    t: 0,
    over: !1,
    won: !1,
    score: 0,
    kills: 0,
    allyKills: 0,
    shots: 0,
    hits: 0,
    wave: 0,
    waves: 4,
    spawnTimer: 0,
    message: "",
    messageTime: 0,
    hullMax: i === "xwing" ? 80 : 100,
    shieldMax: i === "xwing" ? 50 : 60,
    sinceHit: 99,
    damageTaken: 0,
    allyLosses: 0,
    objective: 0,
    corvette: null,
    destroyer: null,
    falconAlly: null,
    rocksHit: 0,
    progress: 0,
    torpedoes: 3,
    torpedoCool: 0,
    fireCool: 0,
    killsByPlayer: 0,
    hostKills: 0,
    guestKills: 0,
    p1Kills: 0,
    p2Kills: 0,
  }),
    applyPreparation(sortie),
    resetSplit(),
    (hull = sortie.hullMax),
    (sortie.shield = sortie.shieldMax),
    (combatPaused = !1),
    (initialized = !0),
    (outcome = ""),
    (bo.visible = !1));
  for (let a of jc) a.pair.visible = !1;
  (quietPasses(),
    ($("result").hidden = !0),
    aim.set(0, 0),
    traverse.set(0, 0),
    Kw(spin),
    space.rotation.set(0, 0, 0),
    KC(),
    resetHelm(),
    (dr.cool[0] = 1.5),
    (dr.cool[1] = 2.2),
    (dr.shots[0] = dr.shots[1] = 0),
    (dr.kills = 0));
  let r = coop.inMission && coop.role === "guest" && i === "xwing";
  ((sortie.pos = new Vec3(r && coop.hostShip === "xwing" ? 10 : 0, 3, 34)),
    (sortie.quat = new THREE.Quaternion().setFromAxisAngle(
      new Vec3(0, 1, 0),
      0,
    )),
    (sortie.speed = 22),
    (sortie.foils = !0),
    (sortie.roll = 0),
    i === "xwing" &&
      ((gr.visible = viewMode === "chase"),
      gr.position.copy(sortie.pos),
      el(gr, !0)));
  if (e === "trench" || e === "pursuit") {
    beginFlightRun();
    return;
  }
  let o = s.allies;
  for (let a = 0; a < o; a++) D2(a);
  if (i === "xwing") {
    let a = b2();
    (coop.inMission &&
    (coop.role === "host"
      ? coop.guestShip === "falcon"
      : coop.hostShip === "falcon")
      ? a.position.set(0, 0, 0)
      : a.position.set(-16, -6, 20),
      (a.rotation.y = P),
      combatRoot.add(a),
      (sortie.falconAlly = { model: a, hp: 100 }));
  }
  if ((coop.inMission && tQ(), e === "escort")) {
    let a = P2();
    (a.position.set(-70, -4, -60),
      (a.rotation.y = -half),
      combatRoot.add(a),
      (sortie.corvette = {
        model: a,
        hp: sortie.diff === "ace" ? 230 : sortie.diff === "cadet" ? 80 : 140,
        max: 230,
      }),
      (sortie.corvette.startHp = sortie.corvette.hp));
  }
  if (e === "strike") {
    let a = buildFalcon();
    (a.position.set(0, 6, -150),
      combatRoot.add(a),
      (sortie.destroyer = {
        model: a,
        domes: [kp, kp],
        domeMax: kp,
        bridge: dv[sortie.diff],
        cool: 3,
      }));
  }
  (coop.inMission && coop.role === "guest"
    ? (sortie.wave = e === "squadron" ? 1 : 0)
    : e === "squadron"
      ? OC(1)
      : R2(),
    To(BA(e).goal, 4),
    updateCombatHud());
}
function R2() {
  sortie.spawnTimer = 1.2;
}
function OC(i) {
  sortie.wave = i;
  let e = difficultyById(sortie.diff),
    t = Math.max(3, 4 + Math.floor(i / 2) + e.extra);
  for (let n = 0; n < t; n++) {
    let s =
      i >= 3 && n % 4 === 3
        ? "bomber"
        : i >= 2 && n % 3 === 2
          ? "interceptor"
          : "fighter";
    av(
      s,
      nM(
        new Vec3(
          (n - t / 2) * 9 + battleRandom() * 4,
          (battleRandom() - 0.5) * 18,
          -80 - battleRandom() * 25,
        ),
      ),
    );
  }
  i > 1 && tone(390, 820, 0.065, 0.42, "triangle");
}
function To(i, e = 2.4, t = !1) {
  ((sortie.message = i),
    (sortie.messageTime = e),
    !t &&
      coop.role === "host" &&
      coop.connected &&
      coop.inMission &&
      Rn({ t: "note", text: i, time: e }));
}
function F2(i) {
  let e = difficultyById(sortie.diff),
    t =
      (sortie.mission === "asteroids" ? 2 : 4) +
      (sortie.mission === "strike" ? SI[sortie.ship][sortie.diff] : e.extra) +
      (sortie.mission === "hold" ? Math.floor(sortie.t / 25) : 0);
  if (
    ((sortie.spawnTimer -= i),
    enemies.filter((s) => s.alive).length < Math.max(2, t) &&
      sortie.spawnTimer <= 0)
  ) {
    sortie.spawnTimer = 2.2 / e.speed;
    let s = battleRandom(),
      r =
        sortie.mission === "escort"
          ? s < 0.35
            ? "bomber"
            : "fighter"
          : s < 0.25
            ? "interceptor"
            : s < 0.38
              ? "bomber"
              : "fighter",
      o =
        sortie.mission === "escort" && (r === "bomber" || battleRandom() < 0.6)
          ? "corvette"
          : null;
    av(
      r,
      nM(
        new Vec3(
          (battleRandom() - 0.5) * 80,
          (battleRandom() - 0.5) * 34,
          -85 - battleRandom() * 25,
        ),
      ),
      o,
    );
  }
}
function ha() {
  return sortie.ship === "xwing" ? sortie.pos : new Vec3(0, 0, 0);
}
function U2(i) {
  let e = difficultyById(sortie.diff);
  if (i.pref === "corvette" && sortie.corvette && sortie.corvette.hp > 0)
    return { kind: "corvette", pos: sortie.corvette.model.position };
  let t = allies.filter((n) => n.alive);
  if (t.length && battleRandom() < e.tieOnAlly) {
    let n = t[Math.floor(battleRandom() * t.length)];
    return { kind: "ally", ref: n, pos: n.model.position };
  }
  return sortie.falconAlly && sortie.ship === "xwing" && battleRandom() < 0.3
    ? { kind: "falcon", pos: sortie.falconAlly.model.position }
    : coop.inMission &&
        coop.role === "host" &&
        coop.connected &&
        coop.guestShip === "xwing" &&
        coop.remoteMesh &&
        coop.remoteMesh.visible &&
        battleRandom() < 0.35
      ? { kind: "coopGuest", pos: coop.remoteMesh.position }
      : { kind: "player", pos: ha() };
}
var uA = new Vec3(),
  Hr = new Vec3(),
  ww = new Vec3(),
  L2 = 2.3,
  $m = new THREE.Quaternion(),
  d1 = new Vec3(),
  V2 = new THREE.Quaternion(),
  H2 = new Vec3(0, 0, 1),
  sA = new Vec3(),
  Lr = new Vec3(),
  sa = new Vec3(),
  k2 = new THREE.Quaternion(),
  G2 = new Vec3();
function _C(i, e, t, n, s = L2) {
  if (
    (Lr.copy(e),
    Lr.lengthSq() < 1e-8 && Lr.copy(i),
    Lr.lengthSq() < 1e-8 && Lr.set(0, 0, 1),
    Lr.normalize(),
    i.lengthSq() < 1e-8)
  )
    return (i.copy(Lr).multiplyScalar(t), 0);
  sA.copy(i).normalize();
  let r = THREE.MathUtils.clamp(sA.dot(Lr), -1, 1),
    o = Math.acos(r);
  (sa.crossVectors(sA, Lr),
    sa.lengthSq() < 1e-10 &&
      (sa.crossVectors(sA, jh), sa.lengthSq() < 1e-10 && sa.set(1, 0, 0)),
    sa.normalize());
  let a = Math.min(o, s * Math.max(n, 0));
  return (
    a > 0 && sA.applyQuaternion(k2.setFromAxisAngle(sa, a)).normalize(),
    i.copy(sA).multiplyScalar(t),
    G2.crossVectors(sA, Lr),
    a * (sa.y >= 0 ? 1 : -1) * (o > a, 1)
  );
}
function YC(i, e, t = 0) {
  e.lengthSq() < 1e-8 ||
    (d1.copy(e).normalize(),
    mA.lookAt(ww.set(0, 0, 0), d1.negate(), jh),
    $m.setFromRotationMatrix(mA),
    t && $m.multiply(V2.setFromAxisAngle(H2, t)),
    i.quaternion.copy($m));
}
function N2(i) {
  let e = difficultyById(sortie.diff);
  for (let t of enemies) {
    if (!t.alive) continue;
    t.age += i;
    let n = t.model.position;
    ((!t.target || (t.target.ref && !t.target.ref.alive) || t.retarget <= 0) &&
      ((t.target = U2(t)), (t.retarget = 4 + battleRandom() * 3)),
      (t.retarget -= i));
    let s = t.target.pos,
      r = uA.copy(s).sub(n),
      o = r.length();
    r.normalize();
    let a = t0[t.kind].speed * e.speed;
    (!t.breaking &&
      o < 14 &&
      ((t.breaking = !0),
      (t.breakTime = 2.2 + battleRandom()),
      (t.breakDir = new Vec3(
        battleRandom() - 0.5,
        yo() ? battleRandom() - 0.5 : battleRandom() - 0.3,
        0.2,
      ).normalize()),
      yo() && t.breakDir.copy(pI(t.breakDir))),
      t.breaking
        ? ((t.breakTime -= i),
          Hr.copy(t.breakDir).multiplyScalar(a),
          t.breakTime <= 0 && o > 50 && (t.breaking = !1))
        : (Hr.copy(r).multiplyScalar(a),
          (Hr.x += Math.sin(t.age * 1.7 + t.phase) * a * 0.18),
          (Hr.y += Math.cos(t.age * 1.3 + t.phase) * a * 0.14)),
      n.length() > 170 &&
        Hr.copy(n).multiplyScalar(-1).normalize().multiplyScalar(a));
    let A = _C(t.vel, Hr, a, i);
    (n.addScaledVector(t.vel, i),
      yo() && gI(t, i, a),
      (t.bank =
        (t.bank || 0) +
        (THREE.MathUtils.clamp(A * 9, -0.8, 0.8) - (t.bank || 0)) *
          (1 - Math.exp(-5 * i))),
      YC(t.model, t.vel, t.bank + Math.sin(t.age + t.phase) * 0.08),
      (t.cool -= i));
    let l =
      ww.set(0, 0, 1).applyQuaternion(t.model.quaternion).dot(r) >
      Math.cos(0.26);
    if (t.cool <= 0 && o < 95 && !t.breaking && l) {
      t.cool =
        (1.6 + battleRandom() * 1.4) *
        e.fire *
        (t.kind === "interceptor" ? 0.75 : 1);
      let f = e.aim * (0.6 + battleRandom()),
        h = s.clone();
      t.target.kind === "player" &&
        sortie.ship === "xwing" &&
        h.addScaledVector(sortie.vel || ww.set(0, 0, 0), o / 70);
      let u = new Vec3(0, 0, 1).applyQuaternion(t.model.quaternion);
      (shootBolt(
        n.clone().addScaledVector(u, 2),
        u,
        70,
        "tie",
        t0[t.kind].damage * e.damage,
        t.target,
        f,
      ),
        n.distanceTo(ha()) < 140 && lC(n, 0.3));
    }
  }
}
function q2(i) {
  let e = difficultyById(sortie.diff);
  for (let t of allies) {
    if (!t.alive) {
      ((t.respawn -= i),
        t.respawn <= 0 &&
          ((t.alive = !0),
          (t.hp = 4),
          (t.model.visible = !0),
          t.model.position.set((battleRandom() - 0.5) * 30, 10, 60),
          To("Red wing: reinforcement arriving", 2)));
      continue;
    }
    let n = t.model.position;
    (!t.target || !t.target.alive) &&
      (t.target = enemies
        .filter((o) => o.alive)
        .sort(
          (o, a) =>
            o.model.position.distanceTo(n) - a.model.position.distanceTo(n),
        )[0]);
    let s;
    if (t.target) {
      let o = t.target.model.position,
        a = n.distanceTo(o);
      if (
        (a < 16
          ? ((s = uA.copy(n).sub(o).normalize()), (s.y += 0.4))
          : (s = uA.copy(o).sub(n).normalize()),
        (t.cool -= i),
        t.cool <= 0 && a < 70)
      ) {
        t.cool = (sortie.diff === "cadet" ? 8 : 4.5) + battleRandom() * 2.5;
        let A = battleRandom() < e.allyAim * 0.6,
          c = o.clone();
        (t.target.vel && c.addScaledVector(t.target.vel, a / 110),
          shootBolt(
            n.clone(),
            c.sub(n),
            110,
            "ally",
            1,
            eu(A ? t.target : null),
            A ? 0 : sortie.diff === "cadet" ? 14 : 5,
          ));
      }
    } else {
      let o = new Vec3(
        Math.sin(sortie.t * 0.3 + t.phase) * 26,
        6,
        18 + Math.cos(sortie.t * 0.3 + t.phase) * 14,
      );
      s = uA.copy(o).sub(n).normalize();
    }
    let r = _C(t.vel, s, 24, i);
    (n.addScaledVector(t.vel, i),
      (t.bank =
        (t.bank || 0) +
        (THREE.MathUtils.clamp(r * 9, -0.8, 0.8) - (t.bank || 0)) *
          (1 - Math.exp(-5 * i))),
      YC(t.model, t.vel, t.bank));
  }
}
var z2 = { cadet: 1.15, pilot: 1.45, veteran: 1.8, ace: 2.2 },
  O2 = { cadet: 0.62, pilot: 0.52, veteran: 0.44, ace: 0.36 },
  _2 = 95,
  dr = { cool: [1.5, 2.2], shots: [0, 0] };
function Y2() {
  return !!(
    !sortie ||
    sortie.ship === "falcon" ||
    split.active ||
    (coop.inMission &&
      coop.connected &&
      (coop.hostShip === "falcon" || coop.guestShip === "falcon"))
  );
}
function W2(i) {
  if (
    !sortie ||
    sortie.ship !== "xwing" ||
    !sortie.falconAlly ||
    Y2() ||
    (coop.inMission && coop.role === "guest")
  )
    return;
  let e = sortie.falconAlly.model.position;
  for (let t = 0; t < 2; t++) {
    if (((dr.cool[t] -= i), dr.cool[t] > 0)) continue;
    let n = null,
      s = 1 / 0;
    for (let l of enemies) {
      if (!l.alive) continue;
      let f = l.model.position.distanceTo(e);
      if (f > _2) continue;
      let h = l.model.position.y - e.y,
        u = t === 0 ? (h < -6 ? 25 : 0) : h > 6 ? 25 : 0,
        d = f + u;
      d < s && ((s = d), (n = l));
    }
    if (!n) {
      dr.cool[t] = 0.3;
      continue;
    }
    let r = z2[sortie.diff] || 1.45;
    dr.cool[t] = r * (0.8 + battleRandom() * 0.5);
    let o = battleRandom() < (O2[sortie.diff] || 0.5),
      a = n.model.position.distanceTo(e),
      A = n.model.position.clone();
    n.vel && A.addScaledVector(n.vel, a / 150);
    let c = e
      .clone()
      .add(new Vec3(t === 0 ? 0.6 : -0.6, t === 0 ? 1.6 : -1.6, 0));
    (shootBolt(
      c,
      A.sub(c),
      150,
      "ally",
      1,
      o ? n : null,
      o ? 0 : 9,
      !1,
      "ally",
      t === 1 ? "ventral" : null,
    ),
      dr.shots[t]++,
      (bolts[bolts.length - 1].aiFalcon = !0));
  }
}
function K2(i, e, t, n = "host") {
  if (!i.alive) return;
  if (((i.hp -= e), (i.hitFlash = 0.12), i.hp > 0)) {
    t && tone(1200, 700, 0.05, 0.08, "square");
    return;
  }
  ((i.alive = !1), (i.model.visible = !1));
  let s = p0();
  (kC(i.model.position, !1, s), combatRoot.remove(i.model));
  let r = t0[i.kind].score;
  (t
    ? (sortie.kills++,
      sortie.killsByPlayer++,
      n === "guest"
        ? (sortie.guestKills = (sortie.guestKills || 0) + 1)
        : n === "p1"
          ? (sortie.p1Kills = (sortie.p1Kills || 0) + 1)
          : n === "p2"
            ? (sortie.p2Kills = (sortie.p2Kills || 0) + 1)
            : (sortie.hostKills = (sortie.hostKills || 0) + 1),
      (sortie.score += r),
      Zh(!0, p1(n), s))
    : (sortie.allyKills++,
      (sortie.score += Math.round(r * 0.4)),
      vC(0.35, 0.8, s)),
    (EA = t ? 0.25 : 0),
    t &&
      coop.role === "host" &&
      coop.connected &&
      coop.inMission &&
      Rn({ t: "hit", kind: "kill", falconTurret: p1(n), sound: s }));
}
function p1(i) {
  if (!sortie) return !1;
  if (split.active) return !0;
  if (coop.inMission) {
    if (i === "guest") return coop.guestShip === "falcon";
    if (i === "host") return (coop.hostShip || sortie.ship) === "falcon";
  }
  return sortie.ship === "falcon";
}
var EA = 0;
function kh(i) {
  if (!inBattle()) return;
  sortie.sinceHit = 0;
  let e = sortie.shield;
  if (e > 0) {
    let t = Math.min(e, i);
    ((sortie.shield -= t),
      (i -= t),
      (CA = 0.35),
      tone(520, 260, 0.12, 0.22, "sine"));
  }
  (coop.role === "host" &&
    coop.connected &&
    coop.inMission &&
    Rn({ t: "hit", kind: i > 0 ? "hull" : "shield" }),
    i > 0 &&
      ((hull = Math.max(0, hull - i)),
      (impact = 0.46),
      sample("blast", 0.38, 0.64),
      tone(164, 28, 0.32, 0.48, "triangle")),
    sortie.damageTaken++,
    hull <= 0 &&
      Co(
        !1,
        sortie.ship === "xwing" ? "X-wing destroyed" : "Falcon destroyed",
      ));
}
var CA = 0,
  J2 = new Vec3(),
  X2 = new Vec3(),
  j2 = new Vec3();
function oa(i, e, t) {
  let n = J2.copy(e).sub(i),
    s = n.lengthSq(),
    r = s ? X2.copy(t).sub(i).dot(n) / s : 0;
  return (
    (r = Math.max(0, Math.min(1, r))),
    j2.copy(i).addScaledVector(n, r).distanceTo(t)
  );
}
function stepBolts(i) {
  for (let e = bolts.length - 1; e >= 0; e--) {
    let t = bolts[e];
    if (!t) continue;
    if (sortie.over) break;
    if (((t.life -= i), t.target && t.target.alive !== !1)) {
      let o = $2(t.target);
      if (o) {
        let a = uA.copy(o).add(t.miss).sub(t.mesh.position).normalize();
        (t.team !== "torpedo" && a.dot(t.dir) <= 0.5
          ? (t.target = null)
          : t.dir.lerp(a, 1 - Math.exp(-6 * i)).normalize(),
          t.mesh.quaternion.setFromUnitVectors(new Vec3(0, 1, 0), t.dir));
      }
    }
    let n = t.mesh.position.clone();
    (t.mesh.position.addScaledVector(t.dir, t.speed * i), Av(t));
    let s = t.life <= 0,
      r = t.mesh.position;
    if (
      !s &&
      (t.team === "player" || t.team === "ally" || t.team === "torpedo")
    ) {
      let o = t.team !== "ally",
        a = 1 / 0;
      if (o && sortie.destroyer) {
        let A = sortie.destroyer;
        for (let c = 0; c < 2; c++) {
          if (A.domes[c] <= 0) continue;
          destroyerLocalToWorld(A, domeOffsets[c], hitPointScratch);
          let l = segmentSphere(
            n,
            r.x - n.x,
            r.y - n.y,
            r.z - n.z,
            hitPointScratch,
            3.2,
          );
          l >= 0 && l <= 1 && l < a && (a = l);
        }
      }
      for (let A of enemies)
        if (A.alive && oa(n, r, A.model.position) < A.radius + 0.6) {
          if (
            a < 1 / 0 &&
            segmentSphere(
              n,
              r.x - n.x,
              r.y - n.y,
              r.z - n.z,
              A.model.position,
              A.radius + 0.6,
            ) > a
          )
            continue;
          (t.aiFalcon &&
            A.alive &&
            A.hp -
              (t.team === "torpedo"
                ? 6
                : t.team === "player" && sortie.ship === "xwing"
                  ? t.damage
                  : 1) <=
              0 &&
            dr.kills++,
            K2(
              A,
              t.team === "torpedo"
                ? 6
                : t.team === "player" && sortie.ship === "xwing"
                  ? t.damage
                  : 1,
              o,
              t.owner,
            ),
            (s = !0));
          break;
        }
      if (!s) {
        for (let A of mi)
          if (A.alive && oa(n, r, A.model.position) < A.size + 0.5) {
            if (
              a < 1 / 0 &&
              segmentSphere(
                n,
                r.x - n.x,
                r.y - n.y,
                r.z - n.z,
                A.model.position,
                A.size + 0.5,
              ) > a
            )
              continue;
            ((A.hp -=
              t.team === "torpedo"
                ? 3
                : t.team === "player" && sortie.ship === "xwing"
                  ? t.damage
                  : 1),
              A.hp <= 0 &&
                ((A.alive = !1),
                (A.model.visible = !1),
                xs(A.model.position, A.size * 0.6, 13154458),
                o && (sortie.score += 25)),
              (s = !0));
            break;
          }
      }
      !s && sortie.destroyer && o && (s = damageDestroyer(r, t, o, n));
    } else if (!s) {
      let o = t.target;
      if (o)
        if (o.kind === "player") {
          let a = ha(),
            A = sortie.ship === "xwing" ? 3.6 : 7;
          oa(n, r, a) < A && (kh(t.damage), (s = !0));
        } else
          o.kind === "coopGuest" && coop.remoteMesh && coop.remoteMesh.visible
            ? oa(n, r, coop.remoteMesh.position) < 3.6 &&
              (kh(t.damage), (s = !0))
            : o.kind === "ally" && o.ref.alive
              ? oa(n, r, o.ref.model.position) < 2.6 &&
                (o.ref.hp--,
                xs(r, 0.4, 8961023),
                o.ref.hp <= 0 &&
                  ((o.ref.alive = !1),
                  (o.ref.model.visible = !1),
                  (o.ref.respawn = 14),
                  sortie.allyLosses++,
                  xs(o.ref.model.position, 1.4),
                  To("Red wing down!", 2)),
                (s = !0))
              : o.kind === "corvette" && sortie.corvette
                ? oa(n, r, sortie.corvette.model.position) < 9 &&
                  ((sortie.corvette.hp = Math.max(
                    0,
                    sortie.corvette.hp -
                      t.damage *
                        (sortie.diff === "ace"
                          ? 0.6
                          : sortie.diff === "cadet"
                            ? 2.6
                            : sortie.diff === "pilot"
                              ? 1.3
                              : 0.8),
                  )),
                  xs(r, 0.6),
                  (s = !0),
                  sortie.corvette.hp <= 0 && Co(!1, "Corvette destroyed"))
                : o.kind === "falcon" &&
                  sortie.falconAlly &&
                  r.distanceTo(sortie.falconAlly.model.position) < 10 &&
                  (s = !0);
    }
    s && e < bolts.length && bolts[e] === t && zC(e);
  }
}
function $2(i) {
  return i
    ? i.model
      ? i.model.position
      : i.kind === "player"
        ? ha()
        : i.kind === "coopGuest"
          ? coop.remoteMesh && coop.remoteMesh.visible
            ? coop.remoteMesh.position
            : ha()
          : i.kind === "ally"
            ? i.ref && i.ref.model.position
            : i.kind === "corvette"
              ? sortie.corvette && sortie.corvette.model.position
              : i.kind === "falcon"
                ? sortie.falconAlly && sortie.falconAlly.model.position
                : null
    : null;
}
var domeOffsets = [new Vec3(-3.8, 14.95, -17.4), new Vec3(3.8, 14.95, -17.4)],
  bridgeOffset = new Vec3(0, 12.45, -17.4),
  Up = new THREE.Raycaster(),
  eI = new Vec3(1, 0, 0);
function tI(i, e) {
  (Up.set(i, eI), (Up.near = 0), (Up.far = 200));
  let t = Up.intersectObject(e.model.userData.hullMesh || e.model, !0),
    n = 0,
    s = -1;
  for (let r of t) (Math.abs(r.distance - s) > 1e-4 && n++, (s = r.distance));
  return n % 2 === 1;
}
function g1() {
  return sortie &&
    sortie.mission === "strike" &&
    sortie.ship === "falcon" &&
    sortie.diff === "cadet"
    ? 1.6
    : 1;
}
function destroyerLocalToWorld(i, e, t = new Vec3()) {
  let n = i.model;
  return t
    .copy(e)
    .multiply(n.scale)
    .applyQuaternion(n.quaternion)
    .add(n.position);
}
function destroyerTarget(i) {
  let e = sortie.destroyer,
    t = i < 2 ? domeOffsets[i] : bridgeOffset,
    n = destroyerLocalToWorld(e, t);
  return {
    dome: i < 2,
    bridge: i === 2,
    destroyerPart: i,
    model: {
      get position() {
        return destroyerLocalToWorld(e, t, n);
      },
    },
    get alive() {
      return !!sortie && sortie.destroyer === e && (i === 2 || e.domes[i] > 0);
    },
  };
}
function segmentSphere(i, e, t, n, s, r) {
  let o = i.x - s.x,
    a = i.y - s.y,
    A = i.z - s.z,
    c = o * o + a * a + A * A - r * r;
  if (c < 0) return 0;
  let l = e * e + t * t + n * n;
  if (l < 1e-12) return -1;
  let f = o * e + a * t + A * n,
    h = f * f - l * c;
  if (h <= 0) return -1;
  let u = (-f - Math.sqrt(h)) / l;
  return u >= 0 ? u : -1;
}
var hitPointScratch = new Vec3();
function firstDomeHit(i, e, t, n = 3.2) {
  let s = -1,
    r = 1 / 0;
  for (let o = 0; o < 2; o++) {
    if (t.domes[o] <= 0) continue;
    destroyerLocalToWorld(t, domeOffsets[o], hitPointScratch);
    let a = segmentSphere(i, e.x, e.y, e.z, hitPointScratch, n);
    a >= 0 && a < r && ((s = o), (r = a));
  }
  return s;
}
function targetIsPart(i, e, t, n) {
  return i.target &&
    i.target.destroyerPart !== void 0 &&
    i.target.destroyerPart < 2 &&
    i.target.alive
    ? !0
    : firstDomeHit(e, t, n) >= 0;
}
function findDestroyerTarget(i, e, t) {
  let n = sortie && sortie.destroyer;
  if (!n) return i;
  let s = t.clone().normalize(),
    r = firstDomeHit(e, s, n, 1.6);
  if ((r < 0 && (r = firstDomeHit(e, s, n, 3.2)), r >= 0))
    return destroyerTarget(r);
  destroyerLocalToWorld(n, bridgeOffset, hitPointScratch);
  let o = segmentSphere(e, s.x, s.y, s.z, hitPointScratch, 5.5) >= 0,
    a = n.domes[0] > 0 || n.domes[1] > 0;
  if (!a && o) return destroyerTarget(2);
  if (i && i.bridge && a) {
    let A = -1,
      c = 1 / 0;
    for (let l = 0; l < 2; l++) {
      if (n.domes[l] <= 0) continue;
      let f = destroyerLocalToWorld(n, domeOffsets[l]).sub(e),
        h = f.dot(s);
      if (h <= 0) continue;
      let u = f.addScaledVector(s, -h).length();
      u < c && ((c = u), (A = l));
    }
    if (A >= 0 && c < 4.5) return destroyerTarget(A);
  }
  return i;
}
function damageDestroyer(i, e, t, n = i) {
  let s = sortie.destroyer,
    r = s.model.position,
    o = i.x - n.x,
    a = i.y - n.y,
    A = i.z - n.z,
    c = -1,
    l = 1 / 0,
    f =
      Number.isInteger(e.domeIntent) && s.domes[e.domeIntent] > 0
        ? e.domeIntent
        : -1;
  for (let d = 0; d < 2; d++) {
    if (s.domes[d] <= 0 || (f >= 0 && d !== f)) continue;
    destroyerLocalToWorld(s, domeOffsets[d], Hr);
    let m = segmentSphere(n, o, a, A, Hr, 3.2);
    m >= 0 && m <= 1 && m < l && ((c = d), (l = m));
  }
  if (c >= 0) {
    let d = c;
    return (
      (s.domes[d] -= e.team === "torpedo" ? 8 : (e.damage || 1) * g1()),
      xs(i, 0.6, 10475775),
      t && (EA = 0.25),
      s.domes[d] <= 0 &&
        ((s.domes[d] = 0),
        To("Shield dome destroyed!", 2.5),
        xs(destroyerLocalToWorld(s, domeOffsets[d]), 2.2),
        t && (sortie.score += 400)),
      !0
    );
  }
  let h = targetIsPart(e, n, e.dir, s);
  return (
    destroyerLocalToWorld(s, bridgeOffset, Hr),
    oa(n, i, Hr) < 5.5 && !(h && (s.domes[0] > 0 || s.domes[1] > 0))
      ? s.domes[0] > 0 || s.domes[1] > 0
        ? (xs(i, 0.5, 6728447), t && To("Bridge shields still up", 1.2), !0)
        : ((s.bridge -= e.team === "torpedo" ? 10 : (e.damage || 1) * g1()),
          xs(i, 0.7),
          s.bridge <= 0 &&
            (xs(destroyerLocalToWorld(s, bridgeOffset), 5),
            t && (sortie.score += 1e3),
            Co(!0, "Star Destroyer crippled")),
          !0)
      : !h &&
          Math.abs(i.x - r.x) < 22 &&
          Math.abs(i.y - r.y) < 18 &&
          Math.abs(i.z - r.z) < 36 &&
          tI(i, s)
        ? (xs(i, 0.4, 8947848), !0)
        : !1
  );
}
var dual = {
    pitch: 0,
    yaw: 0,
    roll: 0,
    quat: new THREE.Quaternion(),
    inv: new THREE.Quaternion(),
    target: null,
    haveTarget: !1,
    clock: 0,
    spawnSide: 1,
  },
  iI = 20;
function yo() {
  return split.active && sortie && sortie.ship === "falcon"
    ? !0
    : !!(
        coop.inMission &&
        coop.connected &&
        coop.hostShip === "falcon" &&
        coop.guestShip === "falcon" &&
        sortie &&
        sortie.ship === "falcon"
      );
}
function WC() {
  (dual.quat.setFromEuler(
    new THREE.Euler(dual.pitch, dual.yaw, dual.roll, "YXZ"),
  ),
    dual.inv.copy(dual.quat).invert());
}
function KC() {
  ((dual.pitch = dual.yaw = dual.roll = 0),
    (dual.target = null),
    (dual.haveTarget = !1),
    (dual.clock = 0),
    (dual.spawnSide = 1),
    WC());
}
function updateDualAttitude(i = 1 / 60) {
  if (!yo()) {
    (dual.pitch || dual.yaw || dual.roll) && KC();
    return;
  }
  dual.clock = sortie.t;
  let e = dual.pitch;
  (setDualAttitude(sortie.t),
    (dual.pitchRate = i > 0 ? (dual.pitch - e) / i : 0));
}
function setDualAttitude(i) {
  let e = (Math.PI * 2) / iI,
    t = Math.min(1, i / 3),
    n = t * t * (3 - 2 * t);
  ((dual.pitch = n * 0.88 * Math.sin(e * i)),
    (dual.roll = n * 0.3 * Math.sin(e * i * 0.5 + 0.9)),
    (dual.yaw = n * 0.26 * Math.sin(e * i * 0.62 + 2.1)),
    WC());
}
var n0 = (35 * Math.PI) / 180,
  rI = (30 * Math.PI) / 180,
  XC = 0.3,
  helm = {
    throttle: 10,
    pitch: 0,
    pathT: 0,
    local: { w: !1, s: !1, a: !1, d: !1 },
    remote: { w: !1, s: !1, a: !1, d: !1 },
    rep: { w: 0, s: 0 },
    p2Right: !1,
  },
  m1 = new THREE.Quaternion(),
  oI = new Vec3(1, 0, 0);
function canSteerFalcon() {
  return !!sortie && sortie.ship === "falcon" && mode === "gun" && !sortie.over;
}
function fv() {
  return !!(coop.inMission && coop.role === "guest" && coop.connected);
}
function resetHelm() {
  ((helm.throttle = 10), (helm.pitch = 0), (helm.pathT = 0), resetHelmKeys());
}
function resetHelmKeys() {
  for (let i of ["w", "s", "a", "d"])
    ((helm.local[i] = !1), (helm.remote[i] = !1));
  helm.p2Right = !1;
}
function speedFactor() {
  return sortie && sortie.ship === "falcon" ? helm.throttle / 10 : 1;
}
function stepThrottle(i) {
  ((helm.throttle = THREE.MathUtils.clamp(helm.throttle + i, 0, 10)),
    (dirty = !0));
}
function $C(i, e, t) {
  let n = t === "remote" ? helm.remote : helm.local;
  i === "w" || i === "s"
    ? (e &&
        !n[i] &&
        (stepThrottle(i === "w" ? 1 : -1), (helm.rep[i] = throttleDelay(i))),
      (n[i] = e))
    : (i === "a" || i === "d") && (n[i] = e);
}
function helmKeyDown(i, e) {
  if (sortie?.mission === "pursuit") return false;
  return (i !== "w" && i !== "s" && i !== "a" && i !== "d") ||
    !canSteerFalcon() ||
    !$("board2").hidden ||
    combatPaused ||
    boardMode
    ? !1
    : (e.repeat ||
        (fv()
          ? ((i === "w" || i === "s") &&
              !helm.local[i] &&
              stepThrottle(i === "w" ? 1 : -1),
            (helm.local[i] = !0),
            Rn({ t: "helm", k: i, down: 1 }))
          : $C(i, !0, "local")),
      !0);
}
function helmKeyUp(i) {
  (i !== "w" && i !== "s" && i !== "a" && i !== "d") ||
    (fv() && helm.local[i] && Rn({ t: "helm", k: i, down: 0 }),
    (helm.local[i] = !1));
}
function ew(i) {
  return helm.local[i] || helm.remote[i];
}
function updateHelm(i) {
  if (!sortie || sortie.ship !== "falcon" || fv()) return;
  for (let t of ["w", "s"])
    ew(t) &&
      ((helm.rep[t] -= i),
      helm.rep[t] <= 0 &&
        (stepThrottle(t === "w" ? 1 : -1), (helm.rep[t] += throttleDelay(t))));
  let e = (ew("d") ? 1 : 0) - (ew("a") ? 1 : 0);
  (e && (helm.pitch = THREE.MathUtils.clamp(helm.pitch + e * rI * i, -n0, n0)),
    (helm.pathT += i * speedFactor()));
}
function applyHelmPitch() {
  !sortie ||
    sortie.ship !== "falcon" ||
    !helm.pitch ||
    (m1.setFromAxisAngle(oI, -helm.pitch), space.quaternion.multiply(m1));
}
function mouseHelm(i, e, t, n) {
  if (sortie?.mission === "pursuit" && flightRun) {
    const pilot = sortie.crew.indexOf("pilot");
    if (e.wheel && (pilot < 0 || pilot === i.slot - 1))
      stepThrottle(Math.sign(e.wheel));
    return;
  }
  let s = Number(e.up) || 0;
  i.slot === 2 && (n & 2 && (helm.p2Right = !0), s & 2 && (helm.p2Right = !1));
  let r = Number(e.wheel) || 0;
  if (!r || !canSteerFalcon()) return;
  let o = r > 0 ? 1 : -1;
  i.slot === 2 && (helm.p2Right || t & 2)
    ? (helm.pitch = THREE.MathUtils.clamp(
        helm.pitch + (o * 5 * Math.PI) / 180,
        -n0,
        n0,
      ))
    : stepThrottle(o);
}
function uI() {
  let i = Math.round((helm.pitch * 180) / Math.PI);
  return (
    "SPEED " +
    helm.throttle * 10 +
    "%  \xB7  PITCH " +
    (i > 0 ? "+" : "") +
    i +
    "\xB0" +
    (i > 0 ? " UP" : i < 0 ? " DOWN" : "")
  );
}
function dI() {
  let i = !!sortie && sortie.ship === "falcon" && mode === "gun",
    e = i ? uI() : "";
  for (let t of ["falconHelmHud", "falconHelmHudP1", "falconHelmHudP2"]) {
    let n = $(t);
    if (!n) continue;
    let s = i && (t === "falconHelmHud" ? !split.active : split.active);
    (n.hidden === s && (n.hidden = !s),
      s && n.textContent !== e && (n.textContent = e));
  }
}
function applyShipAttitude() {
  !sortie ||
    sortie.ship !== "falcon" ||
    (yo() && space.quaternion.multiply(dual.inv), applyHelmPitch());
}
function shipUp() {
  return new Vec3(0, 1, 0).applyQuaternion(dual.quat);
}
function pI(i) {
  return i.applyQuaternion(dual.quat);
}
function tM(i) {
  return new Vec3(i.x, i.y, i.z).applyQuaternion(dual.inv).y;
}
function nM(i) {
  if (!yo()) return i;
  dual.spawnSide = -dual.spawnSide;
  let e = dual.spawnSide,
    n = new Vec3(i.x, e * (24 + battleRandom() * 26), i.z).applyQuaternion(
      dual.quat,
    );
  return ((n.dualSide = e), n);
}
function gI(i, e, t) {
  let n = i.model.position,
    s = n.clone().applyQuaternion(dual.inv);
  i.dualSide === void 0 && (i.dualSide = s.y >= 0 ? 1 : -1);
  let r = Math.sin(i.age * 0.3 + i.phase),
    o = i.dualSide * (r > -0.55 ? 16 + 22 * Math.abs(r) : -6),
    a = 0,
    A = 0;
  for (let d of enemies) d.alive && (tM(d.model.position) >= 0 ? a++ : A++);
  let c = a + A;
  c >= 2 && (o -= ((a - A) / c) * 14);
  let l = o - s.y,
    f = t * 1.6 * e,
    h = l * (1 - Math.exp(-1.8 * e)),
    u = THREE.MathUtils.clamp(h, -f, f);
  n.addScaledVector(shipUp(), u);
}
var UQ = new THREE.Raycaster();
function fireMission() {
  if (!inBattle() || combatPaused || boardMode || sortie.fireCool > 0) return;
  sortie.shots++;
  let i, e;
  sortie.ship === "falcon"
    ? ((sortie.fireCool = mw),
      (e = new Vec3(0, 0, -1).applyQuaternion(
        space.quaternion.clone().invert(),
      )),
      (i = e.clone().multiplyScalar(2)),
      coop.inMission &&
        coop.hostShip === "falcon" &&
        coop.guestShip === "falcon" &&
        i.addScaledVector(shipUp(), index == 8 ? -1.8 : 1.8),
      (Jh = mw),
      oC(index == 8),
      (Rh *= -1),
      (Gc = 0.076))
    : ((sortie.fireCool = sortie.foils ? 0.14 : 0.2),
      (e = new Vec3(0, 0, -1).applyQuaternion(sortie.quat)),
      (i = sortie.pos.clone()));
  let t = null,
    n = 1 / 0,
    s = (o, a) => {
      let A = uA.copy(o.model.position).sub(i),
        c = A.dot(e);
      if (c <= 0) return;
      let l = A.addScaledVector(e, -c).length();
      l < a && l < n + a * 0.3 && ((n = l), (t = o));
    };
  for (let o of enemies) o.alive && s(o, o.radius + 1.1);
  for (let o of mi) o.alive && s(o, o.size + 0.8);
  if (sortie.destroyer) {
    let o = sortie.destroyer;
    for (let a = 0; a < 2; a++) o.domes[a] > 0 && s(destroyerTarget(a), 3.4);
    s(destroyerTarget(2), 5.5);
  }
  if (
    ((t = findDestroyerTarget(
      t,
      sortie.ship === "falcon" ? new Vec3(0, 0, 0) : i,
      e,
    )),
    sortie.ship === "falcon")
  ) {
    So.updateWorldMatrix(!0, !0);
    for (let o of beams)
      o.row === Rh &&
        (o.gun.localToWorld(o.src.set(0, 0, -1.537)),
        o.dir.copy(e).applyQuaternion(space.quaternion).normalize(),
        (o.life = 0.209));
  }
  let r = (o) => {
    let a = t && $h() ? t.model.position.clone().sub(o) : e;
    if (
      (shootBolt(
        o,
        a,
        150,
        "player",
        1,
        eu(t),
        0,
        coop.inMission && coop.role === "guest",
        null,
        I2() ? "ventral" : null,
      ),
      coop.inMission && coop.role === "guest" && coop.connected)
    ) {
      let A = a.clone().normalize();
      Rn({
        t: "fire",
        kind: "laser",
        ship: "falcon",
        turret: index,
        bolts: [
          { o: [pt(o.x), pt(o.y), pt(o.z)], d: [zt(A.x), zt(A.y), zt(A.z)] },
        ],
        spd: 150,
        dmg: 1,
      });
    }
  };
  if (sortie.ship === "xwing") {
    fireXWing();
    return;
  } else r(i);
  (t && t.model && sortie.hits++, playTurretShot());
}
function launchTorpedo() {
  if (!inBattle() || sortie.ship !== "xwing" || combatPaused || boardMode)
    return;
  if (sortie.torpedoes <= 0 || sortie.torpedoCool > 0) {
    tone(300, 200, 0.05, 0.1, "square");
    return;
  }
  (sortie.torpedoes--, (sortie.torpedoCool = 1.2));
  let i = new Vec3(0, 0, -1).applyQuaternion(sortie.quat),
    e = null,
    t = 1 / 0,
    n = [...enemies.filter((r) => r.alive), ...mi.filter((r) => r.alive)];
  for (let r of n) {
    let o = r.model.position.clone().sub(sortie.pos);
    o.clone().normalize().dot(i) < 0.9 ||
      (o.length() < t && ((t = o.length()), (e = r)));
  }
  if (sortie.destroyer) {
    let r = sortie.destroyer,
      o = r.domes[0] > 0 ? 0 : r.domes[1] > 0 ? 1 : -1;
    e = destroyerTarget(o >= 0 ? o : 2);
  }
  let s = sortie.pos.clone().addScaledVector(i, 3);
  if (
    (shootBolt(
      s,
      i,
      90,
      "torpedo",
      6,
      e,
      0,
      coop.inMission && coop.role === "guest",
      qC(),
    ),
    coop.inMission && coop.role === "guest" && coop.connected)
  ) {
    let r = i.clone().normalize();
    Rn({
      t: "fire",
      kind: "torpedo",
      ship: "xwing",
      bolts: [
        { o: [pt(s.x), pt(s.y), pt(s.z)], d: [zt(r.x), zt(r.y), zt(r.z)] },
      ],
      spd: 90,
      dmg: 6,
    });
  }
  tone(700, 1400, 0.08, 0.4, "sine");
}
function sM(i) {
  if (sortie.ship !== "xwing") return;
  let e = Ns.shift,
    t = (sortie.foils ? 30 : 40) * (e ? 1.45 : 1),
    n = 8;
  (Ns.w && (sortie.speed += 18 * i),
    Ns.s && (sortie.speed -= 22 * i),
    (sortie.speed = THREE.MathUtils.clamp(sortie.speed, n, t)),
    !e && sortie.speed > 30 && (sortie.speed -= 10 * i));
  let s = Math.abs(aim.x) < 0.06 ? 0 : aim.x,
    r = Math.abs(aim.y) < 0.06 ? 0 : aim.y,
    o = -s * 1.25 + (Ns.arrowleft ? 1 : 0) - (Ns.arrowright ? 1 : 0),
    a = r * 1.1 + (Ns.arrowup ? 1 : 0) - (Ns.arrowdown ? 1 : 0),
    A = (Ns.a ? 1 : 0) - (Ns.d ? 1 : 0) - s * 0.9,
    c = sortie.foils ? 1 : 0.8,
    l = new THREE.Quaternion();
  (l.setFromAxisAngle(new Vec3(0, 1, 0), o * 1.35 * c * i),
    sortie.quat.multiply(l),
    l.setFromAxisAngle(new Vec3(1, 0, 0), a * 1.25 * c * i),
    sortie.quat.multiply(l),
    l.setFromAxisAngle(new Vec3(0, 0, 1), A * 2.4 * i),
    sortie.quat.multiply(l),
    sortie.quat.normalize());
  let f = new Vec3(0, 0, -1).applyQuaternion(sortie.quat);
  ((sortie.vel = f.clone().multiplyScalar(sortie.speed)),
    sortie.pos.addScaledVector(f, sortie.speed * i));
  let h = 190;
  (sortie.pos.length() > h &&
    (sortie.pos.setLength(h),
    (sortie.boundaryWarn <= 0 || sortie.boundaryWarn === void 0) &&
      (To("Battle area limit \xB7 turn back", 1.6), (sortie.boundaryWarn = 3))),
    (sortie.boundaryWarn -= i),
    gr.position.copy(sortie.pos),
    gr.quaternion.copy(sortie.quat).multiply(lM),
    (gr.visible = viewMode === "chase"),
    (mI = 0.05 + 0.05 * (sortie.speed / 40)));
}
var mI = 0;
function updatePilotCamera() {
  if (((gi.aspect = cam.aspect), viewMode === "cockpit"))
    ((gi.fov = 74),
      gi.position
        .copy(sortie.pos)
        .add(new Vec3(0, 0.55, 0.2).applyQuaternion(sortie.quat)),
      gi.quaternion.copy(sortie.quat),
      (Vr.visible = !0));
  else {
    gi.fov = 66;
    let i = new Vec3(0, 2.6, 13).applyQuaternion(sortie.quat);
    (gi.position.copy(sortie.pos).add(i),
      gi.quaternion.copy(sortie.quat),
      (Vr.visible = !1));
  }
  gi.updateProjectionMatrix();
  zr.position.copy(gi.position);
}
function i0() {
  zr.position.set(0, 0, 0);
}
function vI(i) {
  if (sortie.mission !== "asteroids") return;
  let e = difficultyById(sortie.diff);
  sortie.rockTimer = (sortie.rockTimer ?? 0) - i;
  let t = mi.filter((n) => n.alive).length;
  if (sortie.rockTimer <= 0 && t < DI[sortie.diff]) {
    sortie.rockTimer = 0.55 / e.speed;
    let n = 1.6 + battleRandom() * 3.2,
      s,
      r;
    if (sortie.ship === "xwing") {
      let o = new Vec3(0, 0, -1).applyQuaternion(sortie.quat);
      ((s = sortie.pos
        .clone()
        .addScaledVector(o, 150)
        .add(
          new Vec3(
            (battleRandom() - 0.5) * 70,
            (battleRandom() - 0.5) * 45,
            (battleRandom() - 0.5) * 30,
          ),
        )),
        (r = o.clone().multiplyScalar(-(10 + battleRandom() * 8) * e.speed)),
        battleRandom() < (sortie.diff === "cadet" ? 0.8 : 0.75) &&
          (r = sortie.pos
            .clone()
            .addScaledVector(o, 18)
            .sub(s)
            .normalize()
            .multiplyScalar((16 + battleRandom() * 8) * e.speed)));
    } else
      ((s = new Vec3(
        (battleRandom() - 0.5) * 80,
        (battleRandom() - 0.5) * 45,
        -150 - battleRandom() * 20,
      )),
        (r = s
          .clone()
          .multiplyScalar(-1)
          .normalize()
          .multiplyScalar((12 + battleRandom() * 8) * e.speed)),
        battleRandom() < 0.45 &&
          r.set(
            (battleRandom() - 0.5) * 6,
            (battleRandom() - 0.5) * 4,
            14 * e.speed,
          ));
    NC(s, r, n);
  }
  for (let n of mi) {
    if (!n.alive) continue;
    (n.model.position.addScaledVector(
      n.vel,
      sortie.ship === "falcon" ? i * speedFactor() : i,
    ),
      (n.model.rotation.x += i * n.spin),
      (n.model.rotation.y += i * n.spin * 0.7));
    let s = n.model.position;
    sortie.ship === "falcon"
      ? s.length() < 9 + n.size
        ? ((n.alive = !1),
          (n.model.visible = !1),
          sortie.rocksHit++,
          kh(PI[sortie.diff] * e.damage),
          xs(s, n.size * 0.5, 13154458))
        : s.z > 40 && ((n.alive = !1), (n.model.visible = !1))
      : s.distanceTo(sortie.pos) < n.size + 2.2
        ? ((n.alive = !1),
          (n.model.visible = !1),
          sortie.rocksHit++,
          kh(TI[sortie.diff] * e.damage),
          xs(s, n.size * 0.5, 13154458))
        : s.distanceTo(sortie.pos) > 230 &&
          ((n.alive = !1), (n.model.visible = !1));
  }
  for (let n = mi.length - 1; n >= 0; n--)
    mi[n].alive || (combatRoot.remove(mi[n].model), mi.splice(n, 1));
}
var BI = { cadet: 9, pilot: 11, veteran: 13.5, ace: 16 },
  EI = { cadet: 0.68, pilot: 0.95, veteran: 1.1, ace: 1.25 },
  tw = {};
function CI() {
  return (
    !!sortie &&
    sortie.mission === "strike" &&
    !!sortie.destroyer &&
    sortie.ship === "falcon"
  );
}
function MI(i) {
  if (tw[i]) return tw[i];
  let e = BI[i] || 11,
    t = EI[i] || 1,
    n = [[0, -6, 150, 46, 0]],
    s = 1;
  for (let p = 0; p < 80; p++) {
    let v = s;
    (n.push([v * e * 0.9, 11.5, 62, 40 * t, 0]),
      n.push([v * e, 13.8, 34, 30 * t, 0]),
      n.push([v * e, 14.6, 4, 17 * t, 1]),
      n.push([v * e, 14.8, -17.4, 14 * t, 1]),
      n.push([v * e, 14.8, -34, 16 * t, 1]),
      n.push([v * (e + 8), 13, -50, 30 * t, 0]),
      n.push([v * 46, 9, -58, 42 * t, 0]),
      n.push([v * 58, 4, -10, 46 * t, 0]),
      n.push([v * 50, 6, 50, 46 * t, 0]),
      n.push([v * 28, 10, 74, 42 * t, 0]),
      (s = -s));
  }
  let r = n.map((p) => new Vec3(p[0], p[1], p[2])),
    o = new THREE.CatmullRomCurve3(r, !1, "centripetal", 0.5),
    a = 6e3,
    A = [],
    c = 0,
    l = o.getPoint(0);
  A.push({ len: 0, p: l.clone(), u: 0 });
  for (let p = 1; p <= a; p++) {
    let v = p / a,
      B = o.getPoint(v);
    ((c += B.distanceTo(l)), A.push({ len: c, p: B, u: v }), (l = B));
  }
  let f = [];
  for (let p = 0; p < n.length; p++) {
    let v = 0,
      B = 1 / 0;
    for (let E = 0; E < A.length; E += 2) {
      let x = A[E].p.distanceToSquared(r[p]);
      x < B && ((B = x), (v = E));
    }
    f.push(A[v].len);
  }
  let h = 0;
  A[0].t = 0;
  let u = 0;
  for (let p = 1; p < A.length; p++) {
    let v = A[p].len;
    for (; u < f.length - 2 && v > f[u + 1];) u++;
    let B = f[u],
      E = f[u + 1],
      x = E > B ? THREE.MathUtils.clamp((v - B) / (E - B), 0, 1) : 0,
      P = n[u][3] + (n[u + 1][3] - n[u][3]) * x * x * (3 - 2 * x);
    ((h += (v - A[p - 1].len) / P), (A[p].t = h));
  }
  let d = 0,
    m = 0;
  for (let p = 1; p < A.length; p++) {
    let v = ((A[p - 1].u + A[p].u) / 2) * (n.length - 1),
      B = 0;
    if (v >= 1) {
      let x = (v - 1) % 10;
      (x >= 2 && x <= 4
        ? (B = 1)
        : x > 1 && x < 2
          ? (B = x - 1)
          : x > 4 && x < 5 && (B = 5 - x),
        (B = B * B * (3 - 2 * B)));
    }
    let E = A[p].t;
    ((m += (E - d) * (2 + 0.5 * B)), (d = E), (A[p].t = m));
  }
  let g = { samples: A, pts: n, wpLen: f, lane: e };
  return ((tw[i] = g), g);
}
function xI(i, e) {
  let n = MI(e).samples,
    s = 0,
    r = n.length - 1;
  if (i >= n[r].t) return { p: n[r].p.clone(), pass: !1 };
  for (; r - s > 1;) {
    let c = (s + r) >> 1;
    n[c].t <= i ? (s = c) : (r = c);
  }
  let o = n[s],
    a = n[r],
    A = a.t > o.t ? (i - o.t) / (a.t - o.t) : 0;
  return { p: o.p.clone().lerp(a.p, A), u: o.u };
}
var yI = new Vec3(),
  w1 = !1;
function updateFlyby(i, e = !1) {
  if (!CI()) {
    ((w1 = !1),
      sortie && sortie.destroyer && sortie.mission === "strike" && sortie.ship);
    return;
  }
  let t = sortie.destroyer,
    s = xI(helm.pathT, sortie.diff).p.multiplyScalar(-1),
    r = s.clone().sub(t.model.position);
  if ((t.model.position.copy(s), r.lengthSq() > 0)) {
    if (e) {
      for (let o of bolts) o.mesh.position.add(r);
      return;
    }
    for (let o of enemies) o.alive && o.model.position.add(r);
    for (let o of allies) o.alive && o.model.position.add(r);
    for (let o of bolts) o.mesh.position.add(r);
    for (let o of fA) o.position.add(r);
    for (let o of hA) {
      (o.star.position.add(r), o.cloud.position.add(r));
      for (let a of o.shards) a.position.add(r);
    }
  }
  (yI.copy(s), (w1 = !0));
}
var vw = { cadet: 90, pilot: 80, veteran: 90, ace: 100 },
  oM = { cadet: 65, pilot: 75, veteran: 85, ace: 95 },
  aM = { cadet: 1700, pilot: 1500, veteran: 1250, ace: 1050 },
  DI = { cadet: 22, pilot: 18, veteran: 13, ace: 9 },
  PI = { cadet: 3.4, pilot: 2.8, veteran: 2.2, ace: 1.6 },
  TI = { cadet: 4.4, pilot: 3.2, veteran: 2.6, ace: 2.4 },
  SI = {
    falcon: { cadet: -1, pilot: 0, veteran: 1, ace: 2 },
    xwing: { cadet: -1, pilot: -1, veteran: -2, ace: -2 },
  },
  kp = 42,
  dv = { cadet: 50, pilot: 70, veteran: 60, ace: 90 };
function updateMissionRules(i) {
  let e = sortie.mission;
  if (
    (e === "squadron"
      ? (enemies.some((t) => t.alive) ||
          (sortie.wave >= sortie.waves
            ? Co(!0, "Squadron destroyed")
            : sortie.nextWave || (sortie.nextWave = sortie.t + 2.2)),
        sortie.nextWave &&
          sortie.t >= sortie.nextWave &&
          ((sortie.nextWave = 0), OC(sortie.wave + 1)))
      : F2(i),
    e === "hold" &&
      sortie.t >= vw[sortie.diff] &&
      Co(!0, "Hyperdrive ready \xB7 jump successful"),
    e === "escort" && sortie.corvette)
  ) {
    let t = sortie.corvette;
    ((t.model.position.x += i * 0.6),
      (t.model.rotation.z = Math.sin(sortie.t * 0.4) * 0.04),
      sortie.t >= oM[sortie.diff] && Co(!0, "Corvette jumped to safety"));
  }
  if (e === "strike" && sortie.destroyer) {
    let t = sortie.destroyer;
    if (((t.cool -= i), t.cool <= 0)) {
      t.cool = 3.4 * difficultyById(sortie.diff).fire;
      let n = battleRandom() < 0.5 ? -1 : 1,
        s = t.model.position
          .clone()
          .add(
            new Vec3(
              n * (6.5 + battleRandom() * 4.5),
              4.9,
              -4 - battleRandom() * 15,
            ),
          ),
        r =
          sortie.ship === "xwing" || battleRandom() < 0.7
            ? { kind: "player", pos: ha() }
            : { kind: "player", pos: ha() };
      shootBolt(
        s,
        r.pos.clone().sub(s),
        60,
        "capital",
        3.2 * difficultyById(sortie.diff).damage,
        r,
        difficultyById(sortie.diff).aim * (sortie.ship === "xwing" ? 2.2 : 0.8),
      );
    }
  }
  e === "asteroids" &&
    ((sortie.progress +=
      (sortie.ship === "xwing" ? sortie.speed : 26 * speedFactor()) * i),
    sortie.progress >= aM[sortie.diff] && Co(!0, "Rendezvous reached"));
}
function II() {
  let i = sortie.mission,
    e = enemies.filter((t) => t.alive).length;
  if (i === "squadron")
    return (
      "WAVE " +
      sortie.wave +
      "/4 \xB7 " +
      e +
      " TIE" +
      (e === 1 ? "" : "S") +
      " LEFT"
    );
  if (i === "hold") {
    let t = Math.max(0, vw[sortie.diff] - sortie.t);
    return (
      "HYPERDRIVE " +
      Math.min(100, Math.floor((sortie.t / vw[sortie.diff]) * 100)) +
      "% \xB7 " +
      Math.ceil(t) +
      "s"
    );
  }
  if (i === "escort") {
    let t = Math.max(0, oM[sortie.diff] - sortie.t);
    return (
      "CORVETTE " +
      Math.ceil(sortie.corvette ? sortie.corvette.hp : 0) +
      "% \xB7 JUMP IN " +
      Math.ceil(t) +
      "s"
    );
  }
  if (i === "strike" && sortie.destroyer) {
    let t = sortie.destroyer,
      n = (t.domes[0] > 0 ? 1 : 0) + (t.domes[1] > 0 ? 1 : 0);
    return n
      ? "SHIELD DOMES LEFT " + n
      : "BRIDGE " +
          Math.max(0, Math.ceil((t.bridge / (dv[sortie.diff] || 90)) * 100)) +
          "%";
  }
  return i === "asteroids"
    ? "RENDEZVOUS " +
        Math.min(100, Math.floor((sortie.progress / aM[sortie.diff]) * 100)) +
        "%"
    : "";
}
function AM() {
  let i = difficultyById(sortie.diff),
    e = sortie.shots ? sortie.hits / sortie.shots : 0,
    t = Math.max(0, hull) / sortie.hullMax,
    n = sortie.score + (sortie.won ? 500 + 1e3 * t + 300 * e : 0);
  return (
    sortie.won && sortie.corvette && (n += sortie.corvette.hp * 5),
    (n -= sortie.allyLosses * 50),
    Math.max(0, Math.round(n * i.mult))
  );
}
function QI(i, e) {
  if (!e) return "D";
  let t = Math.max(0, hull) / sortie.hullMax;
  return t >= 0.85 && sortie.allyLosses === 0
    ? "S"
    : t >= 0.6
      ? "A"
      : t >= 0.3
        ? "B"
        : "C";
}
function Co(i, e) {
  if (!sortie || sortie.over) return;
  (unlockPointer(),
    (sortie.over = !0),
    (sortie.won = i),
    (sortie.endText = e),
    (outcome = e),
    (Bi = !1),
    (split.p1.trigger = split.p1.tapped = !1),
    (split.p2.trigger = split.p2.tapped = !1),
    quietPasses());
  for (let a of bolts) combatRoot.remove(a.mesh);
  bolts.length = 0;
  let t = AM(),
    n = QI(t, i),
    s = sortie.ship + "|" + sortie.mission + "|" + sortie.diff,
    r = l2(s, { score: t, rating: n, won: i }),
    o = B0()[s];
  ((sortie.finalScore = t),
    coop.inMission &&
      coop.role === "host" &&
      coop.connected &&
      Rn({
        t: "end",
        won: i,
        text: e,
        score: t,
        rating: n,
        kills: sortie.killsByPlayer,
        allyKills: sortie.allyKills,
        hk: sortie.hostKills || 0,
        gk: sortie.guestKills || 0,
        hull: Math.max(0, Math.round(hull)),
      }),
    ($("summary").textContent =
      (i ? "MISSION COMPLETE" : "MISSION FAILED") + " \xB7 " + e),
    ($("report").innerHTML =
      "<div>" +
      ships.find((a) => a.id === sortie.ship).name +
      " \xB7 " +
      BA(sortie.mission).name +
      " \xB7 " +
      difficultyById(sortie.diff).name +
      "</div><div>Score <b>" +
      t +
      "</b> \xB7 Rating <b>" +
      n +
      "</b>" +
      (r ? " \xB7 NEW BEST" : "") +
      "</div><div>" +
      (split.active
        ? "TIEs destroyed — P1 " +
          (sortie.crew ? cloudRoleNames[sortie.crew[0]] : "Upper") +
          " " +
          (sortie.p1Kills || 0) +
          " · P2 " +
          (sortie.crew ? cloudRoleNames[sortie.crew[1]] : "Lower") +
          " " +
          (sortie.p2Kills || 0)
        : coop.inMission
          ? "TIEs destroyed \u2014 Host: " +
            (sortie.hostKills || 0) +
            " \xB7 Player 2: " +
            (sortie.guestKills || 0)
          : sortie.killsByPlayer + " kills") +
      " \xB7 " +
      sortie.allyKills +
      " wingman kills \xB7 " +
      Math.round((sortie.hits / Math.max(1, sortie.shots)) * 100) +
      "% accuracy \xB7 " +
      Math.max(0, Math.round(hull)) +
      " hull</div><div>Best " +
      (o ? o.score + " (" + o.rating + ")" : "-") +
      "</div>"),
    ($("result").hidden = !1),
    ($("replay").textContent = "Retry"),
    (changeMission.hidden = !1),
    i
      ? (tone(520, 780, 0.08, 0.3, "triangle"),
        tone(780, 1040, 0.08, 0.4, "triangle", 0.25))
      : Zh(!0));
}
var Ph = {
    single: {
      name: "SINGLE",
      interval: 0.085,
      energy: 0.55,
      damage: 0.6,
      count: 1,
    },
    dual: { name: "DUAL", interval: 0.2, energy: 4.5, damage: 1, count: 2 },
    quad: { name: "QUAD", interval: 1.1, energy: 16, damage: 1.6, count: 4 },
  },
  v1 = ["single", "dual", "quad"],
  s0 = 100,
  RI = 11,
  FI = 0.35,
  UI = 110,
  Ds = "dual",
  Ts = s0,
  Gh = 99,
  Vc = 0;
var rA = [
  [-1, 1],
  [1, 1],
  [1, -1],
  [-1, -1],
];
function pv() {
  ((Ds = "dual"), (Ts = s0), (Gh = 99), (Vc = 0));
}
function cM() {
  !sortie ||
    sortie.ship !== "xwing" ||
    ((Ds = v1[(v1.indexOf(Ds) + 1) % 3]),
    tone(880, 1320, 0.05, 0.09, "square"),
    To(Ph[Ds].name + " FIRE", 1));
}
var lM = new THREE.Quaternion().setFromAxisAngle(new Vec3(0, 1, 0), P);
function fM(i, e) {
  let t = sortie.foils ? Sn.foil : Sn.foilClosed,
    n = Math.cos(t),
    s = Math.sin(t),
    r = new Vec3(
      i * (Sn.pivotX + Sn.muzzleX * n - Sn.muzzleY * s),
      e * (Sn.pivotY + Sn.muzzleX * s + Sn.muzzleY * n),
      Sn.pivotZ + Sn.muzzleZ,
    );
  return (
    r.applyQuaternion(lM),
    r.applyQuaternion(sortie.quat).add(sortie.pos)
  );
}
function LI(i) {
  i === "single"
    ? sample("xwingSingle", 0.28, 1)
    : i === "dual"
      ? sample("xwingDual", 0.4, 1)
      : sample("xwingQuad", 0.55, 1);
}
function fireXWing() {
  let i = Ph[Ds];
  if (Ts < i.energy)
    return (
      Gh > 0.25 && tone(240, 180, 0.04, 0.08, "square"),
      (sortie.fireCool = 0.1),
      !1
    );
  ((sortie.fireCool = i.interval), (Ts -= i.energy), (Gh = 0));
  let e = new Vec3(0, 0, -1).applyQuaternion(sortie.quat),
    t = sortie.pos.clone().addScaledVector(e, UI),
    n = null,
    s = 1 / 0,
    r = (c, l) => {
      let f = c.model.position.clone().sub(sortie.pos),
        h = f.dot(e);
      if (h <= 0.5) return;
      let u = f.addScaledVector(e, -h).length();
      u < l + h * 0.012 && u < s && ((s = u), (n = c));
    };
  for (let c of enemies) c.alive && r(c, c.radius + 0.8);
  for (let c of mi) c.alive && r(c, c.size + 0.6);
  if (sortie.destroyer) {
    let c = sortie.destroyer;
    for (let l = 0; l < 2; l++) c.domes[l] > 0 && r(destroyerTarget(l), 3.4);
    r(destroyerTarget(2), 5.5);
  }
  n = findDestroyerTarget(n, sortie.pos, e);
  let o = n && $h() ? n.model.position.clone() : t,
    a;
  Ds === "single"
    ? ((a = [rA[Vc % 4]]), Vc++)
    : Ds === "dual"
      ? ((a = Vc % 2 ? [rA[1], rA[3]] : [rA[0], rA[2]]), Vc++)
      : (a = rA);
  let A = [];
  for (let [c, l] of a) {
    let f = fM(c, l),
      h = o.clone().sub(f);
    if (
      (shootBolt(
        f,
        h,
        170,
        "player",
        i.damage,
        eu(n),
        0,
        coop.inMission && coop.role === "guest",
      ),
      coop.inMission && coop.role === "guest" && coop.connected)
    ) {
      let u = h.clone().normalize();
      A.push({
        o: [pt(f.x), pt(f.y), pt(f.z)],
        d: [zt(u.x), zt(u.y), zt(u.z)],
      });
    }
  }
  return (
    A.length &&
      Rn({
        t: "fire",
        kind: "laser",
        ship: "xwing",
        mode: Ds,
        bolts: A,
        spd: 170,
        dmg: i.damage,
      }),
    sortie.shots++,
    n && sortie.hits++,
    LI(Ds),
    !0
  );
}
function hM(i) {
  ((Gh += i), Gh > FI && Ts < s0 && (Ts = Math.min(s0, Ts + RI * i)));
}
function stepMission(i) {
  if (flightRun) {
    advanceFlightRun(i);
    return;
  }
  if (sortie.over || combatPaused || boardMode) return;
  if (((i = Math.min(i, 0.1)), coop.inMission && coop.role === "guest")) {
    oQ(i);
    return;
  }
  ((sortie.t += i),
    updateHelm(i),
    updateDualAttitude(i),
    updateFlyby(i),
    (sortie.fireCool -= i),
    split.active &&
      ((split.p1.fireCool = Math.max(0, split.p1.fireCool - i)),
      (split.p2.fireCool = Math.max(0, split.p2.fireCool - i))),
    (sortie.torpedoCool -= i),
    sortie.ship === "xwing" && hM(i),
    (sortie.sinceHit += i));
  let e = difficultyById(sortie.diff);
  (sortie.sinceHit > e.regenDelay &&
    sortie.shield < sortie.shieldMax &&
    (sortie.shield = Math.min(sortie.shieldMax, sortie.shield + e.regen * i)),
    sortie.ship === "xwing" && sM(i),
    N2(i),
    q2(i),
    W2(i),
    vI(i),
    stepBolts(i),
    GC(i),
    !sortie.over &&
      (updateMissionRules(i),
      sortie.messageTime > 0 && (sortie.messageTime -= i),
      (EA = Math.max(0, EA - i)),
      (CA = Math.max(0, CA - i)),
      impact > 0 && (impact = Math.max(0, impact - i)),
      coop.inMission && coop.role === "host" && rQ(i)));
}
function updateCombatHud() {
  if (!sortie) return;
  dI();
  let i = sortie.ship === "xwing" ? "X-WING" : $("station").textContent;
  if (
    (($("station").textContent = split.active
      ? "DUAL TURRETS \xB7 SPLIT-SCREEN"
      : (sortie.ship === "xwing"
          ? "X-WING"
          : index == 8
            ? "LOWER TURRET"
            : "UPPER TURRET") + (coop.inMission ? " \xB7 CO-OP" : "")),
    split.active)
  ) {
    let n = $("splitKillsP1"),
      s = $("splitKillsP2");
    (n && (n.textContent = (sortie.p1Kills || 0) + " KILLS"),
      s && (s.textContent = (sortie.p2Kills || 0) + " KILLS"));
  }
  (($("score").textContent =
    "SCORE " + (sortie.over ? sortie.finalScore : AM())),
    ($("time").textContent = sortie.over
      ? sortie.won
        ? "COMPLETE"
        : "FAILED"
      : II()),
    ($("hp").textContent = Math.ceil(Math.max(0, hull)) + ""),
    ($("health").style.width =
      (100 * Math.max(0, hull)) / sortie.hullMax + "%"),
    ($("health").style.background =
      hull <= sortie.hullMax * 0.3
        ? "#ff4933"
        : hull <= sortie.hullMax * 0.6
          ? "#ffab45"
          : "#79e8cf"),
    ($("shieldFill").style.width =
      (100 * sortie.shield) / sortie.shieldMax + "%"),
    ($("shieldText").textContent = Math.ceil(sortie.shield) + ""));
  let e = allies.filter((n) => n.alive).length;
  (($("objective").textContent =
    BA(sortie.mission).name.toUpperCase() +
    " \xB7 " +
    difficultyById(sortie.diff).name.toUpperCase() +
    " \xB7 " +
    BA(sortie.mission).goal +
    (allies.length ? " \xB7 WINGMEN " + e + "/" + allies.length : "") +
    (split.active
      ? " \xB7 P1 " +
        (sortie.p1Kills || 0) +
        " \xB7 P2 " +
        (sortie.p2Kills || 0)
      : coop.inMission
        ? coop.role === "guest"
          ? " \xB7 HOST " +
            (sortie.hostKills || 0) +
            " \xB7 YOU " +
            (sortie.guestKills || 0)
          : " \xB7 YOU " +
            (sortie.hostKills || 0) +
            " \xB7 P2 " +
            (sortie.guestKills || 0)
        : "")),
    ($("combatMsg").textContent = sortie.messageTime > 0 ? sortie.message : ""),
    ($("combatMsg").style.opacity = sortie.messageTime > 0 ? 1 : 0),
    ($("hitmark").style.opacity = EA > 0 ? 1 : 0),
    ($("shieldflash").style.opacity = CA * 1.6),
    ($("torps").hidden = sortie.ship !== "xwing"),
    ($("laserbar").hidden = sortie.ship !== "xwing"));
  let t = Ph[Ds];
  (($("torps").textContent =
    "LASERS " +
    t.name +
    " (G) \xB7 ENERGY " +
    Math.floor(Ts) +
    "% \xB7 " +
    (Ts >= Ph.quad.energy ? "QUAD READY" : "QUAD CHARGING") +
    " \xB7 TORPEDOES " +
    sortie.torpedoes +
    (sortie.foils ? "" : " \xB7 S-FOILS CLOSED")),
    ($("laserFill").style.width = Ts + "%"),
    ($("laserFill").style.background =
      Ts < Ph.quad.energy ? "#ff9a4a" : "#ff5a4a"),
    ($("hit").style.opacity = impact * 1.68));
}
var dA = [];
function pM(i) {
  if (!dA[i]) {
    let e = document.createElement("div");
    ((e.className = "cmark"), $("markers").appendChild(e), (dA[i] = e));
  }
  return dA[i];
}
function HI(i, e) {
  let t = enemies.filter((v) => v.alive),
    n = null,
    s = !1;
  if (t.length) {
    let v = 1 / 0;
    for (let B of t) {
      let E = B.model.position.distanceTo(sortie.pos);
      E < v && ((v = E), (n = cr(B.model)));
    }
  } else if (sortie.corvette && sortie.corvette.hp > 0)
    ((n = cr(sortie.corvette.model)), (s = !0));
  else if (sortie.destroyer) {
    let v = sortie.destroyer,
      B = v.domes[0] > 0 ? 0 : v.domes[1] > 0 ? 1 : -1;
    (B >= 0 || v.bridge > 0) &&
      ((n = destroyerMarkerPosition(v, B >= 0 ? domeOffsets[B] : bridgeOffset)),
      (s = !0));
  }
  let r = pM(e);
  if (!n) return ((r.hidden = !0), e);
  i.updateMatrixWorld();
  let o = i.worldToLocal(n.clone()),
    a = n.clone().project(i),
    A = o.z > -i.near;
  if (!A && Math.abs(a.x) <= 0.92 && Math.abs(a.y) <= 0.86 && a.z < 1)
    return ((r.hidden = !0), e);
  let l = A ? o.x : a.x,
    f = A ? o.y : a.y;
  Math.abs(l) < 1e-4 && Math.abs(f) < 1e-4 && (f = -1);
  let h = l * (innerWidth / 2),
    u = -f * (innerHeight / 2),
    d = innerWidth / 2 - 46,
    m = innerHeight / 2 - 70,
    g = Math.min(
      d / Math.max(1e-4, Math.abs(h)),
      m / Math.max(1e-4, Math.abs(u)),
    );
  ((r.hidden = !1),
    (r.className = "cmark edge" + (s ? " goal" : "")),
    (r.textContent = ""),
    (r.style.left = innerWidth / 2 + h * g + "px"),
    (r.style.top = innerHeight / 2 + u * g + "px"));
  let p = (Math.atan2(u, h) * 180) / Math.PI + 90;
  return (
    (r.style.transform = `translate(-50%, -50%) rotate(${p.toFixed(1)}deg)`),
    e + 1
  );
}
var B1 = new Vec3();
function cr(i, e) {
  return e
    ? i.localToWorld(B1.copy(e)).clone()
    : i.getWorldPosition(B1).clone();
}
function destroyerMarkerPosition(i, e) {
  let t = destroyerLocalToWorld(i, e);
  return i.model.parent ? i.model.parent.localToWorld(t) : t;
}
function kI(i, e, t) {
  if (!i[t]) {
    let n = document.createElement("div");
    ((n.className = "cmark"), e.appendChild(n), (i[t] = n));
  }
  return i[t];
}
function Bw(i, e = dA, t = $("markers"), n = innerWidth, s = innerHeight) {
  let r = 0,
    o = (a, A, c) => {
      let l = a.clone().project(i),
        f = e === dA ? pM(r++) : kI(e, t, r++);
      if (l.z > 1 || l.z < -1) {
        f.hidden = !0;
        return;
      }
      ((f.hidden = !1),
        (f.className = "cmark " + A),
        (f.style.transform = ""),
        (f.style.left = ((l.x + 1) / 2) * n + "px"),
        (f.style.top = ((1 - l.y) / 2) * s + "px"),
        (f.textContent = c || ""));
    };
  if (sortie && !sortie.over) {
    for (let a of enemies)
      a.alive &&
        o(
          cr(a.model),
          "foe",
          a.hp < a.maxHp ? a.hp + "" : a.kind === "bomber" ? "B" : "",
        );
    for (let a of allies) a.alive && o(cr(a.model), "friend", "");
    if (coop.inMission && coop.connected) {
      let a = coop.role === "host" ? "PLAYER 2" : "HOST";
      coop.remoteMesh && coop.remoteMesh.visible
        ? o(cr(coop.remoteMesh), "coop", a)
        : sortie.ship === "xwing" &&
          sortie.falconAlly &&
          o(cr(sortie.falconAlly.model), "coop", "FALCON \xB7 " + a);
    }
    if (sortie.corvette) {
      let a = r;
      o(cr(sortie.corvette.model), "goal", "CORVETTE");
      let A = e[a];
      if (A && !A.hidden) {
        let c = sortie.corvette,
          l = c.startHp || c.max || 1,
          f = Math.max(0, Math.min(100, Math.round((c.hp / l) * 100))),
          h = f > 60 ? "ok" : f > 30 ? "warn" : "crit";
        ((A.className = "cmark goal chp " + h),
          (A.innerHTML =
            '<span class="clab">CORVETTE ' +
            f +
            '%</span><span class="cbar"><i style="width:' +
            f +
            '%"></i></span>'));
      }
    }
    if (sortie.destroyer) {
      let a = sortie.destroyer;
      (i.updateMatrixWorld(), a.model.updateWorldMatrix(!0, !1));
      let A = new Vec3().setFromMatrixColumn(i.matrixWorld, 0).normalize(),
        c = new Vec3().setFromMatrixColumn(i.matrixWorld, 1).normalize(),
        l = a.model.getWorldScale(new Vec3()),
        f = Math.max(Math.abs(l.x), Math.abs(l.y), Math.abs(l.z)),
        h = (d, m, g, p, v) => {
          let B = destroyerMarkerPosition(a, d),
            E = r;
          o(B, "goal", "");
          let x = e[E];
          if (!x || x.hidden) return null;
          let P = Math.max(0, Math.min(100, Math.round((p / (v || 1)) * 100))),
            S = P > 60 ? "ok" : P > 30 ? "warn" : "crit";
          ((x.className = "cmark goal chp above " + S + " sideC"),
            (x.innerHTML =
              '<span class="chd"><span class="clab">' +
              g +
              " " +
              P +
              '%</span><span class="cbar"><i style="width:' +
              P +
              '%"></i></span></span>'));
          let Q = parseFloat(x.style.left),
            C = parseFloat(x.style.top),
            M = 13;
          for (let L = 0; L < 12; L++) {
            let U = (L / 12) * Math.PI * 2,
              N = B.clone()
                .addScaledVector(A, Math.cos(U) * m * f)
                .addScaledVector(c, Math.sin(U) * m * f)
                .project(i);
            N.z >= -1 && N.z <= 1 && (M = Math.max(M, C - ((1 - N.y) / 2) * s));
          }
          let T = x.firstElementChild;
          return {
            el: x,
            header: T,
            x: Q,
            bottom: C - M - 6,
            y: C,
            width: T.offsetWidth,
            height: T.offsetHeight,
          };
        },
        u = [];
      for (let d = 0; d < 2; d++)
        if (a.domes[d] > 0) {
          let m = h(
            domeOffsets[d],
            1.44,
            "SHIELD",
            a.domes[d],
            a.domeMax || kp,
          );
          m && u.push(m);
        }
      if (a.domes[0] <= 0 && a.domes[1] <= 0) {
        let d = h(bridgeOffset, 1, "BRIDGE", a.bridge, dv[sortie.diff] || 90);
        d && u.push(d);
      }
      if (u.length === 2) {
        u.sort((p, v) => v.bottom - p.bottom || p.x - v.x);
        let [d, m] = u;
        Math.abs(d.x - m.x) < (d.width + m.width) / 2 + 3 &&
          m.bottom > d.bottom - d.height - 3 &&
          (m.bottom = d.bottom - d.height - 3);
      }
      for (let d of u) {
        let m = d.y - d.bottom,
          g = d.el.getBoundingClientRect(),
          p = (g.top + g.bottom) / 2 - d.header.getBoundingClientRect().bottom,
          v = parseFloat(getComputedStyle(d.header).bottom);
        ((d.header.style.bottom = (v + m - p).toFixed(2) + "px"),
          d.header.style.setProperty(
            "--leader",
            Math.max(6, m - 13).toFixed(2) + "px",
          ));
      }
    }
  }
  sortie &&
    !sortie.over &&
    sortie.ship === "xwing" &&
    e === dA &&
    (r = HI(i, r));
  for (let a = r; a < e.length; a++) e[a].hidden = !0;
}
var gM = {},
  GI = new Vec3(),
  NI = new Vec3();
function mM() {
  return (
    !!sortie &&
    sortie.ship === "falcon" &&
    mode === "gun" &&
    !sortie.over &&
    !boardMode &&
    $("combatHud") &&
    !$("combatHud").hidden
  );
}
function qI(i) {
  let e = [];
  for (let o of enemies)
    o.alive && e.push({ model: o.model, kind: "foe", id: o.id });
  for (let o of allies) o.alive && e.push({ model: o.model, kind: "friend" });
  (coop.inMission &&
    coop.connected &&
    coop.remoteMesh &&
    coop.remoteMesh.visible &&
    e.push({ model: coop.remoteMesh, kind: "friend" }),
    sortie.falconAlly &&
      sortie.falconAlly.model &&
      sortie.falconAlly.model.visible &&
      e.push({ model: sortie.falconAlly.model, kind: "friend" }),
    sortie.corvette &&
      sortie.corvette.hp > 0 &&
      e.push({ model: sortie.corvette.model, kind: "goal" }),
    sortie.destroyer &&
      e.push({ model: sortie.destroyer.model, kind: "capital" }));
  let t = gunCam;
  (t.updateMatrixWorld(), space.updateWorldMatrix(!0, !1));
  let n = [],
    s = 60;
  for (let o of e) {
    let a = cr(o.model),
      A = t.worldToLocal(GI.copy(a)),
      c = space.worldToLocal(NI.copy(a)),
      l = Math.hypot(A.x, A.z);
    l > s && (s = l);
    let f = i === 8 ? c.y > 2 : c.y < -2;
    n.push({ kind: o.kind, id: o.id, x: A.x, z: A.z, d: l, other: f });
  }
  let r = s * 1.08;
  for (let o of n) {
    let a = Math.min(1, o.d / r);
    ((o.rx = (o.x / (o.d || 1)) * a),
      (o.ry = (o.z / (o.d || 1)) * a),
      o.d < 1e-4 && (o.rx = o.ry = 0),
      (o.ang = (Math.atan2(o.x, -o.z) * 180) / Math.PI),
      (o.close = 1 - a));
  }
  return { blips: n, range: r };
}
function wM(i, e, t) {
  if (!i) return;
  let n = i.clientWidth || 150,
    s = i.clientHeight || 150,
    r = Math.min(2, window.devicePixelRatio || 1),
    o = Math.round(n * r),
    a = Math.round(s * r);
  (i.width !== o || i.height !== a) && ((i.width = o), (i.height = a));
  let A = i.getContext("2d");
  (A.setTransform(r, 0, 0, r, 0, 0), A.clearRect(0, 0, n, s));
  let c = n / 2,
    l = s / 2,
    f = Math.min(n, s) / 2 - 3,
    h = A.createRadialGradient(c, l, f * 0.1, c, l, f);
  (h.addColorStop(0, "rgba(12, 30, 40, 0.88)"),
    h.addColorStop(1, "rgba(6, 12, 22, 0.9)"),
    A.beginPath(),
    A.arc(c, l, f, 0, Math.PI * 2),
    (A.fillStyle = h),
    A.fill());
  let u = (30 * Math.PI) / 180;
  (A.beginPath(),
    A.moveTo(c, l),
    A.arc(c, l, f - 1, -Math.PI / 2 - u, -Math.PI / 2 + u),
    A.closePath(),
    (A.fillStyle = "rgba(167, 255, 241, 0.09)"),
    A.fill(),
    (A.strokeStyle = "rgba(167, 255, 241, 0.28)"),
    (A.lineWidth = 1),
    A.stroke(),
    (A.strokeStyle = "rgba(121, 232, 207, 0.32)"),
    (A.lineWidth = 1));
  for (let p of [0.34, 0.67])
    (A.beginPath(), A.arc(c, l, f * p, 0, Math.PI * 2), A.stroke());
  ((A.strokeStyle = "rgba(121, 232, 207, 0.18)"),
    A.beginPath(),
    A.moveTo(c - f, l),
    A.lineTo(c + f, l),
    A.moveTo(c, l - f),
    A.lineTo(c, l + f),
    A.stroke(),
    (A.strokeStyle = "rgba(121, 232, 207, 0.75)"),
    (A.lineWidth = 1.5),
    A.beginPath(),
    A.arc(c, l, f, 0, Math.PI * 2),
    A.stroke(),
    (A.lineWidth = 1));
  for (let p = 0; p < 12; p++) {
    let v = (p * Math.PI) / 6 - Math.PI / 2,
      B = p % 3 === 0 ? 6 : 3.5;
    (A.beginPath(),
      A.moveTo(c + Math.cos(v) * (f - B), l + Math.sin(v) * (f - B)),
      A.lineTo(c + Math.cos(v) * f, l + Math.sin(v) * f),
      (A.strokeStyle =
        p === 0 ? "rgba(255, 226, 189, 0.95)" : "rgba(121, 232, 207, 0.6)"),
      A.stroke());
  }
  ((A.strokeStyle = "#ffe2bd"),
    (A.lineWidth = 1.2),
    A.beginPath(),
    A.arc(c, l, 3.2, 0, Math.PI * 2),
    A.stroke(),
    A.beginPath(),
    A.moveTo(c, l - 3.2),
    A.lineTo(c, l - 8),
    A.stroke());
  let { blips: d, range: m } = qI(e),
    g = f - 7;
  for (let p of d) {
    let v = c + p.rx * g,
      B = l + p.ry * g;
    if (p.kind === "foe") {
      let E = 2.6 + p.close * 1.8;
      p.other
        ? (A.beginPath(),
          A.arc(v, B, E, 0, Math.PI * 2),
          (A.strokeStyle = "rgba(255, 90, 74, 0.8)"),
          (A.lineWidth = 1.4),
          A.stroke(),
          (A.fillStyle = "rgba(255, 90, 74, 0.28)"),
          A.fill())
        : (A.beginPath(),
          A.arc(v, B, E + 2.2, 0, Math.PI * 2),
          (A.fillStyle =
            "rgba(255, 90, 74, " + (0.12 + p.close * 0.18).toFixed(3) + ")"),
          A.fill(),
          A.beginPath(),
          A.arc(v, B, E, 0, Math.PI * 2),
          (A.fillStyle = p.close > 0.5 ? "#ff7a66" : "#ff5a4a"),
          A.fill());
    } else
      p.kind === "friend"
        ? ((A.fillStyle = "#5dff9a"),
          A.beginPath(),
          A.moveTo(v, B - 4),
          A.lineTo(v + 3.6, B + 3),
          A.lineTo(v - 3.6, B + 3),
          A.closePath(),
          A.fill())
        : p.kind === "goal"
          ? ((A.strokeStyle = "#62b6ff"),
            (A.fillStyle = "rgba(98, 182, 255, 0.35)"),
            (A.lineWidth = 1.5),
            A.beginPath(),
            A.moveTo(v, B - 5),
            A.lineTo(v + 5, B),
            A.lineTo(v, B + 5),
            A.lineTo(v - 5, B),
            A.closePath(),
            A.fill(),
            A.stroke())
          : p.kind === "capital" &&
            ((A.fillStyle = "#ffab45"),
            (A.strokeStyle = "#ffe2bd"),
            (A.lineWidth = 1.2),
            A.beginPath(),
            A.moveTo(v, B - 7),
            A.lineTo(v + 6, B + 4.5),
            A.lineTo(v - 6, B + 4.5),
            A.closePath(),
            A.fill(),
            A.stroke());
  }
  gM[t] = {
    station: e,
    range: m,
    blips: d.map((p) => ({
      kind: p.kind,
      id: p.id,
      ang: p.ang,
      rx: p.rx,
      ry: p.ry,
      d: p.d,
      other: p.other,
    })),
  };
}
function Th(i, e) {
  i && i.hidden === e && (i.hidden = !e);
}
function drawRadar() {
  let i = $("turretRadar"),
    e = mM() && !split.active;
  (Th(i, e),
    e && wM(i, index == 8 ? 8 : 7, "solo"),
    split.active || (Th($("turretRadarP1"), !1), Th($("turretRadarP2"), !1)));
}
function OI(i) {
  let e = $(i.slot === 1 ? "turretRadarP1" : "turretRadarP2"),
    t = mM() && split.active;
  (Th(e, t),
    t && wM(e, i.station, i.slot === 1 ? "p1" : "p2"),
    Th($("turretRadar"), !1));
}
function missionFrame(i) {
  (sortie.ship === "xwing"
    ? (updatePilotCamera(),
      (zr.rotation.y += 0),
      renderer.render(arena, gi),
      Bw(gi))
    : split.active
      ? (i0(), renderSplit(i))
      : (i0(), gunFrame(i), Bw(gunCam)),
    updateCombatHud(),
    drawRadar());
}
function pilotFrame(i) {
  sortie &&
    ((sortie.over || combatPaused) && (i = 0),
    (Bi || Mo) && !YI() && fireMission(),
    (Mo = !1),
    missionFrame(i));
}
function YI() {
  return !sortie || sortie.over;
}
function lr(i, e, t = "") {
  let n = document.createElement("button");
  return ((n.innerHTML = i), t && (n.className = t), (n.onclick = e), n);
}
const cloudCrew = {
  solo: ["pilot"],
  split: ["pilot", "lower"],
  cockpit: false,
};
const cloudRoleNames = { pilot: "Pilot", upper: "Gunner 1", lower: "Gunner 2" };
function showCloudCrew(enabled) {
  const dual = lobbyMode === "split";
  const panel = $("cloudCrew"),
    roles = dual ? cloudCrew.split : cloudCrew.solo;
  panel.hidden = !enabled;
  $("boardPick").classList.toggle("cloudBoard", enabled);
  $("shipPickBlock").hidden = dual || enabled;
  $("splitPanel").querySelector("h3").textContent = enabled
    ? "PAIR YOUR MICE"
    : "LOCAL SPLIT-SCREEN (2 MICE) · DUAL FALCON TURRETS";
  for (const [i, title] of document
    .querySelectorAll(".splitPairTitle")
    .entries()) {
    title.textContent =
      "P" +
      (i + 1) +
      " · " +
      (enabled
        ? cloudRoleNames[cloudCrew.split[i]].toUpperCase()
        : i
          ? "LOWER TURRET (YELLOW)"
          : "UPPER TURRET (RED)");
  }
  if (!enabled) return;
  const rows = $("cloudRows");
  rows.replaceChildren();
  roles.forEach((role, index) => {
    const row = document.createElement("div");
    row.className = "crewRow";
    const label = document.createElement("strong");
    label.textContent = dual ? "P" + (index + 1) : "Solo";
    row.append(label);
    for (const [id, name] of Object.entries(cloudRoleNames)) {
      const button = lr(
        name + (id === "pilot" ? "" : id === "upper" ? " · Upper" : " · Lower"),
        () => {
          const other = roles.indexOf(id);
          if (other >= 0) roles[other] = roles[index];
          roles[index] = id;
          kr();
        },
        role === id ? "sel" : "",
      );
      button.dataset.role = id;
      button.setAttribute("aria-pressed", String(role === id));
      row.append(button);
    }
    rows.append(row);
  });
  const pilot = roles.indexOf("pilot");
  $("cloudView").hidden = dual || pilot < 0;
  $("cloudView").textContent = cloudCrew.cockpit
    ? "View · Cockpit ⇄"
    : "View · Chase ⇄";
  $("cloudView").onclick = () => {
    cloudCrew.cockpit = !cloudCrew.cockpit;
    kr();
  };
  $("cloudHelm").textContent =
    pilot < 0
      ? "Autopilot flies the route"
      : (dual ? "P" + (pilot + 1) + " pilots" : "Manual flight") +
        " · Forward gun " +
        (roles.includes("upper") ? "2" : "1");
}
function kr() {
  const network = lobbyMode === "coop" || !!coop.role;
  if (network && ["trench", "pursuit"].includes(choice.mission))
    choice.mission = "squadron";
  const pursuit = choice.mission === "pursuit";
  if (pursuit) choice.ship = "falcon";
  let i = $("shipChoices"),
    e = $("missionChoices"),
    t = $("diffChoices"),
    n = $("laserChoices");
  (i.replaceChildren(
    ...ships.map((o) =>
      lr(
        o.name + "<small>" + o.blurb + "</small>",
        () => {
          ((choice.ship = o.id), Lp("ship"), kr());
        },
        choice.ship === o.id ? "sel" : "",
      ),
    ),
  ),
    e.replaceChildren(
      ...Vh.map((o) =>
        lr(
          o.name,
          () => {
            coop.role !== "guest" &&
              ((choice.mission = o.id), Lp("mission"), kr());
          },
          (choice.mission === o.id ? "sel" : "") +
            (coop.role === "guest" ? " coop-locked" : ""),
        ),
      ),
    ),
    t.replaceChildren(
      ...difficulties.map((o) =>
        lr(
          o.name +
            "<small>" +
            (pursuit
              ? pursuitSummary(o.id)
              : choice.mission === "trench"
                ? threatSummary(o.id)
                : o.blurb) +
            "</small>",
          () => {
            coop.role !== "guest" && ((choice.diff = o.id), Lp("diff"), kr());
          },
          (choice.diff === o.id ? "sel" : "") +
            (coop.role === "guest" ? " coop-locked" : ""),
        ),
      ),
    ),
    n &&
      (choice.lasers !== "straight" && (choice.lasers = "assist"),
      n.replaceChildren(
        ...l1.map((o) =>
          lr(
            o.name + "<small>" + o.blurb + "</small>",
            () => {
              coop.role !== "guest" &&
                ((choice.lasers = o.id),
                saveChoice(choice),
                Lp("lasers"),
                kr());
            },
            (choice.lasers === o.id ? "sel" : "") +
              (coop.role === "guest" ? " coop-locked" : ""),
          ),
        ),
      ),
      Array.from(n.children).forEach((o, a) => (o.dataset.id = l1[a].id))));
  for (let [o, a] of [
    [i, ships],
    [e, Vh],
    [t, difficulties],
  ])
    Array.from(o.children).forEach((A, c) => (A.dataset.id = a[c].id));
  e.querySelector('[data-id="trench"]').hidden = network;
  e.querySelector('[data-id="pursuit"]').hidden = network;
  showCloudCrew(pursuit);
  let s = BA(choice.mission);
  (($("briefText").textContent = s.brief),
    ($("briefGoal").textContent =
      "Objective: " +
      s.goal +
      (choice.ship === "xwing"
        ? " Fly the X-wing; the Falcon fights alongside you."
        : " Man the Falcon's turret.")));
  if (pursuit) {
    const dual = lobbyMode === "split",
      pilot = (dual ? cloudCrew.split : cloudCrew.solo).includes("pilot");
    $("briefGoal").textContent =
      (pilot
        ? "W/S climb & dive • A/D left & right • C pilot view • "
        : "Autopilot • ") +
      "Wheel speed • Click fire • " +
      (dual || !pilot ? "Space turns gunner" : "Space turns chase view") +
      (dual ? " • Hide in cloud for 2s" : "");
  }
  if (s.id === "trench") {
    $("briefText").textContent =
      s.brief + " " + trenchBrief(choice.diff, lobbyMode === "split");
    $("briefGoal").textContent =
      (choice.ship === "xwing"
        ? "Mouse or arrows steer • C cockpit/chase"
        : "Mouse aims • A dives • D climbs") +
      " • W/S speed • Click fires • Space launches torpedoes";
  }
  let r = B0()[choice.ship + "|" + choice.mission + "|" + choice.diff];
  (($("bestLine").textContent = r
    ? "Best: " +
      r.score +
      " \xB7 rating " +
      r.rating +
      (r.won ? " \xB7 completed" : "")
    : "Best: none yet"),
    ls(),
    refreshPairing());
}
function showBoard(i) {
  ((boardMode = i),
    unlockPointer(),
    ($("board2").hidden = !1),
    ($("pauseText").hidden = i !== "pause"),
    ($("boardPick").hidden = i === "pause"),
    ($("boardTitle").textContent =
      i === "pause" ? "PAUSED" : "COMBAT MISSIONS"));
  let e = $("boardButtons"),
    t = [];
  if (i === "pause")
    (t.push(lr("Resume", resumeMission, "action")),
      t.push(lr("Retry mission", () => launchMission())),
      t.push(lr("Change mission", () => showBoard("board"))),
      t.push(lr("Leave to ship", leaveMission)));
  else {
    (split.active ? (lobbyMode = "split") : coop.role && (lobbyMode = "coop"),
      bM(),
      kr());
    let n = lr("Launch", () => launchMission(), "action");
    ((n.id = "boardLaunchBtn"),
      (n.hidden = lobbyMode === "split"),
      t.push(n),
      sortie && !sortie.over && t.push(lr("Back to battle", resumeMission)),
      t.push(lr("Back to ship", leaveMission)));
  }
  if (flightRun) {
    flightRun.tick(0);
    resetHelmKeys();
    Ns = {};
    Mo = false;
  }
  (e.replaceChildren(...t),
    (Bi = !1),
    (split.p1.trigger = split.p1.tapped = !1),
    (split.p2.trigger = split.p2.tapped = !1));
}
function hideBoard() {
  ((boardMode = ""),
    ($("board2").hidden = !0),
    split.active || disconnectBridge());
}
function resumeMission() {
  (hideBoard(), (combatPaused = !1));
}
function openMissions() {
  if (flight) return;
  (sortie || ((e0.index = index), (e0.mode = mode)), showBoard("board"));
}
function launchMission(i = 0) {
  if (!i && split.active && (boardMode !== "board" || lobbyMode === "split")) {
    launchSplit();
    return;
  }
  if (!i && coop.role === "host" && coop.connected) {
    gv();
    return;
  }
  if (
    (endSplit(),
    hideBoard(),
    (combatPaused = !1),
    _r(),
    choice.ship === "xwing")
  )
    WI();
  else {
    let e = i || 7;
    ((mode !== "gun" || index !== e) && go(e),
      startMission("falcon", choice.mission, choice.diff),
      pv(),
      ($("combat").querySelector("span").textContent =
        "Mouse / \u2190\xB7\u2192 spin 360\xB0 \xB7 W/S Falcon speed \xB7 A/D pitch (A nose down, D nose up) \xB7 Hold left mouse button or Space to fire"),
      ($("combatHud").hidden = !1),
      document.body.classList.add("combat"),
      ($("switchGun").hidden = !0));
  }
}
function WI() {
  (closeMap(),
    mode !== "pilot" && ((e0.index = mode ? e0.index : index), leaveMode()),
    (mode = "pilot"),
    document.body.classList.add("special", "gun", "combat"),
    ($("game").hidden = !1),
    ($("combatHud").hidden = !1),
    ($("switchGun").hidden = !0),
    ($("combat").querySelector("span").textContent =
      "Mouse steer \xB7 W/S speed \xB7 Left mouse button or Space fire \xB7 F torpedo \xB7 G lasers"),
    startMission("xwing", choice.mission, choice.diff),
    pv(),
    (bo.visible = !1),
    (Zi.visible = !1),
    (Po.visible = !1));
}
function leaveMission() {
  (endSplit(),
    i0(),
    unlockPointer(),
    hideBoard(),
    (combatPaused = !1),
    sortie && (clearCombatObjects(), (sortie = null)),
    ($("combatHud").hidden = !0),
    document.body.classList.remove("combat"),
    ($("switchGun").hidden = !1),
    ($("combat").querySelector("span").textContent =
      "Steer to track \xB7 Hold left mouse button or Space to fire"),
    (Zi.visible = !0),
    (Po.visible = !0),
    (bo.visible = !0));
  for (let i of dA) i.hidden = !0;
  ((outcome = ""),
    (initialized = !1),
    (hull = 100),
    ($("result").hidden = !0),
    ($("replay").textContent = "Play again"),
    (coop.inMission = !1),
    mode === "pilot"
      ? (leaveMode(), go(0))
      : mode === "gun"
        ? beginRide(index, !0)
        : mode === "ride" && g0(),
    coop.role && coop.connected && (showBoard("board"), ls()));
}
function pauseMission() {
  !sortie ||
    sortie.over ||
    boardMode === "board" ||
    (unlockPointer(),
    boardMode === "pause"
      ? resumeMission()
      : ((combatPaused = !0), showBoard("pause")));
}
var as = { voice: null, moving: !1, dir: 0, last: 0 };
function BM() {
  let i = cam.position.x - lip,
    e = cam.position.z,
    t = Math.hypot(i, e, onGround ? 1.5 : 0);
  return (
    (onGround || mode === "hull" ? 0.8 : 1) *
    Math.max(0.06, Math.min(1, 1 - (t - 3) / 26))
  );
}
function EM() {
  const direction = Math.sign(rampGoal - rampProgress);
  // Play the original pneumatic sequence once, including automatic takeoff closure.
  if (direction && (!as.moving || as.dir !== direction)) {
    const level = BM(),
      closing = direction > 0;
    sample("air", 0.85 * level, closing ? 0.61 : 0.76);
    sample("latch", level, closing ? 0.88 : 1, 2.25);
    as.dir = direction;
  }
  as.moving = direction !== 0;
}
var iw = { voice: null };
function pilotAudio() {
  let i =
    mode === "pilot" && sortie && !sortie.over && !combatPaused && !boardMode;
  if (!fx) return;
  if (!iw.voice) {
    if (!i) return;
    let s = {};
    ((s.gain = fx.createGain()),
      (s.gain.gain.value = 0),
      s.gain.connect(vi),
      (s.filter = fx.createBiquadFilter()),
      (s.filter.type = "lowpass"),
      (s.filter.frequency.value = 520),
      s.filter.connect(s.gain),
      (s.oscs = [62, 93, 124.5].map((r, o) => {
        let a = fx.createOscillator();
        return (
          (a.type = o === 1 ? "sawtooth" : "triangle"),
          (a.frequency.value = r),
          a.connect(s.filter),
          a.start(),
          a
        );
      })),
      (iw.voice = s));
  }
  let e = iw.voice,
    t = fx.currentTime,
    n = sortie ? sortie.speed : 20;
  (e.gain.gain.setTargetAtTime(i && !muted ? 0.035 + n * 0.0012 : 0, t, 0.12),
    e.oscs.forEach((s, r) =>
      s.frequency.setTargetAtTime(
        [62, 93, 124.5][r] * (0.85 + n / 60),
        t,
        0.15,
      ),
    ));
}
var lastFrame = performance.now();
function renderLoop(i) {
  requestAnimationFrame(renderLoop);
  let e = Math.min(mode === "gun" ? 0.5 : 0.085, (i - lastFrame) / 1e3);
  if (
    ((lastFrame = i), !$("chart").hidden || $("guide").open || document.hidden)
  )
    return;
  shipAudio(e);
  if (flightRun) {
    advanceFlightRun(Math.min(0.1, e));
    flightRun.render();
    return;
  }
  updateRamp(e);
  pilotAudio();
  updateTasks(e);
  if (nap) {
    napFrame(e);
    return;
  }
  if (flight) {
    flyFrame(e);
    return;
  }
  if (jump && !sortie) travelFrame(e);
  else advanceBattle(e);
  setEnvironment(!jump && (!initialized || !!outcome));
  if (mode === "ride") {
    rideFrame(e);
    return;
  }
  if (mode === "gun") {
    sortie ? missionFrame(e) : gunFrame(e);
    return;
  }
  if (mode === "pilot") {
    pilotFrame(e);
    return;
  }
  if (mode === "hull") {
    hullFrame();
    return;
  }
  let t = +!!keys.w - !!keys.s,
    n = +!!keys.d - !!keys.a,
    s = +!!keys.arrowleft - !!keys.arrowright,
    r = +!!keys.arrowup - !!keys.arrowdown;
  const crewActive = !onGround && !boardMode && !mode && !sortie;
  if (mechanic.tick(e, crewActive)) dirty = true;
  if (astromech.tick(e, crewActive)) dirty = true;
  if (
    (mouseWalk && !canWalkWithMouse() && (mouseWalk = null),
    animateDoor(e),
    !!(dirty || s || r || t || n || mouseWalk))
  ) {
    if (
      (mouseWalk && walkMouse(e),
      (dirty = !1),
      (us || oi) && (s = r = 0),
      (yaw += e * s * 1.65),
      (pitch = THREE.MathUtils.clamp(pitch + e * r * 1.3, -1.54, 1.54)),
      cam.rotation.set(pitch, yaw, 0, "YXZ"),
      (cam.fov =
        fov + (standing && !standing.table && jump ? $c.intensity * 1.7 : 0)),
      cam.updateProjectionMatrix(),
      !standing && (t || n))
    ) {
      let o = cam.position,
        a = (e * (keys.shift ? 3.5 : 1.86)) / Math.hypot(t, n),
        A = a * (n * Math.cos(yaw) - t * Math.sin(yaw)),
        c = a * (-t * Math.cos(yaw) - n * Math.sin(yaw)),
        l = o.x,
        f = o.z;
      (walk(o.x + A, o.z) && (o.x += A),
        walk(o.x, o.z + c) && (o.z += c),
        walk(l, f) || restoreWalkPosition(l, f, A, c),
        moved(),
        AC(Math.hypot(o.x - l, o.z - f)));
    }
    (updateRamp(0),
      ($("climb").hidden = !nearLadder()),
      ($("pilot").hidden = index !== 0 || onGround),
      ($("sit").textContent = standing
        ? "E \xB7 Stand up"
        : "E \xB7 Sit in pilot seat"),
      ($("jump").hidden = !standing),
      ($("launch").hidden =
        !standing || !!jump || inOrbit || !!mode || (initialized && !outcome)),
      ($("launch").disabled = rampProgress !== rampGoal),
      finishFrame());
  }
}
requestAnimationFrame(renderLoop);
$("missionsBtn").onclick = () => openMissions();
$("missionBtn2").onclick = () => openMissions();
$("pauseBtn").onclick = () => pauseMission();
var changeMission = document.createElement("button");
changeMission.id = "changeMission";
changeMission.textContent = "Change mission";
changeMission.hidden = !0;
changeMission.onclick = () => {
  (($("result").hidden = !0), showBoard("board"));
};
$("standDown").after(changeMission);
window.combat = {
  launch: (i, e, t) => {
    ((choice = { ...choice, ship: i, mission: e, diff: t }), launchMission());
  },
  step: (i, e = 1) => {
    for (; e-- > 0;) stepMission(i);
  },
  state: () =>
    sortie && {
      ship: sortie.ship,
      mission: sortie.mission,
      diff: sortie.diff,
      t: sortie.t,
      over: sortie.over,
      won: sortie.won,
      text: sortie.endText,
      hull: hull,
      shield: sortie.shield,
      score: sortie.score,
      finalScore: sortie.finalScore,
      wave: sortie.wave,
      enemies: enemies.filter((i) => i.alive).length,
      allies: allies.filter((i) => i.alive).length,
      allyList: allies.length,
      kills: sortie.killsByPlayer,
      allyKills: sortie.allyKills,
      progress: sortie.progress,
      helm: { throttle: helm.throttle, pitch: helm.pitch, pathT: helm.pathT },
      destroyerPos: sortie.destroyer
        ? sortie.destroyer.model.position.toArray()
        : null,
      spaceQuat: space.quaternion.toArray(),
      viewDir: new Vec3(0, 0, -1)
        .applyQuaternion(space.quaternion.clone().invert())
        .toArray(),
      playerBolts: bolts
        .filter((i) => i.team === "player")
        .map((i) => ({
          d: i.dir.toArray(),
          p: i.mesh.position.toArray(),
          parent: i.mesh.parent === combatRoot ? "combatRoot" : "other",
        })),
      combatRootQuat: combatRoot.quaternion.toArray(),
      corvette: sortie.corvette && sortie.corvette.hp,
      destroyer: sortie.destroyer && {
        domes: [...sortie.destroyer.domes],
        bridge: sortie.destroyer.bridge,
      },
      mode: Ds,
      energy: Ts,
      paused: combatPaused,
      menu: boardMode,
      view: mode,
      pos: sortie.pos.toArray(),
    },
  enemies: () => enemies,
  allies: () => allies,
  rocks: () => mi,
  bolts: () => bolts,
  get sortie() {
    return sortie;
  },
  fire: () => fireMission(),
  torpedo: () => (flightRun ? flightRun.fire() : launchTorpedo()),
  trench: () =>
    sortie?.mission === "trench" ? (flightRun?.state() ?? null) : null,
  pursuit: () =>
    sortie?.mission === "pursuit" ? (flightRun?.state() ?? null) : null,
  mechanic: () => mechanic.state(),
  astromech: () => astromech.state(),
  checkCrewRoutes: () => mechanic.checkRoutes(),
  end: (i, e) => Co(i, e),
  hurt: (i) => kh(i),
  leave: () => leaveMission(),
  records: () => B0(),
  info: () => [renderer.info.render.calls, renderer.info.render.triangles],
};
window.combat.dual = () => ({
  active: yo(),
  pitch: dual.pitch,
  yaw: dual.yaw,
  roll: dual.roll,
  quat: dual.quat.toArray(),
  spaceQuat: space.quaternion.toArray(),
  index: index,
  corvetteShip:
    sortie && sortie.corvette
      ? sortie.corvette.model.position
          .clone()
          .applyQuaternion(dual.inv)
          .toArray()
      : null,
  corvetteBattle:
    sortie && sortie.corvette ? sortie.corvette.model.position.toArray() : null,
  tieShipY: enemies.filter((i) => i.alive).map((i) => tM(i.model.position)),
  tieBattleY: enemies.filter((i) => i.alive).map((i) => i.model.position.y),
});
window.combat.dbg = () => ({
  spin: spin,
  aim: aim,
  traverse: traverse,
  gunCam: gunCam,
  sortie: sortie,
  playerShip: gr,
  flightCam: gi,
  enemies: enemies,
  allies: allies,
  arena: arena,
  space: space,
  combatRoot: combatRoot,
  V: Vec3,
  T: THREE,
  dbgDome: domeOffsets,
  dbgBridge: bridgeOffset,
  scene: scene,
  rampPivot: rampPivot,
});
window.combat.dbgAim = null;
window.combat.quarters = () => ({
  door: crewDoor.travel,
  sleeping: !!nap,
  alert: driveFault,
  repairs: repairStep,
  position: cam.position.toArray(),
});
window.combat.orbitFour = () => ({
  mode: !us ? null : dropMode ? "drop" : "free",
  cells: Array.from(zs),
  dropping: falling?.slot ?? null,
  winningLine: fr?.slice() ?? null,
});
window.combat.radar = () => gM;
window.combat.goStation = (i) => go(i);
Object.assign(window.combat.dbg(), {});
window.combat.audio = () => ({
  fx: fx,
  master: vi,
  noiseBuffer: la,
  rampAudio: as,
  muted: muted,
});
window.combat.setAudio = (i, e, t) => {
  ((fx = i), (vi = e), t && (la = t));
};
window.combat.ramp = (i, e) => (
  i !== void 0 && (rampProgress = i),
  e !== void 0 && (rampGoal = e),
  [rampProgress, rampGoal]
);
window.combat.rampSound = () => EM();
window.combat.cycleLaser = () => cM();
window.combat.lasers = () => ({ mode: Ds, energy: Ts, cycle: Vc });
window.combat.setLaser = (i, e) => {
  (i && (Ds = i), e !== void 0 && (Ts = e));
};
window.combat.tips = () => rA.map(([i, e]) => fM(i, e).toArray());
var C1 = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789",
  XI = "https://imperator-ice.pages.dev/ice",
  jI = [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun.cloudflare.com:3478" },
    {
      urls: [
        "turn:eu-0.turn.peerjs.com:3478",
        "turn:us-0.turn.peerjs.com:3478",
      ],
      username: "peerjs",
      credential: "peerjsp",
    },
  ],
  MM = 0,
  pt = (i) => Math.round(i * 100) / 100,
  zt = (i) => Math.round(i * 1e3) / 1e3,
  ZI = { fighter: 0, interceptor: 1, bomber: 2 },
  $I = ["fighter", "interceptor", "bomber"];
function iu(i) {
  return String(i || "")
    .trim()
    .toUpperCase()
    .replace(/^FALCON-COOP-/, "")
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 6);
}
function eQ() {
  let i = "";
  for (let e = 0; e < 6; e++) i += C1[Math.floor(Math.random() * C1.length)];
  return i;
}
function xM(i) {
  return "falcon-coop-" + iu(i);
}
async function yM() {
  try {
    let i = new AbortController(),
      e = setTimeout(() => i.abort(), 5e3),
      t = await fetch(XI, { cache: "no-store", signal: i.signal });
    if ((clearTimeout(e), !t.ok)) throw new Error("ice " + t.status);
    let n = await t.json();
    if (Array.isArray(n.iceServers) && n.iceServers.length) return n.iceServers;
  } catch {}
  return jI;
}
var coop = {
  role: "",
  code: "",
  connected: !1,
  connecting: !1,
  inMission: !1,
  hostShip: "falcon",
  guestShip: "falcon",
  hostTurret: 7,
  guestTurret: 8,
  peer: null,
  conn: null,
  bc: null,
  bcId: "b" + Math.random().toString(36).slice(2, 9),
  snapAcc: 0,
  poseAcc: 0,
  remoteMesh: null,
  remotePos: new Vec3(10, 3, 34),
  remoteQuat: new THREE.Quaternion(),
  remoteFoils: !0,
  remoteEnemies: new Map(),
  remoteRocks: new Map(),
  remoteAllies: [],
  remoteCorvette: null,
  lastError: "",
  statusText: "",
};
function DM() {
  try {
    return (
      new URLSearchParams(location.search).get("net") === "local" &&
      typeof BroadcastChannel == "function"
    );
  } catch {
    return !1;
  }
}
function Rn(i) {
  if (coop.connected)
    try {
      coop.bc
        ? coop.bc.postMessage({ from: coop.bcId, role: coop.role, payload: i })
        : coop.conn && coop.conn.open && coop.conn.send(i);
    } catch {}
}
function y0() {
  coop.hostShip === "falcon" && coop.guestShip === "falcon"
    ? ((coop.hostTurret = 7), (coop.guestTurret = 8))
    : ((coop.hostTurret = 7), (coop.guestTurret = 7));
}
function M1(i, e, t) {
  return i === "xwing"
    ? "X-wing"
    : t
      ? e === 8
        ? "Falcon Bottom Turret"
        : "Falcon Top Turret"
      : "Falcon Turret";
}
function ls() {
  let i = $("coopIdle"),
    e = $("coopActive"),
    t = $("coopRoomBadge"),
    n = $("coopCopyLinkBtn"),
    s = $("coopStatus"),
    r = $("coopRoster"),
    o = $("coopLaunchBtn"),
    a = $("coopError");
  if (!i || !e) return;
  if (
    ((a.hidden = !coop.lastError),
    (a.textContent = coop.lastError || ""),
    !coop.role)
  ) {
    ((i.hidden = !1), (e.hidden = !0));
    return;
  }
  ((i.hidden = !0), (e.hidden = !1), (t.textContent = "ROOM " + coop.code));
  let A = location.protocol === "http:" || location.protocol === "https:";
  ((n.hidden = !(coop.role === "host" && A)), y0());
  let c = coop.hostShip === "falcon" && coop.guestShip === "falcon",
    l = M1(coop.hostShip, coop.hostTurret, c),
    f = M1(coop.guestShip, coop.guestTurret, c);
  coop.role === "host"
    ? ((s.textContent = coop.connected
        ? "Player 2 connected (" + f + ")"
        : coop.connecting
          ? "Opening room\u2026"
          : "Waiting for Player 2\u2026 share room code " + coop.code),
      (r.textContent =
        "You (Host): " +
        l +
        (coop.connected ? " \xB7 Player 2: " + f : "") +
        " \xB7 " +
        BA(choice.mission).name +
        " (" +
        difficultyById(choice.diff).name +
        ")"),
      (o.hidden = !1),
      (o.disabled = !coop.connected))
    : ((s.textContent = coop.connected
        ? "Connected \u2014 waiting for Host to launch"
        : coop.statusText || "Connecting to room " + coop.code + "\u2026"),
      (r.textContent = coop.connected
        ? "Host: " +
          l +
          " \xB7 You (P2): " +
          f +
          " \xB7 " +
          BA(choice.mission).name +
          " (" +
          difficultyById(choice.diff).name +
          ")"
        : "Pick your ship above (Falcon Turret or X-wing)"),
      (o.hidden = !0));
}
function Lp(i) {
  coop.role &&
    (coop.role === "host"
      ? ((coop.hostShip = choice.ship),
        coop.connected &&
          Rn({
            t: "lobby",
            mission: choice.mission,
            diff: choice.diff,
            lasers: choice.lasers,
            hostShip: coop.hostShip,
            guestShip: coop.guestShip,
          }))
      : coop.role === "guest" &&
        i === "ship" &&
        ((coop.guestShip = choice.ship),
        y0(),
        coop.connected && Rn({ t: "guest_ship", ship: choice.ship }),
        ls()),
    ls());
}
function D0() {
  (coop.remoteMesh &&
    (combatRoot.remove(coop.remoteMesh), (coop.remoteMesh = null)),
    coop.remoteEnemies.clear(),
    coop.remoteRocks.clear(),
    (coop.remoteAllies.length = 0),
    (coop.remoteCorvette = null));
}
function tQ() {
  if (
    (D0(), (coop.role === "host" ? coop.guestShip : coop.hostShip) === "xwing")
  ) {
    let e = ov();
    el(e, !0);
    let t = coop.role === "host" && coop.hostShip === "xwing" ? 10 : 0;
    (e.position.set(t, 3, 34),
      combatRoot.add(e),
      (coop.remoteMesh = e),
      coop.remotePos.copy(e.position),
      coop.remoteQuat.copy(e.quaternion),
      (coop.remoteFoils = !0));
  }
}
function Ji(i = "") {
  let e = coop.inMission,
    t = coop.role;
  try {
    coop.connected && Rn({ t: "bye" });
  } catch {}
  try {
    coop.conn && coop.conn.close();
  } catch {}
  try {
    coop.peer && coop.peer.destroy();
  } catch {}
  try {
    coop.bc && coop.bc.close();
  } catch {}
  (t === "guest" && qc && ((choice.lasers = qc), (qc = null)),
    (coop.peer = null),
    (coop.conn = null),
    (coop.bc = null),
    (coop.role = ""),
    (coop.code = ""),
    (coop.connected = !1),
    (coop.connecting = !1),
    (coop.inMission = !1),
    (coop.statusText = ""),
    (coop.lastError = i || ""),
    D0(),
    e && t === "guest" && (leaveMission(), openMissions()),
    kr());
}
function qh() {
  if (!coop.role) return;
  let i = coop.role === "host",
    e = coop.inMission;
  ((coop.connected = !1),
    (coop.conn = null),
    D0(),
    i
      ? (e &&
          sortie &&
          !sortie.over &&
          ((coop.inMission = !1),
          To("Player 2 disconnected \u2014 continuing solo", 4, !0)),
        ls())
      : Ji("Host disconnected."));
}
async function PM(i = "") {
  if (
    (coop.role && Ji(),
    (coop.lastError = ""),
    (coop.role = "host"),
    (coop.code = iu(i) || eQ()),
    (coop.hostShip = choice.ship),
    (coop.guestShip = "falcon"),
    (coop.connected = !1),
    (coop.connecting = !0),
    ls(),
    DM())
  ) {
    let n = new BroadcastChannel("falcon-coop-" + coop.code);
    return (
      (coop.bc = n),
      (coop.connecting = !1),
      (n.onmessage = (s) => {
        let r = s.data;
        if (!(!r || r.from === coop.bcId)) {
          if (r.payload && r.payload.t === "bc_join") {
            ((coop.connected = !0),
              (coop.guestShip = r.payload.ship || "falcon"),
              Rn({
                t: "bc_welcome",
                mission: choice.mission,
                diff: choice.diff,
                lasers: choice.lasers,
                hostShip: coop.hostShip,
                guestShip: coop.guestShip,
              }),
              ls());
            return;
          }
          r.payload && r0(r.payload);
        }
      }),
      ls(),
      coop.code
    );
  }
  let e = globalThis.Peer;
  if (!e) return (Ji("PeerJS failed to load."), "");
  let t = await yM();
  if (coop.role !== "host") return "";
  try {
    let n = new e(xM(coop.code), { debug: 1, config: { iceServers: t } });
    ((coop.peer = n),
      n.on("open", () => {
        coop.peer === n && ((coop.connecting = !1), ls());
      }),
      n.on("connection", (s) => {
        if (coop.peer !== n) return;
        if (coop.conn && coop.conn !== s)
          try {
            coop.conn.close();
          } catch {}
        coop.conn = s;
        let r = () => {
          coop.conn === s &&
            ((coop.connected = !0),
            (coop.lastError = ""),
            Rn({
              t: "lobby",
              mission: choice.mission,
              diff: choice.diff,
              lasers: choice.lasers,
              hostShip: coop.hostShip,
              guestShip: coop.guestShip,
            }),
            ls());
        };
        (s.on("open", r),
          s.open && r(),
          s.on("data", (o) => {
            coop.conn === s && o && typeof o == "object" && r0(o);
          }),
          s.on("close", () => {
            coop.conn === s && qh();
          }),
          s.on("error", () => {
            coop.conn === s && qh();
          }));
      }),
      n.on("disconnected", () => {
        try {
          n && !n.destroyed && n.reconnect();
        } catch {}
      }),
      n.on("error", (s) => {
        coop.peer === n &&
          (s && s.type === "unavailable-id"
            ? Ji("Room code already in use \u2014 try hosting again.")
            : s &&
              s.type !== "webrtc" &&
              Ji(
                "Online connection error: " +
                  (s.type || s.message || "network"),
              ));
      }));
  } catch (n) {
    return (
      Ji("Could not open room: " + (n && n.message ? n.message : String(n))),
      ""
    );
  }
  return coop.code;
}
async function Cw(i) {
  let e = iu(i);
  if (e.length < 4)
    return (
      (coop.lastError = "Enter a 6-character room code to join."),
      ls(),
      !1
    );
  if (
    (coop.role && Ji(),
    (coop.lastError = ""),
    (qc = choice.lasers === "straight" ? "straight" : "assist"),
    (coop.role = "guest"),
    (coop.code = e),
    (coop.guestShip = choice.ship),
    (coop.connected = !1),
    (coop.connecting = !0),
    (coop.statusText = "Connecting to room " + e + "\u2026"),
    ls(),
    DM())
  ) {
    let s = new BroadcastChannel("falcon-coop-" + e);
    coop.bc = s;
    let r = setTimeout(() => {
      !coop.connected &&
        coop.role === "guest" &&
        Ji("No room found with code " + e + ".");
    }, 3e3);
    return (
      (s.onmessage = (o) => {
        let a = o.data;
        if (!(!a || a.from === coop.bcId || !a.payload)) {
          if (a.payload.t === "bc_welcome") {
            (clearTimeout(r),
              (coop.connected = !0),
              (coop.connecting = !1),
              (choice.mission = a.payload.mission),
              (choice.diff = a.payload.diff),
              a.payload.lasers &&
                (choice.lasers =
                  a.payload.lasers === "assist" ? "assist" : "straight"),
              (coop.hostShip = a.payload.hostShip),
              (coop.guestShip = choice.ship),
              kr());
            return;
          }
          r0(a.payload);
        }
      }),
      s.postMessage({
        from: coop.bcId,
        role: "guest",
        payload: { t: "bc_join", ship: choice.ship },
      }),
      !0
    );
  }
  let t = globalThis.Peer;
  if (!t) return (Ji("PeerJS failed to load."), !1);
  let n = await yM();
  if (coop.role !== "guest") return !1;
  try {
    let s = new t({ debug: 1, config: { iceServers: n } });
    coop.peer = s;
    let r = setTimeout(() => {
      !coop.connected &&
        coop.peer === s &&
        Ji("Timed out connecting to room " + e + ".");
    }, 25e3);
    (s.on("open", () => {
      if (coop.peer !== s) return;
      let o = s.connect(xM(e), { reliable: !0, serialization: "json" });
      ((coop.conn = o),
        o.on("open", () => {
          (clearTimeout(r),
            coop.conn === o &&
              ((coop.connected = !0),
              (coop.connecting = !1),
              (coop.lastError = ""),
              Rn({ t: "guest_ship", ship: choice.ship }),
              kr()));
        }),
        o.on("data", (a) => {
          coop.conn === o && a && typeof a == "object" && r0(a);
        }),
        o.on("close", () => {
          (clearTimeout(r), coop.conn === o && qh());
        }),
        o.on("error", () => {
          (clearTimeout(r), coop.conn === o && qh());
        }));
    }),
      s.on("error", (o) => {
        coop.peer === s &&
          (o && o.type === "peer-unavailable"
            ? (clearTimeout(r), Ji("No host found for room " + e + "."))
            : o &&
              o.type !== "webrtc" &&
              (clearTimeout(r),
              Ji("Connection error: " + (o.type || o.message || "network"))));
      }));
  } catch (s) {
    return (
      Ji("Could not join room: " + (s && s.message ? s.message : String(s))),
      !1
    );
  }
  return !0;
}
function gv() {
  if (["trench", "pursuit"].includes(choice.mission)) return;
  coop.role !== "host" ||
    !coop.connected ||
    ((coop.hostShip = choice.ship),
    y0(),
    (coop.inMission = !0),
    (coop.snapAcc = 0),
    Rn({
      t: "start",
      mission: choice.mission,
      diff: choice.diff,
      lasers: choice.lasers,
      hostShip: coop.hostShip,
      guestShip: coop.guestShip,
      hostTurret: coop.hostTurret,
      guestTurret: coop.guestTurret,
    }),
    launchMission(coop.hostShip === "falcon" ? coop.hostTurret : 7));
}
function nQ(i) {
  if (!sortie || sortie.over) return;
  let e = Array.isArray(i.bolts) ? i.bolts : [];
  for (let t of e) {
    if (!t || !t.o || !t.d) continue;
    let n = new Vec3(t.o[0], t.o[1], t.o[2]),
      s = new Vec3(t.d[0], t.d[1], t.d[2]).normalize(),
      r = null,
      o = 1 / 0,
      a = (f, h) => {
        let u = f.model.position.clone().sub(n),
          d = u.dot(s);
        if (d <= 0.5) return;
        let m = u.addScaledVector(s, -d).length();
        m < h + d * 0.015 && m < o && ((o = m), (r = f));
      };
    for (let f of enemies) f.alive && a(f, f.radius + 1.1);
    for (let f of mi) f.alive && a(f, f.size + 0.8);
    if (sortie.destroyer) {
      let f = sortie.destroyer;
      for (let h = 0; h < 2; h++) f.domes[h] > 0 && a(destroyerTarget(h), 3.4);
      a(destroyerTarget(2), 5.5);
    }
    i.kind !== "torpedo" && (r = findDestroyerTarget(r, n, s));
    let A = i.kind === "torpedo" ? "torpedo" : "player",
      c = A === "torpedo" || $h(),
      l = r && c ? r.model.position.clone().sub(n) : s;
    (shootBolt(
      n,
      l,
      i.spd || 150,
      A,
      i.dmg || 1,
      A === "torpedo" ? r : eu(r),
      0,
      !0,
      "guest",
      i.ship === "falcon" && i.turret == 8 ? "ventral" : null,
    ),
      sortie.shots++,
      r && sortie.hits++);
  }
}
function r0(i) {
  if (!(!i || !i.t)) {
    if (i.t === "bye") {
      qh();
      return;
    }
    if (coop.role === "host") {
      i.t === "guest_ship"
        ? ((coop.guestShip = i.ship === "xwing" ? "xwing" : "falcon"),
          y0(),
          Rn({
            t: "lobby",
            mission: choice.mission,
            diff: choice.diff,
            lasers: choice.lasers,
            hostShip: coop.hostShip,
            guestShip: coop.guestShip,
          }),
          ls())
        : i.t === "pose"
          ? (i.p && coop.remotePos.set(i.p[0], i.p[1], i.p[2]),
            i.q && coop.remoteQuat.set(i.q[0], i.q[1], i.q[2], i.q[3]),
            typeof i.f == "boolean" && (coop.remoteFoils = i.f))
          : i.t === "fire"
            ? nQ(i)
            : i.t === "helm" &&
              sortie &&
              sortie.ship === "falcon" &&
              typeof i.k == "string" &&
              $C(i.k, !!i.down, "remote");
      return;
    }
    if (i.t === "lobby")
      ((choice.mission = i.mission),
        (choice.diff = i.diff),
        i.lasers &&
          (choice.lasers = i.lasers === "assist" ? "assist" : "straight"),
        (coop.hostShip = i.hostShip),
        i.guestShip && (coop.guestShip = i.guestShip),
        boardMode === "board" ? kr() : ls());
    else if (i.t === "start")
      ((choice.mission = i.mission),
        (choice.diff = i.diff),
        i.lasers &&
          (choice.lasers = i.lasers === "assist" ? "assist" : "straight"),
        (choice.ship = i.guestShip),
        (coop.hostShip = i.hostShip),
        (coop.guestShip = i.guestShip),
        (coop.hostTurret = i.hostTurret || 7),
        (coop.guestTurret = i.guestTurret || 7),
        (coop.inMission = !0),
        (coop.poseAcc = 0),
        launchMission(coop.guestShip === "falcon" ? coop.guestTurret : 7));
    else if (i.t === "snap") sQ(i);
    else if (i.t === "bolt") {
      if (!sortie || sortie.over) return;
      let e = new Vec3(i.o[0], i.o[1], i.o[2]),
        t = new Vec3(i.d[0], i.d[1], i.d[2]);
      shootBolt(
        e,
        t,
        i.spd || 150,
        i.team || "ally",
        i.dmg || 1,
        null,
        0,
        !0,
        null,
        i.look === "ventral" ? "ventral" : null,
      );
    } else if (i.t === "boom") {
      if (!sortie) return;
      i.fx === "tie"
        ? (kC(new Vec3(i.p[0], i.p[1], i.p[2]), !0), vC(0.35, 0.8, a1(i.sound)))
        : (xs(
            new Vec3(i.p[0], i.p[1], i.p[2]),
            i.sz || 1,
            i.col || 16756810,
            !0,
          ),
          sample("blast", 0.35, 0.8));
    } else if (i.t === "hit") {
      if (!sortie) return;
      i.kind === "kill"
        ? ((EA = 0.25), Zh(!0, i.falconTurret === !0, a1(i.sound)))
        : i.kind === "shield"
          ? ((CA = 0.35), tone(520, 260, 0.12, 0.22, "sine"))
          : i.kind === "hull" && ((impact = 0.46), sample("blast", 0.38, 0.64));
    } else
      i.t === "note"
        ? sortie && To(i.text, i.time || 2.4, !0)
        : i.t === "end" &&
          sortie &&
          !sortie.over &&
          ((hull = i.hull !== void 0 ? i.hull : hull),
          (sortie.score = i.score || sortie.score),
          (sortie.killsByPlayer = i.kills || sortie.killsByPlayer),
          (sortie.allyKills = i.allyKills || sortie.allyKills),
          i.hk !== void 0 && (sortie.hostKills = i.hk),
          i.gk !== void 0 && (sortie.guestKills = i.gk),
          Co(!!i.won, i.text || ""));
  }
}
function iQ() {
  if (!sortie || !coop.connected) return;
  let i = [];
  for (let s of enemies) {
    if (!s.alive) continue;
    let r = s.model.position,
      o = s.model.quaternion;
    i.push([
      s.id,
      ZI[s.kind] || 0,
      pt(r.x),
      pt(r.y),
      pt(r.z),
      zt(o.x),
      zt(o.y),
      zt(o.z),
      zt(o.w),
      s.hp,
      s.maxHp,
    ]);
  }
  let e = [];
  for (let s = 0; s < allies.length; s++) {
    let r = allies[s],
      o = r.model.position,
      a = r.model.quaternion;
    e.push([
      s,
      r.alive ? 1 : 0,
      pt(o.x),
      pt(o.y),
      pt(o.z),
      zt(a.x),
      zt(a.y),
      zt(a.z),
      zt(a.w),
    ]);
  }
  let t = [];
  for (let s of mi) {
    if (!s.alive) continue;
    let r = s.model.position;
    t.push([
      s.id,
      pt(s.size),
      pt(r.x),
      pt(r.y),
      pt(r.z),
      pt(s.model.rotation.x),
      pt(s.model.rotation.y),
    ]);
  }
  let n = {
    t: "snap",
    s: {
      t: pt(sortie.t),
      w: sortie.wave,
      sc: sortie.score,
      k: sortie.killsByPlayer,
      hk: sortie.hostKills || 0,
      gk: sortie.guestKills || 0,
      ak: sortie.allyKills,
      h: pt(hull),
      hm: sortie.hullMax,
      sh: pt(sortie.shield),
      shm: sortie.shieldMax,
      pr: pt(sortie.progress),
    },
    h: {
      ship: sortie.ship,
      p: [pt(sortie.pos.x), pt(sortie.pos.y), pt(sortie.pos.z)],
      q: [
        zt(sortie.quat.x),
        zt(sortie.quat.y),
        zt(sortie.quat.z),
        zt(sortie.quat.w),
      ],
      f: sortie.foils,
    },
    e: i,
    a: e,
  };
  if ((t.length && (n.r = t), sortie.corvette)) {
    let s = sortie.corvette;
    n.c = [
      pt(s.model.position.x),
      pt(s.model.position.y),
      pt(s.model.position.z),
      zt(s.model.rotation.z),
      pt(s.hp),
      s.max,
      s.startHp,
    ];
  }
  if (
    (yo() &&
      (n.fp = [zt(dual.pitch), zt(dual.yaw), zt(dual.roll), pt(sortie.t)]),
    sortie.ship === "falcon" &&
      (n.fh = [helm.throttle, zt(helm.pitch), zt(helm.pathT)]),
    sortie.destroyer)
  ) {
    let s = sortie.destroyer;
    n.d = [pt(s.domes[0]), pt(s.domes[1]), pt(s.bridge)];
  }
  Rn(n);
}
function sQ(i) {
  if (!sortie || sortie.over) return;
  if (i.fh) {
    ((helm.throttle = THREE.MathUtils.clamp(Math.round(i.fh[0]), 0, 10)),
      (helm.pitch = i.fh[1]));
    let s = i.fh[2];
    Math.abs(s - helm.pathT) > 0.25
      ? (helm.pathT = s)
      : (helm.pathT += (s - helm.pathT) * 0.5);
  }
  if (i.fp) {
    let s = i.fp[3];
    (!dual.haveTarget ||
    Math.abs(s - dual.clock) > 0.5 ||
    Math.abs(s - dual.clock) > 0.15
      ? (dual.clock = s)
      : (dual.clock += (s - dual.clock) * 0.5),
      (dual.haveTarget = !0));
  }
  let e = i.s;
  (e &&
    ((sortie.t = e.t),
    (sortie.wave = e.w),
    (sortie.score = e.sc),
    (sortie.killsByPlayer = e.k),
    e.hk !== void 0 && (sortie.hostKills = e.hk),
    e.gk !== void 0 && (sortie.guestKills = e.gk),
    (sortie.allyKills = e.ak),
    (hull = e.h),
    (sortie.hullMax = e.hm),
    (sortie.shield = e.sh),
    (sortie.shieldMax = e.shm),
    (sortie.progress = e.pr || 0)),
    i.h &&
      coop.remoteMesh &&
      (coop.remotePos.set(i.h.p[0], i.h.p[1], i.h.p[2]),
      coop.remoteQuat.set(i.h.q[0], i.h.q[1], i.h.q[2], i.h.q[3]),
      (coop.remoteFoils = !!i.h.f)));
  let t = new Set();
  if (Array.isArray(i.e))
    for (let s of i.e) {
      let r = s[0];
      t.add(r);
      let o = coop.remoteEnemies.get(r);
      if (o)
        (o.tPos.set(s[2], s[3], s[4]), o.tQuat.set(s[5], s[6], s[7], s[8]));
      else {
        let a = $I[s[1]] || "fighter",
          A = av(a, new Vec3(s[2], s[3], s[4]));
        ((A.id = r),
          A.model.quaternion.set(s[5], s[6], s[7], s[8]),
          (o = {
            e: A,
            tPos: new Vec3(s[2], s[3], s[4]),
            tQuat: new THREE.Quaternion(s[5], s[6], s[7], s[8]),
          }),
          coop.remoteEnemies.set(r, o));
      }
      ((o.e.hp = s[9]),
        (o.e.maxHp = s[10]),
        (o.e.alive = !0),
        (o.e.model.visible = !0));
    }
  for (let [s, r] of coop.remoteEnemies)
    if (!t.has(s)) {
      ((r.e.alive = !1),
        (r.e.model.visible = !1),
        combatRoot.remove(r.e.model));
      let o = enemies.indexOf(r.e);
      (o >= 0 && enemies.splice(o, 1), coop.remoteEnemies.delete(s));
    }
  if (Array.isArray(i.a))
    for (let s of i.a) {
      let r = s[0],
        o = allies[r];
      o &&
        ((o.alive = !!s[1]),
        (o.model.visible = o.alive),
        coop.remoteAllies[r]
          ? (coop.remoteAllies[r].tPos.set(s[2], s[3], s[4]),
            coop.remoteAllies[r].tQuat.set(s[5], s[6], s[7], s[8]))
          : ((coop.remoteAllies[r] = {
              tPos: new Vec3(s[2], s[3], s[4]),
              tQuat: new THREE.Quaternion(s[5], s[6], s[7], s[8]),
            }),
            o.model.position.set(s[2], s[3], s[4]),
            o.model.quaternion.set(s[5], s[6], s[7], s[8])));
    }
  let n = new Set();
  if (Array.isArray(i.r))
    for (let s of i.r) {
      let r = s[0];
      n.add(r);
      let o = coop.remoteRocks.get(r);
      if (o) (o.tPos.set(s[2], s[3], s[4]), (o.rx = s[5]), (o.ry = s[6]));
      else {
        let a = NC(new Vec3(s[2], s[3], s[4]), new Vec3(), s[1]);
        ((a.id = r),
          (o = { r: a, tPos: new Vec3(s[2], s[3], s[4]), rx: s[5], ry: s[6] }),
          coop.remoteRocks.set(r, o));
      }
    }
  for (let [s, r] of coop.remoteRocks)
    if (!n.has(s)) {
      ((r.r.alive = !1),
        (r.r.model.visible = !1),
        combatRoot.remove(r.r.model));
      let o = mi.indexOf(r.r);
      (o >= 0 && mi.splice(o, 1), coop.remoteRocks.delete(s));
    }
  if (i.c && sortie.corvette) {
    let s = sortie.corvette;
    (coop.remoteCorvette
      ? (coop.remoteCorvette.tPos.set(i.c[0], i.c[1], i.c[2]),
        (coop.remoteCorvette.rz = i.c[3]))
      : ((coop.remoteCorvette = {
          tPos: new Vec3(i.c[0], i.c[1], i.c[2]),
          rz: i.c[3],
        }),
        s.model.position.set(i.c[0], i.c[1], i.c[2])),
      (s.hp = i.c[4]),
      (s.max = i.c[5]),
      (s.startHp = i.c[6]));
  }
  i.d &&
    sortie.destroyer &&
    ((sortie.destroyer.domes[0] = i.d[0]),
    (sortie.destroyer.domes[1] = i.d[1]),
    (sortie.destroyer.bridge = i.d[2]));
}
function rQ(i) {
  let e = 1 - Math.exp(-16 * i);
  (coop.remoteMesh &&
    (coop.remoteMesh.position.lerp(coop.remotePos, e),
    coop.remoteMesh.quaternion.slerp(coop.remoteQuat, e),
    el(coop.remoteMesh, coop.remoteFoils)),
    (coop.snapAcc += i),
    coop.snapAcc >= 0.045 && ((coop.snapAcc = 0), iQ()));
}
function oQ(i) {
  (sortie.ship === "falcon" && (helm.pathT += i * speedFactor()),
    updateFlyby(i, !0),
    dual.haveTarget && yo() && ((dual.clock += i), setDualAttitude(dual.clock)),
    (sortie.fireCool -= i),
    (sortie.torpedoCool -= i),
    sortie.ship === "xwing" && (hM(i), sM(i)));
  for (let t = bolts.length - 1; t >= 0; t--) {
    let n = bolts[t];
    n &&
      ((n.life -= i),
      n.mesh.position.addScaledVector(n.dir, n.speed * i),
      Av(n),
      n.life <= 0 && zC(t));
  }
  GC(i);
  let e = 1 - Math.exp(-16 * i);
  coop.remoteMesh &&
    (coop.remoteMesh.position.lerp(coop.remotePos, e),
    coop.remoteMesh.quaternion.slerp(coop.remoteQuat, e),
    el(coop.remoteMesh, coop.remoteFoils));
  for (let t of coop.remoteEnemies.values())
    (t.e.model.position.lerp(t.tPos, e),
      t.e.model.quaternion.slerp(t.tQuat, e));
  for (let t = 0; t < allies.length; t++) {
    let n = coop.remoteAllies[t];
    n &&
      allies[t] &&
      allies[t].alive &&
      (allies[t].model.position.lerp(n.tPos, e),
      allies[t].model.quaternion.slerp(n.tQuat, e));
  }
  for (let t of coop.remoteRocks.values())
    (t.r.model.position.lerp(t.tPos, e),
      (t.r.model.rotation.x = t.rx),
      (t.r.model.rotation.y = t.ry));
  (coop.remoteCorvette &&
    sortie.corvette &&
    (sortie.corvette.model.position.lerp(coop.remoteCorvette.tPos, e),
    (sortie.corvette.model.rotation.z = coop.remoteCorvette.rz)),
    sortie.messageTime > 0 && (sortie.messageTime -= i),
    (EA = Math.max(0, EA - i)),
    (CA = Math.max(0, CA - i)),
    impact > 0 && (impact = Math.max(0, impact - i)),
    (coop.poseAcc += i),
    coop.poseAcc >= 0.045 &&
      coop.connected &&
      ((coop.poseAcc = 0),
      Rn({
        t: "pose",
        ship: sortie.ship,
        turret: index,
        p: [pt(sortie.pos.x), pt(sortie.pos.y), pt(sortie.pos.z)],
        q: [
          zt(sortie.quat.x),
          zt(sortie.quat.y),
          zt(sortie.quat.z),
          zt(sortie.quat.w),
        ],
        f: sortie.foils,
      })));
}
$("coopHostBtn") &&
  (($("coopHostBtn").onclick = () => PM()),
  ($("coopJoinBtn").onclick = () => Cw($("coopCodeInput").value)),
  ($("coopCodeInput").oninput = () => {
    $("coopCodeInput").value = iu($("coopCodeInput").value);
  }),
  ($("coopCodeInput").onkeydown = (i) => {
    i.key === "Enter" && Cw($("coopCodeInput").value);
  }),
  ($("coopCopyCodeBtn").onclick = async () => {
    try {
      (await navigator.clipboard.writeText(coop.code),
        ($("coopCopyCodeBtn").textContent = "Copied!"),
        setTimeout(
          () => ($("coopCopyCodeBtn").textContent = "Copy Code"),
          1400,
        ));
    } catch {}
  }),
  ($("coopCopyLinkBtn").onclick = async () => {
    try {
      let i = new URL(location.href);
      (i.searchParams.set("join", coop.code),
        await navigator.clipboard.writeText(i.toString()),
        ($("coopCopyLinkBtn").textContent = "Link Copied!"),
        setTimeout(
          () => ($("coopCopyLinkBtn").textContent = "Copy Link"),
          1400,
        ));
    } catch {}
  }),
  ($("coopLaunchBtn").onclick = () => gv()),
  ($("coopLeaveBtn").onclick = () => Ji()));
try {
  let i = iu(new URLSearchParams(location.search).get("join"));
  i &&
    $("coopCodeInput") &&
    (($("coopCodeInput").value = i),
    (lobbyMode = "coop"),
    setTimeout(() => openMissions(), 200));
} catch {}
window.coop = {
  state: () => ({
    role: coop.role,
    code: coop.code,
    connected: coop.connected,
    connecting: coop.connecting,
    inMission: coop.inMission,
    hostShip: coop.hostShip,
    guestShip: coop.guestShip,
    hostTurret: coop.hostTurret,
    guestTurret: coop.guestTurret,
    stationIndex: index,
    remoteMesh: !!(coop.remoteMesh && coop.remoteMesh.visible),
    remotePos: coop.remoteMesh ? coop.remoteMesh.position.toArray() : null,
    remoteEnemies: coop.remoteEnemies.size,
    error: coop.lastError,
  }),
  host: (i) => PM(i),
  join: (i) => Cw(i),
  launch: () => gv(),
  leave: () => Ji(),
};
var bridgeAddress = "ws://127.0.0.1:8765",
  lobbyMode = "solo",
  TM = [],
  SM = [];
function createStation(i, e, t, n) {
  return {
    slot: i,
    station: e,
    owner: t,
    yellow: n,
    aim: new THREE.Vector2(0, 0),
    traverse: new THREE.Vector2(0, 0),
    spin: $1(),
    trigger: !1,
    tapped: !1,
    fireCool: 0,
    cycle: -1,
    flashTime: 0,
    beamState: beams.map(() => ({ life: 0, src: new Vec3(), dir: new Vec3() })),
    spaceQuat: new THREE.Quaternion(),
  };
}
var split = {
  active: !1,
  p1: createStation(1, 7, "p1", !1),
  p2: createStation(2, 8, "p2", !0),
};
function resetSplit() {
  for (let i of [split.p1, split.p2]) {
    (i.aim.set(0, 0),
      i.traverse.set(0, 0),
      Kw(i.spin),
      (i.trigger = !1),
      (i.tapped = !1),
      (i.fireCool = 0),
      (i.cycle = -1),
      (i.flashTime = 0),
      i.spaceQuat.identity());
    for (let e of i.beamState) e.life = 0;
  }
}
function splitPlaying() {
  return !!(
    split.active &&
    sortie &&
    !sortie.over &&
    !combatPaused &&
    !boardMode
  );
}
var bridge = {
  ws: null,
  connected: !1,
  helloVersion: null,
  wantConnect: !1,
  retryTimer: null,
  p1Id: null,
  p2Id: null,
  hintText: "",
  hintTimer: null,
};
function bridgeHint(i, e = 2200) {
  ((bridge.hintText = i || ""),
    bridge.hintTimer &&
      (clearTimeout(bridge.hintTimer), (bridge.hintTimer = null)),
    refreshPairing(),
    i &&
      e > 0 &&
      (bridge.hintTimer = setTimeout(() => {
        ((bridge.hintText = ""), (bridge.hintTimer = null), refreshPairing());
      }, e)));
}
function refreshPairing() {
  let i = $("splitBridgeStatus"),
    e = $("splitBridgeText"),
    t = $("splitPairP1"),
    n = $("splitPairP2"),
    s = $("splitP1Status"),
    r = $("splitP2Status"),
    o = $("splitHint"),
    a = $("splitLaunchBtn"),
    A = $("splitSwapBtn");
  if (!i) return;
  ((i.className = "splitBridgePill " + (bridge.connected ? "ok" : "warn")),
    (e.textContent = bridge.connected
      ? "Bridge connected (ws://127.0.0.1:8765)"
      : "Bridge not detected \u2014 launch the Windows mouse bridge first"));
  let c = bridge.p1Id !== null,
    l = bridge.p2Id !== null;
  (t.classList.toggle("paired", c),
    n.classList.toggle("paired", l),
    (s.textContent = c
      ? "Paired (Mouse A)"
      : "Click left mouse button on Mouse 1"),
    (r.textContent = l
      ? "Paired (Mouse B)"
      : "Click left mouse button on Mouse 2"),
    o && (o.textContent = bridge.hintText));
  let f = bridge.connected && c && l && bridge.p1Id !== bridge.p2Id;
  (a && (a.disabled = !f), A && (A.disabled = !(c || l)));
}
function bM() {
  let i = $("modeTabSolo"),
    e = $("modeTabSplit"),
    t = $("modeTabCoop");
  if (!i) return;
  (i.classList.toggle("sel", lobbyMode === "solo"),
    e.classList.toggle("sel", lobbyMode === "split"),
    t.classList.toggle("sel", lobbyMode === "coop"),
    $("shipPickBlock") && ($("shipPickBlock").hidden = lobbyMode === "split"),
    $("splitPanel") && ($("splitPanel").hidden = lobbyMode !== "split"),
    $("coopPanel") && ($("coopPanel").hidden = lobbyMode !== "coop"));
  let n = $("boardLaunchBtn");
  (n && (n.hidden = lobbyMode === "split"),
    lobbyMode === "split"
      ? ((choice.ship = "falcon"), startBridge(), refreshPairing())
      : split.active || disconnectBridge());
}
function setBoardMode(i) {
  (i !== "solo" && i !== "split" && i !== "coop") ||
    ((lobbyMode = i), bM(), kr());
}
function y1() {
  !bridge.wantConnect ||
    bridge.retryTimer ||
    (bridge.retryTimer = setTimeout(() => {
      ((bridge.retryTimer = null),
        bridge.wantConnect && !bridge.ws && connectBridge());
    }, 2e3));
}
function connectBridge() {
  if (bridge.ws) return;
  let i;
  try {
    i = new WebSocket(bridgeAddress);
  } catch {
    ((bridge.connected = !1), refreshPairing(), y1());
    return;
  }
  ((bridge.ws = i),
    (i.onopen = () => {
      bridge.ws === i && ((bridge.connected = !0), refreshPairing());
    }),
    (i.onmessage = (e) => {
      if (bridge.ws !== i) return;
      let t;
      try {
        t = JSON.parse(e.data);
      } catch {
        return;
      }
      if (!(!t || typeof t != "object")) {
        if (t.type === "hello") {
          ((bridge.connected = !0),
            (bridge.helloVersion = t.version ?? 1),
            refreshPairing());
          return;
        }
        t.type === "mouse" &&
          t.id !== void 0 &&
          t.id !== null &&
          onBridgeMouse(t);
      }
    }),
    (i.onerror = () => {}),
    (i.onclose = () => {
      (bridge.ws === i && (bridge.ws = null),
        (bridge.connected = !1),
        (split.p1.trigger = split.p1.tapped = !1),
        (split.p2.trigger = split.p2.tapped = !1),
        refreshPairing(),
        y1());
    }));
}
function startBridge() {
  ((bridge.wantConnect = !0), bridge.ws || connectBridge());
}
function disconnectBridge() {
  if (
    ((bridge.wantConnect = !1),
    bridge.retryTimer &&
      (clearTimeout(bridge.retryTimer), (bridge.retryTimer = null)),
    bridge.ws)
  ) {
    let i = bridge.ws;
    bridge.ws = null;
    try {
      i.close();
    } catch {}
  }
  ((bridge.connected = !1), refreshPairing());
}
function onBridgeMouse(i) {
  let e = String(i.id),
    t = Number(i.dx) || 0,
    n = Number(i.dy) || 0,
    s = Number(i.buttons) || 0,
    r = Number(i.down) || 0,
    o = Number(i.up) || 0;
  if (!$("board2").hidden && lobbyMode === "split" && boardMode === "board") {
    r & 1 &&
      (bridge.p1Id === null
        ? ((bridge.p1Id = e), bridgeHint(""), refreshPairing())
        : bridge.p2Id === null &&
          (e === bridge.p1Id
            ? bridgeHint(
                "That is already Mouse 1 \u2014 click the second mouse for P2.",
              )
            : ((bridge.p2Id = e), bridgeHint(""), refreshPairing())));
    return;
  }
  if (!splitPlaying()) return;
  let a = e === bridge.p1Id ? split.p1 : e === bridge.p2Id ? split.p2 : null;
  if (!a) return;
  let A = Math.max(200, innerWidth * 0.5),
    c = A / Math.max(1, innerHeight);
  (t && (a.spin.tYaw += t * Aw(A, 0.65, c)),
    n && (a.spin.tPitch = Jp(a.spin.tPitch - n * eC())),
    mouseHelm(a, i, s, r),
    r & 1 && (a.tapped = !0),
    s & 1 ? (a.trigger = !0) : (o & 1 || s === 0) && (a.trigger = !1));
}
function endSplit() {
  ((split.active = !1),
    (split.p1.trigger = split.p1.tapped = !1),
    (split.p2.trigger = split.p2.tapped = !1),
    renderer.setScissorTest(!1),
    renderer.setViewport(0, 0, innerWidth, innerHeight),
    $("splitOverlay") && ($("splitOverlay").hidden = !0),
    $("reticle") && ($("reticle").hidden = !1),
    $("markers") && ($("markers").hidden = !1));
  for (let i of TM) i.hidden = !0;
  for (let i of SM) i.hidden = !0;
}
function launchSplit() {
  if (
    !bridge.connected ||
    !bridge.p1Id ||
    !bridge.p2Id ||
    bridge.p1Id === bridge.p2Id
  ) {
    bridgeHint("Connect the mouse bridge and pair two distinct mice first.");
    return;
  }
  (startBridge(),
    (split.active = !0),
    (choice.ship = "falcon"),
    hideBoard(),
    (combatPaused = !1),
    _r(),
    (mode !== "gun" || index !== 7) && go(7),
    startMission("falcon", choice.mission, choice.diff),
    pv(),
    ($("combat").querySelector("span").textContent =
      "2-Mouse Split-Screen \xB7 Mice spin 360\xB0 (P2 also \u2190/\u2192) \xB7 P1 W/S speed, A/D pitch (A down, D up) \xB7 P2 wheel speed, right button + wheel pitch \xB7 P to Pause \xB7 Esc to Exit"),
    ($("combatHud").hidden = !1),
    document.body.classList.add("combat"),
    ($("switchGun").hidden = !0),
    $("reticle") && ($("reticle").hidden = !0),
    $("markers") && ($("markers").hidden = !0),
    $("splitOverlay") && ($("splitOverlay").hidden = !1),
    rw());
}
function fireSplit(i) {
  if (!inBattle() || combatPaused || boardMode || i.fireCool > 0) return;
  ((i.fireCool = mw), sortie.shots++);
  let e = new Vec3(0, 0, -1).applyQuaternion(space.quaternion.clone().invert()),
    t = e
      .clone()
      .multiplyScalar(2)
      .addScaledVector(shipUp(), i.station === 8 ? -1.8 : 1.8);
  ((i.cycle *= -1), (i.flashTime = 0.076));
  let n = null,
    s = 1 / 0,
    r = (a, A) => {
      let c = uA.copy(a.model.position).sub(t),
        l = c.dot(e);
      if (l <= 0) return;
      let f = c.addScaledVector(e, -l).length();
      f < A && f < s + A * 0.3 && ((s = f), (n = a));
    };
  for (let a of enemies) a.alive && r(a, a.radius + 1.1);
  for (let a of mi) a.alive && r(a, a.size + 0.8);
  if (sortie.destroyer) {
    let a = sortie.destroyer;
    for (let A = 0; A < 2; A++) a.domes[A] > 0 && r(destroyerTarget(A), 3.4);
    r(destroyerTarget(2), 5.5);
  }
  So.updateWorldMatrix(!0, !0);
  for (let a = 0; a < beams.length; a++) {
    let A = beams[a];
    if (A.row === i.cycle) {
      let c = i.beamState[a];
      (A.gun.localToWorld(c.src.set(0, 0, -1.537)),
        c.dir.copy(e).applyQuaternion(space.quaternion).normalize(),
        (c.life = 0.209));
    }
  }
  n = findDestroyerTarget(n, new Vec3(0, 0, 0), e);
  let o = n && $h() ? n.model.position.clone().sub(t) : e;
  (shootBolt(
    t,
    o,
    150,
    "player",
    1,
    eu(n),
    0,
    !0,
    i.owner,
    i.yellow ? "ventral" : null,
  ),
    n && n.model && sortie.hits++,
    playTurretShot());
}
function animateSplitGuns(i, e) {
  ((i.flashTime = Math.max(0, i.flashTime - e)),
    oC(i.yellow),
    (Xc.intensity = i.flashTime * 158));
  for (let t = 0; t < beams.length; t++) {
    let n = beams[t],
      s = i.beamState[t];
    if (
      ((s.life = Math.max(0, s.life - e)),
      (n.gun.position.z = -1.364 + Math.max(0, s.life - 0.097) * 1.24),
      (n.flash.visible = s.life > 0.145),
      (n.b.visible = n.halo.visible = s.life > 0),
      !s.life)
    )
      continue;
    let r = 0.209 - s.life,
      o = Math.max(0, r * 475 - 4.7),
      a = r * 475 + 0.71 - o;
    (n.b.position.copy(s.src).addScaledVector(s.dir, o + a / 2),
      (n.b.scale.y = a),
      n.b.quaternion.setFromUnitVectors(new Vec3(0, 1, 0), s.dir),
      n.halo.position.copy(n.b.position),
      n.halo.quaternion.copy(n.b.quaternion),
      (n.halo.scale.y = a));
  }
}
function renderSplit(i) {
  let e = Math.max(0.001, Math.min(0.12, i)),
    t = outcome || combatPaused || boardMode ? 0 : i,
    n = Math.floor(innerWidth / 2),
    s = innerWidth - n,
    r = innerHeight,
    o = Math.tan((gunCam.fov * P) / 360),
    a = 1 - Math.exp(-14 * e);
  zr.rotation.y += t * 0.033;
  for (let c of Kh)
    c.visible &&
      (c.position.addScaledVector(c.vel, t),
      (c.life -= t),
      (c.visible = c.life > 0),
      (c.rotation.x += t * 7));
  for (let c of Xh) {
    c.age += e;
    let l = c.age;
    ((c.star.visible = l >= 0 && l < 0.53),
      (c.cloud.visible = l >= 0 && l < 1.19),
      c.cloud.visible &&
        (c.star.scale.setScalar(4 + Math.min(0.24, l) * 20),
        (c.star.material.opacity = Math.max(0, 1 - l * 1.89)),
        c.cloud.scale.setScalar(2 + Math.sqrt(l) * 10),
        (c.cloud.material.opacity = Math.max(0, 1 - l * 0.84))));
  }
  gunCam.position.set(
    0.054 * impact * Math.sin(impact * 91),
    0.061 * impact * Math.cos(impact * 80),
    0,
  );
  let A = (c, l, f, h, u) => {
    let d = f / Math.max(1, r);
    ((gunCam.aspect = d),
      gunCam.updateProjectionMatrix(),
      (vr.rotation.z = zr.rotation.z = c.station === 7 ? 0 : P));
    let m = !!sortie && !sortie.over && !combatPaused && !boardMode,
      g = c.slot === 1 ? 0 : tC("arrowleft", "arrowright");
    (updateSpin(c.spin, m ? e : 0, m ? g : 0, null),
      applySpin(c.spin),
      applyShipAttitude(),
      c.spaceQuat.copy(space.quaternion),
      sightCue(
        $(c.slot === 1 ? "splitReticleP1" : "splitReticleP2"),
        c.station,
        true,
      ),
      (Zi.scale.x = Math.min(1, d * 0.74)),
      (Po.scale.x = Zi.scale.x),
      animateSplitGuns(c, e),
      (c.trigger || c.tapped) &&
        sortie &&
        !sortie.over &&
        !combatPaused &&
        !boardMode &&
        (fireSplit(c), animateSplitGuns(c, 0)),
      (c.tapped = !1),
      renderer.setScissorTest(!0),
      renderer.setViewport(l, 0, f, r),
      renderer.setScissor(l, 0, f, r),
      renderer.render(arena, gunCam),
      Bw(gunCam, h, u, f, r),
      OI(c));
  };
  (A(split.p1, 0, n, TM, $("splitMarkersP1")),
    A(split.p2, n, s, SM, $("splitMarkersP2")),
    renderer.setScissorTest(!1),
    renderer.setViewport(0, 0, innerWidth, r));
}
$("modeTabSolo") &&
  (($("modeTabSolo").onclick = () => setBoardMode("solo")),
  ($("modeTabSplit").onclick = () => setBoardMode("split")),
  ($("modeTabCoop").onclick = () => setBoardMode("coop")));
$("splitLaunchBtn") &&
  (($("splitLaunchBtn").onclick = () => launchSplit()),
  ($("splitResetBtn").onclick = () => {
    ((bridge.p1Id = null),
      (bridge.p2Id = null),
      bridgeHint(""),
      refreshPairing());
  }),
  ($("splitSwapBtn").onclick = () => {
    let i = bridge.p1Id;
    ((bridge.p1Id = bridge.p2Id),
      (bridge.p2Id = i),
      bridgeHint(""),
      refreshPairing());
  }));
window.splitScreen = {
  state: () => ({
    active: split.active,
    boardMode: lobbyMode,
    bridgeConnected: bridge.connected,
    helloVersion: bridge.helloVersion,
    p1Id: bridge.p1Id,
    p2Id: bridge.p2Id,
    p1: {
      aim: [split.p1.aim.x, split.p1.aim.y],
      traverse: [split.p1.traverse.x, split.p1.traverse.y],
      spin: { yaw: split.p1.spin.yaw, pitch: split.p1.spin.pitch },
      trigger: split.p1.trigger,
      fireCool: split.p1.fireCool,
      kills: (sortie && sortie.p1Kills) || 0,
      spaceQuat: split.p1.spaceQuat.toArray(),
    },
    p2: {
      aim: [split.p2.aim.x, split.p2.aim.y],
      traverse: [split.p2.traverse.x, split.p2.traverse.y],
      spin: { yaw: split.p2.spin.yaw, pitch: split.p2.spin.pitch },
      trigger: split.p2.trigger,
      fireCool: split.p2.fireCool,
      kills: (sortie && sortie.p2Kills) || 0,
      spaceQuat: split.p2.spaceQuat.toArray(),
    },
    bolts: bolts.map((i) => ({ owner: i.owner, team: i.team })),
  }),
  setMode: (i) => setBoardMode(i),
  launch: () => launchSplit(),
};
window.splitScreen.debugSpin = (i, e) => {
  let t = i === 1 ? split.p1 : split.p2;
  ((t.spin.yaw += e), (t.spin.tYaw = t.spin.yaw));
};
window.splitScreen.debugLaunch = () => {
  ((bridge.connected = !0),
    (bridge.p1Id = bridge.p1Id || "dbg-p1"),
    (bridge.p2Id = bridge.p2Id || "dbg-p2"),
    launchSplit());
};
function displayVersion() {
  document.title = "Millennium Falcon \u2014 A New Hope " + GAME_VERSION;
  let i = document.getElementById("gameVersion");
  i && (i.textContent = GAME_VERSION);
  let e = document.getElementById("boardVersion");
  e && (e.textContent = GAME_VERSION);
}
displayVersion();
const doorClearance = 0.31;
function makeSlidingDoor(center, angle, width, threshold, crew = false) {
  const frame = new THREE.Group(),
    doorLeaves = [],
    doorLights = [],
    doorRadius = width / 2;
  frame.position.set(center[0], 0, center[1]);
  frame.rotation.y = -angle;
  scene.add(frame);
  function xA(i, e, t, n, s, r, o, a, A = 0) {
    let c = new THREE.MeshStandardMaterial({
        color: a,
        roughness: 0.72,
        metalness: 0.28,
        emissive: A,
        emissiveIntensity: A ? 1.4 : 0,
      }),
      l = new THREE.Mesh(new THREE.BoxGeometry(s, r, o), c);
    return (l.position.set(e, t, n), i.add(l), l);
  }
  // The two leaves retract into the jambs. Draw just the exposed portion
  // so the open door never protrudes into the escape-pod passage.
  for (const side of [-1, 1]) {
    const jamb = side * (doorRadius + 0.085);
    if (!crew) {
      xA(frame, jamb, 1.22, 0, 0.17, 2.44, 0.26, 0x4a4844);
      xA(frame, jamb, 1.22, 0, 0.09, 2.42, 0.29, 0x756d61);
      for (const y of [0.42, 1.52])
        xA(frame, jamb, y, 0, 0.045, 0.28, 0.3, 0xb7eaff, 0x91dcff);
    }
    doorLights.push(
      xA(
        frame,
        0,
        crew ? 2.105 : 2.36,
        side * 0.14,
        0.2,
        0.055,
        0.025,
        0xffb347,
        0xffb347,
      ),
    );
    const leaf = new THREE.Group();
    frame.add(leaf);
    if (crew) leaf.scale.y = 2.16 / 2.28;
    xA(
      leaf,
      (side * doorRadius) / 2,
      1.14,
      0,
      doorRadius,
      2.28,
      0.12,
      0x685f55,
    );
    for (const face of [-1, 1]) {
      for (const y of [0.67, 1.68])
        xA(
          leaf,
          (side * doorRadius) / 2,
          y,
          face * 0.073,
          doorRadius - 0.15,
          0.95,
          0.034,
          0x9a968e,
        );
      xA(leaf, side * 0.032, 1.14, face * 0.077, 0.054, 2.28, 0.045, 0x343331);
      xA(
        leaf,
        (side * doorRadius) / 2,
        0.12,
        face * 0.075,
        doorRadius - 0.12,
        0.08,
        0.04,
        0x3c3a38,
      );
    }
    doorLeaves.push({ leaf, side });
  }
  if (!crew) xA(frame, 0, 2.51, 0, 2.61, 0.46, 0.26, 0x4e4848);

  const door = { center, threshold, crew, open: crew, travel: crew ? 1 : 0 };
  door.blocks = (x, z) => {
    if (b1(x, z, threshold) >= doorClearance) return false;
    const along =
      (x - center[0]) * Math.cos(angle) + (z - center[1]) * Math.sin(angle);
    return Math.abs(along) + 0.24 > doorRadius * door.travel;
  };
  door.occupied = () =>
    !onGround && b1(cam.position.x, cam.position.z, threshold) < doorClearance;
  door.near = () =>
    !mode &&
    !standing &&
    $("chart").hidden &&
    !onGround &&
    Math.hypot(cam.position.x - center[0], cam.position.z - center[1]) <
      (crew ? 1.5 : 2.4);
  function pose() {
    for (const { leaf, side } of doorLeaves) {
      leaf.visible = door.travel < 1;
      leaf.position.x = side * doorRadius * door.travel;
      leaf.scale.x = 1 - door.travel;
    }
    const color = door.travel > 0.55 ? 0x5eeb4a : 0xffb347;
    for (const light of doorLights) {
      light.material.color.setHex(color);
      light.material.emissive.setHex(color);
    }
  }
  door.tick = (dt) => {
    if (door.occupied()) door.open = true;
    const next = THREE.MathUtils.clamp(
      door.travel + (door.open ? 2 : -2) * dt,
      0,
      1,
    );
    if (next !== door.travel) {
      door.travel = next;
      pose();
      dirty = true;
    }
  };
  pose();
  return door;
}
const crewCenter = Aa(5.92, 145),
  crewAngle = half + 145 * ys;
const crewDoor = makeSlidingDoor(
  crewCenter,
  crewAngle,
  1.65,
  [-1, 1].map((side) => [
    crewCenter[0] + side * Math.cos(crewAngle),
    crewCenter[1] + side * Math.sin(crewAngle),
  ]),
  true,
);
const engineDoor = makeSlidingDoor(
  engineCenter,
  engineAngle * ys,
  engineWidth,
  [engineInner, engineOuter],
);
const doors = [crewDoor, engineDoor];
function doorBlocks(x, z) {
  return crewDoor.blocks(x, z) || engineDoor.blocks(x, z);
}
function vQ() {
  (_r(),
    tone(150, 68, 0.07, 0.48, "sawtooth"),
    tone(82, 46, 0.045, 0.52, "square", 0.04));
}

function useDoor() {
  const door = doors.find((d) => d.near());
  if (!door) return false;
  if (door.occupied()) return true;
  door.open = !door.open;
  vQ();
  dirty = true;
  return true;
}
function animateDoor(dt) {
  for (const d of doors) d.tick(dt);
  const hint = $("doorHint");
  const door = doors.find((d) => d.near() && !d.occupied());
  hint.hidden = !door || !!taskAt();
  if (door)
    hint.textContent =
      "E · " +
      (door.open ? "Close" : "Open") +
      (door.crew ? " quarters door" : " door");
}
effects.mechanicGreeting = greeting;
const crewRoutes = createCrewRoutes(walk);
const mechanic = createMechanic({
  routes: crewRoutes,
  scene,
  cam,
  walk,
  greet(gain, pitch, pan) {
    if (muted) return;
    _r();
    sample("mechanicGreeting", gain, pitch, 0, pan);
  },
});
const astromech = createAstromech({
  scene,
  cam,
  walk,
  routes: crewRoutes,
  mechanic,
  chirp(gain, rate) {
    if (muted) return;
    _r();
    for (const [start, end, delay, duration] of [
      [590, 1670, 0, 0.19],
      [1820, 1310, 0.12, 0.14],
      [950, 2420, 0.29, 0.23],
      [1550, 510, 0.47, 0.35],
    ]) {
      const voice = tone(
        start * rate,
        end * rate,
        gain,
        duration,
        "sine",
        delay,
      );
      if (voice)
        voice.frequency.setTargetAtTime(
          end * rate,
          fx.currentTime + delay + duration * 0.48,
          0.019,
        );
      tone(
        start * rate * 0.5,
        end * rate * 0.5,
        gain * 0.22,
        duration,
        "triangle",
        delay,
      );
    }
  },
});
