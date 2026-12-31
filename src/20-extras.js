/* ==================== 20 probes, farm warnings, traffic ==================== */
/* ---------- probes: drop one in the path and let the tornado find it ---------- */
const probes = []; let probeG = null;
function dropProbe() {
  if ((mode !== 'drive' && mode !== 'walk') || me.fly || foot.shel || !hunt || paused) return; if (hunt.probes <= 0) { toast('No probes left'); return; } if (!wx.on) { toast('No storm to drop it for'); return; } if (tor.t < tor.born - 4) { toast('Wait for the funnel'); return; }
  hunt.probes--; hunt.dropped++; if (!probeG) probeG = probeGeo();
  let p = probes.find(q => !q.on); if (!p) { const m = new T3.Mesh(probeG, objMaterial({ uEm: { value: EM.slice() } })); m.renderOrder = 6; m.layers.enable(1); scene.add(m); p = { m }; probes.push(p); }
  const q = me === P ? -carC.len - .9 : 1.1, x = me.x + sin(me.h) * q, z = me.z + cos(me.h) * q; Object.assign(p, { on: true, x, z, y: groundAt(x, z), st: 0, t: 0, a: R() * 6 }); p.m.visible = true; p.m.position.set(x, p.y, z); p.m.rotation.set(0, p.a, 0); snd.drop(); buzz(15); hudProbes(); doris('probe', 2);
}
function clearProbes() { for (const p of probes) { p.on = false; p.m.visible = false; } }
function probesStep(dt) {
  for (const p of probes) {
    if (!p.on) continue; p.t += dt; const q = p.m.material.uniforms.uEm.value; q[4] = sin(p.t * 7) > .2 ? 3.4 : .2; const d = hyp(p.x - tor.x, p.z - tor.z);
    if (p.st === 0) { if (d < tor.r * 1.15 + 2 && tor.ef > .5 && tor.g > .9) { p.st = 1; p.r = d; p.h = .5; p.b = Math.atan2(p.z - tor.z, p.x - tor.x); hunt.probeHits++; save.stats.probes++; const got = Math.round((130 + tor.ef * 55) * hunt.card.pay / 5) * 5; pay(got); toast(`Probe data +${cash(got)}`, 'good'); snd.cash(); doris('probeok', 3); award('probe'); if (save.stats.probes >= 5) award('probe5'); } else if (p.t > 25 && d > 420) { p.on = false; p.m.visible = false; doris('probemiss'); } }
    else { p.h += dt * (6 + p.h * .4); p.b -= dt * 2.6; p.r = lerp(p.r, tor.r * 1.05 + p.h * .15, clamp(dt, 0, 1)); p.x = tor.x + cos(p.b) * p.r; p.z = tor.z + sin(p.b) * p.r; p.m.position.set(p.x, groundAt(tor.x, tor.z) + p.h, p.z); p.m.rotation.set(p.t * 4, p.t * 3, p.t * 2); if (p.h > 230) { p.on = false; p.m.visible = false; } }
  }
}
/* ---------- honk at farms so that people reach the cellar in time ---------- */
let hornT = 0;
function farmStep(dt) {
  if ((hornT -= dt) > 0 || me !== P || P.fly || !wx.on || tor.t < tor.born - 5) return; hornT = .25;
  for (const o of nearObjs) {
    if (!o.farm || o.mine || gone.has(o.id) || hunt.warned.has(o.id) || hyp(o.x - P.x, o.z - P.z) > 52) continue;
    hunt.warned.add(o.id); save.stats.warned++; const got = Math.round(20 * hunt.card.pay / 5) * 5; pay(got); snd.horn(); toast(`Farm warned +${cash(got)}`, 'good'); doris('warn', 2); if (save.stats.warned >= 10) award('neighbor'); evacuate(o); break;
  }
}

/* ---------- other cars, all sensibly driving away from the storm ---------- */
const cars = [], CARN = { sedan: 5, suv: 4, truck: 3 }, CARLEN = { sedan: 2.3, suv: 2.35, truck: 5.7 }, CARCOL = ['#8fa3a8', '#c9c4b6', '#5b2f28', '#2f4a63', '#d8d4c8', '#3d4a3c', '#8a1f1a', '#b98a2e']; let carM = null, carN = 5, carT = 0;
function makeTraffic() { carM = {}; for (const k in CARN) { const m = new T3.InstancedMesh(TRAFFIC[k](), objMat, CARN[k]); m.instanceColor = new T3.InstancedBufferAttribute(new Float32Array(CARN[k] * 3), 3); m.count = 0; m.frustumCulled = false; m.renderOrder = 9; m.layers.enable(1); scene.add(m); carM[k] = m; } }
const clearTraffic = () => { cars.length = 0; };
/* c.ax 0: road runs along z at u = c.line; 1: along x at v = c.line. c.s: place along the road */
function carPos(c) {
  const [x, z] = c.ax ? unwarp(c.s, c.line + c.side) : unwarp(c.line + c.side, c.s), a = c.ax ? roadHeadingX(x) : roadHeadingZ(z); c.x = x; c.z = z; c.h = a + (c.dir < 0 ? Math.PI : 0) + c.turn;
}
function spawnCar() {
  const u = me.x + warpU(me.z), v = me.z + warpV(me.x), ax = R() < .5 ? 0 : 1, s = ax ? u : v, o = ax ? v : u, line = Math.round(o / 400) * 400; if (abs(o - line) > 210) return; const at = s + (R() < .5 ? -1 : 1) * (330 + R() * 110); if (region.coast && (ax ? at < 20 : line < 0)) return;
  const k = R() < .5 ? 'sedan' : R() < .62 ? 'suv' : 'truck'; if (cars.filter(c => c.k === k).length >= CARN[k]) return;
  const dir = R() < .5 ? 1 : -1, c = { k, ax, line, s: at, dir, v: 0, cruise: k === 'truck' ? 15 + R() * 4 : 18 + R() * 6, turn: 0, tt: 0, col: linOf(pick(CARCOL)), hit: 0 }; c.side = laneSide(c); carPos(c); if (hyp(c.x - tor.x, c.z - tor.z) < 240 || cars.some(q => hyp(q.x - c.x, q.z - c.z) < 40)) return; c.v = c.cruise; cars.push(c);
}
/* right-hand traffic */
const laneSide = c => (c.ax ? c.dir : -c.dir) * 2.4;
function trafficStep(dt) {
  if ((carT -= dt) < 0) { carT = .8; if (cars.filter(c => !c.park).length < carN) spawnCar(); }
  const n = { sedan: 0, suv: 0, truck: 0 };
  for (let i = cars.length - 1; i >= 0; i--) {
    const c = cars[i], dp = hyp(c.x - me.x, c.z - me.z), dt0 = hyp(c.x - tor.x, c.z - tor.z); if (dp > (c.park ? 900 : 470) || (region.coast && c.ax && c.s < 12 && !c.park)) { cars.splice(i, 1); c.gone = true; continue; }
    if (dt0 < tor.r * 1.15 + 2 && tor.ef > 1 && tor.g > .9) { cars.splice(i, 1); c.gone = true; toss('car', c.x, c.z, 1, null); debris.car.L[debris.car.i].c = c.col; doris('car'); snd.hit(420, .5, clamp(150 / dT(), .1, 1.4)); continue; }
    /* turn round when the storm is ahead */
    const hx = sin(c.h), hz = cos(c.h), ahead = (tor.x - c.x) * hx + (tor.z - c.z) * hz > 0; let want = c.cruise;
    if (c.park) { want = 0; c.turn = 0; }
    else if (c.tt > 0) { c.tt -= dt; const k = 1 - clamp(c.tt / 2.6, 0, 1), e = smooth(0, 1, k); c.side = lerp(-laneSide(c), laneSide(c), e); c.turn = Math.PI * (1 - e) * 1; want = 0; c.v = damp(c.v, 0, 5, dt); }
    else { c.turn = 0; if (abs(c.side - laneSide(c)) > .02) c.side += clamp(laneSide(c) - c.side, -dt * c.v * .22, dt * c.v * .22); if (dt0 < 300 && tor.g > .3 && ahead) { want = 0; if (c.v < 2.5) { c.dir *= -1; c.tt = 2.6; c.v = 0; } } else if (dt0 < 420 && tor.g > .3) want = c.cruise * 1.35; }
    /* keep a distance to the player and to each other */
    const gap = (x, z) => { const dx = x - c.x, dz = z - c.z, al = dx * hx + dz * hz; return al > 0 && al < 26 && abs(dx * hz - dz * hx) < 2.3 ? al : 99; }; let g = P.fly ? 99 : gap(P.x, P.z) - 10; if (me === foot && !foot.fly && !foot.shel) g = Math.min(g, gap(foot.x, foot.z) - 5); for (const q of cars) if (q !== c) g = Math.min(g, gap(q.x, q.z)); if (g < 22) { want = Math.min(want, Math.max(0, (g - 8) * 1.3)); if (g < 11 && c.v > 3 && !c.honk) { c.honk = 6; if (dp < 60) snd.horn(.5); } } c.honk = Math.max(0, (c.honk || 0) - dt);
    c.v += clamp(want - c.v, -13 * dt, 4 * dt); c.s += c.dir * c.v * dt; carPos(c); c.y = height(c.x, c.z);
    if (!P.fly && hyp(c.x - P.x, c.z - P.z) < 9) carHit(c); const m = carM[c.k], id = n[c.k]++; const pit = -Math.atan2(height(c.x + hx * 2, c.z + hz * 2) - height(c.x - hx * 2, c.z - hz * 2), 4);
    _q.setFromEuler(_e.set(pit, c.h, 0, 'YXZ')); m.setMatrixAt(id, _m.compose(_p.set(c.x, c.y + .02, c.z), _q, _s.setScalar(1))); m.instanceColor.setXYZ(id, c.col.r, c.col.g, c.col.b);
    if (c.v > 8 && R() < dt * 7 && dp < 90) wetNow > .5 ? puff('spray', c.x - hx * 2, c.y + .3, c.z - hz * 2, hx * 4, 1.4, hz * 4, WHITEV, 1.3) : 0;
  }
  _e.order = 'XYZ'; for (const k in carM) { const m = carM[k]; m.count = n[k]; m.visible = n[k] > 0; if (n[k]) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } }
}
function carHit(c) {
  const hx = sin(c.h), hz = cos(c.h), L = CARLEN[c.k], fx = sin(P.h), fz = cos(P.h);
  for (const q of [carC.len - 1.3, 1.3 - carC.len]) {
    const dx = P.x + fx * q - c.x, dz = P.z + fz * q - c.z, al = dx * hx + dz * hz, la = dx * hz - dz * hx, qa = al - clamp(al, -L, L), ql = la - clamp(la, -.95, .95), l = hyp(qa, ql), gap = l - 1.05; if (gap > 0) continue;
    const nl = l > .01 ? [qa / l, ql / l] : [0, la > 0 ? 1 : -1], px = nl[0] * hx + nl[1] * hz, pz = nl[0] * hz - nl[1] * hx, rel = (P.vx - hx * c.v) * px + (P.vz - hz * c.v) * pz; P.x -= px * gap; P.z -= pz * gap;
    if (rel < 0) { P.vx -= rel * 1.1 * px; P.vz -= rel * 1.1 * pz; c.v = Math.max(0, c.v + (rel * (px * hx + pz * hz)) * .7); if (rel < -3 && !(c.hit > time)) { c.hit = time + 1.2; hurt((-rel - 2) * 1.1, 'crash'); if (me === P) shake = Math.max(shake, .9); snd.hit(520, .35, clamp(-rel / 8, .5, 2)); snd.glass(-rel); for (let i = 0; i < 6; i++) puff('spark', P.x + fx * q - px, P.y + .7, P.z + fz * q - pz, (R() - .5) * 8, R() * 4, (R() - .5) * 8, SPARKV); doris('bump'); } }
    return;
  }
}
