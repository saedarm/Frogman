// World: renderer, night sky, water, and the parts the harbor is built from.
'use strict';
const T = THREE;
const R = new T.WebGLRenderer({ canvas: view, antialias: true }); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.25;
const scene = new T.Scene(), cam = new T.PerspectiveCamera(62, 1, .1, 400);
const AIR = new T.Color('#12313c'), SEA = new T.Color('#0a4a52');
scene.background = AIR.clone(); scene.fog = new T.Fog(AIR.clone(), 35, 150);
const hemi = new T.HemisphereLight('#7fb0c4', '#2a3a30', 1.5); scene.add(hemi);
const MOON = new T.Vector3(-.45, .55, -.7).normalize();
const sun = new T.DirectionalLight('#bcd8ff', 2.1); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -.001; sun.shadow.normalBias = .05; Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, far: 90 }); scene.add(sun, sun.target);
const fill = new T.DirectionalLight('#7fb6c9', 1.1); fill.position.set(.5, .5, 1); scene.add(fill);      // the moon is behind the harbor, so this lights the side you see
const COARSE = matchMedia('(pointer:coarse)').matches; let sharp = Math.min(devicePixelRatio, COARSE ? 1.5 : 2);
const size = () => { R.setPixelRatio(sharp); R.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.fov = cam.aspect < 1 ? 76 : 62; cam.updateProjectionMatrix(); }; addEventListener('resize', size); size();

const W = G.W = { root: new T.Group(), solids: [], ticks: [], b: null };
G.clearRoom = () => { scene.remove(W.root); W.root.traverse(o => { o.geometry?.dispose(); o.material?.dispose?.(); }); W.root = new T.Group(); scene.add(W.root); W.solids = []; W.ticks = []; };
const mat = (c, o = {}) => new T.MeshStandardMaterial({ color: c, roughness: .8, ...o });
const glow = c => new T.MeshBasicMaterial({ color: c, toneMapped: false });      // lights that keep their colour instead of burning out to white
const mesh = (g, m, x = 0, y = 0, z = 0, parent = W.root) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };
const box = (w, h, d, material, x, y, z, solid = true) => { const m = mesh(new T.BoxGeometry(w, h, d), typeof material === 'string' ? mat(material) : material, x, y + h / 2, z), s = { m, x, y, z, w: w / 2, h, d: d / 2 }; if (solid) W.solids.push(s); return s; };
G.inside = p => !W.b || Math.abs(p.x) < W.b && Math.abs(p.z) < W.b && p.y > -7 && p.y < 45;

// ---------- textures drawn in code ----------
const paint = (w, h, fn, rx = 1, ry = 1) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 4; return t; };
const speckle = (x, w, h, n, seed) => { const r = G.rng(seed); for (let i = 0; i < n; i++) { x.fillStyle = r() < .5 ? 'rgba(0,0,0,.13)' : 'rgba(255,255,255,.06)'; const s = 1 + r() * 9; x.fillRect(r() * w, r() * h, s, s * (.3 + r())); } };
const concrete = (rx, ry) => paint(256, 256, (x, w, h) => { x.fillStyle = '#77756d'; x.fillRect(0, 0, w, h); speckle(x, w, h, 900, 4); x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(0, 0, w, 3); x.fillRect(0, 0, 3, h); }, rx, ry);
const planks = (rx, ry) => paint(128, 256, (x, w, h) => { const r = G.rng(8); for (let i = 0; i < 8; i++) { x.fillStyle = `hsl(28 ${18 + r() * 10}% ${27 + r() * 12}%)`; x.fillRect(0, i * 32, w, 31); x.fillStyle = '#17120d'; x.fillRect(0, i * 32 + 30, w, 2); } speckle(x, w, h, 300, 9); }, rx, ry);
const ribbed = (color, word, seed) => paint(512, 256, (x, w, h) => { x.fillStyle = color; x.fillRect(0, 0, w, h); for (let i = 0; i < 32; i++) { x.fillStyle = 'rgba(0,0,0,.28)'; x.fillRect(i * 16, 0, 5, h); x.fillStyle = 'rgba(255,255,255,.09)'; x.fillRect(i * 16 + 7, 0, 3, h); } const r = G.rng(seed); for (let i = 0; i < 26; i++) { const a = r() * w, b = r() * h, l = 20 + r() * 80, g = x.createLinearGradient(0, b, 0, b + l); g.addColorStop(0, 'rgba(90,38,14,.75)'); g.addColorStop(1, 'rgba(90,38,14,0)'); x.fillStyle = g; x.fillRect(a, b, 4 + r() * 12, l); } if (word) { x.fillStyle = 'rgba(240,235,215,.82)'; x.font = '700 62px "Saira Stencil One", Impact, sans-serif'; x.fillText(word, 36, 145); } });

// ---------- sky ----------
const sky = new T.Mesh(new T.SphereGeometry(300, 32, 20), new T.MeshBasicMaterial({ side: T.BackSide, fog: false, depthWrite: false, toneMapped: false, map: paint(2048, 1024, (x, w, h) => {
  const g = x.createLinearGradient(0, 0, 0, h * .53); g.addColorStop(0, '#030b14'); g.addColorStop(.6, '#0a2735'); g.addColorStop(1, '#2a5560'); x.fillStyle = g; x.fillRect(0, 0, w, h); const r = G.rng(3);
  for (let i = 0; i < 1300; i++) { x.fillStyle = `rgba(225,238,255,${.2 + r() * .7})`; const s = r() < .08 ? 2.4 : 1.2; x.fillRect(r() * w, Math.pow(r(), 1.2) * h * .46, s, s); }
  for (let i = 0; i < 60; i++) { const a = r() * w, b = h * (.3 + r() * .17), q = 60 + r() * 190, c = x.createRadialGradient(0, 0, 0, 0, 0, q); c.addColorStop(0, 'rgba(120,160,170,.09)'); c.addColorStop(1, 'rgba(120,160,170,0)'); x.save(); x.translate(a, b); x.scale(1, .18); x.fillStyle = c; x.fillRect(-q, -q, q * 2, q * 2); x.restore(); }
}) })); scene.add(sky);
const moon = new T.Mesh(new T.CircleGeometry(13, 40), new T.MeshBasicMaterial({ fog: false, toneMapped: false, transparent: true, map: paint(256, 256, (x) => { const r = G.rng(6); x.beginPath(); x.arc(128, 128, 126, 0, 7); x.clip(); x.fillStyle = '#f4f1dc'; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 15; i++) { x.fillStyle = 'rgba(150,160,150,.28)'; x.beginPath(); x.arc(r() * 256, r() * 256, 8 + r() * 30, 0, 7); x.fill(); } }) })); moon.position.copy(MOON).multiplyScalar(270); moon.lookAt(0, 0, 0); scene.add(moon);

// ---------- water ----------
const LAMPS = 8, lampPos = Array.from({ length: LAMPS }, () => new T.Vector3(0, -99, 0)), lampCol = Array.from({ length: LAMPS }, () => new T.Color(0));
const water = new T.Mesh(new T.PlaneGeometry(500, 500, 1, 1).rotateX(-Math.PI / 2), new T.ShaderMaterial({ transparent: true, side: T.DoubleSide, depthWrite: false, uniforms: { t: { value: 0 }, moon: { value: MOON }, lp: { value: lampPos }, lc: { value: lampCol }, fogC: { value: AIR }, seaC: { value: SEA } },
  vertexShader: 'varying vec3 w; void main(){ vec4 q=modelMatrix*vec4(position,1.); w=q.xyz; gl_Position=projectionMatrix*viewMatrix*q; }',
  fragmentShader: `varying vec3 w; uniform float t; uniform vec3 moon,fogC,seaC,lp[${LAMPS}],lc[${LAMPS}];
  float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  float H(vec2 p){return n(p*.35+t*.25)*1.1+n(p*.9-t*vec2(.5,.3))*.5+n(p*2.4+t*vec2(.6,-.8))*.2;}
  void main(){ vec2 p=w.xz; float e=.12,a=H(p); float d=distance(cameraPosition,w), k=.55/(1.+d*.025); vec3 N=normalize(vec3((a-H(p+vec2(e,0)))/e*k,1.,(a-H(p+vec2(0,e)))/e*k)),V=normalize(cameraPosition-w);
    if(cameraPosition.y<0.){ float g=pow(max(-V.y,0.),2.); vec3 c=mix(seaC,vec3(.25,.62,.62),g*.7+smoothstep(.95,1.5,a)*.25); gl_FragColor=vec4(mix(c,seaC,smoothstep(4.,26.,d)),.8); }
    else { float f=.05+.9*pow(1.-max(dot(N,V),0.),4.); vec3 c=mix(vec3(.004,.045,.055),vec3(.05,.17,.21),f),r=reflect(-V,N); r.y=abs(r.y);
      c+=vec3(.75,.88,1.)*(pow(max(dot(r,moon),0.),220.)*2.2+pow(max(dot(r,moon),0.),18.)*.09);
      for(int i=0;i<${LAMPS};i++){ vec3 L=lp[i]-w; c+=lc[i]*pow(max(dot(r,normalize(L)),0.),120.)*(.62/(1.+dot(L,L)*.0025)); }
      gl_FragColor=vec4(mix(c,fogC*.8,smoothstep(45.,190.,d)),mix(.8,1.,f)); }
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }` })); water.renderOrder = 2; scene.add(water);

// ---------- particles: one pool for spray, smoke and sparks ----------
const PN = 500, pp = new Float32Array(PN * 3).fill(-99), pc = new Float32Array(PN * 3), pv = Array.from({ length: PN }, () => ({ x: 0, y: 0, z: 0, l: 0, g: 0 })), pg = new T.BufferGeometry(); let pi = 0;
pg.setAttribute('position', new T.BufferAttribute(pp, 3)); pg.setAttribute('color', new T.BufferAttribute(pc, 3));
const dots = new T.Points(pg, new T.PointsMaterial({ size: .32, vertexColors: true, transparent: true, opacity: .9, depthWrite: false, map: paint(64, 64, x => { const g = x.createRadialGradient(32, 32, 2, 32, 32, 31); g.addColorStop(0, '#fff'); g.addColorStop(.5, 'rgba(255,255,255,.7)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }) })); dots.frustumCulled = false; dots.renderOrder = 3; scene.add(dots);
const burst = (x, y, z, n, color, sp = 5, up = 4, g = 12, life = .8) => { const c = new T.Color(color); for (let i = 0; i < n; i++) { const j = pi++ % PN, a = Math.random() * TAU, s = Math.random() * sp; pp.set([x, y, z], j * 3); pc.set([c.r, c.g, c.b], j * 3); Object.assign(pv[j], { x: Math.sin(a) * s, z: Math.cos(a) * s, y: Math.random() * up, l: life * (.5 + Math.random() * .7), g }); } };
const stepDots = dt => { for (let i = 0; i < PN; i++) { const v = pv[i]; if (v.l <= 0) continue; v.l -= dt; v.y -= v.g * dt; pp[i * 3] += v.x * dt; pp[i * 3 + 1] += v.y * dt; pp[i * 3 + 2] += v.z * dt; if (v.l <= 0) pp[i * 3 + 1] = -99; } pg.attributes.position.needsUpdate = pg.attributes.color.needsUpdate = true; };

const submarine = (x, z) => {const sub = mat('#1b2427', { roughness: .45, metalness: .4 }), body = mesh(new T.CapsuleGeometry(1.7, 13, 8, 18).rotateX(Math.PI / 2), sub, x, -1.3, z); W.solids.push({ x, y: -3, z, w: 1.3, h: 3.4, d: 6.8 }); body.receiveShadow = true; box(1.1, 2, 2.6, sub, x, .3, z + 3.4); mesh(new T.CylinderGeometry(.05, .05, 2), sub, x, 3, z + 3.4); mesh(new T.SphereGeometry(.09), glow('#7dff9b'), x, 4, z + 3.4); };
// Cobalt you can carry: big stockpiles and small drums.
const ingot = (x, y, z, g) => mesh(new T.BoxGeometry(.75, .3, .36), mat('#2350c8', { emissive: PAL.cobalt, emissiveIntensity: .75, toneMapped: false, roughness: .3 }), x, y, z, g);
const stockpile = (piles, x, y, z) => { const g = new T.Group(); g.position.set(x, y, z); W.root.add(g); mesh(new T.BoxGeometry(2, .2, 1.6), mat('#5b4632'), 0, .1, 0, g); for (let l = 0; l < 3; l++) for (let a = 0; a < 2; a++) for (let b = 0; b < 3 - l; b++) ingot((a - .5) * .85, .36 + l * .32, (b - (2 - l) / 2) * .44, g); const li = new T.PointLight(PAL.cobalt, 34, 12, 1.6); li.position.y = 1.8; g.add(li); piles.push({ x, y, z, g, got: false }); };
const drum = (drums, x, y, z) => { const g = new T.Group(); g.position.set(x, y, z); W.root.add(g); mesh(new T.CylinderGeometry(.34, .34, .8, 14), mat('#223a68', { metalness: .4 }), 0, .4, 0, g); for (const h of [.2, .6]) mesh(new T.TorusGeometry(.35, .045, 6, 18).rotateX(Math.PI / 2), glow(PAL.cobalt), 0, h, 0, g); drums.push({ kind: 'drum', x, y: y + .4, z, home: [x, y, z], g, gone: 0 }); };
// ---------- the harbor at Puerto Cuy ----------
const container = (x, y, z, color, word, turn = false) => { const m = new T.MeshStandardMaterial({ map: ribbed(color, word, x * 7 + z), roughness: .7, metalness: .25 }); return box(turn ? 2.5 : 6, 2.5, turn ? 6 : 2.5, m, x, y, z); };
const lamps = [];
const lamp = (x, y, z, h = 5) => { mesh(new T.CylinderGeometry(.07, .1, h, 6), mat('#2b3133'), x, y + h / 2, z); mesh(new T.BoxGeometry(.7, .16, .4), glow(PAL.lamp), x, y + h, z).castShadow = false; const l = new T.PointLight(PAL.lamp, 60, 22, 1.7); l.position.set(x, y + h - .3, z); const i = lamps.push(l) - 1; if (!COARSE || i % 2 === 0) W.root.add(l); if (i < LAMPS) { lampPos[i].copy(l.position); lampCol[i].set(PAL.lamp); } };
const beam = (a, b, r, m) => { const A = new T.Vector3(...a), B = new T.Vector3(...b), o = mesh(new T.BoxGeometry(r, A.distanceTo(B), r), m, 0, 0, 0); o.position.copy(A).lerp(B, .5); o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), B.clone().sub(A).normalize()); return o; };
const crane = (x, z, reach, hooks) => { const m = mat('#a8842c', { metalness: .3, roughness: .6 }), y = 1.4, t = 11; for (const [a, b] of [[-1.3, -1.3], [1.3, -1.3], [-1.3, 1.3], [1.3, 1.3]]) beam([x + a, y, z + b], [x + a * .5, t, z + b * .5], .28, m); W.solids.push({ x, y, z, w: 1.4, h: 1.2, d: 1.4 }); for (let i = 0; i < 4; i++) beam([x - 1.2, y + i * 2.3, z + 1.2], [x + 1, y + 2.3 + i * 2.3, z + 1], .12, m); beam([x, t, z], [x + reach, t, z], .55, m); beam([x, t + 2.4, z], [x + reach, t + .2, z], .14, m); beam([x, t, z], [x, t + 2.4, z], .3, m); const hx = x + reach * .85; beam([hx, t, z], [hx, 7.4, z], .06, mat('#111')); const k = mesh(new T.TorusGeometry(.42, .11, 8, 20), glow('#d9c25a'), hx, 7, z); hooks.push({ kind: 'hook', x: hx, y: 7, z, m: k }); mesh(new T.SphereGeometry(.16), glow(PAL.red), x + reach, t + .5, z); };

G.harbor = () => {
  W.b = 40; lamps.length = 0; const hooks = [], drums = [], piles = [];
  const conc = new T.MeshStandardMaterial({ map: concrete(20, 5), roughness: .92 }), wood = (a, b) => new T.MeshStandardMaterial({ map: planks(a, b), roughness: .95 });
  const bed = mesh(new T.PlaneGeometry(260, 260).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ map: concrete(40, 40), color: '#4f7a68', roughness: 1 }), 0, -6.6, 0); bed.castShadow = false;
  const r = G.rng(12); for (let i = 0; i < 70; i++) { const x = (r() - .5) * 78, z = -16 + r() * 54; mesh(new T.DodecahedronGeometry(.3 + r() * .9), mat(r() < .3 ? '#7a5c50' : '#3e5a50', { flatShading: true }), x, -6.5, z).castShadow = false; if (i % 2) { const w = mesh(new T.ConeGeometry(.12, 1.5 + r() * 2.2, 4), mat('#2f7a52', { flatShading: true }), x + .8, -5.6, z); w.castShadow = false; w.rotation.z = (r() - .5) * .5; } }
  // quay and piers. The piers stand on posts, so you can swim under them.
  box(90, 8.4, 22, conc, 0, -7, -31); box(90, .25, .5, '#c9a32c', 0, 1.4, -20.3, false);
  const pier = (x, z0, z1) => { const l = z1 - z0; box(6, .7, l, wood(1, l / 4), x, .7, (z0 + z1) / 2); for (let z = z0 + 2; z < z1; z += 4.5) for (const s of [-2.5, 2.5]) { mesh(new T.CylinderGeometry(.28, .32, 8.2, 8), mat('#3a2f25'), x + s, -2.7, z); W.solids.push({ x: x + s, y: -6.8, z, w: .28, h: 7.4, d: .28 }); } for (const s of [-2.7, 2.7]) mesh(new T.CylinderGeometry(.16, .2, .5, 8), mat('#23292b'), x + s, 1.65, z1 - .6); }; pier(-19, -20, 7); pier(17, -20, 1);
  // the freighter Paciencia. Breach out of the water to land on deck.
  const hull = new T.MeshStandardMaterial({ map: ribbed('#5d2f26', '', 5), roughness: .7 }); box(8, 5.2, 24, hull, -4, -2, -4); box(8.1, .5, 24.1, '#d8d2bd', -4, 2.3, -4, false); const bs = new T.Shape(); bs.moveTo(-4, 0); bs.quadraticCurveTo(-3.4, 3.4, 0, 5.4); bs.quadraticCurveTo(3.4, 3.4, 4, 0); mesh(new T.ExtrudeGeometry(bs, { depth: 5.2, bevelEnabled: false, curveSegments: 8 }).rotateX(Math.PI / 2), mat('#5d2f26', { roughness: .7 }), -4, 3.2, 8); W.solids.push({ x: -4, y: -2, z: 9.6, w: 2.6, h: 5.2, d: 1.8 });
  box(6.4, 3, 5, '#c9c5b2', -4, 3.2, -12); box(4.4, 2, 3.4, '#b9b5a3', -4, 6.2, -12.4); mesh(new T.BoxGeometry(4.5, .7, .1), glow('#ffd58a'), -4, 7.4, -10.66); mesh(new T.CylinderGeometry(.6, .7, 2.6, 14), mat('#7a2a22'), -4, 9.3, -13.4); for (const x of [-6, -4, -2]) mesh(new T.CircleGeometry(.3, 16), glow('#ffd58a'), x, 5, -9.48); for (const s of [-7.8, -.2]) for (let z = -8; z < 8; z += 2) mesh(new T.CylinderGeometry(.04, .04, .9), mat('#ddd'), s, 3.65, z);
  container(-4, 3.2, -5.6, '#3e5a4e', 'PACIENCIA');
  // containers: the maze on the quay
  container(-32, 1.4, -24, '#7d3b2a', 'COBAYA'); container(-32, 3.9, -24, '#35555c', ''); container(-25, 1.4, -29, '#8a6d2c', 'NO MIRAR', true); container(-14, 1.4, -30, '#35555c', 'COBAYA'); container(-14, 1.4, -34, '#7d3b2a', ''); container(-14, 3.9, -34, '#4c5a35', 'CUY LINE');
  container(12, 1.4, -26, '#4c5a35', 'CUY LINE', true); container(19, 1.4, -31, '#8a6d2c', ''); container(19, 3.9, -31, '#7d3b2a', 'COBAYA'); container(29, 1.4, -26, '#35555c', 'NO MIRAR', true); container(33, 1.4, -34, '#7d3b2a', '', true);
  for (const [x, y, z] of [[-10, 1.4, -26], [-10.2, 1.4, -27.6], [15, 1.4, -31], [14.6, 1.4, -8], [15.2, 1.4, -10], [-17.4, 1.4, -6], [-21, 1.4, -13], [26, 1.4, -32]]) box(1.4, 1.3, 1.4, wood(1, 1), x, y, z);
  crane(-21, -9, 12, hooks); crane(19, -12, -9, hooks); lamp(-19, 1.4, 5.8); lamp(-26, 1.4, -21); lamp(-8, 1.4, -21.5); lamp(9, 1.4, -21.5); lamp(17, 1.4, -.2); lamp(26, 1.4, -21);
  // breakwater, with a lighthouse that isn't working for you
  for (let i = 0; i < 26; i++) { const x = 26 + r() * 13, z = 14 + r() * 12, s = 1 + r() * 1.4; const o = mesh(new T.DodecahedronGeometry(s), mat('#515a56', { flatShading: true }), x, -.5 + r() * .6, z); o.rotation.set(r() * 3, r() * 3, 0); } W.solids.push({ x: 33, y: -7, z: 20, w: 5.5, h: 8, d: 5 }); mesh(new T.CylinderGeometry(1.2, 1.9, 9, 14), mat('#d6d2c3'), 34, 5, 20); mesh(new T.CylinderGeometry(1.55, 1.75, 1.8, 14), mat('#8e3024'), 34, 4.5, 20); mesh(new T.CylinderGeometry(.9, .9, 1.4, 12), glow('#ffeec0'), 34, 10.2, 20); mesh(new T.ConeGeometry(1.4, 1.2, 14), mat('#8e3024'), 34, 11.5, 20); W.solids.push({ x: 34, y: 1, z: 20, w: 1.6, h: 11, d: 1.6 });
  submarine(0, 33);
  // hills, town and the man himself
  for (let i = 0; i < 9; i++) { const o = mesh(new T.ConeGeometry(38 + r() * 26, 20 + r() * 26, 9), mat('#0f2b2b', { flatShading: true }), -150 + i * 38, 0, -118 - r() * 30); o.castShadow = false; } const win = new T.InstancedMesh(new T.BoxGeometry(.5, .6, .1), new T.MeshBasicMaterial({ color: '#ffc985' }), 170), q = new T.Object3D(); for (let i = 0; i < 170; i++) { const g = (r() + r() - 1) * 75; q.position.set(g, 2.5 + r() * 9, -52 - r() * 22); q.scale.setScalar(.6 + r() * .7); q.updateMatrix(); win.setMatrixAt(i, q.matrix); } W.root.add(win); for (let i = 0; i < 26; i++) { const h = 5 + r() * 9; mesh(new T.BoxGeometry(5 + r() * 4, h, 6), mat('#16292d'), (r() - .5) * 140, h / 2, -60 - r() * 18).castShadow = false; }
  const sign = mesh(new T.PlaneGeometry(17, 8.5), new T.MeshStandardMaterial({ map: poster(), emissive: '#ffffff', emissiveMap: poster(), emissiveIntensity: .55 }), 16, 13, -41); sign.castShadow = false; for (const s of [-6, 6]) beam([16 + s, 1.4, -41.5], [16 + s, 16, -41.5], .4, mat('#22292a'));
  for (let i = 0; i < 27; i++) for (const [x, z] of [[-39 + i * 3, 39.5], [-39.5, -18 + i * 2.2], [39.5, -18 + i * 2.2]]) if (Math.abs(z) < 41) mesh(new T.SphereGeometry(.3, 10, 8), mat('#c4502c'), x, .05, z).castShadow = false;   // net floats mark the edge
  // cobalt
  for (const q of [[-19, 1.4, 3.6], [-4, 3.2, 3], [24.5, 1.4, -34]]) stockpile(piles, ...q);
  for (const q of [[-19, -2.6, -4], [17, -2.6, -8], [-12, -2.6, 14], [9, -2.6, 12], [30, 1, 16.6], [2, 1.4, -23.5], [-28, 1.4, -34]]) drum(drums, ...q);
  // the charging tower and its shield
  const tw = new T.Group(); tw.position.set(1, 1.4, -34); W.root.add(tw); mesh(new T.CylinderGeometry(1.1, 2, 8, 8), mat('#3a4447', { flatShading: true, metalness: .3 }), 0, 4, 0, tw); mesh(new T.CylinderGeometry(2.6, 1.4, 1.2, 8), mat('#2b3335', { flatShading: true }), 0, 8.4, 0, tw); const core = mesh(new T.SphereGeometry(1, 20, 14), glow(PAL.red), 0, 9.9, 0, tw); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; mesh(new T.BoxGeometry(.2, .2, 2.2), mat('#59666a'), Math.sin(a) * 2.6, 6 - i % 2, Math.cos(a) * 2.6, tw).rotation.y = a; } const shield = mesh(new T.SphereGeometry(6.6, 32, 20), new T.MeshBasicMaterial({ color: PAL.cobalt, transparent: true, opacity: .16, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }), 0, 4.6, 0, tw); shield.castShadow = shield.receiveShadow = false; const ts = { x: 1, y: 1.4, z: -34, w: 1.7, h: 9, d: 1.7 }; W.solids.push(ts);
  return { hooks, drums, piles, tower: { x: 1, y: 6, z: -34, g: tw, core, shield, solid: ts, down: false } };
};
// Presidente-Almirante Cuy. Cobaya is Spanish for guinea pig, and so is he.
let posterMap; const poster = () => posterMap ||= paint(1024, 512, (x, w, h) => {
  x.fillStyle = '#b8402c'; x.fillRect(0, 0, w, h); x.fillStyle = '#d9b45a'; for (let i = 0; i < 18; i++) { x.save(); x.translate(270, 330); x.rotate(i / 18 * TAU); x.fillRect(0, -16, 700, 32); x.restore(); } const e = (c, a, b, p, q, r = 0) => { x.fillStyle = c; x.beginPath(); x.ellipse(a, b, p, q, r, 0, 7); x.fill(); };
  e('#26424a', 270, 560, 230, 170); e('#d8b23c', 90, 450, 70, 26, -.3); e('#d8b23c', 450, 450, 70, 26, .3); e('#7a4a26', 135, 250, 42, 54, -.5); e('#7a4a26', 405, 250, 42, 54, .5); e('#a8683a', 270, 320, 160, 150); e('#f3e6cc', 270, 370, 78, 110); e('#140e0a', 192, 292, 22, 25); e('#140e0a', 348, 292, 22, 25); e('#fff', 199, 284, 7, 7); e('#fff', 355, 284, 7, 7); e('#d98a80', 270, 345, 24, 16); x.fillStyle = '#fffbe9'; x.fillRect(255, 392, 14, 26); x.fillRect(271, 392, 14, 26);
  e('#1d3138', 270, 190, 190, 44); x.fillStyle = '#1d3138'; x.beginPath(); x.moveTo(90, 180); x.quadraticCurveTo(270, 20, 450, 180); x.fill(); e('#d8b23c', 270, 145, 26, 26); x.fillStyle = '#d8b23c'; x.fillRect(100, 176, 340, 12); for (let i = 0; i < 5; i++) e('#d8b23c', 180 + i * 45, 480, 14, 14);
  x.fillStyle = '#fff3d6'; x.font = '96px "Saira Stencil One", Impact, sans-serif'; x.textAlign = 'center'; x.fillText('MÁS OJOS', 740, 220); x.fillText('MÁS AMOR', 740, 330); x.font = '600 34px Saira, sans-serif'; x.fillText('Presidente-Almirante Cuy', 740, 410);
});
