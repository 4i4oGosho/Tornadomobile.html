/* ==================== 28 things to do on foot, and the people you meet ==================== */
/* ---------- loose things: small models that may stand anywhere. The list is filled again for every frame ---------- */
const GNOMEN = ['Gale', 'Drizzle', 'Nimbus', 'Squall', 'Gusty', 'Sleet', 'Puddle', 'Cirrus', 'Breezy', 'Thunder', 'Fogbert', 'Hailey', 'Windsor', 'Sir Rains-a-Lot'];
const THINGS = {
  gnome: [16, () => mk([[lathe([[.001, 0], [.15, .0], [.165, .10], [.13, .25], [.09, .30]], 12), '#2f5f94', [0, .03, 0], [0, 0, 0], { s: 1 }], [cyl(.155, .16, .035, 12), '#3a2a1c', [0, .13, 0], [0, 0, 0], { s: 1 }], [box(.05, .045, .02), '#e2b52b', [0, .13, .16]], [sph(.085, 10, 7), '#e8b48e', [0, .375, 0], [0, 0, 0], { s: 1 }], [lathe([[.092, .0], [.07, .10], [.035, .20], [.004, .29]], 12), '#c22a1c', [0, .405, -.005], [-.08, 0, 0], { s: 1 }],
    [lump(.088, 1, .25, 64, 1.25), '#f1efe8', [0, .30, .055]], [sph(.022, 7, 5), '#dd9478', [0, .372, .088], [0, 0, 0], { s: 1 }], ...[1, -1].flatMap(s => [[sph(.045, 7, 5), '#2f5f94', [s * .15, .22, .04], [0, 0, 0], { s: 1 }], [sph(.03, 7, 5), '#e8b48e', [s * .14, .175, .085], [0, 0, 0], { s: 1 }], [cbox(.09, .05, .15, .02), '#33261b', [s * .07, .025, .05]], [sph(.010, 6, 4), '#17130f', [s * .032, .395, .078], [0, 0, 0], { g: .8 }]])], { ao: 0 })],
  stone: [16, () => mk([[lump(.07, 1, .4, 71, .85), '#dbe8ee', [0, .045, 0], [0, 0, 0], { g: .8 }]], { ao: 0 })],
  bale: [1, () => PROPS.bale()],
  wrench: [2, () => mk([[cbox(.42, .2, .24, .03), '#b3372a', [0, .12, 0], [0, 0, 0], { g: .4 }], [box(.3, .02, .03), DARK, [0, .27, 0]], [box(.02, .06, .03), DARK, [.14, .24, 0]], [box(.02, .06, .03), DARK, [-.14, .24, 0]]], { ao: 0 })]
};
const pools = {};
function put(k, x, y, z, ry = 0, s = 1, rx = 0, rz = 0, col) {
  let m = pools[k]; if (!m) { const [n, geo] = THINGS[k]; m = pools[k] = new T3.InstancedMesh(geo(), objMat, n); m.instanceColor = new T3.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); m.instanceMatrix.setUsage(T3.DynamicDrawUsage); m.frustumCulled = false; m.renderOrder = 8; m.layers.enable(1); m.count = 0; scene.add(m); }
  const i = m.count; if (i >= m.instanceMatrix.count) return; m.setMatrixAt(i, _mR.compose(_vp.set(x, y, z), _qp.setFromEuler(_ep.set(rx, ry, rz)), _v3s.setScalar(s))); if (col) m.instanceColor.setXYZ(i, col.r, col.g, col.b); m.count = i + 1;
}
function drawThings() {
  for (const k in pools) pools[k].count = 0;
  if (inHunt()) { for (const q of stones) put('stone', q.x, q.y, q.z, q.a, q.s); if (gnome) put('gnome', gnome.x, gnome.y, gnome.z, gnome.a, 1.05); if (foot.busy && foot.busy.box) { const [x, z] = placeAt(foot, -.5, .25); put('wrench', x, height(x, z), z, foot.h); } drawGear(); }
  if (atHome() || dogHome) drawHomeThings();
  if (mode === 'home' && !snapping) drawItems();
  for (const k in pools) { const m = pools[k]; m.visible = m.count > 0; if (!m.count) continue; m.instanceMatrix.updateRange.count = m.count * 16; m.instanceMatrix.needsUpdate = true; m.instanceColor.updateRange.count = m.count * 3; m.instanceColor.needsUpdate = true; }
}

/* ---------- who is out there today ---------- */
let gnome = null, shops = {};                                          // today's garden gnome; what was bought where
const shoulder = 6.45;
function parkCar(k, s, dir, col) { const c = { k, ax: 0, line: roadL, s, dir, v: 0, cruise: 19, turn: 0, tt: 0, col: linOf(col), hit: 0, park: true, side: -dir * shoulder }; carPos(c); c.y = height(c.x, c.z); cars.push(c); return c; }
/* a stretch of the road ahead that is not a crossing */
let roadL = 0, roadV = 0, roadD = 1;                                  // the paved road nearest to the player, the place along it, and the direction that has the storm
const roadsideAt = (r, a, b) => { let v = roadV + roadD * (a + r() * (b - a)); const q = ((v % 200) + 200) % 200; if (q < 34) v += 40; else if (q > 166) v -= 40; return v; };
function people(card, first) {
  for (const c of cars) if (c.park) { c.park = false; c.rival = false; } roadL = Math.round((me.x + warpU(me.z)) / 400) * 400; if (region.coast) roadL = Math.max(0, roadL); roadV = me.z + warpV(me.x) - 60; roadD = tor.z > me.z ? 1 : -1; if (roadD < 0) roadV += 120;
  folk.length = ruins.length = stones.length = 0; deed = null; gnome = null; shops = {}; if (first) return; const r = rngOf(card.seed * 13 + save.day * 7 + 5);
  if (r() < .6) strand(r); if (r() < .75) rivals(r); hideGnome(r);
}
/* somebody whose car gave up at a bad moment */
function strand(r) {
  const c = parkCar(r() < .5 ? 'sedan' : 'suv', roadsideAt(r, 170, 380), 1, pick2(r, ['#8fa3a8', '#5b2f28', '#c9c4b6', '#2f4a63'])); c.broke = true; const [x, z] = placeAt(c, 1.7, 2.7);
  newFolk({ x, z, h: c.h + Math.PI, job: 'driver', car: c, act: 'wave', jacket: linOf(pick2(r, ['#8a4f7d', '#c98a1e', '#3f5f7a'])), hat: '', think(q, dt) {
    if (c.gone) { q.out = true; return; } const d = hyp(me.x - q.x, me.z - q.z); if (c.broke) { if (R() < dt * 5) { const [a, b] = placeAt(c, 0, 1.9); puff('smoke', a, c.y + .95, b, .2, 1.3, 0, WHITEV, .7); } if (d < 170) { q.h += clamp(wrapA(Math.atan2(me.x - q.x, me.z - q.z) - q.h), -4 * dt, 4 * dt); q.act = foot.busy && me === foot && d < 5 ? '' : 'wave'; } }
    else { q.t2 = (q.t2 || 0) + dt; q.act = 'up'; if (q.t2 > 1.7) { q.act = ''; if (!q.path || !q.path.length) { q.path = [placeAt(c, 1.2, .3)]; q.then = () => { q.out = true; c.park = false; snd.horn(.6); }; } } }
  } });
}
/* another team with the same hobby */
const CHAT = [['GAIL', 'It turned right five minutes ago. They always turn right.'], ['HANK', 'We have been here since noon. It was sunny. That was the worst part.'], ['GAIL', 'Nice truck. Was it always that shape?'], ['HANK', 'You go first. We will take pictures of whatever happens.'], ['GAIL', 'My mother thinks I sell insurance. I let her.'], ['HANK', 'If it stops moving sideways, it is not standing still. It is coming here.']];
function rivals(r) {
  const c = parkCar('suv', roadsideAt(r, 430, 720), r() < .5 ? 1 : -1, '#d39a1c'), team = []; c.rival = true;
  for (let i = 0; i < 2; i++) { const [x, z] = placeAt(c, 1.9 + i * .3, 1.4 - i * 2.2); team.push(newFolk({ x, z, h: 0, job: 'rival', car: c, act: i ? '' : 'cam', pack: !i, jacket: linOf(i ? '#22304a' : '#b0261b'), hat: i ? 'cap' : 'beanie', hatc: linOf(i ? '#b0261b' : '#22304a'), think(q, dt, dt0) {
    if (c.gone) { q.out = true; return; } const near = hyp(me.x - q.x, me.z - q.z) < 6 && me === foot; if (!q.path) { const a = near ? Math.atan2(me.x - q.x, me.z - q.z) : Math.atan2(tor.x - q.x, tor.z - q.z); q.h += clamp(wrapA(a - q.h), -3 * dt, 3 * dt); q.act = i || near ? '' : 'cam'; }
    if (!q.path && dt0 < 210 && tor.g > .5) { q.act = ''; q.path = [placeAt(c, 1.25, i ? -.4 : .5)]; q.vmax = 5; q.then = () => { q.out = true; c.left = (c.left || 0) + 1; if (c.left > 1) { c.park = false; snd.horn(.5); } }; }
  } })); }
}
/* fourteen garden gnomes are missing. One of them waits in every storm, somewhere it does not belong */
function hideGnome(r) {
  const P = me, L = []; for (let i = 0; i < GNOMES; i++) if (!save.gnomes.includes(i)) L.push(i); if (!L.length) return; const i = pick2(r, L), K = ['house', 'ranch', 'barn', 'windmill', 'diner', 'gas', 'church', 'shop', 'trailer', 'adobe', 'stilt', 'pump', 'tank', 'silo', 'tractor', 'watertower', 'cellar', 'spire'];
  const O = loaded.filter(o => { const d = hyp(o.x - P.x, o.z - P.z); return K.includes(o.k) && !o.mine && d > 60 && d < 430; }).sort((a, b) => hyp(a.x - P.x, a.z - P.z) - hyp(b.x - P.x, b.z - P.z)); const o = O.length ? O[r() * Math.min(O.length, 7) | 0] : null; let x, z;
  if (o) { const t = TYPES[o.k], m = (t.box ? hyp(...t.box) : t.r) * o.s + 4; for (let k = 0; k < 12; k++) { const a = Math.atan2(P.x - o.x, P.z - o.z) + (r() - .5) * (1 + k * .5); x = o.x + sin(a) * m; z = o.z + cos(a) * m; if (!busyPlace(x, z)) break; } } else [x, z] = unwarp(roadL + 9.5, roadsideAt(r, 120, 330));
  gnome = { i, x, z, y: height(x, z), a: r() * TAU };
}
/* like blocked(), but for places outside the nearest fields */
const busyPlace = (x, z) => height(x, z) < -.4 || around(x, z).some(L => L.some(o => { const t = TYPES[o.k]; return !t.line && hyp(o.x - x, o.z - z) < (t.box ? hyp(...t.box) * .85 : t.r * o.s) + .8; }));

/* ---------- hailstones worth keeping ---------- */
const stones = []; let stoneT = 0;
function hailStones(dt) {
  if (hailNow > .25 && (stoneT -= dt) < 0 && stones.length < 14) { stoneT = .35 + R() * .7; const a = R() * TAU, q = 2.5 + R() * 15, x = me.x + cos(a) * q, z = me.z + sin(a) * q, y = height(x, z); if (y > -.5) { stones.push({ x, z, y, a: R() * 6, s: .65 + R() * R() * 1.7 }); puff('dirt', x, y + .1, z, 0, 2, 0, null, 1.4); } }
  for (let i = stones.length - 1; i >= 0; i--) if (hyp(stones[i].x - me.x, stones[i].z - me.z) > 80) stones.splice(i, 1);
}

/* ---------- what the big button offers right here ---------- */
const work = (label, T, act, done, box_) => { foot.busy = { label, t: 0, T, act, done, box: box_ }; foot.vx = foot.vz = 0; buzz(10); };
const face = (x, z) => { foot.h = Math.atan2(x - foot.x, z - foot.z); };
function payFor(n) { if (save.money >= n) { save.money -= n; store(); } else { toast('Not enough cash'); snd.ui('down'); return false; } hudNums(); snd.cash(); return true; }
const bonus = n => Math.max(5, Math.round(n * hunt.card.pay / 5) * 5);
function earn(n, text) { pay(n); toast(`${text} +${cash(n)}`, 'good'); snd.cash(); }
function findDeed() {
  const f = foot; if (f.fly || f.busy || paused) return null; if (atHome()) return roomDeed(); if (mode !== 'walk') return null; if (f.shel) return { label: 'Climb out', go: climbOut };
  let best = null, bd = 1e9; const offer = (d, max, w, label, go) => { if (d < max && d - w < bd) { bd = d - w; best = { label, go }; } }, far = (x, z) => hyp(x - f.x, z - f.z);
  yardDeeds(offer, far);
  /* people first */
  for (const q of folk) {
    if (q.job === 'driver' && q.car.broke) { const [x, z] = placeAt(q.car, 0, CARLEN[q.car.k] + .8); offer(Math.min(far(x, z), far(q.x, q.z)), 3, 6, 'Fix the car', () => { face(q.car.x, q.car.z); work('Fixing…', 3.6, 'work', () => { q.car.broke = false; hunt.helped++; save.stats.helped++; earn(bonus(60), 'Driver helped'); doris('helped', 2); award('helper'); }, true); }); }
    if (q.job === 'rival' && !q.path) offer(far(q.x, q.z), 3.2, 1, 'Chat', () => { face(q.x, q.z); const [who, t] = CHAT[(hunt.chats + save.day) % CHAT.length]; say(t, 3, who); if (!hunt.chats++) { if (save.up.radar > 0) { hunt.film += 2; hudNums(); toast('Spare film: 2 more frames', 'good'); } else { hunt.path = time + 75; toast('Storm path marked on the radar', 'good'); } } });
  }
  for (const t of hunt.trapped) if (!t.done) { const [x, z] = placeAt(t.q, 0, 1.4); offer(far(x, z), 3, 8, 'Clear the door', () => { face(t.q.x, t.q.z); work('Clearing…', 3, 'work', () => freeFamily(t)); }); }
  for (const o of nearObjs) {
    if (abs(o.x - f.x) > 14 || abs(o.z - f.z) > 14 || gone.has(o.id)) continue; const t = TYPES[o.k];
    if (o.k === 'cellar' && !o.stuck) { if (wx.on) offer(far(...placeAt(o, 0, 1.4)), 2.5, 2, 'Take cover', () => takeCover(o)); else offer(far(...placeAt(o, 0, 1.4)), 2, .2, 'Check the cellar', () => { snd.cellar(); say(pick(['Twelve jars of peaches and a chair. Ready.', 'Dry, dark, and reachable in nine seconds. I timed you.', 'One spider. He pays no rent.']), 3); }); }
    else if (t.cow) offer(far(o.x, o.z), 2.4, 0, 'Pet the cow', () => { face(o.x, o.z); work('Petting…', 1.3, 'phone', () => { save.stats.pets++; snd.moo(); doris('pet', 2); if (save.stats.pets >= 5) award('petcow'); }); });
    else if (o.k === 'diner') offer(far(...placeAt(o, 0, 4)), 2.8, 1, 'Pie, $6', () => { if (!payFor(6)) return; foot.hp = 100; hunt.pies++; toast(pick(['Cherry pie. You feel new', 'Apple pie. Full health', 'Pecan pie. Worth the detour']), 'good'); if (hunt.pies >= 3) award('pie'); });
    else if (o.k === 'gas') { const d = far(...placeAt(o, 2.7, -3.7)), b = hyp(P.x - o.x, P.z - o.z) < 28 && !P.fly && P.hp < 96, n = Math.round(15 + (100 - Math.max(0, P.hp)) * .9); if (b) offer(d, 3, 1, `Repair, ${cash(n)}`, () => { if (payFor(n)) { P.hp = 100; P.dead = false; toast('The truck is as good as used', 'good'); snd.buy(); } }); else if (!shops[o.id]) offer(d, 3, 1, 'Film, $40', () => { if (payFor(40)) { shops[o.id] = 1; hunt.film += 4; hudNums(); toast('Four more frames', 'good'); } }); }
  }
  for (const q of ruins) if (!q.done && hunt.surveys < 6) offer(far(q.x, q.z) - q.r, 1.6, 0, 'Survey damage', () => { face(q.x, q.z); work('Surveying…', 1.9, 'cam', () => { q.done = true; hunt.surveys++; save.stats.surveys++; earn(bonus(14 + q.ef * 7), `EF${Math.min(5, Math.round(q.ef))} damage logged`); doris('survey'); if (save.stats.surveys >= 10) award('survey'); }); });
  for (const q of stones) offer(far(q.x, q.z), 1.5, .5, 'Pick up', () => { const i = stones.indexOf(q); if (i < 0) return; stones.splice(i, 1); face(q.x, q.z); hunt.stones++; save.stats.hail++; const mm_ = Math.round(q.s * 58); hunt.stones <= 8 ? earn(bonus(5 + q.s * 7), `Hailstone, ${metric() ? (mm_ / 10).toFixed(1) + ' cm' : (mm_ / 25.4).toFixed(1) + ' in'}`) : toast('The lab has enough ice'); if (save.stats.hail >= 10) award('hailbag'); });
  if (gnome) offer(far(gnome.x, gnome.z), 1.7, 5, 'Take the gnome', () => { const g = gnome; gnome = null; save.gnomes.push(g.i); gainRep(15); store(); snd.award(); toast(`${GNOMEN[g.i]} the gnome, ${save.gnomes.length} of ${GNOMES}`, 'good'); doris('gnome', 2); if (save.gnomes.length >= GNOMES) award('gnomes'); });
  gearDeeds(offer, far);
  /* the vehicle: doors all around, the engine at the front */
  if (!P.fly && nearCar(1.7)) {
    const ahead = (f.x - P.x) * sin(P.h) + (f.z - P.z) * cos(P.h) > carC.len * .62, fix = () => { face(P.x, P.z); work('Repairing…', 3.2, 'work', () => { hunt.kits--; P.hp = Math.min(100, Math.max(0, P.hp) + 45); P.dead = false; hudNums(); toast(`Truck at ${Math.round(P.hp)}%`, 'good'); snd.buy(); doris('fixed', 2); }, true); };
    if (hunt.kits > 0 && (P.hp <= 0 || (ahead && P.hp < 93))) offer(0, 1, 1.2, `Repair ×${hunt.kits}`, fix); else if (P.hp <= 0) offer(0, 1, 1, mechanicCost() ? `Mechanic, ${cash(mechanicCost())}` : 'Call a mechanic', callMechanic);
    else if (carC.camper && calmNow() && (f.x - P.x) * sin(P.h) + (f.z - P.z) * cos(P.h) < -.6) offer(0, 1, 1.1, 'Step inside', () => walkIn('nomad')); else offer(0, 1, 1, 'Get in', getIn);
  }
  return best;
}
function freeFamily(t) {
  t.done = true; t.q.stuck = false; hunt.rescued++; save.stats.rescued++; earn(bonus(120), 'Family freed'); award('rescue'); doris('freed', 3); const n = 2 + (R() * 2 | 0);
  for (let i = 0; i < n; i++) { const [x, z] = placeAt(t.q, (i - 1) * .7, 1.8), to = placeAt(t.q, (i - 1) * 1.5, 4.6 + i * .5); newFolk({ x, z, h: t.q.a, s: i === 2 ? .66 : .97, job: 'free', path: [to], vmax: 2.4, life: 22, then: q => { q.act = 'up'; }, think(q, dt) { if (!q.path.length) { q.h += clamp(wrapA(Math.atan2(me.x - q.x, me.z - q.z) - q.h), -3 * dt, 3 * dt); if (q.t > 6) q.act = 'wave'; } } }); }
}
function deedStep(dt) { if ((deedT -= dt) > 0) return; deedT = .12; deed = findDeed(); }
function useDeed() {
  if (paused || fading || foot.busy || (mode !== 'walk' && !atHome())) return; deed = findDeed(); if (!deed) { if (mode === 'walk') snd.ui('tick'); return; } deed.go(); deedT = 0; if (mode === 'walk' || atHome()) { deed = findDeed(); hudUse(); }
}

/* ---------- signals and marks ---------- */
let smokeT = 0;
function signalStep(dt) { if ((smokeT -= dt) > 0) return; smokeT = .16; for (const t of hunt.trapped) if (!t.done && hyp(t.q.x - me.x, t.q.z - me.z) < 650) { const [x, z] = placeAt(t.q, .8, -1.7); puff('smoke', x, t.q.y + 1.9 + R() * .5, z, (R() - .3) * 1.5, 3.4 + R() * 2, (R() - .5) * 1.5, FLAREV, 2.2 + R() * 2); } }
const FLAREV = new V3(1.5, .32, .05);
function marks(x, at, c) {
  const dot = (X, Z, col, r = 6, edge = '#fff') => { const [a, b] = at(X, Z), l = hyp(a - c, b - c); if (l > c - r) return; x.fillStyle = col; x.strokeStyle = edge; x.lineWidth = 2.5; x.beginPath(); x.arc(a, b, r, 0, TAU); x.stroke(); x.fill(); };
  if (homeObj && ownHere() && homeDist(seer()) > 24) { const [a, b] = at(homeObj.x, homeObj.z), l = hyp(a - c, b - c) || 1, m = Math.min(l, c - 15), X = c + (a - c) / l * m, Y = c + (b - c) / l * m; x.fillStyle = '#ff7a2b'; x.strokeStyle = '#0a1416'; x.lineWidth = 3; x.beginPath(); x.moveTo(X - 12, Y); x.lineTo(X, Y - 11); x.lineTo(X + 12, Y); x.lineTo(X + 8, Y); x.lineTo(X + 8, Y + 9); x.lineTo(X - 8, Y + 9); x.lineTo(X - 8, Y); x.closePath(); x.stroke(); x.fill(); }
  if (me === foot) for (const o of nearObjs) if (o.k === 'cellar' && !o.stuck) { const [a, b] = at(o.x, o.z); if (hyp(a - c, b - c) < c - 10) { x.fillStyle = '#8fd8a0'; x.strokeStyle = '#0a1416'; x.lineWidth = 2.5; x.beginPath(); x.rect(a - 5, b - 5, 10, 10); x.stroke(); x.fill(); } }
  for (const q of folk) if (q.job === 'driver' && q.car.broke) dot(q.x, q.z, '#7fd0ff'); else if (q.job === 'rival' && q.act !== '') dot(q.x, q.z, '#d39a1c', 5);
  if (gnome && hyp(gnome.x - me.x, gnome.z - me.z) < 190) dot(gnome.x, gnome.z, '#ff8fc8', 5);
  if (hunt) for (const t of hunt.trapped) if (!t.done) { const [a, b] = at(t.q.x, t.q.z), l = hyp(a - c, b - c) || 1, m = Math.min(l, c - 14), X = c + (a - c) / l * m, Y = c + (b - c) / l * m, k = sin(time * 6) > 0 ? 1 : .55; x.save(); x.globalAlpha = k; x.fillStyle = '#ff7a2b'; x.strokeStyle = '#fff'; x.lineWidth = 2.5; x.beginPath(); x.rect(X - 9, Y - 9, 18, 18); x.stroke(); x.fill(); x.fillStyle = '#fff'; x.fillRect(X - 2, Y - 6, 4, 12); x.fillRect(X - 6, Y - 2, 12, 4); x.restore(); }
  gearMarks(dot, x, at, c);
  if (seer() !== P) { const [a, b] = at(P.x, P.z), l = hyp(a - c, b - c) || 1, m = Math.min(l, c - 12), S = seer(), qh = S === foot ? foot.yaw : S.h; x.save(); x.translate(c + (a - c) / l * m, c + (b - c) / l * m); x.rotate(qh - P.h); x.fillStyle = P.hp > 0 ? '#ff7a2b' : '#8d9694'; x.strokeStyle = '#fff'; x.lineWidth = 2.5; x.beginPath(); x.rect(-5, -9, 10, 18); x.stroke(); x.fill(); x.restore(); }
}

/* ---------- one-time hints for everything after the first storm ---------- */
const tips = {
  k: '', t: 0,
  T: {
    out: () => [`${touch ? 'Tap Get out' : 'Press E'} to go on foot. Photos from outside pay 25% more.`, 'out'], walk: () => [touch ? 'Left thumb walks. Drag anywhere else to look around.' : 'Walk with WASD, drag to look around. E gets you back in.', touch ? 'stick' : ''],
    duck: () => [touch ? 'Lie down when the wind picks up. It gets less to hold on to.' : 'Press X to lie down. The wind gets less to hold on to.', 'duck'], cellar: () => ['Storm cellar. Stand at the door to take cover.', ''], swap: () => [`${touch ? 'The arrows change' : 'G changes'} what you have in hand.`, 'swap'],
    trap: () => ['A family is stuck in the cellar. Orange smoke marks the door.', ''], drone: () => [touch ? 'Left thumb flies, drag to turn, Up and Down for height. Mind the wind.' : 'WASD flies, drag turns, R and F for height. Mind the wind.', ''], brute: () => ['Anchor drops the armor to the ground. Then the tornado may pass over you.', 'anchor'], video: () => ['Video runs at normal speed and is paid by the second. Hold it steady.', 'vidb'], home: () => [touch ? 'Your home. Look at something and tap the button to use it.' : 'Your home. Look at something and press E to use it.', ''], sights: () => ['No storm? Barns, cows, windmills and sunsets sell too. New subjects pay three times.', 'cam'], sky: () => ['Storms come by themselves. The clock is up here, and pausing shows when the next one is due.', 'dist']
  },
  show(k) { if (tut.on || this.k || save.hints[k] || !this.T[k]) return; const [t, id] = this.T[k](); if (id && $(id).hidden) return; save.hints[k] = 1; this.k = k; this.t = 6.5; this.id = id; $('tip').hidden = false; setT('tip', t); if (id) $(id).classList.add('pulse'); layoutNotes(); },
  stop() { if (!this.k) return; if (this.id) $(this.id).classList.remove('pulse'); this.k = ''; if (!tut.on) $('tip').hidden = true; layoutNotes(); },
  step(dt) {
    if (this.k) { if ((this.t -= dt) < 0 || (this.id && $(this.id).hidden)) this.stop(); return; } if (tut.on) return;
    if (mode !== 'vf' && mode !== 'drone' && !wx.on && wx.gloom < .1) { if (!save.hints.sky) this.show('sky'); else if (hunt.t > 40) this.show('sights'); }
    if (mode === 'drive') { if (!$('out').hidden && hunt.t > 6) this.show('out'); else if (carC.id === 'brute' && dT() < 320 && tor.g > .8) this.show('brute'); }
    else if (mode === 'walk' && !foot.shel) { if (nearObjs.some(o => o.k === 'cellar' && hyp(o.x - foot.x, o.z - foot.z) < 26)) this.show('cellar'); if (!$('swap').hidden && hunt.walked > 25) this.show('swap'); }
  }
};
