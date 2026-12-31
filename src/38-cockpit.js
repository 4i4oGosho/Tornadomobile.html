/* ==================== 38 the driver's seat: dashboard, steering wheel, hands, gauges, for every vehicle ==================== */
/* e: eye [x y z]. b: foot of the windshield, t: its top edge, both [half width, y, z]. back: rear wall. dash, trim, seat: colors.
   plate: thick frames, open: no doors and no roof, over: something hangs over the hood */
const PITS = {
  pickup: { e: [.36, 1.55, .02], b: [.86, 1.17, .97], t: [.74, 1.78, .50], back: -.56, dash: '#3a2f27', trim: '#b8a888', seat: '#7d5a3a', pend: 'pine' },
  van:    { e: [.42, 1.80, .62], b: [.90, 1.34, 1.52], t: [.86, 2.16, .98], back: -.30, dash: '#2b3236', trim: '#5a666a', seat: '#34424a', pend: 'dice' },
  dune:   { e: [.36, 1.56, -.22], b: [.70, 1.25, .62], t: [.66, 1.94, .60], back: -.50, dash: '#22282a', trim: '#22282a', seat: '#1c2021', open: 1, pend: 'dice' },
  anvil:  { e: [.40, 1.86, .52], b: [.94, 1.48, 1.46], t: [.84, 2.06, .96], back: -.60, dash: '#23292b', trim: '#4a5456', seat: '#2a2f31', plate: 1, pend: 'tag' },
  comet:  { e: [.33, 1.17, -.36], b: [.70, .95, .62], t: [.55, 1.36, -.10], back: -.95, dash: '#1f2224', trim: '#8a2a20', seat: '#8a2a20', pend: 'dice' },
  nomad:  { e: [.42, 1.72, 1.38], b: [.92, 1.32, 2.22], t: [.86, 2.02, 1.74], back: .50, dash: '#6a5238', trim: '#c9b68e', seat: '#8c6a4a', pend: 'pine' },
  dom2:   { e: [.40, 1.62, .20], b: [.92, 1.26, 1.38], t: [.76, 1.86, .66], back: -.90, dash: '#1c2022', trim: '#4b4f50', seat: '#2a2e30', pend: 'tag' },
  brute:  { e: [.38, 1.74, .62], b: [.92, 1.40, 1.78], t: [.80, 1.95, 1.02], back: -.60, dash: '#22282a', trim: '#5a5f52', seat: '#2a2f31', plate: 1, pend: 'tag' },
  dish:   { e: [.50, 2.12, 1.84], b: [1.02, 1.70, 2.80], t: [.96, 2.44, 2.38], back: 1.02, dash: '#30373a', trim: '#8d9694', seat: '#2f4a5c', pend: 'pine' },
  titan:  { e: [.46, 2.04, .92], b: [1.02, 1.62, 1.86], t: [.90, 2.24, 1.30], back: -.50, dash: '#1e2426', trim: '#454d4a', seat: '#23292b', plate: 1, pend: 'tag' }
};
let cock = null, cockKey = '', cockMat = null, pitScr = null; const cutU = { value: new T3.Vector2(-99, 99) }, pitEm = EM.slice(), pit = { a: 0, pa: 0, pv: 0, wipe: 0, sp: 0, rp: 0, lat: 0 };
const inPit = () => mode === 'drive' && save.set.view === 'first' && !P.fly && view !== 'garage';
/* the body of the vehicle disappears around the driver: everything behind the foot of the windshield and above the doors */
function cutCab(m) { m.uniforms.uCut = cutU; m.fragmentShader = m.fragmentShader.replace('varying vec3 w,n,c,lp,ge,tq;', 'uniform vec2 uCut;varying vec3 w,n,c,lp,ge,tq;').replace('void main(){vec3 N', 'void main(){if(lp.z<uCut.x&&lp.y>uCut.y)discard;vec3 N'); }
function buildPit() {
  const id = carId.split(',')[0], key = id + save.look.jacket + save.look.skin + save.paint; if (key === cockKey) return; cockKey = key;
  if (!cockMat) { cockMat = objMaterial({ uEm: { value: pitEm } }); pitScr = new T3.Mesh(new T3.PlaneGeometry(1, 1), mat(`varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, `uniform sampler2D tR;varying vec2 q;void main(){vec3 c=texture2D(tR,q).rgb;gl_FragColor=vec4(scr(c*(.85+.15*sin(q.y*300.))),1.);}`, {}, { tR: { value: new T3.CanvasTexture($('rc')) } })); pitScr.material.uniforms.tR.value.generateMipmaps = false; pitScr.material.uniforms.tR.value.minFilter = T3.LinearFilter; }
  if (cock) cock.traverse(o => { if (o.geometry && o !== pitScr) o.geometry.dispose(); }); cock = new T3.Group(); const Q = PITS[id], [ex_, ey_, ez] = Q.e, [bw, by, bz] = Q.b, [tw, ty, tz] = Q.t, r = Q.back, L = [], pl = Q.plate, dy = Math.max(by + .02, ey_ - .29), so = { g: .15 }, jk = JACKETS[save.look.jacket][1], sk = SKINS[save.look.skin], paint = paintOf(CARS[id], save.paint);
  const add = (parts, x = 0, y = 0, z = 0, to = cock) => { const m = new T3.Mesh(mk(parts, { ao: 0 }), cockMat); m.position.set(x, y, z); m.renderOrder = 6; to.add(m); return m; };
  /* dashboard: a rounded pad, a hood over the gauges, a shelf below with radio, vents, buttons */
  const dz = ez + .60, dl = bz - dz + .04, dw = bw * 2 - .02; L.push([cbox(dw, .13, dl, .045), Q.dash, [0, dy - .065, dz + dl / 2], [0, 0, 0], so], [cbox(dw, .30, .16, .03), Q.dash, [0, dy - .24, dz + .12], [-.16, 0, 0], { m: .8 }], [box(dw * .98, .014, .012), Q.trim, [0, dy - .112, dz + .035], [0, 0, 0], { g: .5 }]);
  L.push([cbox(.42, .055, .20, .025), Q.dash, [ex_, dy + .055, dz + .10], [.10, 0, 0], so], [cbox(.40, .16, .06, .02), '#14181a', [ex_, dy - .02, dz + .06], [-.30, 0, 0]]);
  for (const s of [-1, 1]) L.push([cyl(.062, .062, .012, 22).rotateX(Math.PI / 2), CHROME, [ex_ + s * .085, dy - .012, dz + .022], [-.30, 0, 0], { g: .8 }], [cyl(.056, .056, .014, 22).rotateX(Math.PI / 2), '#e9e4d2', [ex_ + s * .085, dy - .012, dz + .020], [-.30, 0, 0], { e: 1 }]);
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { const a = -2.2 + i * .55, R_ = .046; L.push([box(.004, .012, .003), i > 6 ? '#c22a1c' : '#1b1f20', [ex_ + s * .085 - sin(a) * R_, dy - .012 + cos(a) * R_ * .955, dz + .0125 - cos(a) * R_ * .30], [-.30, 0, a]]); }
  const cx = ex_ > .1 ? ex_ - .40 : -.36; L.push([cbox(.25, .20, .05, .012), '#15191b', [cx, dy - .10, dz + .03], [-.22, 0, 0]], ...[-1, 1].flatMap(s => [[cyl(.013, .015, .03, 10).rotateX(Math.PI / 2), CHROME, [cx + s * .10, dy - .185, dz + .0], [0, 0, 0], { g: .7 }]]), [box(.13, .022, .01), '#ffb347', [cx, dy - .186, dz + .015], [-.2, 0, 0], { e: 1 }]);
  for (const x of [-dw / 2 + .16, cx - .30]) if (x > -dw / 2 + .1) for (const j of [0, 1, 2]) L.push([box(.16, .008, .02), '#0d1011', [x, dy - .15 - j * .022, dz + .035]]);
  /* what lies on the dashboard: a map, a coffee, and for the calm days a duck */
  L.push([box(.24, .006, .17), '#e6dfc6', [-bw * .45, dy + .006, dz + dl * .48], [0, .35, 0]], [box(.10, .008, .12), '#c9d8b0', [-bw * .45 + .03, dy + .008, dz + dl * .48], [0, .35, 0]], [sph(.032, 10, 8), '#ffd23a', [ex_ + .27, dy + .03, dz + dl * .62], [0, 0, 0], { s: 1 }], [sph(.02, 9, 7), '#ffd23a', [ex_ + .27, dy + .068, dz + dl * .62 - .012], [0, 0, 0], { s: 1 }], [cyl(.004, .012, .018, 7).rotateX(-Math.PI / 2), '#ff7a2b', [ex_ + .27, dy + .066, dz + dl * .62 - .038]]);
  if (!Q.open) {
    /* pillars, roof, doors, rear wall */
    const pw = pl ? .12 : .045, pd = pl ? .11 : .07, sill = by - .02, B = (a, b, w, d, c = Q.trim, o = so) => L.push([beam(a, b, w, d), c, [0, 0, 0], [0, 0, 0], o]), zb = ez - .34;
    for (const s of [-1, 1]) {
      B([s * bw, by - .04, bz], [s * tw, ty, tz], pw, pd); B([s * bw, sill, zb], [s * tw, ty, zb + .02], pl ? .10 : .05, pl ? .22 : .12); B([s * tw, ty, tz], [s * tw, ty, r], pl ? .10 : .05, .08); B([s * bw, sill, r], [s * tw, ty, r + .04], .07, .12);
      L.push([cbox(.07, .62, bz - r + .02, .03), Q.dash, [s * (bw + .015), sill - .29, (bz + r) / 2]], [cbox(.09, .035, bz - r, .015), paint, [s * (bw + .045), sill + .012, (bz + r) / 2], [0, 0, 0], { g: .5 }], [cbox(.07, .05, .34, .02), Q.trim, [s * (bw - .05), sill - .16, ez + .12]], [box(.012, .03, .12), CHROME, [s * (bw - .03), sill - .08, ez + .34], [0, 0, 0], { g: .8 }]);
      if (pl) L.push([cbox(.08, (ty - sill) * .40, zb - r, .02), Q.trim, [s * (bw + tw) / 2, sill + (ty - sill) * .22, (zb + r) / 2]], [cbox(.08, (ty - sill) * .26, tz - zb + .1, .02), Q.trim, [s * (tw + .03), ty - (ty - sill) * .10, (zb + tz) / 2]]);
      /* mirrors outside */ L.push([beam([s * bw, sill + .05, bz - .20], [s * (bw + .20), sill + .13, bz - .16], .018), DARK], [cbox(.17, .19, .06, .025), pl ? DARK : CHROME, [s * (bw + .24), sill + .19, bz - .16], [0, -s * .25, 0], { g: .5 }], [box(.145, .165, .006), '#6f8288', [s * (bw + .232), sill + .19, bz - .192], [0, -s * .25, 0], { g: 1 }]);
    }
    L.push([box(tw * 2 + .04, .03, tz - r + .04), Q.trim, [0, ty + .03, (tz + r) / 2]], [cbox(tw * 2 + .04, pl ? .10 : .05, .10, .02), Q.trim, [0, ty - (pl ? .02 : 0), tz], [0, 0, 0]], [box(bw * 2, .74, .05), Q.trim, [0, sill - .30, r]], [cbox(tw * 2, .10, .06, .02), Q.trim, [0, ty - .02, r + .04]]);
    for (const x of [ex_, ex_ - .52]) L.push([cbox(.30, .012, .14, .004), Q.trim, [x, ty - .035, tz - .06], [-.35, 0, 0], { m: 1.1 }]);
    if (pl) { L.push([beam([0, by, bz + .02], [0, ty, tz + .01], .07, .07), Q.trim]); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) L.push([sph(.012, 6, 5), CHROME, [s * lerp(bw - .03, tw - .03, (i + .5) / 6), lerp(by, ty, (i + .5) / 6), lerp(bz, tz, (i + .5) / 6) - .075], [0, 0, 0], { g: .7 }]); }
  }
  else { const B = (a, b) => L.push([beam(a, b, .055, .055), '#2a3032', [0, 0, 0], [0, 0, 0], { g: .35 }]); for (const s of [-1, 1]) { B([s * bw, by - .1, bz + .12], [s * tw, ty, tz - .02]); B([s * tw, ty, tz - .02], [s * tw, ty + .04, r - .3]); B([s * tw, ty + .04, r - .3], [s * (bw + .05), by - .1, r - .35]); B([s * tw, ty + .04, r - .3], [s * .6, by, -1.75]); } B([-tw, ty, tz - .02], [tw, ty, tz - .02]); B([-tw, ty + .04, r - .3], [tw, ty + .04, r - .3]); }
  /* seats: yours behind you, and the other one with the camera bag */
  for (const x of ex_ > .1 ? [ex_, -ex_] : [ex_]) L.push([cbox(.50, .74, .14, .05), Q.seat, [x, ey_ - .52, ez - .30], [-.14, 0, 0], { s: 1 }], [cbox(.27, .17, .09, .035), Q.seat, [x, ey_ - .04, ez - .37], [-.14, 0, 0], { s: 1 }], [cbox(.50, .13, .52, .05), Q.seat, [x, ey_ - .86, ez - .02], [0, 0, 0], { s: 1 }]);
  if (ex_ > .1) L.push([cbox(.30, .20, .22, .04), '#d9551e', [-ex_, ey_ - .70, ez + .02], [0, .3, 0]], [cbox(.31, .035, .23, .012), DARK, [-ex_, ey_ - .64, ez + .02], [0, .3, 0]], [cyl(.05, .05, .07, 14), '#0d1011', [-ex_ - .02, ey_ - .57, ez + .02], [0, 0, 0], { g: .8 }]);
  cock.add(add(L));
  /* mirror inside, and something that dangles from it */
  const mt = clamp((bz - ez - .56) / (bz - tz), .5, .88), mx = ex_ - .32, my = Q.open ? ty - .08 : lerp(by, ty, mt), mz = Q.open ? tz - .03 : lerp(bz, tz, mt) - .06; add([[beam([0, .07, .08], [0, .0, .02], .012), DARK], [cbox(.17, .046, .02, .009), DARK, [0, 0, 0], [0, .25, 0]], [box(.156, .034, .003), '#8ba0a6', [.003, 0, -.0115], [0, .25, 0], { g: 1 }]], mx, my, mz);
  cock.pend = add({ pine: [[cyl(.0015, .0015, .09, 4), DARK, [0, -.045, 0]], ...[0, 1, 2].map(i => [poly([[-.022 - i * .008, 0], [.022 + i * .008, 0], [0, .045]], .004), '#2f7a46', [0, -.135 - i * .022, -.002]]), [box(.008, .02, .004), '#6a4a2c', [0, -.19, 0]]], dice: [[cyl(.0015, .0015, .10, 4), DARK, [.014, -.05, 0], [0, 0, .12]], [cyl(.0015, .0015, .13, 4), DARK, [-.014, -.065, 0], [0, 0, -.12]], [cbox(.036, .036, .036, .006), '#f4efe4', [.022, -.115, 0], [.3, .5, .2]], [cbox(.036, .036, .036, .006), '#f4efe4', [-.024, -.145, 0], [.1, .9, .4]], ...[[.022, -.115], [-.024, -.145]].map(([x, y]) => [sph(.005, 5, 4), DARK, [x - .004, y, -.022]])], tag: [[cyl(.0015, .0015, .10, 4), CHROME, [0, -.05, 0]], [cbox(.026, .044, .003, .002), CHROME, [0, -.12, 0], [0, 0, 0], { g: 1 }], [cbox(.026, .044, .003, .002), CHROME, [.005, -.125, .005], [0, 0, .25], { g: 1 }]] }[Q.pend], mx, my - .035, mz - .02);
  /* steering wheel with the hands on it. It turns around its own axis inside a tilted group */
  const R0 = pl || id === 'dish' ? .21 : .185, col = new T3.Group(); col.position.set(ex_, ey_ - .315, ez + .46); col.rotation.x = .40; cock.add(col); cock.wheel = add([[new T3.TorusGeometry(R0, .0145, 9, 34), '#171b1c', [0, 0, 0], [0, 0, 0], { s: 1, g: .25 }], [cyl(.05, .055, .04, 16).rotateX(Math.PI / 2), '#22282a', [0, 0, .02]], [cyl(.022, .022, .006, 12).rotateX(Math.PI / 2), '#ff7a2b', [0, 0, -.004]], ...[-1, 1].map(s => [cbox(R0 - .03, .030, .014, .006), '#2c3335', [s * (R0 / 2 + .01), -.01, .012]]), [cbox(.030, R0 - .03, .014, .006), '#2c3335', [0, -R0 / 2 - .01, .012]]], 0, 0, 0, col);
  L.length = 0; L.push([cyl(.03, .035, .34, 10).rotateX(Math.PI / 2), DARK, [0, 0, .20]]); add(L, 0, 0, 0, col);
  cock.hands = new T3.Group(); col.add(cock.hands); cock.arm = []; for (const s of [1, -1]) {
    const g = new T3.Group(); g.position.set(s * R0 * .93, R0 * .38, 0); cock.hands.add(g); add([[cbox(.052, .085, .046, .018), sk, [s * .012, -.006, -.006], [0, 0, s * .28], { s: 1 }], ...[0, 1, 2, 3].map(i => [cbox(.050, .0185, .034, .008), sk, [-s * .004, .030 - i * .021, .020], [0, 0, s * .22], { s: 1 }]), [cbox(.018, .055, .018, .008), sk, [-s * .016, .030, -.018], [.2, 0, s * .5], { s: 1 }]], 0, 0, 0, g);
    const a = add([[cyl(.036, .056, 1, 12).rotateX(Math.PI / 2).translate(0, 0, -.5), jk, [0, 0, 0], [0, 0, 0], { s: 1, f: 0 }]], 0, 0, 0, cock), cuff = add([[cyl(.041, .041, .035, 12).rotateX(-Math.PI / 2), jk, [0, 0, 0], [0, 0, 0], { s: 1, m: .72 }]], 0, 0, 0, cock); cock.arm.push({ a, cuff, g, s, el: new V3(ex_ + s * .31, ey_ - .60, ez + .02) });
  }
  /* needles: speed on the left, engine on the right */
  cock.needle = [1, -1].map(s => { const g = new T3.Group(); g.position.set(ex_ + s * .085, dy - .012, dz + .0105); g.rotation.x = -.30; cock.add(g); return add([[box(.005, .046, .003), '#d8261a', [0, .018, 0], [0, 0, 0], { e: 1 }], [cyl(.007, .007, .006, 8).rotateX(Math.PI / 2), DARK, [0, 0, 0]]], 0, 0, 0, g); });
  /* the radar of the dashboard shows what the radar in the corner shows */
  { const g = new T3.Group(); g.position.set(ex_ - .315, dy + .055, dz + .10); g.rotation.set(-.22, .42, 0, 'YXZ'); cock.add(g); add([[cbox(.142, .142, .022, .012), '#14181a', [0, 0, 0], [0, 0, 0], { g: .3 }], [beam([0, -.06, .01], [0, -.15, .05], .02), DARK]], 0, 0, 0, g); g.add(pitScr); } pitScr.scale.set(.122, .122, 1); pitScr.position.set(0, 0, -.0125); pitScr.rotation.set(0, Math.PI, 0); pitScr.renderOrder = 7;
  /* wipers */
  const ws = new T3.Group(); ws.position.set(0, by + .035, bz + .035); ws.rotation.x = Math.atan2(tz - bz, ty - by); cock.add(ws); cock.wipes = Q.open ? [] : [ex_ > .1 ? .12 : .30, -bw * .62].map(x => add([[beam([0, 0, 0], [0, .30, .008], .010), DARK], [box(.012, .40, .012), '#0d1011', [0, .30, 0]]], x, 0, 0, ws));
  cock.eye = new V3(...Q.e); cock.cut = Q.open ? [bz + .30, by + .04] : [bz + .015, by - .36]; pit.sp = 0;
}
const Z1 = new V3(0, 0, 1), _elb = new V3(), _hnd = new V3(), _pq = new T3.Quaternion(), _lq = new T3.Quaternion(), _le = new T3.Euler(0, 0, 0, 'YXZ');
let lookP = 0, scrT = 0;
function pitStep(dt) {
  if (!truck.body) return; buildPit(); if (cock.parent !== truck.body) truck.body.add(cock); const v = abs(P.v), st = damp(pit.a, P.st, 12, dt); pit.a = st; cock.wheel.rotation.z = st * 2.3; const hs = clamp(st, -1, 1) * 1.05; cock.hands.rotation.z = hs; for (const q of cock.arm) q.g.rotation.z = -hs * .55;
  cock.updateMatrixWorld(true); for (const q of cock.arm) { q.g.getWorldPosition(_hnd); cock.worldToLocal(_hnd); _hnd.x += q.s * .012; _hnd.y -= .03; _hnd.z -= .035; _elb.copy(q.el); const d = _hnd.distanceTo(_elb); q.a.position.copy(_hnd); q.a.scale.z = d; q.a.rotation.set(0, 0, 0); _vp.copy(_hnd).sub(_elb).normalize(); q.a.quaternion.setFromUnitVectors(Z1, _vp); q.cuff.position.copy(_hnd); q.cuff.quaternion.copy(q.a.quaternion); }
  pit.sp = damp(pit.sp, v / 62, 6, dt); const g = v / 13 % 1; pit.rp = damp(pit.rp, P.hp <= 0 ? 0 : .18 + (I.gas ? .22 : 0) + (v > 1 ? g * .5 : 0), 7, dt); cock.needle[0].rotation.z = -2.2 + clamp(pit.sp, 0, 1) * 4.4; cock.needle[1].rotation.z = -2.2 + clamp(pit.rp, 0, 1) * 4.4;
  const lat = clamp((P.lat || 0) * .05 + st * clamp(v / 24, 0, 1) * .5, -.8, .8); pit.pv += ((lat - pit.pa) * 60 - pit.pv * 2.2) * Math.min(dt, .05); pit.pa += pit.pv * Math.min(dt, .05); cock.pend.rotation.set(-truck.rotation.x - (truck.body.dive || 0) * 3, 0, -pit.pa - truck.rotation.z);
  const on = rainNow > .10 || pit.wipe > .03; if (on) pit.wipe = (pit.wipe + dt * (rainNow > .5 ? 1.15 : .7)) % 1; else pit.wipe = 0; const w = on ? .5 - .5 * cos(pit.wipe * TAU) : 0; for (const q of cock.wipes) q.rotation.z = 1.42 - w * 1.9;
  pitEm[1] = .06 + dusk * .75; if ((scrT -= dt) < 0) { scrT = tier > 1 ? .12 : .3; pitScr.material.uniforms.tR.value.needsUpdate = true; }
}
/* the camera sits in the head of the driver and moves with the vehicle */
function pitCamera(dt, por, jx, jy) {
  pitStep(dt); cock.visible = true; cutU.value.set(cock.cut[0], cock.cut[1]); const l = lookNow(dt); if (dragId === null && lookT < 0) lookP *= Math.exp(-dt * 4); if (abs(l) < .02 && !lockLook && dragId === null) lookP = damp(lookP, 0, 3, dt);
  cam.fov = damp(cam.fov, (por ? 74 : 60) + clamp(P.v, 0, 45) * .22, camFirst ? 99 : 4, dt || .016); truck.updateMatrixWorld(true); _p.copy(cock.eye); _p.x += sin(l) * .06; _p.z += abs(sin(l)) * .04; truck.body.localToWorld(_p); cam.position.set(_p.x + jx * .22, _p.y + jy * .22, _p.z); truck.body.getWorldQuaternion(_pq); _lq.setFromEuler(_le.set((por ? .02 : .035) + lookP, Math.PI + l, 0)); cam.quaternion.copy(_pq).multiply(_lq); camFirst = false;
}
