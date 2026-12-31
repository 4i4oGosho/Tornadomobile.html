/* ==================== 29 gear: rockets, drone, balloon, tripod camera, wind mast ==================== */
/* what the garage sells. The numbers are the prices of the levels */
const SHOPG = {
  kit: ['Repair kits', 'One more kit per storm, each level. Fixes the truck on the spot.', [80, 180, 360]], helmet: ['Helmet', 'Hail becomes percussion. Flying lumber hurts less.', [120]], light: ['Flashlight', 'Night photos from closer than 300 m are no longer too dark.', [150]],
  tripod: ['Tripod camera', 'Leave it in the path. It takes its own photos until the storm objects.', [350]], balloon: ['Weather balloons', 'One per level. The readings pay, and the storm path shows up on the radar.', [180, 420]], mast: ['Wind masts', 'One per level. Paid by the second in strong wind, for as long as it stands.', [300, 650]],
  rocket: ['Sensor rockets', 'Two per storm, each level. Science at a safe distance.', [450, 950, 1900]], drone: ['Camera drone', 'Aerial photos pay 30% more. The second one is for after the first one.', [750, 1500]]
};
/* what can be in hand. i: icon on the button, 26 by 20 */
const GEAR = {
  probe:   { t: 'Probe', say: 'Drop probe', car: 1, n: () => hunt.probes, use: () => dropProbe(), i: 'M3 16h20l2 3H1zM7 14c0-4 2-7 6-7s6 3 6 7zM13 0a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5z' },
  rocket:  { t: 'Rocket', say: 'Fire rocket', car: 1, n: () => hunt.rockets, use: () => fireRocket(), i: 'M25 0c-6 0-11 2-14 6l-5 0-4 5 5 0 6 6 0 3 4-3 0-5C22 9 25 5 25 0zM19 4a2 2 0 1 1 0 4 2 2 0 0 1 0-4zM6 14l4 4-7 2z' },
  tripod:  { t: 'Tripod', say: 'Place tripod camera', n: () => hunt.tripods, use: () => placeTripod(), i: 'M6 1h4l1-1h4l1 1h4v8H6zM13 2.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM12 10h2l6 10h-2.5L14 14v6h-2v-6l-3.5 6H6z' },
  balloon: { t: 'Balloon', say: 'Release weather balloon', n: () => hunt.balloons, use: () => freeBalloon(), i: 'M13 0c4 0 6 3 6 6 0 4-4 6-5 7h-2c-1-1-5-3-5-7 0-3 2-6 6-6zM12 14h2v2h2v4h-6v-4h2z' },
  mast:    { t: 'Mast', say: 'Raise wind mast', n: () => hunt.masts, use: () => placeMast(), i: 'M12 5h2v13h4v2H8v-2h4zM2 1h7v2h4V1h1v2h4V1h6v4h-6V4H9v1H2z' },
  drone:   { t: 'Drone', say: 'Launch drone', n: () => hunt.drones, use: () => droneOn(), i: 'M1 3h9v2H7l2 3h8l2-3h-3V3h9v2h-3l-3 5v3h4v5h-2v-3h-3l-2 3H9l-2-3H4v3H2v-5h4v-3L3 5H1z' }
};
const owns = k => k === 'probe' || (k === 'rocket' ? save.gear.rocket > 0 || !!carC.rockets : save.gear[k] > 0);
const bagNow = () => Object.keys(GEAR).filter(k => owns(k) && (mode !== 'drive' || GEAR[k].car)).map(k => ({ k, t: GEAR[k].t, say: GEAR[k].say, n: GEAR[k].n(), i: GEAR[k].i }));
const inHand = () => mode === 'drive' ? 'selD' : 'sel';
function nextGear() { if (!hunt || paused || (mode !== 'drive' && mode !== 'walk')) return; const L = bagNow(), i = L.findIndex(q => q.k === hunt[inHand()]); hunt[inHand()] = L[(i + 1) % L.length].k; snd.ui('tick'); hudProbes(); }
function useGear() { if (!hunt || paused || (mode !== 'drive' && mode !== 'walk') || me.fly || foot.shel || foot.busy) return; const q = GEAR[hunt[inHand()]] || GEAR.probe; if (!wx.on && q !== GEAR.drone && !q.any) { toast('No storm to use it on. Yet'); return; } if (q.n() < 1) { toast(`No ${q.t.toLowerCase()} left`); snd.ui('down'); return; } q.use(); hudProbes(); }
const funnelUp = () => { if (wx.on && tor.g > .6 && tor.ef > .3) return true; toast(tor.t > tor.born + tor.life ? 'The storm is over' : 'Wait for the funnel'); return false; };
const inFront = m => { const a = me === foot && foot.v < .5 ? foot.yaw : me.h; if (me === foot) foot.h = a; return [me.x + sin(a) * m, me.z + cos(a) * m]; };

Object.assign(THINGS, {
  rocket: [6, () => mk([[cyl(.055, .055, .82, 10), '#ece8dc', [0, 0, 0], [0, 0, 0], { s: 1, g: .4 }], [cyl(.004, .055, .24, 10), '#d8461c', [0, .53, 0], [0, 0, 0], { s: 1, g: .4 }], [cyl(.057, .057, .07, 10), '#d8461c', [0, -.16, 0], [0, 0, 0], { s: 1 }], ...[0, 1, 2].map(i => [poly([[0, 0], [.15, -.12], [.15, -.22], [0, -.06]], .012).translate(.05, -.24, 0).rotateY(i * TAU / 3), '#d8461c']), [cyl(.03, .05, .06, 8), '#1c2021', [0, -.43, 0]]], { ao: 0 })],
  tripod: [2, () => mk([...[0, 1, 2].map(i => [beam([0, 1.22, 0], [sin(i * TAU / 3 + Math.PI) * .5, 0, cos(i * TAU / 3 + Math.PI) * .5], .026), '#30383a']), [cyl(.05, .05, .1, 8), '#1c2021', [0, 1.26, 0]], [cbox(.24, .17, .12, .02), DARK, [0, 1.40, 0]], [cbox(.09, .05, .09, .01), DARK, [0, 1.50, 0]], [cyl(.062, .07, .17, 12).rotateX(Math.PI / 2), '#0d1011', [0, 1.39, .13], [0, 0, 0], { g: .6 }], [cyl(.05, .05, .01, 12).rotateX(Math.PI / 2), '#4a7090', [0, 1.39, .22], [0, 0, 0], { g: 1 }], [sph(.016, 6, 4), '#ff2a1a', [.085, 1.45, .062], [0, 0, 0], { e: 5 }], [box(.02, .16, .02), '#ff7a2b', [.10, 1.62, 0]]], { ao: 0 })],
  mast: [3, () => mk([[cyl(.035, .05, 4.6, 8), '#c6ccc9', [0, 2.3, 0], [0, 0, 0], { s: 1, g: .3 }], ...[0, 1, 2].flatMap(i => { const a = i * TAU / 3; return [[beam([sin(a) * .85, .02, cos(a) * .85], [0, 1.1, 0], .03), '#8d9694'], [beam([sin(a) * 1.7, .02, cos(a) * 1.7], [0, 3.4, 0], .012), '#59625f']]; }), [cbox(.34, .44, .2, .03), '#e8e4d8', [0, 1.5, .12]], [box(.24, .12, .02), '#1d5f8a', [0, 1.56, .23], [0, 0, 0], { g: .6 }], [cbox(.6, .04, .4, .01), '#21364a', [0, 2.2, .24], [.6, 0, 0], { g: .9 }], [sph(.05, 7, 5), '#ff2a1a', [0, 4.45, .09], [0, 0, 0], { e: 5 }]], { ao: 0 })],
  cups: [3, () => mk([[cyl(.05, .05, .12, 8), '#59625f', [0, 0, 0]], ...[0, 1, 2].flatMap(i => { const a = i * TAU / 3; return [[beam([0, 0, 0], [sin(a) * .34, 0, cos(a) * .34], .022), '#8d9694'], [sph(.1, 9, 6, 0, Math.PI).rotateY(a - Math.PI / 2), '#e4e8e4', [sin(a) * .36, 0, cos(a) * .36], [0, 0, 0], { s: 1 }]]; })], { ao: 0 })],
  balloon: [2, () => mk([[lathe([[.02, 0], [.10, .10], [.42, .55], [.62, 1.05], [.60, 1.42], [.40, 1.72], [.001, 1.84]], 16), '#f3f1ea', [0, 1.6, 0], [0, 0, 0], { s: 1, g: .5 }], [cyl(.008, .008, 1.6, 4), '#c9c4b6', [0, .8, 0]], [cbox(.22, .2, .16, .03), '#d8461c', [0, 0, 0]], [cyl(.006, .006, .3, 4), DARK, [.06, -.22, 0]]], { ao: 0 })],
  drone: [2, () => mk([[cbox(.20, .085, .30, .03), '#2d3436', [0, .10, 0], [0, 0, 0], { g: .5 }], [cbox(.13, .03, .2, .01), '#ff7a2b', [0, .152, -.01]], [sph(.05, 9, 7), DARK, [0, .04, .15], [0, 0, 0], { s: 1, g: .9 }], [cyl(.024, .024, .02, 10).rotateX(Math.PI / 2), '#4a7090', [0, .04, .20], [0, 0, 0], { g: 1 }], ...[[1, 1], [-1, 1], [1, -1], [-1, -1]].flatMap(([a, b]) => [[beam([a * .07, .11, b * .09], [a * .24, .13, b * .24], .024), '#3d4547'], [cyl(.026, .026, .06, 8), '#1c2021', [a * .24, .15, b * .24]], [box(.012, .012, .012), b > 0 ? '#8fffa0' : '#ff5a3a', [a * .24, .105, b * .24], [0, 0, 0], { e: 2 }]]), ...[1, -1].flatMap(s => [[beam([s * .08, .06, .06], [s * .10, 0, .08], .012), '#3d4547'], [beam([s * .08, .06, -.06], [s * .10, 0, -.08], .012), '#3d4547'], [beam([s * .10, 0, .14], [s * .10, 0, -.14], .012), '#3d4547']])], { ao: 0 })],
  rotor: [8, () => mk([[box(.30, .006, .024), '#5b6365', [0, 0, 0], [.12, 0, 0]], [box(.02, .012, .02), '#c8412c', [.14, .002, 0]]], { ao: 0 })]
});

/* ---------- rockets: they find their own way into the funnel, mostly ---------- */
const rockets = [];
function fireRocket() {
  if (!funnelUp()) return; const d = dT(); if (d > 480) { toast(`Get closer than ${fmtDist(480)}`); return; } hunt.rockets--; const a = bearing(), y = me === P ? P.y + carTop() + .4 : me.y + 1.7; if (me === foot) { foot.h = foot.yaw = a; }
  rockets.push({ x: me.x + sin(a) * .8, y, z: me.z + cos(a) * .8, vx: sin(a) * 24, vy: 30, vz: cos(a) * 24, t: 0, hit: 0, miss: R() > 1.12 - smooth(250, 480, d) * .6, a: 0 }); snd.rocket(); buzz([30, 20, 60]); shake = Math.max(shake, .35); for (let i = 0; i < 10; i++) puff('smoke', me.x, y - .3, me.z, (R() - .5) * 6, R() * 2, (R() - .5) * 6, WHITEV, 1.3); doris('rocket', 2);
}
function rocketStep(q, dt) {
  q.t += dt; if (q.hit) { q.a += dt * 3; q.r = lerp(q.r, tor.r * .9, clamp(dt, 0, 1)); q.y += dt * 26; q.x = tor.x + cos(q.a) * q.r; q.z = tor.z - sin(q.a) * q.r; if (R() < dt * 26) puff('spark', q.x, q.y, q.z, 0, 0, 0, SPARKV, 5); return q.t < q.hit + 5; }
  /* steer towards a point in the funnel */
  const d = hyp(tor.x - q.x, tor.z - q.z), ty = groundAt(tor.x, tor.z) + 55, off = q.miss ? 40 : 0, tx = tor.x + tor.vx * d / 95 + off + cos(q.t) * off, tz = tor.z + tor.vz * d / 95 - off, dx = tx - q.x, dy = ty - q.y + d * .16, dz = tz - q.z, l = hyp(dx, dy, dz) || 1, v = Math.min(98, 32 + q.t * 80), k = 1 - Math.exp(-dt * 3.4);
  q.vx = lerp(q.vx, dx / l * v, k); q.vy = lerp(q.vy, dy / l * v, k); q.vz = lerp(q.vz, dz / l * v, k); q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; puff('smoke', q.x, q.y, q.z, 0, .3, 0, WHITEV, .8); if (q.t < 1.4) puff('spark', q.x, q.y - .3, q.z, 0, -2, 0, SPARKV, 4);
  if (!q.miss && d < tor.r * 1.1 + 3) { q.hit = q.t; q.r = Math.max(4, d); q.a = Math.atan2(-(q.z - tor.z), q.x - tor.x); earn(bonus(70 + tor.ef * 42), 'Rocket data'); hunt.hitsR = (hunt.hitsR || 0) + 1; doris('rockethit', 2); award('rocket'); puff('flash', q.x, q.y, q.z, 0, 0, 0, SPARKV); return true; }
  if (q.t > 7 || (q.miss && d < 46) || q.y < height(q.x, q.z)) { if (!q.hit) doris('rocketmiss', 2); return false; } return true;
}

/* ---------- weather balloon ---------- */
const balloons = [], DATA_AT = [70, 170, 290];
function freeBalloon() {
  if (tor.t < 3 || tor.t > tor.born + tor.life + 10) { toast(tor.t < 3 ? 'Wait a moment' : 'The storm is over'); return; } hunt.balloons--; const [x, z] = inFront(.7); balloons.push({ x, z, y: height(x, z) + 1.5, vx: 0, vz: 0, n: 0, t: 0, a: R() * 6 }); hunt.path = time + 100; snd.whoop(); buzz(15); toast('Storm path on the radar'); doris('balloon', 2); award('balloon');
}
function balloonStep(q, dt) {
  q.t += dt; const d = hyp(tor.x - q.x, tor.z - q.z) || 1, w = tor.g > .3 ? clamp(260 / d, .2, 2.2) * (3 + tor.ef * 2) : 2, nx = (tor.x - q.x) / d, nz = (tor.z - q.z) / d; q.vx = damp(q.vx, (nx * .8 - nz * .55) * w, .8, dt); q.vz = damp(q.vz, (nz * .8 + nx * .55) * w, .8, dt); q.x += q.vx * dt; q.z += q.vz * dt; q.y += 6.5 * dt;
  const h = q.y - height(q.x, q.z); if (q.n < 3 && h > DATA_AT[q.n]) { q.n++; earn(bonus((16 + q.n * 9) * clamp(320 / d, .6, 1.7)), `Balloon at ${fmtDist(h)}`); }
  if (d < tor.r * 1.1 && tor.g > .8) { if (q.n < 9) { q.n = 9; earn(bonus(60 + tor.ef * 20), 'Balloon in the funnel'); } return false; } return h < CLOUD_H - 25;
}

/* ---------- tripod camera: works alone, and is braver than anybody ---------- */
const tripods = [], masts = [];
function placeTripod() {
  const [x, z] = inFront(1.1); if (blocked(x, z, .3)) { toast('No room here'); return; } hunt.tripods--; tripods.push({ x, z, y: height(x, z), a: bearing(), left: 5, cool: 1.5, d: 1e9 }); snd.drop(); buzz(15); toast('It takes its own photos'); doris('tripod', 2);
}
/* called between two frames: render the view of the tripod, sell the picture, and let the normal frame follow */
function tripodShots(raw) {
  for (const q of [...tripods, ...stillCams()]) {
    if ((q.cool -= raw) > 0 || q.left <= 0 || tor.g < .85 || tor.t < tor.born + 9) continue; const d = hyp(tor.x - q.x, tor.z - q.z), bolt = bolts.some(b => b.t > .2) && d < 420, inside = d < tor.r * .8; if (!(d < 380 && d < q.d * .72) && !(bolt && d < q.d * 1.2) && !(inside && !q.in)) { q.cool = .15; continue; }
    q.cool = 3; q.d = d; q.in = q.in || inside; q.left--; const c = crop(), keep = [cam.position.clone(), cam.quaternion.clone(), cam.fov, truck.visible, peeps.self], mm_ = 20; if (cam.view) cam.clearViewOffset(); if (c.s) cam.setViewOffset(W, H, 0, c.s, W, H); truck.visible = true; if (cage) cage.visible = true; peeps.self = me === foot && !foot.shel; cam.fov = fovOf(c, mm_);
    cam.position.set(q.x, q.y + 1.42, q.z); const b = Math.atan2(tor.x - q.x, tor.z - q.z), up_ = inside ? .7 : clamp(.10 + 26 / d, .1, .42); q.a = b; cam.lookAt(q.x + sin(b) * 10, q.y + 1.42 + up_ * 10, q.z + cos(b) * 10); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); q.hide = true; draw(); q.hide = false;
    const s = evalFrame('tripod', c, mm_); s.auto = true; const e = price(s), shot = develop(s, e, c, 'tripod'); if (shot) { toast(`${q.name || 'Tripod'}: photo +${cash(e.v)}`, 'good'); snd.shutter(); }
    cam.clearViewOffset(); cam.position.copy(keep[0]); cam.quaternion.copy(keep[1]); cam.fov = keep[2]; truck.visible = keep[3]; peeps.self = keep[4]; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); cullDirty = true; return;
  }
}
function placeMast() {
  if (tor.t > tor.born + tor.life) { toast('The storm is over'); return; } const [x, z] = inFront(1.4); if (blocked(x, z, .5)) { toast('No room here'); return; } hunt.masts--; masts.push({ x, z, y: height(x, z), a: foot.h, w: 0, sum: 0, all: 0, r: 0 }); snd.drop(); buzz(15); toast('Paid by the second in strong wind'); doris('mast', 2);
}
function mastStep(q, dt) {
  const d = hyp(tor.x - q.x, tor.z - q.z); q.w = windAt(d); q.r += dt * (3 + q.w * 1.6); if (q.w > 2.5 && q.all < 260) { q.sum += dt * (q.w - 1) * 1.5; if (q.sum >= 30) { q.all += q.sum; earn(bonus(q.sum), `Wind of ${fmtSpeed(20 + q.w * 2.3)} ${speedUnit()}`); q.sum = 0; } }
  if (d < tor.r * .95 && tor.ef > 1.6 && tor.g > .8) { if (q.sum > 6) earn(bonus(q.sum), 'Last wind reading'); toss('bit', q.x, q.z, 1.2, '#c6ccc9'); doris('mastgone', 2); return false; } return true;
}

/* ---------- drone ---------- */
function droneOn() {
  if (mode !== 'walk' || foot.busy || dr.back) { if (dr.back) toast('The drone is on its way back'); return; } if (hunt.droneBat !== undefined && hunt.droneBat < 12) { toast('The battery is empty'); return; }
  hunt.drones--; release(); foot.busy = null; foot.down = false; const a = foot.yaw, bat = hunt.droneBat === undefined ? 100 : hunt.droneBat; Object.assign(dr, { x: foot.x + sin(a) * 1.4, z: foot.z + cos(a) * 1.4, y: foot.y + 1.4, h: a, vx: 0, vy: 3, vz: 0, tilt: -.05, bat, out: true, back: false, lift: .8, pit: 0, rol: 0, warn: 0 }); mode = 'drone'; camFirst = true; snd.drone(true); buzz(15); hudMode(); tips.show('drone'); doris('drone', 2); award('drone');
}
/* put the sticks down: the drone finds its own way home */
function droneOff() { if (mode !== 'drone') return; release(); mode = 'walk'; camFirst = true; foot.yaw = Math.atan2(dr.x - foot.x, dr.z - foot.z); dr.back = dr.out; hudMode(); }
function droneLost(key) { const was = mode === 'drone' || (mode === 'vf' && vfFrom === 'drone'); if (mode === 'vf' && was) { vfFrom = 'drone'; vfOff(); } dr.out = dr.back = false; hunt.droneBat = undefined; snd.drone(false); for (let i = 0; i < 6; i++) puff('spark', dr.x, dr.y, dr.z, (R() - .5) * 6, R() * 4, (R() - .5) * 6, SPARKV, 2); if (was) { mode = 'walk'; release(); camFirst = true; snd.hit(900, .3, .8); hudMode(); } toast('Drone lost'); doris(key, 3); hudProbes(); }
function droneStep(dt) {
  if (!dr.out) return; const K = I.key, key = (a, b) => (K[a] || K[b] ? 1 : 0), on = mode === 'drone', far = hyp(dr.x - foot.x, dr.z - foot.z), g = groundAt(dr.x, dr.z), d = dT(dr), w = windAt(d) * .62 * smooth(0, 6, dr.y - g); let mx = 0, mz = 0, up = 0, sp = 17, a = dr.h;
  if (on) { mx = clamp(I.mx + key('ArrowRight', 'KeyD') - key('ArrowLeft', 'KeyA'), -1, 1); mz = clamp(I.my + key('ArrowUp', 'KeyW') - key('ArrowDown', 'KeyS'), -1, 1); up = clamp(I.up + (K.KeyR ? 1 : 0) - (K.KeyF ? 1 : 0), -1, 1); if (dr.lift > 0) { dr.lift -= dt; up = Math.max(up, .8); } }
  else if (dr.back) { a = Math.atan2(foot.x - dr.x, foot.z - dr.z); dr.h += clamp(wrapA(a - dr.h), -4 * dt, 4 * dt); mz = clamp(far / 8, 0, 1); sp = 21; const ty = far > 25 ? Math.max(g, foot.y) + 16 : foot.y + 1.5 + far * .5; up = clamp((ty - dr.y) * .3, -1, 1); if (far < 1.8 && abs(dr.y - foot.y) < 4) { dr.out = dr.back = false; hunt.drones++; hunt.droneBat = Math.min(100, dr.bat + 10); snd.drone(false); toast('Drone back in the bag'); hudProbes(); return; } }
  const m = hyp(mx, mz); if (m > 1) { mx /= m; mz /= m; } const s = sin(a), c = cos(a), nx = (tor.x - dr.x) / (d || 1), nz = (tor.z - dr.z) / (d || 1); let wx = (s * mz - c * mx) * sp + (nx * .8 - nz * .7) * w, wz = (c * mz + s * mx) * sp + (nz * .8 + nx * .7) * w;
  /* the radio reaches this far and no further */
  if (on && far > 330) { const k = (far - 330) * .5; wx += (foot.x - dr.x) / far * k; wz += (foot.z - dr.z) / far * k; if (dr.warn < time) { dr.warn = time + 6; toast('Weak signal'); } }
  dr.vx = damp(dr.vx, wx, 2.6, dt); dr.vz = damp(dr.vz, wz, 2.6, dt); dr.vy = damp(dr.vy, up * 8 + (w > 6 ? w * .12 : 0), 4, dt); dr.x += dr.vx * dt; dr.z += dr.vz * dt; dr.y += dr.vy * dt; dr.v = hyp(dr.vx, dr.vz); dr.wind = w * 1.6; dr.bat -= dt * (save.gear.drone > 1 ? .85 : 1.25) * (1 + w * .03);
  dr.pit = damp(dr.pit, clamp((dr.vx * sin(dr.h) + dr.vz * cos(dr.h)) * .022, -.45, .45), 6, dt); dr.rol = damp(dr.rol, clamp((dr.vx * cos(dr.h) - dr.vz * sin(dr.h)) * -.022, -.45, .45), 6, dt); if (w > 7) shake = Math.max(shake, w * .02);
  const g2 = groundAt(dr.x, dr.z); if (dr.y < g2 + .45) { if (dr.vy < -7 && on) return droneLost('dronecrash'); dr.y = g2 + .45; dr.vy = Math.max(0, dr.vy); } if (dr.y > g2 + 130) { dr.y = g2 + 130; dr.vy = Math.min(0, dr.vy); }
  if (on || dr.y < g2 + 14) { let hit = null; walkInto(dr.x, dr.z, .4, (o, gap, nx2, nz2, soft_) => { const t = TYPES[o.k]; if (!soft_ && dr.y < o.y + t.h * o.s * (t.tree ? .95 : 1) + .2) hit = [gap, nx2, nz2]; }); if (hit) { const vn = dr.vx * hit[1] + dr.vz * hit[2]; if (on && vn < -8) return droneLost('dronecrash'); dr.x += hit[1] * (.42 - hit[0]); dr.z += hit[2] * (.42 - hit[0]); if (vn < 0) { dr.vx -= vn * 1.4 * hit[1]; dr.vz -= vn * 1.4 * hit[2]; if (vn < -3) { snd.hit(1500, .1, .5); dr.bat -= 2; } } if (dr.back) dr.vy = 9; } }
  if (d < tor.r * 1.15 && tor.ef > .6 && tor.g > .6) { earn(bonus(40 + tor.ef * 14), 'Last drone data'); award('dronein'); return droneLost('dronelost'); }
  if (dr.bat <= 0) { dr.bat = 0; return droneLost('dronebat'); } if (dr.bat < 22 && !dr.low) { dr.low = true; toast('Drone battery low'); } if (dr.bat > 30) dr.low = false;
}
function droneCamera(dt, por) {
  const K = Math.min(1, dt || .016); if (dr.lock > 0) { dr.lock -= K; const k = 1 - Math.exp(-K * 6); dr.h += wrapA(bearing(dr) - dr.h) * k; dr.tilt += (clamp((U.uNight.value > 2 ? 0 : 40 - dr.y) / Math.max(60, dT(dr)), -.5, .2) - dr.tilt) * k; } const a = dr.h, p = dr.tilt, D = por ? 2.7 : 2.3; peeps.self = true; cam.fov = damp(cam.fov, (por ? 72 : 58) + clamp(dr.v || 0, 0, 20) * .35, camFirst ? 99 : 4, K); _p.set(dr.x - sin(a) * cos(p) * D, dr.y + .75 - sin(p) * D, dr.z - cos(a) * cos(p) * D); _p.y = Math.max(_p.y, groundAt(_p.x, _p.z) + .5);
  if (camFirst) eye.copy(_p); else { eye.x += dr.vx * K * .9; eye.z += dr.vz * K * .9; eye.y += dr.vy * K * .8; eye.lerp(_p, 1 - Math.exp(-K * 11)); } camFirst = false; const j = calm ? 0 : shake * .1; cam.position.set(eye.x + (R() - .5) * j, eye.y + (R() - .5) * j, eye.z); cam.lookAt(eye.x + sin(a) * cos(p) * 10, eye.y + sin(p) * 10, eye.z + cos(a) * cos(p) * 10); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
}

/* ---------- everything together ---------- */
function clearGear() { rockets.length = balloons.length = tripods.length = masts.length = 0; dr.out = dr.back = false; }
function gearStep(dt) {
  for (const [L, f] of [[rockets, rocketStep], [balloons, balloonStep], [masts, mastStep]]) for (let i = L.length - 1; i >= 0; i--) if (!f(L[i], dt)) L.splice(i, 1);
  for (let i = tripods.length - 1; i >= 0; i--) { const q = tripods[i], d = hyp(tor.x - q.x, tor.z - q.z); if (d < tor.r * .55 && tor.ef > 1.2 && tor.g > .8 && (q.gone = (q.gone || 0) + dt) > 1.2) { tripods.splice(i, 1); toss('bit', q.x, q.z, .8, '#30383a'); doris('tripodgone', 2); } }
  droneStep(dt); deviceStep(dt);
}
/* the flashlight takes over from the head lamps while its owner is outside */
function torch() {
  if (me !== foot || !save.gear.light || U.uNight.value < .2 || foot.fly || foot.shel) return; const f = foot, v = mode === 'vf' && vfFrom === 'walk', a = v ? vy : f.yaw;
  U.uLp.value.set(f.x - cos(a) * .2, f.y + lerp(1.3, .4, f.low), f.z + sin(a) * .2); U.uLd.value.set(sin(a), (v ? vp : f.tilt) - .05, cos(a)).normalize(); U.uLi.value = 4.6;
}
function gearDeeds(offer, far) {
  deviceDeeds(offer, far);
  for (const q of tripods) offer(far(q.x, q.z), 1.8, 1, 'Take the tripod', () => { tripods.splice(tripods.indexOf(q), 1); hunt.tripods++; snd.ui('up'); hudProbes(); });
  for (const q of masts) offer(far(q.x, q.z), 1.9, .5, 'Take the mast', () => { masts.splice(masts.indexOf(q), 1); hunt.masts++; snd.ui('up'); hudProbes(); });
}
function gearMarks(dot) { deviceMarks(dot); for (const q of tripods) dot(q.x, q.z, '#f4f2e8', 5, '#0a1416'); for (const q of masts) dot(q.x, q.z, '#5fd0c0', 5); if (dr.out && seer() !== dr) dot(dr.x, dr.z, '#7fd0ff', 5); if (seer() === dr) dot(foot.x, foot.z, '#8fd8a0', 5); }
function drawGear() {
  drawDevices();
  for (const q of rockets) { const l = hyp(q.vx, q.vz); if (q.hit) put('rocket', q.x, q.y, q.z, q.a, 1.6, q.t * 6); else put('rocket', q.x, q.y, q.z, Math.atan2(q.vx, q.vz), 1.6, Math.atan2(l, q.vy)); }
  for (const q of balloons) put('balloon', q.x, q.y, q.z, q.a + q.t * .3, 1.15, clamp(q.vz * .02, -.4, .4), clamp(-q.vx * .02, -.4, .4));
  for (const q of tripods) if (!q.hide) put('tripod', q.x, q.y, q.z, q.a, 1); for (const q of masts) { const k = Math.min(.12, q.w * .005); put('mast', q.x, q.y, q.z, q.a, 1, 0, k); put('cups', q.x - sin(k) * 4.6, q.y + 4.65, q.z, q.r); }
  if (dr.out) { put('drone', dr.x, dr.y - .1, dr.z, dr.h, 1.25, dr.pit, dr.rol); for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { const [x, z] = placeAt(dr, a * .3, b * .3); put('rotor', x, dr.y + .1 - b * .3 * sin(dr.pit) + a * .3 * sin(dr.rol), z, time * (a * b > 0 ? 47 : -47), 1.25); } }
}
function buyGear(k) { const l = save.gear[k], c = SHOPG[k][2][l]; if (c === undefined || save.money < c) return false; save.money -= c; save.gear[k]++; store(); snd.buy(); buzz(20); return true; }
