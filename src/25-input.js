/* ==================== 25 input: touch, mouse, keyboard, gamepad ==================== */
let dragId = null;                                                     // pointer that looks around, null when nobody does
let padId = null, padX = 0, dragX = 0, dragY = 0, stickId = null, stX = 0, stY = 0; const pedals = new Map(), aims = new Map(); let pinch = 0, steerBtn = { L: false, R: false };
const curve = x => { const s = save.set.sens, a = Math.min(1, abs(x)); return Math.sign(x) * Math.min(1, Math.pow(a, 1.35) * s); };
function knob(x) { $('knob').style.transform = `translateX(${(x * 46).toFixed(1)}px)`; }
function nub(x, y) { $('nub').style.transform = `translate(${(x * 38).toFixed(1)}px,${(y * 38).toFixed(1)}px)`; }
/* let go of everything: used when the mode changes, on pause and when the window loses focus */
function release() {
  I.st = I.gas = I.brk = I.mx = I.my = I.up = 0; I.key = {}; padId = stickId = null; nub(0, 0); dragId = null; pedals.clear(); aims.clear(); pinch = 0; steerBtn.L = steerBtn.R = false; knob(0); for (const id of ['gas', 'brk', 'sL', 'sR', 'up', 'down']) $(id).classList.remove('on');
}
/* buttons react on touch, not on release; "click" is only used for the keyboard. A second finger does not produce clicks */
const press = (id, f) => { const e = $(id); e.addEventListener('pointerdown', ev => { if (ev.button) return; ev.preventDefault(); f(ev); }); e.addEventListener('click', ev => { if (ev.detail === 0) f(ev); }); };
const grab = (e, id) => { try { e.setPointerCapture(id); } catch (x) { /* pointer already gone */ } };
function zoomTo(f) { const l = LENSES[lens]; mm = clamp(f, l.a, l.b); $('zoom').value = Math.round(Math.log(mm / l.a) / Math.log(l.b / l.a) * 1000); setT('mm', Math.round(mm) + ' mm'); }
function lookStorm() { if (paused) return; if (mode === 'drive') { lockLook = true; lookT = 2.6; tut.looked(); } else if (mode === 'walk') foot.lock = .9; else if (mode === 'drone') dr.lock = .9; }
function useAnchor() {
  if (!(carC.anchor || carC.scan) || P.fly || mode !== 'drive' || paused) return; if (!I.anchor && abs(P.v) > (carC.scan ? 3 : 7)) { doris(carC.scan ? 'scanno' : 'anchorno', 2); return; }
  I.anchor = !I.anchor; snd.hit(I.anchor ? 240 : 420, .25, .8); buzz(25); if (I.anchor) doris(carC.scan ? 'scan' : carC.drop ? 'drop' : 'anchor', 2);
}
/* a finger on the picture: whoever holds the camera looks around */
function dragLook(dx, dy) {
  if (mode === 'drive') { lockLook = false; look = clamp(look - dx * .0068, -3.1, 3.1); lookT = .8; } else if (mode === 'walk' || mode === 'yard') footLook(dx, dy); else if (mode === 'home') homeLook(dx, dy);
  else if (mode === 'drone') { dr.lock = 0; dr.h = wrapA(dr.h - dx * .0058); dr.tilt = clamp(dr.tilt - dy * .0042, -1.1, .6); } else stageLook = clamp(stageLook - dx * .009, -9, 9);
}

function bindInput() {
  const pad = $('pad'), gl = $('gl'), vf = $('vf');
  /* steering wheel: works from wherever the thumb lands */
  const steer = x => { const v = curve((x - padX) / 58); I.st = v; knob(clamp((x - padX) / 58, -1, 1)); };
  /* walking stick: starts where the thumb lands */
  const stick = e => { let x = (ex(e) - stX) / 44, y = (ey(e) - stY) / 44; const l = hyp(x, y); if (l > 1) { x /= l; y /= l; } nub(x, y); if (l < .16) x = y = 0; I.mx = x; I.my = -y; };
  pad.addEventListener('pointerdown', e => { if (mode === 'drive' || stickId !== null || e.button || $('stick').hidden) return; e.preventDefault(); stickId = e.pointerId; grab(pad, stickId); const r = screenBox($('stick')), x = r.left + r.width / 2, y = r.top + r.height / 2, on = hyp(ex(e) - x, ey(e) - y) < r.width / 2 + 16; stX = on ? x : ex(e); stY = on ? y : ey(e); stick(e); });
  pad.addEventListener('pointermove', e => { if (e.pointerId === stickId) stick(e); });
  const off = e => { if (e.pointerId === stickId) { stickId = null; I.mx = I.my = 0; nub(0, 0); } }; for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(t, off);
  pad.addEventListener('pointerdown', e => { if (padId !== null || e.button || mode !== 'drive' || save.set.steer === 'buttons') return; e.preventDefault(); padId = e.pointerId; grab(pad, padId); const r = screenBox($('ring')), c = r.left + r.width / 2; padX = abs(ex(e) - c) < r.width / 2 + 14 && ey(e) > r.top - 30 ? c : ex(e); steer(ex(e)); });
  pad.addEventListener('pointermove', e => { if (e.pointerId === padId) steer(ex(e)); });
  const up = e => { if (e.pointerId === padId) { padId = null; I.st = 0; knob(0); } }; for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(t, up);
  /* steering buttons */
  const sb = () => { I.st = (steerBtn.R ? 1 : 0) - (steerBtn.L ? 1 : 0); }; for (const k of ['L', 'R']) { const e = $('s' + k); e.addEventListener('pointerdown', ev => { if (ev.button) return; ev.preventDefault(); grab(e, ev.pointerId); steerBtn[k] = true; e.classList.add('on'); sb(); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) e.addEventListener(t, () => { if (steerBtn[k]) { steerBtn[k] = false; e.classList.remove('on'); sb(); } }); }
  /* pedals: the thumb may slide from one to the other */
  const ped = () => { I.gas = I.brk = 0; for (const v of pedals.values()) if (v === 'gas') I.gas = 1; else if (v === 'brk') I.brk = 1; $('gas').classList.toggle('on', !!I.gas); $('brk').classList.toggle('on', !!I.brk); };
  const over = (id, e) => { const r = screenBox($(id)); return ex(e) > r.left - 10 && ex(e) < r.right + 10 && ey(e) > r.top - 14 && ey(e) < r.bottom + 40; };
  for (const id of ['gas', 'brk']) { const e = $(id); e.addEventListener('pointerdown', ev => { if (ev.button) return; ev.preventDefault(); grab(e, ev.pointerId); pedals.set(ev.pointerId, id); ped(); }); e.addEventListener('pointermove', ev => { if (!pedals.has(ev.pointerId)) return; const n = over(id, ev) ? id : over(id === 'gas' ? 'brk' : 'gas', ev) ? (id === 'gas' ? 'brk' : 'gas') : pedals.get(ev.pointerId); if (n !== pedals.get(ev.pointerId)) { pedals.set(ev.pointerId, n); ped(); } }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) e.addEventListener(t, ev => { if (pedals.delete(ev.pointerId)) ped(); }); }
  press('cam', camOrHome); press('pause', pauseOn); press('radar', lookStorm); press('probe', useGear); press('swap', nextGear); press('anchor', useAnchor); press('rmap', () => openMap()); press('out', () => { if (mode === 'drive') getOut(); else if (mode === 'drone') droneOff(); else if (mode === 'home') standUp(); }); press('use', useDeed); press('duck', duck);
  for (const [id, v] of [['up', 1], ['down', -1]]) { const e = $(id); e.addEventListener('pointerdown', ev => { if (ev.button) return; ev.preventDefault(); grab(e, ev.pointerId); I.up = v; e.classList.add('on'); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) e.addEventListener(t, () => { if (I.up === v) I.up = 0; e.classList.remove('on'); }); }
  press('jobs', () => { jobsBack = 0; if (!jobsOpen) { hush(); $('toasts').textContent = ''; } jobsOpen = !jobsOpen; jobsT = 9; hudJobs(); });
  press('shut', shoot); press('vx', vfOff); press('lensb', nextLens);
  $('zoom').addEventListener('input', e => { const l = LENSES[lens]; zoomTo(l.a * Math.pow(l.b / l.a, e.target.value / 1000)); });
  /* drag on the picture: look around, or turn the vehicle in the menus */
  gl.addEventListener('pointerdown', e => { if (dragId !== null || e.button) return; dragId = e.pointerId; dragX = ex(e); dragY = ey(e); grab(gl, dragId); });
  gl.addEventListener('pointermove', e => { if (e.pointerId !== dragId) return; const dx = ex(e) - dragX, dy = ey(e) - dragY; dragX = ex(e); dragY = ey(e); dragLook(dx, dy); });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) gl.addEventListener(t, e => { if (e.pointerId === dragId) dragId = null; });
  /* viewfinder: one finger aims, two fingers zoom */
  vf.addEventListener('pointerdown', e => { if (e.button || e.target.closest('button,input')) return; e.preventDefault(); aims.set(e.pointerId, [ex(e), ey(e)]); grab(vf, e.pointerId); pinch = 0; });
  vf.addEventListener('pointermove', e => {
    const p = aims.get(e.pointerId); if (!p) return; const dx = ex(e) - p[0], dy = ey(e) - p[1]; p[0] = ex(e); p[1] = ey(e); if (aims.size === 1) aim(dx, dy);
    else { const [a, b] = [...aims.values()], d = hyp(a[0] - b[0], a[1] - b[1]); if (pinch > 0 && d > 20) zoomTo(mm * d / pinch); pinch = d; aim(dx / 2, dy / 2); }
  });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) vf.addEventListener(t, e => { if (aims.delete(e.pointerId)) pinch = 0; });
  addEventListener('wheel', e => { if (mode === 'vf' && !paused) zoomTo(mm * Math.exp(-e.deltaY * .0012)); }, { passive: true });
  for (const t of ['contextmenu', 'dragstart', 'selectstart', 'gesturestart']) document.addEventListener(t, e => { if (!(e.target.closest && e.target.closest('#paper,#big img'))) e.preventDefault(); });
  document.addEventListener('dblclick', e => e.preventDefault());

  /* menus */
  $('go').addEventListener('click', () => { snd.init(); snd.ui('up'); if (!save.tut && save.stats.hunts === 0) play(); else openForecast(); });
  $('bhom').addEventListener('click', () => { snd.init(); snd.ui('up'); goYard(); }); $('bgar').addEventListener('click', () => { snd.ui('tick'); openGarage(); }); $('balb').addEventListener('click', () => { snd.ui('tick'); openAlbum(); }); $('bset').addEventListener('click', () => { snd.ui('tick'); openSettings(); }); $('btrn').addEventListener('click', () => { snd.init(); snd.ui('tick'); flipScreen(); });
  /* a button of the game opens a sheet on touch, and the click of that same finger then lands on the sheet: it does not count */
  let onSheet = false; addEventListener('pointerdown', e => { onSheet = !!(e.target.closest && e.target.closest('#sheet')); }, { capture: true, passive: true });
  $('sheet').addEventListener('click', e => { if (e.detail && !onSheet) return; const b = e.target.closest('[data-a]'); if (b && !b.disabled) act(b.dataset.a, b.dataset, b); }); $('big').addEventListener('click', e => { if (!e.target.closest('img')) $('big').hidden = true; });

  /* keyboard */
  const GAME = ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; snd.init(); const k = e.code, on = (inHunt() || (atHome() && !sheetOpen)) && !paused && !covered(), wk = mode === 'walk' || mode === 'yard' || mode === 'home' || mode === 'drone';
    if (k === 'Escape') { if (!$('big').hidden) $('big').hidden = true; else if (mode === 'vf' && !paused) vfOff(); else if (mode === 'home' && on && room.sit) standUp(); else if (on) pauseOn(); else if (sheetOpen && sheetName !== 'results' && sheetName !== 'dream') act(sheetName === 'pause' ? 'cont' : 'back'); return; }
    if (!on) { if (k === 'Enter' && !e.repeat && !(e.target.closest && e.target.closest('button,input'))) { e.preventDefault(); menuPress(); } return; } if (GAME.includes(k)) e.preventDefault(); if (mode === 'drive' || wk) I.key[k] = 1; if (e.repeat) { if (mode === 'vf') arrows(k); return; }
    if (atHome()) { if (k === 'KeyE' || k === 'Space' || k === 'Enter') { if (k === 'Enter' && e.target.closest && e.target.closest('button')) return; useDeed(); } else if (k === 'KeyP') pauseOn(); else if (k === 'KeyC' || k === 'KeyX') standUp(); return; }
    if (k === 'KeyE') { if (mode === 'drive') getOut(); else if (mode === 'walk') useDeed(); else if (mode === 'drone') droneOff(); return; } if (k === 'KeyM') { openMap(); return; }
    if (k === 'Space') mode === 'vf' ? shoot() : camOrHome(true); else if (k === 'KeyC') mode === 'vf' ? vfOff() : camOrHome(true); else if (k === 'KeyQ') useGear(); else if (k === 'KeyG') nextGear(); else if (k === 'KeyX') duck(); else if (k === 'KeyF') useAnchor(); else if (k === 'KeyP') pauseOn(); else if (k === 'KeyR' && mode !== 'drone') lookStorm(); else if (k === 'KeyV') { save.set.view = save.set.view === 'hood' ? 'chase' : 'hood'; camFirst = true; store(); } else if (mode === 'vf') arrows(k);
  });
  /* aim() is made for a finger that drags the picture, so a key that points the camera has the opposite sign */
  const arrows = k => { const s = 26; if (k === 'ArrowLeft' || k === 'KeyA') aim(s, 0); else if (k === 'ArrowRight' || k === 'KeyD') aim(-s, 0); else if (k === 'ArrowUp' || k === 'KeyW') aim(0, s); else if (k === 'ArrowDown' || k === 'KeyS') aim(0, -s); };
  addEventListener('keyup', e => { delete I.key[e.code]; if (e.code === 'Space' && (inHunt() || atHome()) && !paused) e.preventDefault(); });
  /* the first touch anywhere switches the sound on; phones do not allow it earlier */
  for (const t of ['pointerup', 'touchend', 'click']) addEventListener(t, () => snd.init(), { passive: true });
  addEventListener('pointerdown', () => document.body.classList.remove('pad'), { capture: true, passive: true });
  addEventListener('blur', () => { if (inHunt() || atHome()) release(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { bank(); pauseOn(); } else snd.wake(); }); addEventListener('pagehide', () => { if (inHunt()) bank(); });
}

const flipScreen = () => { save.set.turn = !save.set.turn; store(); release(); resized(); };

/* everything the sheets can do */
function act(a, d = {}, el) {
  snd.init(); if (a !== 'buy' && a !== 'chase') snd.ui(a === 'back' || a === 'menu' ? 'down' : 'tick');
  const back = () => { if (inHunt() || (atHome() && paused)) { if (sheetName === 'map') act('cont'); else openPause(); } else if (atHome()) { closeSheet(); deedT = 0; last = performance.now(); hudMode(); } else menu(); };
  if (a === 'back') back(); else if (a === 'menu') menu(); else if (a === 'forecast') { menu(); openForecast(); } else if (a === 'garage') { if (mode === 'end') menu(); gTab = gTab || 'up'; openGarage(); }
  else if (a === 'chase') { snd.ui('up'); play(cards[+d.i]); }
  else if (a === 'tab') { if (sheetName === 'garage') { gTab = d.v; openGarage(); } else if (sheetName === 'pc') { pTab = d.v; openPc(); } else if (sheetName === 'map') { openMap(d.v); return; } else { aTab = d.v; openAlbum(); } $('sheet').scrollTop = 0; }
  else if (a === 'buy') { if (buyUp(d.v)) openGarage(); else snd.ui('down'); } else if (a === 'car') { if (buyCar(d.v)) openGarage(); } else if (a === 'paint') { save.paint = +d.v; store(); buildTruck(); openGarage(); }
  else if (a === 'gear') { if (buyGear(d.v)) openGarage(); else snd.ui('down'); } else if (a === 'map') openMap(d.v); else if (homeAct(a, d, el)) { /* everything about the house */ }
  else if (a === 'big') { if (album[+d.i]) bigPhoto(album[+d.i]); } else if (a === 'shot') { if (result && result.best[+d.i]) bigPhoto(result.best[+d.i]); }
  else if (a === 'cont') { closeSheet(); paused = false; deedT = 0; snd.pause(false); last = performance.now(); hudMode(); } else if (a === 'home') goHome(); else if (a === 'help') openHelp(); else if (a === 'settings') openSettings();
  else if (a === 'full') { const D = document, E = D.documentElement; try { const p = D.fullscreenElement || D.webkitFullscreenElement ? (D.exitFullscreen || D.webkitExitFullscreen).call(D) : (E.requestFullscreen || E.webkitRequestFullscreen).call(E); if (p && p.then) p.then(() => sheetName === 'settings' && openSettings(), () => { el.textContent = 'Not here'; el.disabled = true; }); } catch (e) { el.textContent = 'Not here'; el.disabled = true; } }
  else if (a === 'wipe') { if (!wipe) { wipe = true; el.textContent = 'Tap again'; el.style.background = 'var(--bad)'; } else { if (hasStore) try { localStorage.removeItem(SAVE_KEY); localStorage.removeItem(ALBUM_KEY); } catch (e) { /* nothing to erase */ } if (atHome()) leaveHome(); resetSave(); album = []; staged = ''; paused = false; release(); if (mode !== 'menu') { mode = 'menu'; hunt = null; } snd.mute(false); store(); menu(); } }
  else if (a === 'set') {
    const k = d.k, v = d.v; if (k === 'sound') { save.mute = v !== 'true'; snd.mute(save.mute); } else { save.set[k] = v === 'true' ? true : v === 'false' ? false : typeof SET0[k] === 'number' ? +v : v; if (k === 'quality') { setTier(v === 'auto' ? autoTier() : +v); if (mode === 'menu') draw(); } if (k === 'view') camFirst = true; if (k === 'turn') resized(); }
    store(); openSettings();
  }
}

/* ---------- menus without a finger: Enter, and the gamepad ---------- */
const menuBox = () => sheetOpen ? $('sheet') : $('menu'), menuList = () => [...menuBox().querySelectorAll('button')].filter(e => !e.disabled && e.offsetParent);
/* presses the chosen button, or the main one. Not in the first moment, because the thumb may still be on the shutter */
function menuPress() { if (performance.now() - sheetAt < 600) return; const L = menuList(), a = document.activeElement, b = L.includes(a) ? a : L.find(e => e.matches('.cta,.card,.on')) || L[0]; if (b) b.click(); }
function menuMove(n) { const L = menuList(), i = L.indexOf(document.activeElement), b = i < 0 ? L.find(e => e.matches('.cta,.card,.on')) || L[0] : L[(i + n + L.length) % L.length]; if (!b) return; document.body.classList.add('pad'); b.focus(); b.scrollIntoView({ block: 'nearest' }); }

/* ---------- gamepad ---------- */
let padOld = 0, padMoved = false, padUp = false;
function gamepad() {
  let g = null; try { for (const p of navigator.getGamepads ? navigator.getGamepads() : []) if (p && p.connected && p.axes.length > 1) { g = p; break; } } catch (e) { return; } if (!g) return;
  const on = i => g.buttons[i] && g.buttons[i].pressed ? 1 : 0, val = i => g.buttons[i] ? g.buttons[i].value : 0, dz = v => abs(v) < .14 ? 0 : (v - Math.sign(v) * .14) / .86; let now = 0; for (let i = 0; i < 16; i++) now |= on(i) << i; const X = g.axes[0], Y = g.axes[1]; if (Y < -.6) now |= 1 << 12; if (Y > .6) now |= 1 << 13; if (X < -.6) now |= 1 << 14; if (X > .6) now |= 1 << 15; const was = padOld, hit = i => (now >> i & 1) && !(was >> i & 1); padOld = now;
  if (paused || mode === 'menu' || mode === 'end' || covered() || (atHome() && sheetOpen)) {
    if (!$('big').hidden) { if (hit(0) || hit(1)) $('big').hidden = true; } else if (hit(13) || hit(15)) menuMove(1); else if (hit(12) || hit(14)) menuMove(-1); else if (hit(0)) menuPress(); else if (hit(9) && sheetName === 'pause') act('cont'); else if (hit(1) && sheetOpen && sheetName !== 'dream') act(sheetName === 'pause' ? 'cont' : sheetName === 'results' ? 'menu' : 'back'); return;
  }
  if (mode === 'drive') { const x = dz(g.axes[0]) + on(15) - on(14); if (padId === null && !steerBtn.L && !steerBtn.R) I.st = curve(clamp(x, -1, 1)); if (!pedals.size) { I.gas = val(7) > .15 ? 1 : 0; I.brk = val(6) > .15 ? 1 : 0; } const l = dz(g.axes[2] || 0); if (l) { lockLook = false; look = clamp(look - l * .06, -3.1, 3.1); lookT = .4; } if (hit(0)) camOrHome(true); else if (hit(1)) getOut(); else if (hit(2)) useGear(); else if (hit(3)) useAnchor(); else if (hit(4)) nextGear(); else if (hit(5)) lookStorm(); else if (hit(8)) openMap(); else if (hit(9)) pauseOn(); }
  else if (mode !== 'vf') {
    if (stickId === null) { const x = dz(X), y = dz(Y), any = x || y; if (any || padMoved) { I.mx = x; I.my = -y; padMoved = !!any; } } const lx = dz(g.axes[2] || 0), ly = dz(g.axes[3] || 0); if (lx || ly) dragLook(lx * 13, ly * 11);
    if (mode === 'drone') { const u = val(7) - val(6); if (abs(u) > .1 || padUp) { I.up = abs(u) > .1 ? u : 0; padUp = I.up !== 0; } if (hit(0)) camOrHome(true); else if (hit(1)) droneOff(); else if (hit(5)) lookStorm(); }
    else if (atHome()) { if (hit(0) || hit(2)) useDeed(); else if (hit(1)) standUp(); }
    else if (hit(0)) camOrHome(true); else if (hit(1)) useDeed(); else if (hit(2)) useGear(); else if (hit(3)) duck(); else if (hit(4)) nextGear(); else if (hit(5)) lookStorm(); else if (hit(8)) openMap(); if (hit(9)) pauseOn();
  }
  else if (mode === 'vf') { aim(-(dz(g.axes[0]) + dz(g.axes[2] || 0)) * 9, -(dz(g.axes[1]) + dz(g.axes[3] || 0)) * 9); const z = val(7) - val(6); if (z) zoomTo(mm * Math.exp(z * .03)); if (hit(0)) shoot(); else if (hit(1)) vfOff(); else if (hit(9)) pauseOn(); }
}
