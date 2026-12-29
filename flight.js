import * as T from "three";
const pi = Math.PI;
export function makePort(scene) {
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
      uniforms: { alt: { value: 0 }, time: { value: 0 } },
      vertexShader: `
    varying vec3 ray;
    void main(){
      ray=position;
      gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
    }`,
      fragmentShader: `
    varying vec3 ray;
    uniform float alt,time;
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
      vec2 uv=vec2(atan(n.x,-n.z),asin(n.y));
      float a=alt;
      float dusk=smoothstep(.18,.9,a);
      
      float limb=n.y+.015+.065*a+.17*n.x*n.x-.145*n.x;
      float h=max(limb,0.);
      vec3 day=mix(vec3(.54,.426,.344),vec3(.048,.29,.71),smoothstep(.0,.32,h));
      day=mix(day,vec3(.012,.125,.48),smoothstep(.19,.89,h));
      vec3 twilight=mix(vec3(.01,.106,.39),vec3(.006,.014,.091),smoothstep(.05,.6,h));
      vec3 c=mix(day,twilight,dusk);
      float dark=smoothstep(.29,1.,a+.26*n.y);
      vec2 band=vec2(uv.x,uv.y-.35*uv.x-.29);
      float dust=mist(band*vec2(4.,9.)+26.);
      float belt=exp(-abs(band.y+.24*(dust-.48))*6.);
      float clouds=mist(band*vec2(7.,17.)+2.*dust);
      vec3 nebula=mix(vec3(.035,.102,.23),vec3(.19,.075,.21),smoothstep(.26,.73,dust));
      vec3 night=vec3(.0006,.0014,.005)+nebula*belt*pow(clouds,3.4)*2.8;
      c=mix(c,night,dark);
      float glow=exp(-h*(7.+27.*a));
      c+=glow*mix(vec3(.26,.11,.04),vec3(.055,.24,.73),dusk);
      c+=vec3(.45,.165,.042)*exp(-abs(limb)*64.);
      // Wisps on two scales slide beneath the ship as it clears the atmosphere.
      float layer=n.y-.25+.71*a;
      vec2 cloudUV=vec2(uv.x,layer*3.)*3.2+vec2(time*.021,-a*.85);
      float f=mist(cloudUV+mist(cloudUV*.67));
      float vapor=smoothstep(.47,.78,f)*exp(-3.*abs(layer))*(1.-smoothstep(.33,.76,a));
      c=mix(c,vec3(1.,.93,.86)*(.38+f),vapor*.8);
      vec3 light=normalize(vec3(.12+.52*a,.322-.215*a,-1.));
      float sun=length(n-light),companion=length(n-normalize(light+vec3(.111,-.058,.015)));
      float fade=1.-smoothstep(.42,.92,a);
      c+=fade*(vec3(1.,.74,.44)*(.75*exp(-sun*27.)+.14*exp(-sun*6.)+3.*(1.-smoothstep(.037,.04,sun)))+
          vec3(1.,.28,.046)*(.52*exp(-companion*33.)+3.*(1.-smoothstep(.022,.025,companion))));
      c+=smoothstep(.28,.86,a+.25*n.y)*smoothstep(.01,.15,limb)*
       (stars(uv,64.,.44)+stars(uv,127.,.29)*.51+stars(uv,19.,.68));
      // A curved, sunlit planetary edge remains below the stars in orbit.
      if(limb<0.){
        float tex=mist(vec2(uv.x*5.,sqrt(-limb)*14.)+a*2.);
        vec3 surface=mix(vec3(.025,.009,.005),vec3(.51,.206,.077),tex*tex);
        surface*=.35+.6*smoothstep(-.55,.48,n.x);
        c=mix(c,surface+vec3(.18,.32,.61)*exp(32.*limb),smoothstep(.0,.05,-limb));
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
    get altitude() {
      return sky.material.uniforms.alt.value;
    },
    show(altitude, rise = altitude * 76, time = altitude * 22) {
      sky.visible = true;
      sky.material.uniforms.alt.value = altitude;
      sky.material.uniforms.time.value = time;
      desert.position.set(0, -rise, rise * 0.76);
      desert.visible = rise < 74;
      day.intensity = 2.1 * (1 - T.MathUtils.smoothstep(rise, 12, 70));
      bounce.color.copy(warm).lerp(cold, altitude);
      bounce.intensity = 3.9 - 3 * altitude;
    },
    hide() {
      desert.visible = sky.visible = false;
      bounce.intensity = 0;
    },
  };
}
