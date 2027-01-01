/* ==================== 40 main: start and loop ==================== */
function step(dt) {
  if (mode === 'menu') menuStep(dt);
  else {
    worldStep(dt); hunt.t += dt; probesStep(dt); gearStep(dt);
    if (mode === 'home') { roomStep(dt); if (ajar() > 0) { farmStep(dt); folkStep(dt); signalStep(dt); trafficStep(dt); rigStep(dt); } if (P.fly) drive(dt); }
    else {
      farmStep(dt); folkStep(dt); signalStep(dt); trafficStep(dt); drive(dt); if (me === foot && mode !== 'home') { footStep(dt); deedStep(dt); }
      rigStep(dt); torch(); yardStep(dt); if (P.v > 50) award('fast');
    }
  }
  debrisStep(dt); partsStep(dt); lightningStep(dt); shake = Math.max(0, shake - dt * 1.5); if (mode !== 'home') { const S = seer(); world(S.x, S.z); } else if (ajar() > 0) world(foot.x, foot.z); doorStep(dt); if (lapse) lapseStep(dt);
}

/* ---------- frame loop ---------- */
let last = 0, lost = false, fT = 0, fN = 0, capK = 1, good = 0, errs = 0, frameN = 0;
const autoTier = () => save.auto >= 0 ? save.auto : guessTier();
const covered = () => sheetOpen && !$('sheet').classList.contains('dock');
function frame(now) {
  requestAnimationFrame(frame); if (touch && now - last < 10) return;    /* 60 frames are enough for a phone; 120 only make it hot */
  const raw = clamp((now - last) / 1000, 0, .5); last = now; if (lost) return; snd.update(raw); if (!raw) return; gamepad();
  if (paused && sheetName === 'garage' && mode !== 'menu' && !document.hidden) { if (truck.rig) truck.rig(raw); camera(Math.min(raw, .1)); draw(); return; }   // the truck turns behind the open garage
  if (paused || document.hidden || covered()) return;
  try {
    const slow = mode === 'vf' && !vid.on ? .3 : 1, dt = Math.min(raw, .1) * slow, n = Math.max(1, Math.ceil(dt / .034)); for (let i = 0; i < n; i++) { time += dt / n; step(dt / n); }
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
  save.cars = save.cars.filter(k => CARS[k]); save.homes = save.homes.filter(k => HOMES[k]); if (!save.homes.includes('prairie')) save.homes.unshift('prairie'); if (!HOMES[save.at] || UNLOCK[save.at] > rankOf(save.rep)) save.at = 'prairie'; save.home = save.homes.includes(save.at) ? save.at : 'prairie'; for (const k in save.sights) if (!SIGHTS[k]) delete save.sights[k]; save.furn = save.furn.filter(k => FURN[k]); if (!CARS[save.car] || !save.cars.includes(save.car)) save.car = 'pickup'; if (!PAINTS[save.paint]) save.paint = 0;
  U.tN.value = makeNoise2D(); U.tN3.value = makeNoise3D();
  const f = new T3.DataTexture(new Uint8Array(FN * FN * 4), FN, FN, T3.RGBAFormat); f.wrapS = f.wrapT = T3.RepeatWrapping; f.magFilter = f.minFilter = T3.NearestFilter; U.tF.value = f; U.tS.value = makeMap(256); U.tM.value = makeMap(256);
  ren = new T3.WebGLRenderer({ canvas: $('gl'), antialias: false, powerPreference: 'high-performance' }); ren.info.autoReset = false; if (!ren.capabilities.isWebGL2) throw new Error('WebGL2 is missing');
  scene = new T3.Scene(); cam = new T3.PerspectiveCamera(60, 1, .3, 4000); objMat = objMaterial(); depthMat = depthMaterial();
  makePost(); bakeAll(); makeSky(); makeWallCloud(); rainMesh = makeRain(1500); hailMesh = makeHail(420); makeBolts(); makeGround(); makeTornado(); makeWires(); makeTruck(); makeParticles(); makeDebris(); makeTraffic(); makePeople(); makeDoors();
  setTier(save.set.quality === 'auto' ? autoTier() : +save.set.quality);
  if (save.pend > 0) { save.money += save.pend; save.stats.earned += save.pend; save.pend = 0; store(); }
  bindInput(); addEventListener('resize', resized);
  $('gl').addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; bank(); if (inHunt() || atHome()) pauseOn(); setTimeout(() => { if (lost) fail('The graphics chip took a break. Reload the page. Your money is safe.'); }, 6000); });
  $('gl').addEventListener('webglcontextrestored', () => { lost = false; $('loading').hidden = true; bakeAll(); setTier(tier); cullDirty = true; if (mode === 'home') snapWindows(); });
}
const why = e => /webgl/i.test(String(e && e.message)) || !ren ? 'This browser cannot draw the storm, because 3D graphics (WebGL 2) are switched off or missing. A current version of Chrome, Safari or Firefox will do.' : 'The game could not start. Please reload the page.';
async function boot() {
  try {
    if (!T3) throw new Error('three.js is missing'); if (document.fonts && document.fonts.load) await Promise.race([Promise.all([document.fonts.load('800 40px Overpass'), document.fonts.load('600 20px Overpass')]), new Promise(r => setTimeout(r, 1500))]).catch(() => {});
    await new Promise(r => setTimeout(r, 30)); init(); menu(); camera(0); ren.compile(scene, cam); draw(); last = performance.now(); requestAnimationFrame(frame); const l = $('loading'); l.style.opacity = 0; l.style.pointerEvents = 'none'; setTimeout(() => { if (l.style.opacity === '0') l.hidden = true; }, 550);
  } catch (e) { console.error(e); fail(why(e)); }
}
/* for tests: storm.play(card) starts next to a storm, storm.start() is the big button, storm.step(1/30) */
function resized() { size(); camFirst = true; if (mode === 'vf') layoutVf(); layoutNotes(); }
window.storm = {
  step(d) { time += d; step(d); }, P, foot, drone: dr, tor, I, save, play, vfOn, vfOff, shoot, probe: dropProbe, getOut, getIn, use: useDeed, gear: useGear, nextGear, duck, start: startGame, yard: k => enterWorld(k), inside: id => goInside(id), out: goOut, wait: waitStorm, over: stormOver, travel, pay, wx, room, clock: h => { if (h !== undefined) save.clock = h; return save.clock; }, get deed() { return deed ? deed.label : ''; }, get folk() { return folk; }, get gnome() { return gnome; }, get sheet() { return sheetOpen ? sheetName : ''; }, cam: () => camera(.016), strike, forecast, menu, act, aim, look: () => { vy = bearing(); vp = .14; }, get mode() { return mode; }, get hunt() { return hunt; }, get result() { return result; }, get region() { return region; }, get tier() { return tier; }, set tier(n) { setTier(n); }, set film(v) { if (hunt) { hunt.film = v; hudNums(); } }
};
boot();
