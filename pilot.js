import * as T from "three";

const { lerp, smoothstep: smooth } = T.MathUtils;
const { sin, cos, PI, exp, abs, pow } = Math;
const unit = 0.000635;
const bell = (x, w) => exp(-(x * x) / (w * w));
// A stack of elliptical sections, running from the crown to the chin.
// Each row sets height, half width, front, temple and rear depth.
const skull = [
  [-226, 1, 0, 0, -1],
  [-213, 72, 89, -7, -102],
  [-187, 114, 138, -9, -140],
  [-150, 137, 158, -12, -171],
  [-110, 145, 162, -14, -186],
  [-50, 145, 157, -13, -188],
  [0, 140, 148, -12, -181],
  [45, 141, 151, -6, -165],
  [95, 136, 152, 0, -137],
  [141, 128, 146, 13, -102],
  [166, 117, 141, 27, -65],
  [184, 94, 141, 49, -16],
  [204, 71, 144, 76, 40],
  [221, 44, 136, 102, 86],
  [228, 1, 113, 113, 112],
];
function section(rows, y) {
  const i = rows.findIndex((r) => r[0] >= y);
  if (i <= 0) return rows[i === 0 ? 0 : rows.length - 1];
  const a = rows[i - 1],
    b = rows[i];
  const t = (y - a[0]) / (b[0] - a[0]);
  const prev = rows[Math.max(0, i - 2)],
    next = rows[Math.min(i + 1, rows.length - 1)];
  return a.map((value, k) => {
    const left = (b[k] - prev[k]) / (b[0] - prev[0]);
    const right = (next[k] - a[k]) / (next[0] - a[0]);
    return (
      lerp(value, b[k], t * t * (3 - 2 * t)) +
      (b[0] - a[0]) * t * (1 - t) * ((1 - t) * left - t * right)
    );
  });
}
function surface(cols, rows, point, material, parent) {
  const pos = [],
    colors = [],
    indices = [];
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= cols; i++) {
      const [x, y, z, color] = point(i / cols, j / rows, i, j);
      pos.push(x, y, z);
      if (color) colors.push(color.r, color.g, color.b);
      if (i && j) {
        const a = j * (cols + 1) + i;
        indices.push(a - cols - 2, a - 1, a, a - cols - 2, a, a - cols - 1);
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setIndex(indices);
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  if (colors.length)
    geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const mesh = new T.Mesh(geo, material);
  parent.add(mesh);
  return mesh;
}
// Portrait coordinates are in the head's local frame, with y increasing
// from the brow toward the chin. All features share this surface.
function sculpt(x, y) {
  const eye = abs(x) - 63;
  const smile = y - 119 + 10 * (x / 68) ** 2;
  return (
    -11 * bell(eye, 41) * bell(y, 23) +
    8 * bell(eye, 49) * bell(y + 35, 19) +
    8 * bell(eye - 11, 48) * bell(y - 43, 36) +
    22 * bell(x, 24) * bell(y - 39, 66) +
    33 * bell(x, 25) * bell(y - 68, 21) +
    13 * bell(abs(x) - 25, 13) * bell(y - 76, 12) -
    5 * bell(abs(x) - 20, 7) * bell(y - 80, 5) +
    9 * bell(x, 66) * bell(y - 117, 38) +
    6 * bell(x, 51) * bell(smile + 6, 6) +
    7 * bell(x, 44) * bell(smile - 8, 8) -
    4 * bell(eye, 8) * bell(smile, 9) +
    8 * bell(x, 56) * bell(y - 177, 26)
  );
}
function skullPoint(y, a) {
  const [, w, f, m, b] = section(skull, y);
  const x = w * sin(a),
    c = cos(a);
  const z =
    c > 0
      ? m + (f - m) * pow(c, 0.72) + smooth(c, 0, 0.35) * sculpt(x, y)
      : m + (m - b) * c;
  return [x, -y, z];
}
function front(x, y) {
  const w = section(skull, y)[1];
  return skullPoint(y, Math.asin(x / w))[2];
}
const skinTone = new T.Color(0xe2a17a),
  blush = new T.Color(0xc36e54),
  shadow = new T.Color(0x9c5240),
  whiskers = new T.Color(0x78412c);
function complexion(x, y) {
  const eye = abs(x) - 63,
    smile = y - 119 + 10 * (x / 68) ** 2;
  const c = skinTone
    .clone()
    .lerp(blush, 0.54 * bell(eye - 20, 45) * bell(y - 45, 34))
    .lerp(blush, 0.47 * bell(x, 35) * bell(y - 69, 21))
    .lerp(shadow, 0.7 * bell(eye, 49) * bell(y + 3, 23))
    .lerp(shadow, 0.7 * bell(x, 39) * bell(y - 80, 7));
  // Feather the blond facial hair into the cheeks and chin.
  const grain = 0.5 + 0.5 * sin(1.7 * x + 0.23 * y + sin(3 * x));
  const stubble =
    smooth(y, 150, 215) * (0.21 + grain * 0.32) +
    0.23 * bell(x, 17) * bell(smile - 21, 8);
  c.lerp(
    whiskers,
    stubble +
      0.56 * bell(smile + 14, 7) * bell(abs(x) - 35, 26) * (0.8 + 0.4 * grain),
  );
  c.lerp(
    new T.Color(0xca6b57),
    bell(smile - 2, 9) * (1 - smooth(abs(x), 42, 68)),
  );
  return c;
}
// A soft fill keeps the brow and jaw readable under the overhead lamp.
function softMaterial() {
  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 0.78,
  });
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      `
     vec3 fill = diffuseColor.rgb * (.34 + .17*normal.y);
     outgoingLight = fill + min(outgoingLight, diffuseColor.rgb*2.45)*.35;
     #include <opaque_fragment>
   `,
    );
  };
  return mat;
}

// Paint the iris on the curved eye itself. The two lids meet on the same
// arc, so closing the eye never squashes the pupil into a line.
function makeEyes(root, skin) {
  const blink = { value: 0 },
    look = { value: 0 },
    surprise = { value: 0 };
  const material = new T.ShaderMaterial({
    uniforms: { blink, look, surprise },
    side: T.DoubleSide,
    vertexShader: `varying vec2 local;
  void main(){local=vec2(position.x,-position.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 local; uniform float blink,look,surprise;
   void main(){
    float signX=sign(local.x);
    float h=(abs(local.x)-63.)/37.;
    float arch=max(0.,1.-h*h);
    float lid=4.-4.*h+4.*arch;
    float top=mix(3.-3.*h-(18.+3.*surprise)*arch,lid,blink);
    float bottom=mix(3.-3.*h+(10.+2.*surprise)*arch,lid,blink);
    float y=local.y;
    float dist=min(y-top,bottom-y);
    float edge=3.2*sqrt(arch);
    if(abs(h)>=1. || dist < -edge) discard;
    vec2 p=vec2(abs(local.x)-62.-signX*look, y+.35);
    float r=length(p);
    vec3 white=vec3(.48,.39,.34)*(.41+.51*arch)*(.21+.79*smoothstep(0.,18.,y-top));
    vec3 iris=mix(vec3(.009,.026,.051),vec3(.065,.19,.33),smoothstep(-9.,10.,p.y));
    iris*=.92+.08*sin(atan(p.y,p.x)*31.);
    iris=mix(iris,vec3(.008,.013,.023),smoothstep(12.5,15.,r));
    iris=mix(vec3(.001,.003,.006),iris,smoothstep(7.,9.,r));
    vec3 col=mix(iris,white,smoothstep(15.,16.5,r));
    col+=vec3(.92)*(1.-smoothstep(1.55,3.3,length(p-vec2(-5.*signX,-5.8))));
    col+=vec3(.42)*(1.-smoothstep(.65,1.9,length(p-vec2(4.*signX,3.))));
    vec3 line=y>bottom && blink<.85?vec3(.23,.071,.04):vec3(.057,.016,.008);
    gl_FragColor=vec4(mix(line,col,smoothstep(0.,1.6,dist)),1.);
   }`,
  });
  const brows = [];
  for (const s of [-1, 1]) {
    surface(
      48,
      23,
      (u, t) => {
        const x = s * (24 + 78 * u),
          y = -22 + 44 * t;
        return [
          x,
          -y,
          front(x, y) + 1.1 + 9 * bell(x - s * 63, 30) * bell(y, 18),
        ];
      },
      material,
      root,
    );
    brows.push(
      surface(
        50,
        8,
        (u, t) => {
          const x = s * (21 + 93 * u),
            thickness = 16 * pow(sin(u * PI), 0.47) * (1.5 - u);
          const y = -29 - 14 * sin(u * PI) + 3 * u + thickness * (t - 0.5);
          const shade = new T.Color(0x67351e).lerp(
            new T.Color(0xb06b38),
            0.25 + 0.13 * sin(u * 96 + 2 * t) + 0.25 * (1 - t),
          );
          return [x, -y, front(x, y) + 2 + 3 * sin(PI * t), shade];
        },
        skin,
        root,
      ),
    );
  }
  return (amount, time, alarm) => {
    blink.value = amount;
    look.value = 3.8 * Math.sin(time * 1.7) + 3.4;
    surprise.value = alarm;
    brows.forEach((b, i) => (b.position.y = (i ? 7 : 4) * alarm - 2 * amount));
  };
}

function addHair(root) {
  const hair = softMaterial();
  const low = new T.Color(0x603018),
    high = new T.Color(0xd08a40);
  // The cap rounds the silhouette behind the locks and down the nape.
  surface(
    160,
    48,
    (u, t) => {
      const a = (2 * u - 1) * PI;
      const edge = lerp(
        112,
        -141 + 137 * smooth(abs(a), 0.63, 1.5),
        smooth(cos(a), -0.73, 0.07),
      );
      const [x, h, z] = skullPoint(lerp(-226, edge, t), a);
      const wave = sin(21 * a + 5 * t) + 0.28 * sin(65 * a + 9 * t);
      const depth = (14 + wave * 3) * (1 - smooth(t, 0.85, 1)) + 3;
      return [
        x + sin(a) * depth * t,
        h + 16 * (1 - t),
        z + cos(a) * depth * t,
        low.clone().lerp(high, 0.26 + 0.085 * wave),
      ];
    },
    hair,
    root,
  );
  // Each tuft has an elliptical cross section, a dark root, a tapered tip
  // and fine longitudinal highlights. Paths run from parting to temple.
  function lock(path, width, depth, tint = 1) {
    const curve = new T.CatmullRomCurve3(path.map((p) => new T.Vector3(...p)));
    surface(
      32,
      32,
      (u, t) => {
        const pos = curve.getPoint(t),
          axis = curve.getTangent(t);
        const normal = new T.Vector3(
          pos.x * 0.005,
          pos.y * 0.004,
          pos.z * 0.006,
        ).normalize();
        const across = new T.Vector3().crossVectors(axis, normal).normalize();
        normal.crossVectors(across, axis);
        const q = u * 2 * PI;
        const taper = pow(sin(PI * t), 0.62) * (1.38 - 0.86 * t);
        const stripe = 0.03 * cos(q * 13 + sin(t * 6)) + 0.05 * sin(q * 5);
        pos.addScaledVector(across, width * cos(q) * taper);
        pos.addScaledVector(
          normal,
          depth * sin(q) * taper * (1 + stripe * 0.36),
        );
        const glow =
          tint * (0.28 + 0.38 * sin(q) + 0.19 * sin(t * PI) + stripe * 1.8);
        return [
          pos.x,
          pos.y,
          pos.z,
          low.clone().lerp(high, Math.max(0.015, glow)),
        ];
      },
      hair,
      root,
    );
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++)
      lock(
        [
          [68 * s, 200, 69 - 39 * i],
          [133 * s, 158, 82 - 40 * i],
          [150 * s, 80, 48 - 34 * i],
          [147 * s, 2 - 20 * i, 10 - 28 * i],
        ],
        26,
        15,
        0.74,
      );
  }
  lock(
    [
      [-115, 148, -97],
      [-21, 227, -64],
      [68, 230, -19],
      [101, 173, 89],
    ],
    50,
    29,
  );
  lock(
    [
      [54, 184, 58],
      [6, 237, 74],
      [-102, 204, 72],
      [-150, 141, 46],
      [-149, 51, 3],
    ],
    43,
    29,
    0.86,
  );
  lock(
    [
      [62, 173, 84],
      [-18, 217, 118],
      [-103, 182, 112],
      [-151, 118, 84],
      [-143, 23, 47],
    ],
    36,
    23,
  );
  lock(
    [
      [81, 146, 105],
      [39, 193, 149],
      [-53, 180, 168],
      [-126, 123, 123],
      [-139, 15, 48],
    ],
    34,
    23,
    0.89,
  );
  lock(
    [
      [83, 161, 97],
      [34, 212, 135],
      [-31, 214, 158],
      [-83, 169, 156],
      [-147, 116, 95],
    ],
    28,
    21,
  );
  lock(
    [
      [86, 152, 99],
      [112, 171, 100],
      [144, 137, 78],
      [149, 78, 55],
      [140, 20, 47],
    ],
    31,
    17,
    0.88,
  );
  lock(
    [
      [76, 148, 123],
      [111, 148, 136],
      [134, 110, 102],
      [147, 48, 60],
    ],
    21,
    13,
  );
  lock(
    [
      [88, 151, 107],
      [37, 188, 151],
      [-38, 155, 178],
      [-102, 101, 147],
      [-122, 42, 95],
    ],
    27,
    18,
  );
  lock(
    [
      [85, 145, 114],
      [52, 183, 152],
      [7, 179, 174],
      [-50, 104, 182],
      [-96, 39, 141],
    ],
    22,
    17,
    1.08,
  );
  lock(
    [
      [93, 148, 105],
      [67, 177, 139],
      [32, 168, 170],
      [-9, 129, 185],
      [-47, 67, 177],
    ],
    16,
    12,
    0.98,
  );
}

export function sculptHead(head, oval) {
  head.scale.set(1.13, 1, 1.02);
  const root = new T.Group();
  root.scale.setScalar(unit);
  head.add(root);
  const skin = softMaterial();
  const face = surface(
    224,
    185,
    (u, t) => {
      const y = lerp(-226, 228, t),
        a = (2 * u - 1) * PI;
      const pos = skullPoint(y, a);
      const c = complexion(pos[0], y).lerp(
        skinTone,
        smooth(abs(a), 1.16, 1.55),
      );
      return [...pos, c];
    },
    skin,
    root,
  );
  face.name = "Crew pilot";
  // A slightly asymmetric smile with a raised corner and a soft lower lip.
  surface(
    88,
    14,
    (u, t) => {
      const x = 128 * (u - 0.5),
        w = pow(sin(u * PI), 0.68);
      const line = 119 - 10 * (x / 68) ** 2 - (2.5 * x) / 68;
      const y = line + w * (t - 0.46) * 22;
      const c = new T.Color(t < 0.46 ? 0xb86751 : 0xdf886a);
      c.lerp(new T.Color(0x57231b), bell(t - 0.46, 0.105));
      return [x, -y, front(x, y) + 1 + 1.4 * sin(t * PI) * w, c];
    },
    skin,
    root,
  );
  for (const s of [-1, 1]) {
    surface(
      20,
      8,
      (u, t) => {
        const x = s * (12 + 18 * u),
          y = 80 + sin(u * PI) * (t - 0.5) * 5;
        return [x, -y, front(x, y) + 0.7, new T.Color(0x884433)];
      },
      skin,
      root,
    );
    oval(root, 0xd68961, 142 * s, -26, 1, 19, 42, 22).rotation.z = -s * 0.19;
    oval(root, 0x9c5038, 151 * s, -22, 13, 11, 27, 11);
    oval(root, 0xd58b64, 147 * s, -38, 17, 9, 18, 9);
  }
  addHair(root);
  return makeEyes(root, skin);
}

// Tapered knit shirt. Sleeves share the arm rig's unit-length bone space.
export function dressPilot(spine, hips, box, oval) {
  const navy = 0x243747,
    seam = 0x172735,
    pants = 0x212734,
    leather = 0x453026;
  const cloth = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.98,
    side: T.DoubleSide,
  });
  function tailor(group, profile, color, folds) {
    return surface(
      60,
      56,
      (u, t) => {
        const a = 2 * PI * u,
          y = lerp(profile.at(-1)[0], profile[0][0], t);
        const [, rx, rz] = section(profile, y);
        const fold = folds(t, a);
        return [
          (rx + fold) * sin(a),
          y,
          (rz + fold) * cos(a),
          new T.Color(color).multiplyScalar(
            1 + fold * 17 + 0.039 * cos(a * 130),
          ),
        ];
      },
      cloth,
      group,
    );
  }
  oval(hips, pants, 0, 0.024, 0, 0.168, 0.111, 0.125);
  tailor(
    spine,
    [
      [0.106, 0.147, 0.105],
      [0.15, 0.167, 0.126],
      [0.21, 0.154, 0.115],
      [0.34, 0.183, 0.139],
      [0.415, 0.218, 0.128],
      [0.465, 0.201, 0.112],
      [0.505, 0.087, 0.078],
    ],
    navy,
    (t, a) =>
      0.008 * sin(65 * t + sin(a * 4) * 2) * bell(t - 0.85, 0.165) +
      0.003 * cos(a * 12) * sin(t * 12),
  );
  tailor(
    spine,
    [
      [0.406, 0.019, 0.139],
      [0.456, 0.065, 0.134],
      [0.49, 0.079, 0.112],
      [0.55, 0.066, 0.073],
      [0.625, 0.069, 0.073],
    ],
    0x9b6052,
    () => 0,
  );
  for (let i = 0; i < 2; i++) {
    const outer = i === 1;
    const neck = surface(
      64,
      5,
      (u, t) => {
        const a = PI * 2 * u;
        const r = (outer ? 0.085 : 0.079) - 0.01 * t;
        const front = pow(Math.max(0, cos(a)), 4);
        return [
          r * sin(a),
          0.51 - 0.08 * front - 0.018 * t + 0.003 * i,
          (0.096 + 0.05 * front) * cos(a),
          new T.Color(outer ? navy : seam),
        ];
      },
      cloth,
      spine,
    );
    neck.name = "Neckband";
  }
  box(spine, seam, 0, 0.389, 0.136, 0.031, 0.111, 0.009);
  for (const y of [0.36, 0.394, 0.426])
    oval(spine, 0x5e6370, 0, y, 0.143, 0.006, 0.006, 0.003);
  tailor(
    spine,
    [
      [0.074, 0.16, 0.126],
      [0.119, 0.16, 0.125],
    ],
    leather,
    () => 0,
  );
  box(spine, 0xba955c, 0, 0.094, 0.128, 0.078, 0.048, 0.014);
  box(spine, leather, 0, 0.094, 0.137, 0.061, 0.031, 0.005);
  box(spine, 0xb28b58, 0.021, 0.094, 0.142, 0.026, 0.006, 0.007);
  for (const s of [-1, 1])
    box(spine, pants, s * 0.103, 0.094, 0.099, 0.019, 0.066, 0.02).rotation.y =
      s * 0.54;
  return (arm, fore, thigh, shin) => {
    tailor(
      arm,
      [
        [-0.2, 0.014, 0.014],
        [-0.13, 0.061, 0.06],
        [0.02, 0.082, 0.081],
        [0.37, 0.084, 0.082],
        [0.64, 0.075, 0.074],
        [0.82, 0.082, 0.081],
        [0.92, 0.077, 0.076],
        [0.96, 0.052, 0.055],
      ],
      navy,
      (t, a) => 0.005 * sin(t * 57 + sin(3 * a) * 1.3) * bell(t - 0.167, 0.19),
    );
    oval(arm, navy, 0, 0.015, 0, 0.076, 0.24, 0.076);
    oval(arm, seam, 0, 0.91, 0, 0.077, 0.067, 0.078);
    oval(fore, 0xc3896f, 0, 0.025, 0, 0.061, 0.192, 0.06);
    tailor(
      fore,
      [
        [0, 0.059, 0.06],
        [0.19, 0.065, 0.063],
        [0.52, 0.053, 0.051],
        [0.91, 0.036, 0.037],
        [1, 0.04, 0.041],
      ],
      0xbe836a,
      () => 0,
    );
    tailor(
      thigh,
      [
        [-0.12, 0.067, 0.08],
        [0.015, 0.096, 0.104],
        [0.34, 0.099, 0.101],
        [0.72, 0.084, 0.08],
        [0.96, 0.074, 0.077],
        [1.13, 0.035, 0.03],
      ],
      pants,
      (t, a) => 0.004 * cos(a * 2 + 54 * t) * bell(t - 0.17, 0.13),
    );
    oval(shin, pants, 0, 0.36, 0, 0.077, 0.57, 0.079);
  };
}
