import * as T from "three";
const ball = new T.SphereGeometry(1, 12, 9),
  horn = new T.ConeGeometry(1, 1, 9);
function lightSkin(color) {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: true,
    uniforms: { shade: { value: new T.Color(color) }, time: { value: 0 } },
    vertexShader: `varying vec3 n;void main(){n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform vec3 shade;uniform float time;varying vec3 n;
 void main(){
 vec3 N=normalize(n);
 float rim=pow(1.-abs(N.z),2.);
 float light=.29+.66*max(dot(N,normalize(vec3(.3,.75,.55))),0.);
 float scan=.82+.18*sin(gl_FragCoord.y*2.1-time*6.);
 gl_FragColor=vec4((shade*light+rim*(shade+.46))*scan,.94);
 #include <colorspace_fragment>
 }`,
  });
}
export function makeArena(board, cells, marks) {
  const palette = [null, lightSkin(0x18dfff), lightSkin(0xff5b21)];
  const eyes = new T.MeshBasicMaterial({ color: 0xfffed3 });
  const dark = new T.MeshBasicMaterial({ color: 0x071727 });
  function spawn(side, i) {
    const root = new T.Group(),
      body = new T.Group(),
      head = new T.Group(),
      arms = [];
    board.add(root);
    root.add(body);
    body.add(head);
    const blue = side === 1;
    function limb(g, x, y, z, a, b, c, shape = ball, mat = palette[side]) {
      const m = new T.Mesh(shape, mat);
      m.position.set(x, y, z);
      m.scale.set(a, b, c);
      g.add(m);
      return m;
    }
    limb(body, 0, 0.38, 0, blue ? 0.23 : 0.3, 0.31, 0.22);
    head.position.set(0, 0.68, 0.073);
    limb(head, 0, 0, 0, 0.275, 0.224, 0.235);
    limb(head, 0, -0.086, 0.173, 0.188, 0.105, 0.116);
    limb(head, 0, -0.125, 0.277, 0.101, 0.015, 0.012, ball, dark);
    for (let s of [-1, 1]) {
      limb(root, 0.148 * s, 0.117, 0.014, 0.119, 0.14, 0.13);
      limb(root, 0.156 * s, 0.047, 0.102, 0.134, 0.068, 0.163);
      limb(head, 0.122 * s, 0.029, 0.204, 0.065, 0.058, 0.046, ball, dark);
      limb(head, 0.119 * s, 0.035, 0.237, 0.037, 0.026, 0.019, ball, eyes);
      limb(
        head,
        0.175 * s,
        0.204,
        -0.02,
        0.092,
        blue ? 0.398 : 0.22,
        0.082,
        horn,
      ).rotation.z = -s * (blue ? 0.51 : 0.25);
      const arm = new T.Group();
      arm.position.set(s * 0.238, 0.52, 0);
      body.add(arm);
      arms.push(arm);
      limb(arm, 0.062 * s, -0.108, 0.045, 0.088, 0.177, 0.099).rotation.z =
        s * 0.42;
      limb(arm, 0.114 * s, -0.228, 0.106, 0.123, 0.117, 0.12);
      for (let j = -1; j <= 1; j++)
        limb(
          arm,
          s * 0.118 + j * 0.057,
          -0.226,
          0.224,
          0.029,
          0.124,
          0.032,
          horn,
        ).rotation.x = 1.37;
      if (blue)
        limb(
          body,
          s * 0.21,
          0.528,
          -0.118,
          0.104,
          0.363,
          0.102,
          horn,
        ).rotation.z = -s * 0.81;
      else
        limb(
          head,
          0.242 * s,
          -0.042,
          0.083,
          0.082,
          0.304,
          0.087,
          horn,
        ).rotation.z = -s * 1.9;
    }
    for (let j = 0; j < 4; j++)
      limb(
        body,
        0,
        0.33 + j * 0.096,
        -0.22,
        0.086,
        0.21,
        0.085,
        horn,
      ).rotation.x = -1;
    const tail = limb(body, 0, 0.264, -0.256, 0.071, 0.071, 0.243);
    const home = cells[i].token.position.clone();
    home.y = 0.018;
    return { root, body, head, arms, tail, home, side, i };
  }
  const actors = new Map();
  let duel = null;
  const spark = new T.Mesh(
    ball,
    new T.MeshBasicMaterial({
      color: 0xffed9e,
      transparent: true,
      blending: T.AdditiveBlending,
    }),
  );
  board.add(spark);
  spark.visible = false;
  function sync(winner, clock) {
    for (const [i, a] of actors)
      if (marks[i] !== a.side) {
        board.remove(a.root);
        actors.delete(i);
      }
    marks.forEach((side, i) => {
      if (side && !actors.has(i)) actors.set(i, spawn(side, i));
    });
    if (!winner?.length) {
      duel = null;
      spark.visible = false;
      return;
    }
    if (!duel)
      duel = {
        start: clock,
        champ: winner[0],
        rival: marks.findIndex((s) => s && s !== marks[winner[0]]),
      };
  }
  function animate(t) {
    palette[1].uniforms.time.value = palette[2].uniforms.time.value = t;
    const age = duel ? t - duel.start : 0;
    const smooth = (x) => T.MathUtils.smootherstep(x, 0, 1);
    const phase = smooth(age / 0.74) * (1 - smooth((age - 4.45) / 0.68));
    const pulse = (at, width) => Math.exp(-(((age - at) / width) ** 2));
    const strikes = pulse(1.32, 0.15) + pulse(2.98, 0.135),
      counter = pulse(2.1, 0.17);
    const hit = pulse(1.38, 0.08) + pulse(2.17, 0.08) + pulse(3.06, 0.12);
    spark.visible = hit > 0.01;
    spark.scale.setScalar(0.083 * hit);
    spark.position.set(0, 0.195, 0);
    for (const a of actors.values()) {
      const { root, body, head, arms, tail, i, side, home } = a;
      const champion = duel?.champ === i,
        combat = champion || duel?.rival === i;
      const grow = combat ? phase : 0,
        dir = champion ? 1 : -1;
      const attack = champion ? strikes : counter,
        stagger = champion ? counter : strikes;
      const fall = champion ? 0 : smooth((age - 3.04) / 0.53);
      const breath = t * 3.7 + i;
      root.position.copy(home);
      root.scale.setScalar(
        0.064 * (1 - phase) +
          grow * 0.242 * (1 - fall) +
          (!combat ? 0.028 * phase : 0),
      );
      root.rotation.set(0, side === 1 ? 1.04 : 2.1, 0);
      if (grow) {
        root.position.lerp(
          new T.Vector3(
            0,
            0.018 + 0.056 * attack,
            0.145 * dir -
              dir * 0.106 * attack +
              dir * 0.042 * stagger +
              dir * 0.205 * fall,
          ),
          grow,
        );
        root.position.y += Math.sin(grow * Math.PI) * 0.121;
        root.rotation.y = T.MathUtils.lerp(
          root.rotation.y,
          dir === 1 ? Math.PI : 0,
          grow,
        );
        root.rotation.x =
          dir * (stagger * 0.44 - attack * 0.31 + fall * 1.4) * grow;
      }
      head.rotation.y = 0.21 * Math.sin(breath * 0.71);
      body.position.y = 0.024 * Math.sin(breath);
      body.rotation.x = 0.07 * Math.sin(breath * 0.6);
      tail.rotation.y = 0.46 * Math.sin(breath);
      arms.forEach(
        (arm, j) =>
          (arm.rotation.x =
            -0.32 +
            0.24 * Math.cos(breath + j * 2) -
            grow * (attack * 1.71 + (champion && age > 3.4 ? 2.26 : 0))),
      );
    }
    return duel && age < 4.5;
  }
  return { sync, animate };
}
