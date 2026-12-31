import * as THREE from 'three'

const NOISE = /* glsl */ `
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) {
  float sum = 0.0, amp = 0.5;
  for (int i = 0; i < 4; i++) { sum += amp * noise(p); p = p * 2.03 + 17.1; amp *= 0.5; }
  return sum;
}`

// Full-screen night: blood moon, drifting cloud, ridges fading into mist.
export function makeSky() {
  const material = new THREE.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: { uTime: { value: 0 }, uAspect: { value: 1 }, uPointer: { value: new THREE.Vector2() } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 1.0, 1.0); }',
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      uniform float uTime, uAspect;
      uniform vec2 uPointer;
      ${NOISE}
      void main() {
        vec2 p = vec2((vUv.x - 0.5) * uAspect, vUv.y);
        float side = smoothstep(-0.7, 0.7, p.x);
        vec3 col = mix(vec3(0.015, 0.045, 0.10), vec3(0.09, 0.015, 0.045), side) * (0.55 + 0.9 * (1.0 - vUv.y));

        vec2 cell = floor(p * 170.0);
        float star = step(0.9965, hash(cell)) * smoothstep(0.5, 0.1, length(fract(p * 170.0) - 0.5));
        col += star * smoothstep(0.35, 0.8, vUv.y) * (0.5 + 0.5 * sin(uTime * 2.0 + hash(cell + 3.0) * 40.0));

        vec2 m = p - vec2(0.0, 0.62) - uPointer * 0.012;
        float radius = min(0.31, uAspect * 0.52);
        float d = length(m);
        float disc = smoothstep(radius, radius - 0.003, d);
        // sphere shading, dark seas, bright pitted highlands
        vec2 ball = m / radius;
        float z = sqrt(max(1.0 - dot(ball, ball), 0.0));
        vec2 surface = ball * (1.0 + 0.35 * (1.0 - z));
        float seas = smoothstep(0.38, 0.62, fbm(surface * 2.1 + 5.3));
        float relief = fbm(surface * 9.0 + 2.0) - fbm(surface * 9.0 + vec2(2.06, 2.08));
        vec3 moon = mix(vec3(0.30, 0.045, 0.045), vec3(0.80, 0.27, 0.15), seas);
        moon *= 0.78 + 0.45 * fbm(surface * 22.0) + relief * 2.6;
        moon *= 0.22 + 0.95 * pow(z, 0.55);
        col += vec3(0.75, 0.15, 0.09) * exp(-max(d - radius, 0.0) * 7.0) * 0.42 * (1.0 - disc);
        col = mix(col, moon, disc);

        float cloud = fbm(vec2(p.x * 1.7 + uTime * 0.012, vUv.y * 7.0));
        cloud = smoothstep(0.5, 0.72, cloud) * smoothstep(0.25, 0.45, vUv.y) * smoothstep(1.0, 0.7, vUv.y);
        col = mix(col, mix(vec3(0.05, 0.07, 0.13), vec3(0.20, 0.05, 0.08), side), cloud * 0.8);

        for (int i = 0; i < 4; i++) {
          float k = float(i);
          float x = p.x * (1.5 + k * 0.5) + k * 9.7 + uPointer.x * 0.03 * k;
          float ridge = 0.40 - k * 0.085 + (fbm(vec2(x, k)) - 0.5) * 0.36;
          if (i > 1) { // pine tops on the nearer ridges
            float size = 34.0 - k * 7.0;
            for (int j = 0; j < 2; j++) {
              float px = p.x * size * (1.0 + float(j) * 0.37) + float(j) * 5.3 + uPointer.x * k;
              float tall = 0.35 + 0.65 * hash(vec2(floor(px), k + float(j) * 7.0));
              float rise = (vUv.y - ridge) * size / tall / 1.7;
              float branch = (1.0 - rise) * 0.42 * (0.55 + 0.45 * fract(rise * 6.0 + 0.2));
              if (rise < 1.0 && abs(fract(px) - 0.5) < branch) ridge = max(ridge, vUv.y + 0.004);
            }
          }
          float inside = smoothstep(ridge + 0.002, ridge - 0.002, vUv.y);
          vec3 mist = mix(vec3(0.07, 0.15, 0.25), vec3(0.25, 0.07, 0.10), side) * (1.0 - k * 0.2);
          vec3 rock = mix(vec3(0.03, 0.055, 0.105), vec3(0.09, 0.025, 0.045), side) * (1.0 - k * 0.22);
          float drift = fbm(vec2(p.x * 2.5 - uTime * 0.02 * (k + 1.0), vUv.y * 5.0 + k));
          col = mix(col, mix(rock, mist, smoothstep(0.0, 0.2, ridge - vUv.y) * drift * 1.2), inside);
        }

        col = mix(vec3(0.043, 0.027, 0.078), col, smoothstep(0.0, 0.16, vUv.y));
        col += (hash(gl_FragCoord.xy) - 0.5) / 160.0;
        gl_FragColor = vec4(col, 1.0);
      }`,
  })
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material)
  sky.frustumCulled = false
  sky.renderOrder = -10
  return sky
}

const WATER = /* glsl */ `
  float edge = 0.74 + 0.24 * noise(vec2(q.x * 5.0, s * 9.0)) - 0.1 * abs(sin(q.x * 6.0 + s));
  float flow = v * 4.6 + sin(q.x * 1.7) * 0.7 + fbm(vec2(q.x * 0.9, v * 1.3)) * 3.4;
  float tone = fract(floor(flow) * 0.381 + 0.2);
  vec3 col = tone < 0.35 ? vec3(0.03, 0.13, 0.38) : tone < 0.7 ? vec3(0.07, 0.36, 0.70) : vec3(0.42, 0.78, 0.95);
  float line = min(fract(flow), 1.0 - fract(flow));
  col = mix(vec3(0.01, 0.03, 0.11), col, smoothstep(0.03, 0.03 + fwidth(flow) * 1.5, line));
  float foam = abs(v) - (edge - 0.07 - 0.26 * noise(vec2(q.x * 8.0, s * 3.0 + 5.0)));
  col = mix(col, vec3(0.01, 0.03, 0.11), smoothstep(-0.07, -0.05, foam));
  // rounded body with a wet highlight, and froth inside the foam
  float bump = fbm(vec2(q.x * 3.0, v * 5.0));
  col *= 0.55 + 0.6 * sqrt(max(1.0 - v * v, 0.0)) + 0.5 * (bump - 0.4);
  col += vec3(0.55, 0.8, 0.95) * pow(max(1.0 - abs(v + 0.32 + (bump - 0.5) * 0.5), 0.0), 14.0) * 0.6;
  float froth = 0.72 + 0.4 * fbm(vec2(q.x * 16.0, v * 14.0));
  col = mix(col, vec3(0.86, 0.95, 1.0) * froth, smoothstep(0.0, 0.05, foam));`

const DARK = /* glsl */ `
  float edge = 0.45 + 0.75 * fbm(vec2(q.x * 3.2, s * 6.0 + v));
  float flow = v * 2.2 + fbm(vec2(q.x * 1.6, v * 2.0)) * 3.2;
  float line = min(fract(flow), 1.0 - fract(flow));
  vec3 col = vec3(0.022, 0.004, 0.014);
  col = mix(vec3(0.80, 0.05, 0.07), col, smoothstep(0.02, 0.11, line));
  col += vec3(0.16, 0.05, 0.07) * pow(max(1.0 - abs(v + 0.3), 0.0), 5.0) * fbm(vec2(q.x * 7.0, v * 9.0));
  float rim = smoothstep(edge - 0.20, edge, abs(v));
  col = mix(col, vec3(0.95, 0.10, 0.07), rim);
  col = mix(col, vec3(1.0, 0.72, 0.45), smoothstep(edge - 0.05, edge, abs(v)));`

const ribbonMaterial = (body, speed, stretch) =>
  new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    alphaToCoverage: true,
    uniforms: { uTime: { value: 0 }, uStretch: { value: stretch }, uSpeed: { value: speed } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      uniform float uTime, uStretch, uSpeed;
      ${NOISE}
      void main() {
        float v = vUv.y * 2.0 - 1.0;
        float s = sign(v);
        vec2 q = vec2(vUv.x * uStretch - uTime * uSpeed, v);
        ${body}
        float gap = edge - abs(v);
        float alpha = clamp(gap / max(fwidth(gap), 0.0001) + 0.5, 0.0, 1.0);
        if (alpha < 0.05) discard;
        gl_FragColor = vec4(col, alpha);
      }`,
  })

// A strip along a curve. "across" gives the width direction; both ends taper.
function ribbon(pointAt, across, width, material, steps = 220) {
  const positions = []
  const uvs = []
  const index = []
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps
    const p = pointAt(t)
    const tangent = pointAt(Math.min(t + 0.002, 1)).sub(pointAt(Math.max(t - 0.002, 0))).normalize()
    const side = across(tangent)
    side.addScaledVector(tangent, -side.dot(tangent)).normalize()
    const half = (width / 2) * Math.sin(Math.PI * t ** 0.75) ** 0.7
    for (const sign of [-1, 1]) {
      const edge = p.clone().addScaledVector(side, sign * half)
      positions.push(edge.x, edge.y, edge.z)
      uvs.push(t, (sign + 1) / 2)
    }
    if (i < steps) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2)
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  geometry.setIndex(index)
  const mesh = new THREE.Mesh(geometry, material)
  mesh.frustumCulled = false
  return mesh
}

const material = (kind, stretch) => (kind === 'water' ? ribbonMaterial(WATER, 1.5, stretch) : ribbonMaterial(DARK, 1.1, stretch))

// Coils around the local y axis.
export function coil(kind, { radius, from, to, turns, width, phase = 0 }) {
  const pointAt = (t) => {
    const angle = phase + t * turns * Math.PI * 2
    const r = radius * (0.75 + 0.5 * t)
    return new THREE.Vector3(Math.cos(angle) * r, from + (to - from) * t, Math.sin(angle) * r)
  }
  return ribbon(pointAt, () => new THREE.Vector3(0, 1, 0), width, material(kind, 9))
}

// Sweeps across the screen, always facing the camera.
export function sweep(kind, points, width) {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, y]) => new THREE.Vector3(x, y, 0)))
  return ribbon((t) => curve.getPoint(t), (tangent) => new THREE.Vector3(-tangent.y, tangent.x, 0), width, material(kind, 11))
}

export function spray(color, count, spread) {
  const positions = Array.from({ length: count * 3 }, () => (Math.random() + Math.random() - 1) * spread)
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 32
  const ctx = canvas.getContext('2d')
  const glow = ctx.createRadialGradient(16, 16, 0, 16, 16, 16)
  glow.addColorStop(0, '#fff')
  glow.addColorStop(0.35, '#ffffffaa')
  glow.addColorStop(1, '#ffffff00')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, 32, 32)
  return new THREE.Points(
    geometry,
    new THREE.PointsMaterial({ color, size: 0.08, map: new THREE.CanvasTexture(canvas), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })
  )
}

// Paints each slash once into an image, exposed to CSS as --water-slash / --dark-slash.
export function publishSlashes() {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true })
  renderer.setPixelRatio(1)
  renderer.setSize(1800, 200)
  const camera = new THREE.OrthographicCamera(-9, 9, 1, -1, 0, 10)
  camera.position.z = 5
  for (const [kind, name] of [['water', '--water-slash'], ['dark', '--dark-slash']]) {
    const mesh = sweep(kind, [[-8.9, -0.35], [-4, 0.2], [0, -0.1], [4, 0.15], [8.9, -0.3]], 1.25)
    mesh.material.alphaToCoverage = false
    mesh.material.transparent = true
    mesh.material.uniforms.uStretch.value = 14
    const scene = new THREE.Scene()
    scene.add(mesh)
    renderer.render(scene, camera)
    document.documentElement.style.setProperty(name, `url(${renderer.domElement.toDataURL()})`)
    mesh.geometry.dispose()
    mesh.material.dispose()
  }
  renderer.dispose()
  renderer.forceContextLoss()
}
