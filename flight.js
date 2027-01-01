import * as T from "three";
const pi = Math.PI;
// Tileable 3D noise. Bake the broad shapes once, then sample the same
// volume at two scales for the small wisps along the edges.
function makeCloudNoise() {
  const size = 96;
  const field = new Float32Array(size ** 3);
  let seed = 101;
  for (let grid = 4; grid <= 32; grid *= 2) {
    const samples = Float32Array.from({ length: grid ** 3 }, () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647 - 0.5;
    });
    const weight = 0.55 * (4 / grid) ** 0.84;
    const axis = Array.from({ length: size }, (_, i) => {
      const u = (i * grid) / size,
        a = Math.floor(u),
        f = u - a;
      return [a, (a + 1) % grid, f * f * (3 - 2 * f)];
    });
    let k = 0;
    for (const [z, Z, w] of axis)
      for (const [y, Y, v] of axis) {
        const a = (z * grid + y) * grid,
          b = (z * grid + Y) * grid;
        const c = (Z * grid + y) * grid,
          d = (Z * grid + Y) * grid;
        for (let i = 0; i < size; i++) {
          const [x, X, u] = axis[i];
          const lower =
            (samples[a + x] * (1 - u) + samples[a + X] * u) * (1 - v) +
            (samples[b + x] * (1 - u) + samples[b + X] * u) * v;
          const upper =
            (samples[c + x] * (1 - u) + samples[c + X] * u) * (1 - v) +
            (samples[d + x] * (1 - u) + samples[d + X] * u) * v;
          field[k++] += weight * (lower * (1 - w) + upper * w);
        }
      }
  }
  const map = new T.Data3DTexture(
    Uint8Array.from(field, (v) =>
      Math.round(T.MathUtils.clamp(0.5 + v, 0, 1) * 255),
    ),
    size,
    size,
    size,
  );
  map.format = T.RedFormat;
  map.wrapS = map.wrapT = map.wrapR = T.RepeatWrapping;
  map.generateMipmaps = true;
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.needsUpdate = true;
  return map;
}

// March through the cloud deck in its own coordinate system. Cache the
// stationary sky as a panorama, then sample only the windshield during ascent.
export function makeCloudDeck(pursuit = false) {
  const target = new T.WebGLRenderTarget(1024, 512, { depthBuffer: false });
  const rotation = new T.Matrix4();
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2);
  const uniforms = {
    field: { value: makeCloudNoise() },
    panorama: { value: true },
    eye: { value: new T.Vector3() },
    lightDir: { value: new T.Vector3() },
    orientation: { value: new T.Matrix3() },
    scale: { value: new T.Vector2() },
    worldDepth: { value: null },
    depthRange: { value: new T.Vector2() },
    bank: { value: new T.Vector2() },
  };
  const pass = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms,
      defines: pursuit ? { PURSUIT: 1 } : {},
      depthTest: false,
      depthWrite: false,
      vertexShader: `
      varying vec2 st;
      void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}
    `,
      fragmentShader: `
      varying vec2 st;
      uniform highp sampler3D field;
      uniform bool panorama;
      uniform vec3 eye,lightDir;
      uniform mat3 orientation;
      uniform vec2 scale;
      #ifdef PURSUIT
        uniform sampler2D worldDepth;
        uniform vec2 depthRange,bank;
      #endif

      #ifdef PURSUIT
      const float baseScale=.32;
      #else
      const float baseScale=.34;
      #endif
      float shape(vec3 p,float lod){
        float fieldValue=textureLod(field,p*baseScale,lod).r;
        #ifdef PURSUIT
        float edge=abs(p.z-bank.x);
        float core=1.-smoothstep(bank.y*.55,bank.y,edge);
        float layer=abs(p.y-1.55);
        float cloud=fieldValue-.44-.45*layer;
        return cloud+.15*core-.55*smoothstep(bank.y,bank.y+1.6,edge);
        #else
        float profile=max((1.5-p.y)*.46,(p.y-1.5)*.29);
        // A clear patch over the pad, with a bank of cumulus across the departure path.
        float bank=smoothstep(2.9,4.65,-p.z)*(1.-smoothstep(5.8,7.9,-p.z));
        float clearing=1.-smoothstep(2.8,5.2,length(p.xz));
        float tower=1.-smoothstep(.27,1.,length((p-vec3(.45,1.64,-5.05))*vec3(.84,1.2,.54)));
        return fieldValue - .475 - profile + .075*bank - .245*clearing + .195*tower;
        #endif
      }
      float detail(vec3 p,float lod){
        return (textureLod(field,p*1.57,lod+log2(1.57/baseScale)).r-.5)*.43
              +(textureLod(field,p*4.82,lod+log2(4.82/baseScale)).r-.5)*.155;
      }
      void main(){
        vec3 dir;
        if(panorama){
          vec2 angle=(st-.5)*vec2(6.2831853,3.14159265);
          dir=vec3(sin(angle.x)*cos(angle.y),sin(angle.y),-cos(angle.x)*cos(angle.y));
        }else dir=normalize(orientation*vec3((2.*st-1.)*scale,-1.));
        float cone=max(length(dFdx(dir)),length(dFdy(dir)));
        float dy=abs(dir.y)<.0001?(dir.y<0.?-.0001:.0001):dir.y;
        vec2 slab=(vec2(.72,2.78)-eye.y)/dy;
        float start=max(0.,min(slab.x,slab.y));
        float end=min(19.,max(slab.x,slab.y));
        #ifdef PURSUIT
        // Stop at the first opaque surface, including the Falcon and its pursuers.
        float depth=texture2D(worldDepth,st).r;
        float viewZ=depthRange.x/mix(1.,depthRange.x/depthRange.y,depth);
        end=min(end,viewZ*length(vec3((2.*st-1.)*scale,1.)));
        #endif
        if(start>=end){gl_FragColor=vec4(0.);return;}
        float sun=max(0.,dot(lightDir,dir));
        float glint=pow(sun,26.);
        vec4 cloud=vec4(0.);
        // Keep adjacent rays on the same shells, even across depth edges.
        // Skip straight to the shell that contains the slab entry.
        const float growth=1.055;
        const float offset=.6;
        float dist=offset*(pow(growth,floor(log(1.+start/offset)/log(growth)))-1.);
        // 66 geometric steps cover the full 19-unit view from inside a cloud.
        for(int i=0;i<66;i++){
          float spacing=(dist+offset)*(growth-1.);
          float stride=min(end-dist,spacing);
          float mid=dist+.5*stride;
          vec3 p=eye+dir*mid;
          // Filter the volume at each scale for the pixel footprint and
          // spacing along the ray. Explicit LOD also works after early exits.
          float span=max(cone*mid,.16*spacing);
          float lod=log2(float(textureSize(field,0).x)*span*baseScale);
          float f=shape(p,lod);
          if(f>-.12){
            // Two samples for wisps preserve small curls without doubling
            // the shadow and lighting work for the entire volume.
            vec3 delta=dir*(.25*stride);
            float wisps=.5*(detail(p-delta,lod)+detail(p+delta,lod));
            f+=wisps*smoothstep(-.12,-.05,f);
            float density=smoothstep(-.014,.144,f);
            density*=smoothstep(.72,.99,p.y)*(1.-smoothstep(2.4,2.78,p.y));
            #ifdef PURSUIT
            density*=.67*(1.-smoothstep(10.,16.,dist));
            #else
            density*=1.-smoothstep(11.,19.,dist);
            #endif
            if(density>.001){
              // Let soft shafts of light move through the near mist.
              float nearMist=1.-smoothstep(.12,.76,dist);
              float shortShade=max(0.,shape(p+lightDir*.14,lod));
              float farShade=max(0.,shape(p+lightDir*.49,lod));
              float lit=exp(-shortShade*11.-farShade*15.-max(0.,f)*3.5);
              float top=smoothstep(.88,2.46,p.y);
              vec3 ambient=mix(vec3(.043,.069,.13),vec3(.155,.235,.345),top);
              vec3 beam=vec3(1.,.82,.59)*lit*(.265+.12*top+.31*glint);
              vec3 color=ambient+beam+vec3(.078,.052,.031)*glint;
              color+=vec3(.16,.11,.064)*smoothstep(.42,.9,lit)*glint;
              if(nearMist>0.){
                float veil=textureLod(field,p*1.32+vec3(.23,.0,.17),lod+log2(1.32/baseScale)).r;
                color+=vec3(.115,.128,.15)*nearMist*smoothstep(.28,.77,veil);
              }
              color=mix(color,vec3(.3,.336,.414),smoothstep(3.,17.,dist)*.75);
              float opacity=1.-exp(-density*stride*6.8);
              cloud+=vec4(color,1.)*opacity*(1.-cloud.a);
            }
          }
          dist+=stride;
          if(cloud.a>.995||dist>=end)break;
        }
        gl_FragColor=cloud;
      }
    `,
    }),
  );
  pass.frustumCulled = false;
  let cached = false;
  return {
    texture: target.texture,
    dispose() {
      target.dispose();
      pass.material.dispose();
      pass.geometry.dispose();
      uniforms.field.value.dispose();
    },
    draw(renderer, cam, time, light, tilt, route) {
      const pad = time === 0;
      if (pad && cached) return;
      const u = uniforms;
      const climb = (time * time) / 49;
      u.eye.value.set(
        0.06 * time,
        climb + 0.082 * Math.max(0, time - 11) ** 2,
        -3.15 * climb,
      );
      if (pursuit) {
        const { unit, altitude, center, halfWidth, depth } = route;
        u.eye.value.copy(cam.position).divideScalar(unit);
        u.eye.value.y += 1.55 - altitude / unit;
        u.bank.value.set(-center / unit, halfWidth / unit);
        u.worldDepth.value = depth;
        u.depthRange.value.set(cam.near / unit, cam.far / unit);
      }
      u.lightDir.value.copy(light);
      u.panorama.value = pad;
      if (pad) target.setSize(1024, 512);
      else {
        const height = Math.min(
          420,
          renderer.domElement.height,
          Math.sqrt((pursuit ? 185000 : 310000) / cam.aspect),
        );
        target.setSize(Math.ceil(height * cam.aspect), Math.ceil(height));
        cam.updateMatrixWorld();
        u.orientation.value.setFromMatrix4(
          rotation.makeRotationX(-tilt).multiply(cam.matrixWorld),
        );
        const half = Math.tan(T.MathUtils.degToRad(cam.fov / 2));
        u.scale.value.set(half * cam.aspect, half);
      }
      const prior = renderer.getRenderTarget();
      renderer.setRenderTarget(target);
      try {
        renderer.render(pass, camera);
      } finally {
        renderer.setRenderTarget(prior);
      }
      cached = pad;
    },
  };
}

export function makePort(scene) {
  const deck = makeCloudDeck();
  let currentAltitude = 0;
  const sunDir = new T.Vector3();
  const screenSize = new T.Vector2();
  const desert = new T.Group();
  scene.add(desert);
  const paint = new Map();
  function mesh(g, shape, color, x, y, z, lit = false) {
    const key = color + "-" + lit;
    if (!paint.has(key))
      paint.set(
        key,
        lit
          ? new T.MeshBasicMaterial({ color })
          : new T.MeshStandardMaterial({ color, roughness: 0.83 }),
      );
    const m = new T.Mesh(shape, paint.get(key));
    m.position.set(x, y, z);
    g.add(m);
    return m;
  }
  const cube = new T.BoxGeometry();
  function box(g, c, x, y, z, w, h, d, lit = false) {
    const m = mesh(g, cube, c, x, y, z, lit);
    m.scale.set(w, h, d);
    return m;
  }
  // The dome uses camera-relative rays so it never drifts against the star field.
  const sky = new T.Mesh(
    new T.SphereGeometry(125, 48, 32),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: {
        spaceBlend: { value: 0 },
        time: { value: 0 },
        cloudsMap: { value: deck.texture },
        sunDir: { value: sunDir },
        screenSize: { value: screenSize },
        tilt: { value: 0 },
      },
      vertexShader: `
    varying vec3 ray;
    void main(){
      ray=position;
      gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
    }`,
      fragmentShader: `
    varying vec3 ray;
    uniform float time,tilt,spaceBlend;
    uniform sampler2D cloudsMap;
    uniform vec2 screenSize;
    uniform vec3 sunDir;
    float hash(vec2 p){
      vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
      q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);
    }
    float noise(vec2 p){
      vec2 i=floor(p),u=fract(p);
      u=u*u*(3.-2.*u);
      return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),
                 mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);
    }
    float mist(vec2 p){
      float n=0.,amp=.52;
      for(int i=0;i<6;i++){
        n+=amp*noise(p);p=mat2(1.61,1.23,-1.23,1.61)*p+8.21;amp*=.49;
      }
      return n;
    }
    vec3 stars(vec2 uv,float density,float size){
      vec2 p=uv*density,i=floor(p);
      float m=hash(i+19.7);
      vec2 delta=fract(p)-.14-.72*vec2(hash(i),hash(i+3.2));
      float width=max(.012,size*length(fwidth(p)));
      float d=dot(delta,delta)/(width*width);
      float light=exp(-d)+.067*exp(-.065*d);
      vec3 tint=mix(vec3(.47,.73,1.),vec3(1.,.81,.57),hash(i+6.1));
      return tint*light*pow(m,26.)*2.6;
    }
    void main(){
      vec3 n=normalize(ray);
      n.yz=mat2(cos(tilt),-sin(tilt),sin(tilt),cos(tilt))*n.yz;
      vec2 uv=vec2(atan(n.x,-n.z),asin(n.y));
      // Hold daylight until the ship is well above the highest cloud.
      float a=spaceBlend;
      float dusk=smoothstep(0.,.82,a);
      
      float limb=n.y+.015+.065*a+a*(.17*n.x*n.x-.145*n.x);
      float h=max(limb,0.);
      vec3 day=mix(vec3(.36,.32,.31),vec3(.048,.29,.71),smoothstep(.0,.32,h));
      day=mix(day,vec3(.012,.125,.48),smoothstep(.19,.89,h));
      vec3 twilight=mix(vec3(.01,.106,.39),vec3(.006,.014,.091),smoothstep(.05,.6,h));
      vec3 c=mix(day,twilight,dusk);
      float dark=smoothstep(.13,1.,a*(1.+.38*n.y));
      vec2 band=vec2(uv.x,uv.y-.35*uv.x-.29);
      float dust=mist(band*vec2(4.,9.)+26.);
      float belt=exp(-abs(band.y+.24*(dust-.48))*6.);
      float clouds=mist(band*vec2(7.,17.)+2.*dust);
      vec3 nebula=mix(vec3(.035,.102,.23),vec3(.19,.075,.21),smoothstep(.26,.73,dust));
      vec3 night=vec3(.0006,.0014,.005)+nebula*belt*pow(clouds,3.4)*2.8;
      c=mix(c,night,dark);
      float glow=exp(-h*(7.+27.*a));
      c+=glow*mix(vec3(.12,.062,.033),vec3(.055,.24,.73),dusk);
      c+=vec3(.3,.135,.042)*exp(-abs(limb)*64.);
      vec3 light=sunDir;
      float sun=length(n-light),companion=length(n-normalize(light+vec3(.111,-.058,.015)));
      float fade=1.-smoothstep(.42,.92,a);
      c+=fade*(vec3(1.,.74,.44)*(.75*exp(-sun*27.)+.14*exp(-sun*6.)+3.*(1.-smoothstep(.037,.04,sun)))+
          vec3(1.,.28,.046)*(.52*exp(-companion*33.)+3.*(1.-smoothstep(.022,.025,companion))));
      c+=smoothstep(.2,.92,a*(1.+.39*n.y))*smoothstep(.01,.15,limb)*
       (stars(uv,64.,.44)+stars(uv,127.,.29)*.51+stars(uv,19.,.68));
      // A curved, sunlit planetary edge remains below the stars in orbit.
      if(limb<0.){
        float tex=mist(vec2(uv.x*5.,sqrt(-limb)*14.)+a*2.);
        vec3 surface=mix(vec3(.025,.009,.005),vec3(.51,.206,.077),tex*tex);
        surface*=.35+.6*smoothstep(-.55,.48,n.x);
        vec3 sand=mix(vec3(.21,.098,.045),vec3(.55,.31,.135),tex);
        sand=mix(sand,vec3(.49,.36,.29),exp(limb*9.));
        vec3 ground=mix(sand,surface+vec3(.18,.32,.61)*exp(32.*limb),dusk);
        c=mix(c,ground,smoothstep(.0,.05,-limb));
      }
      if(time<19.){
        vec2 coords=time==0.?uv/vec2(6.2831853,3.14159265)+.5:gl_FragCoord.xy/screenSize;
        vec4 deck=texture2D(cloudsMap,coords);
        c=deck.rgb+c*(1.-deck.a);
      }
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`,
    }),
  );
  sky.frustumCulled = false;
  sky.renderOrder = 999;
  scene.add(sky);

  const sand = new T.PlaneGeometry(198, 198, 90, 90),
    p = sand.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getY(i);
    p.setZ(
      i,
      Math.min(1, Math.max(0, (Math.hypot(x, z) - 34) / 40)) *
        (5 +
          4 * Math.sin(x * 0.13 + z * 0.15) +
          3 * Math.sin(0.34 * z - 0.09 * x)),
    );
  }
  sand.computeVertexNormals();
  mesh(desert, sand, 0xcb8651, 0, -4.84, 0).rotation.x = -pi / 2;
  let seed = 21;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 36; i++) {
    const a = i * 2.4,
      r = 40 + rnd() * 20,
      g = new T.Group(),
      h = 3 + rnd() * 6,
      w = 2 + rnd() * 2.6;
    g.position.set(Math.sin(a) * r, -5.3, -Math.cos(a) * r);
    g.rotation.y = -a;
    desert.add(g);
    const hue = [0xc99568, 0xeac292, 0xd19260, 0xdeb78e][i % 4];
    mesh(g, new T.CylinderGeometry(w * 0.87, w, h, 24), hue, 0, h / 2, 0);
    mesh(
      g,
      new T.SphereGeometry(w * 0.8, 24, 10, 0, 2 * pi, 0, pi / 2),
      hue,
      0,
      h,
      0,
    ).scale.y = 0.72;
    mesh(
      g,
      new T.CylinderGeometry(w * 0.94, w * 0.94, 0.23, 24),
      0x976445,
      0,
      h,
      0,
    );
    box(g, 0x39261e, 0, 1.65, w * 0.96, 1.65, 3, 0.19);
    for (let j = -1; j <= 1; j++)
      box(g, 0x593b2c, j * 0.87, h - 0.9, w * 0.915, 0.58, 0.26, 0.26);
    if (i % 3 === 0) {
      box(g, hue, w * 0.67, h * 0.76, 0, 1.32, h * 1.53, 1.46);
      box(g, 0x624238, w * 0.67, h * 1.65, 0, 0.08, h * 0.65, 0.08);
      box(g, 0xff9227, w * 0.67, h * 1.97, 0, 0.19, 0.19, 0.19, true);
    }
  }
  const day = new T.DirectionalLight(0xffddad, 2.1);
  day.position.set(30, 28, -40);
  desert.add(day);

  const bounce = new T.PointLight(0xffd89d, 0, 4.7);
  bounce.position.set(11, 2.16, -11.78);
  scene.add(bounce);
  const warm = new T.Color(0xffd39e),
    cold = new T.Color(0x75baff);
  return {
    drawClouds(renderer, cam) {
      if (!sky.visible) return;
      const { time, tilt } = sky.material.uniforms;
      if (time.value >= 19) return;
      renderer.getDrawingBufferSize(screenSize);
      deck.draw(renderer, cam, time.value, sunDir, tilt.value);
    },
    get altitude() {
      return currentAltitude;
    },
    show(altitude, rise = altitude * 76, time = altitude * 22) {
      sky.visible = true;
      currentAltitude = altitude;
      sky.material.uniforms.time.value = time;
      const exit = T.MathUtils.smoothstep(time, 13, 22);
      sky.material.uniforms.spaceBlend.value = exit;
      const inCloud =
        T.MathUtils.smoothstep(time, 7.2, 8.3) *
        (1 - T.MathUtils.smoothstep(time, 9.3, 10.6));
      sky.material.uniforms.tilt.value =
        0.205 *
        T.MathUtils.smoothstep(time, 8, 12) *
        (1 - T.MathUtils.smoothstep(time, 14, 20));
      sunDir.set(0.12 + 0.52 * altitude, 0.322 - 0.215 * exit, -1).normalize();
      desert.position.set(0, -rise, rise * 0.76);
      desert.visible = rise < 74;
      day.intensity = 2.1 * (1 - T.MathUtils.smoothstep(rise, 12, 70));
      bounce.color.copy(warm).lerp(cold, Math.min(1, exit + 0.68 * inCloud));
      bounce.intensity = 3.9 - 3 * exit - 1.45 * inCloud;
    },
    hide() {
      desert.visible = sky.visible = false;
      bounce.intensity = 0;
    },
  };
}
