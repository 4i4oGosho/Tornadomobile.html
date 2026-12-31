/* ==================== 19 the camera: viewfinder, scoring, photos ==================== */
let vy = 0, vp = .12, mm = 18, lens = 1, kick = 0;                     // aim, tilt, focal length, chosen lens
const LENSES = [{ id: 'wide', a: 10, b: 18, name: '10–18' }, { id: 'std', a: 18, b: 50, name: '18–50' }, { id: 'tele', a: 70, b: 200, name: '70–200' }];
const hasLens = i => i === 1 || (i === 0 ? save.up.wide > 0 : save.up.tele > 0);
/* the photo is a 3:2 crop, upright on an upright phone, and leaves room for the controls around it */
const safe = { t: 0, r: 0, b: 0, l: 0 };
function crop() {
  if (W < H) { const top = safe.t + 50, room = Math.max(120, H - top - safe.b - 168), w = Math.min(W, room * 2 / 3), h = w * 1.5; return { w, h, x: (W - w) / 2, y: top + (room - h) / 2, up: true, s: H / 2 - top - room / 2 }; }
  const w = Math.min(W - 2 * (116 + Math.max(safe.l, safe.r)), H * 1.5), h = w / 1.5; return { w, h, x: (W - w) / 2, y: (H - h) / 2, up: false, s: 0 };
}
/* vertical field of view so that the long side of the crop matches a 23.5 mm wide sensor */
const fovOf = (c, mm) => 2 * Math.atan((c.up ? 23.5 : 15.67) / 2 / mm * (H / c.h)) * 180 / Math.PI, photoFov = () => fovOf(crop(), mm);

let vfFrom = 'drive';                                                  // where the camera was raised: drive, walk or drone
function vfOn() {
  if ((mode !== 'drive' && mode !== 'walk' && mode !== 'drone') || paused || !hunt) return; if (mode === 'walk' && (foot.fly || foot.shel || foot.busy)) return; if (hunt.film <= 0) { doris('empty', 2); return; }
  vfFrom = mode; mode = 'vf'; release(); vy = bearing(seer()) + (R() - .5) * .3; vp = vfFrom === 'drone' ? .02 : .16; kick = 0; hudMode(); snd.ui('up'); hintT = 0; tut.camera(true);
}
function vfOff() { if (mode !== 'vf') return; mode = vfFrom; camFirst = true; hudMode(); snd.ui('down'); tut.camera(false); vfT = performance.now(); }
/* without film the camera button leads home. Two taps, and not right after the last photo, so that nobody leaves by accident */
let vfT = 0, homeT = 0;
const homeBound = () => !!hunt && (hunt.film <= 0 || hunt.told) && (mode === 'drive' || mode === 'walk');   // nothing left to photograph
function camOrHome(key) {
  if (!homeBound() || paused) { vfOn(); return; } const now = performance.now(); if (now - vfT < 1200) return;
  if (!canLeave()) toast(`Get ${fmtDist(250)} away first`); else if (now - homeT < 4000) { homeT = 0; goHome(); } else { homeT = now; toast(`${key === true ? 'Press' : touch ? 'Tap' : 'Click'} again to head home`); }
}
function aim(dx, dy) { const k = cam.fov * Math.PI / 180 / H; vy += dx * k; vp = clamp(vp + dy * k, -.45, 1.25); }
function setLens(i) { if (!hasLens(i) || i === lens) return; lens = i; mm = clamp(mm, LENSES[i].a, LENSES[i].b); hudLens(); snd.ui('tick'); }

/* ---------- what is in the frame ---------- */
const lensMm = () => mm, _w = new V3(), vis3 = (x, y, z, c, m = 1) => { _w.set(x, y, z).applyMatrix4(cam.matrixWorldInverse); const depth = -_w.z; if (depth < .5) return null; _w.applyMatrix4(cam.projectionMatrix); const X = _w.x * W / c.w, Y = (_w.y * H - 2 * c.s) / c.h; return abs(X) < m && abs(Y) < m ? [X, Y, depth] : abs(X) < 4 && abs(Y) < 6 ? [X, Y, depth, 1] : null; };
const inF = q => !!q && q.length === 3;
/* the same rain formula as in the shaders */
function rainBetween(ax, az, bx, bz) { const C = U.uCore.value, l = hyp(bx - ax, bz - az) + 1e-3, dx = (bx - ax) / l, dz = (bz - az) / l, cx = C.x - ax, cz = C.y - az, t = cx * dx + cz * dz, p = cx * dz - cz * dx, r = C.z; return Math.exp(-p * p / (r * r)) * (smooth(-r, r, l - t) - smooth(-r, r, -t)) * C.w; }
/* by: who took it, drive, walk, drone or tripod */
function evalFrame(by = vfFrom, c = crop(), mm = lensMm()) {
  const ex = cam.position.x, ey = cam.position.y, ez = cam.position.z, d = hyp(tor.x - ex, tor.z - ez), gy = groundAt(tor.x, tor.z), s = { d, mm, ef: tor.ef, kind: tor.kind, vis: false, tags: [], phase: tor.t - tor.born < 14 ? 'form' : tor.rope > .35 ? 'rope' : 'mature' };
  const g = tor.g; let seen = 0, tot = 0, mid = null;
  if (g > .22) for (let i = 0; i <= 14; i++) { const h = i / 16; if (h < 1 - g) continue; tot++; const a = axisAt(h, time), q = vis3(tor.x + a[0], gy + h * TOP, tor.z + a[1], c); if (inF(q)) { seen++; if (!mid || abs(q[1]) < abs(mid[1])) mid = q; } }
  const inside = d < tor.r * .95 && g > .9; s.inside = inside; s.vis = seen >= 2 || (seen >= 1 && tot <= 3) || inside; s.x = mid ? mid[0] : 0;
  const base = vis3(tor.x, gy + 2, tor.z, c, .97); s.touch = s.vis && g > .96 && inF(base) && !inside;
  /* what stands between the camera and the funnel, and what could give it scale */
  const tb = Math.atan2(tor.x - ex, tor.z - ez), half = Math.tan(cam.fov * Math.PI / 360) * c.h / H; let block = 0, fg = null, fgA = 0; s.cow = false;
  for (const o of loaded) {
    const t = TYPES[o.k]; if (!(t.tag || t.big || t.hard) || gone.has(o.id)) continue; const dx = o.x - ex, dz = o.z - ez, q = hyp(dx, dz); if (q > 340 || q < 4) continue; const wd = (t.box ? Math.max(...t.box) : t.r) * o.s, hh = t.h * o.s;
    if (q < d && (t.big || t.hard) && abs(wrapA(Math.atan2(dx, dz) - tb)) < Math.atan(wd * .85 / q) && (o.y + hh - ey) / q > (gy + TOP * .33 - ey) / Math.max(d, 1)) block = 1;
    if (!t.tag) continue; const p = vis3(o.x, o.y + hh * .5, o.z, c, .98); if (!inF(p)) continue; const size = hh / q / (2 * half); if (t.cow && size > .035) s.cow = true;
    if (q < d - tor.r && size > .06 && size < .75 && size > fgA) { fgA = size; fg = t.tag; }
  }
  /* from outside, the own vehicle is the best yardstick there is */
  if (by !== 'drive' && !P.fly && P.hp > 0) { const q = hyp(P.x - ex, P.z - ez), p = q < d - tor.r && vis3(P.x, P.y + 1, P.z, c, .98), size = 2 / q / (2 * half); if (inF(p) && size > .035 && size < .8) { s.rig = true; if (size > fgA * .6) fg = carC.name; } }
  s.foot = by === 'walk'; s.sky = by === 'drone'; s.low = s.foot && foot.down; s.block = block; s.fg = fg; s.rain = rainBetween(ex, ez, tor.x, tor.z) > .55;
  if (s.vis && mid) { const aw = 2 * Math.atan(tor.r * (TU.uSh.value.x + TU.uSh.value.y) * .5 / Math.max(d, 1)), fw = 2 * Math.atan(half * c.w / c.h); s.fill = aw / fw; }
  s.thirds = s.vis && !inside && (abs(abs(s.x) - .333) < .11 || abs(s.x) < .07);
  for (const B of bolts) if (B.t > .02) { let n = 0; const y0 = height(B.x, B.z); for (let i = 0; i < 9; i++) if (inF(vis3(B.x, y0 + i * 45, B.z, c))) n++; if (n > 0) s.bolt = true; }
  let bits = 0; for (const k in debris) for (const o of debris[k].L) { if (o.l <= 0 || o.mode === 2 || o.amb) continue; const p = vis3(o.x, o.y, o.z, c); if (!inF(p)) continue; if (k === 'bit') bits++; else { bits += 2; const big = o.s / p[2] / half; if (k === 'cow' && big > .0028) s.flycow = true; if (k === 'car' && big > .0022) s.flycar = true; } }
  s.debris = bits >= 3; s.air = by === 'drive' && !!P.fly; s.flash = power > .9; const sh = U.uSunH.value, nt = moodKey === 'night';
  s.back = s.vis && !nt && moodKey !== 'teal' && !s.rain && (tor.x - ex) / (d || 1) * sh.x + (tor.z - ez) / (d || 1) * sh.y > .84;
  if (U.uBow.value > .45) { const sd = U.uSunD.value; let n = 0; for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) { _w.set(i / 3.2 * c.w / W, (j / 3.2 * c.h + 2 * c.s) / H, .5).unproject(cam).sub(cam.position).normalize(); if (_w.y > .02) { const a = Math.acos(clamp(-_w.dot(sd), -1, 1)) * 180 / Math.PI; if (abs(a - 41.3) < 3.2) n++; } } s.bow = n > 1; }
  s.dark = nt && !s.bolt && U.uFl.value < .16 && power <= 0 && !(save.gear.light && d < 300); return s;
}
/* price and captions. The second part of each entry is the bonus on top of the base price */
const BONUS = {
  touch: ['Touchdown', .25], thirds: ['Composition', .25], fill: ['Fills the frame', .2], bolt: ['Lightning', .8], debris: ['Debris', .4], fg: ['', .3], back: ['Backlit', .15], bow: ['Rainbow', .9], flash: ['Power flash', .5], flycow: ['Flying cow', 1.2], flycar: ['Flying car', .8], air: ['Airborne', 1.3], inside: ['Inside the vortex', 1.6], foot: ['On foot', .25], sky: ['Aerial view', .3], low: ['Low angle', .15]
};
const FRESH = ['bolt', 'debris', 'fg', 'bow', 'flash', 'flycow', 'flycar', 'air', 'inside'];
function price(s) {
  const tags = []; let k = 1; if (!s.vis) return { v: 0, tags, k };
  const near = clamp(260 / Math.max(s.d, 1), .25, 3.2); let v = (12 + s.ef * 11.5) * near;
  const L = Object.keys(BONUS).filter(b => b === 'fill' ? s.fill > .2 && s.fill < .85 && !s.inside : s[b]);
  for (const b of L) { const n = hunt.tags[b] || 0; k += BONUS[b][1] * (FRESH.includes(b) ? Math.pow(.78, n) : 1); tags.push(b === 'fg' ? cap(s.fg) + ' for scale' : BONUS[b][0]); }
  if (s.d < 150 && !s.inside) tags.unshift('Close-up'); v *= k * hunt.card.pay * carC.pay * (1 + hunt.rested);
  if (s.dark) { v *= .4; tags.push('Too dark'); } if (s.block) { v *= .5; tags.push('View blocked'); } else if (s.rain && !s.inside) { v *= .7; tags.push('Behind the rain'); }
  const p = s.auto ? null : hunt.last; if (p && time - p.time < 8 && abs(p.d - s.d) < s.d * .18 && abs(p.mm - s.mm) < s.mm * .35 && p.by === (s.sky ? 'drone' : 'me') && abs(wrapA(p.a - Math.atan2(cam.position.x - tor.x, cam.position.z - tor.z))) < .35 && !FRESH.some(b => s[b] && !p.set.includes(b))) { v *= .4; tags.push('Repeat'); s.repeat = true; }
  return { v: Math.round(v), tags, k, L };
}
const cap = t => t.charAt(0).toUpperCase() + t.slice(1);

/* ---------- taking the picture ---------- */
const MISS = ['Lovely field. No tornado in it.', 'The tornado is the large spinning thing.', 'Art. Unsellable, but art.', 'Weather, but not the right weather.', 'That is mostly sky.'];
let shotCv = null, prT = 0, fullCv = null;
/* copy the picture off the screen, pay for it and file it. by: as in evalFrame() */
function develop(s, { v, tags, L = [] }, c, by) {
  const src = ren.domElement, sx = src.width / W, sy = src.height / H, up = c.up, cw = up ? 320 : 480, ch = up ? 480 : 320;
  if (!shotCv) shotCv = document.createElement('canvas'); shotCv.width = cw; shotCv.height = ch; const g = shotCv.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(src, c.x * sx, c.y * sy, c.w * sx, c.h * sy, 0, 0, cw, ch);
  if (v <= 0) return null; hunt.sold++; save.stats.photos++; for (const b of L) hunt.tags[b] = (hunt.tags[b] || 0) + 1;
  if (by !== 'tripod') { const a = Math.atan2(cam.position.x - tor.x, cam.position.z - tor.z); if (!hunt.sides.some(q => abs(wrapA(q - a)) < 1.2)) hunt.sides.push(a); hunt.last = { time, d: s.d, mm: s.mm, a, by: by === 'drone' ? 'drone' : 'me', set: FRESH.filter(b => s[b]) }; }
  save.stats.maxEf = Math.max(save.stats.maxEf, Math.min(5, Math.round(s.ef))); photoAwards(s, v, by);
  const shot = { v, u: shotCv.toDataURL('image/jpeg', .74), tags, d: s.d, ef: Math.min(5, Math.round(s.ef)), kind: s.kind, set: L, fg: s.fg, up };
  if (v > hunt.best) { hunt.best = v; hunt.hero = shot; if (!fullCv) fullCv = document.createElement('canvas'); const w = Math.min(1200, Math.round(c.w * sx)), h = Math.round(w * c.h / c.w); fullCv.width = w; fullCv.height = h; fullCv.getContext('2d').drawImage(src, c.x * sx, c.y * sy, c.w * sx, c.h * sy, 0, 0, w, h); }
  hunt.shots.push(shot); save.seen[s.kind] = Math.max(save.seen[s.kind] || 0, v); hunt.earn += v; return shot;
}
/* contracts look at every picture, sold or not */
function jobShots(s, v) { for (const j of hunt.jobs) { const q = JOBS[j.k]; if (!j.done && ((q.any && q.any(s)) || (v > 0 && q.shot && q.shot(s)))) finishJob(j); } }
function shoot() {
  if (mode !== 'vf' || paused || !hunt || hunt.film <= 0) return; hunt.film--; snd.shutter(); buzz(18); draw();
  const s = evalFrame(), q = price(s), v = q.v, c = crop(); toastHold = c.up ? c.h < Math.min(W * .38, 190) * 1.5 + 300 : c.w < 2 * Math.min(W * .3, 230) + 260;
  if (develop(s, q, c, vfFrom)) { if (s.repeat) doris('repeat'); } else { hunt.misses = (hunt.misses || 0) + 1; if (s.cow) award('cow'); }
  jobShots(s, v);
  showPrint(shotCv, v, v ? q.tags : [s.cow && !s.vis ? 'A cow. A fine cow.' : tor.g < .22 ? 'No funnel yet. Patience.' : pick(MISS)]); hudNums(); blink(); if (v > 0) snd.cash(); kick = 1;
  tut.shot(v > 0); if (hunt.film === 3) doris('film3'); if (hunt.film <= 0) { doris('out', 2); clearTimeout(prT); prT = setTimeout(vfOff, 1100); }
}
function photoAwards(s, v, by) {
  award('first'); if (s.foot) award('boots'); if (s.sky) award('aerial'); if (by === 'tripod') award('selfie'); if (s.foot && s.d < 90) award('nerves'); if (s.d < 80) award('close'); if (s.flycow) award('moo'); if (s.bow) award('bow'); if (s.inside) award('inside'); if (s.ef >= 4.5) award('ef5'); if (s.air) award('airshot'); if (v >= 500) award('shot500');
  if (Object.keys(KINDS).every(k => save.seen[k] || k === s.kind)) award('kinds');
}

/* ---------- live hints in the viewfinder ---------- */
let hintT = 0;
function hints(dt) {
  if ((hintT -= dt) > 0) return; hintT = .11; const s = evalFrame(), q = price(s); hudHints(s, q);
  /* "go live": keep the tornado in the frame */
  hunt.live = s.vis && !s.block ? hunt.live + .11 : Math.max(0, hunt.live - .05);
}

/* ---------- camera ---------- */
const eye = new V3(0, 4, -10), tgt = new V3(); let camFirst = true, look = 0, lookT = 0, lockLook = false, view = 'menu', orbit = 0;
const HOOD = { pickup: [1.62, 1.05], van: [1.72, 1.72], dune: [1.7, .92], anvil: [1.86, 1.62], comet: [1.26, .95], nomad: [1.76, 2.3], brute: [1.70, 1.62], dish: [2.2, 2.75], titan: [2.62, 2.0] };
function camera(dt) {
  const as = W / H, por = as < 1, j = calm ? 0 : shake * .2, jx = (R() - .5) * j, jy = (R() - .5) * j; truck.visible = true; peeps.self = false; if (cage) cage.visible = !(mode === 'drive' && save.set.view === 'hood' && !P.fly); if (mode !== 'vf' && cam.view && cam.view.enabled) cam.clearViewOffset();
  if (mode === 'menu' || mode === 'end') { peeps.self = !!foot.pose; return stageCamera(dt, as); } if (mode === 'walk' || mode === 'yard') return footCamera(dt, por, jx, jy); if (mode === 'drone') return droneCamera(dt, por); if (mode === 'home') return homeCamera(dt, por);
  if (mode === 'vf') {
    const P = seer(); truck.visible = vfFrom !== 'drive'; if (vfFrom === 'drone') peeps.self = me === foot; cam.fov = photoFov(); const cs = crop().s; if (cs) cam.setViewOffset(W, H, 0, cs, W, H); else if (cam.view) cam.clearViewOffset(); kick = damp(kick, 0, 9, dt); const p = vp + kick * .012, wob = calm ? 0 : clamp((P.wind || 0) / 30, 0, 1) * .012, ax = vy + sin(time * 9) * wob, ap = p + sin(time * 11.3) * wob, y = P.y + (P === dr ? 0 : P === foot ? (foot.down ? .45 : 1.64) : P.fly ? .6 : 2.7);
    cam.position.set(P.x + jx * .3, y + jy * .3, P.z); cam.up.set(P.fly ? sin(time * 1.1) * .25 : 0, 1, 0); cam.lookAt(P.x + sin(ax) * cos(ap) * 10, y + sin(ap) * 10, P.z + cos(ax) * cos(ap) * 10); cam.up.set(0, 1, 0); camFirst = true;
  } else if (save.set.view === 'hood' && !P.fly) {
    const b = HOOD[carId.split(',')[0]] || HOOD.pickup, h = P.h, l = lookNow(dt), fx = sin(h), fz = cos(h); cam.fov = damp(cam.fov, (por ? 74 : 60) + clamp(P.v, 0, 45) * .3, camFirst ? 99 : 4, dt || .016); cam.position.set(P.x + fx * b[1] + jx * .5, P.y + b[0] - sin(P.pit) * b[1] + jy * .5, P.z + fz * b[1]); cam.up.set(-sin(P.rol) * fz, 1, sin(P.rol) * fx); cam.lookAt(cam.position.x + sin(h + l) * 10, cam.position.y + 1.1 - P.pit * 8, cam.position.z + cos(h + l) * 10); cam.up.set(0, 1, 0); camFirst = false;
  } else {
    const v = P.v || 0, l = lookNow(dt), h = P.fly ? bearing(P) : P.h + l, D = P.fly ? 15 : 8.3 + carC.len * .15 + (carC.high || 0); cam.fov = camFirst ? (por ? 70 : 56) : damp(cam.fov, (por ? 70 : 56) + clamp(v, 0, 45) * .3, 4, dt || .016);
    _p.set(P.x - sin(h) * D, P.y + 3.35 + (P.fly ? .05 : (carC.high || 0) * .6), P.z - cos(h) * D); _p.y = Math.max(_p.y, groundAt(_p.x, _p.z) + 1.3); if (!P.fly) dodge(_p);
    if (camFirst) eye.copy(_p); else { eye.x += P.vx * dt * .78; eye.z += P.vz * dt * .78; eye.lerp(_p, 1 - Math.exp(-dt * 9)); }
    cam.position.set(eye.x + jx, eye.y + jy, eye.z); if (P.fly) tgt.set(P.x, P.y + .5, P.z); else tgt.set(P.x + sin(h) * 9, P.y + 3.35 + (carC.high || 0) * .4, P.z + cos(h) * 9); cam.lookAt(tgt); camFirst = false;
  }
  cam.updateProjectionMatrix(); cam.updateMatrixWorld();
}
/* keep the camera out of buildings and rocks: shorten its arm until it is in the open */
let arm = 1;
function dodge(p, ox = P.x, oy = P.y + 2.2, oz = P.z, lo = .24) {
  let free = 1; const dx = p.x - ox, dy = p.y - oy, dz = p.z - oz, L = hyp(dx, dz);
  for (const o of nearObjs) {
    const t = TYPES[o.k]; if (!(t.big || t.hard) || gone.has(o.id)) continue; const bx = o.x - ox, bz = o.z - oz, far = L + (t.box ? hyp(t.box[0], t.box[1] + abs(t.off || 0)) : t.r * 1.45) * o.s + 1; if (bx * bx + bz * bz > far * far) continue;
    for (let k = .3; k <= free; k += .1) { const x = ox + dx * k - o.x, z = oz + dz * k - o.z, y = oy + dy * k; if (y > o.y + t.h * o.s + .3) continue; const ca = cos(o.a), sa = sin(o.a), lx = x * ca - z * sa, lz = x * sa + z * ca, m = .7; if (t.box ? abs(lx) < t.box[0] * o.s + m && abs(lz - (t.off || 0) * o.s) < t.box[1] * o.s + m : hyp(lx, lz) < (t.rad ? t.rad(Math.atan2(lz, lx)) : t.r) * o.s + m) { free = Math.max(lo, k - .1); break; } }
  }
  /* on foot the own vehicle is in the way as well */
  if (me === foot && truck.visible) for (let k = .2; k <= free; k += .1) if (oy + dy * k < P.y + carTop() && inCar(P, carC.len + .25, 1.3, ox + dx * k, oz + dz * k)) { free = Math.max(lo, k - .1); break; }
  arm = free < arm ? free : Math.min(free, arm + .012); p.x = ox + dx * arm; p.y = oy + dy * arm; p.z = oz + dz * arm;
}
/* looking around: drag on the screen, or tap the radar to look at the storm */
function lookNow(dt) {
  if (lockLook) { const w = wrapA(bearing(P) - P.h); look = damp(look, w, 6, dt); if ((lookT -= dt) < 0) lockLook = false; }
  else if (dragId === null && (lookT -= dt) < 0) look *= Math.exp(-dt * 4); return look;
}
function stageCamera(dt, as) {
  const por = as < 1; orbit += dt * (calm ? 0 : 1); const h = P.h; let a, D, y, ty, off = 0, fov;
  if (view === 'garage') {
    /* the vehicle turns slowly in the part of the screen that the sheet leaves free */
    a = h + .72 + (calm ? 0 : orbit * .10) + stageLook; if (por) { D = 13.2; y = 2.6; ty = -3.25; fov = 58; } else { const dock = Math.min(W * .54, 560) / W, tn = Math.tan(20 * Math.PI / 180) * as; fov = 40; D = Math.max(8.4, 4.2 / ((1 - dock) * tn)); y = 2.1; ty = .85; off = D * dock * tn; }
  }
  else if (view === 'end') { a = h + .6 + orbit * .05; D = 11; y = 3.4; ty = por ? 2 : 2.6; fov = por ? 66 : 48; }
  else { a = h + (por ? 2.86 : 2.72) + (calm ? 0 : sin(orbit * .11) * .10) + stageLook * .5; D = por ? 9.4 : 9.8; y = por ? 1.55 : 1.45; ty = por ? 3.1 : 2.6; fov = por ? 64 : 47; off = por ? .35 : D * .435 * as * .37; }
  const cx = P.x + sin(a) * D, cz = P.z + cos(a) * D; _p.set(cx, Math.max(P.y + y, groundAt(cx, cz) + .7), cz); if (camFirst) eye.copy(_p); else eye.lerp(_p, 1 - Math.exp(-dt * 3.2)); camFirst = false; stageLook = damp(stageLook, 0, dragId === null ? .5 : 0, dt);
  cam.fov = fov; cam.position.copy(eye); /* side offset leaves room for the text */ const rx = -cos(a), rz = sin(a); cam.lookAt(P.x + rx * off, P.y + ty, P.z + rz * off); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
}
let stageLook = 0;
