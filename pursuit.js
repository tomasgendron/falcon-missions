import * as T from "three";
import { makeCloudDeck } from "./flight.js";

const V = T.Vector3,
  { clamp, lerp, smoothstep, damp } = T.MathUtils;
const sector = 2200,
  unit = 120,
  cruise = 105;
const routes = [
  ["Mos Eisley", 170],
  ["Jundland", 96],
  ["Anchorhead", 220],
  ["Dune Sea", 115],
  ["Mos Espa", 195],
  ["Beggar’s Canyon", 125],
];
// Waves, fighters per wave, damage per hit, interval between attack runs.
const difficulties = {
  cadet: [3, 3, 6, 4.3],
  pilot: [4, 4, 9, 3.6],
  veteran: [5, 4, 12, 3.0],
  ace: [6, 5, 15, 2.6],
};
export function pursuitSummary(id) {
  const [waves, count] = difficulties[id];
  return waves + " waves · " + count + " TIEs each";
}

function landscape(scene, keep) {
  let seed = 445;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const light = new V(0.52, 0.43, -1).normalize();
  const sun = new T.DirectionalLight(0xffdbad, 2.55);
  sun.position.copy(light);
  scene.add(sun, new T.HemisphereLight(0xfff4ec, 0xe4ad90, 1.48));
  scene.fog = new T.FogExp2(0xf3c798, 0.00089);
  const sky = new T.Mesh(
    keep(new T.SphereGeometry(2900, 48, 28)),
    keep(
      new T.ShaderMaterial({
        side: T.BackSide,
        depthWrite: false,
        uniforms: { light: { value: light } },
        vertexShader: `varying vec3 ray;
    void main(){ray=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);}`,
        fragmentShader: `varying vec3 ray;uniform vec3 light;
    void main(){
      vec3 n=normalize(ray);
      vec3 c=mix(vec3(1.,.61,.31),vec3(.12,.43,.79),smoothstep(-.025,.19,n.y));
      c=mix(c,vec3(.009,.075,.28),smoothstep(.14,.82,n.y));
      float r=length(n-light),r2=length(n-normalize(light+vec3(.114,-.062,0.)));
      c+=vec3(1.,.62,.24)*(.32*exp(-4.*r)+1.8*exp(-31.*r)+4.*(1.-smoothstep(.037,.04,r)));
      c+=vec3(1.,.32,.055)*(.63*exp(-25.*r2)+2.7*(1.-smoothstep(.024,.026,r2)));
      gl_FragColor=vec4(c,1.);
    }`,
      }),
    ),
  );
  sky.frustumCulled = false;
  scene.add(sky);
  // Height, lighting and ripples all move in world space, including across tile seams.
  const groundGeo = keep(new T.PlaneGeometry(5200, sector, 182, 142));
  groundGeo.rotateX(-Math.PI / 2);
  const attr = groundGeo.attributes.position;
  for (let i = 0; i < attr.count; i++) {
    const x = attr.getX(i),
      z = (attr.getZ(i) / sector) * Math.PI * 2;
    const amp = smoothstep(Math.abs(x), 230, 720);
    attr.setY(
      i,
      amp *
        (23 +
          21 * Math.sin(0.021 * x + z * 7) +
          17 * Math.sin(0.014 * x - z * 4) +
          9 * Math.cos(0.047 * x + z * 12)),
    );
  }
  groundGeo.computeVertexNormals();
  groundGeo.translate(0, 0, -sector * 0.5);
  const sand = keep(
    new T.MeshStandardMaterial({ color: 0xe2a261, roughness: 1 }),
  );
  sand.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "varying vec3 land;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nland=(modelMatrix*vec4(position,1.)).xyz;",
      );
    shader.fragmentShader =
      "varying vec3 land;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `
      #include <color_fragment>
      vec2 p=land.xz;
      float ripple=sin(p.y*.68+sin(p.x*.21)*2.+p.x*.42);
      float dunes=sin(p.x*.038+sin(p.y*.042)*1.9+p.y*.064);
      diffuseColor.rgb*=.88+.075*dunes+.047*ripple+.046*sin(p.y*.188-p.x*.087);
      diffuseColor.g*=.93+.08*dunes;`,
      );
  };
  const cube = keep(new T.BoxGeometry()),
    drum = keep(new T.CylinderGeometry(1, 1.08, 1, 14)),
    dome = keep(new T.SphereGeometry(1, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2)),
    rock = keep(new T.CylinderGeometry(0.72, 1, 1, 9, 2));
  const paint = new Map(),
    dummy = new T.Object3D();
  function district(id) {
    const tile = new T.Group(),
      batches = new Map();
    scene.add(tile);
    tile.add(new T.Mesh(groundGeo, sand));
    function put(geo, color, x, y, z, w, h, d, rot = 0) {
      if (!paint.has(color)) {
        const mat = keep(
          color === 0xffce6e
            ? new T.MeshBasicMaterial({ color })
            : new T.MeshStandardMaterial({ color, roughness: 0.93 }),
        );
        if (geo === rock) {
          mat.onBeforeCompile = (shader) => {
            shader.vertexShader =
              "varying vec3 cliff;\n" +
              shader.vertexShader.replace(
                "#include <begin_vertex>",
                `
              #include <begin_vertex>
              cliff=(instanceMatrix*vec4(position,1.)).xyz;
              transformed.xz*=1.+.1*sin(cliff.z*.072+cliff.x*.051)+.03*sin(cliff.y*.42);`,
              );
            shader.fragmentShader =
              "varying vec3 cliff;\n" +
              shader.fragmentShader.replace(
                "#include <color_fragment>",
                `
              #include <color_fragment>
              float slope=cliff.y+sin(.027*cliff.z)*3.+cliff.x*.035;
              float fluting=sin(cliff.x*.21+cliff.z*.18+sin(slope*.13));
              diffuseColor.rgb*=.89+.13*sin(slope*.35)+.055*sin(slope*1.65)+.09*fluting;`,
              );
          };
        }
        paint.set(color, mat);
      }
      const key = geo.id + "-" + color;
      if (!batches.has(key))
        batches.set(key, { geo, material: paint.get(color), transforms: [] });
      dummy.position.set(x, y, z);
      dummy.rotation.y = rot;
      dummy.scale.set(w, h, d);
      dummy.updateMatrix();
      batches.get(key).transforms.push(dummy.matrix.clone());
    }
    const shade = 0x935932,
      trim = 0x754330;
    function building(x, z, r, h, k) {
      const c = [0xf7d099, 0xd39b64, 0xf4bf86, 0xe3a974][k % 4];
      put(
        drum,
        shade,
        x - h * 0.48,
        0.045,
        z + h * 0.75,
        r,
        0.08,
        r + h * 0.5,
        -0.55,
      );
      put(drum, c, x, h * 0.5, z, r, h, r);
      put(drum, trim, x, h * 0.87, z, r * 1.04, 0.36, r * 1.04);
      if (k % 4 !== 0) put(dome, c, x, h, z, r * 0.83, r * 0.66, r * 0.83);
      else {
        put(cube, c, x, h + 0.8, z, r * 1.23, 1.6, r * 0.84);
        put(cube, trim, x, h + 4, z, 0.3, 7, 0.3);
        put(cube, 0xffce6e, x, h + 7.7, z, 0.52, 0.52, 0.52);
      }
      for (const a of [-1, 1]) {
        put(cube, 0x452e25, x, 1.55, z + a * r, 2.1, 3.1, 0.95);
        for (let j = -1; j <= 1; j++)
          put(
            cube,
            0x42281c,
            x + j * r * 0.42,
            h * 0.68,
            z + a * (r * 0.99 - Math.abs(j) * r * 0.08),
            r * 0.26,
            0.72,
            0.88,
          );
      }
    }
    // The street stays open for the initial climb. Beyond the pad, towers
    // flank the low flight lane through each settlement.
    for (const mid of [0, 550, 1770]) {
      const spread = mid === 0 ? 5 : mid === 550 ? 7 : 4;
      for (let i = -spread; i <= spread; i++)
        for (let j = -spread; j <= spread; j++) {
          if (i * i + j * j > spread * spread || rand() < 0.22) continue;
          const x = i * 30 + (rand() - 0.5) * 10,
            z = -mid + j * 30 + (rand() - 0.5) * 10;
          if ((Math.abs(x) < 24 && mid === 0) || Math.hypot(x, z + mid) < 33)
            continue;
          const tall = Math.abs(x) > 45 && rand() < 0.09;
          const height = tall ? 19 + rand() * 7 : 5 + rand() * 8;
          building(x, z, 5 + rand() * 7, height, Math.floor(rand() * 12));
          if (tall) {
            put(drum, trim, x, height + 6, z, 1, 14, 1);
            for (let n = 0; n < 4; n++)
              put(drum, 0xe5b477, x, height + 4 + n * 2, z, 3, 0.7, 3);
          }
        }
      put(drum, 0xc48859, 0, 0.04, -mid, 27, 0.17, 27);
      put(drum, trim, 0, 0.14, -mid, 22, 0.09, 22);
      put(drum, 0xe0b485, 0, 0.21, -mid, 21, 0.1, 21);
      for (let j = 0; j < 12; j++)
        put(
          cube,
          0xffce6e,
          Math.sin((j * Math.PI) / 6) * 20,
          0.32,
          -mid + Math.cos((j * Math.PI) / 6) * 20,
          1.2,
          0.15,
          1.2,
        );
    }
    for (let i = 0; i < 54; i++) {
      const s = i % 2 ? 1 : -1,
        x = s * (490 + rand() * 940),
        z = (rand() - 0.5) * sector,
        h = 75 + rand() ** 2 * 275,
        w = 40 + rand() * 129;
      for (let k = 0; k < 5; k++) {
        const r = w * (1.42 - k * 0.18);
        put(
          rock,
          k % 2 ? 0xad5935 : 0xc37342,
          x,
          h * (k * 0.2 + 0.04),
          z,
          r,
          h * 0.33,
          r * 0.77,
          i,
        );
      }
    }
    for (const { geo, material, transforms } of batches.values()) {
      const batch = keep(new T.InstancedMesh(geo, material, transforms.length));
      transforms.forEach((t, i) => batch.setMatrixAt(i, t));
      tile.add(batch);
    }
    tile.userData.tile = id;
    return tile;
  }
  const tiles = [0, 1, 2].map(district);
  return {
    light,
    scroll(distance) {
      const index = Math.round((distance - sector * 0.5) / sector);
      for (const tile of tiles) {
        const offset = ((tile.userData.tile - index + 10) % 3) - 1;
        tile.position.z = -(index + offset) * sector;
      }
    },
  };
}

export function createPursuit({
  renderer,
  sortie: m,
  helm,
  stations,
  stationsArt,
  ships,
  controls,
  sound,
  hit,
  hull,
  finish,
  assist,
}) {
  const [waves, count, damage, delay] = difficulties[m.diff],
    dual = stations.length === 2;
  const scene = new T.Scene(),
    owned = new Set(),
    keep = (x) => (owned.add(x), x);
  const deck = makeCloudDeck(true),
    world = landscape(scene, keep);
  const buffer = keep(
    new T.WebGLRenderTarget(1, 1, { depthTexture: new T.DepthTexture(1, 1) }),
  );
  const composite = new T.Mesh(
    keep(new T.PlaneGeometry(2, 2)),
    keep(
      new T.ShaderMaterial({
        depthWrite: false,
        depthTest: false,
        uniforms: {
          image: { value: buffer.texture },
          clouds: { value: deck.texture },
        },
        vertexShader: `varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
        fragmentShader: `varying vec2 st;uniform sampler2D image,clouds;
    void main(){
      vec4 vapor=texture2D(clouds,st);
      vec3 sky=texture2D(image,st).rgb;
      vec3 col=vapor.rgb+sky*(1.-vapor.a);
      col*=1.07-.36*dot(st-.5,st-.5);
      gl_FragColor=vec4(col,1.);
      #include <colorspace_fragment>
    }`,
      }),
    ),
  );
  composite.frustumCulled = false;
  const screen = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const hud = document.createElement("canvas"),
    ctx = hud.getContext("2d");
  hud.id = "runFlight";
  document.body.append(hud);
  document.body.classList.add("trench", "pursuit");
  document.body.classList.toggle("autoCrew", !m.crew.includes("pilot"));
  const player = ships.player,
    pos = m.pos.set(0, 2.5, 0);
  scene.add(player);
  player.visible = true;
  const pilot = m.crew.indexOf("pilot"),
    auto = pilot < 0;
  const freeGun = m.crew.includes("upper") ? "lower" : "upper";
  const views = stations.map((s, i) => ({
    s,
    i,
    pilot: i === pilot,
    gun: i === pilot ? freeGun : m.crew[i],
    sight: new T.Vector2(),
    aft: i !== pilot && (!dual || !auto || m.crew[i] === "lower"),
    shots: 0,
    row: 0,
    firedAt: -Infinity,
    cam: new T.PerspectiveCamera(66, 1, 0.35, 3400),
    locked: false,
  }));
  const shadow = new T.Mesh(
    keep(new T.CircleGeometry(6.2, 40)),
    keep(
      new T.MeshBasicMaterial({
        color: 0x48241c,
        transparent: true,
        depthWrite: false,
      }),
    ),
  );
  shadow.rotation.x = -Math.PI / 2;
  scene.add(shadow);
  const fighters = [],
    bolts = [],
    blasts = [];
  const shipVelocity = new V();
  const boltSpeed = 570;
  const beamGeo = keep(
    new T.CylinderGeometry(0.126, 0.126, 1, 7).rotateX(Math.PI / 2),
  );
  const white = keep(new T.MeshBasicMaterial({ color: 0xfff9cb }));
  const lasers = [
    [0xffbd5e, 0xff4408],
    [0xfff08a, 0xffdd22],
    [0x56ff5e, 0x53ff4d],
  ].map(([color, halo]) => ({
    body: keep(new T.MeshBasicMaterial({ color })),
    halo: keep(
      new T.MeshBasicMaterial({
        color: halo,
        transparent: true,
        opacity: 0.57,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    ),
  }));
  const flash = new T.PointLight(0xff8435, 0, 84);
  scene.add(flash);
  const engine = new T.PointLight(0x58cfff, 15, 8);
  scene.add(engine);
  let travel = 0,
    velocity = 0,
    vertical = 0,
    side = 0,
    cover = 0,
    concealed = false,
    escaped = false,
    lastHit = -2,
    shake = 0,
    breaks = 0,
    notice = "",
    noticeTime = 0;
  let seed = 978;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const bank = {
    unit,
    altitude: routes[0][1],
    center: 1240,
    halfWidth: 350,
    depth: buffer.depthTexture,
  };
  const length = sector * waves;
  m.waves = waves;
  function tell(message) {
    notice = message;
    noticeTime = 1.8;
  }
  function wave() {
    m.wave++;
    bank.center = (m.wave - 1) * sector + 1240;
    bank.altitude = routes[m.wave - 1][1];
    cover = 0;
    escaped = false;
    sound.beep(540);
    tell("WAVE " + m.wave + "   /   TIEs ON YOUR SIX");
    for (let i = 0; i < count; i++) {
      const g = ships.tie.clone();
      g.visible = true;
      scene.add(g);
      const sign = i % 2 ? 1 : -1;
      g.position
        .copy(pos)
        .add(new V(sign * (22 + i * 12), 18 + i * 7, 270 + i * 50));
      fighters.push({
        g,
        sign,
        i,
        hp: m.diff === "cadet" ? 1 : 2,
        age: 0,
        cool: 2.55 + i * 0.49,
        phase: random() * Math.PI * 2,
        leaving: false,
      });
    }
  }
  // Put each space burst into its own moving frame, scaled for the
  // larger atmospheric fighters. The wreckage keeps some forward speed.
  function explode(p) {
    flash.position.copy(p);
    flash.intensity = 5200;
    sound.blast(0.52, 0.92);
    const root = new T.Group(),
      bursts = [];
    scene.add(root);
    root.position.copy(p);
    root.scale.setScalar(4.6);
    stationsArt.spawnTieBurst(new V(), root, bursts, Math.random);
    // Keep the tumbling fragments legible against a bright horizon.
    for (const fragment of bursts[0].shards) {
      fragment.scale.multiply(new V(2.8, 2.8, 3.2));
      fragment.vel.multiplyScalar(1.65);
    }
    // Add a warm backplate to the additive space flash so it reads
    // against a sunlit sky. Let the hot pockets cool into smoke.
    const plumes = bursts[0].shards.slice(0, 9).map((shard, i) => {
      const puff = new T.Sprite(
        new T.SpriteMaterial({ map: stationsArt.glow, depthWrite: false }),
      );
      puff.renderOrder = i === 0 ? -1 : -2;
      root.add(puff);
      const dir = shard.vel
        .clone()
        .normalize()
        .multiplyScalar(i === 0 ? 0 : 3 + Math.random() * 3);
      return { puff, dir, delay: i === 0 ? 0 : Math.random() * 0.12 };
    });
    blasts.push({ root, bursts, plumes, speed: velocity * 0.78 });
    plumeColors(plumes, 0);
  }
  function plumeColors(plumes, t) {
    for (const [i, { puff, dir, delay }] of plumes.entries()) {
      const age = t - delay;
      puff.visible = age >= 0;
      if (!puff.visible) continue;
      const radius = Math.sqrt(age);
      puff.position.copy(dir).multiplyScalar(radius);
      puff.scale.setScalar(i === 0 ? 6 + radius * 7 : 1 + radius * 6);
      puff.material.color
        .setHex(i % 2 ? 0xff5408 : 0xffab25)
        .lerp(smoke, clamp((age - 0.085) * 4.2, 0, 1));
      puff.material.opacity = clamp(1 - age * 0.93, 0, 1);
    }
  }
  function clearBlast(b) {
    for (const { star, cloud } of b.bursts) {
      star.material.dispose();
      cloud.material.dispose();
    }
    for (const { puff } of b.plumes) puff.material.dispose();
    scene.remove(b.root);
  }
  function advanceBlasts(dt) {
    flash.intensity *= Math.exp(-dt * 6);
    for (let i = blasts.length - 1; i >= 0; i--) {
      const b = blasts[i];
      b.root.position.z -= b.speed * dt;
      b.speed *= Math.exp(-dt * 1.5);
      stationsArt.advanceTieBursts(dt, b.root, b.bursts);
      const t = b.bursts[0]?.age;
      if (t === undefined) {
        clearBlast(b);
        blasts.splice(i, 1);
        continue;
      }
      plumeColors(b.plumes, Math.max(t, 0));
    }
  }
  const smoke = new T.Color(0x241e1e);
  function beam(palette) {
    const g = new T.Mesh(beamGeo, palette.body);
    const halo = new T.Mesh(beamGeo, palette.halo);
    halo.scale.set(2.4, 2.4, 1.07);
    const core = new T.Mesh(beamGeo, white);
    core.scale.set(0.45, 0.45, 1.04);
    g.add(halo, core);
    scene.add(g);
    return g;
  }
  function enemyShot(origin, dir) {
    const g = beam(lasers[2]);
    g.position.copy(origin);
    g.lookAt(origin.clone().add(dir));
    g.scale.set(1.7, 1.7, 13);
    bolts.push({
      p: g.position,
      meshes: [g],
      v: dir.clone().multiplyScalar(270),
      enemy: true,
      life: 1.8,
    });
  }
  function volley(v, origin, ray, lock) {
    v.row = v.shots % 2 ? -1 : 1;
    v.firedAt = m.t;
    v.shots++;
    const lower = v.gun === "lower";
    // Two trails, one swept hit and one score event, as in space.
    const tips = stationsArt.tips(v.row, v.cam.aspect);
    const starts = tips.map((tip, i) => {
      if (!v.pilot) return tip.applyMatrix4(v.cam.matrixWorld);
      // Keep both trails in the glass despite the pilot seat's offset.
      if (!v.exterior)
        return new V(
          i ? 1.8 : -1.8,
          (lower ? -1 : 1) * 1.15 + v.row * 0.48,
          -6,
        ).applyMatrix4(v.cam.matrixWorld);
      return new V(i ? 1.12 : -1.12, v.row * 0.45, -2.4)
        .applyQuaternion(v.cam.quaternion)
        .add(origin);
    });
    // Space turrets fire parallel trails along the sight, not at a common
    // point where the two beams would cross and then diverge. Inherit only
    // launch-time motion so banking or turning later cannot steer a shot.
    const direction = ray.direction.clone();
    const midpoint = starts[0].clone().lerp(starts[1], 0.5);
    const p = ray.closestPointToPoint(midpoint, new V());
    const aim =
      assist && lock ? lock.g.position.clone().sub(p).normalize() : direction;
    bolts.push({
      p,
      v: aim.clone().multiplyScalar(boltSpeed),
      meshes: starts.map(() => beam(lasers[+lower])),
      starts,
      direction,
      drift: shipVelocity.clone(),
      offset: new V(),
      width: v.pilot ? 0.68 : 0.25,
      station: v.i,
      row: v.row,
      enemy: false,
      life: 1.8,
      travel: 0,
    });
  }
  function tracePair(b, dt) {
    b.travel += dt * boltSpeed;
    const tail = Math.max(0, b.travel - 18);
    const tip = b.travel + 0.71;
    for (let i = 0; i < 2; i++) {
      const g = b.meshes[i],
        start = b.starts[i],
        dir = b.direction;
      g.position
        .copy(start)
        .add(b.offset)
        .addScaledVector(dir, (tail + tip) * 0.5);
      g.lookAt(g.position.clone().add(dir));
      g.scale.set(b.width, b.width, tip - tail);
    }
  }
  function enemies(dt) {
    for (let i = fighters.length - 1; i >= 0; i--) {
      const f = fighters[i],
        p = f.g.position;
      f.age += dt;
      if (!f.hp || f.leaving) {
        if (f.hp) {
          p.addScaledVector(new V(f.sign * 95, 65, -15), dt);
          f.g.rotation.z = f.sign * 1.15;
          if (f.age < 1.9) continue;
        }
        scene.remove(f.g);
        fighters.splice(i, 1);
        continue;
      }
      const t = f.age + f.phase;
      // Each pursuer overtakes, banks outward, then falls back onto the tail.
      const cycle = (f.age + f.i * 1.02) % 11.5;
      const pass =
        smoothstep(cycle, 5.6, 7.9) * (1 - smoothstep(cycle, 8.55, 11.45));
      const closing = 1 - smoothstep(f.age, 0, 4.7);
      const z =
        95 +
        f.i * 10 +
        22 * Math.cos(t * 0.96) -
        pass * 228 +
        closing * (175 + f.i * 40);
      const x = f.sign * (15 + f.i * 5 + Math.sin(t * 1.8) * 13 + pass * 23);
      p.x = damp(p.x, pos.x + x, 2.5, dt);
      p.y = damp(
        p.y,
        Math.max(39, pos.y + 12 + Math.sin(t * 1.6) * 17 + pass * 7),
        2.1,
        dt,
      );
      p.z = pos.z + z;
      const toward = pos.clone().sub(p);
      // Bank into the pass, then turn back onto the Falcon.
      const swing =
        smoothstep(cycle, 6.85, 8.25) * (1 - smoothstep(cycle, 8.4, 9.85));
      f.g.lookAt(pos);
      f.g.rotateY(f.sign * 0.35 * swing);
      f.g.rotateZ(0.38 * Math.sin(t) + f.sign * pass * 0.58);
      f.cool -= dt;
      if (
        f.cool > 0 ||
        Math.abs(z) < 51 ||
        concealed ||
        escaped ||
        Math.abs(z) > 205
      )
        continue;
      f.cool = delay * (0.8 + 0.4 * random());
      const dtHit = toward.length() / (270 - Math.sign(z) * velocity);
      toward.z -= velocity * dtHit;
      // A steady autopilot course is easier for the pursuers to predict.
      const lead = auto ? 0.97 : 0.55;
      toward.x += side * dtHit * lead + (random() - 0.5) * 8;
      toward.y += vertical * dtHit * lead + (random() - 0.5) * 6;
      enemyShot(p, toward.normalize());
      sound.enemy();
    }
  }
  function projectiles(dt) {
    advanceBlasts(dt);
    for (let i = bolts.length - 1; i >= 0; i--) {
      const b = bolts[i],
        p = b.p;
      const from = p.clone();
      if (!b.enemy) {
        // The camera already moved on the tick that created this shot.
        if (b.travel > 0) {
          b.offset.addScaledVector(b.drift, dt);
          p.addScaledVector(b.drift, dt);
        }
        tracePair(b, dt);
      }
      const path = new T.Line3(from, p.addScaledVector(b.v, dt));
      const touches = (q, r) =>
        path.closestPointToPoint(q, true, new V()).distanceTo(q) < r;
      let spent = (b.life -= dt) < 0 || p.y < 0;
      if (b.enemy) {
        if (touches(pos, 4.6)) {
          if (m.t - lastHit > 0.36) {
            lastHit = m.t;
            shake = 0.34;
            hit(damage);
          }
          spent = true;
        }
      } else
        for (const f of fighters) {
          if (!f.hp || f.leaving || !touches(f.g.position, 4)) continue;
          spent = true;
          m.hits++;
          m.score += 30;
          if (--f.hp === 0) {
            explode(f.g.position);
            m.kills++;
            m.killsByPlayer++;
            m.score += 190;
            m[b.station ? "p2Kills" : "p1Kills"]++;
          }
          break;
        }
      if (spent) {
        scene.remove(...b.meshes);
        bolts.splice(i, 1);
      }
      if (m.over) return;
    }
  }
  const forwardSight = (i) => views[i].pilot && (dual || m.cockpit);
  function camera(v, dt) {
    const { s, cam } = v;
    const forward = forwardSight(v.i),
      cockpit = v.pilot && m.cockpit;
    v.exterior = v.pilot && !cockpit;
    const yaw = forward ? 0 : s.spin.yaw + (v.aft ? Math.PI : 0);
    const pitch = forward ? 0 : clamp(s.spin.pitch, -1.24, 1.24);
    v.back = Math.cos(yaw) < 0;
    cam.aspect = innerWidth / (dual ? 2 : 1) / innerHeight;
    cam.fov = v.exterior
      ? (dual ? 75 : 66) + velocity * 0.045
      : cockpit
        ? 74
        : 68;
    cam.updateProjectionMatrix();
    const origin = pos.clone();
    origin.y += v.gun === "lower" ? -1.4 : 1.4;
    if (v.exterior) {
      cam.position
        .copy(pos)
        .add(
          new V(0, dual ? 7 : 5.4, dual ? 27 : 22).applyEuler(
            new T.Euler(pitch, -yaw, 0, "YXZ"),
          ),
        );
      cam.position.y = Math.max(cam.position.y, 4);
      cam.rotation.set(
        pitch - 0.078,
        -yaw,
        0.001 * side * Math.cos(yaw),
        "YXZ",
      );
    } else if (cockpit) {
      cam.position.copy(pos).add(new V(2.5, 1, -3.6));
      cam.rotation.set(
        -0.094 + vertical * 0.003,
        -side * 0.001,
        -side * 0.004,
        "YXZ",
      );
    } else {
      cam.position.copy(origin);
      cam.rotation.set(pitch, -yaw, 0, "YXZ");
    }
    cam.position.x += shake * Math.sin(m.t * 110);
    cam.position.y += shake * Math.sin(m.t * 87);
    cam.updateMatrixWorld();
    v.sight.set(0, 0);
    if (forward) {
      // Move the reticle across the glass while keeping the helm looking ahead.
      const t = s.spin;
      t.tYaw = clamp(t.tYaw, -0.56, 0.56);
      t.tPitch = clamp(t.tPitch, -0.31, 0.31);
      v.sight.set(
        clamp(t.yaw, -0.56, 0.56),
        clamp(t.pitch, -0.31, 0.31) + (cockpit ? 0.125 : 0),
      );
    }
    const sightRay = new T.Raycaster();
    sightRay.setFromCamera(v.sight, cam);
    const ray = sightRay.ray;
    let lock = null,
      best = Infinity;
    for (const f of fighters) {
      if (!f.hp || f.leaving || concealed) continue;
      const p = f.g.position,
        d = ray.distanceToPoint(p);
      if (
        d < best &&
        d < 3.8 + (assist ? 0.048 * pos.distanceTo(p) : 0) &&
        p.clone().sub(ray.origin).dot(ray.direction) > 6
      ) {
        best = d;
        lock = f;
      }
    }
    v.locked = !!lock;
    s.fireCool = Math.max(0, s.fireCool - dt);
    if (dt > 0 && m.t > 1 && (s.trigger || s.tapped) && !s.fireCool) {
      volley(v, origin, ray, lock);
      s.fireCool = stationsArt.interval;
      m.shots++;
      sound.gun();
    }
    s.tapped = false;
  }
  function tick(dt) {
    if (dt <= 0 || m.over) return;
    const input = controls();
    m.t += dt;
    m.sinceHit += dt;
    noticeTime -= dt;
    shake = Math.max(0, shake - dt);
    shipVelocity.copy(pos);
    const lift = smoothstep(m.t, 0, 4.8);
    const power = smoothstep(m.t, 2.4, 6.5);
    velocity = cruise * helm.throttle * 0.1 * power;
    travel += velocity * dt;
    if (m.t <= 4.8) {
      pos.y = 2.5 + 47.5 * lift;
    } else {
      let liftAxis = clamp(input.fast - input.slow + input.vertical, -1, 1);
      let bankAxis = clamp(input.steer + input.bank, -1, 1);
      if (auto) {
        // Fly low over towns and lead the climb into the next bank. Autopilot
        // never aims, fires or awards a cloud escape without crossing the bank.
        const approach = bank.center - travel;
        const up = smoothstep(350 - approach, 0, 265);
        const down = smoothstep(-approach, 160, 820);
        const altitude = lerp(50, bank.altitude, up * (1 - down));
        liftAxis = clamp((altitude - pos.y) / 23, -1, 1);
        bankAxis = clamp((8 * Math.sin(travel * 0.004) - pos.x) / 42, -1, 1);
      }
      vertical = damp(vertical, liftAxis * 57, 5, dt);
      side = damp(side, bankAxis * 51, 3.5, dt);
      pos.x = clamp(pos.x + side * dt, -165, 165);
      pos.y = clamp(pos.y + vertical * dt, 48, 330);
    }
    pos.z = -travel;
    shipVelocity.subVectors(pos, shipVelocity).divideScalar(dt);
    shadow.position.set(pos.x - 0.5 * pos.y, 0.35, pos.z + pos.y);
    shadow.visible = pos.y < 70;
    shadow.material.opacity = 0.55 * (1 - smoothstep(pos.y, 3, 70));
    player.position.copy(pos);
    player.rotation.set(
      0.15 * Math.sin(lift * Math.PI) + vertical * 0.004,
      0,
      -side * 0.008,
      "YXZ",
    );
    engine.position.copy(pos);
    engine.position.z += 6.6;
    world.scroll(travel);
    m.progress = Math.min(1, travel / length);
    if (m.t >= 5.5 && m.wave < waves && travel >= m.wave * sector) {
      for (const f of fighters) {
        f.leaving = true;
        f.age = 0;
      }
      wave();
    }
    const wasHidden = concealed;
    concealed =
      m.wave > 0 &&
      Math.abs(bank.center - travel) < bank.halfWidth &&
      Math.abs(bank.altitude - pos.y) < 39;
    if (concealed && !wasHidden) sound.beep(780);
    if (!escaped && m.wave > 0 && fighters.some((f) => f.hp && !f.leaving)) {
      cover = concealed ? Math.min(cover + dt, 2) : 0;
      if (cover >= 2) {
        escaped = true;
        breaks++;
        for (const f of fighters)
          if (f.hp && !f.leaving) {
            f.leaving = true;
            f.age = 0;
            m.score += 90;
          }
        sound.beep(1060);
        tell("PURSUIT LOST");
      }
    }
    if (m.sinceHit > 5) m.shield = Math.min(m.shieldMax, m.shield + dt * 2.6);
    enemies(dt);
    for (const v of views) camera(v, dt);
    projectiles(dt);
    if (m.over) return;
    if (travel >= length) {
      m.score += 600;
      finish(true, "Clear of the patrols · " + breaks + " cloud escapes");
    }
  }

  function instruments(v, w, h) {
    const cx = w / 2,
      cy = h / 2,
      gold = "#ffd395",
      ice = "#acdeff",
      mint = "#81faca",
      red = "#ff7250";
    const small = w < 590;
    function box(x, y, width, height, color) {
      ctx.fillStyle = color;
      ctx.fillRect(x, y, width, height);
    }
    function line(x, y, a, b, color, size = 1.5) {
      ctx.strokeStyle = color;
      ctx.lineWidth = size;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(a, b);
      ctx.stroke();
    }
    function text(label, x, y, color = "#ffffff", size = 13, align = "center") {
      ctx.textAlign = align;
      ctx.fillStyle = color;
      ctx.font = "bold " + size + "px Consolas,monospace";
      ctx.fillText(label, x, y);
    }
    const grad = ctx.createLinearGradient(0, 0, 0, 138);
    grad.addColorStop(0, "#0b1529e8");
    grad.addColorStop(1, "#0b152900");
    box(0, 0, w, 138, grad);
    const bar = Math.min(150, w * 0.21);
    for (const [i, label, value, max, color] of [
      [0, "SHIELD", m.shield, m.shieldMax, ice],
      [1, "HULL", hull(), m.hullMax, gold],
    ]) {
      const y = 23 + i * 29;
      text(label + " " + Math.ceil(value), 17, y, color, 12, "left");
      box(17, y + 5, bar, 3, "#dfeeff55");
      box(17, y + 5, (bar * value) / max, 3, color);
    }
    const title = m.wave ? "WAVE " + m.wave + " / " + waves : "LIFT OFF";
    text(title, cx, 26, gold, small ? 15 : 18);
    text(routes[Math.max(0, m.wave - 1)][0].toUpperCase(), cx, 47, "white", 13);
    text(Math.round(pos.y) + " m ALT", w - 17, 23, ice, 13, "right");
    text(
      Math.round(helm.throttle * 10) + "% THR",
      w - 17,
      46,
      "white",
      12,
      "right",
    );
    box(17, 73, w - 34, 3, "#f0f6ff55");
    box(17, 73, (w - 34) * m.progress, 3, gold);
    for (let i = 0; i < waves; i++) {
      const x = 17 + ((w - 34) * (sector * i + 1240)) / length;
      box(x - 3, 70, 6, 9, ice);
    }
    const active = fighters.filter((f) => f.hp && !f.leaving);
    const ahead = bank.center - travel;
    const dy = bank.altitude - pos.y;
    const label =
      noticeTime > 0
        ? notice
        : !m.wave
          ? "CLEARING THE PAD"
          : escaped || !active.length
            ? m.wave === waves
              ? "CLEAR TO ESCAPE"
              : "SECTOR CLEAR"
            : concealed
              ? "IN CLOUD   /   SHAKE THEM  " + (2 - cover).toFixed(1) + "s"
              : ahead < -bank.halfWidth
                ? "TIEs IN PURSUIT   /   OPEN FIRE"
                : (Math.abs(dy) < 39 ? "HOLD" : dy > 0 ? "CLIMB ↑" : "DIVE ↓") +
                  "   " +
                  bank.altitude +
                  " m   /   CLOUD " +
                  Math.max(0, Math.round(ahead - bank.halfWidth)) +
                  " m";
    const color = concealed || escaped ? mint : gold;
    const labelWidth = Math.min(w - 16, Math.max(195, label.length * 8.6 + 24));
    box(cx - labelWidth / 2, 89, labelWidth, 30, "#0e1b2cde");
    text(label, cx, 109, color, Math.min(14, ((w - 36) / label.length) * 1.55));
    if (cover > 0 && !escaped && active.length)
      box(cx - labelWidth / 2, 117, (labelWidth * cover) / 2, 3, mint);
    ctx.shadowColor = "#081421";
    ctx.shadowBlur = 3;
    const tint = v.locked ? mint : "#ffffff";
    ctx.save();
    ctx.translate(cx * v.sight.x, -cy * v.sight.y);
    ctx.beginPath();
    ctx.arc(cx, cy, 12 + v.s.fireCool * 18, 0, Math.PI * 2);
    ctx.lineWidth = 1.7;
    ctx.strokeStyle = tint;
    ctx.stroke();
    for (const sign of [-1, 1]) {
      line(cx + sign * 8, cy, cx + sign * 21, cy, tint);
      line(cx, cy + sign * 8, cx, cy + sign * 21, tint);
    }
    box(cx - 1, cy - 1, 3, 3, tint);
    ctx.restore();
    const radarX = w - 60,
      radarY = h - 138;
    ctx.fillStyle = "#071625a8";
    ctx.beginPath();
    ctx.arc(radarX, radarY, 39, 0, 2 * Math.PI);
    ctx.fill();
    ctx.strokeStyle = "#bbdbea";
    ctx.lineWidth = 1;
    ctx.stroke();
    line(radarX - 35, radarY, radarX + 35, radarY, "#ffffff5a");
    text("▲", radarX, radarY + 4, ice, 13);
    for (const f of active) {
      const p = f.g.position.clone().project(v.cam);
      const local = f.g.position
        .clone()
        .sub(pos)
        .applyQuaternion(v.cam.quaternion.clone().invert());
      const blip = new T.Vector2(local.x, local.z)
        .multiplyScalar(0.22)
        .clampLength(0, 34);
      box(radarX + blip.x - 2.5, radarY + blip.y - 2.5, 5, 5, red);
      if (
        (!v.pilot &&
          Math.hypot(p.x / Math.min(0.74, 1 / v.cam.aspect), p.y) > 0.96) ||
        (v.pilot && !v.exterior && p.y < -0.28) ||
        concealed ||
        p.z > 1 ||
        p.z < 0 ||
        Math.abs(p.x) > 0.96 ||
        Math.abs(p.y) > 0.8
      )
        continue;
      const x = cx * (1 + p.x),
        y = cy * (1 - p.y),
        r = clamp((h * 3.4) / v.cam.position.distanceTo(f.g.position), 11, 41);
      for (const sign of [-1, 1]) {
        line(x + sign * r, y - 6, x + sign * r, y + 6, red, 2);
        for (const up of [-6, 6])
          line(x + sign * r, y + up, x + sign * (r - 5), y + up, red, 2);
      }
    }
    ctx.shadowBlur = 0;
    const role = v.pilot
      ? "PILOT · GUN " + (v.gun === "upper" ? 1 : 2)
      : v.gun === "upper"
        ? "GUNNER 1"
        : "GUNNER 2";
    const status =
      (dual ? "P" + (v.i + 1) + "   " : "") +
      role +
      "   /   " +
      (v.back ? "AFT" : "FWD");
    box(15, h - 140, small ? 188 : 220, 52, "#0b1423dc");
    text(status, 25, h - 119, ice, small ? 12 : 14, "left");
    text(
      (auto ? "AUTOPILOT" : "MANUAL") + "   ·   " + active.length + " TIEs",
      25,
      h - 99,
      auto ? mint : gold,
      12,
      "left",
    );
    if (shake > 0) box(0, 0, w, h, "rgba(255,55,16," + shake * 0.46 + ")");
  }
  function render() {
    const w = innerWidth,
      h = innerHeight,
      dpr = Math.min(devicePixelRatio, 1.6);
    if (
      hud.width !== Math.round(w * dpr) ||
      hud.height !== Math.round(h * dpr)
    ) {
      hud.width = Math.round(w * dpr);
      hud.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    for (const v of views) {
      const start = v.i * Math.floor(w / 2),
        width = dual ? (v.i ? w - start : Math.floor(w / 2)) : w;
      const ratio = Math.min(
        renderer.getPixelRatio(),
        Math.sqrt(1550000 / (w * h)),
      );
      buffer.setSize(Math.round(width * ratio), Math.round(h * ratio));
      renderer.setRenderTarget(buffer);
      player.visible = v.exterior;
      renderer.render(scene, v.cam);
      renderer.setRenderTarget(null);
      // Between banks each turret sees the bank in its own direction.
      const along = travel + (v.back ? -430 : 430);
      const index = clamp(Math.round((along - 1240) / sector), 0, waves - 1);
      deck.draw(renderer, v.cam, 1, world.light, 0, {
        ...bank,
        altitude: routes[index][1],
        center: index * sector + 1240,
      });
      renderer.setScissorTest(dual);
      renderer.setScissor(start, 0, width, h);
      renderer.setViewport(start, 0, width, h);
      renderer.render(composite, screen);
      if (!v.exterior)
        stationsArt.draw(
          v.pilot,
          width / h,
          v.row,
          m.t - v.firedAt,
          v.gun === "lower",
        );
      renderer.setScissorTest(false);
      ctx.save();
      ctx.translate(start, 0);
      ctx.beginPath();
      ctx.rect(0, 0, width, h);
      ctx.clip();
      instruments(v, width, h);
      ctx.restore();
    }
    renderer.setViewport(0, 0, w, h);
    if (dual) {
      ctx.fillStyle = "#081019";
      ctx.fillRect(Math.floor(w / 2) - 2, 0, 4, h);
    }
  }
  function resetAim(v, aft) {
    v.aft = aft;
    const s = v.s.spin;
    s.yaw = s.tYaw = s.pitch = s.tPitch = s.nx = 0;
    s.cx = s.cy = null;
    camera(v, 0);
  }
  for (const v of views) camera(v, 0);
  return {
    tick,
    render,
    forwardSight,
    switchView() {
      if (auto || m.over) return;
      m.cockpit = !m.cockpit;
      resetAim(views[pilot], false);
    },
    fire() {
      if (m.over) return;
      const v = dual && !auto ? views[1 - pilot] : views[0];
      if (!forwardSight(v.i)) resetAim(v, !v.back);
    },
    state: () => ({
      phase: !m.wave
        ? "Launch"
        : escaped
          ? "Clear"
          : concealed
            ? "In cloud"
            : "Pursuit",
      travel,
      altitude: pos.y,
      cloud: bank.altitude,
      remaining: bank.center - travel,
      cover,
      breaks,
      waves,
      autopilot: auto,
      roles: [...m.crew],
      guns: views.map((v) => v.gun),
      cameras: views.map((v) =>
        v.exterior ? "chase" : v.pilot ? "cockpit" : "turret",
      ),
      shots: views.map((v) => v.shots),
      rows: views.map((v) => v.row),
      volleys: bolts
        .filter((b) => !b.enemy)
        .map((b) => ({
          station: b.station,
          row: b.row,
          origins: b.starts.map((p) => p.toArray()),
          beams: b.meshes.map((g) => g.position.toArray()),
          axes: b.meshes.map((g) => g.getWorldDirection(new V()).toArray()),
          velocity: b.v.toArray(),
          drift: b.drift.toArray(),
        })),
      bursts: blasts.map((b) => ({
        age: b.bursts[0].age,
        shards: b.bursts[0].shards.filter((x) => x.visible).length,
      })),
      sights: views.map((v) => v.sight.toArray()),
      facing: views.map((v) => (v.back ? "aft" : "forward")),
      kills: [m.p1Kills, m.p2Kills],
      ties: fighters
        .filter((f) => f.hp && !f.leaving)
        .map((f) => f.g.position.clone().sub(pos).toArray()),
      bolts: bolts.length,
    }),
    dispose() {
      document.body.classList.remove("trench", "pursuit", "autoCrew");
      hud.remove();
      for (const b of blasts) clearBlast(b);
      stationsArt.dispose();
      deck.dispose();
      for (const x of owned) x.dispose();
      renderer.setScissorTest(false);
      renderer.setViewport(0, 0, innerWidth, innerHeight);
    },
  };
}
