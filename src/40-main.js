/* ==================== 40 main: start, hunts, loop ==================== */
/* start a hunt. Without a card: the first storm of today */
function play(card, first) {
  if (!card || !card.region) card = forecast()[0]; first = first === undefined ? !save.tut && save.stats.hunts === 0 : first;
  if (first) card = { ...card, kind: 'cone', ef: 2.4, hail: false, night: false, wrapped: false, mood: 'golden', bow: false, seed: 5, place: 'Flatville' };
  if (atHome()) leaveHome(); closeSheet(); if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); release(); staged = ''; paused = false; me = P; resetFoot(); clearDebris(); clearProbes(); clearTraffic(); clearGear(); tut.stop(); tips.stop(); for (const b of bolts) { b.t = 0; b.m.visible = false; }
  applyMood(card.mood); resetWorld(card.seed, card.region); newHunt(card); hunt.day = save.day; save.pend = 0;
  const [x, z] = unwarp(-2.4, 60); Object.assign(P, { x, z, y: height(x, z), h: roadHeadingZ(z), vx: 0, vz: 0, v: 0, lat: 0, hp: 100, fly: 0, thrown: 0, vy: 0, gvy: 0, air: false, airT: 0, surf: 2, st: 0, pit: 0, rol: 0, anchor: 0, wind: 0, safe: 0, dead: false });
  I.anchor = false; shake = hurtT = skid = sus = susV = 0; farT = 0; flash = power = 0; nextL = 5; look = 0; lockLook = false; camFirst = true; lens = 1; mm = 18; rainNow = region.wet < .2 ? 0 : .1; hailNow = 0; wetNow = region.wet; U.uBow.value = 0; U.uHail.value = 0; hornT = carT = 0; jobsOpen = true; jobsT = first ? 14 : 11; hudHp = -1; radT = 0; jobsBack = 0; hush(); toastQ = []; toastHold = false; $('toasts').textContent = ''; $('print').classList.remove('in');
  buildTruck(); newStorm(card, first); makeEcho(); world(P.x, P.z, true); pose(1); shapeStorm(0); people(card, first); mode = 'drive'; view = 'chase'; hudMode(); hudJobs(); hudNums(); snd.calm(); snd.pause(false); last = performance.now();
  if (!save.tut) tut.start(); else doris(card.night ? 'startN' : card.wrapped ? 'startW' : 'start', 2);
}
/* leave early, if the storm is far enough. The day only moves on when the storm is over */
function goHome(tow) {
  if (!hunt) { menu(); return; } if (!canLeave()) { const b = document.querySelector('[data-a=home]'); if (b) { b.textContent = `Get ${fmtDist(250)} away first`; b.disabled = true; } return; }
  paused = false; closeSheet(); if (!hunt.shots.length && !hunt.earn) { snd.pause(false); hunt = null; mode = 'menu'; menu(); return; } finish(tow === true || P.hp <= 0 ? 'hp' : 'ok');
}
/* when the page is closed in the middle of a hunt, the money is not lost. Called every two seconds, because a phone
   may end the page without a word, and on a reload the new page may read the save before the old one has written it */
function bank() { if (!hunt || mode === 'end') return; const v = Math.round(canLeave() && P.hp > 0 ? hunt.earn : hunt.earn / 2); if (v !== save.pend) { save.pend = v; store(); } }

function step(dt) {
  if (mode === 'menu') menuStep(dt); else if (atHome()) homeStep(dt);
  else {
    stormStep(dt); if (inHunt()) { hunt.t += dt; farmStep(dt); probesStep(dt); gearStep(dt); folkStep(dt); signalStep(dt); } trafficStep(dt); if (inHunt()) { drive(dt); if (inHunt() && me === foot) { footStep(dt); if (inHunt()) deedStep(dt); } if (inHunt()) { rigStep(dt); torch(); if (dT(me) < 300 && tor.g > .9) hunt.nearT += dt; tickJobs(); } if (P.v > 50) award('fast'); }
    else { P.vx *= Math.exp(-dt * 3); P.vz *= Math.exp(-dt * 3); P.v = 0; P.st = 0; if (result && !result.ok && R() < dt * 12) puff('smoke', P.x + sin(P.h) * 2, P.y + 1.2, P.z + cos(P.h) * 2, 0, 1.6, 0, SMOKEV, 1.4); if (endT > 0 && (endT -= dt) <= 0) openResults(); }
  }
  debrisStep(dt); partsStep(dt); lightningStep(dt); shake = Math.max(0, shake - dt * 1.5); if (mode !== 'home') { const S = seer(); world(S.x, S.z); }
}

/* ---------- frame loop ---------- */
let last = 0, lost = false, fT = 0, fN = 0, capK = 1, good = 0, errs = 0, frameN = 0;
const autoTier = () => save.auto >= 0 ? save.auto : guessTier();
const covered = () => sheetOpen && !$('sheet').classList.contains('dock');
function frame(now) {
  requestAnimationFrame(frame); if (touch && now - last < 10) return;    /* 60 frames are enough for a phone; 120 only make it hot */
  const raw = clamp((now - last) / 1000, 0, .5); last = now; if (lost) return; snd.update(raw); if (!raw) return; gamepad();
  if (paused || document.hidden || covered()) return;
  try {
    const slow = mode === 'vf' ? .3 : 1, dt = Math.min(raw, .1) * slow, n = Math.max(1, Math.ceil(dt / .034)); for (let i = 0; i < n; i++) { time += dt / n; step(dt / n); }
    U.uT.value = time; if (covered()) return; camera(Math.min(raw, .1)); hud(raw); if (mode === 'vf') hints(raw); if (inHunt()) tripodShots(raw); draw(); govern(raw); frameN++; errs = 0;
  } catch (e) { if (errs++ < 3) console.error(e); if (errs === 40) fail('Something broke, and for once it was not the truck. Please reload the page.'); }
}
/* keep it smooth: first lower the resolution, and only then the quality level. If two cuts change nothing, the
   resolution is not to blame: a phone that saves power, for example, never shows more than 30 frames */
let was = 0, vain = 0, before = 1, pace = 0;
function rescale(k) { scaleK = clamp(k, .6, 1); size(); if (mode === 'vf') layoutVf(); }
function lowerTier() { save.auto = tier - 1; store(); setTier(tier - 1); capK = 1; frameN = 0; was = vain = 0; if (mode === 'vf') layoutVf(); }
function govern(raw) {
  if (save.set.quality !== 'auto' || raw > .24 || frameN < 25) { fT = fN = 0; return; } fT += raw; if (++fN < 45) return; const a = fT / fN; fT = fN = 0;
  if (a > Math.max(.0245, pace)) {
    good = 0; if (!was) before = scaleK; vain = was && a > was * .95 ? vain + 1 : 0; was = a;
    if (vain > 1) { was = vain = 0; if (a > .036 && tier > 0) lowerTier(); else { pace = a * 1.12; capK = 1; rescale(before); } }
    else if (scaleK > .62) { capK = Math.max(.6, scaleK * .97); rescale(scaleK * clamp(.021 / a, .72, .92)); }
    else if (a > .034 && tier > 0) lowerTier();
  } else {
    was = vain = 0; if (a < .02) pace = 0; if (a < .0185 && scaleK < capK * .96 && ++good > 6) { good = 0; rescale(Math.min(capK, scaleK * 1.08)); }
  }
}
function fail(t) { const l = $('loading'); l.hidden = false; l.style.opacity = 1; l.style.pointerEvents = 'auto'; $('lmsg').textContent = t; }

function init() {
  save.cars = save.cars.filter(k => CARS[k]); save.homes = save.homes.filter(k => HOMES[k]); if (!save.homes.includes('prairie')) save.homes.unshift('prairie'); if (!save.homes.includes(save.home)) save.home = 'prairie'; save.furn = save.furn.filter(k => FURN[k]); if (!CARS[save.car] || !save.cars.includes(save.car)) save.car = 'pickup'; if (!PAINTS[save.paint]) save.paint = 0;
  U.tN.value = makeNoise2D(); U.tN3.value = makeNoise3D();
  const f = new T3.DataTexture(new Uint8Array(FN * FN * 4), FN, FN, T3.RGBAFormat); f.wrapS = f.wrapT = T3.RepeatWrapping; f.magFilter = f.minFilter = T3.NearestFilter; U.tF.value = f; U.tS.value = makeMap(256); U.tM.value = makeMap(256);
  ren = new T3.WebGLRenderer({ canvas: $('gl'), antialias: true, powerPreference: 'high-performance' }); ren.info.autoReset = false; if (!ren.capabilities.isWebGL2) throw new Error('WebGL2 is missing');
  scene = new T3.Scene(); cam = new T3.PerspectiveCamera(60, 1, .3, 4000); objMat = objMaterial(); depthMat = depthMaterial();
  makeSky(); makeWallCloud(); rainMesh = makeRain(1500); hailMesh = makeHail(420); makeBolts(); makeGround(); makeTornado(); makeWires(); makeTruck(); makeParticles(); makeDebris(); makeTraffic(); makePeople();
  setTier(save.set.quality === 'auto' ? autoTier() : +save.set.quality);
  if (save.pend > 0) { save.money += save.pend; save.stats.earned += save.pend; save.pend = 0; store(); }
  bindInput(); addEventListener('resize', resized);
  $('gl').addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; bank(); if (inHunt() || atHome()) pauseOn(); setTimeout(() => { if (lost) fail('The graphics chip took a break. Reload the page. Your money is safe.'); }, 6000); });
  $('gl').addEventListener('webglcontextrestored', () => { lost = false; $('loading').hidden = true; setTier(tier); cullDirty = true; if (room.id) snapWindows(); });
}
const why = e => /webgl/i.test(String(e && e.message)) || !ren ? 'This browser cannot draw the storm, because 3D graphics (WebGL 2) are switched off or missing. A current version of Chrome, Safari or Firefox will do.' : 'The game could not start. Please reload the page.';
async function boot() {
  try {
    if (!T3) throw new Error('three.js is missing'); if (document.fonts && document.fonts.load) await Promise.race([Promise.all([document.fonts.load('800 40px Overpass'), document.fonts.load('600 20px Overpass')]), new Promise(r => setTimeout(r, 1500))]).catch(() => {});
    await new Promise(r => setTimeout(r, 30)); init(); menu(); camera(0); ren.compile(scene, cam); draw(); last = performance.now(); requestAnimationFrame(frame); const l = $('loading'); l.style.opacity = 0; l.style.pointerEvents = 'none'; setTimeout(() => { if (l.style.opacity === '0') l.hidden = true; }, 550);
  } catch (e) { console.error(e); fail(why(e)); }
}
/* for tests: storm.play(), storm.step(1/30), storm.end('ok') */
function resized() { size(); camFirst = true; if (mode === 'vf') layoutVf(); layoutNotes(); }
window.storm = {
  step(d) { time += d; step(d); }, P, foot, drone: dr, tor, I, save, play, vfOn, vfOff, shoot, probe: dropProbe, getOut, getIn, use: useDeed, gear: useGear, nextGear, duck, yard: () => goYard(), inside: () => goInside(), get deed() { return deed ? deed.label : ''; }, get folk() { return folk; }, get gnome() { return gnome; }, get sheet() { return sheetOpen ? sheetName : ''; }, cam: () => camera(.016), end: finish, strike, forecast, menu, act, aim, look: () => { vy = bearing(); vp = .14; }, get mode() { return mode; }, get hunt() { return hunt; }, get result() { return result; }, get region() { return region; }, get tier() { return tier; }, set tier(n) { setTier(n); }, set film(v) { if (hunt) { hunt.film = v; hudNums(); } }
};
boot();
