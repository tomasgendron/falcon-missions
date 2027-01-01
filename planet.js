import * as THREE from "three";

// Share one tileable noise volume across the flight deck and combat sky.
// Its private seed keeps the game's encounter and model generators unchanged.
function cloudNoise() {
  const size = 64;
  const data = new Uint8Array(size ** 3);
  let seed = 71;
  for (let i = 0; i < data.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    data[i] = seed >>> 24;
  }
  const noise = new THREE.Data3DTexture(data, size, size, size);
  noise.format = THREE.RedFormat;
  noise.wrapS = noise.wrapT = noise.wrapR = THREE.RepeatWrapping;
  noise.magFilter = THREE.LinearFilter;
  noise.minFilter = THREE.LinearMipmapLinearFilter;
  noise.generateMipmaps = true;
  noise.needsUpdate = true;
  return noise;
}

const noise = cloudNoise();
const sphere = new THREE.SphereGeometry(1, 128, 64);

// A distant globe turns with the sky, independent of ship translation. Project
// the globe in its own tangent plane so wide-angle views keep a circular limb.
export function makePlanet(direction, radius, stars) {
  const material = new THREE.ShaderMaterial({
    uniforms: { radius: { value: radius }, volume: { value: noise } },
    transparent: true,
    depthWrite: false,
    vertexShader: `
      uniform float radius;
      varying vec2 disk;
      void main() {
        mat3 basis = mat3(modelViewMatrix);
        vec3 axis = basis[2];
        if (axis.z <= 0.) {
          gl_Position = vec4(2., 2., 2., 1.);
          return;
        }
        // Rotate the two tangent axes onto the screen without introducing roll.
        disk = position.xy * 1.065;
        vec3 offset = basis * vec3(disk, 0.);
        vec2 projected = offset.xy - axis.xy * offset.z / (1. + axis.z);
        vec4 center = projectionMatrix * vec4(-axis, 1.);
        vec2 focal = vec2(projectionMatrix[0][0], projectionMatrix[1][1]);
        gl_Position = vec4(center.xy / center.w + projected * focal * radius, 1., 1.);
      }`,
    fragmentShader: `
      uniform highp sampler3D volume;
      varying vec2 disk;
      float weather(vec3 p) {
        float sum = 0., weight = .52;
        for (int i = 0; i < 7; ++i) {
          sum += weight * texture(volume, p / 64.).r;
          p = p.yzx * 2.09 + vec3(5., 13., 8.);
          weight *= .5;
        }
        return sum;
      }
      void main() {
        float r = length(disk);
        float edge = max(fwidth(r), .0001);
        float height = sqrt(max(0., 1. - r*r));
        vec3 n = normalize(vec3(disk, height));
        vec3 sun = normalize(vec3(-.84, .45, .43));
        float light = smoothstep(-.18, .86, dot(n, sun));
        float day = .055 + .945 * light;

        // Sample in 3D on the sphere. Longitude never wraps or converges at a pole.
        vec3 p = n * 3.1;
        vec3 wind = vec3(weather(p), weather(p+19.), weather(p-7.)) - .51;
        float bands = weather(n * 11. + 5. * wind);
        float cloud = smoothstep(.46, .69, bands);
        vec3 sea = mix(vec3(.013,.055,.15), vec3(.035,.25,.46),
                       smoothstep(.31, .72, wind.x + .5));
        vec3 color = mix(sea, vec3(.86,.93,1.), cloud);
        color = mix(color, vec3(.09,.48,1.), exp(-5.*height));
        color += vec3(.58,.86,1.) * exp(-22.*height);
        color = color * day + vec3(.003,.01,.025);

        float air = exp(-max(0.,r-1.) * 85.);
        float coverage = 1. - smoothstep(1.-edge, 1.+edge, r);
        vec3 glow = mix(vec3(.07,.37,1.), vec3(.77,.98,1.), air*air) * day;
        gl_FragColor = vec4(mix(glow, color, coverage), mix(air, 1., coverage));
      }`,
  });
  const globe = new THREE.Mesh(sphere, material);
  globe.name = "Orbital planet";
  globe.position.copy(direction);
  globe.lookAt(0, 0, 0);
  globe.frustumCulled = false;
  // Stars sit behind the opaque night side. Both sky layers leave the depth
  // buffer free for distant targets, laser fire and cockpit glass.
  stars.material.transparent = true;
  stars.material.depthWrite = false;
  stars.renderOrder = -2;
  globe.renderOrder = -1;
  return globe;
}
