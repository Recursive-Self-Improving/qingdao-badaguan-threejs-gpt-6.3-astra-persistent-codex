import * as THREE from 'three'
import { shared } from './light.js'
import { edge, seaLevel, tideLine, reefArea } from './plan.js'

// Keep clouds aligned between the moving view and the stationary composite.
const skyShader = /* glsl */ `
  ${shared}
  uniform sampler2D uSky;
  vec3 skyColor(vec3 ray) {
    float theta=atan(ray.x,-ray.z)-atan(uSun.x,-uSun.z);
    float alt=asin(ray.y);
    float a=asin(uSun.y);
    float h=alt<a ? alt*.78/a : .78+(alt-a)*.79/(1.5708-a);
    vec2 uv=vec2(.602+theta*.159155+uTime*.00016,.5+h*.31831);
    // atan wraps at the meridian. A fixed mip prevents a false vertical
    // stripe where adjacent pixels lie on opposite sides of the wrap.
    vec3 src=textureLod(uSky,uv,.24).rgb;
    float high=smoothstep(-.06,.53,ray.y);
    float nearSun=max(dot(ray,uSun),0.);
    float haze=pow(1.-smoothstep(-.23,.57,ray.y),1.6);
    float clouds=clamp((src.r-.335+.115*high)*1.78,0.,1.);
    vec3 blue=mix(mix(uFog,uHorizon,.19+.49*uWarmth),uZenith,pow(high,.62));
    vec3 c=mix(blue,uCloud,clouds*(.98-.26*haze));
    c*=.81+src.b*.26;
    c+=pow(nearSun,6.)*vec3(.21,.125,.032)*(1.+uWarmth)*(.85-.72*uNight);
    c=mix(c,air(ray),1.-smoothstep(-.04,.061,ray.y));
    c+=pow(nearSun,126.)*vec3(.36,.265,.11)*(1.-uNight);
    c+=smoothstep(.99965,.99987,nearSun)*vec3(.84,.9,.88)*(1.-uNight);
    if(uNight>.5){
      vec2 grid=vec2(atan(ray.x,ray.z)*154.,alt*154.);
      float star=fract(sin(dot(floor(grid),vec2(78.71,31.66)))*14756.4);
      c+=smoothstep(.991,1.,star)*max(0.,1.-length(fract(grid)-.5)*5.)*high;
      float disk=dot(ray,normalize(vec3(.42,.34,-.84)));
      c+=vec3(.77,.85,1.)*(smoothstep(.99956,.99962,disk)+.16*pow(max(disk,0.),92.));
    }
    return clamp(c,0.,1.);
  }
`

function sky(world) {
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(900, 40, 24),
    new THREE.ShaderMaterial({
      uniforms: { ...world.light.values, uSky: { value: world.textures.sky } },
      side: THREE.BackSide,
      depthWrite: false,
      vertexShader: `
        varying vec3 vRay;
        void main(){
          vRay=position;
          gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
          gl_Position.z=gl_Position.w;
        }
      `,
      fragmentShader: `
        ${skyShader}
        varying vec3 vRay;
        void main(){
          gl_FragColor=vec4(skyColor(normalize(vRay)),1.);
        }
      `,
    }),
  )
  mesh.name = '黃海上空'
  mesh.frustumCulled = false
  mesh.renderOrder = 10
  world.sky = mesh
  world.scene.add(mesh)
}

function water(world) {
  const p = [],
    uv = [],
    indices = []
  // Rows follow the actual shoreline so the wave crests can curl round the bay.
  const cols = [-32, -14, -8, -6, -5, -4, -3, -2, -1]
  for (let i = 0; i < 31; i++) cols.push(i * 1.35)
  for (let x = 43; x < 1500; x = x * 1.29) cols.push(x)
  const rows = [-1200, -620, -360, -260, -220, -191, -173, -160, -144, -132, -126]
  for (let z = -122; z <= 230; z += z > 47 && z < 128 ? 0.47 : 2.13) rows.push(z)
  rows.push(260, 300, 450, 620, 1200)
  for (let j = 0; j < rows.length; j++) {
    const z = rows[j]
    const b = tideLine(z)
    for (let i = 0; i < cols.length; i++) {
      const shore = edge(z)
      const x = shore + cols[i]
      p.push(x, seaLevel, z)
      uv.push(x - b, cols[i])
      const ix = j * cols.length + i
      if (i && j) indices.push(ix - cols.length - 1, ix - 1, ix, ix - cols.length - 1, ix, ix - cols.length)
    }
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3))
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  geo.setIndex(indices)
  const material = new THREE.ShaderMaterial({
    uniforms: {
      ...world.light.values,
      uNoise: { value: world.textures.noise },
      uReef: { value: world.reefMask },
      uReefArea: { value: [reefArea.left, reefArea.near, reefArea.width, reefArea.depth] },
      uMirrorVP: { value: new THREE.Matrix4() },
      uReflection: { value: null },
      uVessels: { value: null },
      uReflect: { value: 0 },
    },
    vertexShader: `
      uniform float uTime;
      varying vec3 vPosition;
      varying vec2 vCoast;
      void main(){
        float x=position.x, z=position.z;
        float phase = uTime*1.5+uv.x*1.36+sin(z*.69)*.28;
        float roll=.061*sin(phase)+sin(x*1.9-z*1.1+uTime*2.15)*.042+sin(x*.57+z*.13+uTime)*.058;
        float swash=sin(uTime*1.17+sin(z*.39)*.8)*.076+sin(z*1.18+uTime)*.012;
        roll=mix(swash,roll,smoothstep(.0,4.14,abs(uv.x)));
        vPosition=position+vec3(0.,roll*(1.-smoothstep(24.,59.,uv.y)),0.);
        vCoast=uv;
        gl_Position=projectionMatrix*viewMatrix*vec4(vPosition,1.);
      }
    `,
    fragmentShader: `
      ${shared}
      uniform sampler2D uNoise, uReef, uReflection, uVessels;
      uniform mat4 uMirrorVP;
      uniform vec4 uReefArea;
      uniform float uReflect;
      uniform vec3 uOcean, uFoam;
      varying vec2 vCoast;
      varying vec3 vPosition;
      void main(){
        vec3 eye=vPosition-cameraPosition;
        vec3 ray=normalize(eye);
        float d=length(eye);
        vec2 p=vPosition.xz;
        vec2 flow=vec2(uTime*.52,-uTime*.11);
        vec3 longWave=texture2D(uNoise,(p+flow)*vec2(.0027,.0013)).rgb;
        vec3 w1=texture2D(uNoise,(p+longWave.rg*.51+flow*.58)*vec2(.022,.008)).xyz;
        vec3 w2=texture2D(uNoise,(p-w1.xy*.112+flow*.41)*vec2(.054,.034)).gbr;
        vec2 slope=(longWave.rg-.5)*.172+(w1.xy-.5)*.261+(w2.xy-.5)*.177;
        vec3 n=normalize(vec3(slope.x,1.,slope.y));
        vec3 r=reflect(ray,n);
        float up=clamp(r.y,0.,1.);
        float fres=.25+.65*pow(1.-max(0.,-ray.y),5.);
        float shore=1.-smoothstep(-1.,29.,vCoast.x+8.*(longWave.z-.5));
        float sandy=smoothstep(5.,17.,vCoast.y-vCoast.x);
        vec3 water=uOcean*(.75+.19*w1.b+.16*longWave.z)+shore*vec3(.052,.109,.081)*(1.-uNight*.85);
        float shallows=sandy*(1.-smoothstep(.2,5.6,vCoast.x+w1.b*.4));
        water=mix(water,vec3(.394,.503,.451)*(uDiffuse+.26*uDirect),shallows*.86);
        vec3 sky=mix(uHorizon,uZenith,smoothstep(-.08,.38,up));
        float bend=pow(max(0.,dot(normalize(r.xz),normalize(uSun.xz))),11.);
        sky=mix(sky,uHorizon,bend*uWarmth*.84);
        vec3 base=mix(water,sky,.10+fres*.43+clamp(.17-r.y,-.14,.42));
        // Sample an above-water reflection, warping it with the animated
        // surface normals. Edge attenuation avoids stretching off-screen details.
        if (uReflect>.5) {
          vec4 projected=uMirrorVP*vec4(vPosition,1.);
          vec2 uv=projected.xy/projected.w*.5+.5;
          uv+=vec2(slope.y*.053,slope.x*.174)*(1.-.6*smoothstep(28.,144.,d));
          float edgeFade=1.-smoothstep(.465,.5,max(abs(uv.x-.5),abs(uv.y-.5)));
          vec4 mirror=texture2D(uReflection,uv);
          vec4 hull=texture2D(uVessels,uv);
          mirror=hull+mirror*(1.-hull.a);
          float k=(.38+.44*fres)*edgeFade;
          base=base*(1.-k*mirror.a)+k*mirror.rgb;
        }
        float glint=max(0.,dot(r,uSun));
        float spec=pow(glint,1300.)*3.+pow(glint,38.)*.38;
        float shine=smoothstep(.72,.87,w1.z*.68+w2.z*.32)*(.35+.56*bend)*smoothstep(3.,16.,d);
        base+=vec3(1.,.93,.77)*(spec+shine)*(1.-.94*uNight);
        // Foamy lace on the front of each incoming wave and a wet swash line.
        float dist=vCoast.x+longWave.r*.41;
        float f=dist*1.32+uTime*1.48+sin(p.y*.59)+w1.y*.66+(longWave.y-.5)*1.12;
        float crest=smoothstep(.73,1.,sin(f))*(1.-smoothstep(.0,9.,dist));
        // Individual foam caps merge into a less distinct line along the far shore.
        crest*=1.-.73*smoothstep(12.,41.,d);
        float edge=vCoast.x+.34+(vPosition.y+2.85)*11.1+(w1.y+w2.x-1.)*.37;
        float swash=1.-smoothstep(.03,.73+(longWave.x-.5)*.74,edge);
        float froth=clamp(crest*.68+swash*.74+.14*(1.-smoothstep(0.,7.,dist)),0.,1.);
        float lace=smoothstep(.84,1.4,froth*.83+w1.z*.48+w2.x*.48);
        float foam=max(lace*froth,swash*sandy*(.30+.58*w2.y));
        vec2 atlas=(p-uReefArea.xy+(w1.xy-.5)*.8)/uReefArea.zw;
        float reef=texture2D(uReef,vec2(atlas.x,1.-atlas.y)).r;
        // Clamp-to-edge sampling must not drag the last rocks out to sea.
        reef*=1.-smoothstep(.48,.50,max(abs(atlas.x-.5),abs(atlas.y-.5)));
        float bubbles=smoothstep(.35,.91,w1.x*.64+w2.y*.48+sin(dist*3.+uTime*2.7)*.18);
        foam=max(foam,reef*(.18+.82*bubbles));
        base=mix(base,uFoam,foam*(1.-.26*uNight));
        if(uNight>.5) {
          float moon=max(0.,dot(r,normalize(vec3(.42,.34,-.84))));
          base+=vec3(.62,.67,.91)*(.32*pow(moon,51.)+.78*pow(moon,820.));
        }
        float fog=1.-exp(-d*uMist*.86);
        gl_FragColor=vec4(mix(film(base),air(ray),fog),1.);
      }
    `,
  })
  world.water = material
  const mesh = new THREE.Mesh(geo, material)
  mesh.name = '太平灣潮汐'
  mesh.renderOrder = 2
  world.dynamic.add(mesh)
}

export function addSkyAndSea(world) {
  sky(world)
  water(world)
}
