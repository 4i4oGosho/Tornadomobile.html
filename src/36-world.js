/* ==================== 36 the open world: one clock, one sky, storms that come and go by themselves, money ==================== */
const HOUR = 90;                                                       // seconds that an hour of the game takes
MOODS.day = { name: 'Day', sun: [0, 1, 0], sunC: [2.65, 2.35, 1.85], ambU: [.40, .50, .62], ambD: [.22, .20, .15], hzC: [.50, .62, .72], hzW: [.86, .88, .80], zen: [.20, .42, .74], cloA: [.40, .46, .53], cloB: [.98, 1, 1.02], core: [.3, .34, .38], exp: .84, night: 0, lamps: 0 };
MOODS.late = { name: 'Late sun', sun: [0, 1, 0], sunC: [2.6, 1.62, .84], ambU: [.32, .35, .42], ambD: [.17, .14, .10], hzC: [.38, .42, .46], hzW: [1.35, .82, .40], zen: [.24, .38, .58], cloA: [.26, .25, .28], cloB: [1.0, .84, .68], core: [.2, .2, .22], exp: .93, night: 0, lamps: .1 };
const SKYK = [[0, 'night'], [4.6, 'night'], [6.3, 'morning'], [9.4, 'day'], [15.2, 'day'], [17.6, 'late'], [19.7, 'evening'], [21.3, 'night'], [24, 'night']];
const MIXC = { sunC: 'uSunC', ambU: 'uAmbU', ambD: 'uAmbD', hzC: 'uHzC', hzW: 'uHzW', zen: 'uZen', cloA: 'uCloA', cloB: 'uCloB', core: 'uCoreC' };
/* on: a storm is out there. gloom: how much of the sky it owns, 0 to 1 */
const wx = { on: false, gloom: 0, card: null, far: 0, sun: 0 };
let dusk = 0, lampsK = 0, dayShots = {};                            // darkness 0..1, head lamps 0..1, subjects sold today
const OPEN = 5.4, CLOSE = 20.6;                                        // sunrise and sunset
const fmtClock = h => { h = ((h % 24) + 24) % 24; const a = Math.floor(h), m = String(Math.floor((h - a) * 60)).padStart(2, '0'); return metric() ? `${a}:${m}` : `${a % 12 || 12}:${m} ${a < 12 ? 'AM' : 'PM'}`; };

/* the light of this minute: two moods of the day, and over them the mood of the storm */
function applySky() {
  const h = save.clock; let i = 0; while (i < SKYK.length - 2 && SKYK[i + 1][0] <= h) i++; const k = smooth(SKYK[i][0], SKYK[i + 1][0], h), A = MOODS[SKYK[i][1]], B = MOODS[SKYK[i + 1][1]], nt = clamp(smooth(19.9, 21.5, h) + 1 - smooth(4.8, 6.2, h), 0, 1), g = wx.card ? smooth(0, 1, wx.gloom) : 0, S = g > 0 ? MOODS[wx.card.mood] || MOODS.golden : A, Nn = MOODS.night, day = h > OPEN && h < CLOSE;
  const mix = (a, b, s, n) => lerp(lerp(a, b, k), lerp(s, n, nt), g), low = smooth(0, .45, Math.min(abs(h - OPEN), abs(h - CLOSE)));   // sun and moon change places while both are dark
  for (const q in MIXC) { const f = q === 'sunC' ? low : 1; U[MIXC[q]].value.set(mix(A[q][0], B[q][0], S[q][0], Nn[q][0]) * f, mix(A[q][1], B[q][1], S[q][1], Nn[q][1]) * f, mix(A[q][2], B[q][2], S[q][2], Nn[q][2]) * f); }
  U.uFair.value = 1 - g; U.uExp.value = mix(A.exp, B.exp, S.exp, Nn.exp); const n = U.uNight.value = mix(A.night, B.night, S.night, Nn.night); lampsK = mix(A.lamps, B.lamps, S.lamps, Nn.lamps); dusk = clamp(Math.max(n, lampsK), 0, 1); moodKey = nt > .55 ? 'night' : g > .5 ? wx.card.mood : 'day';
  const d = U.uSunD.value; if (day) { const a = (h - OPEN) / (CLOSE - OPEN) * Math.PI, y = Math.max(.05, sin(a) * .82); d.set(-cos(a) * .9, lerp(y, Math.min(y, .34), g), .5); } else d.set(.45, .42, .79);
  /* a storm is lit from the side: with the sun behind it the funnel would drown in the glare. The sun moves while the clouds close */
  if (day && g > 0) { const a = Math.atan2(d.x, d.z), n = hyp(d.x, d.z), t = a + wrapA(wx.sun - a) * g; d.x = sin(t) * n; d.z = cos(t) * n; }
  d.normalize(); const l = hyp(d.x, d.z) || 1; U.uSunH.value.set(d.x / l, d.z / l);
  objMat.uniforms.uEm.value[1] = lerp(.2, EM[1], clamp(lampsK * 1.4, 0, 1));
}

/* ---------- the clock ---------- */
/* the next storm of today, or the first one of tomorrow. in: hours until then */
function nextUp() { for (const c of forecast()) if (c.i > save.done) return { c, h: c.h, in: c.h - save.clock, today: true }; const c = forecast(save.day + 1)[0]; return { c, h: c.h, in: 24 - save.clock + c.h, today: false }; }
function newDay() { mailBack(); save.day++; save.done = -1; save.rest = 0; dayShots = {}; store(); }
/* storms that would have come while nobody was looking are gone */
function passed() { for (const c of forecast()) if (c.i > save.done && c.h < save.clock - .02) save.done = c.i; }
function addHours(n) { save.clock += n; if (save.clock >= 24) { save.clock -= 24; newDay(); } passed(); }
let bedT = 0;
function clockStep(dt) {
  const n = nextUp(); if (tut.on && !wx.on && n.today) { if (mode !== 'drive' && save.clock > n.h - .5) return; if (mode === 'drive' && n.in > .1) dt *= 7; }   // the first storm waits for whoever is still looking for the door
  save.clock += dt / HOUR; if (save.clock >= 24) { save.clock -= 24; newDay(); }
  if (!wx.on && n.today && save.clock >= n.h && !fading && !me.fly) { stormComes(n.c, tut.on); return; }
  if (!wx.on && !n.today && mode !== 'vf' && (bedT -= dt) < 0) { bedT = 150; if (save.clock > 21.5 || save.clock < 4) toast(pick(['Quiet night. Your bed is calling', 'No more storms today. Sleep brings the next ones'])); }
}

/* ---------- storms ---------- */
function stormComes(card, first) {
  const o = hunt; if (first) card = { ...card, kind: 'cone', ef: 2.4, hail: false, night: false, wrapped: false, mood: 'golden', bow: false, seed: 5 }; hunt = newHunt(card); if (o) for (const k of ['km', 'walked', 'chats', 't']) hunt[k] = o[k];
  if (Number.isInteger(card.i)) save.done = Math.max(save.done, card.i); if (card.kind === 'spout' && me.x + warpU(me.z) > 450) card = { ...card, kind: 'rope' }; hunt.card = card; clearProbes(); if (dr.out) { hunt.drones = Math.max(0, hunt.drones - 1); rockets.length = balloons.length = tripods.length = masts.length = 0; } else clearGear();
  Object.assign(wx, { on: true, card, far: 0 }); newStorm(card, first); { const b = bearing(), s = U.uSunH.value, a = Math.atan2(s.x, s.y); wx.sun = b + (wrapA(a - b) < 0 ? -1.2 : 1.2); } makeEcho(); people(card, first); nextL = 7; hudNums(); if (mode === 'drive' || mode === 'walk') hudProbes(); snd.sirens(dT()); layoutNotes(); if (atHome()) { say(pick(['The siren in town is singing. It only knows one song.', 'That is the storm siren. Your camera is by the door.', 'The windows are humming. Something is coming.']), 3, 'SIREN'); snapT = 1; }
  if (!first) { toast(`Storm forming, ${fmtDist(Math.round(dT() / 50) * 50)} ${compass(tor.x - me.x, tor.z - me.z)}`); doris(card.night ? 'startN' : card.wrapped ? 'startW' : 'start', 2); }
}
/* the tornado waits far outside the map */
function parkTor() { Object.assign(tor, { x: me.x + 9000, z: me.z + 9000, vx: 0, vz: 0, ef: 0, max: 0, g: 0, r: 8, rope: 0, wall: 0, t: 99, born: 5, life: 1e9, kind: 'cone', said: {}, core: null }); shapeStorm(0); U.uCore.value.w = 0; }
function calmStep(dt) {
  if (tor.wall > .02) { tor.wall = damp(tor.wall, 0, .35, dt); U.uWall.value = tor.wall; U.uCore.value.w *= Math.exp(-dt * .4); if (tor.wall <= .02) parkTor(); } else if (dT() < 4000) parkTor();
  rainNow = damp(rainNow, 0, .35, dt); hailNow = damp(hailNow, 0, 2, dt); wetNow = damp(wetNow, region.wet * .25, .015, dt); U.uRain.value = rainNow > .004 ? rainNow : 0; U.uHail.value = hailNow > .02 ? hailNow : 0; U.uWet.value = wetNow; U.uBow.value = damp(U.uBow.value, 0, .06, dt); const w = U.uWind.value, a = .6 + sin(time * .07) * .7; w.set(sin(a), cos(a), damp(w.z, .32, .4, dt), 0);
  if (mode !== 'home') sweep(dt);
}
/* the storm is over; the day goes on */
function stormOver() {
  if (!wx.card) return;
  const h = hunt, c = wx.card, n = h.shots.length, best = h.shots.filter(s => s.kind !== 'sight').sort((a, b) => b.v - a.v), got = Math.round(h.earn); wx.on = false; tor.g = 0; tor.ef = 0; tor.vx = tor.vz = 0; shapeStorm(0); fileShots();
  save.stats.hunts++; save.best = Math.max(save.best, got); if (n || got) { result = { kind: 'ok', ok: true, got, best, card: c, hunt: h, day: save.day, hp: Math.max(0, Math.round(P.hp)), fresh: true }; result.head = headline(result); save.news = { h: result.head[0], s: result.head[1], d: save.day, k: c.kind, e: Math.min(5, Math.round(c.ef)), m: got, p: c.place, ok: true }; }
  if (best.length >= 10) award('jobs3'); h.film = Math.max(h.film, h.filmMax); if (result && result.hunt === h) setTimeout(() => { try { result.img = frontPage(result); } catch (e) { /* then without a picture */ } }, 900); store(); hudNums(); layoutNotes(); toast(n ? `Storm over. ${n} ${n === 1 ? 'photo' : 'photos'}, ${cash(got)}` : 'Storm over', n ? 'good' : '');
}
function worldStep(dt) {
  clockStep(dt); wx.gloom += clamp((wx.on ? 1 : 0) - wx.gloom, -dt / 24, dt / 15);
  if (wx.on) { stormStep(dt); if (wx.on) { wx.far = dT() > 1500 ? wx.far + dt : 0; if (tor.t - tor.born > tor.life + 18 || wx.far > 12) stormOver(); } } else calmStep(dt);
  applySky();
}

/* ---------- money: every photo is paid the moment it is taken ---------- */
function gainRep(n) {
  const a = rankOf(save.rep); save.rep += Math.max(0, Math.round(n)); const b = rankOf(save.rep); if (b <= a) return; toast(`New rank: ${RANKS[b][1]}`, 'award'); snd.award(); if (b >= RANKS.length - 1) award('rank5');
  const L = Object.keys(UNLOCK).filter(k => UNLOCK[k] > a && UNLOCK[k] <= b); if (L.length) toast(`The road to ${REGIONS[L[0]].name} is open`, 'award');
}
function pay(v) { v = Math.round(v); if (!v) return; save.money += v; hunt.earn += v; save.stats.earned += v; gainRep(v * .34); if (wx.on) { if (hunt.earn >= 1000) award('k1000'); if (hunt.card.night && hunt.earn >= 500) award('night'); } hudNums(); }
/* called every two seconds, because a phone may end the page without a word */
function bank() { if (mode === 'menu') return; fileShots(); store(); }

/* ---------- when it goes wrong ---------- */
/* the vehicle is finished: you climb out and decide what to do about it */
function breakdown(src) {
  if (P.dead) return; save.stats.wrecks++; if (mode === 'vf') vfOff(); if (mode !== 'drive') { wrecked(); return; } P.hp = 1; P.vx = P.vz = P.v = 0; P.air = false; const ok = climbDown(); P.hp = 0; P.dead = true; if (!ok) return; hurtO = .5; hurtT = .5;
  for (let i = 0; i < 9; i++) puff('smoke', P.x, P.y + 1.4, P.z, (R() - .5) * 3, 2, (R() - .5) * 3, SMOKEV, 2.2); foot.safe = 3; toast(src === 'land' ? 'That was the landing. The truck is finished' : 'The truck gave up'); hudNums(); doris('wrecked', 3);
}
const mechanicCost = () => Math.min(save.money, Math.round((60 + 12 * rankOf(save.rep) * 1.5) / 5) * 5);
function callMechanic() {
  const c = mechanicCost(); if (fading) return; timeLapse(save.clock + .5 < 24 ? save.clock + .5 : save.clock, 1.6, () => { save.money -= c; P.hp = 80; P.dead = false; P.vx = P.vz = P.v = 0; if (height(P.x, P.z) < -.4) roadside(P); passed(); store(); hudMode(); snd.buy(); toast(c ? `Fixed on the spot, ${cash(c)}` : 'Fixed for free. You owe him a photo', 'good'); });
}
/* knocked out or carried away: the day is not over, but some of it is missing */
const OUTCOLD = { foot: ['Patched up', 'The doctor used the word “again.”'], gone: ['Carried away', 'A farmer found you in a haystack two counties over. The haystack is fine.'] };
function blackout(kind) {
  if (fading || mode === 'home') return; if (kind === 'gone') award('swept'); foot.safe = 9; const bill = Math.min(Math.round(save.money * .2 / 5) * 5, 60 + rankOf(save.rep) * 60); snd.end(false); buzz([80, 60, 160]);
  fade(() => {
    if (wx.on) stormOver(); save.money -= bill; const late = save.clock > 19 || save.clock < 5; if (late) morning(); else addHours(3); const own = save.homes.includes(yardOf); enterWorld(yardOf); if (own) goInside(save.home, true); store();
    const [t, s] = OUTCOLD[kind]; nightCard = null; sheet('dream', `<h2>${t}</h2><p class="lead">${s} It is ${fmtClock(save.clock)}, day ${save.day}${own ? ', and somebody put you in your own bed' : ', and somebody left you next to your truck'}.</p><p class="lead">${bill ? `The bill: <b>${cash(bill)}</b>. ` : 'You had no money, so the bill was a stern look. '}Your truck is back and in one piece.</p><div class="acts"><button class="cta" data-a="wake">Get up</button></div>`);
  }, 900);
}

/* ---------- moving about ---------- */
/* next to the road, on the shoulder */
function roadside(q, v = q.z + warpV(q.x)) { const u = Math.round((q.x + warpU(q.z)) / 400) * 400, m = ((v % 200) + 200) % 200, s = m < 30 ? v + 32 - m : m > 170 ? v + 168 - m : v, [x, z] = unwarp((region.coast ? Math.max(0, u) : u) - 4.9, s); Object.assign(q, { x, z, y: height(x, z), h: roadHeadingZ(z) }); }
const calmNow = () => !wx.on || dT() > 700 || tor.t - tor.born > tor.life + 8, homeDist = (q = me) => homeObj ? hyp(q.x - homeObj.x, q.z - homeObj.z) : 1e9, ownHere = () => save.homes.includes(yardOf);
/* a new world, or the first one: your house, your vehicle, your dog. Without a house here you arrive at the side of the road */
function enterWorld(k = save.at) {
  if (!HOMES[k]) k = 'prairie'; const H = HOMES[k]; unfade(); roomOff(); closeSheet(); if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); tut.stop(); tips.stop(); hush(); release(); staged = ''; paused = false; toastQ = []; toastHold = false; $('toasts').textContent = ''; $('print').classList.remove('in');
  clearDebris(); clearProbes(); clearTraffic(); clearGear(); for (const b of bolts) { b.t = 0; b.m.visible = false; } yardOf = save.at = k; const own = ownHere(); if (own) save.home = k; Object.assign(wx, { on: false, gloom: 0, card: null, far: 0 }); resetWorld(H.seed, H.region); resetFoot(); newDayHunt(); me = foot; mode = 'walk'; homeObj = homeAt(k); const o = homeObj; shutDoors(); hangFront();
  I.anchor = false; shake = hurtT = skid = sus = susV = farT = flash = power = look = 0; nextL = 9; lockLook = false; lens = 1; mm = 18; rainNow = hailNow = 0; wetNow = region.wet * .25; U.uRain.value = U.uHail.value = U.uBow.value = U.uFl.value = 0; U.uWet.value = wetNow; U.uWind.value.set(.7, .7, .32, 0); hornT = carT = 0; hudHp = ''; radT = 0;
  for (let r = 0; r < 13; r += .4) for (let a = 0; a < TAU; a += .4 / (r + .4)) { const [x, z] = placeAt(o, cos(a) * r * 1.25, 8 + sin(a) * r * .9); stampMap(tramp, U.tM.value, x, z, .5, .72); }
  Object.assign(P, { vx: 0, vz: 0, v: 0, lat: 0, hp: 100, fly: 0, thrown: 0, vy: 0, gvy: 0, air: false, airT: 0, st: 0, pit: 0, rol: 0, anchor: 0, wind: 0, safe: 0, dead: false, surf: 1 });
  if (own) { const [px, pz] = placeAt(o, H.truck[0], H.truck[1]); Object.assign(P, { x: px, z: pz, y: height(px, pz), h: o.a + H.truck[2] }); } else { P.x = 0; P.z = 0; roadside(P, H.at[2] - 34); }
  buildTruck(); if (own) { const [x, z] = placeAt(o, H.start[0], H.start[1]); Object.assign(foot, { x, z, y: height(x, z), h: o.a + Math.PI + H.start[2], yaw: o.a + Math.PI + H.start[2], tilt: .03 }); const [dx, dz] = placeAt(o, H.start[0] + 1.7, H.start[1] - 4.2); Object.assign(dog, { x: dx, z: dz, y: height(dx, dz), h: o.a, v: 0, idle: 2, sit: 1, lie: 0, wag: 1, pet: 0, zoom: 0, nap: null, want: false, at: 'out', gap: 0, fast: 0 }); }
  else { const [x, z] = placeAt(P, -carC.wheel.x - 1.3, .4); Object.assign(foot, { x, z, y: height(x, z), h: P.h, yaw: P.h, tilt: .03 }); }
  parkTor(); applySky(); world(foot.x, foot.z, true); if (own) { ready(k); ready('bath'); useKit(k); } layGravel(o); pose(1); porchLight(); deedT = 0; deed = null; camFirst = true; view = 'chase'; hudMode(); snd.calm(); snd.pause(false); last = performance.now();
}
/* what is in the bag while the sky is clear */
function newDayHunt() { hunt = newHunt({ i: -1, region: yardOf, place: REGIONS[yardOf].name, kind: 'cone', ef: 1, mood: 'golden', pay: 1, seed: 1 }); hunt.calm = true; }
/* the big button of the menu: you wake up at home */
function startGame() {
  if (save.clock > 21 || save.clock < 5) morning(); passed(); const n = nextUp(); if (n.today && n.in > 1.2) save.clock = n.h - 1.2;   // some time went by while you were away
  enterWorld(save.at); if (ownHere()) goInside(save.home, true); if (!save.tut) tut.start(); else tips.show(mode === 'home' ? 'home' : 'walk'); store();
}
function travel(k) {
  if (!HOMES[k] || k === yardOf || UNLOCK[HOMES[k].region] > rankOf(save.rep)) return false; if (!calmNow()) { toast('Not with a storm this close'); return false; }
  closeSheet(); paused = false; snd.pause(false); dissolve(() => { if (wx.on) stormOver(); addHours(4); enterWorld(k); store(); toast(`${REGIONS[k].name}, ${fmtClock(save.clock)}`, 'good'); }, 1100); return true;
}
/* back to the own front yard without the drive */
function driveHome() {
  if (!ownHere() || !calmNow() || P.hp <= 0) return; closeSheet(); paused = false; snd.pause(false); if (mode === 'drone') droneOff();
  dissolve(() => { if (wx.on) stormOver(); addHours(.4); const o = homeObj, H = HOMES[yardOf], [px, pz] = placeAt(o, H.truck[0], H.truck[1]), [x, z] = placeAt(o, H.start[0], H.start[1]); Object.assign(P, { x: px, z: pz, y: height(px, pz), h: o.a + H.truck[2], vx: 0, vz: 0, v: 0, lat: 0, air: false, anchor: 0 }); I.anchor = false; resetFoot(); dr.out = dr.back = false; me = foot; mode = 'walk'; Object.assign(foot, { x, z, y: height(x, z), h: o.a + Math.PI, yaw: o.a + Math.PI, tilt: .03 }); shutDoors(); Object.assign(dog, { x: x + 1, z: z + 1, y: height(x + 1, z + 1), wag: 1, at: 'out', gap: 0, nap: null, fast: 0, job: null }); world(x, z, true); pose(1); camFirst = true; hudMode(); }, 900);
}
/* a new morning: day, clock, and everything the tornado took is standing again */
function morning() { if (save.clock >= 5) newDay(); else { save.done = -1; dayShots = {}; } save.clock = 7.3; }
function rebuild() { const H = HOMES[yardOf]; resetWorld(H.seed, H.region); folk.length = ruins.length = stones.length = 0; gnome = null; const S = mode === 'home' ? foot : me; world(S.x, S.z, true); }
/* sit it out: the clock jumps to shortly before the next storm */
function waitStorm() {
  if (wx.on || fading) return; const n = nextUp(); if (!n.today) { toast('No more storms today. Sleep first'); return; }
  timeLapse(Math.max(save.clock, n.h - .06), 3.2, () => { wx.gloom = 0; applySky(); if (mode === 'home') { snapWindows(); roomLight(); } camFirst = true; hudMode(); say(pick(['You sat. The sky did the work.', 'Time flies. So will everything else in a minute.', 'You waited. It is the main part of the job.']), 3); });
}

/* ---------- the yard ---------- */
let smokeH = 0, dogHome = false;
function yardStep(dt) {
  if (!homeObj || homeDist() > 260) { dogHome = false; return; } dogHome = ownHere();
  if (dogHome) { const H = HOMES[yardOf], [sx, sz] = placeAt(homeObj, H.start[0], H.start[1] - 3), near = me === foot && hyp(foot.x - sx, foot.z - sz) < 48 && !foot.fly, to = near ? upstairs(foot.y) : null; if (dog.at !== 'out') dogHome = true; else { if (to) { dog.nap = to; dog.fast = 1; } else if (!dog.job) { dog.nap = null; dog.fast = 0; } dogStep(dt, to ? { x: to[0], z: to[1], v: 1 } : near ? foot : { x: sx, z: sz, v: 0 }, false, onLawn); } }
  if (me === foot && mode !== 'drone') porchLight(); if (yardOf === 'prairie' && ownHere() && (smokeH -= dt) < 0) { smokeH = .22; const [x, z] = placeAt(homeObj, 2.6, -1.4); puff('smoke', x, homeObj.y + 9.9, z, .5 + R() * .3, 1.1 + R() * .5, .4, WHITEV, .8 + R() * .5); }
}
/* things to do outside your own front door. offer and far come from findDeed() */
function yardDeeds(offer, far) {
  const o = homeObj; if (!o || far(o.x, o.z) > 70) return; const D = DOORS[o.k], H = HOMES[yardOf], [dx, dz] = placeAt(o, D[0], D[1]);
  if (!ownHere()) { offer(far(dx, dz), 3, 2, `Buy it, ${cash(H.price)}`, () => { if (save.money < H.price) { toast(`${H.name}: you need ${cash(H.price - save.money)} more`); snd.ui('down'); } else buyHome(yardOf); }); return; }
  if (dogHome && dog.at === 'out' && dog.pet <= 0 && !dog.zoom) offer(far(dog.x, dog.z), 1.45, .3, 'Pet Doppler', () => { face(dog.x, dog.z); petDog(); });
  for (const q of nearObjs) if (q.of === 'home' && q.k === 'mailbox') offer(far(q.x, q.z), 1.7, .4, 'Check the mail', () => { face(q.x, q.z); snd.hit(700, .1, .3); if (result && result.fresh) { result.fresh = false; openPaper(); } else if (mailDay === save.day) say('Empty. You were here a minute ago.', 3, 'MAIL'); else { mailDay = save.day; say(MAIL[save.day % MAIL.length], 3, 'MAIL'); } });
  save.gnomes.forEach((g, i) => { const [x, z] = gnomeSpot(i); offer(far(x, z), 1.05, 0, 'Say hello', () => { face(x, z); say(HI[g % HI.length], 3, GNOMEN[g].toUpperCase()); }); });
  /* the front of the truck, parked at home: everything for the truck */
  if (!P.fly && homeDist(P) < 40 && nearCar(1.9)) { const ahead = (foot.x - P.x) * sin(P.h) + (foot.z - P.z) * cos(P.h) > carC.len * .55; if (P.hp < 97) offer(0, 1, ahead || P.hp <= 0 ? 3 : .5, 'Fix the truck', () => { face(P.x, P.z); work('Fixing…', 2.6, 'work', () => { if (P.hp < 10) award('scrape'); P.hp = 100; P.dead = false; hudNums(); toast('The truck is as good as used', 'good'); snd.buy(); }, true); }); else if (ahead && calmNow()) offer(0, 1, 2.5, 'Garage', openShop); }
}
function openShop() { paused = true; release(); snd.pause(true); openGarage(); }
function buyHome(k) { const H = HOMES[k]; if (save.homes.includes(k) || save.money < H.price || UNLOCK[H.region] > rankOf(save.rep)) return false; save.money -= H.price; save.homes.push(k); snd.buy(); buzz([20, 40, 60]); if (save.homes.length >= 3) award('landlord'); store(); hudNums(); toast(`The ${H.name} is yours`, 'good'); if (k === yardOf) { save.home = k; const [x, z] = placeAt(homeObj, H.start[0], H.start[1] - 3); Object.assign(dog, { x, z, y: height(x, z), h: homeObj.a, v: 0, wag: 1, idle: 0, nap: null, zoom: 0, at: 'out', gap: 0, fast: 0, job: null }); dogHome = true; } return true; }

/* ---------- pause: the way to everything that is not a storm ---------- */
function openPause() {
  const n = nextUp(), home = mode === 'home', calm_ = calmNow(), far = homeDist() > 90, B = (a, t, c = 'btn') => `<button class="${c}" data-a="${a}">${t}</button>`;
  const sky = wx.on ? tor.g > .2 ? `EF${efN()} ${fmtDist(Math.round(dT() / 10) * 10)} away. It is waiting politely.` : tor.t < tor.born ? 'Something is forming out there.' : 'The storm is falling apart.' : n.today ? `Clear sky. The next storm is due around ${fmtClock(Math.round(n.h * 2) / 2)}.` : 'No more storms today.';
  sheet('pause', `<h2>${home ? 'Home sweet home' : 'Paused'}</h2><p class="lead">${REGIONS[yardOf].name}, day ${save.day}, ${fmtClock(save.clock)}. ${sky} You have ${cash(save.money)}.</p><div class="acts two">${B('cont', home ? 'Stay a while' : 'Back to it', 'cta')}${!wx.on && n.today ? B('waits', 'Wait for the storm') : ''}${!home && ownHere() && far && calm_ && P.hp > 0 ? B('home', 'Drive home') : ''}${!home && calm_ && !wx.on && P.hp > 0 ? B('nap', `Sleep in the ${carC.camper ? 'camper' : 'truck'}`) : ''}${B('roads', 'Travel')}${B('album', 'Album')}${B('help', 'How to play')}${B('settings', 'Settings')}${B('menu', 'Main menu', 'btn plain')}</div>`);
}
function openTravel() {
  const rk = rankOf(save.rep); sheet('travel', `${head('Travel')}<p class="lead">Three regions, one truck. The drive takes four hours, and you do not have to watch it.</p>${Object.entries(HOMES).map(([k, H]) => { const here = k === yardOf, shut = UNLOCK[H.region] > rk, own = save.homes.includes(k); return `<div class="item"><h3>${REGIONS[k].name}</h3><button class="buy own" data-a="go" data-v="${k}" ${here || shut ? 'disabled' : ''}>${here ? 'You are here' : shut ? 'Closed' : 'Drive there'}</button><p>${{ prairie: 'Fields, farms and every kind of tornado with a hat.', desert: 'Red rock, dust and thin landspouts.', coast: 'Palms, a lighthouse, and spouts over the water.' }[k]} ${own ? `You own the ${H.name}.` : shut ? `Opens at the rank of ${RANKS[UNLOCK[H.region]][1]}.` : `The ${H.name} there is for sale.`}</p></div>`; }).join('')}`);
}
/* yesterday's storm in the Daily Downdraft */
let headlineText = '';
function openPaper() {
  if (!result) return; const r = result; let img = r.img || ''; if (!img) try { img = frontPage(r); } catch (e) { img = ''; }
  if (!paused) { paused = true; release(); snd.pause(true); } sheet('paper', `${head('The mail')}<div class="res"><div><p class="lead">${esc(r.head[0])}. ${esc(r.head[1])}</p>${r.best.length ? `<div class="grid" style="margin-top:16px;grid-template-columns:repeat(3,minmax(0,1fr))">${r.best.slice(0, 3).map((s, i) => `<button class="ph" data-a="shot" data-i="${i}"><img alt="Photo sold for ${cash(s.v)}" src="${s.u}"><b class="num">${cash(s.v)}</b></button>`).join('')}</div>` : ''}<div class="acts"><button class="cta" data-a="cont">Fold it up</button></div></div><div>${img ? `<img id="paper" alt="Front page: ${esc(headlineText)}" src="${img}"><p class="hint">${touch ? 'Press and hold' : 'Right-click'} the front page to save it.</p>` : ''}</div></div>`);
}

/* straight into a storm, already behind the wheel: for tests and bots */
function play(card, first) {
  const c = card && card.region ? card : { ...forecast()[0], ...card }; if (HOMES[c.region]) save.at = c.region; enterWorld(save.at); save.clock = c.night ? 23 : c.mood === 'violet' ? 19 : 13.8; const [x, z] = unwarp(-2.4, 60); Object.assign(P, { x, z, y: height(x, z), h: roadHeadingZ(z), surf: 2 }); me = P; mode = 'drive'; world(x, z, true); pose(1); first = first === undefined ? !save.tut : first; I.anchor = false; if (first) tut.start(); stormComes(c, first); tor.born = first ? 9 : 11 + R() * 7; wx.gloom = 1; applySky(); if (first) tut.go('gas'); hudMode(); camFirst = true;
}
