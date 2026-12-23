// The Leviathan: the RIVEN mark as a solid, swimming serpent over dark water.
// hero/leviathan.bin holds the front surface of riven-mark.svg (see README-assets.md for the format).
import * as T from './vendor/three.subset.min.js';

const WATER = -43, SCALE = 600;

async function loadSerpent() {
  const buf = await (await fetch('hero/leviathan.bin')).arrayBuffer();
  const [n, tris] = new Uint32Array(buf, 0, 2);
  const raw = new Int16Array(buf, 8, n * 3), idx = new Uint16Array(buf, 8 + n * 6, tris * 3);
  // front and back share the outline positions but keep their own normals
  const pos = new Float32Array(n * 6), index = new Uint32Array(tris * 6);
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) {
    const v = raw[i * 3 + k] / SCALE;
    pos[i * 3 + k] = v; pos[(n + i) * 3 + k] = k === 2 ? -v : v;
  }
  for (let t = 0; t < tris * 3; t += 3) {
    index[t] = idx[t]; index[t + 1] = idx[t + 1]; index[t + 2] = idx[t + 2];
    const b = tris * 3 + t;
    index[b] = n + idx[t]; index[b + 1] = n + idx[t + 2]; index[b + 2] = n + idx[t + 1];
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(pos, 3));
  g.setIndex(new T.BufferAttribute(index, 1));
  g.computeVertexNormals();
  smooth(g, 5);
  return g;
}

// Averages each normal with its neighbours, which takes the triangle pattern out of the steep edges.
function smooth(g, rounds) {
  const N = g.attributes.normal.array, I = g.index.array;
  for (let r = 0; r < rounds; r++) {
    const S = Float32Array.from(N);
    for (let t = 0; t < I.length; t += 3) for (let k = 0; k < 3; k++) {
      const v = I[t + k] * 3, a = I[t + (k + 1) % 3] * 3, b = I[t + (k + 2) % 3] * 3;
      for (let c = 0; c < 3; c++) S[v + c] += (N[a + c] + N[b + c]) * .5;
    }
    for (let i = 0; i < S.length; i += 3) {
      const l = Math.hypot(S[i], S[i + 1], S[i + 2]) || 1;
      N[i] = S[i] / l; N[i + 1] = S[i + 1] / l; N[i + 2] = S[i + 2] / l;
    }
  }
}

// A dark studio with a few strip lights: this is what the metal reflects.
function studio(renderer) {
  const s = new T.Scene();
  s.background = new T.Color(0x05050a);
  const box = (color, power, size, at) => {
    const m = new T.Mesh(new T.BoxGeometry(...size), new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(power) }));
    m.position.set(...at); m.lookAt(0, 0, 0); s.add(m);
  };
  box(0xe8e5f0, 9, [7, 1.1, .1], [-3, 9, 5]);
  box(0x9a62f5, 7, [1.2, 11, .1], [-10, 2, 1]);
  box(0x7c40dc, 13, [2.2, 9, .1], [10, 1, -3]);
  box(0xe8e5f0, 5, [.35, 9, .1], [7, 3, 8]);
  box(0x6a38c8, 4, [16, 4, .1], [0, -8, -7]);
  box(0x2c2148, 2, [14, 8, .1], [0, 2, 12]);
  const p = new T.PMREMGenerator(renderer), t = p.fromScene(s, .025).texture;
  p.dispose();
  return t;
}

export async function startHero(canvas, { still = false } = {}) {
  const small = matchMedia('(max-width: 760px)').matches;
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.localClippingEnabled = true;

  const geometry = await loadSerpent();
  const env = studio(renderer);
  const uni = { uTime: { value: 0 }, uSwim: { value: 1 } };
  const metal = (clip) => {
    const m = new T.MeshPhysicalMaterial({
      color: 0xa583f2, metalness: .94, roughness: .27, clearcoat: .6, clearcoatRoughness: .22,
      envMap: env, envMapIntensity: 1.0, clippingPlanes: [clip],
    });
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, uni);
      // a slow wave runs down the body; the normals lean with it
      sh.vertexShader = 'uniform float uTime, uSwim;\n' + sh.vertexShader
        .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
          float ph = position.y * .075 - uTime * 1.15;
          float slope = cos(ph) * .075 * 4.6 * uSwim;
          objectNormal = normalize(vec3(objectNormal.x, objectNormal.y - slope * objectNormal.z, objectNormal.z + slope * objectNormal.y));`)
        .replace('#include <begin_vertex>', `vec3 transformed = position;
          transformed.z += sin(position.y * .075 - uTime * 1.15) * 4.6 * uSwim;
          transformed.x += sin(position.y * .05 - uTime * .8) * .9 * uSwim;`);
      // hand-forged look: a faint brushed grain and dark, worn edges
      sh.fragmentShader = sh.fragmentShader.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
          float gr = fract(sin(dot(floor(vViewPosition.xy * 5.), vec2(12.9898, 78.233))) * 43758.5453);
          roughnessFactor += (gr - .5) * .05;`);
    };
    return m;
  };

  const above = new T.Plane(new T.Vector3(0, 1, 0), -WATER);
  const scene = new T.Scene(), mirror = new T.Scene();
  const camera = new T.PerspectiveCamera(26, 1, 1, 2000);
  const body = new T.Group(), twin = new T.Group();
  body.add(new T.Mesh(geometry, metal(above)));
  const flip = new T.Group(); flip.scale.y = -1; flip.add(twin);
  twin.add(new T.Mesh(geometry, metal(new T.Plane(new T.Vector3(0, -1, 0), WATER))));
  scene.add(body); mirror.add(flip);
  for (const s of [scene, mirror]) {
    const key = new T.DirectionalLight(0xe8e5f0, 1.6); key.position.set(-40, 80, 60);
    const rim = new T.DirectionalLight(0xa879ff, 4); rim.position.set(60, 20, -70);
    s.add(key, rim);
  }

  const rt = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType });
  const noise = `
    float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
    float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y);}
    float waves(vec2 p,float t){return vn(p*vec2(.03,.085)+vec2(t*.10,t*.22))*1.+vn(p*vec2(.075,.21)-vec2(t*.16,-t*.3))*.5+vn(p*vec2(.19,.5)+vec2(t*.3,t*.42))*.22;}`;
  const glow = `
    vec3 sky(float x,float y){ // x,y in "hero heights" from the light on the horizon
      float d=length(vec2(x*.52,y));
      vec3 c=vec3(.0021,.0021,.0045);
      c+=vec3(.17,.062,.50)*exp(-d*6.2)*.36;
      c+=vec3(.50,.29,.95)*exp(-d*16.)*.46;
      c+=vec3(.13,.055,.34)*exp(-abs(y)*24.)*exp(-abs(x)*1.0)*.36;
      return c;}`;
  const shared = { uTime: uni.uTime, uRes: { value: new T.Vector2() }, uSun: { value: new T.Vector2() }, uDive: { value: 0 } };

  const sky = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({
    depthTest: false, depthWrite: false, uniforms: shared,
    vertexShader: 'void main(){gl_Position=vec4(position.xy,1.,1.);}',
    fragmentShader: `uniform float uTime,uDive;uniform vec2 uRes,uSun;${noise}${glow}
      void main(){vec2 p=(gl_FragCoord.xy-uSun)/uRes.y;vec3 c=sky(p.x,p.y);
        vec2 g=gl_FragCoord.xy/uRes.y*150.;vec2 id=floor(g);float s=h21(id);
        vec2 o=fract(g)-.5-(vec2(h21(id+3.),h21(id+7.))-.5)*.6;
        c+=vec3(.75,.7,1.)*step(.985,s)*smoothstep(.13,.0,length(o))*(.35+.65*h21(id+11.))*smoothstep(.02,.3,p.y)*.55;
        c*=1.-uDive*.6; gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        gl_FragColor.rgb+=(h21(gl_FragCoord.xy+fract(uTime))-.5)/200.;}`,
  }));
  sky.frustumCulled = false; sky.renderOrder = -1; scene.add(sky);

  const water = new T.Mesh(new T.PlaneGeometry(4000, 2400), new T.ShaderMaterial({
    uniforms: { ...shared, tMirror: { value: rt.texture } },
    vertexShader: 'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader: `uniform float uTime,uDive;uniform vec2 uRes,uSun;uniform sampler2D tMirror;varying vec3 w;${noise}${glow}
      void main(){
        float dist=length(w-cameraPosition);
        float e=.9;vec2 q=w.xz;
        float a=waves(q,uTime),bx=waves(q+vec2(e,0.),uTime),bz=waves(q+vec2(0.,e),uTime);
        vec2 n=vec2(a-bx,a-bz)/e;
        float calm=1./(1.+dist*.0016);
        // rings where the tail touches the surface
        vec2 uv=gl_FragCoord.xy/uRes;
        vec2 off=n*vec2(.11,.34)*calm;
        vec3 r=texture2D(tMirror,uv+off).rgb*.5+texture2D(tMirror,uv+off*1.7+vec2(0.,.004)).rgb*.3+texture2D(tMirror,uv+off*.5-vec2(0.,.006)).rgb*.2;
        vec2 p=(gl_FragCoord.xy-uSun)/uRes.y;
        vec3 s=sky(p.x+n.x*1.1,-p.y+n.y*.9);
        vec3 c=s*.62+r*.85;
        // light path on the water
        float path=exp(-abs(p.x+n.x*2.2)*(9.-min(-p.y,.5)*9.));
        float glint=smoothstep(.10,.30,n.y+n.x*.4)*path;
        c+=vec3(.48,.30,1.)*glint*exp(p.y*3.2)*.55;
        c+=vec3(.05,.045,.09)*smoothstep(.05,.3,n.y)*.10;
        c*=1.-uDive*.75;
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        gl_FragColor.rgb+=(h21(gl_FragCoord.xy+fract(uTime))-.5)/200.;}`,
  }));
  water.rotation.x = -Math.PI / 2; water.position.set(0, WATER, -900); scene.add(water);

  let quality = 1, slow = 0, frames = 0;
  let W = 0, H = 0, home = 0, dive = 0, seen = true, last = 0, raf = 0, clock = 6;
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  function size() {
    W = canvas.clientWidth; H = canvas.clientHeight; if (!W || !H) return;
    const dpr = Math.min(devicePixelRatio || 1, small ? 1.6 : 1.5, Math.sqrt(4.2e6 / (W * H)));
    renderer.setPixelRatio(Math.max(.5, dpr * quality)); renderer.setSize(W, H, false);
    const px = renderer.getDrawingBufferSize(new T.Vector2());
    shared.uRes.value.copy(px); rt.setSize(px.x >> 1, px.y >> 1);
    const aspect = W / H, tall = aspect < .95;
    camera.aspect = aspect;
    // tall screens: the serpent sits in the upper half and the text on the water below it
    camera.position.set(0, tall ? -4 : -8, tall ? Math.max(415, 215 / aspect) : 252);
    camera.lookAt(0, tall ? -57 : -5, 0); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    const halfW = Math.tan(13 * Math.PI / 180) * camera.position.z * aspect;
    home = tall ? 0 : Math.min(halfW * .47, 82);
    const sun = new T.Vector3(home * (tall ? 1 : 9), WATER, -2200).project(camera);
    // keep the light behind the serpent
    const here = new T.Vector3(home, 0, 0).project(camera);
    shared.uSun.value.set((here.x * .5 + .5) * px.x, (sun.y * .5 + .5) * px.y);
  }
  function pose() {
    const t = uni.uTime.value;
    pointer.x += (pointer.tx - pointer.x) * .05; pointer.y += (pointer.ty - pointer.y) * .05;
    const y = 2.5 + Math.sin(t * .6) * 1.1 - dive * dive * 96;
    for (const g of [body, twin]) {
      g.position.set(home, y, 0);
      g.rotation.set(pointer.y * .12 + dive * .35, -.42 + Math.sin(t * .27) * .16 + pointer.x * .32 + dive * 1.5, dive * -.18);
    }
    flip.position.y = 2 * WATER;
    shared.uDive.value = dive;
  }
  function draw() {
    pose();
    renderer.setRenderTarget(rt); renderer.setClearColor(0, 1); renderer.clear(); renderer.render(mirror, camera);
    renderer.setRenderTarget(null); renderer.render(scene, camera);
  }
  function frame(now) {
    raf = 0; if (!seen || document.hidden || still) return;
    // weak graphics: draw fewer pixels, and if that is not enough, keep a still picture
    if (last && ++frames > 8) slow = now - last > 45 ? slow + 1 : Math.max(0, slow - .5);
    if (slow > 14) { slow = 0; frames = 0; if (quality < .4) { still = true; return; } quality *= .62; size(); }
    const dt = Math.min(.05, (now - last) / 1000 || .016); last = now;
    clock += dt; uni.uTime.value = clock; draw(); raf = requestAnimationFrame(frame);
  }
  const wake = () => { if (!raf && seen && !document.hidden && !still) { last = performance.now(); frames = 0; raf = requestAnimationFrame(frame); } };

  size(); uni.uTime.value = clock; draw();
  new ResizeObserver(() => { size(); draw(); }).observe(canvas);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; wake(); }).observe(canvas);
  document.addEventListener('visibilitychange', wake);
  if (matchMedia('(hover: hover)').matches && !still)
    addEventListener('pointermove', (e) => { pointer.tx = e.clientX / innerWidth * 2 - 1; pointer.ty = e.clientY / innerHeight * 2 - 1; }, { passive: true });
  canvas.addEventListener('webglcontextlost', () => document.documentElement.classList.remove('gl'));
  wake();
  return { set dive(v) { if (!still) dive = Math.max(0, Math.min(1, v)); } };
}
