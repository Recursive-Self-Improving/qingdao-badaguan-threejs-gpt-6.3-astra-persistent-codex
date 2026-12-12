import * as THREE from 'three'
import { Builder, TAU, randomSeed, rgb, shade, clamp } from './geometry.js'
import { shorebirds } from './shorebirds.js'
import { seaLevel, edge } from './plan.js'

// The hull and both sails are modelled in local boat coordinates. A slightly
// billowing sail catches a different amount of light along each horizontal seam.
function sailboat(world, x, z, scale, heading, stripe) {
  const boat = new THREE.Group()
  boat.scale.setScalar(scale)
  const b = new Builder({ ...world, static: boat }, '帆船')
  const c = 0xfff9df,
    wood = 0xb98258,
    blue = 0x304b58
  const rows = [
    [-3.4, 0.74, 0.87],
    [-1.6, 1.08, 0.76],
    [0.5, 1.1, 0.77],
    [2.43, 0.68, 0.85],
    [3.93, 0.03, 1.08],
  ]
  for (let i = 1; i < rows.length; i++) {
    const [xa, wa, ya] = rows[i - 1],
      [xb, wb, yb] = rows[i]
    b.face('far', wood, [
      [xa, ya, wa],
      [xb, yb, wb],
      [xb, yb, -wb],
      [xa, ya, -wa],
    ])
    for (const s of [-1, 1]) {
      const qa = [xa, ya, s * wa],
        qb = [xb, yb, s * wb],
        ra = [xa * 0.96, 0.24, s * wa * 0.78],
        rb = [xb * 0.96, 0.24, s * wb * 0.78]
      b.face('far', c, [ra, rb, qb, qa], undefined, [0, 0.57, 0.67])
      b.face('far', blue, [[xa * 0.85, -0.37, s * wa * 0.52], [xb * 0.85, -0.37, s * wb * 0.52], rb, ra])
      b.rod('far', blue, qa, qb, 0.045, 0.045, 4)
    }
  }
  b.box('far', c, -0.33, 1.12, 0, 2.77, 0.62, 1.62)
  b.box('far', 0x1e3b4b, -0.33, 1.25, 0, 2.49, 0.18, 1.67)
  b.rod('far', 0x675955, [0.22, 1.1, 0], [0.22, 10.43, 0], 0.067, 0.035)
  b.rod('far', wood, [-3.5, 1.89, 0], [0.22, 1.81, 0], 0.053)
  b.rod('far', blue, [0.22, 9.43, 0], [3.81, 1.09, 0], 0.016)
  b.face('far', stripe, [
    [0.23, 10.38, 0.01],
    [-0.82, 10.18, 0.01],
    [0.23, 9.93, 0.01],
  ])
  for (const s of [-1, 1]) {
    const row = (t, k) => {
      const h = s > 0 ? 7.59 : 8.33
      const w = s > 0 ? 3.06 : 3.64
      return [
        0.23 + s * (0.097 + w * (1 - t) * k),
        1.95 + t * h + k * (1 - t) * (s > 0 ? -0.47 : 0.25),
        Math.sin(k * 3.1) * (1 - t) * 0.62,
      ]
    }
    for (let i = 0; i < 18; i++)
      for (let j = 0; j < 4; j++) {
        const y = i / 18,
          u = j / 4
        const tint = i === 1 || (s === -1 && i === 3) ? stripe : i === 4 ? 0xf9d889 : c
        b.face(
          'far',
          shade(tint, 1.09 + (j - 2) * 0.044),
          [row(y, u), row(y, u + 0.25), row(y + 1 / 18, u + 0.25), row(y + 1 / 18, u)],
          undefined,
          [0.08, 0.65, 0.82],
        )
      }
  }
  b.finish()
  world.boats.add(boat)
  return (t) => {
    const a = t * 0.89 + z * 1.25
    boat.position.set(
      x + Math.cos(a * 0.07) * 1.17,
      seaLevel + 0.072 * Math.sin(a),
      z + Math.sin(a * 0.07) * 2.1,
    )
    boat.rotation.set(Math.sin(a) * 0.026, heading + 0.079 * Math.cos(a * 0.13), Math.cos(a * 1.39) * 0.043)
  }
}

function gulls(world) {
  const r = randomSeed(819)
  const flock = new THREE.Group()
  const wing = new THREE.BufferGeometry()
  const pts = [],
    colors = [],
    indices = []
  // X is along the wingspan. The tail trails along +Z.
  for (const s of [-1, 1]) {
    const sections = [
      [0, -0.093, 0.12, 0],
      [0.27, -0.157, 0.112, 0.09],
      [0.54, -0.163, 0.041, 0.108],
      [0.71, -0.096, 0.051, 0.041],
      [0.98, 0.139, 0.149, -0.048],
    ]
    for (let i = 0; i < sections.length; i++) {
      const [x, a, b, h] = sections[i]
      const k = pts.length / 3
      pts.push(x * s, h, a, x * s, h - 0.017, b)
      const c = rgb(i < 3 ? 0xeaf0f3 : i === 3 ? 0x9ca6af : 0x152436)
      colors.push(...c, ...c)
      if (i) indices.push(k - 2, k - 1, k, k, k - 1, k + 1)
    }
  }
  wing.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3))
  wing.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  wing.setIndex(indices)
  const surface = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { ...world.light.values },
    vertexShader: `
      attribute vec3 color;
      uniform float uTime;
      varying vec3 vTint;
      void main(){
        float phase=uTime*5.7+modelMatrix[3].z*.34;
        float spread=abs(position.x);
        float flap=sin(phase)*smoothstep(.06,.68,sin(phase*.154+modelMatrix[3].y));
        vec3 p=position;
        p.y+=spread*(.53*flap-.061)-pow(spread,2.)*.13*cos(phase);
        p.x*=1.-abs(flap)*.124;
        vTint=color*(.54+.14*flap);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }
    `,
    fragmentShader: `
      varying vec3 vTint;
      uniform float uNight;
      void main(){gl_FragColor=vec4(vTint*(1.-uNight*.81),1.);}
    `,
  })
  const bodyGeo = new THREE.SphereGeometry(1, 8, 6)
  const bodyMat = new THREE.MeshBasicMaterial({ color: 0xe6e1d6 })
  const beakGeo = new THREE.ConeGeometry(0.035, 0.14, 5)
  const beakMat = new THREE.MeshBasicMaterial({ color: 0xe1a049 })
  const birds = []
  for (let i = 0; i < 16; i++) {
    const group = new THREE.Group()
    const body = new THREE.Mesh(bodyGeo, bodyMat)
    body.scale.set(0.088, 0.095, 0.34)
    body.position.y = -0.018
    const head = new THREE.Mesh(bodyGeo, bodyMat)
    head.scale.set(0.082, 0.08, 0.096)
    head.position.set(0, 0.026, -0.278)
    const beak = new THREE.Mesh(beakGeo, beakMat)
    beak.rotation.x = -Math.PI * 0.5
    beak.position.set(0, 0.016, -0.41)
    const tail = new THREE.Mesh(bodyGeo, bodyMat)
    tail.position.set(0, 0.016, 0.312)
    tail.scale.set(0.109, 0.022, 0.184)
    group.add(new THREE.Mesh(wing, surface), body, head, tail, beak)
    group.scale.setScalar(r(0.92, 1.32))
    flock.add(group)
    birds.push({
      group,
      base: i < 5 ? 0 : i < 10 ? 1 : 2,
      phase: i < 5 ? 3.3 + i * 0.29 : r(0, TAU),
      rx: r(9.4, 16),
      rz: r(12, 21),
      y: r(7.83, 16.3),
      speed: r(0.106, 0.182),
    })
  }
  world.dynamic.add(flock)
  return (t) => {
    flock.visible = world.light.values.uNight.value < 0.5
    for (const { group, base, phase, rx, rz, y, speed } of birds) {
      const theta = t * speed + phase
      const x = [21, 40, 32][base] + Math.sin(theta) * rx
      const z = [-19, 25, 82][base] + Math.cos(theta) * rz
      group.position.set(x, y + Math.sin(t * 0.56 + phase) * 1.48, z)
      group.rotation.set(
        Math.cos(t * 0.56 + phase) * 0.1,
        Math.atan2(-rx * Math.cos(theta), rz * Math.sin(theta)),
        Math.sin(theta * 0.87) * 0.41 + 0.24,
        'YXZ',
      )
    }
  }
}

function fallingLeaves(world) {
  const r = randomSeed(10744)
  const geo = new THREE.InstancedBufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3))
  geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2))
  geo.setIndex([0, 1, 2, 0, 2, 3])
  const where = [],
    data = [],
    color = []
  for (let i = 0; i < 307; i++) {
    const z = i < 89 ? r(-16, 49) : i < 260 ? r(39, 49) : r(-24, 91)
    const x = i < 89 ? edge(z) - r(1, 9) : i < 260 ? r(-84, -10) : -38 + r(-6, 6)
    where.push(x, r(5.5, 11.24), z)
    data.push(r(), r(0.041, 0.089), r(0.047, 0.105), r(-1, 1))
    color.push(...rgb([0xffbf22, 0xe89027, 0xffaf21, 0xc45c27, 0xffdb4d][i % 5]))
  }
  geo.setAttribute('where', new THREE.InstancedBufferAttribute(new Float32Array(where), 3))
  geo.setAttribute('data', new THREE.InstancedBufferAttribute(new Float32Array(data), 4))
  geo.setAttribute('tint', new THREE.InstancedBufferAttribute(new Float32Array(color), 3))
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...world.light.values, uLeaf: { value: world.textures.litter } },
    side: THREE.DoubleSide,
    vertexShader: `
      uniform float uTime;
      attribute vec3 where, tint;
      attribute vec4 data;
      varying vec2 vUV;
      varying vec3 vTint;
      void main(){
        float t=fract(data.x+uTime*data.z);
        float s=uTime*(1.63+data.w)+data.x*33.;
        vec3 center=where+vec3(.62*sin(s)+t*3.,-t*where.y,.46*cos(s*1.5)+t*data.w*2.);
        float d=distance(center,cameraPosition);
        vec3 a=vec3(cos(s),sin(s),cos(3.*s));
        vec3 b=vec3(-sin(s),cos(s),sin(3.*s));
        vec3 p=center+(a*position.x+b*position.y)*data.y*
          smoothstep(.47,1.62,d)*(1.-smoothstep(27.,49.,d))*smoothstep(0.,.04,1.-t);
        vUV=uv;
        vTint=tint*(.94+.16*sin(s));
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }
    `,
    fragmentShader: `
      varying vec2 vUV;
      varying vec3 vTint;
      uniform sampler2D uLeaf;
      uniform float uNight;
      void main(){
        vec4 leaf=texture2D(uLeaf,vUV);
        if(leaf.a<.32)discard;
        gl_FragColor=vec4(vTint*(1.-uNight*.76)*leaf.rgb/leaf.a,1.);
      }
    `,
  })
  const leaves = new THREE.Mesh(geo, mat)
  leaves.name = '飄落的銀杏'
  leaves.frustumCulled = false
  world.dynamic.add(leaves)
}

function walkingMarker(world) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const mat = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0.8,
    color: 0xfff7ce,
    depthWrite: false,
    side: THREE.DoubleSide,
  })
  const circle = new THREE.Mesh(new THREE.RingGeometry(0.19, 0.227, 40), mat)
  circle.rotation.x = -Math.PI / 2
  circle.visible = false
  world.dynamic.add(circle)
  let begin = 0
  world.mark = (x, y, z) => {
    circle.position.set(x, y + 0.046, z)
    begin = performance.now()
    circle.visible = !reduced.matches
  }
  return () => {
    if (reduced.matches) circle.visible = false
    if (circle.visible) {
      const t = clamp((performance.now() - begin) / 1000)
      circle.scale.setScalar(0.52 + t * 1.48)
      mat.opacity = 1 - t * t
      if (t >= 1) circle.visible = false
    }
  }
}

export function coastline(world) {
  world.boats = new THREE.Group()
  world.dynamic.add(world.boats)
  const updates = [
    sailboat(world, 44, -77, 1.02, 0.42, 0xc35333),
    sailboat(world, 91, -150, 1.03, -0.19, 0x345778),
    sailboat(world, 88, 29, 1.18, 1.11, 0x214461),
    sailboat(world, 69, 126, 1.17, 2.49, 0xc5613e),
    sailboat(world, 111, 118, 0.92, 1.1, 0xc8ab54),
    gulls(world),
    shorebirds(world),
    walkingMarker(world),
  ]
  fallingLeaves(world)
  return (t, viewer) => {
    for (const update of updates) update(t, viewer)
  }
}

export function lanterns(world) {
  const size = 1024
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = 'black'
  ctx.fillRect(0, 0, size, size)
  const centers = [],
    radii = []
  for (const light of world.lights) {
    const [x, , z] = light.p
    const u = (x + 128) * 4,
      v = (z + 128) * 4
    const r = light.r * 10
    const gradient = ctx.createRadialGradient(u, v, 0, u, v, r)
    gradient.addColorStop(0, 'rgba(255,255,255,.86)')
    gradient.addColorStop(0.34, 'rgba(255,255,255,.43)')
    gradient.addColorStop(0.66, 'rgba(255,255,255,.105)')
    gradient.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = gradient
    ctx.fillRect(u - r, v - r, r * 2, r * 2)
    centers.push(...light.p)
    radii.push(light.r)
  }
  world.light.values.uPools.value = new THREE.CanvasTexture(canvas)
  const geo = new THREE.InstancedBufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3))
  geo.setIndex([0, 1, 2, 0, 2, 3])
  geo.setAttribute('center', new THREE.InstancedBufferAttribute(new Float32Array(centers), 3))
  geo.setAttribute('diameter', new THREE.InstancedBufferAttribute(new Float32Array(radii), 1))
  const mat = new THREE.ShaderMaterial({
    uniforms: world.light.values,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    vertexShader: `
      attribute vec3 center;
      attribute float diameter;
      varying vec2 offset;
      varying float strength;
      void main(){
        vec4 p=viewMatrix*vec4(center,1.);
        p.z+=.41;
        p.xy+=position.xy*diameter*.84;
        strength=smoothstep(.15,.83,-p.z)*(1.-smoothstep(53.,124.,-p.z));
        offset=position.xy;
        gl_Position=projectionMatrix*p;
      }
    `,
    fragmentShader: `
      uniform float uGlow;
      varying vec2 offset;
      varying float strength;
      void main() {
        vec2 uv=offset*vec2(1.,.96);
        float r=dot(uv,uv);
        float glow=.6*exp(-r*72.)+.33*exp(-r*14.)+.093*exp(-r*4.6);
        gl_FragColor=vec4(vec3(1.,.605,.244),(.12+uGlow*.87)*glow*strength);
      }
    `,
  })
  const mesh = new THREE.Mesh(geo, mat)
  mesh.frustumCulled = false
  mesh.name = '街燈微光'
  world.dynamic.add(mesh)
}
