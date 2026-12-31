/* ==================== 01 core: helpers, save file, constants ==================== */
const $ = id => document.getElementById(id);
const T3 = window.THREE;
const V3 = T3.Vector3, M4 = T3.Matrix4;
const TAU = Math.PI * 2;
const R = Math.random, hyp = Math.hypot, abs = Math.abs, sin = Math.sin, cos = Math.cos;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const damp = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt);          // frame-rate independent easing
const wrapA = a => Math.atan2(sin(a), cos(a));                          // angle to -PI..PI
const pick = a => a[R() * a.length | 0];
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

/* seeded random (mulberry32) */
function rngOf(s) {
  s |= 0;
  return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
const hash2 = (a, b, s) => rngOf(Math.imul(a, 374761393) + Math.imul(b, 668265263) + Math.imul(s, 974711))();

/* ---------- save file ----------
   The key stays "storm1" so progress from the first version is kept. */
const SAVE_KEY = 'storm1', ALBUM_KEY = 'storm1.album';
const UP0 = { engine: 0, armor: 0, radar: 0, tires: 0, film: 0, probe: 0, tele: 0, wide: 0 };
/* gear by level, looks of the player. The numbers next to them are the highest allowed values */
const GEAR0 = { kit: 0, helmet: 0, light: 0, rocket: 0, drone: 0, balloon: 0, tripod: 0, mast: 0, video: 0, acam: 0, sensor: 0, pod: 0, beam: 0 }, GEARN = { kit: 3, helmet: 1, light: 1, rocket: 3, drone: 2, balloon: 2, tripod: 1, mast: 2, video: 3, acam: 3, sensor: 3, pod: 2, beam: 3 };
const LOOK0 = { jacket: 0, skin: 1, hat: 0 }, LOOKN = { jacket: 7, skin: 4, hat: 4 }, GNOMES = 14;
const SET0 = { units: 'metric', quality: 'auto', steer: 'slider', sens: 1, assist: true, haptics: true, music: true, view: 'first', lefty: false, turn: false };
const save = {
  v: 3, money: 0, day: 1, best: 0, mute: false, rep: 0,
  up: { ...UP0 }, set: { ...SET0 }, cars: ['pickup'], car: 'pickup', paint: 0,
  seen: {}, ach: {}, stats: { hunts: 0, photos: 0, earned: 0, km: 0, flights: 0, warned: 0, probes: 0, wrecks: 0, maxEf: 0, walked: 0, rescued: 0, pets: 0, hail: 0, slept: 0, scans: 0, catcher: 0, helped: 0, surveys: 0, clips: 0 }, tut: false,
  auto: -1, pend: 0,                                                   // quality level found on this device; money of an interrupted hunt
  gear: { ...GEAR0 }, look: { ...LOOK0 }, homes: ['prairie'], home: 'prairie', furn: [], gnomes: [],
  clock: 7.3, at: 'prairie', done: -1, sights: {}, used: {},                    // hour of the day, region you are in, storms of today that already came, subjects photographed
  dev: [],                                                             // cameras and radars that are up: { k: acam or pod, on: hood, roof, side, tail, ground or lost, at, x, z, a, day }
  rest: 0, hints: {}, news: null, deal: 0                              // bonus from a good night, hints already seen, last hunt for the TV news, day of the last bargain
};
const FRESH_SAVE = JSON.stringify(save);
function resetSave() { const f = JSON.parse(FRESH_SAVE); for (const k in save) delete save[k]; Object.assign(save, f); }
const isObj = o => o && typeof o === 'object' && !Array.isArray(o);
const num = (v, d) => typeof v === 'number' && isFinite(v) ? v : d;
function loadSave(raw) {
  let s; try { s = JSON.parse(raw); } catch (e) { return false; }
  if (!isObj(s)) return false;
  const old = !s.v;
  for (const k of ['money', 'best', 'rep']) save[k] = Math.max(0, Math.round(num(s[k], save[k])));
  save.day = Math.max(1, Math.round(num(s.day, 1)));
  save.mute = !!s.mute; save.tut = !!s.tut; save.auto = clamp(Math.round(num(s.auto, -1)), -1, 3); save.pend = Math.max(0, Math.round(num(s.pend, 0)));
  if (isObj(s.up)) for (const k in UP0) save.up[k] = clamp(Math.round(num(s.up[k], 0)), 0, k === 'tele' || k === 'wide' ? 1 : 3);
  if (isObj(s.set)) for (const k in SET0) if (typeof s.set[k] === typeof SET0[k]) save.set[k] = s.set[k];
  if (!(s.v >= 3) || !['first', 'chase'].includes(save.set.view)) save.set.view = 'first';   // since version 4 you look through your own eyes; the old view is a setting
  if (Array.isArray(s.cars)) save.cars = [...new Set(['pickup', ...s.cars.filter(c => typeof c === 'string')])];
  if (typeof s.car === 'string' && save.cars.includes(s.car)) save.car = s.car;
  save.paint = clamp(Math.round(num(s.paint, 0)), 0, 8);
  if (isObj(s.gear)) for (const k in GEAR0) save.gear[k] = clamp(Math.round(num(s.gear[k], 0)), 0, GEARN[k]);
  if (Array.isArray(s.dev)) for (const q of s.dev) {
    if (!isObj(q) || !['acam', 'pod'].includes(q.k) || save.dev.filter(o => o.k === q.k).length >= save.gear[q.k]) continue;
    if (q.on === 'ground') { if (typeof q.at === 'string' && [q.x, q.z].every(v => Math.abs(num(v, 1e9)) < 1e6)) save.dev.push({ k: q.k, on: q.on, at: q.at, x: q.x, z: q.z, a: num(q.a, 0) }); }
    else if (q.on === 'lost') save.dev.push({ k: q.k, on: q.on, day: num(q.day, 1) }); else if (['hood', 'roof', 'side', 'tail'].includes(q.on) && !save.dev.some(o => o.on === q.on)) save.dev.push({ k: q.k, on: q.on });
  }
  if (isObj(s.look)) for (const k in LOOK0) save.look[k] = clamp(Math.round(num(s.look[k], LOOK0[k])), 0, LOOKN[k]);
  if (Array.isArray(s.homes)) save.homes = [...new Set(['prairie', ...s.homes.filter(c => typeof c === 'string')])]; if (typeof s.home === 'string' && save.homes.includes(s.home)) save.home = s.home;
  if (Array.isArray(s.furn)) save.furn = [...new Set(s.furn.filter(c => typeof c === 'string'))].slice(0, 60); if (Array.isArray(s.gnomes)) save.gnomes = [...new Set(s.gnomes.filter(n => Number.isInteger(n) && n >= 0 && n < GNOMES))];
  save.clock = clamp(num(s.clock, 7.3), 0, 23.99); save.at = typeof s.at === 'string' ? s.at : save.home; save.done = clamp(Math.round(num(s.done, -1)), -1, 9);
  save.rest = clamp(num(s.rest, 0), 0, .3); save.deal = Math.max(0, Math.round(num(s.deal, 0)));
  if (isObj(s.news) && typeof s.news.h === 'string' && typeof s.news.s === 'string') save.news = { h: s.news.h.slice(0, 90), s: s.news.s.slice(0, 260), d: Math.max(1, Math.round(num(s.news.d, 1))), k: typeof s.news.k === 'string' ? s.news.k.slice(0, 12) : 'cone', e: clamp(Math.round(num(s.news.e, 1)), 0, 5), m: Math.max(0, Math.round(num(s.news.m, 0))), p: String(s.news.p || '').slice(0, 40), ok: !!s.news.ok };
  for (const k of ['seen', 'ach', 'hints', 'sights', 'used']) if (isObj(s[k])) for (const j in s[k]) if (typeof s[k][j] === 'number') save[k][j] = s[k][j];
  if (isObj(s.stats)) for (const k in save.stats) save.stats[k] = Math.max(0, num(s.stats[k], 0));
  /* first version: no reputation yet, so estimate it from days and money. The controls are new, so the hints come once more */
  if (old && !s.rep) { save.rep = Math.round(save.money + save.best + (save.day - 1) * 220); save.stats.hunts = save.day - 1; save.tut = false; }
  return true;
}
const hasStore = (() => { try { localStorage.setItem('storm1.t', '1'); localStorage.removeItem('storm1.t'); return true; } catch (e) { return false; } })();
if (hasStore) try { const raw = localStorage.getItem(SAVE_KEY); if (raw) loadSave(raw); } catch (e) { /* start fresh */ }
const store = () => { if (hasStore) try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* storage full or blocked */ } };

/* ---------- units ---------- */
const metric = () => save.set.units !== 'imperial';
const fmtDist = m => metric() ? (m < 1000 ? Math.round(m) + ' m' : (m / 1000).toFixed(1) + ' km') : (m < 300 ? Math.round(m * 3.281) + ' ft' : (m / 1609.3).toFixed(1) + ' mi');
const fmtSpeed = v => Math.round(abs(v) * (metric() ? 3.6 : 2.237));
const speedUnit = () => metric() ? 'km/h' : 'mph';
const cash = n => '$' + Math.round(n).toLocaleString('en-US');
const buzz = p => { if (save.set.haptics && navigator.vibrate) try { navigator.vibrate(p); } catch (e) { /* not allowed */ } };
