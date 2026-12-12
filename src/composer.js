import * as THREE from 'three'
import { reflections } from './reflection.js'

const fullscreen = /* glsl */ `
  varying vec2 st;
  void main() {
    st=uv;
    gl_Position=vec4(position.xy,0.,1.);
  }
`

// Short-range screen-space occlusion grounds railings, ledges and tree roots.
// View-space reconstruction keeps the radius in metres as the viewer moves.
const occlusion = /* glsl */ `
  uniform sampler2D uDepth;
  uniform vec2 lens, clip, size;
  varying vec2 st;
  vec3 reconstruct(vec2 uv) {
    float z=texture2D(uDepth,uv).r;
    float d=clip.x*clip.y/(clip.y-z*(clip.y-clip.x));
    return vec3((2.*uv-1.)*lens,-1.)*d;
  }
  void main(){
    vec3 p=reconstruct(st);
    vec3 n=normalize(cross(dFdx(p),dFdy(p)));
    if(p.z < -105.) {
      gl_FragColor=vec4(1.);
      return;
    }
    float occ=0.;
    float d=-p.z;
    float r=clamp(.24+d*.019,.24,1.08);
    vec2 scale=.5*r/(d*lens);
    float phase=fract(dot(floor(st*size),vec2(.5,.75)))*6.283;
    vec2 stepDir=vec2(cos(phase),sin(phase));
    const mat2 rotor=mat2(-.73737,.67549,-.67549,-.73737);
    for(int i=1;i<=12;i++){
      float k=float(i)/12.;
      vec2 uv=st+stepDir*scale*(.065+.935*k*k);
      vec3 delta=reconstruct(uv)-p;
      float rr=dot(delta,delta);
      float side=max(.0,dot(n,delta)*inversesqrt(rr+.00003)-.09);
      occ+=side*max(0.,1.-rr/(r*r));
      stepDir=rotor*stepDir;
    }
    float ao=clamp(1.-occ*.144,.53,1.);
    gl_FragColor=vec4(vec3(ao),1.);
  }
`
const combine = /* glsl */ `
  uniform sampler2D colorMap, depthMap, ambience, clouds;

  varying vec2 st;
  void main(){
    vec4 surface=texture2D(colorMap,st);
    vec3 c=surface.rgb;
    float ao=texture2D(ambience,st).r;
    c*=vec3(ao,ao,mix(ao,1.,.12));
    // Multisampled alpha measures coverage, including fine tree silhouettes.
    if(surface.a<1.) c+=texture2D(clouds,st).rgb*(1.-surface.a);
    gl_FragDepth=texture2D(depthMap,st).r;
    gl_FragColor=vec4(c,1.);
  }
`

function pass(shader, uniforms, depth = false) {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      uniforms,
      vertexShader: fullscreen,
      fragmentShader: shader,
      depthTest: depth,
      depthWrite: depth,
      depthFunc: THREE.AlwaysDepth,
    }),
  )
  mesh.frustumCulled = false
  return mesh
}

/**
 * Static surfaces are cached only while the camera and sun stay put. Replay their
 * exact depth along with colour so moving gulls, leaves and waves can be occluded.
 */
export function composer(renderer, camera, world) {
  const reflect = reflections(renderer, camera, world)
  const depth = new THREE.DepthTexture(1, 1)
  const base = new THREE.WebGLRenderTarget(1, 1, {
    depthTexture: depth,
    samples: Math.min(4, renderer.capabilities.maxSamples),
  })
  const clouds = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false })
  const ao = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false, format: THREE.RedFormat })
  // Switching the drawing buffer size on every camera move stalls the GPU and
  // disrupts screenshots. A small unsampled target is cheaper on slow devices.
  const quick = new THREE.WebGLRenderTarget(1, 1)
  const present = pass(
    `
    varying vec2 st;
    uniform sampler2D frame;
    void main() { gl_FragColor=texture2D(frame,st); }
  `,
    { frame: { value: quick.texture } },
  )
  const size = new THREE.Vector2(),
    lens = new THREE.Vector2()
  const occlude = pass(occlusion, {
    uDepth: { value: depth },
    lens: { value: lens },
    clip: { value: [camera.near, camera.far] },
    size: { value: size },
  })
  const copy = pass(
    combine,
    {
      clouds: { value: clouds.texture },
      colorMap: { value: base.texture },
      depthMap: { value: depth },
      ambience: { value: ao.texture },
    },
    true,
  )
  const screen = new THREE.Camera()
  const gl = renderer.getContext()
  // Non-blocking fences keep input live while the graphics driver is busy.
  // Never enqueue a whole string of old views on a slower device.
  const queue = []
  renderer.domElement.addEventListener('webglcontextlost', () => {
    queue.length = 0
  })
  function canDraw(initial = false) {
    if (gl.isContextLost()) return false
    while (queue.length) {
      const status = gl.clientWaitSync(queue[0], 0, 0)
      if (status === gl.TIMEOUT_EXPIRED) break
      gl.deleteSync(queue.shift())
    }
    return queue.length < (initial || slow ? 1 : 2)
  }
  let dirty = true,
    lastRevision = -1,
    lastMovement = 0,
    frames = 0
  let fullScale = 1,
    moving = false,
    slow = false,
    interval = 0
  function resize() {
    camera.aspect = innerWidth / innerHeight
    camera.fov = Math.min(94, Math.max(54, THREE.MathUtils.radToDeg(2 * Math.atan(0.512 / camera.aspect))))
    camera.updateProjectionMatrix()
    const slope = Math.tan(THREE.MathUtils.degToRad(camera.fov) * 0.5)
    lens.set(slope * camera.aspect, slope)
    fullScale = Math.min(1.75, devicePixelRatio, Math.sqrt(2760000 / (innerWidth * innerHeight)))
    renderer.setPixelRatio(fullScale)
    renderer.setSize(innerWidth, innerHeight, false)
    const dim = renderer.getDrawingBufferSize(new THREE.Vector2())
    base.setSize(dim.x, dim.y)
    clouds.setSize(dim.x, dim.y)
    const scale = Math.min(1, Math.sqrt(334000 / (dim.x * dim.y)))
    quick.setSize(Math.ceil(dim.x * scale), Math.ceil(dim.y * scale))
    size.set(Math.ceil(dim.x * 0.62), Math.ceil(dim.y * 0.62))
    ao.setSize(size.x, size.y)
    moving = false
    dirty = true
  }
  resize()
  window.addEventListener('resize', resize)
  let lastSky = -Infinity
  function paintSky() {
    // At roughly one pixel per second the clouds move much more slowly
    // than the waves. Retain their full-resolution colour between updates.
    renderer.setRenderTarget(clouds)
    renderer.render(world.sky, camera)
    renderer.setRenderTarget(null)
    lastSky = world.light.values.uTime.value
  }
  function bake() {
    const alpha = renderer.getClearAlpha()
    renderer.setClearAlpha(0)
    renderer.setRenderTarget(base)
    renderer.render(world.static, camera)
    renderer.setClearAlpha(alpha)
    renderer.setRenderTarget(ao)
    renderer.render(occlude, screen)
    renderer.setRenderTarget(null)
    dirty = false
    lastRevision = world.revision
  }
  function draw(changed, now, dt, full = false, freeze = false) {
    // When a dialog covers the view or reduced motion is enabled, keep the
    // last presented image until something actually invalidates it.
    if (freeze && !changed && !dirty && !moving && lastRevision === world.revision && !full) return
    if (dt > 0) {
      frames++
      if (frames > 3) interval = interval * 0.81 + Math.min(dt, 0.25) * 0.19
      if (interval > 0.05 || (dt > 0.09 && frames <= 4)) slow = true
      if (frames > 30 && interval < 0.023) slow = false
    }
    if (changed) lastMovement = now
    const motion = slow && !full && (changed || now - lastMovement < 128)
    if (motion !== moving) {
      moving = motion
      dirty = true
    }
    if (moving || changed || dirty || lastRevision !== world.revision) {
      reflect.paint(moving)
      world.detail(!moving, camera.position)
    }
    reflect.boats()
    if (moving) {
      renderer.setRenderTarget(quick)
      renderer.render(world.scene, camera)
    } else {
      if (changed || dirty || lastRevision !== world.revision) {
        bake()
        paintSky()
      } else if (Math.abs(world.light.values.uTime.value - lastSky) >= 0.42) paintSky()
      renderer.render(copy, screen)
    }
    renderer.autoClear = false
    renderer.render(world.dynamic, camera)
    renderer.autoClear = true
    if (moving) {
      renderer.setRenderTarget(null)
      renderer.render(present, screen)
    }
    const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
    if (fence) {
      queue.push(fence)
      gl.flush()
    }
  }
  return { draw, resize, canDraw }
}
