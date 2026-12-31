/* ==================== 22 interface: driving display, viewfinder, radar ==================== */
const setT = (id, t) => { const e = typeof id === 'string' ? $(id) : id; if (e.$t !== t) { e.$t = t; e.textContent = t; } };
const show = (id, on) => { const e = $(id); if (e.hidden === on) e.hidden = !on; };
const touch = matchMedia('(pointer:coarse)').matches || (!matchMedia('(pointer:fine)').matches && 'ontouchstart' in window);
const efN = () => Math.min(5, Math.max(0, Math.round(tor.ef))), frames = n => n + (n === 1 ? ' frame' : ' frames');

/* ---------- short messages ---------- */
/* on small screens the awards wait until the new photo has flown away, so that they do not cover its price */
let toastHold = false, toastQ = [];
function toastsGo() { toastHold = false; for (const q of toastQ.splice(0)) toast(...q); }
function toast(t, kind = '') {
  if (toastHold) { toastQ.push([t, kind]); return; }
  const b = $('toasts'); if ([...b.children].some(e => e.textContent === t)) return; const e = document.createElement('div'); e.className = 'toast ' + kind; e.textContent = t; b.append(e); while (b.children.length > 3) b.firstChild.remove(); layoutNotes(); setTimeout(() => { e.remove(); layoutNotes(); }, kind === 'award' ? 3600 : 2300);
}
function hudSay(t, who = 'DORIS') { setT('sayw', who); $('sayt').textContent = t; $('say').classList.add('on'); layoutNotes(); }
function hush() { sayT = sayP = 0; $('say').classList.remove('on'); if (jobsBack > 2 && mode !== 'vf' && !jobsOpen && $('tip').hidden) { jobsOpen = true; jobsT = Math.max(jobsBack, 6); jobsBack = 0; hudJobs(); } else layoutNotes(); }

/* ---------- the free part of the screen: hints, awards and the co-pilot only use what the buttons leave ---------- */
let jobsBack = 0;                                                      // seconds the contract list still had when it made room
const rects = L => L.map(k => $(k).getBoundingClientRect()).filter(r => r.width > 0);
/* free width between the things on the left and the things on the right, centered when there is plenty */
function span(L) { let a = safe.l + 8, b = W - safe.r - 8; for (const r of L) if (r.left + r.right < W) a = Math.max(a, r.right + 10); else b = Math.min(b, r.left - 10); const m = Math.min(W / 2 - a, b - W / 2); return m > 185 ? [W / 2 - m, W / 2 + m] : [a, b]; }
function layoutNotes() {
  if (!inHunt() && !atHome()) return; const o = $('over'), n = $('notes'), y = $('say'), drive = mode !== 'vf', wide = W >= H, talk = y.classList.contains('on');
  const low = rects(drive ? ['ring', 'sL', 'sR', 'stick', 'probe', 'swap', 'anchor', 'cam', 'brk', 'gas', 'spd', 'out', 'use', 'duck', 'up', 'down'] : ['zoomw']), high = rects(drive ? ['radar', 'ef', 'dist', 'hpb', 'rmap', 'cash', 'frames', 'pause', 'jobs'] : wide ? ['vtop'] : ['vtop', 'chips']);
  let a = safe.l + 8, b = W - safe.r - 8, c = Math.max(0, ...high.map(r => r.bottom)) + 10, foot = null;
  if (wide && drive) { [a, b] = span(high); c = safe.t + (H > 480 ? H * .16 : 10); foot = span(low); if (foot[1] - foot[0] < 240) foot = null; } else if (wide) { const q = crop(); a = q.x + 8; b = q.x + q.w - 8; }
  const d = Math.min(H, ...low.filter(r => r.right > a && r.left < b).map(r => r.top)) - 8, px = v => v.toFixed(1) + 'px', f = foot && Math.min(480, foot[1] - foot[0]);
  Object.assign(o.style, { left: px(a), top: px(c), width: px(b - a), height: px(Math.max(0, d - c)) }); o.classList.toggle('top', wide && drive && !foot); o.classList.toggle('foot', !!foot);
  Object.assign(y.style, foot ? { left: px((foot[0] + foot[1] - f) / 2), width: px(f) } : { left: '', width: '' });
  o.classList.remove('tight', 'small', 'solo'); const up = talk && !foot ? y.offsetHeight + 8 : 0, T = $('toasts'), full = () => n.offsetHeight + up > d - c; o.style.setProperty('--up', px(up)); if (!full() && b - a > 190) return;
  /* no room for everything: first the contract list closes, then the hint waits, then the older awards go */
  if (drive && jobsOpen) { jobsBack = jobsT; jobsOpen = false; hudJobs(); return; }
  if (up || T.firstChild) { o.classList.add('tight'); while (full() && T.children.length > 1) T.firstChild.remove(); if (up && full()) o.classList.add('solo'); if (up && full()) o.classList.add('small'); } else o.classList.add('small');
}

/* ---------- driving display ---------- */
const atHome = () => mode === 'yard' || mode === 'home';
function hudNums() { if (atHome()) setT('cash', cash(save.money)); if (!hunt) return; setT('cash', cash(hunt.earn)); setT('film', frames(hunt.film)); const c = $('cam'), out = hunt.film <= 0 || !!hunt.told; if (c.$o !== out) { c.$o = out; c.classList.toggle('home', out); c.setAttribute('aria-label', out ? 'Head home' : 'Camera'); } }
/* the gear button shows what is in hand; the button next to it goes through the bag */
function hudProbes() {
  if (!hunt) return; const L = bagNow(), s = inHand(), g = L.find(q => q.k === hunt[s]) || L[0], b = $('probe'); show('swap', L.length > 1 && (mode === 'drive' || mode === 'walk')); if (!g) { b.hidden = true; return; } hunt[s] = g.k;
  setT('probeN', g.n > 1 || g.k === 'probe' ? `${g.t} ×${g.n}` : g.t); b.setAttribute('aria-label', `${g.say}, ${g.n} left`); b.disabled = g.n < 1; const i = $('probeI'); if (i.$k !== g.k) { i.$k = g.k; i.setAttribute('d', g.i); }
}
let jobsOpen = true, jobsT = 0;
function hudJobs() {
  if (!hunt) return; const J = hunt.jobs, n = J.filter(j => j.done).length; const e = $('jobs'); e.setAttribute('aria-expanded', jobsOpen); e.textContent = ''; $('over').classList.toggle('jobs', jobsOpen);
  const row = (t, c, b, p) => { const s = document.createElement('span'); if (c) s.className = c; s.style.setProperty('--p', p + '%'); const q = document.createElement('div'); q.textContent = t + ' '; if (b) { const m = document.createElement('b'); m.textContent = b; q.append(m); } s.append(q); e.append(s); };
  if (jobsOpen) for (const j of J) row(jobText(j), j.done ? 'ok' : '', '+' + cash(j.b), Math.round(j.p * 100)); else row(`Contracts ${n} of ${J.length}`, n === J.length ? 'ok' : '', '', n / J.length * 100);
  layoutNotes();
}
function hudMode() {
  const d = mode === 'drive', w = mode === 'walk', a = mode === 'drone', v = mode === 'vf', h = atHome(), go = d || w || a, live = go || v, H = $('hud').classList, b = save.set.steer === 'buttons';
  show('hud', go || h); show('vf', v); show('over', live || h || mode === 'end'); $('over').classList.toggle('vf', v); H.toggle('fly', !!me.fly); for (const m of ['walk', 'drone', 'yard', 'home']) H.toggle(m, mode === m); H.toggle('hasanchor', d && !!(carC.anchor || carC.scan)); show('menu', mode === 'menu' && !sheetOpen); if (!live && !h) { $('tip').hidden = true; } if (v) { layoutVf(); hudLens(); setT('vxT', { drive: 'Drive', walk: 'Walk', drone: 'Fly' }[vfFrom]); }
  for (const id of ['radar', 'stat', 'frames', 'jobs', 'cam', 'rmap']) show(id, go); show('ring', d && !b); show('sL', d && b); show('sR', d && b); show('stick', !d); show('anchor', d && !!(carC.anchor || carC.scan)); setT('anchorT', carC.scan ? 'Scan' : 'Anchor'); show('probe', d || w); show('swap', false); show('brk', d); show('gas', d); show('duck', w); show('up', a); show('down', a); show('use', false); useK = ''; hudOut(true);
  document.body.classList.toggle('lefty', save.set.lefty); if (go || h) hudNums(); if (d || w) hudProbes(); sitHud(); layoutNotes();
}
/* standing still, the speed makes room for the door */
let stillT = 0, useK = '';
function hudOut(now) {
  const d = mode === 'drive', still = d && abs(P.v) < 1.2 && !P.air && !P.fly && !I.gas; if (!still) stillT = performance.now(); const on = mode === 'drone' || (still && (now || performance.now() - stillT > 350)), e = $('out');
  if (e.hidden !== on && !now) return; show('out', on); show('spd', d && !on); if (on) setT('outT', mode === 'drone' ? 'Land' : 'Get out'); if (!now) layoutNotes();
}
/* the big button on foot: whatever can be done right here */
function hudUse() {
  const q = foot.busy || (mode === 'walk' || atHome() ? deed : null), k = q ? q.label : '', e = $('use'); if (k !== useK) { useK = k; show('use', !!k); if (k) { setT('useT', k); e.setAttribute('aria-label', k); } layoutNotes(); }
  const p = foot.busy ? Math.round(foot.busy.t / foot.busy.T * 100) + '%' : '0%'; if (e.$p !== p) { e.$p = p; e.style.setProperty('--p', p); }
}
let radT = 0;
function hud(dt) {
  if (sayT > 0 && (sayT -= dt) <= 0) hush();
  const live = inHunt(), hp0 = me === foot ? foot.hp : P.hp, h = $('hurt').style, op = live ? (hurtT > 0 ? hurtO : hp0 < 25 ? .28 : 0) : 0; if (h.$o !== op) { h.$o = op; h.opacity = op; } const ck = live && me === P && seer() === P ? clamp((48 - P.hp) / 60, 0, .62) : 0, cr = $('crack').style; if (cr.$o !== ck) { cr.$o = ck; cr.opacity = ck; }
  if (atHome()) { hudUse(); return; } if (!live) return; { const now = performance.now(); if (now > bankT) { bankT = now + 2000; bank(); } } const n = efN(), formed = tor.g > .22 || tor.t > tor.born + tor.life;
  if (mode !== 'vf') {
    const e = $('ef'); setT(e, formed ? 'EF' + n : 'Forming'); if (e.dataset.n !== String(formed ? n : 0)) e.dataset.n = formed ? n : 0; setT('dist', fmtDist(Math.round(dT(seer()) / 5) * 5)); const hp = Math.round(mode === 'drone' ? dr.bat : hp0), hk = hp + mode; if (hudHp !== hk) { hudHp = hk; $('hp').style.width = hp + '%'; $('hpb').classList.toggle('low', hp < 35); $('hpb').classList.toggle('body', mode === 'walk'); }
    setT('kmh', String(fmtSpeed(P.v))); setT('unit', speedUnit()); if ((jobsT -= dt) < 0 && jobsOpen) { jobsOpen = false; hudJobs(); } if ((radT -= dt) < 0) { radT = .09; radar(); }
    $('anchor').classList.toggle('on', !!I.anchor); hudOut(); hudUse();
  } else { setT('vef', formed ? 'EF' + n : 'Forming'); setT('vd', fmtDist(Math.round(dT(seer()) / 5) * 5)); setT('vfr', String(hunt.film)); }
  tut.step(dt); tips.step(dt);
}
let hudHp = '', bankT = 0;

/* ---------- viewfinder ---------- */
function layoutVf() {
  const c = crop(), S = (id, o) => { const s = $(id).style; for (const k in o) s[k] = o[k] === null ? 'auto' : typeof o[k] === 'number' ? o[k].toFixed(1) + 'px' : o[k]; }; S('frame', { left: c.x, top: c.y, width: c.w, height: c.h });
  if (c.up) {                                                          /* upright phone: controls under the picture */
    const y = c.y + c.h; S('zoomw', { left: '7%', width: '86%', top: y + 10, bottom: null }); S('shut', { left: W / 2 - 42, right: null, top: y + 66 }); S('vx', { left: safe.l + 16, bottom: null, top: y + 82 }); S('lensb', { right: safe.r + 16, bottom: null, top: y + 82 }); S('vtop', { top: safe.t + 9 }); S('chips', { left: c.x + 6, width: c.w - 12, top: c.y + 9, maxHeight: Math.max(54, c.h * .34) }); $('chips').style.justifyContent = 'center'; S('print', { right: c.x + 12, top: c.y + 46 });
  } else {
    const side = c.x, zw = Math.min(c.w * .6, 400); S('zoomw', { left: (W - zw) / 2, width: zw, top: null, bottom: Math.max(safe.b, H - c.y - c.h) + 10 }); S('shut', { left: null, right: safe.r + Math.max(14, (side - safe.r - 84) / 2), top: H / 2 - 42 }); S('vx', { left: safe.l + 12, top: null, bottom: safe.b + 16 }); S('lensb', { right: safe.r + 12, top: null, bottom: safe.b + 16 });
    S('vtop', { top: Math.max(safe.t, c.y) + 9 }); S('chips', { left: safe.l + 10, width: Math.max(96, side - safe.l - 14), top: safe.t + 12, maxHeight: 'none' }); $('chips').style.justifyContent = 'flex-start'; S('print', { right: side + 12, top: c.y + 48 });
  }
}
/* one button walks through the lenses in the bag */
const bag = () => [0, 1, 2].filter(hasLens);
function hudLens() {
  const B = bag(), l = LENSES[lens]; show('lensb', B.length > 1); setT('lensn', l.name); const d = $('lensd'); d.textContent = ''; for (const i of B) { const e = document.createElement('i'); if (i === lens) e.className = 'on'; d.append(e); } $('lensb').setAttribute('aria-label', `Change lens, now ${l.name} mm`);
  $('zoom').value = Math.round(Math.log(mm / l.a) / Math.log(l.b / l.a) * 1000); setT('mm', Math.round(mm) + ' mm');
}
const nextLens = () => { const B = bag(); setLens(B[(B.indexOf(lens) + 1) % B.length]); };
function hudHints(s, q) {
  setT('est', q.v ? '≈ ' + cash(q.v) : '$0'); $('frame').classList.toggle('lock', s.vis && !s.block); const bad = { 'Too dark': 1, 'View blocked': 1, 'Behind the rain': 1, Repeat: 1 }, lv = hunt.jobs.some(j => j.k === 'live' && !j.done) ? `LIVE ${Math.min(8, Math.floor(hunt.live))}/8 s` : '', key = lv + '|' + q.tags.join('|');
  const c = $('chips'); if (c.$k !== key) { c.$k = key; c.textContent = ''; const add = (t, k) => { const e = document.createElement('span'); e.textContent = t; e.className = k; c.append(e); }; if (lv) add(lv, 'live'); for (const t of q.tags) add(t, bad[t] ? 'n' : 'y'); layoutNotes(); }
}
let printT = 0;
function showPrint(cv, v, tags) { const p = $('pc'), up = cv.height > cv.width; p.width = cv.width; p.height = cv.height; p.getContext('2d').drawImage(cv, 0, 0); $('print').classList.toggle('wide', !up); setT('pv', v ? cash(v) : 'No sale'); setT('pt', tags.slice(0, 5).join(', ')); $('print').classList.add('in'); clearTimeout(printT); printT = setTimeout(() => { $('print').classList.remove('in'); printT = setTimeout(toastsGo, 220); }, 1800); }
function blink() { const b = $('blink'); b.classList.remove('go'); void b.offsetWidth; b.classList.add('go'); }

/* ---------- radar ---------- */
const RNG = [540, 720, 900, 1150]; let echo = null, rctx = null;
/* a pixelated storm echo with a hook, drawn once per storm in world axes around the tornado */
function makeEcho() {
  const n = 104, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), im = x.createImageData(n, n), f = gradNoise2(12, seed & 1023), C = tor.core || { a: 0, d: 330, r: 220 }, m = 1040 / n, COL = [[18, '#1d6f8f'], [25, '#1f8f4d'], [33, '#2fb14a'], [40, '#e6cf2e'], [46, '#ee9a2a'], [52, '#dd3b22'], [59, '#b0174a'], [65, '#c44bd8']].map(([v, h]) => [v, parseInt(h.slice(1), 16)]);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const X = (i - n / 2 + .5) * m, Z = (j - n / 2 + .5) * m, q = hyp(X - sin(C.a) * C.d, Z - cos(C.a) * C.d) / C.r, rho = hyp(X, Z), th = wrapA(Math.atan2(X, Z) - C.a), k = (th < 0 ? th + TAU : th) / TAU, hook = Math.exp(-(((rho - (74 + k * 70)) / 30) ** 2)) * (1 - smooth(.62, .92, k)) * 50, v = Math.max(66 * Math.exp(-q * q * .8), hook) + f(i * .11, j * .11) * 15 + f(i * .3 + 5, j * .3) * 9; let col = 0; for (const [t, h] of COL) if (v > t) col = h; if (rho < 26 && v < 60) col = 0xdd3b22;
    const o = (j * n + i) * 4; im.data[o] = col >> 16; im.data[o + 1] = col >> 8 & 255; im.data[o + 2] = col & 255; im.data[o + 3] = col ? 205 : 0;
  }
  x.putImageData(im, 0, 0); echo = c;
}
function radar() {
  if (!rctx) rctx = $('rc').getContext('2d'); const x = rctx, S = 264, c = S / 2, up = save.up.radar, rg = RNG[up] * (carC.scan ? 1.5 : 1), k = c / rg, Q = seer(), qh = Q === foot ? foot.yaw : Q.h, s = sin(qh), co = cos(qh), at = (wx, wz) => { const dx = wx - Q.x, dz = wz - Q.z; return [c - (dx * co - dz * s) * k, c - (dx * s + dz * co) * k]; };
  x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#0a1416'; x.fillRect(0, 0, S, S); x.save(); x.beginPath(); x.arc(c, c, c, 0, TAU); x.clip();
  /* world axes, player in the middle, driving direction up */
  x.setTransform(-co * k, -s * k, s * k, -co * k, c, c); const px = Q.x, pz = Q.z, g = clamp(tor.t / 9, .25, 1) * (1 - smooth(tor.life + 6, tor.life + 18, tor.t - tor.born) * .8);
  if (region.coast) { x.fillStyle = '#12384a'; x.beginPath(); for (let i = -8; i <= 8; i++) { const z = pz + i * rg / 6; x.lineTo(-48 - warpU(z) - px, z - pz); } x.lineTo(-3000, rg * 2); x.lineTo(-3000, -rg * 2); x.fill(); }
  if (echo) { x.globalAlpha = g; x.imageSmoothingEnabled = false; x.drawImage(echo, tor.x - 520 - px, tor.z - 520 - pz, 1040, 1040); x.globalAlpha = 1; }
  const u0 = Math.round((px + warpU(pz)) / 200), v0 = Math.round((pz + warpV(px)) / 200), n = Math.ceil(rg / 200) + 1; x.lineCap = 'round';
  for (const paved of [0, 1]) { x.strokeStyle = paved ? '#e8eee9' : '#8f8266'; x.lineWidth = (paved ? 2.6 : 1.6) / k; x.globalAlpha = paved ? .82 : .5; x.beginPath(); for (let i = -n; i <= n; i++) { if (((u0 + i) & 1 ? 0 : 1) === paved && !(region.coast && u0 + i < 0)) for (let j = -7; j <= 7; j++) { const z = pz + j * rg / 6; x[j === -7 ? 'moveTo' : 'lineTo']((u0 + i) * 200 - warpU(z) - px, z - pz); } if (((v0 + i) & 1 ? 0 : 1) === paved) for (let j = -7; j <= 7; j++) { let X = px + j * rg / 6; if (region.coast) X = Math.max(X, -warpU(pz)); x[j === -7 ? 'moveTo' : 'lineTo'](X - px, (v0 + i) * 200 - warpV(X) - pz); } } x.stroke(); }
  x.globalAlpha = 1; x.setTransform(1, 0, 0, 1, 0, 0); x.strokeStyle = '#ffffff2e'; x.lineWidth = 1.5; for (const q of [.33, .66]) { x.beginPath(); x.arc(c, c, c * q, 0, TAU); x.stroke(); }
  /* sweep */ if (!calm) { const a = performance.now() / 1000 * 2.1 % TAU; x.save(); x.translate(c, c); x.rotate(a); for (let i = 0; i < 7; i++) { x.fillStyle = `rgba(160,255,190,${.13 - i * .018})`; x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, c, -.09 * (i + 1), -.09 * i); x.fill(); } x.restore(); }
  /* farms: yellow when the storm is heading for them and nobody has warned them */
  for (const o of loaded) { if (!o.farm || gone.has(o.id)) continue; const [a, b] = at(o.x, o.z); if (hyp(a - c, b - c) > c - 8) continue; const dx = o.x - tor.x, dz = o.z - tor.z, al = dx * sin(tor.h) + dz * cos(tor.h), of = abs(dx * cos(tor.h) - dz * sin(tor.h)), w = hunt && hunt.warned.has(o.id); x.fillStyle = w ? '#8fd8a0' : al > -30 && al < 420 && of < 95 + tor.r ? '#ffd23a' : '#c9d3cf'; x.strokeStyle = '#0a1416'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(a - 7, b); x.lineTo(a, b - 7); x.lineTo(a + 7, b); x.lineTo(a + 5, b); x.lineTo(a + 5, b + 7); x.lineTo(a - 5, b + 7); x.lineTo(a - 5, b); x.closePath(); x.stroke(); x.fill(); }
  if (up > 1 && hunt && hunt.card.hail && hunt.hx && tor.t > tor.born) { const [a, b] = at(hunt.hx, hunt.hz); x.strokeStyle = '#e59cff'; x.lineWidth = 3; x.setLineDash([5, 5]); x.beginPath(); x.arc(a, b, 105 * k, 0, TAU); x.stroke(); x.setLineDash([]); }
  for (const p of probes) if (p.on) { const [a, b] = at(p.x, p.z); x.fillStyle = '#ff7a2b'; x.strokeStyle = '#fff'; x.lineWidth = 2.5; x.beginPath(); x.arc(a, b, 6, 0, TAU); x.fill(); x.stroke(); }
  marks(x, at, c);
  const [tx, tz] = at(tor.x, tor.z), L = hyp(tx - c, tz - c) || 1, m = Math.min(L, c - 17), ax = c + (tx - c) / L * m, ay = c + (tz - c) / L * m;
  if ((up > 0 || hunt.path > time) && tor.g > .3) { const [ex, ey] = at(tor.x + tor.vx * 22, tor.z + tor.vz * 22); x.strokeStyle = '#fff'; x.lineWidth = 4; x.setLineDash([8, 7]); x.beginPath(); x.moveTo(tx, tz); x.lineTo(ex, ey); x.stroke(); x.setLineDash([]); }
  const on = tor.g > .22 || sin(time * 6) > -.2; if (on) { x.fillStyle = '#fff'; x.beginPath(); x.moveTo(ax - 14, ay - 12); x.lineTo(ax + 14, ay - 12); x.lineTo(ax, ay + 14); x.fill(); x.fillStyle = tor.g > .22 ? '#cf2415' : '#d58a12'; x.beginPath(); x.moveTo(ax - 9, ay - 9); x.lineTo(ax + 9, ay - 9); x.lineTo(ax, ay + 8); x.fill(); }
  x.save(); x.translate(c, c); if (Q.fly) x.rotate(time * 5); x.fillStyle = Q === P ? '#ff7a2b' : '#7fd0ff'; x.strokeStyle = '#fff'; x.lineWidth = 3; x.beginPath(); x.moveTo(0, -14); x.lineTo(10, 10); x.lineTo(0, 5); x.lineTo(-10, 10); x.closePath(); x.stroke(); x.fill(); x.restore(); x.restore();
}

/* ---------- first hunt: one hint at a time. The hints follow the player, not the other way round ---------- */
const tut = {
  on: false, k: '', t: 0, n: 0, knows: false, told: false,
  T: {
    gas: [touch ? 'Hold Gas to drive.' : 'Hold W or the up arrow to drive.', 'gas'], steer: [touch ? 'Slide the wheel to steer. Let go and the truck keeps its lane.' : 'Steer with A and D or the arrows. Let go and the truck keeps its lane.', 'ring'],
    radar: [`The triangle on the radar is the tornado. ${touch ? 'Tap' : 'Click'} the radar to look at it.`, 'radar'], closer: ['Drive toward the red triangle on the radar.', 'radar'], cam: [touch ? 'There it is. Tap the camera.' : 'There it is. Press Space or click the camera.', 'cam'],
    frame: [touch ? 'Time slows down. Drag to aim, slide to zoom, then press the shutter.' : 'Time slows down. Drag to aim, scroll to zoom, then press Space.', ''], done: ['Closer pays more. Too close pays the scrapyard.', '']
  },
  start() { this.on = true; this.knows = this.told = false; this.k = ''; this.go('gas'); },
  go(k) {
    if (!this.on) return; this.mark(false); this.k = k; this.t = 0; this.n = 0; const T = this.T[k];
    if (T && jobsOpen) { jobsOpen = false; hudJobs(); } else if (k === 'wait' && !this.told) { this.told = jobsOpen = true; jobsT = 11; hudJobs(); }   // first the pedals, then the paperwork
    $('tip').hidden = !T; if (T) { setT('tip', T[0]); this.mark(true); } layoutNotes();
  },
  mark(on) { const T = this.T[this.k]; if (T && T[1]) { const id = T[1] === 'ring' && save.set.steer === 'buttons' ? 'sL' : T[1]; $(id).classList.toggle('pulse', on); } },
  /* what the player does moves the hints along */
  looked() { this.knows = true; if (this.on && this.k === 'radar') this.go('wait'); },
  camera(open) { if (!this.on || this.k === 'done') return; if (open) { if (sayP < 3) hush(); this.go('frame'); } else if (this.k === 'frame') this.go('wait'); },
  shot(sold) { if (this.on && this.k === 'frame' && sold) this.go('done'); },
  free: k => ['form', 'touch', 'start', 'near', 'hail', 'gone', 'rope'].includes(k) && !['cam', 'frame', 'done'].includes(tut.k),
  stop() { this.mark(false); this.on = false; this.k = ''; $('tip').hidden = true; layoutNotes(); },
  step(dt) {
    if (!this.on) return; this.t += dt; const k = this.k, up = tor.g > .93 && tor.g > tor.rope, d = dT();
    if (k !== 'cam' && k !== 'frame' && k !== 'done' && up && d < 460 && (mode === 'drive' || mode === 'walk') && !me.fly) return this.go('cam');
    if (k === 'gas') { if (P.v > 9) this.go('steer'); }
    else if (k === 'steer') { this.n += abs(P.st) > .3 ? dt : 0; if ((this.n > .7 && this.t > 2) || this.t > 9) this.go(this.knows ? 'wait' : 'radar'); }
    else if (k === 'radar') { if (this.t > 9) this.go('wait'); }
    else if (k === 'wait') { if (this.t > 7 && up && d >= 460) this.go('closer'); }
    else if (k === 'closer') { if (this.t > 14) this.go('wait'); }
    else if (k === 'cam') { if (d > 620 || tor.g < .5) this.go('wait'); }
    else if (k === 'done' && this.t > 6.5) { this.stop(); save.tut = true; store(); }
  }
};
