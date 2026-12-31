/* ==================== 31 homes: your own houses, the yard and the dog ==================== */
/* at: model, u and v in road coordinates. truck: where the vehicle stands, start: where you begin, both next to the house: [to its left, ahead of it, turned by] */
const HOMES = {
  prairie: { name: 'Farmhouse', price: 0, region: 'prairie', seed: 7, col: '#e9e4d6', at: ['house', 31, 100], truck: [-9.5, 7.5, 0], start: [-3.2, 14.5, .22], morning: 'morning', text: 'Porch, cellar, a view of absolutely everything.' },
  desert: { name: 'Adobe House', price: 6500, region: 'desert', seed: 4, col: '#c98f5f', at: ['adobe', 29, 100], truck: [8.6, 6.5, 0], start: [3.4, 14, -.2], morning: 'morning', text: 'Thick walls, warm nights, one cactus who judges you.' },
  coast: { name: 'Beach House', price: 12000, region: 'coast', seed: 4, col: '#8fb6bd', at: ['stilt', -25, 100], truck: [7.6, 7, 0], start: [1.6, 16.5, .12], morning: 'morning', text: 'On stilts, because the sea has opinions.' }
};
let yardOf = '', homeObj = null, evening = false;                      // whose yard the world shows, '' on a hunt; the house itself; the time of day
MOODS.morning = { name: 'Morning', sun: [-.70, .44, .50], sunC: [2.5, 1.95, 1.25], ambU: [.33, .41, .50], ambD: [.17, .15, .11], hzC: [.36, .47, .56], hzW: [1.15, .90, .62], zen: [.22, .40, .66], cloA: [.30, .35, .41], cloB: [.92, .93, .95], core: [.2, .24, .27], exp: .92, night: 0, lamps: 0 };
MOODS.evening = { name: 'Evening', sun: [-.80, .10, .60], sunC: [1.9, .74, .40], ambU: [.155, .15, .22], ambD: [.07, .055, .06], hzC: [.12, .11, .17], hzW: [1.15, .46, .26], zen: [.13, .15, .30], cloA: [.045, .045, .075], cloB: [.34, .22, .24], core: [.05, .05, .07], exp: 1.12, night: .45, lamps: .7 };
SKY.morning = ['#4f86b5', '#a9cbdc', '#f6dcae']; SKY.evening = SKY.violet;

/* ---------- the house in the world: called for every field the generator makes ---------- */
function homeAt(k) { const [t, u, v] = HOMES[k].at, [x, z] = unwarp(u, v); return { k: t, x, z, y: height(x, z), a: Math.atan2(u > 0 ? -1 : 1, 0) + roadHeadingZ(z), s: 1, c: HOMES[k].col, id: 'home', mine: 1 }; }
const YARD = {
  prairie: [['cellar', 9.6, -3], ['oak', -13, -9, .95], ['oak', 14, -13, 1.1], ['oak', 17, 9, .85], ['poplar', -19, -16], ['poplar', -13, -19], ['bush', 3.4, 7.1, .55], ['bush', -3.4, 7.1, .55], ['bush', 5.7, 5.2, .7], ['windmill', 20, -7], ['mailbox', -5.2, 23.4], ['bale', 24, 6], ['bale', 26.5, 7.6], ...[0, 1, 2, 3].map(i => ['rail', 9 + i * 10, 21, 1, Math.PI / 2])],
  desert: [['cellar', -7.6, .5], ['cactus', 6.2, -7, 1.1], ['cactus', -5.2, 6.8, .62], ['cactus', 13, 11, .9], ['rock', -9.5, 8, .55], ['rock', 5.4, 5.8, .3], ['sage', -3.2, 5.6, .8], ['sage', 4.6, 7.6, .9], ['sage', -7, 11, 1.2], ['sage', 10, 15, 1], ['sage', -12, 3, 1.3], ['mailbox', 4.8, 21.4], ['windmill', -18, -12], ['dead', 15, -11, .7]],
  coast: [['palm', -6.4, 4.2, .9], ['palm', 5.9, -6, 1.05], ['palm', -8, -5, .8], ['palm', 13.5, 5, .95], ['umbrella', -2.6, -12.5], ['umbrella', 3.8, -13.5], ['bush', 4.4, 5, .6], ['bush', -4.6, 6.6, .7], ['mailbox', 4.2, 17.2], ['boat', -15, -52, .9]]
};
function addHome(c, cx, cz) {
  if (!yardOf) return; const H = HOMES[yardOf]; if (cx !== Math.floor(H.at[1] / CELL) || cz !== 0) return; const o = homeAt(yardOf);
  for (let i = c.length - 1; i >= 0; i--) if (hyp(c[i].x - o.x, c[i].z - o.z) < 44) c.splice(i, 1); c.forEach((q, i) => { q.id = cx + ',' + cz + ':' + i; });
  YARD[yardOf].forEach(([k, lx, lz, s = 1, a], i) => { const [x, z] = placeAt(o, lx, lz), t = TYPES[k], e = { k, x, z, a: o.a + (a === undefined ? k === 'mailbox' || k === 'cellar' ? 0 : i * 2.4 : a), s, id: 'yard' + i, of: 'home' }; if (t.pal) e.c = t.pal[i % t.pal.length]; c.push(e); }); c.push(o);
}

/* ---------- gravel from the road to the door, laid over the ground ---------- */
let gravel = null;
const PATHS = { prairie: [[[-9.5, 27], [-9.5, 14], [-9.5, 2.5], 3.5], [[-8.4, 11.6], [-4, 10.4], [0, 9.2], [0, 6.1], 1.5]], desert: [[[8.6, 25], [8.6, 13], [8.6, 1.5], 3.6], [[7.6, 10.6], [3.6, 9.4], [.6, 7.6], [.6, 3.9], 1.5]], coast: [[[7.6, 20], [7.6, 12], [7.6, 1.5], 3.6], [[6.6, 12], [2.4, 11.6], [-1.4, 10.4], [-2.6, 7.9], 1.5]] };
function layGravel(o) {
  const V = [], N = [], C = [], A = [], base = lin({ prairie: '#a59b89', desert: '#b98d68', coast: '#d9cba8' }[yardOf]), n = gradNoise2(16, 77);
  for (const path of PATHS[yardOf]) {
    const w = path[path.length - 1], L = path.slice(0, -1).map(q => new V3(q[0], 0, q[1])), cu = new T3.CatmullRomCurve3(L, false, 'catmullrom', .4), M = Math.ceil(cu.getLength() / .55), rows = [];
    for (let i = 0; i <= M; i++) { const t = i / M, p = cu.getPointAt(t), d = cu.getTangentAt(t), row = []; for (let j = 0; j <= 4; j++) { const s = (j / 2 - 1) * w / 2, e = j === 0 || j === 4 ? 1 + n(i * .45 + j * 7, path.length * 3) * .55 : 1, [x, z] = placeAt(o, p.x + d.z * s * e, p.z - d.x * s * e); row.push([x, height(x, z) + (j === 0 || j === 4 ? .005 : .045), z, .8 + n(x * .9 + 40, z * .9) * .5 + n(x * 3.1, z * 3.1 + 9) * .35]); } rows.push(row); }
    for (let i = 0; i < M; i++) for (let j = 0; j < 4; j++) for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { const q = rows[i + a][j + b]; V.push(q[0], q[1], q[2]); N.push(0, 1, 0); C.push(base.r * q[3], base.g * q[3], base.b * q[3]); A.push(0, 0, 0, 0); }
  }
  const g = new T3.BufferGeometry(); for (const [k, L, m] of [['position', V, 3], ['normal', N, 3], ['color', C, 3], ['aux', A, 4]]) g.setAttribute(k, new T3.Float32BufferAttribute(L, m));
  if (!gravel) { const m = objMaterial(); m.polygonOffset = true; m.polygonOffsetFactor = -3; m.polygonOffsetUnits = -6; gravel = new T3.Mesh(g, m); gravel.frustumCulled = false; gravel.renderOrder = 11; scene.add(gravel); } else { gravel.geometry.dispose(); gravel.geometry = g; } gravel.visible = true;
}

/* ---------- Doppler, the dog ---------- */
const FUR = '#b6864e', FUR2 = '#f0e6d2', FUR3 = '#5b3f28';
THINGS.dogB = [2, () => mk([[lathe([[.001, -.35], [.085, -.325], [.128, -.22], [.118, -.02], [.142, .17], [.118, .29], [.001, .36]], 14).rotateX(Math.PI / 2), FUR, [0, 0, 0], [0, 0, 0], { s: 1 }], [lathe([[.001, -.24], [.10, -.16], [.108, 0], [.128, .19], [.095, .33], [.001, .385]], 12).rotateX(Math.PI / 2), FUR2, [0, -.034, 0], [0, 0, 0], { s: 1 }], [sph(.11, 10, 7).scale(1, .7, 1.3), FUR3, [0, .058, -.10], [0, 0, 0], { s: 1 }],
  [cyl(.072, .108, .21, 11), FUR, [0, .115, .325], [.66, 0, 0], { s: 1 }], [cyl(.060, .09, .19, 9), FUR2, [0, .075, .365], [.60, 0, 0], { s: 1 }], [cyl(.082, .086, .032, 14), '#c8321e', [0, .158, .365], [.66, 0, 0], { s: 1, g: .3 }], [cyl(.022, .022, .008, 10).rotateX(Math.PI / 2), '#e8c04a', [0, .10, .447], [-.2, 0, 0], { g: .9 }]], { ao: 0 })];
THINGS.dogH = [2, () => mk([[sph(.102, 13, 9).scale(1, .94, 1.08), FUR, [0, .05, .02], [0, 0, 0], { s: 1 }], [cbox(.10, .080, .17, .026), FUR2, [0, .018, .135]], [cbox(.036, .012, .17, .004), FUR2, [0, .137, .062], [.5, 0, 0]], [sph(.024, 8, 6), '#17130f', [0, .046, .222], [0, 0, 0], { s: 1, g: .9 }], [box(.052, .012, .11), '#e0787a', [0, -.028, .17], [.35, 0, 0]],
  ...[1, -1].flatMap(s => [[cbox(.034, .125, .085, .013), FUR3, [s * .102, .052, -.008], [0, 0, s * .32]], [sph(.0155, 8, 6), '#17130f', [s * .046, .082, .108], [0, 0, 0], { s: 1, g: 1 }], [sph(.030, 8, 6).scale(1, .8, .6), s > 0 ? FUR3 : FUR, [s * .05, .092, .092], [0, 0, 0], { s: 1 }]])], { ao: 0 })];
THINGS.dogL = [8, () => mk([[cyl(.052, .032, .24, 9), FUR, [0, -.09, 0], [0, 0, 0], { s: 1 }], [cyl(.030, .025, .22, 8), FUR2, [0, -.29, 0], [0, 0, 0], { s: 1 }], [cbox(.062, .042, .092, .014), FUR2, [0, -.405, .014]]], { ao: 0 })];
THINGS.dogT = [2, () => mk([[beam([0, 0, 0], [0, .11, -.10], .026, .02, 8), FUR, [0, 0, 0], [0, 0, 0], { s: 1 }], [beam([0, .10, -.095], [0, .25, -.12], .022, .02, 8), FUR, [0, 0, 0], [0, 0, 0], { s: 1 }], [lump(.030, 1, .2, 83, 1.5), FUR2, [0, .27, -.118]]], { ao: 0 })];
const dog = { x: 0, y: 0, z: 0, h: 0, v: 0, ph: 0, sit: 0, lie: 0, idle: 0, wag: 0, pet: 0, zoom: 0, turn: 0, nap: null, want: false, stuck: 0, tired: 0 };
/* who: the player. wall(q): pushes the dog out of furniture and houses; room: smaller steps indoors */
function dogStep(dt, who, indoors, wall) {
  const q = dog, d = hyp(who.x - q.x, who.z - q.z), far = indoors ? 2.3 : 3.6, stop = indoors ? 1.25 : 1.9; let tx = who.x, tz = who.z, go = 0; q.pet = Math.max(0, q.pet - dt); q.wag = Math.max(0, q.wag - dt * .25);
  if (q.nap && d < 6) { tx = q.nap[0]; tz = q.nap[1]; go = hyp(tx - q.x, tz - q.z) > .22 ? 1.5 : 0; if (!go) { q.lie = damp(q.lie, 1, 4, dt); q.sit = damp(q.sit, 0, 4, dt); } }
  else if (q.zoom > 0) { q.zoom -= dt; const a = Math.atan2(q.x - who.x, q.z - who.z) + .55, r = 4.6; tx = who.x + sin(a) * r; tz = who.z + cos(a) * r; go = 6.4; }
  else { if (d > far) q.want = true; else if (d < stop) q.want = false; q.tired = Math.max(0, q.tired - dt); if (q.want && q.pet <= 0 && q.tired <= 0) go = clamp((d - stop * .8) * 2.2, .9, indoors ? 2.6 : 6.2); }
  q.v = damp(q.v, go, go > q.v ? 7 : 12, dt); q.idle = q.v > .25 ? 0 : q.idle + dt; const a = go ? Math.atan2(tx - q.x, tz - q.z) : d > .4 && q.idle < 3 ? Math.atan2(who.x - q.x, who.z - q.z) : q.h; q.h += clamp(wrapA(a - q.h), -7 * dt, 7 * dt);
  const ox = q.x, oz = q.z; if (q.v > .02) { q.x += sin(q.h) * q.v * dt; q.z += cos(q.h) * q.v * dt; q.ph += q.v * dt * 5.4 / (1 + q.v * .22); } wall(q); if (q.v > .5 && hyp(q.x - ox, q.z - oz) < q.v * dt * .3) { if ((q.stuck += dt) > .7) { q.stuck = 0; q.tired = 4; q.zoom = 0; } } else q.stuck = Math.max(0, q.stuck - dt);
  const lie = !!q.nap && !go || (q.idle > 14 && q.pet <= 0), sit = !lie && q.idle > 1.1; q.lie = damp(q.lie, lie ? 1 : 0, 5, dt); q.sit = damp(q.sit, sit ? 1 : 0, 6, dt); q.turn = damp(q.turn, q.idle > .4 && !lie ? clamp(wrapA(Math.atan2(who.x - q.x, who.z - q.z) - q.h), -1.1, 1.1) : 0, 4, dt);
  if (!indoors && !q.zoom && R() < dt * .02 && d < 8) { q.zoom = 3 + R() * 2; snd.bark(); }
}
function petDog() { dog.pet = 3; dog.wag = 1; dog.idle = 2; dog.nap = null; snd.bark(); buzz(20); if (save.ach.dog) toast(pick(['Good dog', 'Doppler approves', 'He would like the same again', 'Tail: 240 rpm', 'Best dog in three regions'])); else award('dog'); if (!room.id) work('Petting…', 1.4, 'work', () => {}); }
function drawDog() {
  const q = dog, s = 1.12, st = q.sit, ly = q.lie, run = clamp(q.v / 5, 0, 1), rx = -.62 * st - run * .04 * sin(q.ph * 2), cy = lerp(lerp(.455, .345, st), .165, ly) + abs(sin(q.ph)) * .04 * run, wag = sin(time * (q.wag > 0 || q.pet > 0 ? 17 : 8)) * (ly > .6 ? .12 : .3 + (q.wag > 0 || q.pet > 0 ? .5 : 0)), breathe = sin(time * 2.4) * .006;
  /* a point of the body, after the body has been tipped up */
  const at = (x, y, z) => { const c = cos(rx), k = sin(rx), Y = (y * c - z * k) * s, Z = (y * k + z * c) * s, [X, W_] = placeAt(q, x * s, Z); return [X, q.y + cy * s + Y, W_]; };
  { const p = crewM.spot; if (p.count < CREW) { _mR.compose(_vp.set(q.x, q.y + .012, q.z), _qp.set(0, 0, 0, 1), _v3s.setScalar(.85)); p.setMatrixAt(p.count++, _mR); p.visible = true; p.instanceMatrix.updateRange.count = p.count * 16; p.instanceMatrix.needsUpdate = true; } }
  put('dogB', ...at(0, breathe, 0), q.h, s, rx); const pant = q.v > 3 || q.pet > 0 ? sin(time * 15) * .03 : 0; put('dogH', ...at(0, .20, .40), q.h + q.turn, s, -.05 + pant - ly * .1 + (q.pet > 0 ? -.25 : 0)); put('dogT', ...at(0, .06, -.33), q.h, s, -.25 + rx * .3, wag);
  for (const f of [1, -1]) for (const e of [1, -1]) { const sw = sin(q.ph + (f * e > 0 ? 0 : Math.PI)) * (.25 + run * .55) * clamp(q.v * 2, 0, 1), up = f > 0 ? lerp(0, -1.42, ly) : lerp(lerp(0, -1.25, st), -1.42, ly), p = at(e * (.082 + ly * .035 + (f < 0 ? st * .03 : 0)), f > 0 ? -.045 : -.055, f > 0 ? .245 : -.245); put('dogL', p[0], p[1], p[2], q.h, s * (f < 0 ? lerp(1, .82, Math.max(st, ly)) : 1), sw + up, e * (ly * .1 + (f < 0 ? st * .18 : 0))); }
}

/* ---------- the yard ---------- */
const HI = ['I saw nothing. It was very windy.', 'It is a living. A very still one.', 'Tell the tornado I said no.', 'You have a nice lawn. I would know.', 'We counted. One of us is missing. It is always one.', 'I faced west for eleven years. This is better.', 'Please water the hat.'], MAIL = ['A flyer: “Your roof, back by Friday.” It is not your roof.', 'A postcard from a cow. The stamp is chewed.', 'Your insurance company would like to never hear from you again.', 'A bill for one fence. You own no fence. You did fly past one.', 'A fan letter. It is addressed to the tornado.', 'Coupon: 10% off your next windshield.', 'Nothing. Which, with your job, is good news.'];
let mailDay = 0;
const calmDay = () => { applyMood(evening ? 'evening' : HOMES[yardOf || save.home].morning); Object.assign(tor, { x: 9000, z: 9000, vx: 0, vz: 0, ef: 0, max: 0, g: 0, r: 8, rope: 0, wall: 0, t: 99, born: 5, life: 1e9, kind: 'cone', said: {}, core: null }); shapeStorm(0); U.uCore.value.w = 0; U.uRain.value = U.uHail.value = U.uBow.value = U.uFl.value = 0; rainNow = hailNow = 0; wetNow = U.uWet.value = 0; U.uWind.value.set(.7, .7, .32, 0); flash = power = 0; nextL = 1e9; shake = hurtT = 0; for (const b of bolts) { b.t = 0; b.m.visible = false; } };
function goYard() {
  const k = save.home, H = HOMES[k]; unfade(); roomOff(); closeSheet(); if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); tut.stop(); tips.stop(); hush(); release(); hunt = null; staged = ''; paused = false; view = 'chase'; toastQ = []; toastHold = false;
  clearDebris(); clearProbes(); clearTraffic(); clearGear(); yardOf = k; calmDay(); resetWorld(H.seed, H.region); resetFoot(); me = foot; mode = 'yard'; homeObj = homeAt(k); const o = homeObj;
  for (let r = 0; r < 13; r += .4) for (let a = 0; a < TAU; a += .4 / (r + .4)) { const [x, z] = placeAt(o, cos(a) * r * 1.25, 8 + sin(a) * r * .9); stampMap(tramp, U.tM.value, x, z, .5, .72); }
  const [px, pz] = placeAt(o, H.truck[0], H.truck[1]); Object.assign(P, { x: px, z: pz, y: height(px, pz), h: o.a + H.truck[2], vx: 0, vz: 0, v: 0, lat: 0, hp: 100, fly: 0, thrown: 0, vy: 0, gvy: 0, air: false, st: 0, pit: 0, rol: 0, anchor: 0, wind: 0, dead: false, surf: 1 }); I.anchor = false; buildTruck();
  const [x, z] = placeAt(o, H.start[0], H.start[1]); Object.assign(foot, { x, z, y: height(x, z), h: o.a + Math.PI + H.start[2], yaw: o.a + Math.PI + H.start[2], tilt: .03 }); const [dx, dz] = placeAt(o, H.start[0] + 1.7, H.start[1] - 4.2); Object.assign(dog, { x: dx, z: dz, y: height(dx, dz), h: o.a, v: 0, idle: 2, sit: 1, lie: 0, wag: 1, pet: 0, zoom: 0, nap: null, want: false });
  world(x, z, true); layGravel(o); objMat.uniforms.uEm.value[1] = evening ? 1.25 : .2; pose(1); U.uLi.value = 0; porchLight(); deedT = 0; deed = null; camFirst = true; hudMode(); snd.calm(); snd.pause(false); last = performance.now(); tips.show('home');
}
/* in the evening a lamp burns over the door; it borrows the head lamps, because the truck is parked */
function porchLight() { if (!evening) { U.uLi.value = 0; return; } const o = homeObj, D = DOORS[o.k], [x, z] = placeAt(o, D[0], D[1] - 2.2); U.uLp.value.set(x, height(x, z) + 4.6, z); U.uLd.value.set(sin(o.a) * .34, -.94, cos(o.a) * .34).normalize(); U.uLi.value = 3.4; }
/* back to the storms: called whenever a menu or a hunt takes over */
function leaveHome() { unfade(); roomOff(); yardOf = ''; homeObj = null; if (gravel) gravel.visible = false; objMat.uniforms.uEm.value[1] = EM[1]; foot.pose = ''; dog.nap = null; staged = ''; release(); mode = 'menu'; hunt = null; }
const onLawn = q => { walkInto(q.x, q.z, .24, (o, gap, nx, nz, s) => { if (s) return; q.x += nx * (.24 - gap); q.z += nz * (.24 - gap); }); const g = boxGap(q.x, q.z, P.x, P.z, P.h, carC.wheel.x + .2, carC.len); if (g[0] < .28) { q.x += g[1] * (.28 - g[0]); q.z += g[2] * (.28 - g[0]); } q.y = height(q.x, q.z); };
let smokeH = 0;
function homeStep(dt) {
  if (mode === 'home') { roomStep(dt); return; } footStep(dt); deedStep(dt); dogStep(dt, foot, false, onLawn); pose(dt); porchLight();
  if (yardOf === 'prairie' && (smokeH -= dt) < 0) { smokeH = .22; const [x, z] = placeAt(homeObj, 2.6, -1.4); puff('smoke', x, homeObj.y + 9.9, z, .5 + R() * .3, 1.1 + R() * .5, .4, WHITEV, .8 + R() * .5); }
}
const gnomeSpot = i => placeAt(homeObj, (i & 1 ? 1 : -1) * (yardOf === 'prairie' ? 1.7 : 1.5) + DOORS[homeObj.k][0], DOORS[homeObj.k][1] + (yardOf === 'prairie' ? 2.2 : 1.6) + (i >> 1) * 1.15);
function drawHomeThings() { if (!snapping) drawDog(); if (mode === 'yard' || snapping) save.gnomes.forEach((g, i) => { const [x, z] = gnomeSpot(i); put('gnome', x, height(x, z), z, homeObj.a + (i & 1 ? -.5 : .5), .95 + (g % 3) * .06); }); }
function homeDeed() {
  if (mode === 'home') return roomDeed(); const f = foot, o = homeObj; if (!o) return null; let best = null, bd = 1e9; const offer = (d, max, w, label, go) => { if (d < max && d - w < bd) { bd = d - w; best = { label, go }; } }, far = (x, z) => hyp(x - f.x, z - f.z);
  if (far(o.x, o.z) > 170) return { label: 'Walk home', go: () => fade(goYard) };
  const D = DOORS[o.k]; offer(far(...placeAt(o, D[0], D[1])), 2.3, 2, 'Go inside', () => { snd.door(); fade(() => goInside()); });
  if (dog.pet <= 0 && !dog.zoom) offer(far(dog.x, dog.z), 1.45, .3, 'Pet Doppler', () => { face(dog.x, dog.z); petDog(); });
  for (const q of nearObjs) if (q.of === 'home') { if (q.k === 'mailbox') offer(far(q.x, q.z), 1.7, .4, 'Check the mail', () => { face(q.x, q.z); snd.hit(700, .1, .3); if (mailDay === save.day) say('Empty. You were here a minute ago.', 3, 'MAIL'); else { mailDay = save.day; say(MAIL[save.day % MAIL.length], 3, 'MAIL'); } }); else if (q.k === 'cellar') offer(far(...placeAt(q, 0, 1.4)), 2, .2, 'Check the cellar', () => { snd.cellar(); say(pick(['Twelve jars of peaches and a chair. Ready.', 'Dry, dark, and reachable in nine seconds. I timed you.', 'One spider. He pays no rent.']), 3); }); }
  save.gnomes.forEach((g, i) => { const [x, z] = gnomeSpot(i); offer(far(x, z), 1.05, 0, 'Say hello', () => { face(x, z); say(HI[g % HI.length], 3, GNOMEN[g].toUpperCase()); }); });
  if (nearCar(1.5)) { const ahead = (f.x - P.x) * sin(P.h) + (f.z - P.z) * cos(P.h); if (ahead < -.1) offer(0, 1, .8, carC.camper ? 'Step inside' : 'Sleep in it', () => { snd.door(); if (carC.camper) fade(() => goInside('nomad')); else sleepNow('truck'); }); else offer(0, 1, .8, 'Go chasing', () => { release(); openForecast(); }); }
  return best;
}

/* ---------- a short blackout between two places ---------- */
let fadeN = 0, fading = false;
function fade(f, ms = 380) { const n = ++fadeN; fading = true; release(); $('dark').classList.add('on'); setTimeout(() => { if (n !== fadeN) return; f(); const m = ++fadeN; fading = true; $('dark').classList.add('on'); setTimeout(() => { if (m === fadeN) unfade(); }, 90); }, ms); }
function unfade() { fadeN++; fading = false; $('dark').classList.remove('on'); }
