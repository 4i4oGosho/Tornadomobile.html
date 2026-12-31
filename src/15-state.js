/* ==================== 15 game state: storms, forecast, ranks ==================== */
let mode = 'menu', time = 0, paused = false, hunt = null;             // mode: menu, drive, walk, drone, vf (viewfinder), home (inside your house). hunt: the bag, the photos and the money of the current storm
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

/* the storms of one day in one region, with the hour they form (h). They depend only on the day, so leaving the page does not change them */
const TIMES = [9.1, 13.9, 18.6, 22.6];
function forecast(day = save.day, reg = save.at, rep = save.rep) {
  const rk = rankOf(rep), region = RINFO[reg] ? reg : 'prairie', r = rngOf(day * 7919 + 13 + (region === 'desert' ? 311 : region === 'coast' ? 677 : 0)), cards = [], used = [], Q = RINFO[region];
  for (let i = 0; i < 4; i++) {
    const night = i === 3; if (night && (rk < 1 || r() > .4)) break; let ef = clamp(1.7 + rk * .5 + (night ? 1 : i) * .65 + r() * .5, 1, 5);
    const fits = Q.kinds.filter(k => KSIM[k][0] <= ef), fresh = fits.filter(k => !used.includes(k)), kind = pick2(r, fresh.length ? fresh : fits); used.push(kind);
    ef = Math.min(ef, KSIM[kind][1]);
    const hail = r() < .22 + i * .16, wrapped = rk > 1 && i > 0 && r() < .28, h = TIMES[i] + (r() - .5) * .8;
    let place = pick2(r, Q.places); while (cards.some(c => c.place === place)) place = pick2(r, Q.places);
    const pay = Math.round((1 + i * .1 + KSIM[kind][4] + (night ? .2 : 0) + (hail ? .1 : 0) + (wrapped ? .2 : 0)) * 20) / 20;
    cards.push({ i, h, region, place, kind, ef, mood: night ? 'night' : pick2(r, Q.moods), night, hail, wrapped, bow: !night && r() < .4, pay, risk: clamp(Math.round(ef * .8 + (night ? 1 : 0) + (wrapped ? 1 : 0) + (hail ? .5 : 0)), 1, 5), seed: day * 31 + i * 7 + 3 });
  }
  return cards;
}
const efRange = c => { const a = Math.max(0, Math.floor(c.ef - .8)), b = Math.min(5, Math.round(c.ef)); return a === b ? 'EF' + a : `EF${a}–${b}`; };

/* ---------- a fresh bag: film, gear and counters for the next storm ---------- */
function newHunt(card) {
  const up = save.up, car = CARS[save.car], film = 16 + up.film * 4 + car.film;
  const g = save.gear; hunt = { card, film, filmMax: film, earn: 0, day: save.day, shots: [], filed: [], tags: {}, last: null, sides: [], live: 0, nearT: 0, vmax: 0, warned: new Set(), saved: 0, lost: 0, probes: 1 + up.probe, probeHits: 0, dropped: 0, flights: 0, t: 0, km: 0, best: 0, sold: 0, over: 0, hits: 0,
    kits: 1 + g.kit, rockets: g.rocket * 2 + (car.rockets || 0), drones: g.drone, balloons: g.balloon, tripods: g.tripod, masts: g.mast, sel: 'probe', selD: 'probe', stones: 0, helped: 0, rescued: 0, surveys: 0, chats: 0, pies: 0, walked: 0, hid: 0, scan: 0, scanned: 0, core: 0, trapped: [], path: 0, rested: save.rest }; return hunt;
}
