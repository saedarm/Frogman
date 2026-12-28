// Game: rules, player, drones, boss, HUD and camera.
'use strict';
G.lockMouse = true; G.yaw = 0; G.pitch = .2;
G.blurb = 'Navy SEALs call their divers frogmen. Somebody in personnel took that literally.';
Object.assign(I.MAP, { ShiftLeft: 'dive', KeyC: 'dive', KeyF: 'fire', KeyR: 'ride', KeyU: 'gear' });
const HALF = .4, DEEP = -3, FLOAT = -.5, MAXHP = 5, RELOAD = 2, HUNT = 11, ROPE = 4.3;             // numbers worth tuning
let L, boss, bullets, shells, drones, alarm, lastSeen, tongue, target, reload, toastT = 0, chaseT = 0, called = false, saveT = 0;
// What cobalt buys instead of a rocket. Two levels each.
const GEAR = { legs: ['Spring legs', 'Jump and leap higher'], tongue: ['Longer tongue', 'Grab and swing from further away'], lungs: ['Bigger lungs', 'Stay under longer'], skin: ['Wet camouflage', 'Drones take longer to notice you'], bang: ['Fatter warhead', 'Bigger explosions'] }, COST = [4, 7];
const up = k => G.save.up[k] || 0, radio = lines => { if (!lines) return; const t = lines[0][1]; toast(t); toastT = 5.5; S.voice(t); };
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const mid = p => V(p.x, p.y + .5, p.z);

// ---------- mouse buttons: left is tongue, right is rocket ----------
let noLock = false; document.addEventListener('pointerlockerror', () => { noLock = true; }); addEventListener('contextmenu', e => e.preventDefault());
view.addEventListener('mousedown', e => { if (G.mode !== 'play' || !(document.pointerLockElement === view || noLock)) return; if (e.button === 0) I.hit.use = true; if (e.button === 2) I.hit.fire = true; });

// ---------- small helpers ----------
const toast = t => { show('#toast', t); toastT = 3.6; };
const clear = (a, b) => { const n = Math.ceil(a.distanceTo(b) / .6), q = V(); for (let i = 1; i < n; i++) { q.lerpVectors(a, b, i / n); if (W.solids.some(s => hits(s, q.x, q.y, q.z, .02, .04))) return false; } return true; };
const hits = (s, x, y, z, r, h) => Math.abs(x - s.x) < s.w + r && Math.abs(z - s.z) < s.d + r && y < s.y + s.h - .001 && y + h > s.y + .001;
const pitchNow = () => G.p.under ? clamp(G.pitch, -.45, .35) : G.pitch;
const look = () => { const a = pitchNow() - .06; return V(-Math.sin(G.yaw) * Math.cos(a), -Math.sin(a), -Math.cos(G.yaw) * Math.cos(a)); };
const hidden = () => G.p.y < -1.2;
const flash = (x, y, z, r, color) => { const o = mesh(new T.SphereGeometry(1, 18, 12), new T.MeshBasicMaterial({ color, transparent: true, blending: T.AdditiveBlending, depthWrite: false }), x, y, z); o.castShadow = o.receiveShadow = false; let t = 0; const f = dt => { t += dt * 2.6; o.scale.setScalar(r * Math.min(1, .3 + t * 1.4)); o.material.opacity = Math.max(0, 1 - t); if (t > 1) { W.root.remove(o); o.geometry.dispose(); o.material.dispose(); W.ticks.splice(W.ticks.indexOf(f), 1); } }; W.ticks.push(f); };

// ---------- the first harbor's drone routes ----------
const ROUTES = [ // kind, height, speed, points
  ['scout', 5.4, 2.4, [[-24, 2], [-13, 2], [-13, -12], [-24, -12]]], ['scout', 6, 2.8, [[8, 8], [-12, 14], [-12, 20], [8, 18]]], ['scout', 7.4, 2.2, [[-8, 6], [0, 6], [0, -8], [-8, -8]]], ['scout', 5.8, 2.6, [[24, -4], [11, -4], [11, -17], [24, -17]]],
  ['scout', 5.6, 2.6, [[-30, -18], [-8, -18], [-8, -28], [-28, -28]]], ['scout', 5.8, 2.6, [[34, -30], [20, -36], [16, -24], [32, -20]]], ['scout', 6, 2.4, [[26, 6], [12, 10], [14, 22], [26, 10]]],
  ['gunner', 7, 1.8, [[8, -24], [-8, -24], [-8, -38], [9, -38]]], ['gunner', 6.6, 1.8, [[28, -22], [16, -22], [24, -30], [34, -30]]], ['gunner', 8.4, 1.7, [[-13, -2], [5, -2], [5, -14], [-13, -14]]],
];
const addDrone = ([kind, h, speed, pts], i = 0) => { const range = kind === 'gunner' ? 17 : 14; const d = { kind, h, speed, pts, range, i: 0, hp: kind === 'scout' ? 1 : 2, alert: 0, chase: false, cd: 1.5, dir: 0, tilt: .75, t: i * 1.7, x: pts[0][0], y: h, z: pts[0][1], ...(kind === 'sub' ? makeSub() : makeDrone(kind, range, HALF)) }; d.g.position.set(d.x, d.y, d.z); if (d.cone) d.cone.rotation.x = d.tilt; drones.push(d); return d; };
// A level is an object: where you start, what is in it, what the goal is and what happens every frame.
const level = build => {
  boss = G.boss = null; bullets = []; shells = []; drones = []; alarm = chaseT = 0; called = false; lastSeen = V(); tongue = null; target = null; reload = 0; AIR.set('#12313c'); sky.material.color.set('#ffffff'); wasUnder = null;
  L = G.L = { drums: [], hooks: [], piles: [], extra: [], routes: [], ...build() }; const s = L.spawn; L.home = { ...s }; L.routes.forEach(addDrone);
  G.p = { a: makeToad(), x: s.x, y: s.y, z: s.z, vx: 0, vy: 0, vz: 0, dir: s.dir, r: .42, h: .85, ground: true, water: false, under: false, coyote: 0, want: 0, hp: MAXHP, air: 1, safeT: 0, ride: 0, squash: 0, rocket: true, cobalt: G.save.bag || 0, piles: 0, downs: 0, seen: 0, pull: null, swing: null };
  G.p.a.root.position.set(s.x, s.y, s.z); G.p.a.root.rotation.y = s.dir; G.yaw = s.dir + Math.PI; G.pitch = .2; G.snap = true; const c = G.save.cp;
  if (c && c.room === G.room) { G.time = c.t; Object.assign(G.p, { cobalt: c.cobalt, rocket: c.rocket, seen: c.seen, downs: c.downs }); G.p.a.rocket.visible = c.rocket; L.restore?.(c.at || {}); }
  else { G.save.start = { up: { ...G.save.up }, bag: G.save.bag || 0 }; if (L.intro) G.after(.3, () => { if (G.mode === 'play') UI.say(L.intro); }); } goal();
};
// Progress is saved as you go: at every goal, every purchase, and every few quiet seconds.
G.check = () => { const p = G.p; if (!L || !G.room || G.mode === 'end') return; G.save.cp = { room: G.room, t: G.time, cobalt: p.cobalt, rocket: p.rocket, seen: p.seen, downs: p.downs, at: L.state?.() || {} }; G.keep(); };
const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
G.win = (title, text, next) => { const p = G.p, b = G.save.flags.best ||= {}; b[G.room] = Math.min(b[G.room] ?? 1e9, G.time); const stats = `Time ${clock(G.time)}, best ${clock(b[G.room])}. Times spotted: ${p.seen}. Times fished out: ${p.downs}.`; if (!next) { G.save.cp = null; return UI.end(title, `${text} ${stats}`); } Object.assign(G.save, { room: next, cp: null, bag: p.cobalt }); G.mode = 'end'; G.keep(); document.exitPointerLock?.(); UI.menu(`<h1>${title}</h1><p>${text} ${stats}</p><button data-do="next">Next level</button><button class="quiet" data-do="title">Title</button>`); };
const goal = () => UI.goal(boss && boss.goal ? boss.goal() : L.goal());
const marker = () => boss ? (boss.state === 'free' ? null : boss) : L.marker();

// ---------- spending cobalt ----------
const gear = () => { if (alarm > 0) return toast('Not while they are looking for you'), S.bad(); G.mode = 'gear'; I.k = {}; document.exitPointerLock?.(); shop(); };
const shop = () => UI.menu(`<h1>Gear</h1><p>You have <b>${G.p.cobalt}</b> cobalt. A rocket costs ${RELOAD}.</p><div class="shop">${Object.entries(GEAR).map(([k, [n, t]]) => { const l = up(k), c = COST[l]; return `<button data-buy="${k}"${!c || c > G.p.cobalt ? ' disabled' : ''}><span>${n}${l ? `, level ${l}` : ''}<br><small>${t}</small></span><b>${c ? c + ' cobalt' : 'Full'}</b></button>`; }).join('')}</div><button data-do="resume">Back to it</button>`);
$('#menu').addEventListener('click', e => { const k = e.target.closest?.('[data-buy]')?.dataset.buy; if (!k || G.mode !== 'gear') return; const c = COST[up(k)]; if (!c || c > G.p.cobalt) return; G.p.cobalt -= c; G.save.up[k] = up(k) + 1; S.good(); S.croak(.4, 1.2, .7); G.check(); shop(); });

// ---------- getting hurt ----------
G.hurt = (from, n = 1) => {
  const p = G.p; if (p.safeT > 0 || p.ride > 0 || G.mode !== 'play') return; p.hp -= n; p.safeT = 1.1; p.pull = p.swing = null; S.bad(); burst(p.x, p.y + .5, p.z, 10, '#ff8a6a', 4, 4); $('#hurt').classList.remove('on'); void $('#hurt').offsetWidth; $('#hurt').classList.add('on');
  if (from) { const a = Math.atan2(p.x - from.x, p.z - from.z); p.vx += Math.sin(a) * 6; p.vz += Math.cos(a) * 6; }
  if (p.hp > 0) return; p.downs++; alarm = 0; bullets.forEach(b => W.root.remove(b.m)); bullets = []; Object.assign(p, { x: L.spawn.x, y: L.spawn.y, z: L.spawn.z, vx: 0, vy: 0, vz: 0, hp: MAXHP, air: 1, under: false, water: false, ride: 0, safeT: 3, cobalt: Math.floor(p.cobalt / 2), rocket: true }); p.a.rocket.visible = true; p.dir = L.spawn.dir; G.yaw = p.dir + Math.PI; chaseT = 0; G.snap = true; boss?.calm(); for (const d of [...drones]) if (d.extra) { W.root.remove(d.g); drones.splice(drones.indexOf(d), 1); d.dead = true; } for (const d of drones) { d.chase = false; d.alert = 0; }
  UI.say(SAY.down[(p.downs - 1) % 3]); toast('You lost half your cobalt');
};
const kill = d => { if (d.dead) return; d.dead = true; W.root.remove(d.g); if (d.wave) W.root.remove(d.wave); drones.splice(drones.indexOf(d), 1); burst(d.x, d.y, d.z, 26, '#ffb46a', 7, 6); burst(d.x, d.y, d.z, 10, '#6a6f72', 3, 5, 3, 1.4); G.kills = (G.kills || 0) + 1; };
const explode = q => {
  const p = G.p, R0 = 4.6 + up('bang') * 1.2; flash(q.x, q.y, q.z, R0, '#ffb060'); burst(q.x, q.y, q.z, 60, '#ffc27a', 12, 10, 14, 1); burst(q.x, q.y, q.z, 30, '#5d6468', 6, 7, 2, 2); if (q.y < 2) burst(q.x, .1, q.z, 40, '#cfeef0', 6, 13, 16, 1.2); S.boom(); G.shake = .5;
  for (const d of [...drones]) if (dist(d, q) < R0 + .6) kill(d);
  L.boom?.(q, R0);
  if (boss && dist(boss, q) < R0 + 1.2) boss.snap('rocket');
  if (p.ride <= 0 && dist(mid(p), q) < R0) { const v = mid(p).sub(V(q.x, q.y - .8, q.z)).normalize(); p.vx += v.x * 9; p.vz += v.z * 9; p.vy = Math.max(p.vy, 13); p.ground = false; p.under = false; }     // rocket jump, no damage
  if (q.y < 8) { alarm = Math.max(alarm, 7); lastSeen.set(q.x, q.y, q.z); }
};
const towerDown = () => { const t = L.tower; t.down = true; W.solids.splice(W.solids.indexOf(t.solid), 1); t.shield.visible = false; for (let i = 0; i < 5; i++) G.after(i * .25, () => { flash(t.x + (i % 3 - 1) * 2, 3 + i * 2, t.z, 5, '#ff9050'); burst(t.x, 3 + i * 2, t.z, 30, '#ffb46a', 10, 9); S.boom(); G.shake = .5; }); let a = 0; W.ticks.push(dt => { a = Math.min(1.5, a + dt * (.15 + a)); t.g.rotation.x = -a; if (a >= 1.5) t.core.visible = false; }); G.check(); goal(); for (const d of [...drones]) if (d.kind === 'scout') G.after(.4 + Math.random() * 1.6, () => kill(d)); G.after(3.2, bossIn); };

// ---------- the tongue ----------
const reach = () => 11 + up('tongue') * 2.5;
const findTarget = () => {
  const p = G.p, f = look(), m = mid(p), list = [...drones, ...L.hooks, ...L.drums.filter(d => d.gone <= 0), ...L.extra.filter(o => !o.off)]; if (boss && boss.licks()) list.push(boss); let best = null, bs = .8;
  for (const o of list) { const v = V(o.x - m.x, o.y - m.y, o.z - m.z), d = v.length(); if (d > 34) continue; const a = f.angleTo(v.multiplyScalar(1 / d)), s = a + d * .008 - (o === boss ? .12 : 0); if (s < bs && a < (d < 5 ? 1.4 : .55) && clear(m, V(o.x, o.y, o.z))) { bs = s; best = o; } } return best && { o: best, d: dist(best, m), near: dist(best, m) < reach() };
};
const lick = () => { if (G.p.swing) return letGo(); if (tongue || G.p.ride > 0) return; const o = target?.near ? target.o : null, m = mid(G.p); tongue = { o, t: 0, end: o ? V(o.x, o.y, o.z) : m.add(look().multiplyScalar(reach() * .7)) }; S.tongue(); };
const stepTongue = dt => {
  const p = G.p, a = p.a; if (!tongue) { a.tongue.visible = a.tip.visible = false; return; } const q = tongue; q.t += dt; const from = V(p.x + Math.sin(p.dir) * .75, p.y + .6, p.z + Math.cos(p.dir) * .75), o = q.o; if (o && !o.dead && !q.eat) q.end.set(o.x, o.y, o.z);
  let k = p.pull || p.swing ? 1 : q.t < .1 ? q.t / .1 : q.t < .16 ? 1 : 1 - (q.t - .16) / .16;
  if (q.t >= .1 && !q.hit) { q.hit = true; if (o && !o.dead) { if (o.kind === 'scout') q.eat = V(o.x, o.y, o.z); else if (o.kind === 'drum') q.eat = V(o.x, o.y, o.z); else if (o === boss) boss.snap('tongue'); else if (o.act) { o.act(); S.clank(); } else if (o.kind === 'hook') { p.swing = { o, len: Math.max(ROPE, dist(o, mid(p))) }; p.under = p.breach = false; p.ground = false; S.creak(); } else { p.pull = { o, t: 1.1 }; if (o.kind !== 'sub') p.under = false; p.ground = false; } } else if (o == null) S.blip(); }
  if (q.eat && o && !o.dead) { const e = clamp(1 - k, 0, 1), at = q.eat.clone().lerp(from, e); if (o.kind === 'drum') { o.g.position.set(at.x, at.y - .4, at.z); } else { Object.assign(o, { x: at.x, y: at.y, z: at.z }); o.g.scale.setScalar(1 - e * .7); } q.end.copy(q.eat); if (q.t >= .32) { if (o.kind === 'drum') { o.gone = 22; o.g.visible = false; gain(2); } else { kill(o); gain(1); G.ate = true; p.hp = Math.min(MAXHP, p.hp + .5); } S.gulp(); p.squash = .15; } }
  const end = from.clone().lerp(q.end, clamp(k, 0, 1)); a.tongue.visible = a.tip.visible = true; a.tongue.position.copy(from); a.tongue.lookAt(end); a.tongue.scale.set(1, 1, Math.max(.01, from.distanceTo(end))); a.tip.position.copy(end); if (!p.pull && !p.swing) p.dir += angDiff(p.dir, Math.atan2(q.end.x - p.x, q.end.z - p.z)) * Math.min(1, dt * 25); if (q.t > .32 && !p.pull && !p.swing) tongue = null;
};
const gain = n => { G.p.cobalt += n; toast(`+${n} cobalt`); };

// ---------- the rocket ----------
const launch = (from, dir, aim) => { const m = makeRocket(W.root); m.position.copy(from); shells.push({ m, p: from.clone(), v: dir.clone().multiplyScalar(30), t: 3, aim }); G.p.rocket = false; G.p.a.rocket.visible = false; reload = 0; };
const aimPoint = () => { const f = look(), m = mid(G.p); let best = null, bs = .22; const list = [...drones]; if (boss && boss.state !== 'free') list.push(boss); list.push(...(L.aims?.() || [])); for (const o of list) { const v = V(o.x, o.y, o.z).sub(m), d = v.length(), a = f.angleTo(v); if (d < 60 && a < bs) { bs = a; best = o; } } return best; };
const fire = () => { const p = G.p; if (!p.rocket) { if (reload > 0) return; if (p.cobalt < RELOAD) { S.bad(); return toast(`A rocket costs ${RELOAD} cobalt. Eat a scout or grab a blue drum.`); } p.cobalt -= RELOAD; reload = .9; S.load(); return toast('Loading a rocket'); } const o = aimPoint(), m = mid(p).add(V(0, .6, 0)), d = o ? V(o.x, o.y, o.z).sub(m).normalize() : look(); launch(m, d, o); p.dir = Math.atan2(d.x, d.z); S.fire(); if (!p.water) { p.vx -= d.x * 4; p.vz -= d.z * 4; } };
const ride = () => { const p = G.p; if (p.ride > 0) return; if (!p.rocket) return fire(); p.ride = 2.6; p.under = false; p.pull = p.swing = null; p.ground = false; tongue = null; S.fire(); };
const stepShells = dt => { for (const s of [...shells]) { s.t -= dt; if (s.aim && !s.aim.dead && !(s.aim === boss && boss.dodges())) { const w = V(s.aim.x, s.aim.y, s.aim.z).sub(s.p).normalize().multiplyScalar(30); s.v.lerp(w, 1 - Math.exp(-dt * 5)); } let boom = s.t <= 0 || s.p.y < -6.4; for (let i = 0; i < 3 && !boom; i++) { s.p.addScaledVector(s.v, dt / 3); boom = W.solids.some(q => hits(q, s.p.x, s.p.y, s.p.z, .1, .1)) || drones.some(d => dist(d, s.p) < 1.3) || boss && boss.state !== 'free' && dist(boss, s.p) < 2.6 || !!L.touch?.(s.p, .3); } s.m.position.copy(s.p); s.m.lookAt(s.p.clone().add(s.v)); burst(s.p.x, s.p.y, s.p.z, 2, s.p.y < 0 ? '#cfeef0' : '#ffb46a', 1, 1, 0, .6); if (boom) { W.root.remove(s.m); shells.splice(shells.indexOf(s), 1); explode(s.p); } } };

// ---------- moving the toad ----------
const slide = (p, dt) => { for (const k of ['x', 'z']) { const n = { x: p.x, z: p.z }; n[k] = clamp(n[k] + p['v' + k] * dt, -39, 39); if (!W.solids.some(s => hits(s, n.x, p.y, n.z, p.r, p.h))) p[k] = n[k]; else { p['v' + k] = 0; p.bump = true; } } const y = clamp(p.y + p.vy * dt, -6.4, 30), f = W.solids.filter(s => hits(s, p.x, y, p.z, p.r, p.h)); if (!f.length) { p.y = y; return false; } if (p.vy <= 0) { p.y = Math.max(...f.filter(s => s.y + s.h <= p.y + .6).map(s => s.y + s.h), -7); if (p.y === -7) p.y = y; p.vy = 0; return true; } p.vy = 0; p.bump = true; return false; };
const splash = p => { burst(p.x, .05, p.z, 34, '#d6f2f2', 4, 8, 16, .9); S.splash(); };
const letGo = () => { const p = G.p; if (!p.swing) return; p.swing = null; tongue = null; p.vy = Math.max(0, p.vy) * 1.05 + 6.5; const h = Math.hypot(p.vx, p.vz), k = Math.min(1.25, 14 / (h || 1)); p.vx *= k; p.vz *= k; S.jump(); };
const movePlayer = dt => {
  const p = G.p, ax = I.axes(), c = Math.cos(G.yaw), s = Math.sin(G.yaw); p.safeT -= dt; p.bump = false;
  if (p.ride > 0) { // strapped in
    p.ride -= dt; const f = look(); p.vx = lerp(p.vx, f.x * 20, dt * 6); p.vy = lerp(p.vy, f.y * 20, dt * 6); p.vz = lerp(p.vz, f.z * 20, dt * 6); p.dir = Math.atan2(p.vx, p.vz); const n = p.ride < 2.45; slide(p, dt / 2); slide(p, dt / 2); burst(p.x - p.vx * .05, p.y + 1, p.z - p.vz * .05, 3, '#ffb46a', 1.5, 1, 0, .6);
    const q = mid(p), near = drones.some(d => dist(d, q) < 1.7) || boss && boss.state !== 'free' && dist(boss, q) < 3 || !!L.touch?.(q, 1.2); if (n && I.hit.jump) { p.ride = 0; launch(q.add(V(0, .7, 0)), f, aimPoint()); p.vy = 11; S.jump(); I.hit.jump = false; } else if (n && (p.bump || near)) { p.ride = 0; p.rocket = false; p.a.rocket.visible = false; reload = 0; p.safeT = .8; explode(q); p.vx *= -.5; p.vz *= -.5; p.vy = 12; } else if (p.ride <= 0) launch(q.add(V(0, .7, 0)), f, aimPoint());
  } else if (p.swing) { // hanging from a hook: gravity, a push from the stick, and a rope that only pulls
    const w = p.swing, o = w.o; w.len = Math.max(Math.min(w.len, ROPE), w.len - dt * 9); p.vx += (ax.x * c + ax.y * s) * 15 * dt; p.vz += (ax.y * c - ax.x * s) * 15 * dt; p.vy -= 22 * dt; const damp = 1 - dt * .12; p.vx *= damp; p.vz *= damp; const v = V(p.x - o.x, p.y + .5 - o.y, p.z - o.z), d = v.length() || 1, n = v.multiplyScalar(1 / d), out = p.vx * n.x + p.vy * n.y + p.vz * n.z; if (d > w.len && out > 0) { p.vx -= n.x * out; p.vy -= n.y * out; p.vz -= n.z * out; }
    if (Math.hypot(p.vx, p.vz) > .5) p.dir += angDiff(p.dir, Math.atan2(p.vx, p.vz)) * Math.min(1, dt * 8); slide(p, dt); const gap = d - w.len; if (gap > 0) { const k = { vx: p.vx, vy: p.vy, vz: p.vz }, q = -Math.min(gap / dt, 13); p.vx = n.x * q; p.vy = n.y * q; p.vz = n.z * q; slide(p, dt); Object.assign(p, k); } if (I.hit.jump) letGo();
  } else if (p.pull) { // hauled in by the tongue
    const o = p.pull.o; p.pull.t -= dt; p.ground = false; const v = V(o.x, o.y - .4, o.z).sub(V(p.x, p.y, p.z)), d = v.length(); v.multiplyScalar(24 / d); p.vx = v.x; p.vy = v.y; p.vz = v.z; p.dir = Math.atan2(v.x, v.z); slide(p, dt); if (d < 1.5 || p.pull.t <= 0 || o.dead) { p.pull = null; tongue = null; p.vy = o.kind === 'sub' ? 3 : 11; p.vx *= .35; p.vz *= .35; if (d < 1.7 && !o.dead) { o.hp--; S.clank(); burst(o.x, o.y, o.z, 14, '#ffd27a', 5, 4); if (o.hp <= 0) { kill(o); gain(3); } else { o.stun = 1.6; } } }
  } else {
    const sp = p.water ? (p.under ? 6.2 : 4.6) : 6.4, tx = (ax.x * c + ax.y * s) * sp, tz = (ax.y * c - ax.x * s) * sp, grip = 1 - Math.exp(-dt * (p.ground ? 12 : p.water ? 5 : 3)); p.vx = lerp(p.vx, tx, grip); p.vz = lerp(p.vz, tz, grip); if (Math.hypot(ax.x, ax.y) > .1) p.dir += angDiff(p.dir, Math.atan2(tx, tz)) * (1 - Math.exp(-dt * 10));
    if (p.water) {
      if (I.hit.dive) { p.under = !p.under; if (p.under) splash(p); }
      if (I.hit.jump) { if (p.under || p.y < -1) { p.under = false; p.breach = true; } else { p.vy = 11 + up('legs'); p.water = false; splash(p); S.jump(); } }
      if (p.breach) { p.vy = lerp(p.vy, 14, dt * 12); if (p.y > -.4) { p.vy = 13.6 + up('legs') * 1.3; p.breach = false; p.water = false; splash(p); S.jump(); } } else if (p.water) p.vy = lerp(p.vy, clamp(((p.under ? DEEP : FLOAT) - p.y) * 4, -6, 6), 1 - Math.exp(-dt * 7));
    } else {
      p.coyote = p.ground ? .12 : p.coyote - dt; p.want = I.hit.jump ? .13 : p.want - dt; if (p.want > 0 && p.coyote > 0) { p.vy = 10.4 + up('legs') * 1.2; p.want = p.coyote = 0; p.ground = false; S.jump(); } p.vy = Math.max(p.vy - 22 * dt, -26);
    }
    const was = p.ground, fall = p.vy; p.ground = slide(p, dt) && !p.water; if (p.ground && !was && fall < -4) { S.land(); p.squash = .12; burst(p.x, p.y + .05, p.z, 6, '#8a8a80', 2, 1.5); } if (p.breach && p.bump) p.breach = false;
    if (!p.water && p.y < FLOAT + .1 && p.vy <= 0) { p.water = true; p.ground = false; p.under = false; splash(p); p.vy *= .35; } if (p.water && p.y > .15) p.water = false;
  }
  if (p.ride > 0 || p.pull || p.swing) p.water = p.y < FLOAT; const wet = p.y < -1.1; p.air = clamp(p.air + (wet ? -dt / (18 + up('lungs') * 9) : dt / 2.5), 0, 1); if (p.air <= 0 && p.under) { p.under = false; toast('Out of air'); S.bad(); } if (wet && Math.random() < dt * 5) burst(p.x, p.y + .8, p.z, 1, '#bfeeee', .3, .5, -3, .7);
  if (reload > 0 && (reload -= dt) <= 0) { p.rocket = true; p.a.rocket.visible = true; S.good(); }
  p.a.root.position.set(p.x, p.y, p.z); p.a.root.rotation.y = p.dir; p.a.root.visible = !(p.safeT > 0 && p.safeT < 3 && Math.sin(p.safeT * 40) > .55); poseToad(p.a, p, dt);
};

// ---------- drones ----------
const shoot = (from, sp = 14, off = 0, dmg = 1) => { const p = mid(G.p), f = V(from.x, from.y - .2, from.z), lead = p.distanceTo(f) / sp * .8, d = p.add(V(G.p.vx * lead, 0, G.p.vz * lead)).sub(f).normalize(); if (off) d.applyAxisAngle(V(0, 1, 0), off); const m = mesh(new T.SphereGeometry(.17, 10, 8), glow(PAL.red), f.x, f.y, f.z); m.castShadow = false; bullets.push({ m, v: d.multiplyScalar(sp), t: 3.5, dmg }); S.shot(); };
const stepBullets = dt => { const p = G.p; for (const b of [...bullets]) { b.t -= dt; b.m.position.addScaledVector(b.v, dt); const q = b.m.position; let end = b.t <= 0 || q.y < -.9; if (q.y < 0 && q.y > -.3) burst(q.x, 0, q.z, 2, '#d6f2f2', 1, 4); if (!end && q.distanceTo(mid(p)) < .68) { G.hurt(q, b.dmg); end = true; } if (!end && W.solids.some(s => hits(s, q.x, q.y, q.z, .05, .1))) { burst(q.x, q.y, q.z, 5, '#ffb46a', 3, 3); end = true; } if (end) { W.root.remove(b.m); const i = bullets.indexOf(b); if (i >= 0) bullets.splice(i, 1); } } };
const YEL = new T.Color('#ffd27a'), RED = new T.Color(PAL.red);
const stepDrones = dt => {
  const p = G.p, m = mid(p), hide = hidden(); let peak = 0; alarm -= dt; if (alarm > 0) chaseT += dt; else { chaseT = 0; called = false; }
  if (chaseT > 4.5 && !called && !hide && L.base && !boss && drones.length < 18) { called = true; if (!G.save.flags.backup) { G.save.flags.backup = 1; radio(SAY.backup); } else toast('Backup is coming'); S.alarm(); const b = L.base; for (const k of ['gunner', 'scout', 'scout']) { const d = addDrone([k, 6.5, 2.4, [[b.x, b.z], [b.x + 8, b.z + 9], [b.x - 8, b.z + 9]]], Math.random() * 3); d.x += Math.random() * 4; d.y = 12; d.extra = true; } }
  for (const d of [...drones]) {
    if (tongue?.eat && tongue.o === d) continue; if (d.kind === 'sub') { stepSub(d, dt); continue; } d.t += dt; d.stun = (d.stun || 0) - dt; if (d.stun > 0) { d.g.rotation.z = Math.sin(d.t * 40) * .3; continue; }
    const v = V(p.x - d.x, m.y - d.y, p.z - d.z), far = v.length(); d.chase = !d.blind && alarm > 0 && Math.hypot(lastSeen.x - d.x, lastSeen.z - d.z) < 45;
    const ax = V(Math.sin(d.dir) * Math.cos(d.tilt), -Math.sin(d.tilt), Math.cos(d.dir) * Math.cos(d.tilt)); let see = !d.blind && !hide && p.safeT < 1.5 && far < d.range && ax.angleTo(v) < HALF && clear(V(d.x, d.y - .5, d.z), m); d.see = see;
    if (see) { d.alert += dt * (1.9 - far / d.range) * (p.water ? .75 : 1) * (1 + Math.min(p.cobalt, 10) * .04) * 1.9 * (1 - up('skin') * .22); if (d.alert >= 1) { d.alert = 1; if (alarm <= 0) { S.alarm(); p.seen++; toast('Spotted. Get underwater and stay there.'); } alarm = HUNT; lastSeen.set(p.x, p.y, p.z); } } else d.alert = Math.max(0, d.alert - dt * .4); peak = Math.max(peak, d.alert);
    let tx, tz, ty = d.h, sp = d.speed; if (d.chase) { const a = Math.atan2(d.x - lastSeen.x, d.z - lastSeen.z) + Math.sin(d.t * .5) * .5; tx = lastSeen.x + Math.sin(a) * 7; tz = lastSeen.z + Math.cos(a) * 7; sp = d.kind === 'gunner' ? 5.4 : 7; ty = Math.max(5, lastSeen.y + 4.6); d.dir += angDiff(d.dir, Math.atan2(lastSeen.x - d.x, lastSeen.z - d.z) + (see ? 0 : Math.sin(d.t * 1.7) * .5)) * Math.min(1, dt * 4); d.tilt = lerp(d.tilt, clamp(Math.atan2(d.y - lastSeen.y, Math.hypot(lastSeen.x - d.x, lastSeen.z - d.z)), .3, 1.3), dt * 3); d.cd -= dt; if (d.cd <= 0 && see) { d.cd = d.kind === 'gunner' ? 1.35 : 2; shoot(d, 15, 0, d.kind === 'gunner' ? 1.5 : 1); if (d.kind === 'gunner') G.after(.18, () => { if (!d.dead) shoot(d, 15, 0, 1); }); } }
    else { const [a, b] = d.pts[d.i]; tx = a; tz = b; if (Math.hypot(a - d.x, b - d.z) < .6) d.i = (d.i + 1) % d.pts.length; d.dir += angDiff(d.dir, Math.atan2(a - d.x, b - d.z) + Math.sin(d.t * .8) * .55) * Math.min(1, dt * 2); d.tilt = lerp(d.tilt, .85, dt * 2); }
    const e = Math.hypot(tx - d.x, tz - d.z) || 1; if (e > .3) { d.x += (tx - d.x) / e * sp * dt; d.z += (tz - d.z) / e * sp * dt; } d.y = lerp(d.y, ty + Math.sin(d.t * 1.6) * .25, dt * 1.5); if (d.y < 5) { const s = W.solids.find(s => hits(s, d.x, d.y - .4, d.z, .5, 1)); if (s) d.y = lerp(d.y, s.y + s.h + 1, dt * 8); }
    d.g.position.set(d.x, d.y, d.z); d.g.rotation.set(0, d.dir, Math.sin(d.t * 2) * .05); d.rot.forEach(q => { q.rotation.y += dt * 30; }); d.cone.rotation.x = d.tilt; const col = d.cone.material.uniforms; col.c.value.copy(YEL).lerp(RED, d.chase ? 1 : d.alert); col.a.value = .3 + d.alert * .15; d.eye.material.color.copy(col.c.value);
  }
  for (const d of drones) if (d.kind === 'sub') peak = Math.max(peak, d.mad > 0 ? 1 : 0); G.peak = peak;
};
// The one that hunts underwater. It is nearly blind, so it pings. Hold still while the ring passes, or it charges.
const stepSub = (d, dt) => {
  const p = G.p, m = mid(p), wet = p.y < .1 && p.ride <= 0, v = V(p.x - d.x, m.y - d.y, p.z - d.z), far = v.length(); d.t += dt; d.stun = (d.stun || 0) - dt; d.mad = (d.mad || 0) - dt; d.bite = (d.bite || 0) - dt; if (d.stun > 0) { d.g.rotation.z = Math.sin(d.t * 30) * .5; return; }
  if (d.ring > 0) { const was = d.ring; d.ring += dt * 7.5; d.wave.visible = true; d.wave.scale.setScalar(d.ring); d.wave.material.opacity = .34 * (1 - d.ring / 14); if (wet && far > was && far <= d.ring && clear(V(d.x, d.y, d.z), m)) { if (Math.hypot(p.vx, p.vy, p.vz) > 1.6) { if (d.mad <= 0) { p.seen++; toast('It heard you'); S.alarm(); } d.mad = 6; } else { toast('It missed you'); toastT = 1.6; } } if (d.ring > 13.5) { d.ring = 0; d.wave.visible = false; } }
  else if ((d.cd -= dt) <= 0) { d.cd = d.mad > 0 ? 2.4 : 3.4; if (far < 26) { d.ring = .1; S.ping(); if (wet && !G.save.flags.sonar) { G.save.flags.sonar = 1; radio(SAY.sonar); } } }
  if (d.mad > 0 && !wet) d.mad = Math.min(d.mad, 1.5); let to = d.pts[d.i], sp = d.speed, ty = d.h; if (d.mad > 0) { to = [p.x, p.z]; sp = d.bite > 0 ? 1.5 : 7.4; ty = clamp(p.y + .3, -5.5, -.5); } else if (Math.hypot(to[0] - d.x, to[1] - d.z) < .8) d.i = (d.i + 1) % d.pts.length;
  const e = Math.hypot(to[0] - d.x, to[1] - d.z) || 1, go = (k, q) => { const n = { x: d.x, z: d.z }; n[k] = clamp(n[k] + q, -38, 38); if (!W.solids.some(s => hits(s, n.x, d.y - .3, n.z, .5, .6))) d[k] = n[k]; else d[k === 'x' ? 'z' : 'x'] += Math.sin(d.t) * dt * 2; }; go('x', (to[0] - d.x) / e * sp * dt); go('z', (to[1] - d.z) / e * sp * dt); d.y = lerp(d.y, ty, dt * 2.5); d.dir += angDiff(d.dir, Math.atan2(to[0] - d.x, to[1] - d.z)) * Math.min(1, dt * 5);
  if (d.mad > 0 && d.bite <= 0 && wet && far < 1.5) { G.hurt(d, 1.5); d.bite = 1.6; S.clank(); } d.g.position.set(d.x, d.y, d.z); d.g.rotation.set(0, d.dir + Math.sin(d.t * 7) * .1, 0); d.tail.rotation.y = Math.sin(d.t * (d.mad > 0 ? 18 : 7)) * .5; d.wave.position.set(d.x, d.y, d.z); d.eye.material.color.set(d.mad > 0 ? PAL.red : '#ffd27a'); if (d.mad > 0 && Math.random() < dt * 20) burst(d.x, d.y, d.z, 1, '#bfeeee', .5, .5, -3, .8);
};

// ---------- the Overseer ----------
const bossIn = () => { boss = G.boss = { kind: 'boss', ...makeOverseer(), left: 3, state: 'in', t: 4, a: 0, x: 0, y: 26, z: -70, dir: 0, cd: 2, safe: 0, step: stepBoss, snap, licks: () => boss.state !== 'free' && boss.state !== 'in' && (boss.state === 'rest' || dist(boss, G.p) < 9), dodges: () => boss.state === 'circle', calm: () => { boss.state = 'circle'; boss.t = 4; }, goal: () => boss.state === 'free' ? '' : `Break the eagle's straps: ${3 - boss.left} of 3` }; S.screech(); alarm = 0; goal(); UI.say(SAY.boss); };
const snap = how => { if (!boss || boss.safe > 0 || boss.state === 'free' || boss.state === 'in') return; boss.safe = 2.5; const s = boss.straps[3 - boss.left]; s.visible = false; boss.left--; burst(boss.x, boss.y, boss.z, 40, PAL.cobalt, 8, 8); S.clank(); S.screech(); G.shake = .4; if (boss.left > 0) { toast(how === 'tongue' ? 'Strap ripped off' : 'Strap blown off'); boss.state = 'circle'; boss.t = 4 + boss.left; } else { boss.state = 'free'; boss.t = 0; bullets.forEach(b => W.root.remove(b.m)); bullets = []; alarm = 0; } goal(); };
const stepBoss = dt => {
  const b = boss, p = G.p; if (!b) return; b.t -= dt; b.safe -= dt; const go = (x, y, z, sp) => { const v = V(x - b.x, y - b.y, z - b.z), d = v.length(); if (d > .1) { v.multiplyScalar(Math.min(1, sp * dt / d)); b.x += v.x; b.y += v.y; b.z += v.z; if (Math.hypot(v.x, v.z) > .02) b.dir += angDiff(b.dir, Math.atan2(v.x, v.z)) * Math.min(1, dt * 4); } return d; }; let flap = 5, spread = 0;
  if (b.state === 'in') { go(0, 12, 0, 24); if (b.t <= 0) { b.state = 'circle'; b.t = 7; } }
  else if (b.state === 'circle') { b.a += dt * .55; go(clamp(p.x, -22, 22) + Math.sin(b.a) * 15, 10.5, clamp(p.z, -22, 22) + Math.cos(b.a) * 15, 13); b.cd -= dt; if (b.cd <= 0 && !hidden()) { b.cd = 1.7 + b.left * .4; for (let i = 0; i < 3; i++) G.after(i * .16, () => { if (boss === b && b.state === 'circle') shoot({ x: b.x, y: b.y + 1.6, z: b.z }, 14, (i - 1) * .09); }); } if (b.t <= 0) { b.state = 'aim'; b.t = 1.1; S.screech(); } }
  else if (b.state === 'aim') { flap = 14; b.dir += angDiff(b.dir, Math.atan2(p.x - b.x, p.z - b.z)) * dt * 6; b.y += dt * 1.5; if (b.t <= 0) { const v = V(p.x - b.x, 0, p.z - b.z).normalize(); b.to = V(clamp(p.x + v.x * 9, -34, 34), Math.max(2.6, p.y + 2), clamp(p.z + v.z * 9, -36, 34)); b.state = 'swoop'; b.t = 3; } }
  else if (b.state === 'swoop') { spread = 1; if (dist(b, mid(p)) < 2.7 && !hidden()) G.hurt(b); if (go(b.to.x, b.to.y, b.to.z, 21) < 1 || b.t <= 0) { b.state = 'rest'; b.t = 4; toast('It\'s down. Get close and use your tongue.'); } }
  else if (b.state === 'rest') { flap = 3; b.y = lerp(b.y, Math.max(3.4, b.to.y) + Math.sin(G.time * 3) * .2, dt * 3); b.dir += angDiff(b.dir, Math.atan2(p.x - b.x, p.z - b.z)) * dt * 1.5; if (b.t <= 0) { b.state = 'circle'; b.t = 7; } }
  else { const t = -b.t; flap = 11; if (t < 2.4) { b.y = lerp(b.y, 9, dt * 2); b.dir += dt * 5; b.g.rotation.z = Math.sin(t * 13) * .7; } else { if (!b.thrown) { b.thrown = true; W.root.attach(b.rider); b.fall = { x: Math.sin(b.dir) * 7, y: 9, z: 6 }; S.screech(); } b.g.rotation.z *= .9; go(b.x + 10, 26, b.z + 14, 9); const r = b.rider, f = b.fall; if (r.position.y > -1) { f.y -= 20 * dt; r.position.x += f.x * dt; r.position.y += f.y * dt; r.position.z += f.z * dt; r.rotation.x += dt * 7; if (r.position.y <= -1) { burst(r.position.x, 0, r.position.z, 60, '#d6f2f2', 5, 13, 16, 1.3); S.splash(); } } if (t > 6.5 && !b.done) { b.done = true; finish(); } } }
  b.g.position.set(b.x, b.y, b.z); b.g.rotation.y = b.dir; b.g.rotation.x = b.state === 'swoop' ? .25 : 0; const w = Math.sin(G.time * flap) * (spread ? .1 : .5); b.wings.forEach(([a, o, s]) => { a.rotation.z = s * (w + .12); o.rotation.z = s * w * .8; }); b.lens.rotation.y = Math.sin(G.time * 1.6) * .5; b.cape.rotation.x = 1 + Math.sin(G.time * 9) * .12;
  if (!drones.some(d => d.kind === 'scout') && b.state === 'circle') addDrone(ROUTES[1 + Math.floor(Math.random() * 2) * 2], 1).extra = true;   // keeps cobalt coming, so nobody runs out of rockets for good
};
const finish = () => UI.say(SAY.end1, () => G.win('Puerto Cuy is dark', 'The eagle got away. So did the badge.', 'carrier'));

// ---------- every frame ----------
G.tick = dt => {
  G.yaw -= I.look.x * .003 * G.set.look * (I.touch ? 1.6 : 1); G.pitch = clamp(G.pitch + I.look.y * .0026 * G.set.look * (I.touch ? 1.4 : 1), -.75, 1.15); const p = G.p;
  target = findTarget(); if (I.hit.use) lick(); if (I.hit.fire) fire(); if (I.hit.ride) ride(); if (I.hit.gear) return gear();
  movePlayer(dt); stepTongue(dt); stepDrones(dt); stepShells(dt); stepBullets(dt); boss?.step(dt); L.update?.(dt); if (alarm <= 0 && (saveT -= dt) <= 0) { saveT = 5; G.check(); } for (const f of [...W.ticks]) f(dt);
  for (const q of L.piles) if (!q.got && Math.abs(p.y - q.y) < 2 && Math.hypot(p.x - q.x, p.z - q.z) < 2.3) { q.work = (q.work || 0) + dt / 2.2; q.g.scale.y = 1 - q.work * .7; toast(`Stealing it: ${Math.min(99, Math.floor(q.work * 100))}%`); toastT = .4; if (Math.random() < dt * 14) burst(q.x, q.y + 1, q.z, 1, PAL.cobalt, 3, 4); if (q.work < 1) continue; q.got = true; q.g.visible = false; p.piles++; p.cobalt += 4; p.hp = Math.min(MAXHP, p.hp + 2); S.good(); burst(q.x, q.y + 1, q.z, 40, PAL.cobalt, 6, 8); toast('+4 cobalt'); L.took?.(); goal(); G.check(); }
  for (const d of L.drums) { if (d.gone > 0) { d.gone -= dt; if (d.gone <= 0) { d.g.position.set(...d.home); d.g.visible = true; } continue; } if (tongue?.o === d) continue; d.g.rotation.y += dt; if (dist(d, mid(p)) < 1.2) { d.gone = 22; d.g.visible = false; gain(2); S.gulp(); } }
  if ((toastT -= dt) < 0) show('#toast', '');
};

// ---------- HUD ----------
const at = V(), place = (el, x, y, z, edge) => { at.set(x, y, z).project(cam); const back = at.z > 1; let X = at.x, Y = at.y; if (back) { X = -X; Y = -1; } if (edge) { X = clamp(X, -.86, .86); Y = clamp(Y, -.55, .7); } else if (back || Math.abs(X) > 1 || Math.abs(Y) > 1) { el.hidden = true; return; } el.hidden = false; el.style.transform = `translate(${(X + 1) / 2 * innerWidth}px,${(1 - Y) / 2 * innerHeight}px) translate(-50%,-50%)`; };
const hud = () => {
  const on = G.mode === 'play' || G.mode === 'talk', p = G.p; $('#hud').hidden = !on; $('#top').hidden = !on; if (!on) { show('#toast', ''); for (const q of ['#cross', '#aim', '#mark']) $(q).hidden = true; return; } const m = marker(), M = $('#mark'), Q = $('#aim'); if (G.mode === 'talk') $('#pads').hidden = true; else $('#pads').hidden = false;
  if (m && G.mode === 'play') { place(M, m.x, m.y + (m.g && m !== boss ? 2.6 : 2.2), m.z, true); M.textContent = Math.round(dist(m, p)) + ' m'; } else M.hidden = true;
  if (target && G.mode === 'play') { place(Q, target.o.x, target.o.y, target.o.z); Q.className = target.near ? 'near' : ''; } else Q.hidden = true; $('#cross').hidden = G.mode !== 'play';
  const a = alarm > 0 ? 'Spotted' : G.peak >= 1 ? 'Hunted' : G.peak > .05 ? 'Noticed' : hidden() ? 'Hidden' : 'Unseen'; show('#hud', `<div class="hp" aria-label="Health ${p.hp} of ${MAXHP}">${Array.from({ length: MAXHP }, (_, i) => `<i style="--f:${clamp(p.hp - i, 0, 1) * 100}%"></i>`).join('')}</div><div class="air"${p.air > .995 ? ' hidden' : ''}><span style="width:${Math.round(p.air * 100)}%"></span></div><div class="row"><b class="c">${p.cobalt}</b> cobalt <b class="${p.rocket ? 'r' : 'x'}">${p.rocket ? 'Rocket ready' : reload > 0 ? 'Loading' : p.cobalt >= RELOAD ? 'Fire to load' : 'No rocket'}</b></div><div class="eye ${a}">${a}<span style="width:${Math.round((alarm > 0 ? clamp(alarm / HUNT, 0, 1) : G.peak || 0) * 100)}%"></span></div>`);
};

// ---------- camera ----------
// If frames run slow, lower the resolution first and then the shadows.
let slow = 0; const watch = dt => { if (G.manual || document.hidden) return; slow = clamp(slow + (dt > .03 ? dt : -dt), 0, 3); if (slow < 2.5) return; slow = 0; if (sharp > 1) { sharp = Math.max(1, sharp - .4); size(); } else if (sun.castShadow) sun.castShadow = false; };
const eye = V(), aim = V(); let wasUnder = null; G.shake = 0;
const tint = u => { if (u === wasUnder) return; wasUnder = u; sky.visible = moon.visible = !u; scene.fog.color.copy(u ? SEA : AIR); scene.background = scene.fog.color; scene.fog.near = u ? 3 : 35; scene.fog.far = u ? 34 : 150; hemi.intensity = u ? 2.4 : 1.5; hemi.color.set(u ? '#8fe0dc' : '#7fb0c4'); };
G.draw = (dt = 0) => {
  if (!W.b) { G.clearRoom(); G.room = ''; G.rooms.harbor(); UI.goal(''); G.clearTimers(); } water.material.uniforms.t.value = performance.now() / 1000; stepDots(dt); watch(dt); const p = G.p, tall = cam.aspect < 1;
  if (G.mode === 'title' || G.mode === 'end') { const t = Math.sin(performance.now() / 6000) * .12; const b = L.home; poseToad(p.a, { ...p, vx: 0, vz: 0, ground: true, water: false }, dt); p.a.root.rotation.y = -.75; p.a.root.position.set(b.x, b.y, b.z); const o = tall ? [1.2, 1.05, 4.6] : [.6, .95, 3.4]; cam.position.set(b.x + o[0] + t, b.y + o[1], b.z + o[2]); cam.lookAt(b.x + (tall ? 0 : -1.35), b.y + (tall ? 1.95 : .85), b.z - .2); tint(false); G.time += dt; }
  else if (G.mode === 'gear') { cam.position.lerp(aim.set(p.x + Math.sin(p.dir + .7) * 3 + Math.cos(p.dir) * .8, Math.max(p.y + 1.1, p.y < -1.2 ? -5 : .5), p.z + Math.cos(p.dir + .7) * 3), G.manual ? 1 : .1); cam.lookAt(p.x, p.y + .5, p.z); }
  else {
    const u = p.y < -1.3 && p.ride <= 0, pi0 = pitchNow(), d = p.ride > 0 ? 6.4 : u ? 4.6 : tall ? 6.2 : 5.4, c = Math.cos(pi0); aim.set(p.x + Math.cos(G.yaw) * 1.05, p.y + (u ? .8 : 1.2), p.z - Math.sin(G.yaw) * 1.05); eye.set(Math.sin(G.yaw) * c, Math.sin(pi0), Math.cos(G.yaw) * c); let k = d; const lo = u ? -6.1 : .3, hi = u ? -.45 : 99; if (aim.y + eye.y * k < lo) k = Math.max(.9, (lo - aim.y) / eye.y); if (aim.y + eye.y * k > hi) k = Math.max(.9, (hi - aim.y) / eye.y); for (let s = .4; s < k; s += .25) if (W.solids.some(q => hits(q, aim.x + eye.x * s, aim.y + eye.y * s - .12, aim.z + eye.z * s, .15, .24))) { k = Math.max(.7, s - .25); break; }
    eye.multiplyScalar(k).add(aim); if (aim.y > 0 !== cam.position.y > 0) G.snap = true; cam.position.lerp(eye, G.snap || G.manual ? 1 : 1 - Math.exp(-dt * 16)); G.snap = false; const f = look(); if (G.shake > 0) { G.shake -= dt; cam.position.x += (Math.random() - .5) * G.shake * .5; cam.position.y += (Math.random() - .5) * G.shake * .4; } cam.lookAt(cam.position.x + f.x * 20, cam.position.y + f.y * 20, cam.position.z + f.z * 20); tint(cam.position.y < 0);
  }
  sky.position.set(cam.position.x, 0, cam.position.z); sun.target.position.set(p.x, 0, p.z); sun.position.copy(sun.target.position).addScaledVector(MOON, 45); cam.updateMatrixWorld(); S.mix?.(drones, p, { x: Math.cos(G.yaw), z: -Math.sin(G.yaw) }); hud(); R.render(scene, cam);
};

G.heat = () => alarm > 0 || boss && boss.state !== 'free';
Object.assign(window.G, { dbg: () => ({ alarm, drones, boss, L, target, bullets, shells, tongue }) });
