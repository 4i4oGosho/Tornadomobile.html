/* ==================== 27 on foot: getting out, walking, the wind, storm cellars ==================== */
const WALK = 5.6, CRAWL = 1.15, _out = [0, 0, 0];
const folk = [];                                                       // everybody else: farmers, rival chasers, stranded drivers
const ruins = [];                                                      // buildings the tornado took, worth a survey
let deed = null, deedT = 0;                                            // what the big button does right now: { label, go }

/* ---------- outlines ---------- */
const inCar = (q, L, W, x, z) => { const dx = x - q.x, dz = z - q.z, s = sin(q.h), c = cos(q.h); return abs(dx * s + dz * c) < L && abs(dx * c - dz * s) < W; };
const carTop = () => carC.top + (truck.body ? truck.body.lift : 0);
/* a place given in the coordinates of a body: lx to its left, lz ahead of it */
const placeAt = (q, lx, lz) => { const a = q.h === undefined ? q.a : q.h, s = sin(a), c = cos(a); return [q.x + c * lx + s * lz, q.z - s * lx + c * lz]; };
/* distance to a turned box and the way out of it, written into _out as [gap, x, z] */
function boxGap(x, z, bx, bz, a, hx, hz) {
  const dx = x - bx, dz = z - bz, ca = cos(a), sa = sin(a), lx = dx * ca - dz * sa, lz = dx * sa + dz * ca, qx = lx - clamp(lx, -hx, hx), qz = lz - clamp(lz, -hz, hz), l = hyp(qx, qz); let nx, nz, gap = l;
  if (l > 1e-4) { nx = qx / l; nz = qz / l; } else { const ex = hx - abs(lx), ez = hz - abs(lz); if (ex < ez) { nx = Math.sign(lx) || 1; nz = 0; gap = -ex; } else { nx = 0; nz = Math.sign(lz) || 1; gap = -ez; } }
  _out[0] = gap; _out[1] = nx * ca + nz * sa; _out[2] = nz * ca - nx * sa; return _out;
}
/* what somebody on foot bumps into. feet: outline for walkers, [x, z, half width, half length] in object coordinates */
TYPES.gas.feet = [[0, -7, 4.1, 2.8], [3, .5, .5, 1.1], [-3, .5, .5, 1.1]];
/* with a fifth and a sixth number: from which height to which. Who walks on a deck does not bump into the posts under it */
TYPES.stilt.feet = [...[-3, 0, 3].flatMap(x => [-3, 0, 3].map(z => [x, z, .18, .18, -2, 3])), [0, -.4, 3.4, 3.3, 3.2, 8], [-3.45, 4.95, .30, .06, 3, 4.3], [.82, 4.95, 2.84, .06, 3, 4.3], [3.65, 3.85, .05, 1.1, 3, 4.3], [-3.65, 3.85, .05, 1.1, 3, 4.3], [-3.22, 6.9, .05, 1.85, -1, 4.3], [-1.98, 6.9, .05, 1.85, -1, 4.3], [-2.6, 7.2, .55, .06, -1, 1.0]]; TYPES.stilt.reach = 5.4;
TYPES.house.feet = [[0, 0, 4.72, 3.72, -1, 9], ...[-4.4, -1.6, 1.6, 4.4].map(x => [x, 5.7, .09, .09, 0, 3]), ...[-3, 3].map(x => [x, 5.7, 1.4, .04, 0, 1.25])];
/* what somebody can stand on: [x, z, half width, half length, height at the far end, height at the near end] */
TYPES.house.floors = [[0, 4.7, 4.7, 1.2, .45], [0, 6.15, 1.3, .25, .22]]; TYPES.adobe.floors = [[.6, 4.35, .95, .85, .07]]; TYPES.stilt.floors = [[0, .6, 3.7, 4.5, 3.25], [-2.6, 6.9, .6, 1.8, 3.25, -.05]];
function floorAt(x, z, y) {
  let h = Math.max(height(x, z), -1.6); for (const o of nearObjs) { const t = TYPES[o.k]; if (!t.floors || gone.has(o.id) || abs(o.x - x) > 11 || abs(o.z - z) > 11) continue; const [u, v] = inFrame(o, x, z); for (const [cx, cz, hx, hz, a, b = a] of t.floors) if (abs(u - cx) <= hx && abs(v - cz) <= hz) { const e = o.y + lerp(a, b, (v - cz + hz) / hz / 2); if (e > h && e <= y + .62) h = e; } }
  const d = doors.van; if (d.O && d.k > .5) { const [u, v] = inFrame(d.O, x, z); if (abs(u) < .42 && v < .95 && v > -.5) h = Math.max(h, lerp(d.O.y, h, clamp(v / .95, 0, 1))); } return h;
}
/* y: how high the feet are, where it matters */
function walkInto(x, z, r, f, y) {
  for (const o of nearObjs) {
    const t = TYPES[o.k]; if (t.water || gone.has(o.id)) continue; const dx = x - o.x, dz = z - o.z, far = (t.box ? hyp(t.box[0], t.box[1] + abs(t.off || 0)) : t.line ? 5.2 : t.rad ? t.r * 1.45 : t.r) * o.s + r + .2 + (t.reach || 0); if (dx * dx + dz * dz > far * far) continue;
    if (t.line) { const s = sin(o.a), c = cos(o.a); if (abs(dx * s + dz * c) < 5.1) f(o, abs(dx * c - dz * s), 0, 0, 'line'); continue; }
    if (o.k === 'bush' || o.k === 'sage') { f(o, 0, 0, 0, 'bush'); continue; }
    if (t.feet) { const e = y === undefined ? .3 : y - o.y; for (const [bx, bz, hx, hz, lo = -9, hi = 99] of t.feet) { if (e + .35 >= hi || e + 1.8 <= lo) continue; const [X, Z] = placeAt(o, bx * o.s, bz * o.s), g = boxGap(x, z, X, Z, o.a, hx * o.s, hz * o.s); if (g[0] < r) f(o, g[0], g[1], g[2]); } continue; }
    if (t.box) { const [X, Z] = placeAt(o, 0, (t.off || 0) * o.s), g = boxGap(x, z, X, Z, o.a, t.box[0] * o.s, t.box[1] * o.s); if (g[0] < r) f(o, g[0], g[1], g[2]); continue; }
    const l = hyp(dx, dz) || .01, ca = cos(o.a), sa = sin(o.a), rr = t.rad ? t.rad(Math.atan2(dx * sa + dz * ca, dx * ca - dz * sa)) * o.s : t.sign ? Math.min(t.r, .5) : t.r * (t.tree || t.hard ? o.s : 1); if (l - rr < r) f(o, l - rr, dx / l, dz / l);
  }
}
const blocked = (x, z, r = .38) => { let b = height(x, z) < -1.3; walkInto(x, z, r, (o, gap, nx, nz, soft_) => { if (!soft_) b = true; }); return b; };

/* ---------- in and out ---------- */
function resetFoot() { Object.assign(foot, { hp: 100, fly: 0, low: 0, down: false, shel: null, busy: null, wind: 0, hitT: 0, lock: 0, v: 0, vx: 0, vz: 0, ph: 0, pose: '', slow: 1 }); folk.length = ruins.length = stones.length = 0; gnome = null; deed = null; hudDuck(); }
/* in the menus the driver stands next to the vehicle */
function standBy(lz, pose_) { const [x, z] = placeAt(P, carC.wheel.x + 1.15, lz); Object.assign(foot, { x, z, y: groundAt(x, z), h: bearing(P), yaw: bearing(P), v: 0, ph: 0, low: 0, fly: 0, tilt: 0, pose: pose_ }); }
/* a free place next to the vehicle, or null */
function besideCar() { const w = carC.wheel.x + 1.0; for (const [a, b] of [[w, .35], [-w, .35], [w, -1.7], [-w, -1.7], [0, -carC.len - .9], [0, carC.len + .9]]) { const q = placeAt(P, a, b); if (!blocked(...q)) return q; } return null; }
/* out of the door, without asking whether that is wise */
function climbDown(at = besideCar()) {
  if (!at) at = placeAt(P, carC.wheel.x + 1, .35); release(); P.vx = P.vz = P.v = 0; Object.assign(foot, { x: at[0], z: at[1], y: height(...at), h: Math.atan2(at[0] - P.x, at[1] - P.z), vx: 0, vz: 0, v: 0, ph: 0, fly: 0, low: 0, down: false, shel: null, busy: null, wind: 0, tilt: .04, lock: 0, spin: 0, safe: 1.5 });
  foot.yaw = wx.on && tor.g > .2 && dT() < 700 ? bearing(P) : P.h; me = foot; mode = 'walk'; camFirst = true; look = 0; lockLook = false; deed = null; deedT = 0; snd.door(); buzz(12); hudMode(); return true;
}
function getOut() {
  if (mode !== 'drive' || paused || P.fly || !hunt) return; if (abs(P.v) > 1.6 || P.air) { toast('Stop first'); return; }
  const at = besideCar(); if (!at) { toast('No room to open the door'); return; } climbDown(at); tips.show('walk'); if (!hunt.walked) { hunt.walked = .01; doris('outside', 2); }
}
const nearCar = m => !P.fly && boxGap(foot.x, foot.z, P.x, P.z, P.h, carC.wheel.x + .22, carC.len)[0] < m;
function getIn() {
  if (mode !== 'walk' || paused || foot.fly || P.hp <= 0 || !nearCar(1.9)) return; release(); foot.busy = null; foot.shel = null; foot.down = false; foot.low = 0; me = P; mode = 'drive'; camFirst = true; look = 0; deed = null; snd.door(); buzz(12); hudMode();
}
/* the vehicle broke while its driver was outside. A repair kit brings it back */
function wrecked() {
  if (P.hp < 0 || P.dead) return; P.hp = 0; P.dead = true; snd.hit(300, .9, 1); for (let i = 0; i < 8; i++) puff('smoke', P.x, P.y + 1.4, P.z, (R() - .5) * 3, 2, (R() - .5) * 3, SMOKEV, 2.2); toast(hunt.kits > 0 ? 'Truck wrecked. You still have a repair kit' : 'Truck wrecked'); doris('wrecked', 3); hudNums();
}
/* somebody on foot gets hurt */
function harm(n, src) {
  if (!hunt || !inHunt() || foot.hp <= 0 || foot.shel || foot.fly || foot.safe > 0) return; if (save.gear.helmet && src === 'debris') n *= .6;
  foot.hp -= n; foot.hitT = 5; hurtO = Math.max(hurtT > 0 ? hurtO : 0, clamp(.34 + n * .04, 0, .85)); hurtT = Math.max(hurtT, Math.min(.5, .12 + n * .03)); if (n > 2) buzz(Math.min(120, 20 + n * 4)); if (n > 5 && foot.busy) foot.busy = null; if (foot.hp < 35) doris('lowfoot');
  if (foot.hp <= 0) { foot.hp = 1; blackout('foot'); }
}

/* ---------- walking ---------- */
let stampF = 0;
function footStep(dt) {
  const f = foot, K = I.key, storm_ = true, d = dT(f); f.hitT = Math.max(0, f.hitT - dt); f.safe = Math.max(0, (f.safe || 0) - dt); if (f.fly) return footFlight(dt);
  if (storm_ && f.hitT <= 0 && f.hp < 100) f.hp = Math.min(100, f.hp + dt * 2); if (f.shel) return shelterStep(dt, d);
  const on = mode === 'walk' && !fading, key = (a, b) => (K[a] || K[b] ? 1 : 0); let mx = on ? I.mx + key('ArrowRight', 'KeyD') - key('ArrowLeft', 'KeyA') : 0, mz = on ? I.my + key('ArrowUp', 'KeyW') - key('ArrowDown', 'KeyS') : 0, m = hyp(mx, mz); if (m > 1) { mx /= m; mz /= m; m = 1; }
  if (f.busy) { if (m > .5) { f.busy = null; } else { const b = f.busy; mx = mz = m = 0; if ((b.t += dt) >= b.T) { f.busy = null; deedT = 0; b.done(); if (me !== f || mode === 'home') return; } } }
  if (m > .3 && f.down && f.autoUp) { f.down = false; f.autoUp = false; }
  f.low = damp(f.low, f.down ? 1 : 0, 7, dt); const deep = clamp(-.62 - height(f.x, f.z), 0, 2), crop_ = storm_ && surfaceAt(f.x, f.z) === 0 ? .86 : 1; let sp = lerp(WALK, CRAWL, f.low) * crop_ * (1 - clamp(deep * .55, 0, .7)) * f.slow;
  /* the wind pushes, inwards and around; whoever lies flat gives it little to hold on to */
  const w = f.wind = storm_ ? windAt(d) : 0, flat = lerp(1, .2, f.low), s = sin(f.yaw), c = cos(f.yaw); sp *= 1 - clamp((w - 8) / 22, 0, .6); let wx = (s * mz - c * mx) * sp, wz = (c * mz + s * mx) * sp; const go = hyp(wx, wz);
  if (w > 4) { const nx = (tor.x - f.x) / (d || 1), nz = (tor.z - f.z) / (d || 1), k = (w - 4) * .30 * flat * (f.busy ? .5 : 1); wx += (nx * .8 - nz * .7) * k; wz += (nz * .8 + nx * .7) * k; if (me === f) shake = Math.max(shake, clamp(tor.r * 1.6 / d, 0, .55)); }
  f.vx = damp(f.vx, wx, go > .1 ? 11 : 14, dt); f.vz = damp(f.vz, wz, go > .1 ? 11 : 14, dt); f.x += f.vx * dt; f.z += f.vz * dt; f.slow = 1; let hop = 0;
  /* walls, trees, vehicles */
  const way = mode === 'walk' ? throat(f, .36, 'out') : null; if (!way) walkInto(f.x, f.z, .36, (o, gap, nx, nz, soft_) => { if (soft_ === 'line') { if (gap < .8) { f.slow = .5; hop = Math.max(hop, .62 * (1 - gap / .8)); } return; } if (soft_) { f.slow = Math.min(f.slow, .6); return; } const k = .36 - gap; f.x += nx * k; f.z += nz * k; }, f.y); if (mode === 'walk') { offLeaf(f, .3, 'out'); funnel(f, 'out', dt); }
  if (!P.fly && !way) { const g = boxGap(f.x, f.z, P.x, P.z, P.h, carC.wheel.x + .22, carC.len); if (g[0] < .36) { f.x += g[1] * (.36 - g[0]); f.z += g[2] * (.36 - g[0]); } }
  for (const q of cars) { if (abs(q.x - f.x) > 8 || abs(q.z - f.z) > 8) continue; const g = boxGap(f.x, f.z, q.x, q.z, q.h, .98, CARLEN[q.k]); if (g[0] < .36) { const v = q.v; f.x += g[1] * (.4 - g[0]); f.z += g[2] * (.4 - g[0]); if (v > 3 && f.hitT < 4.4) { harm(6 + v * 2.2, 'car'); snd.hit(500, .3, 1.2); doris('runover', 2); q.v *= .3; } } }
  if (deep > 1.05) { f.x -= f.vx * dt * 1.2; f.z -= f.vz * dt * 1.2; if (height(f.x, f.z) < -1.75) { const a = roadHeadingZ(f.z) - Math.PI / 2; f.x += sin(a + Math.PI) * dt * 3; f.z += cos(a + Math.PI) * dt * 3; } }
  const fl = floorAt(f.x, f.z, f.y), deck = fl > height(f.x, f.z) + .03, gy = fl + hop; if (deck && fl > f.y + .04) f.slow = Math.min(f.slow, .62); f.y = damp(f.y, gy, 16, dt); f.v = hyp(f.vx, f.vz); if (hunt) hunt.walked += f.v * dt; save.stats.walked += f.v * dt / 1000;
  if (go > .3) f.h += clamp(wrapA(Math.atan2(wx, wz) - f.h), -11 * dt, 11 * dt); else if (mode === 'vf' && vfFrom === 'walk') f.h += clamp(wrapA(vy - f.h), -8 * dt, 8 * dt);
  /* steps you can hear, and a trail through the crop */
  const ph0 = f.ph; f.ph += f.v * dt * lerp(1.9, 3.2, f.low) / (.8 + .06 * f.v); if (f.v > .5 && Math.floor(f.ph / Math.PI) !== Math.floor(ph0 / Math.PI)) { const sf = deck ? 2 : surfaceAt(f.x, f.z); snd.step(deep > .05 ? -1 : sf, f.v); if (deep > .05) puff('splash', f.x, -.55, f.z, 0, 1.4, 0, WHITEV, .5); else if (sf < 2 && wetNow < .5 && f.v > 3) puff('dust', f.x, f.y + .06, f.z, 0, .4, 0, sf === 1 ? U.uDirt.value : null, .35); }
  if (storm_ && f.v > .4 && (stampF -= f.v * dt) < 0) { stampF = .4; if (!deck && surfaceAt(f.x, f.z) === 0) stampMap(tramp, U.tM.value, f.x, f.z, lerp(.38, .7, f.low), .8); }
  if (w > 15.5 && !f.down && R() < dt * (w - 13) * .3) { f.down = f.autoUp = true; harm(3, 'fall'); snd.hit(260, .2, .7); doris('knocked', 2); hudDuck(); } if (w > 8 && !f.down) tips.show('duck');
  if (d < tor.r * 2.4 && w > 0) { harm(dt * 9 * (tor.r * 2.4 - d) / tor.r * lerp(1, .45, f.low), 'wind'); doris('nearfoot'); }
  if (d < tor.r * 1.02 && tor.ef > .8 && tor.g > .6 && !fading && !(f.low > .8 && tor.ef < 1.7)) { if (mode === 'vf' || mode === 'drone') leaveCam(); f.fly = .01; f.spin = 0; f.busy = null; f.down = false; snd.whoosh(); shake = 1; buzz([60, 40, 120]); doris('taken', 3); hudMode(); }
}
/* carried off without a vehicle. It ends well, but not on the player's schedule */
function footFlight(dt) {
  const f = foot, a = Math.atan2(f.z - tor.z, f.x - tor.x) - dt * 2.7, q = lerp(dT(f), tor.r * 1.35 + f.fly * 4, clamp(dt * 2, 0, 1)), ox = f.x, oz = f.z; f.fly += dt; f.spin += dt * 4.6; shake = Math.max(shake, .35); f.x = tor.x + cos(a) * q; f.z = tor.z + sin(a) * q; f.y += dt * (6 + f.fly * 6.5); f.vx = (f.x - ox) / Math.max(dt, .001); f.vz = (f.z - oz) / Math.max(dt, .001); f.h += dt * 3; f.wind = 30;
  if (f.fly > 3.3) blackout('gone');
}
/* back out of the viewfinder or the drone, whatever is open */
function leaveCam() { if (mode === 'vf') vfOff(); if (mode === 'drone') droneOff(); }
function duck() { if (mode !== 'walk' || paused || foot.fly || foot.shel) return; foot.down = !foot.down; foot.autoUp = false; foot.busy = null; snd.step(0, 3); hudDuck(); }
const hudDuck = () => { setT('duckT', foot.down ? 'Stand up' : 'Lie down'); $('duck').classList.toggle('on', foot.down); };

/* ---------- storm cellars ---------- */
TYPES.cellar = { box: [1.12, 1.45], h: 1, n: 40, keep: 1, deb: ['#8d8578'], sh: 1 };
PROPS.cellar = () => mk([[prof([[-1.45, -.4], [1.45, -.4], [1.45, .34], [-1.45, 1.0]], 2.2, .05), '#a29c8f', [0, 0, 0]], [lump(1.75, 1, .3, 61, .5), '#6d7a45', [0, .1, -2.5], [0, 0, 0]], [lump(1.2, 1, .3, 62, .5), '#64703f', [1.1, .05, -2.3], [0, 0, 0]], [lump(1.1, 1, .3, 63, .5), '#718048', [-1.2, .05, -2.2], [0, 0, 0]],
  ...[1, -1].flatMap(s => [[cbox(.96, .07, 2.55, .02), '#8a3a26', [s * .5, .73, 0], [.2227, 0, 0], { g: .25 }], ...[-.8, 0, .8].map(z => [box(.9, .03, .1), '#6e2d1d', [s * .5, .775 - z * .2265, z], [.2227, 0, 0]]), [cyl(.022, .022, .3, 6), CHROME, [s * .14, .69, .62], [Math.PI / 2 + .2227, 0, 0], CR], ...[-.9, .9].map(z => [cbox(.16, .05, .1, .015), '#2f3637', [s * .93, .78 - z * .2265, z], [.2227, 0, 0], { g: .4 }])]),
  [cyl(.06, .06, 1.1, 8), '#8d9694', [.8, 1.1, -1.7]], [cyl(.11, .11, .1, 8), '#6c7675', [.8, 1.68, -1.7]], [box(.05, 1.5, .05), WHITE, [-1.32, .75, 1.35]], [cbox(.62, .34, .04, .01), '#e2b52b', [-1.32, 1.42, 1.38]], [box(.40, .05, .05), '#1a1a16', [-1.32, 1.47, 1.385]], [box(.26, .05, .05), '#1a1a16', [-1.32, 1.37, 1.385]]], { aoH: 1.2 });
/* where a cellar fits next to each kind of house */
const CELLAR = { house: [[9.6, -3], [-9.6, 1], [0, -11]], ranch: [[-10, .5], [2, -8.5]], adobe: [[7.8, .5], [-7.8, .5]], trailer: [[-7.8, .4], [0, -6]] }, DOORS = { house: [0, 6.6], ranch: [-.6, 4.4], adobe: [.6, 4.8], trailer: [1.6, 3.4], diner: [0, 4.1], stilt: [-2.6, 9.2] };
function addCellars(c, add) {
  for (const o of c.slice()) {
    const L = o.farm && CELLAR[o.k]; if (!L) continue;
    for (const [a, b] of L) { const [x, z] = placeAt(o, a, b); if (c.some(q => { const t = TYPES[q.k]; return !t.line && hyp(q.x - x, q.z - z) < (t.box ? hyp(...t.box) : t.r * q.s) + 2; }) || Math.min(...roadDist(x + warpU(z), z + warpV(x))) < 13) continue; const e = add('cellar', x + warpU(z), z + warpV(x), 0, 1, { free: 1, of: o.id }); e.x = x; e.z = z; e.a = o.a; break; }
  }
}
const cellarOf = o => nearObjs.find(q => q.k === 'cellar' && q.of === o.id);
function takeCover(o) { foot.shel = o; foot.down = false; foot.low = 0; foot.v = foot.vx = foot.vz = 0; foot.x = placeAt(o, 0, 2.1)[0]; foot.z = placeAt(o, 0, 2.1)[1]; foot.h = o.a; release(); camFirst = true; snd.cellar(); buzz(20); doris('cellar', 2); hudMode(); }
function climbOut() { const o = foot.shel; if (!o) return; foot.shel = null; foot.h = o.a; foot.yaw = tor.g > .2 ? bearing(foot) : o.a; foot.safe = 1; camFirst = true; snd.cellar(); deedT = 0; hudMode(); if (hunt.hid === 1) { hunt.hid = 2; award('cellar'); doris('hid', 3); } }
function shelterStep(dt, d) {
  const o = foot.shel; foot.wind = windAt(hyp(o.x - tor.x, o.z - tor.z)); if (d < tor.r * 1.5 && tor.ef > 1 && tor.g > .8) { hunt.hid = hunt.hid || 1; shake = Math.max(shake, .8); if (R() < dt * 9) { puff('dust', o.x + (R() - .5) * 2, o.y + 1, o.z + (R() - .5) * 2, (R() - .5) * 6, 1, (R() - .5) * 6, null, 1.6); if (R() < .5) snd.rattle(); } }
}

/* ---------- people of the farms ---------- */
const FARMERS = [['#7a3b2e', 'cowboy'], ['#3f5f7a', 'cap'], ['#7c6a3a', ''], ['#4d6b45', 'beanie']];
function newFolk(o) { const i = R() * FARMERS.length | 0; const q = { ph: R() * 6, sp: 0, act: '', low: 0, s: .94 + R() * .1, seed: R() * 9, turn: 0, nod: 0, jacket: linOf(FARMERS[i][0]), hat: FARMERS[i][1], hatc: linOf('#5a3b28'), skin: linOf(pick(SKINS)), pants: linOf(pick(PANTS)), h: 0, ...o }; q.y = q.g = floorAt(q.x, q.z, o.y === undefined ? -9 : o.y); folk.push(q); return q; }
/* the family runs from the front door to the cellar */
function evacuate(o) {
  const q = cellarOf(o), D = DOORS[o.k]; if (!D) return; const n = 2 + (R() * 2 | 0);
  for (let i = 0; i < n; i++) { const [x, z] = placeAt(o, D[0] + (i - 1) * .8, D[1] + .4 + i * .3), to = q ? placeAt(q, 0, 1.7) : placeAt(o, D[0], D[1] - 1); newFolk({ x, z, s: i === 2 ? .66 : .95 + R() * .08, job: 'run', wait: i * .5, vmax: 4.6 + R() * .8, path: q ? detour(o, x, z, to[0], to[1]) : [to] }); }
}
/* around the corner of the house instead of through it */
function detour(o, x, z, tx, tz) {
  const t = TYPES[o.k], hx = t.box[0] + 1.1, hz = t.box[1] + 1.1, loc = (X, Z) => { const dx = X - o.x, dz = Z - o.z, s = sin(o.a), c = cos(o.a); return [dx * c - dz * s, dx * s + dz * c]; }, A = loc(x, z), B = loc(tx, tz), hits = (p, q) => { for (let i = 1; i < 12; i++) { const X = lerp(p[0], q[0], i / 12), Z = lerp(p[1], q[1], i / 12); if (abs(X) < hx - .4 && abs(Z) < hz - .4) return true; } return false; };
  if (!hits(A, B)) return [[tx, tz]]; let best = null, bl = 1e9; for (const s of [1, -1]) { const L = [[s * hx, hz]]; if (hits(L[0], B)) L.push([s * hx, -hz]); let l = 0, p = A; for (const q of [...L, B]) { l += hyp(q[0] - p[0], q[1] - p[1]); p = q; } if (l < bl) { bl = l; best = L; } } return [...best.map(q => placeAt(o, q[0], q[1])), [tx, tz]];
}
/* a warned family whose house fell on the cellar door */
function trap(o) { const q = cellarOf(o); if (!q || hunt.trapped.some(t => t.q === q)) return; hunt.trapped.push({ q, done: false, t: 0 }); q.stuck = true; toast('The cellar door is blocked'); tips.show('trap'); }

function folkStep(dt) {
  for (let i = folk.length - 1; i >= 0; i--) {
    const q = folk[i]; if (q.wait > 0) { q.wait -= dt; continue; } q.t = (q.t || 0) + dt; const dt0 = hunt ? hyp(q.x - tor.x, q.z - tor.z) : 1e9; let want = 0;
    if (q.path && q.path.length) { const [tx, tz] = q.path[0], l = hyp(tx - q.x, tz - q.z); if (l < .7) { q.path.shift(); if (!q.path.length) { if (q.then) q.then(q); if (q.job === 'run') { folk.splice(i, 1); continue; } } } else { want = q.vmax || 3; q.h += clamp(wrapA(Math.atan2(tx - q.x, tz - q.z) - q.h), -9 * dt, 9 * dt); } }
    q.sp = damp(q.sp, want, 7, dt); if (q.sp > .05) { q.x += sin(q.h) * q.sp * dt; q.z += cos(q.h) * q.sp * dt; q.ph += q.sp * dt * 1.9 / (.8 + .06 * q.sp); } q.y = q.g = damp(q.y, floorAt(q.x, q.z, q.y), 14, dt);
    if (q.life !== undefined && (q.life -= dt) < 0) { folk.splice(i, 1); continue; }
    if (q.think) { q.think(q, dt, dt0); if (q.out) { folk.splice(i, 1); continue; } }
    if (hyp(q.x - me.x, q.z - me.z) > 700) folk.splice(i, 1);
  }
}

/* ---------- camera behind the shoulder, or through the eyes ---------- */
const _o = new V3();
function footCamera(dt, por, jx, jy) {
  const f = foot, first = save.set.view === 'first' && !f.fly && !f.shel, K = Math.min(1, dt || .016);
  if (f.shel) {                                                        /* safe behind the cellar door, with a view of the sky */
    const o = f.shel, b = Math.atan2(tor.x - o.x, tor.z - o.z) + f.peek, D = por ? 6 : 5.2; peeps.self = false; cam.fov = por ? 66 : 54; _p.set(o.x - sin(b) * D, o.y + 1.5, o.z - cos(b) * D); _p.y = Math.max(_p.y, groundAt(_p.x, _p.z) + .8); dodge(_p, o.x, o.y + 1.3, o.z, .3); if (camFirst) eye.copy(_p); else eye.lerp(_p, 1 - Math.exp(-K * 4)); camFirst = false; if (dragId === null) f.peek = damp(f.peek, 0, .4, K);
    cam.position.set(eye.x + jx, eye.y + jy, eye.z); cam.lookAt(o.x + sin(b) * 9, o.y + 3.1, o.z + cos(b) * 9); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); return;
  }
  if (f.lock > 0) { f.lock -= K; f.yaw += wrapA(bearing(f) - f.yaw) * (1 - Math.exp(-K * 6)); f.tilt = damp(f.tilt, .12, 4, K); }
  else if (dragId === null && f.v > 1.2 && !f.fly && (time - f.dragT > 1.1)) { const w = wrapA(f.h - f.yaw); if (abs(w) < 2.3) f.yaw += clamp(w, -1, 1) * K * .8; }
  const a = f.yaw, p = f.fly ? -.12 : f.tilt, sx = sin(a), cz = cos(a), up = lerp(1.62, .62, f.low) + (f.dy || 0) - stoop('out', f); f.dy = (f.dy || 0) * Math.exp(-K * 5); cam.fov = damp(cam.fov, por ? 66 : 53, camFirst ? 99 : 6, K); peeps.self = !first;
  if (first) { const b = calm ? 0 : abs(sin(f.ph)) * .035 * clamp(f.v / 5, 0, 1); cam.position.set(f.x + jx * .4, f.y + up + b + jy * .4, f.z); cam.lookAt(cam.position.x + sx * cos(p) * 9, cam.position.y + sin(p) * 9, cam.position.z + cz * cos(p) * 9); camFirst = false; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); return; }
  const D = f.fly ? 9 : por ? 4.3 : 3.7, side = f.fly ? 0 : por ? .28 : .5; _o.set(f.x - cz * side, f.y + up + .12, f.z + sx * side); _p.set(_o.x - sx * cos(p) * D, _o.y + .22 - sin(p) * D, _o.z - cz * cos(p) * D); _p.y = Math.max(_p.y, groundAt(_p.x, _p.z) + .38); if (camFirst) arm = 1; if (!f.fly) { dodge(_p, _o.x, _o.y, _o.z, .12); const s = Math.min(doorFar(f), smooth(.12, .5, arm)); if (s < 1) { _o.set(f.x, f.y + up, f.z); _p.lerp(_o, 1 - s); if (s < .3) peeps.self = false; } }
  if (camFirst) eye.copy(_p); else { eye.x += f.vx * K * .9; eye.z += f.vz * K * .9; eye.lerp(_p, 1 - Math.exp(-K * 14)); } camFirst = false; if (arm < .22 && !f.fly) peeps.self = false;
  cam.position.set(eye.x + jx, eye.y + jy, eye.z); if (f.fly) cam.lookAt(f.x, f.y + 1, f.z); else cam.lookAt(eye.x + sx * cos(p) * 10, eye.y + .1 + sin(p) * 10, eye.z + cz * cos(p) * 10); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
}
/* a finger on the picture turns the head */
function footLook(dx, dy) { const f = foot; f.dragT = time; f.lock = 0; if (f.shel) { f.peek = clamp(f.peek - dx * .006, -2.6, 2.6); return; } f.yaw = wrapA(f.yaw - dx * .0062); f.tilt = save.set.view === 'first' ? clamp(f.tilt - dy * .0048, -1.25, 1.2) : clamp(f.tilt - dy * .0042, -.75, .7); }
