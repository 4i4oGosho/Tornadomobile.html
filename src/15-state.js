/* ==================== 15 game state: hunts, forecast, contracts, ranks ==================== */
let mode = 'menu', time = 0, paused = false, hunt = null;             // mode: menu, drive, walk, drone, vf (viewfinder), end, yard (outside your house), home (inside)
/* P: the player's vehicle. h: heading (0 = +z), v: forward speed, fly: seconds in the air after being lifted */
const P = { x: 0, y: 0, z: 0, h: 0, vx: 0, vz: 0, v: 0, hp: 100, fly: 0, vy: 0, air: false, surf: 2, st: 0, pit: 0, rol: 0, anchor: 0, spin: 0 };
const tor = { x: -90, z: 300, h: 0, ef: 3, max: 3, t: 0, born: 12, life: 170, g: 1, r: 20, rope: 0, kind: 'cone', ph: 0, vx: 0, vz: 0, wall: 1 };
const I = { st: 0, gas: 0, brk: 0, mx: 0, my: 0, up: 0, key: {} };    // input: wheel and pedals, or the stick of whoever walks or flies
/* foot: the player's own body. yaw, tilt: where the camera looks. low: lying flat, shel: the cellar they sit in, busy: work that takes a moment */
const foot = { x: 0, y: 0, z: 0, h: 0, vx: 0, vz: 0, v: 0, yaw: 0, tilt: .05, ph: 0, hp: 100, fly: 0, low: 0, down: false, shel: null, busy: null, wind: 0, hitT: 0, slow: 1, safe: 0, lock: 0, spin: 0, peek: 0, dragT: -9, autoUp: false, pose: '' };
const dr = { x: 0, y: 0, z: 0, h: 0, vx: 0, vy: 0, vz: 0, tilt: 0, bat: 0, out: false };   // the drone
let me = P;                                                            // the body the player is in: the vehicle, or their own feet
const inHunt = () => mode === 'drive' || mode === 'walk' || mode === 'drone' || mode === 'vf';
const seer = () => mode === 'drone' || (mode === 'vf' && vfFrom === 'drone') ? dr : me;                                       // whatever holds the camera
const dT = (q = me) => hyp(tor.x - q.x, tor.z - q.z), bearing = (q = me) => Math.atan2(tor.x - q.x, tor.z - q.z);

/* ---------- ranks ---------- */
const RANKS = [[0, 'Weekend Chaser'], [350, 'Local Nuisance'], [1000, 'Storm Chaser'], [2200, 'Field Veteran'], [4200, 'Storm Whisperer'], [8000, 'Living Legend']];
const rankOf = rep => { let i = 0; while (i < RANKS.length - 1 && rep >= RANKS[i + 1][0]) i++; return i; };
const UNLOCK = { prairie: 0, desert: 1, coast: 2 };                   // rank that opens each region
const RINFO = {
  prairie: { places: ['Flatville', 'Barley Junction', 'Two Silos', 'Lower Nowhere', 'Fort Level', 'Mild Creek', 'Beige County', 'Upper Nowhere', 'Plain Plains'], moods: ['golden', 'teal', 'golden', 'violet'], kinds: ['cone', 'rope', 'pipe', 'wedge', 'multi'] },
  desert: { places: ['Dust Creek', 'Dry Gulch', 'Last Water', 'Cactus Flats', 'Rattler Junction', 'Mirage', 'Hotter Springs', 'Tumbleweed'], moods: ['dust', 'golden', 'dust', 'violet'], kinds: ['land', 'rope', 'cone', 'pipe'] },
  coast: { places: ['Port Gale', 'Pelican Point', 'Driftwood Bay', 'Low Tide', 'Barnacle Beach', 'Cape Maybe', 'Lost Anchor', 'Salt Marsh'], moods: ['sea', 'teal', 'sea', 'violet'], kinds: ['spout', 'cone', 'rope', 'wedge'] }
};
/* EF range of each kind, ground radius factor, forward speed, bonus because small ones pay less on their own */
const KSIM = { rope: [0, 2.6, .55, 1.15, .35], land: [0, 2.6, .62, .8, .35], spout: [0, 2.7, .58, .9, .3], cone: [1, 4.2, 1, 1, 0], pipe: [2, 4.6, .85, 1.1, .05], multi: [2.4, 5, 1.3, 1, .05], wedge: [2.9, 5, 1.6, .85, 0] };

/* three storms to choose from; they depend only on the day, so leaving the page does not change them */
function forecast(day = save.day, rep = save.rep) {
  const rk = rankOf(rep), regs = Object.keys(UNLOCK).filter(k => UNLOCK[k] <= rk), r = rngOf(day * 7919 + 13), cards = [], used = [];
  for (let i = 0; i < 3; i++) {
    const region = i === 1 ? regs[regs.length - 1] : regs[r() * regs.length | 0], Q = RINFO[region];
    let ef = clamp(1.7 + rk * .5 + i * .65 + r() * .5, 1, 5);
    const fits = Q.kinds.filter(k => KSIM[k][0] <= ef), fresh = fits.filter(k => !used.includes(k)), kind = pick2(r, fresh.length ? fresh : fits); used.push(kind);
    ef = Math.min(ef, KSIM[kind][1]);
    const night = rk > 0 && r() < .12 + i * .12, hail = r() < .22 + i * .16, wrapped = rk > 1 && i > 0 && r() < .28;
    let place = pick2(r, Q.places); while (cards.some(c => c.place === place)) place = pick2(r, Q.places);
    const pay = Math.round((1 + i * .1 + KSIM[kind][4] + (night ? .3 : 0) + (hail ? .1 : 0) + (wrapped ? .2 : 0)) * 20) / 20;
    cards.push({ i, region, place, kind, ef, mood: night ? 'night' : pick2(r, Q.moods), night, hail, wrapped, bow: !night && r() < .4, pay, risk: clamp(Math.round(ef * .8 + (night ? 1 : 0) + (wrapped ? 1 : 0) + (hail ? .5 : 0)), 1, 5), seed: day * 31 + i * 7 + 3 });
  }
  return cards;
}
const efRange = c => { const a = Math.max(0, Math.floor(c.ef - .8)), b = Math.min(5, Math.round(c.ef)); return a === b ? 'EF' + a : `EF${a}–${b}`; };

/* ---------- contracts ----------
   shot(s): checked on every photo; tick(dt): progress 0..1 while driving; done(): checked when the hunt ends */
const JOBS = {
  near:   { t: () => `Photo from closer than ${fmtDist(200)}`, b: 110, shot: s => s.d < 200 },
  close:  { t: () => `Photo from closer than ${fmtDist(120)}`, b: 190, min: 1, shot: s => s.d < 120 },
  bolt:   { t: () => 'Tornado and lightning in one frame', b: 160, shot: s => s.bolt },
  debris: { t: () => 'Photo with flying debris', b: 110, shot: s => s.debris },
  long:   { t: () => `At 50 mm or longer, closer than ${fmtDist(260)}`, b: 120, shot: s => s.mm >= 49.5 && s.d < 260 },
  touch:  { t: () => 'Show where the funnel meets the ground', b: 70, shot: s => s.touch },
  scale:  { t: () => 'Put something in front of it, for scale', b: 130, shot: s => s.fg },
  sides:  { t: () => 'Sell photos from three different sides', b: 160, shot: () => { const a = hunt.sides; return a.length >= 3; } },
  live:   { t: () => 'Go live: hold it in frame for 8 seconds', b: 140, tick: () => hunt.live / 8 },
  warn:   { t: () => 'Warn two farms: drive up, we honk', b: 130, not: 'none', tick: () => hunt.warned.size / 2 },
  probe:  { t: () => 'Get a probe inside the tornado', b: 220, tick: () => hunt.probeHits },
  cow:    { t: () => 'Photograph a cow. Just a cow.', b: 70, only: 'prairie', any: s => s.cow },
  top:    { t: () => `Hit ${metric() ? '130 km/h' : '80 mph'}, for science`, b: 60, tick: () => hunt.vmax / 36 },
  back:   { t: () => 'Shoot it against the light', b: 110, day: 1, shot: s => s.back },
  tidy:   { t: () => 'Finish with the truck above 70%', b: 120, done: () => P.hp > 70 },
  boots:  { t: () => `Get out: photo on foot, closer than ${fmtDist(220)}`, b: 150, min: 1, shot: s => s.foot && s.d < 220 },
  rig:    { t: () => 'On foot: your vehicle and the tornado in one photo', b: 130, min: 1, shot: s => s.foot && s.rig },
  hail:   { t: () => 'Pick up three hailstones for the lab', b: 140, hail: 1, tick: () => hunt.stones / 3 },
  driver: { t: () => 'Help the driver who broke down', b: 130, driver: 1, tick: () => hunt.helped },
  stay:   { t: () => `Stay within ${fmtDist(300)} for 20 seconds`, b: 130, tick: () => hunt.nearT / 20 },
  birth:  { t: () => 'Photograph it while it is still forming', b: 120, shot: s => s.phase === 'form' },
  rope:   { t: () => 'Photograph it roping out', b: 130, shot: s => s.phase === 'rope' }
};
function drawJobs(card, r) {
  const rk = rankOf(save.rep), first = save.stats.hunts === 0 && !save.tut, L = Object.keys(JOBS).filter(k => { const j = JOBS[k]; return !(j.only && j.only !== card.region) && !(j.hail && !card.hail) && !j.driver && !(j.day && (card.night || card.mood === 'teal')) && !(j.min && rk < j.min); });
  const out = first ? ['touch'] : []; while (out.length < 3) { const k = L[r() * L.length | 0]; if (!out.includes(k)) out.push(k); }
  return out.map(k => ({ k, b: Math.round(JOBS[k].b * card.pay / 5) * 5, done: false, p: 0 }));
}
const jobText = j => JOBS[j.k].t();
function finishJob(j) { if (j.done) return; j.done = true; j.p = 1; hunt.earn += j.b; hunt.jobPay += j.b; toast(`Contract done +${cash(j.b)}`, 'good'); snd.cash(); hudJobs(); hudNums(); }
function tickJobs() { if (!hunt) return; for (const j of hunt.jobs) { const d = JOBS[j.k]; if (!j.done && d.tick) { const p = clamp(d.tick(), 0, 1); if (p >= 1) finishJob(j); else if (abs(p - j.p) > .02) { j.p = p; hudJobs(); } } } }

/* ---------- a new hunt ---------- */
function newHunt(card) {
  const up = save.up, car = CARS[save.car], film = 12 + up.film * 4 + car.film, r = rngOf(R() * 1e9);
  const g = save.gear; hunt = { card, film, filmMax: film, earn: 0, jobPay: 0, shots: [], tags: {}, jobs: drawJobs(card, r), last: null, sides: [], live: 0, nearT: 0, vmax: 0, warned: new Set(), saved: 0, lost: 0, probes: 1 + up.probe, probeHits: 0, dropped: 0, flights: 0, t: 0, km: 0, best: 0, sold: 0, over: 0, hits: 0,
    kits: 1 + g.kit, rockets: g.rocket * 2 + (car.rockets || 0), drones: g.drone, balloons: g.balloon, tripods: g.tripod, masts: g.mast, sel: 'probe', selD: 'probe', stones: 0, helped: 0, rescued: 0, surveys: 0, chats: 0, pies: 0, walked: 0, hid: 0, scan: 0, scanned: 0, core: 0, trapped: [], told: false, path: 0, rested: save.rest };
}
