/* ==================== 30 devices: a video camera, action cameras and radars. Bought once, carried, mounted, upgraded ==================== */
Object.assign(SHOPG, {
  video: ['Video camera', 'Film from the viewfinder and get paid by the second. HD, then 4K, then cinema: longer clips, better rates.', [450, 1600, 4200]],
  acam: ['Action cameras', 'One per level. Mount them on the vehicle or leave them outside. They film by themselves.', [260, 520, 980]],
  sensor: ['Camera sensors', 'All footage pays 30% more with each level.', [320, 850, 1900]],
  pod: ['Portable radars', 'One per level. On the roof or in a field, a radar reads the storm and is paid for it.', [900, 2100]],
  beam: ['Radar electronics', 'Portable radars reach 250 m farther and pay 35% more with each level.', [600, 1500, 3400]]
});
Object.assign(GEAR, {
  acam: { t: 'Cam', say: 'Set up an action camera', any: 1, n: () => spare('acam'), use: () => placeDevice('acam'), i: 'M4 3h13v10H4zM18 6l5-3v10l-5-3zM8 14h4l3 6h-2.5l-2.5-4.5-2.5 4.5H5z' },
  pod: { t: 'Radar', say: 'Set up a radar', any: 1, n: () => spare('pod'), use: () => placeDevice('pod'), i: 'M3 2c0 7 5 12 12 12l-4-4 5-6-2-1.5-5 6zM11 14h3l3 6H8z' }
});
const DEVN = { acam: 'camera', pod: 'radar' }, SLOTS = { hood: 'Hood', roof: 'Roof', side: 'Side', tail: 'Tail' };
const spare = k => save.gear[k] - save.dev.filter(q => q.k === k).length, onCar = s => save.dev.find(q => q.on === s);
Object.assign(LINES, {
  devset: { cd: 14, L: ['It films by itself now. I have always wanted a colleague.', 'Camera running. If it survives, it gets the credit.', 'Mounted. It sees everything, including your driving.'] }, podset: { cd: 14, L: ['The radar is up. It says there is weather.', 'Scanning. The storm has agreed to nothing.', 'A second radar. Now I have someone to disagree with.'] },
  devgone: { cd: 5, L: ['The storm has taken our equipment. Someone will mail it back. They always do.', 'It is airborne. The footage should be remarkable.'] }, clip: { cd: 40, L: ['The network bought it. They asked for less breathing.', 'Good footage. You can hardly hear the screaming.'] }
});
Object.assign(AWARDS, { clip: ['Rolling', 'Sell a video of a tornado.'], rigged: ['Film Crew', 'Fill all four mounts on your vehicle.'], doppler: ['Second Opinion', 'Earn $300 with portable radars in one storm.'], camin: ['Lost Footage', 'Let a tornado take one of your cameras.'] });

/* ---------- models ---------- */
Object.assign(THINGS, {
  acam: [8, () => mk([[cyl(.055, .07, .03, 16), '#17191a', [0, .015, 0], [0, 0, 0], { s: 1, g: .5 }], [beam([0, .03, 0], [0, .12, .02], .02), '#2b2f31'], [cyl(.022, .022, .05, 10).rotateZ(Math.PI / 2), '#c9cfcf', [0, .12, .02], [0, 0, 0], { g: .8 }], [cbox(.11, .078, .056, .012), '#1c2021', [0, .18, .02], [0, 0, 0], { g: .45 }], [cyl(.027, .03, .022, 18).rotateX(Math.PI / 2), '#0a0c0d', [-.024, .188, .056], [0, 0, 0], { s: 1, g: .9 }], [cyl(.018, .018, .004, 16).rotateX(Math.PI / 2), '#35607c', [-.024, .188, .068], [0, 0, 0], { g: 1 }], [box(.03, .02, .003), '#5b6365', [.028, .20, .049], [0, 0, 0], { g: .8 }], [sph(.006, 6, 4), '#ff2a1a', [.028, .165, .05], [0, 0, 0], { e: 6 }]], { ao: 0 })],
  acamleg: [4, () => mk([...[0, 1, 2].map(i => [beam([0, 1.06, 0], [sin(i * TAU / 3 + Math.PI) * .42, 0, cos(i * TAU / 3 + Math.PI) * .42], .020), '#24292b']), [cyl(.03, .03, .10, 10), '#2b2f31', [0, 1.09, 0], [0, 0, 0], { s: 1, g: .5 }], [cyl(.012, .012, .34, 8), '#8d9694', [0, .92, 0], [0, 0, 0], { g: .8 }], [cbox(.16, .10, .10, .02), '#c8501e', [0, .10, 0]]], { ao: 0 })],
  pod: [4, () => mk([[cbox(.52, .05, .52, .02), '#2b2f31', [0, .035, 0], [0, 0, 0], { g: .4 }], [cyl(.23, .25, .10, 28), '#cfd4d1', [0, .11, 0], [0, 0, 0], { s: 1, g: .5 }], [cyl(.235, .235, .015, 28), '#c8501e', [0, .165, 0], [0, 0, 0], { s: 1 }], ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => [cyl(.025, .03, .03, 10), '#17191a', [a * .21, .012, b * .21]])], { ao: 0 })],
  podhead: [4, () => mk([[cyl(.035, .045, .10, 12), '#59625f', [0, .05, 0], [0, 0, 0], { s: 1, g: .6 }], [cbox(.60, .20, .055, .02), '#eceee9', [0, .19, .035], [0, 0, 0], { g: .4 }], [box(.54, .012, .004), '#b9c1bf', [0, .19, .064]], [box(.54, .012, .004), '#b9c1bf', [0, .23, .064]], [box(.54, .012, .004), '#b9c1bf', [0, .15, .064]], [cbox(.18, .14, .10, .02), '#3d4547', [0, .18, -.045], [0, 0, 0], { g: .4 }], [beam([-.24, .13, -.01], [0, .10, -.05], .012), '#59625f'], [beam([.24, .13, -.01], [0, .10, -.05], .012), '#59625f']], { ao: 0 })],
  podleg: [3, () => mk([...[0, 1, 2].map(i => [beam([0, 1.30, 0], [sin(i * TAU / 3) * .62, 0, cos(i * TAU / 3) * .62], .034), '#c9a227']), [cyl(.10, .10, .06, 16), '#2b2f31', [0, 1.31, 0], [0, 0, 0], { s: 1 }], [cbox(.34, .26, .22, .03), '#2f3b3f', [.02, .14, .02], [0, 0, 0], { g: .3 }], [box(.20, .02, .005), '#8fffa0', [.02, .20, .132], [0, 0, 0], { e: 2 }], [beam([.06, .26, .02], [.02, 1.28, 0], .009), '#17191a']], { ao: 0 })]
});

/* ---------- where they sit on the vehicle: the sheet metal is measured from above ---------- */
let slotKey = '', slotAt = {};
function slots() {
  if (slotKey === carId) return slotAt; slotKey = carId; slotAt = {}; const L = carC.len, e = Math.sign(carC.eye[0] || -1), w = carC.wheel.x, m = new T3.Mesh(truck.body.children[0].geometry, new T3.MeshBasicMaterial({ side: T3.DoubleSide })), ray = new T3.Raycaster(); m.updateMatrixWorld();
  for (const [k, x, z, a] of [['hood', -e * .34, L * .66, 0], ['roof', -e * .34, carC.eye[2] - .42, 0], ['side', e * w * .62, carC.eye[2] - .35, e * Math.PI / 2], ['tail', -e * .4, -L * .84, Math.PI]]) { ray.set(new V3(x, 7, z), new V3(0, -1, 0)); const h = ray.intersectObject(m)[0]; slotAt[k] = { x, z, a, y: h ? h.point.y : 1.2 }; }
  return slotAt;
}
let rig3 = null, rigKey = '';
/* the things on the vehicle are part of its model, so they lean and fly with it */
function dressTruck() {
  if (!truck || !truck.body) return; const key = carId + save.dev.map(q => q.k + q.on).join(); if (key === rigKey && rig3 && rig3.parent === truck.body) return; rigKey = key; if (rig3 && rig3.parent) rig3.parent.remove(rig3); rig3 = new T3.Group(); rig3.heads = []; truck.body.add(rig3); const S = slots();
  for (const q of save.dev) { const s = S[q.on]; if (!s) continue; const g = new T3.Group(); g.position.set(s.x, s.y - .008, s.z); g.rotation.y = s.a; rig3.add(g); const add = k => { const m = new T3.Mesh(cached('dev' + k, THINGS[k][1]), objMat); m.layers.enable(1); m.renderOrder = 5; g.add(m); return m; }; add(q.k); if (q.k === 'pod') { const h = add('podhead'); h.position.y = .17; rig3.heads.push(h); } else g.scale.setScalar(1.25); }
}

/* ---------- putting them up and taking them down ---------- */
const worn = new WeakMap(), live = q => { let v = worn.get(q); if (!v) worn.set(q, v = { sum: 0, all: 0, left: 2, cool: 2, d: 1e9 }); return v; };
/* where a device is right now, and where it looks */
function whereIs(q) { if (q.on === 'ground') return { x: q.x, z: q.z, y: height(q.x, q.z) + (q.k === 'pod' ? 1.5 : 1.2), a: q.a }; const s = slots()[q.on], [x, z] = placeAt(P, s.x, s.z); return { x, z, y: P.y + truck.body.lift + s.y + .2, a: P.h + s.a }; }
const devName = q => (q.on === 'ground' ? 'Field' : SLOTS[q.on]) + ' ' + DEVN[q.k];
function placeDevice(k) {
  if (nearCar(1.7) && P.hp > 0) {
    const S = slots(), free = Object.keys(SLOTS).filter(s => !onCar(s)).map(s => { const [x, z] = placeAt(P, S[s].x, S[s].z); return [s, hyp(x - foot.x, z - foot.z) + (s === 'roof' ? k === 'pod' ? -4 : 2.5 : 0)]; }).sort((a, b) => a[1] - b[1])[0];
    if (!free) { toast('All four mounts are taken'); return; } mount(free[0], k); toast(`${cap(DEVN[k])} mounted: ${SLOTS[free[0]].toLowerCase()}`, 'good');
  } else {
    const [x, z] = inFront(1.2); if (blocked(x, z, .35) || height(x, z) < -.4) { toast('No room here'); return; } save.dev.push({ k, on: 'ground', at: yardOf, x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, a: Math.round(foot.yaw * 100) / 100 }); toast(`${cap(DEVN[k])} set up. It stays until you take it`, 'good');
  }
  snd.drop(); buzz(18); store(); doris(k === 'pod' ? 'podset' : 'devset', 2);
}
function mount(s, k) { save.dev = save.dev.filter(q => q.on !== s); if (k) save.dev.push({ k, on: s }); dressTruck(); if (Object.keys(SLOTS).every(onCar)) award('rigged'); }
function takeDevice(q) { save.dev = save.dev.filter(o => o !== q); dressTruck(); store(); snd.ui('up'); hudProbes(); toast(`${cap(DEVN[q.k])} back in the bag`); }
/* in the garage: one button per mount, each tap puts the next thing there */
function nextMount(s) { const has = onCar(s), L = [null, 'acam', 'pod'], now = has ? has.k : null; if (has) save.dev = save.dev.filter(q => q !== has); let k = now; for (let i = 0; i < 3; i++) { k = L[(L.indexOf(k) + 1) % 3]; if (!k || spare(k) > 0) break; } mount(s, k); store(); }
const mountsHtml = () => { const out = save.dev.filter(q => q.on === 'ground').length, any = save.gear.acam + save.gear.pod; return `<div class="item"><h3>Mounts on the vehicle</h3><span></span><p>${any ? 'Tap a mount to change what is on it. In the field, stand next to the vehicle and use the gear button.' : 'Buy an action camera or a portable radar below, and it can ride here.'}</p><div class="mounts">${Object.entries(SLOTS).map(([s, n]) => { const q = onCar(s); return `<button class="btn plain" data-a="mount" data-v="${s}" ${any ? '' : 'disabled'} aria-label="${n}: ${q ? DEVN[q.k] : 'empty'}"><b>${n}</b><span>${q ? cap(DEVN[q.k]) : 'Empty'}</span></button>`; }).join('')}</div>${out ? `<button class="btn plain" style="width:100%;margin-top:8px" data-a="collect">Collect ${out === 1 ? 'the one' : `all ${out}`} left outside</button>` : ''}</div>`; };
function devAct(a, v) { if (a === 'mount') nextMount(v); else if (a === 'collect') { save.dev = save.dev.filter(q => q.on !== 'ground'); store(); toast('Everything is back in the bag'); } else return false; openGarage(); return true; }
/* the ones on the vehicle are offered only while somebody looks at them, or the doors would be hard to use */
function deviceDeeds(offer, far) {
  for (const q of save.dev) {
    if (q.on === 'ground') { if (q.at === yardOf) offer(far(q.x, q.z), 1.8, .8, `Take the ${DEVN[q.k]}`, () => { face(q.x, q.z); takeDevice(q); }); continue; } if (q.on === 'lost' || P.fly || !nearCar(1.7)) continue;
    const w = whereIs(q), dx = w.x - foot.x, dy = w.y - foot.y - 1.62, dz = w.z - foot.z, l = hyp(dx, dy, dz) || 1, c = cos(foot.tilt); if (l < 3 && (dx * sin(foot.yaw) * c + dy * sin(foot.tilt) + dz * cos(foot.yaw) * c) / l > .982) offer(0, 1, 4, `Take the ${DEVN[q.k]}`, () => takeDevice(q));
  }
}

/* ---------- they work by themselves ---------- */
const senseK = () => 1 + save.gear.sensor * .3, tired = n => 1 / (1 + n / 900);
function deviceStep(dt) {
  if (rig3) for (const h of rig3.heads) h.rotation.y = time * 2.6; if (!hunt || !wx.on || tor.g < .4 || !save.dev.length) return; const H = hunt; if (H.dev === undefined) H.dev = H.podPay = 0;
  for (const q of save.dev.slice()) {
    if (q.on === 'lost' || (q.on === 'ground' && q.at !== yardOf)) continue; const w = whereIs(q), v = live(q); if (v.h !== H) Object.assign(v, { h: H, sum: 0, left: 2, d: 1e9, cool: 2 }); const d = hyp(tor.x - w.x, tor.z - w.z); v.w = w; v.busy = false;
    if (q.k === 'acam') { if (d < 560 && abs(wrapA(Math.atan2(tor.x - w.x, tor.z - w.z) - w.a)) < 1.15) { v.busy = true; v.sum += dt * (.5 + tor.ef * .45) * clamp(260 / d, .3, 3) * senseK() * tired(H.dev); } }
    else { const reach = 700 + save.gear.beam * 250; if (d < reach && (q.on === 'ground' || abs(P.v) < 1.5)) { v.busy = true; v.sum += dt * (.8 + tor.ef * .5) * clamp(1.4 - d / reach, .4, 1.1) * (1 + save.gear.beam * .35) * tired(H.dev); H.path = Math.max(H.path || 0, time + 3); } }
    if (v.sum >= 40) { const n = bonus(v.sum); v.sum = 0; H.dev += n; earn(n, devName(q)); if (q.k === 'pod' && (H.podPay += n) >= 300) award('doppler'); }
    /* some come home by mail */
    const hit = q.on === 'ground' ? d < tor.r * .8 && tor.ef > .9 && tor.g > .8 : P.fly && !v.rolled; if (q.on !== 'ground') { if (!P.fly) v.rolled = false; else if (hit) { v.rolled = true; if (R() > .3) continue; } } if (!hit) continue;
    if (q.k === 'acam') { earn(bonus((60 + tor.ef * 25) * senseK()), 'Footage from inside'); award('camin'); } else if (v.sum > 8) earn(bonus(v.sum), 'Last radar data'); toss('bit', w.x, w.z, 1, '#2b2f31'); q.on = 'lost'; q.day = save.day; delete q.x; delete q.z; dressTruck(); store(); toast(`${cap(DEVN[q.k])} carried off. It comes back tomorrow`); doris('devgone', 2); hudProbes();
  }
}
/* finders are honest here */
function mailBack() { const n = save.dev.filter(q => q.on === 'lost').length; if (!n) return; save.dev = save.dev.filter(q => q.on !== 'lost'); toast(n > 1 ? 'Your lost equipment came with the mail' : 'Your lost device came with the mail', 'good'); }
/* cameras that could take a still for the album right now */
const stillCams = () => save.dev.filter(q => q.k === 'acam' && worn.has(q) && live(q).busy && live(q).w).map(q => { const v = live(q); v.x = v.w.x; v.z = v.w.z; v.y = v.w.y - 1.42; v.name = devName(q); return v; });
function drawDevices() { for (const q of save.dev) if (q.on === 'ground' && q.at === yardOf && hyp(q.x - seer().x, q.z - seer().z) < 160) { const y = height(q.x, q.z); if (q.k === 'pod') { put('podleg', q.x, y, q.z, q.a); put('pod', q.x, y + 1.30, q.z, q.a); put('podhead', q.x, y + 1.47, q.z, time * 2.6); } else { put('acamleg', q.x, y, q.z, q.a); put('acam', q.x, y + 1.10, q.z, q.a, 1.25); } } }
function deviceMarks(dot) { for (const q of save.dev) if (q.on === 'ground' && q.at === yardOf) dot(q.x, q.z, q.k === 'pod' ? '#8fd8a0' : '#ff9a5a', 5, '#0a1416'); }

/* ---------- the video camera: a second mode of the viewfinder ---------- */
const vid = { on: false, dt: 0, rec: 0, sum: 0, best: 0, ay: 0, ap: 0, calm: 1, sight: null };
const CLIP = [0, 30, 60, 120], VRATE = [0, 1, 1.5, 2.2], VNAME = ['', 'HD', '4K', 'Cinema'];
function hudVid() { const b = $('vidb'), has = save.gear.video > 0; if (!has) vid.on = false; show('vidb', has); b.setAttribute('aria-pressed', vid.on); b.setAttribute('aria-label', vid.on ? 'Switch to photos' : 'Switch to video'); $('vf').classList.toggle('vid', vid.on); $('vf').classList.toggle('rec', vid.rec > 0); $('shut').setAttribute('aria-label', !vid.on ? 'Take photo' : vid.rec ? 'Stop recording' : 'Start recording'); }
function setVid(on) { if (mode !== 'vf' || !save.gear.video) return; if (vid.rec) cutClip(); vid.on = on === undefined ? !vid.on : on; if (!vid.on && hunt.film <= 0) { vid.on = true; toast('No film left. Video needs none'); } snd.ui('tick'); hintT = 0; hudVid(); tips.show('video'); }
function rollClip() { if (vid.rec) { cutClip(); return; } Object.assign(vid, { rec: 1e-3, dt: 0, sum: 0, best: 0, ay: vy, ap: vp, calm: 1, sight: null, torn: false }); snd.beep(880, .07); buzz(15); hudVid(); }
/* the clip is sold when it ends, whatever ends it */
function cutClip() {
  if (!vid.rec) return; const t = vid.rec, v = Math.round(vid.sum); vid.rec = 0; snd.beep(520, .07); buzz(15); hudVid(); if (v < 1 || t < 1.5) { toast(t < 1.5 ? 'Too short to sell' : 'Nothing on it that anybody would buy'); return; }
  if (hunt) hunt.vid = (hunt.vid || 0) + v; if (vid.torn) { award('clip'); save.stats.clips++; doris('clip'); } earn(v, `${VNAME[save.gear.video]} video, ${Math.round(t)} s`);
}
/* one look at the frame: what a second of it is worth */
function vidHints(dt) {
  const s = evalFrame(); s.auto = true; const sc = s.vis ? null : scenic(s, crop()), q = sc ? priceSight(sc) : price(s), turn = (abs(wrapA(vy - vid.ay)) + abs(vp - vid.ap)) / Math.max(dt, .02); vid.ay = vy; vid.ap = vp; vid.calm = damp(vid.calm, turn < .22 ? 1 : 0, 3, dt); const still = vid.calm > .6, shaky = vid.calm < .25;
  const seen = sc && (hunt.clips = hunt.clips || {})[sc.k] > 20, rate = seen ? 0 : q.v * (sc ? .025 : .05) * VRATE[save.gear.video] * senseK() * (still ? 1.2 : shaky ? .7 : 1) * tired(hunt.vid || 0), tags = [...q.tags]; if (q.v) tags.unshift(seen ? 'Filmed today' : still ? 'Steady shot' : shaky ? 'Shaky' : 'Moving shot');
  if (vid.rec) { vid.rec += dt; vid.sum += rate * dt; if (s.vis) vid.torn = true; if (sc) hunt.clips[sc.k] = (hunt.clips[sc.k] || 0) + dt; } hudHints(s, { v: rate, tags });
  setT('est', vid.rec ? `REC ${Math.floor(vid.rec / 60)}:${String(Math.floor(vid.rec % 60)).padStart(2, '0')}  ${cash(Math.round(vid.sum))}` : rate >= .05 ? `${VNAME[save.gear.video]}  $${rate.toFixed(1)}/s` : VNAME[save.gear.video]); if (vid.rec >= CLIP[save.gear.video]) { cutClip(); toast('The clip is full'); }
}
