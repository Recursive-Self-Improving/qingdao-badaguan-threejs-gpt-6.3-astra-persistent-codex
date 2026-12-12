import * as THREE from 'three'
import { rgb } from './geometry.js'

export const presets = [
  {
    title: '清晨',
    time: '07:10',
    sun: [0.49, 0.38, -0.88],
    direct: [0.65, 0.55, 0.44],
    diffuse: [0.56, 0.63, 0.74],
    fog: 0xd9e4ed,
    mist: 0.0051,
    zenith: 0x5ca4cb,
    horizon: 0xffe6c8,
    cloud: 0xffeddc,
    ocean: 0x33809c,
    foam: 0xe6f7f5,
    glow: 0.16,
    warmth: 0.28,
  },
  {
    title: '午後',
    time: '15:30',
    sun: [0.704, 0.64, 0.887],
    direct: [0.82, 0.7, 0.53],
    diffuse: [0.6, 0.66, 0.77],
    fog: 0xb6d5e0,
    mist: 0.00355,
    zenith: 0x287fba,
    horizon: 0xfceac9,
    cloud: 0xfff9eb,
    ocean: 0x156c87,
    foam: 0xd6f6f7,
    glow: 0.07,
    warmth: 0,
  },
  {
    title: '黃昏',
    time: '17:05',
    sun: [0.55, 0.192, 0.924],
    direct: [0.99, 0.53, 0.27],
    diffuse: [0.52, 0.51, 0.66],
    fog: 0xf2bb9a,
    mist: 0.0044,
    zenith: 0x626da2,
    horizon: 0xffb166,
    cloud: 0xffcc98,
    ocean: 0x4a6582,
    foam: 0xffdec5,
    glow: 0.84,
    warmth: 1,
  },
  {
    title: '入夜',
    time: '18:40',
    sun: [0.53, 0.61, -0.58],
    direct: [0.16, 0.19, 0.28],
    diffuse: [0.25, 0.33, 0.51],
    fog: 0x364973,
    mist: 0.0038,
    zenith: 0x0b1638,
    horizon: 0x724d6e,
    cloud: 0x515e85,
    ocean: 0x0b2947,
    foam: 0x839dbe,
    glow: 1,
    warmth: 0,
  },
]

const uniform = (value) => ({ value })
export function atmosphere() {
  const values = {
    uTime: uniform(0),
    uSun: uniform(new THREE.Vector3()),
    uShadow: uniform(null),
    uShadowMatrix: uniform(new THREE.Matrix4()),
    uPixel: uniform(1 / 3072),
    uNight: uniform(0),
    uMirrorPass: uniform(0),
    uPools: uniform(null),
  }
  for (const field of [
    'direct',
    'diffuse',
    'fog',
    'mist',
    'zenith',
    'horizon',
    'cloud',
    'ocean',
    'foam',
    'glow',
    'warmth',
  ])
    values['u' + field[0].toUpperCase() + field.slice(1)] = uniform(null)
  function apply(index) {
    const p = presets[index]
    for (const [key, obj] of Object.entries(values)) {
      const field = key[1].toLowerCase() + key.slice(2)
      if (field === 'sun') obj.value.set(...p.sun).normalize()
      else if (field === 'night') obj.value = index === 3 ? 1 : 0
      else if (field in p) obj.value = ['mist', 'glow', 'warmth'].includes(field) ? p[field] : rgb(p[field])
    }
  }
  apply(1)
  return { values, apply }
}

export const shared = /* glsl */ `
  uniform vec3 uSun, uFog, uDirect, uDiffuse, uZenith, uHorizon, uCloud;
  uniform float uTime, uMist, uGlow, uWarmth, uNight;
  float haze(float d) {
    return 1. - exp(-max(0.,d-7.)*uMist);
  }
  vec3 air(vec3 ray) {
    float sun = max(0.,dot(uSun,ray));
    return mix(uFog, uHorizon, .47*pow(sun,5.));
  }
  // Gentle highlight roll-off with a warm shoulder on the brightest surfaces.
  vec3 film(vec3 value) {
    vec3 h=max(vec3(0.),value-.85);
    return min(value,vec3(.85))+.15*h/(.15+h);
  }
`
const vertex = /* glsl */ `
  attribute vec3 color;
  uniform mat4 uShadowMatrix;
  uniform float uTime;
  varying vec2 vUV;
  varying vec3 vNormal, vPosition, vColor, vShadow;
  void main() {
    vec4 p=modelMatrix*vec4(position,1.);
    vec3 n=mat3(modelMatrix)*normal;
    #ifdef WIND
      p.x+=sin(uTime*1.52+p.z*.72+p.y*.46)*.045*uv.y;
      p.z+=cos(uTime*.9+p.x*.9)*.026*uv.y;
    #endif
    vNormal=n;
    vPosition=p.xyz;
    vShadow=(uShadowMatrix*vec4(p.xyz+n*.033,1.)).xyz*.5+.5;
    vColor=color;
    vUV=uv;
    gl_Position=projectionMatrix*viewMatrix*p;
  }
`

const fragment = /* glsl */ `
  ${shared}
  uniform highp sampler2DShadow uShadow;
  uniform float uPixel, uMirrorPass;
  uniform sampler2D uMap, uPools;
  uniform sampler2D uNormalMap;
  uniform vec3 uGain;
  uniform vec2 uScale;
  varying vec2 vUV;
  varying vec3 vNormal, vPosition, vColor, vShadow;

  float sunLight() {
    if (max(abs(vShadow.x-.5),abs(vShadow.y-.5))>.498) return 1.;
    vec3 p=vShadow-vec3(0.,0.,.000145);
    #ifdef FOLIAGE
      return texture(uShadow,p);
    #else
      vec3 a=vec3(.81,.34,0.)*uPixel;
      vec3 b=vec3(-a.y,a.x,0.);
      return .25*(texture(uShadow,p+a)+texture(uShadow,p-a)+texture(uShadow,p+b)+texture(uShadow,p-b));
    #endif
  }

  #ifdef NORMAL_MAP
  vec3 surface(vec3 n,vec2 texCoord) {
    vec3 u=dFdx(vPosition),v=dFdy(vPosition);
    vec2 a=dFdx(texCoord), b=dFdy(texCoord);
    vec3 dx=cross(v,n);
    vec3 dy=cross(n,u);
    vec3 t=dx*a.x+dy*b.x, k=dx*a.y+dy*b.y;
    float inv=.72*inversesqrt(max(max(dot(t,t),dot(k,k)),.00000000001));
    vec3 m=texture2D(uNormalMap,texCoord).xyz*2.-1.;
    return normalize(n*max(.35,m.z)+(t*m.x+k*m.y)*inv);
  }
  #endif

  void main() {
    vec3 eye=vPosition-cameraPosition;
    float d=length(eye);
    vec3 ray=eye/max(d,.0001);
    vec3 n=normalize(vNormal);
    vec3 albedo=vColor;
    #ifdef TEXTURE
      vec2 st=vUV*uScale;
      vec4 texel=texture2D(uMap,st);
      #ifdef CUTOUT
        if(texel.a<.46) discard;
        texel.rgb/=texel.a;
      #endif
      albedo*=texel.rgb*uGain;
    #endif
    #ifdef PLASTER
      vec2 uv=vec2(vPosition.x+vPosition.z,vPosition.y);
      float grain=texture2D(uMap,uv*.113).r;
      float age=texture2D(uMap,uv*.0043).b*.086+texture2D(uMap,uv*.0187).r*.07;
      float damp=smoothstep(1.35,1.93,vPosition.y+age*2.);
      albedo*=vec3(.817+grain*.14+age)*(.84+.16*damp);
    #endif
    #ifdef NORMAL_MAP
      n=surface(n,st);
    #endif
    float light=sunLight();
    float facing=dot(n,uSun);
    float hemi=n.y*.185+.805;
    vec3 c;
    #if defined(FOLIAGE)
      // Broad, outward-facing canopy normals and transmitted light on backlit leaves.
      float scatter=.68+.34*facing+.17*max(0.,dot(ray,uSun));
      c=albedo*(uDiffuse*(1.02+.13*n.y)+uDirect*scatter*(.49+.72*light));
    #else
      vec3 ambient=uDiffuse*hemi+vec3(.046,.025,.009)*(1.-n.y)*(1.-uNight);
      c=albedo*(ambient+uDirect*max(0.,facing)*light);
    #endif
    #ifdef STONE
      float spec=pow(max(0.,dot(reflect(ray,n),uSun)),25.);
      c+=uDirect*light*(.14*spec+.038*pow(1.-abs(dot(n,ray)),4.));
    #endif
    #ifdef WATERLINE
      c*=.56+.44*smoothstep(-2.91,-2.14,vPosition.y);
    #endif
    #ifdef SAND
      // The shallow film left by the last wave picks up the colour of the sky.
      float wrack=sin(vPosition.z*1.2)*.018+sin(vPosition.z*.42)*.024+(texel.b-.43)*.052;
      float wet=1.-smoothstep(-2.79,-2.60,vPosition.y+wrack);
      float fresnel=pow(1.-clamp(-ray.y,0.,1.),2.);
      float lobe=pow(max(0.,dot(uSun,reflect(ray,n))),45.);
      vec3 sheen=mix(uHorizon,uZenith,smoothstep(-.04,.6,-ray.y));
      c=mix(c,sheen,wet*fresnel*(.28+texel.g*.32));
      c+=uDirect*lobe*wet*(.66+texel.r);
    #endif
    #ifdef GLASS
      vec3 reflected=reflect(ray,n);
      float fres=pow(1.-abs(dot(ray,n)),2.);
      float stripe=sin(vPosition.y*30.)*.012;
      vec3 sky=mix(uHorizon,uZenith,smoothstep(-.36,.74,reflected.y));
      float curtains=smoothstep(.03,.94,.5+.5*cos(vPosition.x*16.+vPosition.z*15.));
      vec3 day=sky*(.39+.36*reflected.y+.18*fres)+albedo*.33+stripe;
      vec3 lit=vec3(1.,.62,.29)*(.63+.44*curtains)*(.65+.45*albedo.b);
      c=mix(day,lit,uGlow*clamp(albedo.r*3.,.05,1.))+.09*light*uDirect;
    #endif
    #ifdef LAMP
      float core=1.-abs((vUV.y-.055)*3.15);
      vec3 bulb=vec3(1.,.79,.44)*(.76+.31*core);
      c=mix(c*.58+bulb*.45,bulb*(1.3+.44*uGlow),.31+.69*uGlow);
    #endif
    #ifdef PATINA
      float fres=pow(1.-clamp(abs(dot(n,ray)),.0,1.),3.);
      c+=uCloud*(.13*fres+.11*max(0.,n.y)+.018);
      c+=vec3(.22,.17,.12)*pow(max(0.,dot(uSun,reflect(ray,n))),16.);
    #endif
    #ifndef FAR
      if(uGlow>.23 && vPosition.y<5.2) {
        vec2 uv=vec2(vPosition.x+128.,128.-vPosition.z)/256.;
        float pool=texture2D(uPools,uv).r;
        c+=(albedo+.12)*vec3(1.,.63,.24)*pool*uGlow*(1.-smoothstep(2.6,5.2,vPosition.y));
      }
    #endif
    #ifdef FAR
      c=albedo*(uDiffuse+uDirect*max(0.,facing)*.85);
    #endif
    #ifdef HIGHRISE
      // Rows of recessed glass at a human floor spacing. Attenuate the
      // pattern as its projected size drops below a pixel.
      vec2 cell=vUV/vec2(1.81,3.37);
      vec2 partial=max(fwidth(cell)*.56,vec2(.085));
      vec2 edge=vec2(.34,.302);
      vec2 cover=1.-smoothstep(edge-partial,edge+partial,abs(fract(cell)-.5));
      float windowArea=cover.x*cover.y*(1.-abs(n.y));
      float h=fract(sin(dot(floor(cell),vec2(5.632,17.92))+vColor.r*48.52)*1337.);
      float stripe=step(.83,fract(floor(cell.x)*.265+vColor.g*6.2));
      c*=1.-.14*stripe-.27*windowArea;
      float occupancy=smoothstep(.56,.65,h)*smoothstep(.0,.32,windowArea);
      vec3 warmth=mix(vec3(.74,.87,1.),vec3(1.,.72,.38),smoothstep(.62,.85,h));
      c+=occupancy*windowArea*warmth*uGlow*(.46+.76*uNight);
    #endif
    #ifdef HILL_WINDOW
      float lamp=fract(sin(floor(vPosition.y*.17)+floor(vPosition.x*.05)*5.631)*117.7);
      c+=vec3(1.,.71,.32)*uGlow*smoothstep(.2,.8,lamp);
    #endif
    #ifdef PAINT
      c=albedo*(.48+.52*light)*(1.-uNight*.5);
    #endif
    #ifdef SHORE
      c=mix(c,vec3(.92,.97,.98)*uDiffuse*1.42,.5);
    #endif
    float fog=haze(d);
    #ifdef FAR
      fog=min(.86,fog);
    #endif
    c=mix(film(c),air(ray),fog);
    gl_FragColor=vec4(c,1.);
    #ifdef FAR
      // Avoid reflecting distant layers of atmospheric haze a second time.
      if(uMirrorPass>.5) gl_FragColor*=1.-smoothstep(107.,275.,d);
    #endif
  }
`

const surfaces = {
  solid: [],
  lamp: ['LAMP'],
  plaster: ['PLASTER'],
  patina: ['PATINA'],
  glass: ['GLASS'],
  wall: ['STONE', 'wall', [1 / 2.95, 1 / 2.35], [1.32, 1.24, 1.32]],
  mosaic: ['STONE', 'mosaic', [0.44, 0.44], [1.21, 1.2, 1.18]],
  tile: ['', 'tile', [0.39, 0.36], [1.23, 1.17, 1.2]],
  brick: ['', 'brick', [0.32, 0.32], [1.32, 1.12, 1.06]],
  trim: ['STONE', 'rock', [0.62, 0.62], [3.1, 3.15, 3.25]],
  ledge: ['STONE WATERLINE', 'ledge', [1, 1], [1.69, 1.52, 1.55]],
  reef: ['STONE WATERLINE', 'reef', [1, 1], [1.82, 1.54, 1.49]],
  path: ['STONE', 'path', [0.36, 0.36], [1.8, 1.92, 2.14]],
  grass: ['', 'grass', [0.15, 0.15], [1.11, 1.65, 1.21]],
  granite: ['STONE WATERLINE', 'mosaic', [0.44, 0.44], [1.22, 1.24, 1.27]],
  sand: ['WATERLINE SAND', 'sand', [0.16, 0.16], [1.58, 1.69, 1.72]],
  bark: ['', 'bark', [0.68, 0.46], [1.36, 1.24, 1.27]],
  leaf: ['CUTOUT FOLIAGE WIND', 'leaf'],
  ginkgo: ['CUTOUT FOLIAGE WIND', 'ginkgo'],
  needles: ['CUTOUT FOLIAGE WIND', 'needles'],
  flower: ['CUTOUT FOLIAGE WIND', 'flower'],
  tuft: ['CUTOUT FOLIAGE', 'tuft'],
  litter: ['CUTOUT', 'litter'],
  far: ['FAR'],
  skyline: ['FAR HIGHRISE'],
  farWindow: ['FAR HILL_WINDOW'],
  cliff: ['FAR', 'mosaic', [0.19, 0.17], [1.51, 1.48, 1.53]],
  brush: ['FAR', 'grass', [0.13, 0.14], [1.81, 2.21, 1.94]],
  grove: ['CUTOUT FAR', 'grove'],
  sign: ['PAINT CUTOUT', 'sign'],
}
export function createMaterials(light, textures) {
  const result = {}
  for (const [kind, [flags = '', map, scale = [1, 1], gain = [1, 1, 1]]] of Object.entries(surfaces)) {
    const defines = {}
    if (flags) for (const key of flags.split(' ')) defines[key] = 1
    if (map) defines.TEXTURE = 1
    if (textures[map + 'Normal']) defines.NORMAL_MAP = 1
    const material = new THREE.ShaderMaterial({
      name: kind,
      uniforms: {
        ...light.values,
        uMap: uniform(kind === 'plaster' ? textures.noise : textures[map]),
        uScale: uniform(scale),
        uGain: uniform(gain),
        uNormalMap: uniform(textures[map + 'Normal']),
      },
      defines,
      vertexShader: vertex,
      fragmentShader: fragment,
      side: defines.CUTOUT || kind === 'far' ? THREE.DoubleSide : THREE.FrontSide,
    })
    material.userData.cast =
      !defines.FAR && !['grass', 'sand', 'litter', 'tuft', 'flower', 'glass', 'lamp', 'sign'].includes(kind)
    result[kind] = material
  }
  result.track = new THREE.ShaderMaterial({
    uniforms: light.values,
    vertexShader: vertex,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    fragmentShader: `
      varying vec2 vUV;
      varying vec3 vColor;
      void main(){
        vec2 st=(vUV-.5)*vec2(2.,3.6);
        st.x*=vColor.y;
        st.x+=sin(st.y*2.)*.13;
        float toe=length((st-vec2(.02,.49))*vec2(1.37,1.));
        float heel=length((st-vec2(-.01,-.96))*vec2(1.69,1.47));
        float d=min(toe,heel);
        float mark=1.-smoothstep(.72,1.03,d);
        vec3 col=mix(vec3(.90,.77,.62),vec3(.11,.076,.04),smoothstep(.02,.72,d));
        gl_FragColor=vec4(col,mark*vColor.x);
      }
    `,
  })
  result.contact = new THREE.ShaderMaterial({
    uniforms: light.values,
    vertexShader: vertex,
    transparent: true,
    depthWrite: false,
    fragmentShader: `
    varying vec2 vUV;
    varying vec3 vColor;
    void main() {
      vec2 t=vUV*2.-1.;
      float a=1.-smoothstep(.0,1.,dot(t,t));
      gl_FragColor=vec4(.074,.05,.058,vColor.x*a*a);
    }`,
  })
  return result
}

// The streets and buildings are static. Only bake a new shadow map when the sun moves.
export function bakeShadows(renderer, group, light) {
  const v = light.values,
    size = Math.min(innerWidth < 660 ? 2304 : 2944, renderer.capabilities.maxTextureSize)
  const target = new THREE.WebGLRenderTarget(size, size, { depthBuffer: true })
  const depth = new THREE.DepthTexture(size, size)
  depth.minFilter = depth.magFilter = THREE.LinearFilter
  depth.compareFunction = THREE.LessEqualCompare
  target.depthTexture = depth
  const camera = new THREE.OrthographicCamera(-103, 103, 84, -84, 1, 350)
  const focus = new THREE.Vector3(-35, 3, 22)
  const solid = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide })
  const leaves = new Map()
  const casterMeshes = new WeakMap()
  // The cutout cards overlap to fill each canopy. For lighting, a thinned
  // set approximates the space between leaves that lets sun reach the path.
  function crownShadow(mesh) {
    const geometry = mesh.userData.shadow ?? mesh.geometry
    if (!casterMeshes.has(geometry)) {
      const proxy = new THREE.BufferGeometry()
      proxy.setAttribute('position', geometry.getAttribute('position'))
      proxy.setAttribute('uv', geometry.getAttribute('uv'))
      const ids = geometry.index.array,
        selected = []
      const stride = mesh.userData.surface === 'needles' ? 3 : 5
      for (let k = 0; k < ids.length; k += stride * 6) {
        const i = (k / 6) * 4
        selected.push(i, i + 1, i + 2, i, i + 2, i + 3)
      }
      proxy.setIndex(selected)
      proxy.boundingSphere = geometry.boundingSphere
      casterMeshes.set(geometry, proxy)
    }
    return casterMeshes.get(geometry)
  }
  function depthMaterial(material) {
    if (!material.defines.CUTOUT) return solid
    if (!leaves.has(material))
      leaves.set(
        material,
        new THREE.MeshBasicMaterial({
          map: material.uniforms.uMap.value,
          alphaTest: 0.47,
          colorWrite: false,
          side: THREE.DoubleSide,
        }),
      )
    return leaves.get(material)
  }
  return () => {
    camera.position.copy(focus).addScaledVector(v.uSun.value, 174)
    camera.lookAt(focus)
    camera.updateMatrixWorld()
    v.uShadowMatrix.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    const previous = group.children.map((obj) => [obj, obj.visible, obj.material, obj.geometry])
    for (const [mesh, , material] of previous) {
      mesh.visible = !!material.userData.cast
      if (mesh.visible) {
        if (material.defines?.FOLIAGE) mesh.geometry = crownShadow(mesh)
        else if (mesh.userData.shadow) mesh.geometry = mesh.userData.shadow
        mesh.material = depthMaterial(material)
      }
    }
    renderer.setRenderTarget(target)
    renderer.render(group, camera)
    renderer.setRenderTarget(null)
    for (const [mesh, visible, material, geometry] of previous) {
      mesh.geometry = geometry
      mesh.visible = visible
      mesh.material = material
    }
    v.uShadow.value = depth
    v.uPixel.value = 1 / size
  }
}
