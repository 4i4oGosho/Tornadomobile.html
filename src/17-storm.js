/* ==================== 17 the storm: life of the tornado, weather, destruction ==================== */
const groundAt = (x, z) => region.coast ? Math.max(height(x, z), -.6) : height(x, z);
const LAND = new V3(), SPRAY = new V3(.42, .50, .52); let wetNow = .3, rainNow = 0, hailNow = 0;

/* put a new tornado into the world, still inside its cloud */
function newStorm(card, first) {
  const r = rngOf(card.seed + 77), a = (r() - .5) * .8, d = first ? 560 : 640 + r() * 170; let x = P.x + sin(a) * d, z = P.z + cos(a) * d;
  if (card.kind === 'spout') [x, z] = unwarp(-100 - r() * 30, P.z + d * (r() < .8 ? 1 : -1));
  Object.assign(tor, { x, z, h: r() * TAU, ef: 0, max: card.ef, t: 0, born: first ? 9 : 11 + r() * 7, life: (first ? 200 : 165) + r() * 45, g: 0, r: 7, rope: 0, kind: card.kind, vx: 0, vz: 0, wall: 0, said: {}, eaten: 0 });
  /* heavy rain falls on the side away from the sun; wrapped storms hide the tornado in it */
  const s = U.uSunH.value, sa = Math.atan2(-s.x, -s.y) + (r() - .5) * .9; tor.core = { a: sa, d: card.wrapped ? 120 : 330 + r() * 60, r: card.wrapped ? 175 : 220, w: card.wrapped ? .62 : 1 };
}
/* move a value of the storm look towards the current kind; roping out turns every kind into a rope */
function shapeStorm(dt) {
  const K = KINDS[tor.kind], Q = KINDS.rope, k = tor.rope, m = (a, b) => lerp(a, b, k), sh = TU.uSh.value;
  sh.set(m(K.r0, Q.r0), m(K.r1, Q.r1), m(K.pw, Q.pw), m(K.flare, Q.flare)); tor.ph += dt * m(K.spin, Q.spin) * (.7 + tor.ef * .12);
  const lx = -tor.vx * 2.6, lz = -tor.vz * 2.6, w = TU.uSw.value; w.set(m(K.sway, 52), damp(w.y, lx, .5, dt), damp(w.z, lz, .5, dt), tor.ph % (TAU * 40));
  TU.uMu.value = K.multi && k < .5 ? 1 : 0; TU.uDn.value = m(K.dens, 1); const on = smooth(-4, 7, tor.t - tor.born) * (1 - smooth(.3, 1, k) * .75) * clamp(tor.ef * .8 + .35, 0, 1);
  TU.uDu.value.set((tor.r * 1.45 * K.dust + 14) * on, (12 + tor.r * .52) * (.4 + .6 * on));
  U.uTor.value.set(tor.x, groundAt(tor.x, tor.z), tor.z); U.uTs.value.set(Math.max(tor.r, 3), clamp(.35 + tor.ef * .22, 0, 1), tor.g, k); U.uWall.value = tor.wall;
  /* over the sea the funnel lifts spray, not soil */
  LAND.copy(linV(region.dust)); const wet = region.coast ? 1 - smooth(-60, -34, tor.x + warpU(tor.z)) : 0; U.uDust.value.copy(LAND).lerp(SPRAY, wet);
}
function stormStep(dt) {
  const S = KSIM[tor.kind], card = hunt.card, k = (tor.t += dt) - tor.born, L = tor.life, d = dT();
  tor.wall = clamp(.2 + tor.t / tor.born * .8, 0, 1) * (1 - smooth(L + 6, L + 20, k) * .85);
  tor.g = k < 0 ? 0 : k < L ? smooth(0, 9, k) : 1 - smooth(L + 6, L + 15, k); tor.rope = smooth(L - 5, L + 6, k);
  tor.ef = tor.max * smooth(0, 38, k + 3) * (1 - smooth(L - 8, L + 13, k) * .9) * (1 + .05 * sin(tor.t * .31) + .04 * sin(tor.t * .83));
  tor.r = damp(tor.r, (7 + tor.ef * 7.3) * S[2] * (1 - .5 * tor.rope), 1.6, dt);
  /* path: it wanders, but does not lose interest in the player */
  tor.h += (sin(tor.t * .23) * .25 + sin(tor.t * .61) * .2) * dt; const steer = (a, m) => { tor.h += clamp(wrapA(a - tor.h), -m, m) * dt; };
  if (d > 500) steer(bearing() + Math.PI, .4);
  if (region.coast) { const u = tor.x + warpU(tor.z); if (card.kind === 'spout') { if (u > -58) steer(-Math.PI / 2, .5); else if (u < -165) steer(Math.PI / 2, .6); } else if (u < -140) steer(Math.PI / 2, .7); }
  const sp = (k < 0 ? 1.5 : 7 + tor.max * 1.1) * S[3] * (.35 + .65 * tor.g); tor.vx = sin(tor.h) * sp; tor.vz = cos(tor.h) * sp; tor.x += tor.vx * dt; tor.z += tor.vz * dt;
  /* the co-pilot comments */
  const once = (key, f) => { if (!tor.said[key]) { tor.said[key] = 1; f(); } };
  if (k > -6) once('wall', () => doris('wall')); if (k > 1) once('form', () => { doris('form', 2); snd.sirens(d); });
  if (k > 10) once('touch', () => doris('touch', 2)); if (tor.ef > 2.6 && tor.max > 2.8) once('ef3', () => doris('ef3')); if (tor.ef > 4.45) once('ef5', () => doris('ef5', 2)); if (k > L - 4) once('rope', () => doris('rope', 2)); if (k > L + 14) once('gone', () => doris('gone', 2));
  shapeStorm(dt); if (k > 9.2 && k < L + 8 && tor.ef > .5) wreck();
  if (k > 6 && k < L + 8 && R() < dt * (2 + tor.ef * 2.4)) { const a = R() * TAU; toss('bit', tor.x + cos(a) * tor.r, tor.z + sin(a) * tor.r, .3 + R() * .5, region === REGIONS.coast ? '#8d8a70' : region === REGIONS.desert ? '#8a5a40' : '#6f6248', true); }
  weather(dt, card);
  /* whoever still drives goes home when the show is over. On foot, or with people waiting under a cellar door, there is time */
  if (k > L + 15) { hunt.over += dt; const wait = me !== P || rescues() > 0; if (wait && !hunt.told) { hunt.told = true; toast(rescues() ? 'Storm over. A family is still in the cellar' : 'Storm over. Get in when you are done'); hudNums(); } if (hunt.over > (wait ? 240 : hunt.told ? 1.5 : 4) && !me.fly && mode !== 'drone') finish('ok'); }
}
function weather(dt, card) {
  const c = tor.core, a = c.a + sin(time * .05) * .12, cx = tor.x + sin(a) * c.d, cz = tor.z + cos(a) * c.d, S = seer(), q = hyp(S.x - cx, S.z - cz) / c.r, life = clamp(tor.t / 10, .4, 1) * (1 - smooth(tor.life + 8, tor.life + 18, tor.t - tor.born) * .7), dry = region.wet < .2 ? .6 : 1;
  U.uCore.value.set(cx, cz, c.r, c.w * life * (region.wet < .2 ? .75 : 1)); const inside = Math.exp(-q * q);
  rainNow = damp(rainNow, clamp((.10 + inside * 1.1) * life * dry, 0, 1), 1.2, dt); wetNow = damp(wetNow, clamp(region.wet + inside * .8, 0, 1), .12, dt); U.uRain.value = rainNow; U.uWet.value = wetNow;
  /* hail falls between the rain and the tornado */
  let h = 0; if (card.hail) { const hx = tor.x + sin(a + .75) * 230, hz = tor.z + cos(a + .75) * 230, e = hyp(me.x - hx, me.z - hz); h = (1 - smooth(70, 135, e)) * life * (tor.t > tor.born ? 1 : 0); hunt.hx = hx; hunt.hz = hz; }
  hailNow = damp(hailNow, h, 2, dt); U.uHail.value = hailNow > .02 ? hailNow : 0;
  if (hailNow > .3 && !me.fly && !foot.shel && R() < dt * 5 * hailNow) { if (me === P) { hurt(.55 + R() * .5, 'hail'); snd.tick(); } else { harm((1.1 + R()) * (save.gear.helmet ? .25 : 1), 'hail'); hurt(.5, 'hail'); if (save.gear.helmet) snd.tick(); } doris(me === P ? 'hail' : 'hailfoot'); }
  hailStones(dt);
  /* a rainbow may show up late in the storm, opposite the sun */
  U.uBow.value = damp(U.uBow.value, card.bow && tor.t - tor.born > tor.life * .5 ? 1 : 0, .12, dt);
  const w = U.uWind.value, wa = .6 + sin(time * .07) * .7; w.set(sin(wa), cos(wa), .34 + tor.ef * .05 + rainNow * .2, 0);
  sweep(dt);
}
/* marks on the ground */
let mapT = 0;
function sweep(dt) {
  if (tor.g > .92 && tor.ef > .5) stampMap(scar, U.tS.value, tor.x, tor.z, tor.r * 1.05, 1);
  if ((mapT -= dt) > 0) return; mapT = .16; sweepMap(scar, U.tS.value, tor.x, tor.z); sweepMap(tramp, U.tM.value, me.x, me.z);
  for (const [M, t] of [[scar, U.tS.value], [tramp, U.tM.value]]) if (M.dirty) { t.needsUpdate = true; M.dirty = false; }
}

/* ---------- destruction ---------- */
const NEED = { house: 1.6, ranch: 1.6, church: 2.4, watertower: 2.4, elevator: 3, lighthouse: 3.4, turbine: 2, diner: 1.4, gas: 1.8, shop: 1.8, stilt: 1.3, adobe: 1.8, silo: 1.4 };
/* by: 0 lightning, 1 tornado, 2 player */
function smash(o, by) {
  const t = TYPES[o.k]; gone.set(o.id, 1); cullDirty = true; const d = hyp(o.x - me.x, o.z - me.z); if (o.y === undefined) o.y = groundY(o);
  if (t.pole) { cutWires(o.id); if (by !== 0) powerFlash(o); if (by === 1) doris('pole'); }
  if (by === 1) {
    tor.eaten++;
    if (t.cow) { toss('cow', o.x, o.z, 1); doris('cow'); return; }
    if (o.k === 'bale') { toss('bale', o.x, o.z, 1); return; } if (t.tree && R() < .5) toss('tree', o.x, o.z, .7);
    burst(o, t.big ? 18 : t.line ? 2 : 4);
    if (t.big) {
      addRubble(o); if (ruins.length < 24) ruins.push({ x: o.x, z: o.z, r: Math.max(...(t.box || [t.r])) * o.s, ef: tor.ef }); snd.hit(260, 1.3, clamp(220 / d, .1, 1.6)); if (d < 420) shake = Math.max(shake, .5); for (let i = 0; i < 7; i++) puff('dust', o.x + (R() - .5) * 8, o.y + 1 + R() * 4, o.z + (R() - .5) * 8, (R() - .5) * 9, 1 + R() * 3, (R() - .5) * 9, null, 3);
      if (o.farm) { if (hunt && hunt.warned.has(o.id)) { const b = Math.round(90 * hunt.card.pay / 5) * 5; hunt.saved++; hunt.earn += b; hudNums(); toast(`Family safe in the cellar +${cash(b)}`, 'good'); award('saved'); doris('saved', 2); trap(o); } else { if (hunt) hunt.lost++; doris('house'); } }
    }
  } else if (by === 2) { const c = t.deb || ['#77695a']; for (let i = 0; i < (t.line ? 5 : 8); i++) puff('dirt', o.x, o.y + .4 + R() * Math.min(t.h, 3), o.z, P.vx * .5 + (R() - .5) * 6, 1 + R() * 5, P.vz * .5 + (R() - .5) * 6, colV(c[i % c.length]), 1.8); }
  else burst(o, 6);
}
const colCache = {}, colV = c => colCache[c] || (colCache[c] = linV(c));
function wreck() {
  for (const list of around(tor.x, tor.z)) for (const o of list) {
    if (gone.has(o.id)) continue; const t = TYPES[o.k]; if (t.hard || t.keep) continue; const dx = o.x - tor.x, dz = o.z - tor.z, m = tor.r * (t.big ? 1.02 : 1.3) + (t.box ? 4 : t.r) * .8;
    if (dx * dx + dz * dz < m * m && tor.ef >= (NEED[o.k] || (t.big ? 1.1 : .45))) smash(o, 1);
  }
}
