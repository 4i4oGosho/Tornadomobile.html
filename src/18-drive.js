/* ==================== 18 driving: surfaces, wind, collisions, flight ==================== */
const ARMOR = [1, .75, .55, .4], WINDK = [1, .82, .66, .52];
let shake = 0, hurtT = 0, hurtO = 0, skid = 0, sus = 0, susV = 0, puffT = 0, stampT = 0, farT = 0;
/* 2 paved, 1 dirt, 0 field, -1 water */
function surfaceAt(x, z) {
  const r = roadDist(x + warpU(z), z + warpV(x)); if (Math.min(r[0], r[1]) < 5.3) return 2; if (Math.min(r[2], r[3]) < 3.9) return 1;
  return region.coast && height(x, z) < -.9 ? -1 : 0;
}
/* direction and side offset of the road under the car, for lane assist and traffic. Null when off the road */
function laneAt(x, z, h) {
  const u = x + warpU(z), v = z + warpV(x), c = region.coast; let best = null;
  const test = (off, dir, ok) => { if (!ok || abs(off) > 6.5) return; let a = dir; if (cos(h - a) < 0) a += Math.PI; const e = abs(wrapA(h - a)); if (e < .55 && (!best || e < best.e)) best = { a, e, off: off * (cos(h - dir) < 0 ? -1 : 1) }; };
  const near = (q, m, s) => ((q - s + m / 2) % m + m) % m - m / 2;
  /* off is positive when the car is left of the centre line, seen in its own direction */
  test(near(u, 200, 0), roadHeadingZ(z), !(c && u < -150)); test(-near(v, 200, 0), roadHeadingX(x), !(c && u < -12)); return best;
}
function hurt(n, src) {
  if (!hunt || mode === 'menu' || (P.fly && src !== 'land') || P.hp <= 0) return;
  P.hp -= n * ARMOR[save.up.armor] * carC.armor * (P.anchor > .5 ? .3 : 1); if (me !== P) { if (P.hp <= 0) wrecked(); return; } hurtO = Math.max(hurtT > 0 ? hurtO : 0, clamp(.34 + n * .06, 0, .85)); hurtT = Math.max(hurtT, Math.min(.5, .12 + n * .04)); if (n > 2) buzz(Math.min(120, 20 + n * 5)); if (P.hp < 35) doris('low');
  if (P.hp <= 0) { P.hp = 0; breakdown(src); }
}

/* wind speed at a distance from the tornado, in the units of the driving model */
const windAt = d => tor.ef > .3 && tor.g > .6 && d < tor.r * 9 ? Math.min((tor.ef * 2 + 4) * Math.pow(tor.r * 1.6 / Math.max(d, 1), 1.5), 30) : 0;
function drive(dt) {
  const K = I.key, d = dT(P), r = tor.r, mine = me === P; hurtT -= dt; P.safe = Math.max(0, (P.safe || 0) - dt); if (P.fly) return flight(dt);
  const on = mode === 'drive', key = (a, b) => (K[a] || K[b] ? 1 : 0);
  const raw = on ? clamp(I.st + key('ArrowRight', 'KeyD') - key('ArrowLeft', 'KeyA'), -1, 1) : 0; P.st = damp(P.st, raw, abs(raw) > abs(P.st) ? 9 : 13, dt); let st = P.st;
  const gas = on && (I.gas || key('ArrowUp', 'KeyW')) ? 1 : 0, brk = on && (I.brk || key('ArrowDown', 'KeyS')) ? 1 : 0; I.g = gas; I.b = brk;
  let fx = sin(P.h), fz = cos(P.h), v = P.vx * fx + P.vz * fz, lat = P.vx * fz - P.vz * fx;
  const sf = P.surf = surfaceAt(P.x, P.z), c = carC, e = save.up.engine, ti = save.up.tires, off = sf < 2 ? c.off * (1 + ti * .07) : 1, wet = wetNow * (sf === 2 ? .12 : .2) * (1 - ti * .22);
  const top = [16, 24, 31, 39][sf + 1] * (1 + e * .1) * c.speed * off * (1 - wet * .5);
  if (P.anchor > .5 || !mine || (I.anchor && abs(v) < 4)) { v = damp(v, 0, 8, dt); lat = damp(lat, 0, 8, dt); }
  else {
    if (gas) v += (11 + e * 2.2) * c.accel * (1 - Math.max(v, 0) / top) * dt * (v < 0 ? 2 : 1); if (brk) v > .4 ? v = Math.max(0, v - 24 * (1 - wet) * dt) : v = Math.max(v - 8 * dt, -9);
    if (!gas && !brk) v -= v * (on ? .35 : .8) * dt; if (v > top) v = lerp(v, top, clamp(dt * 1.5, 0, 1));
  }
  /* lane assist: follows the bends while the wheel is left alone */
  if (save.set.assist && sf > 0 && v > 5 && abs(raw) < .06) { const L = laneAt(P.x, P.z, P.h); if (L) { const want = clamp((sf === 2 ? -2.4 : 0) - L.off, -3, 3); P.h += clamp(wrapA(L.a + want * .035 - P.h), -.5, .5) * clamp(dt * 1.9, 0, 1); } }
  const drift = brk && abs(st) > .4 && v > 9 ? 1 : 0, yaw = -st * clamp(v / 9, -1, 1) * (1.25 - clamp(v / 39, 0, 1) * .62) * (1 + drift * .45) * lerp(1, c.grip, .6) * dt; if (!P.air) P.h += yaw;
  /* the velocity turns more slowly than the nose: that is the slide */
  const hold = (drift ? .35 : [.4, .62, .72, .86][sf + 1]) * clamp(c.grip * (1 - wet * .6), .3, 1.1), a = P.air ? 0 : yaw * Math.min(hold, 1), ox = v * fx + lat * fz, oz = v * fz - lat * fx, ca = cos(a), sa = sin(a);
  let vx = ox * ca + oz * sa, vz = oz * ca - ox * sa; fx = sin(P.h); fz = cos(P.h); v = vx * fx + vz * fz; lat = vx * fz - vz * fx; lat *= Math.exp(-dt * (P.air ? .1 : (sf === 2 ? 6 : 3.4) * c.grip * (drift ? .4 : 1) * (1 + ti * .12)));
  skid = damp(skid, !P.air && (abs(lat) > 2.2 || (brk && v > 14)) ? 1 : 0, 9, dt); vx = v * fx + lat * fz; vz = v * fz - lat * fx;
  /* wind near the tornado: inwards and around, counter-clockwise */
  const nx = (tor.x - P.x) / (d || 1), nz = (tor.z - P.z) / (d || 1); let w = 0;
  if (tor.ef > .3 && tor.g > .6 && d < r * 9) {
    w = windAt(d); if (mine) shake = Math.max(shake, clamp(r * 2 / d, 0, .7) * (P.anchor > .5 ? .5 : 1)); const k = Math.max(0, w * WINDK[save.up.armor] * c.wind - (mine ? 0 : 6)) * (P.anchor > .5 ? 0 : 1) * dt; /* the handbrake holds a parked car for a while */ vx += (nx * .8 - nz * .7) * k; vz += (nz * .8 + nx * .7) * k;
    if (d < r * 2.4) { hurt(dt * 7 * (r * 2.4 - d) / r, 'wind'); if (mine) doris('near'); } if (mine && P.dead) return;
    const holds = P.anchor > .5 && tor.ef < (c.hold || 3.3) + save.up.armor * .65; if (d < r * .9 && mine) hunt.inside = (hunt.inside || 0) + dt;
    if (d < r * 1.05 && tor.ef > .8 && !P.safe && !holds) return lift();
  }
  P.wind = w; if (sf < 0) { const dep = clamp(-.62 - height(P.x, P.z), 0, 4), k = Math.exp(-dt * dep * 1.5); vx *= k; vz *= k; vx += dep * 2.2 * dt; if (dep > .8) hurt(dt * 5, 'water'); if (dep > .35) { doris('water'); const s = hyp(vx, vz); if (R() < dt * Math.min(16, s * 2.2) && s > 1.2) { const e = R() < .5 ? 1.3 : -1.3; puff('splash', P.x + fx * 2.2 + fz * e, -.5, P.z + fz * 2.2 - fx * e, vx * .3 + fz * e * 1.6, 1.4 + R() * Math.min(3, s * .4), vz * .3 - fx * e * 1.6, WHITEV, .5 + Math.min(.5, s * .05)); } } }
  P.vx = vx; P.vz = vz; P.x += vx * dt; P.z += vz * dt; collide(dt); if (mine && P.dead) return;
  /* height: the car follows the ground, but leaves it over sharp crests */
  const gy = height(P.x, P.z); if (!P.air) { P.vy -= 15 * dt; if (P.y + P.vy * dt > gy + .06 && abs(v) > 13) P.air = true; else { P.vy = clamp((gy - P.y) / dt, -6, 6); susV -= clamp((gy - P.y) / dt - (P.gvy || 0), -3, 3) * .16; P.gvy = clamp((gy - P.y) / dt, -6, 6); P.y = gy; } }
  if (P.air) { P.vy -= 15 * dt; P.y += P.vy * dt; P.airT = (P.airT || 0) + dt; if (P.y <= gy) { const hit = -P.vy + (P.gvy || 0) * .5; P.air = false; P.y = gy; P.vy = 0; P.gvy = 0; susV -= clamp(hit, 0, 9) * .5; if (P.airT > .3) { snd.hit(180, .3, clamp(hit / 7, .2, 1.4)); shake = Math.max(shake, clamp(hit / 12, 0, .7)); if (hit > 6.5) hurt((hit - 6) * 2, 'jump'); for (let i = 0; i < 6; i++) wheelPuff(sf, v, 1.6); } P.airT = 0; } }
  P.v = v; P.lat = lat; const sp = abs(v); if (mine) { hunt.vmax = Math.max(hunt.vmax, v); hunt.km += sp * dt / 1000; save.stats.km += sp * dt / 1000; if (save.stats.km >= 100) award('km100'); }
  /* dust, spray, smoke, tracks through the crop */
  if (sp > 5 && !P.air && (puffT -= dt * (sp * (sf === 2 ? .45 : .8) + skid * 14)) < 0) { puffT = 1; if (sf >= 0 ? sf < 2 || wetNow > .5 || skid > .5 : gy > -.5) wheelPuff(sf, v, 1); }
  if (P.hp < 35 && R() < dt * (P.hp < 15 ? 14 : 7)) puff('smoke', P.x + fx * 2, P.y + 1.2, P.z + fz * 2, P.vx * .5, 1.5, P.vz * .5, SMOKEV);
  if (sf === 0 && !P.air && (stampT -= sp * dt) < 0) { stampT = .32; const rw = carC.wheel; for (const s of [1, -1]) for (const q of [rw.zf, rw.zr]) stampMap(tramp, U.tM.value, P.x + fx * q + fz * s * rw.x, P.z + fz * q - fx * s * rw.x, .42, 1); }
  farT = d > 560 && mine ? farT + dt : 0; if (farT > 25) { farT = 0; doris('far'); } if (sf === 0 && sp > 8) doris('field');
  pose(dt, gas, brk, st);
}
function wheelPuff(sf, v, k) {
  const w = carC.wheel, fx = sin(P.h), fz = cos(P.h), s = R() < .5 ? 1 : -1, x = P.x + fx * w.zr + fz * s * w.x, z = P.z + fz * w.zr - fx * s * w.x, y = groundAt(x, z) + .2;
  if (sf === 2 && skid > .5 && wetNow < .6) puff('smoke', x, y, z, P.vx * .2, .6, P.vz * .2, WHITEV, .8 * k); else if (sf === 2) puff('spray', x, y, z, P.vx * .55, 1.2 + R() * 1.6, P.vz * .55, WHITEV, k); else puff('dust', x, y, z, P.vx * .25 + (R() - .5) * 2, .6 + R(), P.vz * .25 + (R() - .5) * 2, sf === 1 ? U.uDirt.value : FIELDV.copy(U.uDirt.value).lerp(U.uG0.value[7], .35), (.7 + abs(v) * .02) * k);
}
const FIELDV = new V3();

/* model pose: slope of the ground, squat, dive, body roll, springs */
function pose(dt, gas = 0, brk = 0, st = 0) {
  const fx = sin(P.h), fz = cos(P.h), v = P.v, w = carC.wheel, H2 = (a, b) => height(P.x + fx * a + fz * b, P.z + fz * a - fx * b), slope = P.air ? clamp(-P.vy * .03, -.3, .3) : -Math.atan2(H2(w.zf, 0) - H2(w.zr, 0), w.zf - w.zr), tilt = P.air ? 0 : Math.atan2(H2(0, w.x) - H2(0, -w.x), 2 * w.x);
  P.pit = damp(P.pit, slope, 11, dt); P.rol = damp(P.rol, tilt, 11, dt); susV += (-sus * 130 - susV * 11) * dt; sus = clamp(sus + susV * dt, -.16, .14);
  const rough = P.surf < 2 && !P.air ? sin(time * 23) * .022 * clamp(abs(v) / 15, 0, 1) : 0, fd = calm ? 0 : 1; truck.position.set(P.x, P.y + .04, P.z); truck.rotation.set(P.pit, P.h, P.rol);
  if (truck.body) { const b = truck.body; b.dive = damp(b.dive || 0, (brk && v > 2 ? .045 : 0) - gas * .028 * clamp(1 - v / 40, 0, 1), 7, dt); b.lean = damp(b.lean || 0, st * clamp(v / 26, 0, 1) * .075 * carC.mass, 7, dt); b.position.y = b.lift + (sus + rough) * fd - P.anchor * (carC.drop || .12); b.rotation.set(b.dive, 0, b.lean); }
  for (const q of wheels) { q.m.rotation.x += v * dt / q.r; if (q.front) q.g.rotation.y = -st * .46; }
  P.anchor = damp(P.anchor, I.anchor && abs(v) < 4 ? 1 : 0, 6, dt); if (skirt) skirt.position.y = .32 - P.anchor * .52;
  carEm[7] = brk ? 1 : 0; carEm[3] = brk ? 3.2 : .9; carEm[4] = 1 + (sin(time * 9) > 0 ? 1.6 : 0); const n = U.uNight.value; carEm[2] = 1.6 + n * 1.6;
  blob.position.set(P.x, P.y - (P.air ? P.y - height(P.x, P.z) : 0) + .05, P.z); blob.rotation.set(P.pit, P.h, P.rol); blob.visible = true;
  const lx = P.x + fx * 2.6, lz = P.z + fz * 2.6; U.uLp.value.set(lx, P.y + .9, lz); U.uLd.value.set(fx * cos(P.pit), -.09 - sin(P.pit), fz * cos(P.pit)).normalize(); U.uLi.value = (mode === 'menu' ? MOODS[moodKey].lamps : lampsK) * 5;
}

/* ---------- hitting things ---------- */
function collide() {
  const fx = sin(P.h), fz = cos(P.h);
  for (const o of nearObjs) {
    if (gone.has(o.id)) continue; const t = TYPES[o.k], bx = P.x - o.x, bz = P.z - o.z, reach = (t.box ? hyp(t.box[0], t.box[1] + abs(t.off || 0)) : t.line ? 5 : t.rad ? t.r * 1.45 : t.r) * o.s + 3.2; if (bx * bx + bz * bz > reach * reach || t.water) continue;
    for (const q of [carC.len - 1.3, 1.3 - carC.len]) {
      const cx = P.x + fx * q, cz = P.z + fz * q, dx = cx - o.x, dz = cz - o.z, ca = cos(o.a), sa = sin(o.a); let px, pz, gap;
      if (t.box || t.line) {
        const lx = dx * ca - dz * sa, lz = dx * sa + dz * ca, hx = t.line ? .05 : t.box[0] * o.s, hz = t.line ? 5 : t.box[1] * o.s, of = (t.off || 0) * o.s, qx = lx - clamp(lx, -hx, hx), qz = lz - of - clamp(lz - of, -hz, hz), l = hyp(qx, qz); let nx, nz;
        if (l > 1e-4) { nx = qx / l; nz = qz / l; gap = l - (t.line ? .95 : 1.1); } else { const ex = hx - abs(lx), ez = hz - abs(lz - of); if (ex < ez) { nx = Math.sign(lx) || 1; nz = 0; gap = -ex - 1.1; } else { nx = 0; nz = Math.sign(lz - of) || 1; gap = -ez - 1.1; } }
        px = nx * ca + nz * sa; pz = nz * ca - nx * sa;
      } else { const l = hyp(dx, dz) || .01, rr = t.rad ? t.rad(Math.atan2(dx * sa + dz * ca, dx * ca - dz * sa)) * o.s : t.r * (t.tree || t.hard ? o.s : 1); px = dx / l; pz = dz / l; gap = l - rr - 1.1; }
      if (gap > 0) continue; const vn = P.vx * px + P.vz * pz, sp = hyp(P.vx, P.vz);
      if (t.cow) { if (sp < 4) { P.vx *= .8; P.vz *= .8; continue; } P.vx *= .45; P.vz *= .45; o.x -= px * 5; o.z -= pz * 5; o.a += 1; o.mat = null; matrixOf(o); cullDirty = true; hurt(6, 'cow'); shake = .6; snd.moo(); snd.hit(300, .2, .8); doris('cowhit'); break; }
      if (t.soft || t.pole || t.line || t.siren) {
        if (sp < 1) { P.x -= px * gap; P.z -= pz * gap; break; } smash(o, 2); const k = t.pole || t.siren ? .5 : t.soft === 2 ? .66 : t.line ? .94 : o.k === 'bale' ? .72 : .9; P.vx *= k; P.vz *= k; hurt(t.pole || t.siren ? 8 : t.soft === 2 ? 4 : t.line ? .7 : 1.4, 'soft');
        shake = Math.max(shake, t.pole ? .8 : t.line ? .2 : .4); susV += .6; snd.hit(t.line ? 1400 : 700, .22, t.pole ? 1.6 : .7); if (o.k === 'mailbox') doris('mailbox'); else if (o.k === 'cactus') doris('cactus'); else if (t.line) doris('fence'); break;
      }
      P.x -= px * gap; P.z -= pz * gap; if (vn < 0) { P.vx -= vn * 1.35 * px; P.vz -= vn * 1.35 * pz; if (vn < -4) { hurt((-vn - 3) * 1.25, 'crash'); shake = 1; snd.hit(480, .4, clamp(-vn / 9, .5, 2.4)); snd.glass(-vn); for (let i = 0; i < 7; i++) puff(i % 2 ? 'spark' : 'dust', cx - px, P.y + .8, cz - pz, px * 4 + (R() - .5) * 7, R() * 5, pz * 4 + (R() - .5) * 7, i % 2 ? SPARKV : null); if (vn < -9) doris('crash'); } }
      break;
    }
  }
}

/* ---------- carried by the tornado ---------- */
function lift() {
  P.fly = .01; P.air = false; P.vy = 0; P.flyT = 2.9 + R() * .9; P.thrown = 0; I.anchor = false; P.anchor = 0; if (me !== P) { snd.whoosh(); doris('ride', 3); return; } hunt.flights++; save.stats.flights++; award('fly'); doris('lift', 3); snd.whoosh(); shake = 1; buzz([60, 40, 120]); hudMode();
}
/* a clear place to come down: no buildings, no sea, not in the path of the tornado */
function landing() {
  let best = null, bs = -1e9; const a0 = Math.atan2(P.z - tor.z, P.x - tor.x) - .5;
  for (let i = 0; i < 26; i++) {
    const a = a0 - R() * 1.6 + (i > 14 ? R() * 5 : 0), q = tor.r + 105 + R() * 70, x = tor.x + cos(a) * q, z = tor.z + sin(a) * q; let s = -abs(a - a0) * 6 - cos(Math.atan2(x - tor.x, z - tor.z) - tor.h) * 25; if (region.coast && x + warpU(z) < -24) s -= 200; s += surfaceAt(x, z) * 5;
    for (const L of around(x, z)) for (const o of L) { if (gone.has(o.id) || TYPES[o.k].line) continue; const t = TYPES[o.k], m = hyp(o.x - x, o.z - z) - (t.box ? hyp(...t.box) : t.r * 1.3); if (m < 5) s -= t.big || t.hard || t.tree ? 80 : 12; }
    if (s > bs) { bs = s; best = [x, z]; }
  }
  return best;
}
function flight(dt) {
  P.fly += dt; const d = dT(P), r = tor.r, mine = me === P; if (mine) shake = Math.max(shake, .35); const wob = sin(time * 1.7) * .5;
  if (!P.thrown) {
    const a = Math.atan2(P.z - tor.z, P.x - tor.x) - dt * 2.3, q = lerp(d, r * 1.45 + P.fly * 4, clamp(dt * 2, 0, 1)), ox = P.x, oz = P.z; P.x = tor.x + cos(a) * q; P.z = tor.z + sin(a) * q; P.vx = (P.x - ox) / dt; P.vz = (P.z - oz) / dt; P.y += dt * (9 + P.fly * 7);
    if (P.fly > P.flyT) { const L = landing(); P.thrown = { x: P.x, y: P.y, z: P.z, tx: L[0], tz: L[1], t: 0, T: 2.3, rx: truck.rotation.x, rz: truck.rotation.z }; }
    P.h += dt * 1.9; truck.rotation.set(P.fly * 1.5, P.h, P.fly * 1.1 + wob);
  } else {
    const q = P.thrown, k = Math.min(1, (q.t += dt) / q.T), gy = groundAt(q.tx, q.tz), ox = P.x, oz = P.z; P.x = lerp(q.x, q.tx, k); P.z = lerp(q.z, q.tz, k); P.y = lerp(q.y, gy, k) + 22 * k * (1 - k) * (1 - k * .3); P.vx = (P.x - ox) / dt; P.vz = (P.z - oz) / dt;
    const turn = (a, k) => { const n = Math.round(a / TAU) * TAU; return lerp(a, n, smooth(.1, 1, k)); }; P.h += dt * 1.2 * (1 - k); truck.rotation.set(turn(q.rx, k), P.h, turn(q.rz, k));
    if (k >= 1) {
      P.fly = 0; P.thrown = 0; P.vx *= .22; P.vz *= .22; P.y = height(P.x, P.z); P.vy = 0; P.gvy = 0; P.v = 0; P.pit = P.rol = 0; P.safe = 3.5; P.h = Math.atan2(P.vx, P.vz); susV = -3.5; if (mine) shake = 1.2; snd.hit(200, .8, mine ? 2.6 : clamp(260 / hyp(P.x - me.x, P.z - me.z), .2, 2)); snd.glass(20); for (let i = 0; i < 16; i++) puff('dust', P.x + (R() - .5) * 4, P.y + .4, P.z + (R() - .5) * 4, (R() - .5) * 13, 1 + R() * 4, (R() - .5) * 13, null, 2.2);
      hurt(27 + tor.ef * 5 + R() * 8, 'land'); hudMode(); if (P.dead || !mine) return; doris('land', 3); award('land'); if (mode === 'drive') camFirst = true;
    }
  }
  truck.position.set(P.x, P.y, P.z); if (truck.body) { truck.body.rotation.set(0, 0, 0); truck.body.position.y = truck.body.lift; } blob.visible = false; for (const w of wheels) w.m.rotation.x += dt * 9; P.wind = 30; P.v = hyp(P.vx, P.vz);
}
