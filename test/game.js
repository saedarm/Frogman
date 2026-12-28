// Bot run: real inputs only. It aims the camera, then presses the same buttons a player has.
const path = require('path');
module.exports = async (p, ok, shots) => {
  await p.evaluate(() => {
    window.face = o => { const q = G.p, dx = o.x - q.x, dy = o.y - q.y - .5, dz = o.z - q.z; G.yaw = Math.atan2(-dx, -dz); G.pitch = Math.max(-.75, Math.min(1.1, -Math.atan2(dy, Math.hypot(dx, dz)) + .06)); };
    window.step = () => { if (G.mode === 'talk') talk(); tick(); };
    window.go = (x, z, { near = .8, max = 900, dive = false } = {}) => { for (let i = 0; i < max && G.mode !== 'end'; i++) { const q = G.p, dx = x - q.x, dz = z - q.z, d = Math.hypot(dx, dz); if (d < near) { I.stick.x = I.stick.y = 0; return true; } const c = Math.cos(G.yaw), s = Math.sin(G.yaw); I.stick.x = (dx * c - dz * s) / d; I.stick.y = (dx * s + dz * c) / d; if (dive && q.water && !q.under && q.air > .5) I.hit.dive = true; if (!dive && q.under) I.hit.dive = true; step(); } I.stick.x = I.stick.y = 0; return false; };
    window.leap = (x, z) => { I.hit.jump = true; step(); go(x, z, { max: 100 }); };
    window.wait = n => { while (n-- > 0) step(); };
    // sneak: swim under, leap out next to the thing, grab it, get back in. brash: never dives.
    window.raid = dive => { G.save = fresh(); G.intro = false; G.kills = 0; G.begin(); wait(20); const log = [], P = () => G.p.piles;
      for (let n = 0; n < 6 && P() < 1; n++) { go(-14.5, 6, { dive, near: 1 }); if (dive && !G.p.under) { wait(80); I.hit.dive = true; wait(40); } leap(-19, 3.6); } log.push(P());
      for (let n = 0; n < 6 && P() < 2; n++) { go(-11, 4, { dive, near: 1 }); if (!G.p.under) { wait(80); I.hit.dive = true; wait(40); } leap(-4, 3); } log.push(P());
      for (let n = 0; n < 6 && P() < 3; n++) { go(6, 10, { dive, near: 2 }); go(23, -17, { dive, near: 1.2 }); if (!G.p.under) { wait(80); I.hit.dive = true; wait(40); } leap(22.8, -22); go(23.5, -28); go(24.5, -34); } log.push(P());
      return { piles: log, seen: G.p.seen, downs: G.p.downs, t: +G.time.toFixed(0) }; };
  });
  const brash = await p.evaluate(() => raid(false)), sneak = await p.evaluate(() => raid(true));
  ok('sneaking works', sneak.piles[2] === 3, sneak); ok('diving matters', brash.seen > sneak.seen || brash.downs > sneak.downs, { brash, sneak });
  const shot = async n => { await p.evaluate(() => { G.draw(0); }); await p.screenshot({ path: path.join(shots, n + '.png') }); };
  const t = await p.evaluate(() => { for (let n = 0; n < 12 && !G.L.tower.down; n++) { go(8, -28, { max: 300 }); if (G.p.rocket) { face(G.L.tower); I.hit.fire = true; wait(70); } else { go(2, -23.5, { max: 200 }); wait(60); } } return { down: G.L.tower.down, downs: G.p.downs }; }); ok('tower falls', t.down, t); await shot('tower');
  const b = await p.evaluate(() => { let how = { rocket: 0, tongue: 0 }; wait(200); for (let i = 0; i < 24000 && G.mode !== 'end'; i++) { const b = G.boss, q = G.p, s = G.dbg(); if (!b) { step(); continue; } const was = b.left; face(b); const d = Math.hypot(b.x - q.x, b.y - q.y, b.z - q.z); let act = ''; if (b.state === 'free') { step(); continue; }
      if (b.state === 'rest' && d > 7) { go(b.x, b.z, { max: 4, near: 4 }); } else if (b.state === 'rest' && s.target?.o === b) { I.hit.use = true; act = 'tongue'; } else if (q.rocket && d < 30 && b.safe <= 0 && b.state === 'aim' && !s.shells.length) { I.hit.fire = true; act = 'rocket'; } else if (b.state !== 'rest' && q.water && !q.under && q.air > .6) I.hit.dive = true; else if (!q.water && b.state !== 'rest') go(q.x > 0 ? 9 : -12, 10, { max: 4 }); step(); if (b.left < was) how[act || 'rocket']++; }
    return { how, mode: G.mode, downs: G.p.downs, t: +G.time.toFixed(0), left: G.boss?.left }; }); ok('finish the game', b.mode === 'end', b); await shot('end');
};
