/* ==================== 33 inside: building the room, walking in it, everything you can use ==================== */
let roomScene = null, roomMat = null, shell = null, screenM = null, fanM = null, picMat = null, picTex = null, picCv = null, panes = [], picMs = [], snaps = {};
/* Every room is a kit: its meshes, the pictures in its windows, its light and the state of its things. One of them is the current one, and "room" describes it;
   useKit() puts another one in its place, so that a doorway can show a room without building it again */
let kit = null; const kits = {}, KF = ['id', 'W', 'D', 'H', 'items', 'wins', 'plan', 'boxes', 'tv', 'fx', 'open', 'shut', 'tap', 'shower', 'egg', 'toast', 'brew', 'alarm', 'loose', 'base'];
const twin = v => typeof v === 'number' ? v : Array.isArray(v) ? v.map(twin) : v.clone(), pour = (to, from) => { for (let i = 0; i < from.length; i++) if (typeof from[i] === 'number') to[i] = from[i]; else to[i].copy(from[i]); };
function lightFlow(box_, out) { for (const k in RU) { const a = out ? box_ : RU, b = out ? RU : box_; if (!box_[k]) { box_[k] = { value: twin(RU[k].value) }; continue; } const v = a[k].value; if (typeof v === 'number') b[k].value = v; else if (Array.isArray(v)) pour(b[k].value, v); else b[k].value.copy(v); } }
function useKit(id) {
  if (kit && kit.id === id) return; if (kit) { for (const k of KF) kit.f[k] = room[k]; lightFlow(kit.light, false); kit.g.visible = false; } if (!kits[id]) newKit(id); kit = kits[id]; kit.g.visible = true; for (const k of KF) room[k] = kit.f[k]; lightFlow(kit.light, true); room.id = id;
  ({ shell, screenM, fanM, picMat, picTex, picCv, panes, picMs, snaps } = kit.s);
}
function dropKits() {
  for (const k in kits) { const q = kits[k], s = q.s; (kit === q ? room : q.f).loose && (room.stash[k] = (kit === q ? room : q.f).loose); q.g.traverse(m => { if (m.geometry && m !== s.screenM) m.geometry.dispose(); }); for (const p of s.panes) p.material.dispose(); for (const i in s.snaps) s.snaps[i].dispose(); if (s.picTex) s.picTex.dispose(); roomScene.remove(q.g); delete kits[k]; }
  kit = null; room.id = ''; snapQ.length = 0; for (const d of [doors.front, doors.van, doors.bath]) { d.I = null; d.leafI = null; if (d.n === 'bath') d.O = d.leafO = null; }
}
const PANE_D = 12, PANE_T = 1.5;                                       // the view outside is a picture on a plane this far away; tangent of half its width
const snapOf = s => { if (!snaps[s]) { snaps[s] = new T3.WebGLRenderTarget(512, 256, { depthBuffer: true }); snaps[s].texture.generateMipmaps = false; } return snaps[s]; };
function newKit(id) {
  if (!roomScene) { roomScene = new T3.Scene(); roomMat = roomMaterial(); } const g = new T3.Group(); roomScene.add(g);
  const shell = new T3.Mesh(new T3.BufferGeometry(), roomMat); shell.frustumCulled = false; g.add(shell); const k = kits[id] = { id, g, sig: '', light: {}, f: { id, W: 1, D: 1, H: 1, items: [], wins: [], plan: null, boxes: [], tv: null, fx: {}, open: {}, shut: 0, tap: false, shower: false, egg: null, toast: null, brew: null, alarm: 0, loose: [], base: null } }; if (id === 'bath') { k.s = { shell, panes: [], picMs: [], snaps: {} }; return; } let screenM, fanM, picMat, picTex, picCv;
  screenM = new T3.Mesh(new T3.PlaneGeometry(1, 1), mat(`varying vec2 q;varying vec3 w;void main(){q=uv;w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`, `uniform sampler2D tTv;varying vec2 q;varying vec3 w;void main(){vec3 c=texture2D(tTv,q).rgb;vec2 e=abs(q-.5)*2.;c*=1.05-.12*dot(e*e,e*e);gl_FragColor=vec4(scr(c),1.);}`, {}, { tTv: { value: tv.tex() } })); screenM.visible = false; g.add(screenM);
  picCv = document.createElement('canvas'); picCv.width = 1024; picCv.height = 512; picTex = new T3.CanvasTexture(picCv); picTex.generateMipmaps = false; picTex.minFilter = T3.LinearFilter; picMat = roomMaterial({ PIC: 1 }, { tPic: { value: picTex } });
  fanM = new T3.Mesh(mk([[cyl(.09, .09, .12, 14), '#f4efe4', [0, 0, 0], [0, 0, 0], { s: 1 }], ...[0, 1, 2, 3, 4].map(i => { const a = i * TAU / 5; return [box(.62, .012, .13), '#b98f5c', [cos(a) * .42, 0, -sin(a) * .42], [.12, a, 0], wd]; }), [sph(.09, 12, 8), '#fff0cc', [0, -.10, 0], [0, 0, 0], { e: 1, s: 1 }]], { ao: 0 }), roomMat); fanM.visible = false; g.add(fanM); k.s = { shell, screenM, fanM, picMat, picTex, picCv, panes: [], picMs: [], snaps: {} };
}

/* ---------- walls, windows, doors ---------- */
/* a point on a wall: side, metres along it, height, metres into the room */
function onWall(s, a, y, d = 0) { const S = SIDES[s], X = room.W / 2, Z = room.D / 2; return s === 'f' || s === 'b' ? [a, y, -S.n[2] * (Z - d)] : [-S.n[0] * (X - d), y, a]; }
const wallTurn = s => ({ f: Math.PI, b: 0, l: -Math.PI / 2, r: Math.PI / 2 })[s];
function shellParts(Q) {
  const { W: w, D: d, H: h } = Q, L = [], T = Q.trim, wf = { f: Q.wall[1] }, trim = { g: .25 }, tiny = !!Q.tiny; L.push([box(w, .04, d), Q.floor[0], [0, -.02, 0], [0, 0, 0], { f: Q.floor[1], g: .42 }], [box(w, .04, d), tiny ? '#e6dcc4' : '#efeade', [0, h + .02, 0], [0, 0, 0], { f: 11 }]);
  const wall = (s, a, y, W_, H_, col, o, t = .03) => { const p = onWall(s, a, y, t / 2); L.push([box(W_, H_, t), col, p, [0, wallTurn(s), 0], o]); };
  /* the openings of the doors: wall, side, along it, and whose they are */
  const gaps = Q.bath ? [['bath', ...Q.door]] : tiny ? [['van', ...Q.door]] : [['front', ...Q.door], ['bath', 'f', -2.85 * Q.m]];
  const strip = (s, l, y0, y1, col, o, t) => { const G = gaps.filter(q => q[1] === s).map(([k, , a]) => [a - doors[k].w / 2, a + doors[k].w / 2, doors[k].h]).sort((a, b) => a[0] - b[0]), put_ = (a, b, c, e) => { if (b - a > .004 && e - c > .004) wall(s, (a + b) / 2, (c + e) / 2, b - a, e - c, col, o, t); }; if (!G.length || y0 >= G[0][2]) { put_(-l / 2, l / 2, y0, y1); return; } const top = Math.min(y1, G[0][2]); let x = -l / 2; for (const [a, b] of G) { put_(x, a, y0, top); x = b; } put_(x, l / 2, y0, top); put_(-l / 2, l / 2, top, y1); };
  for (const s of 'fblr') {
    const l = s === 'f' || s === 'b' ? w : d; strip(s, l, 0, h, Q.wall[0], wf, .004); strip(s, l, 0, .12, T, trim, .022); if (!tiny) strip(s, l, h - .08, h, T, trim, .03);
    if (Q.low) { strip(s, l, .07, .89, Q.low, { f: 14, g: .1 }, .014); strip(s, l, .885, .935, T, trim, .034); }
  }
  if (!Q.bath) for (const [k, s, a] of gaps) L.push(...jamb(doors[k], s, a, T));
  /* front door */
  { const [s, a] = Q.door, { w: W_, h: H_ } = doors[gaps[0][0]]; wall(s, a - W_ / 2 - .05, H_ / 2, .10, H_ + .1, T, trim, .05); wall(s, a + W_ / 2 + .05, H_ / 2, .10, H_ + .1, T, trim, .05); wall(s, a, H_ + .05, W_ + .2, .10, T, trim, .055); L.push([cbox(s === 'f' ? .86 : .5, .018, s === 'f' ? .5 : .56, .006), '#6b5a44', onWall(s, a, .012, tiny ? .32 : .38), [0, 0, 0], fb]); }
  /* windows: frame, bars, sill, curtains. The glass is a mesh of its own */
  for (const [s, a, y, W_, H_] of Q.wins) {
    const f = tiny ? .045 : .075; wall(s, a - W_ / 2 - f / 2, y, f, H_ + f * 2, T, trim, .05); wall(s, a + W_ / 2 + f / 2, y, f, H_ + f * 2, T, trim, .05); wall(s, a, y + H_ / 2 + f / 2, W_ + f * 2, f, T, trim, .055); wall(s, a, y - H_ / 2 - f / 2, W_ + f * 2 + (tiny ? 0 : .08), f, T, trim, tiny ? .05 : .11);
    if (!(tiny && s === 'f')) { wall(s, a, y, .034, H_, T, trim, .026); wall(s, a, y, W_, .028, T, trim, .026); }
    const rod = y + H_ / 2 + (tiny ? .07 : .17), len = H_ + (tiny ? .10 : .32), n = tiny ? 3 : 5, r = tiny ? .024 : .036, over = tiny ? .02 : .06; const e = q => onWall(s, a + q * (W_ / 2 + (tiny ? .08 : .22)), rod, tiny ? .07 : .10); L.push([beam(e(-1), e(1), .012, .012, 7), tiny ? CHROME : '#b08a3e', [0, 0, 0], [0, 0, 0], met]);
    for (const q of [-1, 1]) for (let i = 0; i < n; i++) L.push([cyl(r, r * 1.12, len, 7), Q.curt, onWall(s, a + q * (W_ / 2 + over + (tiny ? .02 : .06) - i * r * 1.65), rod - len / 2 - .01, (tiny ? .07 : .10) + (i % 2) * .014), [0, 0, 0], { f: 2, s: 1 }]);
  }
  if (Q.bath) return [...L, ...extras(Q)];
  if (!tiny) { const ks = Q.m < 0 ? 'l' : 'r'; wall(ks, d / 2 - 1.3, 1.17, 2.34, .46, { prairie: '#efe9da', desert: '#c9683c', coast: '#a9cdd2' }[Q.id], { f: 16, g: .8 }, .016); }
  if (Q.beams) for (let i = 0; i < 6; i++) L.push([cyl(.09, .09, w, 9).rotateZ(Math.PI / 2), '#5a3d28', [0, h - .07, -d / 2 + (i + .5) * d / 6], [0, 0, 0], { f: 1, s: 1 }]);
  if (Q.pend) { const [x, z] = Q.pend; L.push([cyl(.008, .008, .42, 5), DARK, [x, h - .21, z]], [lathe([[.03, .16], [.09, .13], [.20, .0], [.19, -.005], [.08, .11], [.03, .13]], 20), { prairie: '#2f6a5a', desert: '#b0492c', coast: '#f4efe4' }[Q.id], [x, h - .56, z], [0, 0, 0], { s: 1, g: .4 }], [sph(.05, 10, 7), '#fff0cc', [x, h - .52, z], [0, 0, 0], { e: 1, s: 1 }]); }
  if (tiny) { L.push([cbox(.5, .03, .2, .01), '#fff0cc', [0, h - .015, -.2], [0, 0, 0], { e: 1 }], [cbox(.40, .34, .30, .02), '#c9b68e', [.86, 1.72, -1.9], [0, 0, 0], wd], [cbox(.34, .30, 1.2, .02), '#c9b68e', [-.88, 1.76, -.9], [0, 0, 0], wd], [cbox(.7, .012, 1.0, .004), '#7a2f22', [.05, .01, .45], [0, 0, 0], fb]); }
  else if (Q.rug) L.push([box(Q.rug[2] * 2, .014, Q.rug[3] * 2), '#23505a', [Q.rug[0], .007, Q.rug[1]], [0, 0, 0], { f: 3 }]); else L.push([box(1.7, .012, 1.0), Q.curt, [-.6 * Q.m, .006, -d / 2 + 1.72], [0, 0, 0], fb], [box(1.56, .014, .86), '#d9cdb2', [-.6 * Q.m, .007, -d / 2 + 1.72], [0, 0, 0], fb]);
  if (!tiny && save.furn.includes('disco')) L.push([cyl(.006, .006, .3, 5), CHROME, [.2, h - .15, -.6]], [ico(.17, 2), '#dfe6e8', [.2, h - .45, -.6], [0, 0, 0], { g: 1 }]);
  /* cups for the awards, over the jukebox */
  if (!tiny) { const s = Q.m < 0 ? 'r' : 'l', z = d / 2 - 1.35, n = Math.min(6, Math.ceil(Object.keys(save.ach).filter(k => AWARDS[k]).length / 6)); if (n) { L.push([box(.16, .03, 1.1), WALNUT, onWall(s, z, 1.70, .09), [0, 0, 0], wd]); for (let i = 0; i < n; i++) { const [x, , q] = onWall(s, z + (i - (n - 1) / 2) * .18, 0, .09), g = ['#e3b341', '#c9cdd0', '#c8814a'][i % 3], y = 1.715, k = .8 + (i * 7 % 3) * .16; L.push([cyl(.032, .038, .035, 10), DARK, [x, y + .018, q]], [lathe([[.001, 0], [.012, .0], [.010, .04 * k], [.03, .07 * k], [.042, .13 * k], [.038, .13 * k], [.02, .07 * k]], 14), g, [x, y + .035, q], [0, 0, 0], { s: 1, g: .95 }]); } } }
  return [...L, ...extras(Q)];
}

/* ---------- pictures on the wall: the player's best photos, and a few classics until there are enough ---------- */
const ART = [
  (x, w, h) => { x.fillStyle = '#e9a15a'; x.fillRect(0, 0, w, h); x.fillStyle = '#f6dca0'; x.beginPath(); x.arc(w * .7, h * .5, h * .16, 0, TAU); x.fill(); x.fillStyle = '#5d6b34'; x.fillRect(0, h * .64, w, h); x.fillStyle = '#9a2f22'; x.fillRect(w * .18, h * .40, w * .24, h * .3); x.beginPath(); x.moveTo(w * .15, h * .42); x.lineTo(w * .30, h * .24); x.lineTo(w * .45, h * .42); x.fill(); x.fillStyle = '#f4efe4'; x.fillRect(w * .26, h * .52, w * .08, h * .18); },
  (x, w, h) => { x.fillStyle = '#7fa6a0'; x.fillRect(0, 0, w, h); x.fillStyle = '#f1ece0'; x.beginPath(); x.ellipse(w * .5, h * .56, h * .22, h * .30, 0, 0, TAU); x.fill(); x.fillStyle = '#2b2320'; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(w * .5 + s * h * .26, h * .36, h * .13, h * .07, s * .4, 0, TAU); x.fill(); x.beginPath(); x.arc(w * .5 + s * h * .09, h * .44, h * .025, 0, TAU); x.fill(); } x.beginPath(); x.ellipse(w * .44, h * .36, h * .08, h * .1, 0, 0, TAU); x.fill(); x.fillStyle = '#dc9a94'; x.beginPath(); x.ellipse(w * .5, h * .74, h * .17, h * .11, 0, 0, TAU); x.fill(); x.fillStyle = '#7a4a46'; for (const s of [-1, 1]) { x.beginPath(); x.arc(w * .5 + s * h * .07, h * .74, h * .02, 0, TAU); x.fill(); } },
  (x, w, h) => { x.fillStyle = '#2b3a4a'; x.fillRect(0, 0, w, h); x.fillStyle = '#6d7a58'; x.fillRect(0, h * .78, w, h); x.fillStyle = '#aab4b8'; for (let i = 0; i < 12; i++) { const k = i / 11; x.beginPath(); x.ellipse(w * (.5 + sin(k * 4) * .05), h * (.78 - k * .66), w * (.03 + k * k * .24), h * .045, 0, 0, TAU); x.fill(); } },
  (x, w, h) => { x.fillStyle = '#efe2c0'; x.fillRect(0, 0, w, h); x.strokeStyle = '#b0492c'; x.lineWidth = h * .015; for (let i = 1; i < 6; i++) { x.beginPath(); for (let j = 0; j <= 20; j++) x.lineTo(w * j / 20, h * (i / 6 + .04 * sin(j * .8 + i * 1.7))); x.stroke(); } x.fillStyle = '#23505a'; x.beginPath(); x.arc(w * .62, h * .4, h * .05, 0, TAU); x.fill(); },
  (x, w, h) => { x.fillStyle = '#c98f5f'; x.fillRect(0, 0, w, h); x.fillStyle = '#b6864e'; x.beginPath(); x.ellipse(w * .5, h * .55, h * .24, h * .28, 0, 0, TAU); x.fill(); x.fillStyle = '#5b3f28'; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(w * .5 + s * h * .24, h * .5, h * .07, h * .19, -s * .2, 0, TAU); x.fill(); } x.fillStyle = '#f0e6d2'; x.beginPath(); x.ellipse(w * .5, h * .7, h * .13, h * .13, 0, 0, TAU); x.fill(); x.fillStyle = '#17130f'; x.beginPath(); x.arc(w * .5, h * .64, h * .04, 0, TAU); x.fill(); for (const s of [-1, 1]) { x.beginPath(); x.arc(w * .5 + s * h * .1, h * .48, h * .025, 0, TAU); x.fill(); } },
  (x, w, h) => { x.fillStyle = '#9fc4cc'; x.fillRect(0, 0, w, h); x.fillStyle = '#2f6d86'; x.fillRect(0, h * .55, w, h); x.fillStyle = '#e8d9a8'; x.fillRect(0, h * .82, w, h); x.fillStyle = '#ffffff'; x.beginPath(); x.moveTo(w * .5, h * .18); x.lineTo(w * .5, h * .58); x.lineTo(w * .3, h * .58); x.fill(); x.fillStyle = '#b0492c'; x.beginPath(); x.moveTo(w * .28, h * .6); x.lineTo(w * .66, h * .6); x.lineTo(w * .58, h * .7); x.lineTo(w * .34, h * .7); x.fill(); }
];
let picN = 0;
function hangPictures(Q) {
  if (!Q.frames.length) return []; const x = picCv.getContext('2d'), n = ++picN; for (const m of picMs) m.visible = false; const L = [];
  Q.frames.forEach(([s, a, y], i) => {
    const p = album[i], up = p && p.up, k = Q.tiny ? .72 : 1, w = (up ? .36 : .60) * k, h = (up ? .50 : .42) * k, X = (i % 4) * 256, Y = (i >> 2) * 256; let m = picMs[i]; if (!m) { m = picMs[i] = new T3.Mesh(new T3.PlaneGeometry(1, 1), picMat); const u = m.geometry.attributes.uv; for (let j = 0; j < 4; j++) u.setXY(j, (X + 2 + u.getX(j) * 252) / 1024, 1 - (Y + 2 + (1 - u.getY(j)) * 252) / 512); kit.g.add(m); }
    m.visible = true; m.scale.set(w, h, 1); m.position.set(...onWall(s, a, y, .034)); m.rotation.y = wallTurn(s); m.updateMatrixWorld(); const c = onWall(s, a, y, .014); L.push([box(w + .07, h + .07, .028), i % 3 === 1 ? '#22262a' : i % 3 ? '#b08a3e' : WALNUT, c, [0, wallTurn(s), 0], { f: 1, g: .3 }]);
    x.save(); x.beginPath(); x.rect(X, Y, 256, 256); x.clip(); x.translate(X, Y); ART[i % ART.length](x, 256, 256); x.restore();
    if (p) { const im = new Image(); im.onload = () => { if (n !== picN) return; const r = w / h, q = im.width / im.height, sw = q > r ? im.height * r : im.width, sh = q > r ? im.height : im.width / r; x.drawImage(im, (im.width - sw) / 2, (im.height - sh) / 2, sw, sh, X, Y, 256, 256); picTex.needsUpdate = true; }; im.src = p.u; }
  });
  picTex.needsUpdate = true; return L;
}

/* ---------- the view outside: one picture for every wall that has a window ---------- */
let snapping = false;
function snapWindows(only) {
  const b = room.base, at = cam.position.clone(), q0 = cam.quaternion.clone(), keep = [cam.fov, cam.aspect, cam.near, U.uRes.value.x, U.uRes.value.y], sides = only || [...new Set(room.wins.map(q => q[0]))], tv0 = truck.visible, id = room.id === 'nomad' ? null : homeObj.id; if (cam.view) cam.clearViewOffset(); if (id) gone.set(id, 1); snapping = true; const self = peeps.self; peeps.self = false; truck.visible = blob.visible = room.id !== 'nomad'; const D2 = ['front', 'van'].flatMap(k => [doors[k].rim, doors[k].leafO]).filter(q => q), vis = D2.map(q => q.visible), inHome = mode === 'home'; for (const q of D2) q.visible = false;
  try {
    crewHome(true); drawPeople(); drawThings(); U.uRes.value.set(512, 256); cam.fov = 2 * Math.atan(PANE_T / 2) * 180 / Math.PI; cam.aspect = 2; cam.near = .3; cam.updateProjectionMatrix(); rainMesh.visible = hailMesh.visible = false; if (U.uFt) U.uFt.value.set(0, 0, 0);
    for (const s of sides) {
      const S = SIDES[s], a = b.a + S.a, [x, z] = placeAt({ x: b.x, z: b.z, a: b.a }, -S.n[0] * room.W / 2, -S.n[2] * room.D / 2 + b.dz); cam.position.set(x, b.y + 1.6, z); cam.lookAt(x + sin(a) * 9, b.y + 1.6, z + cos(a) * 9); cam.updateMatrixWorld(); U.uEye.value.copy(cam.position); U.uFw.value.set(sin(a), cos(a)); if (inHome) world(x, z, true); cullDirty = true; cull(); drawEnv(true); renderShadows(); renderVolume(); ren.setRenderTarget(snapOf(s)); ren.render(scene, cam); ren.setRenderTarget(null);
    }
  } finally { if (id) gone.delete(id); cullDirty = true; snapping = false; peeps.self = self; truck.visible = blob.visible = tv0; [cam.fov, cam.aspect, cam.near] = keep; U.uRes.value.set(keep[3], keep[4]); cam.position.copy(at); cam.quaternion.copy(q0); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); crewHome(mode !== 'home'); D2.forEach((q, i) => { q.visible = vis[i]; }); }
}
/* people and the dog are drawn with the same meshes outside and inside; they only change the stage and the light */
const indoors = ['dogB', 'dogH', 'dogL', 'dogT'];
let crewOut = null;
function crewHome(out) {
  if (crewOut === out) return; if (!roomScene) { crewOut = null; return; } crewOut = out;
  for (const k of indoors) if (!pools[k]) { put(k, 0, -99, 0); } const L = [...Object.keys(crewM).map(k => crewM[k]), ...indoors.map(k => pools[k])];
  for (const m of L) { (out ? scene : roomScene).add(m); if (m !== crewM.spot) m.material = out ? objMat : roomMat; }
}

/* ---------- moving in ---------- */
function buildRoom(id) {
  useKit(id); if (room.loose && room.loose.length) room.stash[id] = room.loose; const Q = PLANS[id](); Q.id = id; Q.m = id === 'desert' ? -1 : 1; room.id = id; Object.assign(room, { id, W: Q.W, D: Q.D, H: Q.H, items: [], wins: Q.wins, plan: Q }); const L = shellParts(Q), boxes = [];
  for (const q of Q.items) {
    const K = KIT[q.k], [hx, hz, h, f] = K, turn = abs(sin(q.ry)), a = turn > .7 ? hz : hx, b = turn > .7 ? hx : hz; L.push(...placed(f(Q.counter), q.x, q.y, q.z, q.ry)); const it = { ...q, hx: a, hz: b, h }; room.items.push(it); if (!['tvS', 'coats', 'tv2', 'shower'].includes(q.k)) boxes.push(it);
  }
  L.push(...hangPictures(Q)); shell.geometry.dispose(); shell.geometry = mk(L, { ao: 0 }); room.boxes = boxes; const S = boxes.slice().sort((p, q) => q.hx * q.hz * q.h - p.hx * p.hz * p.h); for (let i = 0; i < NBOX; i++) { const q = S[i]; if (q) { RU.uBa.value[i].set(q.x, q.z, q.hx - .02, q.hz - .02); RU.uBb.value[i].set(q.h / 2, q.h / 2 - .01); } else RU.uBa.value[i].set(0, 0, 0, 0); }
  RU.uRm.value.set(Q.W / 2, Q.H, Q.D / 2); if (Q.rug) RU.uRug.value.set(...Q.rug);
  while (panes.length < Q.wins.length) { const m = new T3.Mesh(new T3.PlaneGeometry(1, 1), mat(`varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`, `uniform sampler2D tOut;uniform vec3 uO,uR,uC;varying vec3 w;void main(){vec3 v=normalize(w-uEye);float k=max(dot(v,uO),.02);vec3 h=w+v*(${PANE_D}./k)-uC;vec2 p=vec2(dot(h,uR)/${(PANE_D * PANE_T).toFixed(1)},h.y/${(PANE_D * PANE_T / 2).toFixed(1)})*.5+.5;vec3 c=texture2D(tOut,clamp(p,.004,.996)).rgb;float g=pow(1.-k,4.);gl_FragColor=vec4(c*(1.10-.5*g)+vec3(.05,.05,.045)*g+.015,1.);}`, {}, { tOut: { value: null }, uO: { value: new V3() }, uR: { value: new V3() }, uC: { value: new V3() } })); kit.g.add(m); panes.push(m); }
  for (let i = 0; i < NWIN; i++) { RU.uWh.value[i].set(0, 0); RU.uWk.value[i].set(0, 0, 0); } panes.forEach((m, i) => { const q = Q.wins[i]; m.visible = !!q; if (!q) return; const [s, a, y, w, h] = q, S = SIDES[s], u = m.material.uniforms; m.scale.set(w, h, 1); m.position.set(...onWall(s, a, y, .012)); m.rotation.y = wallTurn(s); m.updateMatrixWorld(); u.tOut.value = snapOf(s).texture; u.uO.value.set(-S.n[0], 0, -S.n[2]); u.uR.value.set(...S.r); u.uC.value.set(-S.n[0] * Q.W / 2, 1.6, -S.n[2] * Q.D / 2); RU.uWc.value[i].set(...onWall(s, a, y, .015)); RU.uWi.value[i].set(...S.n); RU.uWh.value[i].set(w / 2, h / 2); });
  const T = room.items.find(q => q.k === 'tv' || q.k === 'tv2' || q.k === 'tvS'); if (T) { const [tw, th, ty, td] = { tv: [1.28, .72, 1.03, .037], tv2: [2.2, 1.24, 1.36, .037], tvS: [.656, .37, 1.36, .031] }[T.k], [tx, tz] = placeAt({ x: T.x, z: T.z, a: T.ry }, 0, td); room.tv = { x: tx, y: ty + T.y, z: tz, w: tw, h: th, a: T.ry }; screenM.position.set(tx, ty + T.y, tz); screenM.rotation.y = T.ry; screenM.scale.set(tw, th, 1); screenM.updateMatrixWorld(); RU.uTp.value.copy(screenM.position); RU.uTd.value.set(sin(T.ry), 0, cos(T.ry)); RU.uTh.value.set(tw / 2, th / 2); }
  if (fanM) { fanM.visible = !!Q.fan; fanM.position.set(-.4, Q.H - .34, .5); } hangDoors(Q); refxAll(); kit.sig = sigOf(id);
}
/* outside, the storm moves on: one window after the other gets a new picture, those in view first */
let snapT = 0, snapI = 0, lightT = 0;
function windowsStep(dt) {
  if ((lightT -= dt) < 0) { lightT = .25; roomLight(); } if ((snapT -= dt) > 0) return; const near = wx.on && dT() < 900; snapT = (near ? .45 : wx.on ? 2.5 : 9) * (tier < 1 ? 3 : tier < 2 ? 1.6 : 1); const L = [...new Set(room.wins.map(q => q[0]))], seen = L.filter(s => cos(room.yaw - SIDES[s].a) > .25), S = near && seen.length ? seen : L; snapWindows([S[snapI++ % S.length]]);
}
/* light: the sun and the sky through the windows, the lamps, the fire */
function roomLight() {
  const Q = room.plan, b = room.base, ca = cos(b.a), sa = sin(b.a), inv = (x, z) => [x * ca - z * sa, x * sa + z * ca], sd = U.uSunD.value, [sx, sz] = inv(sd.x, sd.z), eve = dusk, sc = U.uSunC.value, k = lerp(1.5, .9, eve), a3 = v => [v.x, v.y, v.z], zen = a3(U.uZen.value), hzC = a3(U.uHzC.value), hzW = a3(U.uHzW.value), fl = U.uFl.value; RU.uSd.value.set(sx, sd.y, sz).normalize(); RU.uSk.value.set(sc.x * k, sc.y * k, sc.z * k); if (sd.y < .06) RU.uSk.value.set(0, 0, 0);
  room.wins.forEach((q, i) => { const S = SIDES[q[0]], face = clamp(-(S.n[0] * sx + S.n[2] * sz) / hyp(sx, sz) * .6 + .4, 0, 1), m = lerp(1.05, .75, eve) * (1 - (room.shut & 1 << i ? .88 : 0)); RU.uWk.value[i].set(...[0, 1, 2].map(j => (zen[j] * .55 + hzC[j] * .75 + hzW[j] * face * .8 + fl * .7) * m)); });
  /* an open door is one more window */
  { const i = NWIN - 1, d = Q.bath ? null : Q.tiny ? doors.van : doors.front, e = d && d.I ? smooth(.1, 1, d.k) : 0; RU.uWh.value[i].set(0, 0); RU.uWk.value[i].set(0, 0, 0); if (e > .01) { const [s, a] = Q.door, S = SIDES[s], face = clamp(-(S.n[0] * sx + S.n[2] * sz) / hyp(sx, sz) * .6 + .4, 0, 1); RU.uWc.value[i].set(...onWall(s, a, d.h / 2, -.02)); RU.uWi.value[i].set(...S.n); RU.uWh.value[i].set(d.w / 2 * e, d.h / 2); RU.uWk.value[i].set(...[0, 1, 2].map(j => (zen[j] * .5 + hzC[j] * .7 + hzW[j] * face * .8 + fl * .7) * lerp(.95, .7, eve) * e)); } }
  const sky_ = clamp((zen[0] + zen[1] + hzC[0] + hzC[1]) / 1.7, .25, 1), amb = room.lamps ? .4 : 0; RU.uAm.value.set(...[.235, .225, .21].map((v, j) => v * Math.max(sky_ * (1 - eve * .72), [.42, .36, .36][j] * (.45 + amb)))); RU.uRE.value = 1.45 + eve * .1; const on = room.lamps ? lerp(.28, 1, eve) : 0;
  for (let i = 0; i < 3; i++) { const L = Q.lamps[i]; RU.uLq.value[i].set(...(L || [0, -9, 0])); const w = L ? L[3] * on * (Q.tiny ? .8 : 1.5) : 0; RU.uLc.value[i].set(w * 1.35, w * .92, w * .50); } RU.uEm.value[1] = room.lamps ? lerp(1.1, 1.7, eve) : .02; RU.uEm.value[2] = 1.1;
}
/* step through a front door, or into the camper */
/* the room is built, and its windows are painted, before anybody goes in */
const baseOf = id => { const o = homeObj; return id === 'nomad' ? { x: P.x, z: P.z, a: P.h, y: P.y + .95, dz: -.86 } : { x: o.x, z: o.z, a: o.a, y: o.y + ({ house: .4, adobe: .15, stilt: 3.25 }[o.k] || .4), dz: 0 }; };
function makeRoom(id) { buildRoom(id); room.base = baseOf(id); roomLight(); if (PLANS[id] && !['bath', 'nomad'].includes(id)) room.main = id; }
function prepRoom(id) {
  const van = id === 'nomad'; if (id === 'bath') ready(room.main || yardOf); ready(id); useKit(id); room.base = baseOf(id); roomLight(); for (let i = snapQ.length; i--;) if (snapQ[i][0] === id) snapQ.splice(i, 1); snapWindows(); const S = room.plan.start; Object.assign(room, { x: S[0], z: S[1], yaw: S[2], tilt: -.06, y: van ? 1.5 : 1.62, vx: 0, vz: 0, v: 0, ph: 0, sit: null, look: 0, dragT: -9, sitT: 0, idle: 0, dy: 0 });
}
function dogIn() { const S = room.plan.start, [dx, dz] = room.id === 'nomad' ? [-.1, .1] : placeAt({ x: S[0], z: S[1], a: S[2] }, .7, .9); Object.assign(dog, { x: dx, z: dz, y: 0, h: S[2] + Math.PI, v: 0, idle: 2, sit: 1, lie: 0, wag: 1, zoom: 0, nap: null, want: false, tired: 0, at: room.id, gap: 0, fast: 0 }); inRoom(dog, .2); }
function goInside(id = save.home, quiet) {
  if (!homeObj || !PLANS[id]) return; if (mode === 'drone') droneOff(); dr.out = dr.back = false; me = foot; foot.down = false; foot.low = 0; foot.fly = 0; shutDoors(); doorstep(id === 'nomad' ? doors.van : doors.front); if (id !== 'nomad') { if (hunt && hunt.film < hunt.filmMax) { hunt.film = hunt.filmMax; if (!quiet) toast('Film refilled', 'good'); } foot.hp = 100; } release(); if (sheetOpen) closeSheet(); tips.stop(); hush(); prepRoom(id); foot.v = 0; foot.busy = null; peeps.self = false; dogIn();
  mode = 'home'; crewHome(false); paused = false; cam.near = .05; camFirst = true; deedT = 0; deed = null; hudMode(); snd.pause(false); last = performance.now();
}
/* leave the room without choosing where to go */
function roomOff() { shutDoors(); dog.at = ''; if (!room.id) return; if (mode === 'home') dropHeld(); room.stash[room.id] = room.loose; room.shower = room.tap = false; room.darts = null; room.radio = 0; room.alarm = 0; dog.job = null; dog.fast = 0; room.sit = null; room.party = false; room.look = 0; RU.uParty.value = 0; tv.off(true); crewHome(true); if (cam.view) cam.clearViewOffset(); cam.near = .3; cam.updateProjectionMatrix(); foot.pose = ''; dog.nap = null; dropKits(); }
const outSpot = van => { const o = homeObj, F = van ? doors.van.O : doors.front.O, [x, z] = F ? placeAt(F, 0, .95) : placeAt(o, DOORS[o.k][0], DOORS[o.k][1] + .5); return [x, z, van ? P.h - Math.PI / 2 : o.a, F && !van ? F.y : height(x, z)]; };
function dogOutside(van) { const [x, z, a, y] = outSpot(van), [dx, dz] = placeAt({ x, z, a }, -.8, .45); Object.assign(dog, { x: dx, z: dz, y: floorAt(dx, dz, y), h: a, at: 'out', gap: 0, nap: null, fast: 0, job: null }); }
/* on the other side of the front door, at once */
function outNow() {
  const van = room.id === 'nomad'; dropHeld(); room.look = 0; if (cam.view) cam.clearViewOffset(); foot.pose = ''; mode = 'walk'; crewHome(true); me = foot; release(); const [x, z, a, y] = outSpot(van); Object.assign(foot, { x, z, y: floorAt(x, z, y), dy: 0, h: a, yaw: a, tilt: .02 }); dogOutside(van); Object.assign(foot, { vx: 0, vz: 0, v: 0, down: false, low: 0, busy: null, safe: 2 }); camFirst = true; deed = null; deedT = 0; world(x, z, true); cullDirty = true; hudMode(); last = performance.now();
}

/* ---------- walking inside ---------- */
/* keeps a round body out of the walls and the furniture */
/* at: the room it is in, for those who may use the doors */
function inRoom(q, r, at) { const gate = at && throat(q, r, at); for (let k = 0; k < 2; k++) for (const b of room.boxes) { const dx = q.x - b.x, dz = q.z - b.z, ex = b.hx + r - abs(dx), ez = b.hz + r - abs(dz); if (ex <= 0 || ez <= 0) continue; if (ex < ez) q.x += (dx < 0 ? -1 : 1) * ex; else q.z += (dz < 0 ? -1 : 1) * ez; } const s = gate ? abs(cos(sideOf(gate, at).a)) > .7 ? 'z' : 'x' : ''; if (s !== 'x') q.x = clamp(q.x, -room.W / 2 + r, room.W / 2 - r); if (s !== 'z') q.z = clamp(q.z, -room.D / 2 + r, room.D / 2 - r); if (at) offLeaf(q, r * .7, at); }
let crackT = 0;
function roomStep(dt) {
  const m = room, K = I.key, key = (a, b) => (K[a] || K[b] ? 1 : 0), free = !fading && !sheetOpen; let mx = free ? I.mx + key('ArrowRight', 'KeyD') - key('ArrowLeft', 'KeyA') : 0, my = free ? I.my + key('ArrowUp', 'KeyW') - key('ArrowDown', 'KeyS') : 0; const l = hyp(mx, my); if (l > 1) { mx /= l; my /= l; }
  if (m.look && sheetName !== 'wardrobe') { m.look = 0; peeps.self = false; foot.pose = ''; if (cam.view) cam.clearViewOffset(); camFirst = true; }
  if (m.sit) { m.sitT += dt; m.vx = m.vz = m.v = 0; if (!tv.stick(mx, my, dt) && my < -.7 && m.sitT > .8) standUp(); }
  else {
    const s = sin(m.yaw), c = cos(m.yaw), sp = m.plan.tiny ? 1.5 : 2.5; m.vx = damp(m.vx, (s * my - c * mx) * sp, 12, dt); m.vz = damp(m.vz, (c * my + s * mx) * sp, 12, dt); const ox = m.x, oz = m.z; m.x += m.vx * dt; m.z += m.vz * dt; inRoom(m, .25, m.id); funnel(m, m.id, dt); const d = hyp(m.x - ox, m.z - oz); m.v = d / Math.max(dt, .001); const p0 = m.ph; m.ph += d * 4.3; if (m.v > .3 && Math.floor(m.ph / Math.PI) !== Math.floor(p0 / Math.PI)) snd.step(2, m.v * .6); m.idle = m.v > .2 ? 0 : m.idle + dt;
  }
  const bed = m.items.find(q => q.k === 'dogbed'); if (bed && (m.sit ? m.sitT > 5 : m.idle > 9)) dog.nap = [bed.x, bed.z]; else if (!m.sit && m.v > .4 && !dog.job) dog.nap = null; if (dog.at === m.id) dogStep(dt, m, true, q => { inRoom(q, bed && q.nap ? .02 : .2, m.id); q.y = q.nap && bed && hyp(q.x - bed.x, q.z - bed.z) < .4 ? .10 : 0; });
  const eve = lerp(.6, 1, dusk), fire = m.items.find(q => q.k === 'fire'); if (fire) { const f = (.75 + .25 * sin(time * 11) * sin(time * 7.3 + 1) + .12 * sin(time * 23)) * eve; RU.uLq.value[3].set(...(([x, z]) => [x, .55, z])(placeAt({ x: fire.x, z: fire.z, a: fire.ry }, 0, .5))); RU.uLc.value[3].set(1.5 * f, .62 * f, .18 * f); RU.uEm.value[3] = 1.5 + f; if ((crackT -= dt) < 0) { crackT = .12 + R() * .9; snd.crackle(); } } else RU.uLc.value[3].set(0, 0, 0);
  const juke = m.items.some(q => q.k === 'juke'); RU.uEm.value[4] = juke ? (m.party ? 1.3 + .5 * sin(time * 9) : .55) : 0; RU.uEm.value[5] = .55; RU.uEm.value[6] = 1.2; RU.uParty.value = m.party && save.furn.includes('disco') ? 1.5 : 0; if (fanM && fanM.visible && !calm) { fanM.rotation.y += dt * 2.4; fanM.updateMatrixWorld(); }
  /* a tornado next door makes the plates talk */
  if (wx.on && tor.g > .6 && dT() < 220) { const k = clamp(1.2 - dT() / 220, 0, 1); shake = Math.max(shake, k * .5); if (R() < dt * k * 5) snd.rattle(); }
  thingsStep(dt); if (m.plan.bath && tv.on && kits[m.main]) { useKit(m.main); tv.step(dt); useKit('bath'); } else tv.step(dt); deedStep(dt); windowsStep(dt);
}
/* the door of the camper is low */
const stoop = (sp, q) => { const d = doors.van; if (d.k < .5 || !sideOf(d, sp)) return 0; const [u, v] = offDoor(d, sp, q.x, q.z); return abs(u) < .8 ? .40 * (1 - smooth(.35, 1.15, abs(v))) : 0; }, roomEye = () => (room.plan.tiny ? 1.5 : 1.62) - stoop(room.id, room);
/* the camera is the player's head; on the sofa it turns to the screen */
function homeCamera(dt, por) {
  const m = room, K = Math.min(1, dt || .016), T = m.tv; let fov = por ? 68 : 55, x = m.x, z = m.z, y = roomEye() + (m.dy || 0); m.dy = (m.dy || 0) * Math.exp(-K * 5);
  if (m.look) { peeps.self = true; const Q = foot, dock = W < H || H > W * .95, up = 1.36, D = por ? 2.7 : 2.6, dx = sin(Q.h), dz = cos(Q.h); cam.fov = dock ? 50 : 42; cam.position.set(clamp(Q.x + dx * D, -m.W / 2 + .1, m.W / 2 - .1), up + .1, clamp(Q.z + dz * D, -m.D / 2 + .1, m.D / 2 - .1)); cam.lookAt(Q.x, up, Q.z); if (dock) cam.setViewOffset(W, H, 0, H * .24, W, H); else cam.setViewOffset(W, H, -Math.min(W * .27, 280), 0, W, H); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); return; }
  if (m.sit) { const s = m.sit; x = s.x; z = s.z; y = s.y; if (tv.on) { const d = hyp(T.x - x, T.z - z), fw = 2 * Math.atan(T.w * .56 / d / cam.aspect), fh = 2 * Math.atan(T.h * .76 / d); fov = clamp(Math.max(fw, fh) * 180 / Math.PI, 14, 104); } if (time - m.dragT > (tv.on ? 1.2 : 4)) { const ta = Math.atan2(T.x - x, T.z - z), tt = Math.atan2(T.y - y - (por ? .10 : .15) * T.h, hyp(T.x - x, T.z - z)); m.yaw += wrapA(ta - m.yaw) * (1 - Math.exp(-K * 4)); m.tilt = damp(m.tilt, tt, 4, K); } }
  else { const b = calm ? 0 : abs(sin(m.ph)) * .022 * clamp(m.v / 2, 0, 1); y += b; }
  if (camFirst) { eye.set(x, y, z); cam.fov = fov; } else { const k = 1 - Math.exp(-K * (m.sit || m.rise > 0 ? 5 : 40)); eye.x += (x - eye.x) * k; eye.y += (y - eye.y) * k; eye.z += (z - eye.z) * k; cam.fov = damp(cam.fov, fov, 4, K); } camFirst = false; m.rise = Math.max(0, (m.rise || 0) - K);
  const p = m.tilt, j = calm ? 0 : shake * .03; cam.position.copy(eye); cam.position.x += (R() - .5) * j; cam.position.y += (R() - .5) * j; cam.lookAt(eye.x + sin(m.yaw) * cos(p), eye.y + sin(p), eye.z + cos(m.yaw) * cos(p)); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
}
function homeLook(dx, dy) { if (room.look) { foot.h = wrapA(foot.h + dx * .01); return; } const k = cam.fov / 55; room.dragT = time; room.yaw = wrapA(room.yaw - dx * .0062 * k); room.tilt = clamp(room.tilt - dy * .0046 * k, -1.2, 1.1); }
function homeDraw() { if (!room.id) return; doorViews(); drawPeople(); drawThings(); ren.info.reset(); U.uEye.value.copy(cam.position); POST.ap = 0; crewHome(false); filmed(roomScene); }

/* ---------- everything you can use ---------- */
function sitDown(q) { const [x, z] = placeAt({ x: q.x, z: q.z, a: q.ry }, 0, q.k === 'bench' ? .05 : .02); room.sit = { x, z, y: q.k === 'bench' ? 1.18 : 1.10, q }; room.sitT = 0; room.dragT = -9; room.rise = 1; snd.step(0, 3); hudMode(); sitHud(); }
const sitHud = () => { if (mode === 'home' && room.sit) { setT('outT', 'Stand up'); $('out').classList.remove('thr'); show('out', true); layoutNotes(); } };
function standUp() { const s = room.sit; if (mode !== 'home' || !s) return; const [x, z] = placeAt({ x: s.q.x, z: s.q.z, a: s.q.ry }, 0, s.q.k === 'bench' ? .60 : .71); Object.assign(room, { sit: null, x, z, rise: .7, idle: 0 }); inRoom(room, .25); deedT = 0; snd.step(0, 3); hudMode(); }
const FRIDGE = ['Mustard, a battery and hope.', 'A sandwich from day one. It has seniority.', 'Half a pie. The other half is evidence.', 'Milk, best before the last tornado.', 'Three lemons and a note: “Buy food.”', 'The light works. That is the good news.'], COFFEE = ['Strong enough to hold a spoon and a grudge.', 'Coffee first. Judgment later.', 'The third cup is just for the noise.', 'It tastes like a decision.'], READ = ['“Wind: A Biography.” Chapter one ends abruptly.', '“101 Uses for a Barn Door.” Mostly flying.', '“Cows of the Upper Atmosphere.” Slim, but moving.', '“How to Fold a Map.” Page 40 is missing. It blew away.'], FISH = ['They remember nothing. Lucky them.', 'Fed. They act as if it never happened.', 'Six fish, one castle, no mortgage.'], BOXES = ['It says “Kitchen.” It is cables.', 'Cables, a trophy for participation, more cables.', 'You will unpack this next year. As planned.'];
const DEEDS_IN = {
  bed: ['Sleep', () => sleepNow(room.id === 'nomad' ? 'camper' : 'bed')], sofa: ['Sit down', sitDown], bench: ['Sit down', sitDown], ward: ['Wardrobe', openWardrobe], desk: ['Computer', () => openPc()], 
  guitar: ['Play', () => { snd.strum(room.chord = ((room.chord || 0) + 1) % 4); buzz(15); }], fish: ['Feed fish', () => say(pick(FISH), 3)], books: ['Read', () => say(pick(READ), 3, 'BOOK')], plant: ['Water it', () => say(pick(['It is taller than yesterday. So is the bill.', 'It leans toward the window. It wants out.', 'Watered. It said nothing, but in a grateful way.']), 3)], lava: ['Stare', () => say('A very slow storm, going nowhere. Relaxing.', 3)], fire: ['Add a log', () => { snd.hit(260, .15, .5); for (let i = 0; i < 4; i++) snd.crackle(); say('The only fire today that was on purpose.', 3); }], crates: ['Look inside', () => say(pick(BOXES), 3, 'BOX')], coats: ['Raincoat', () => say('Still wet. It has never been dry.', 3)],
  scope: ['Look up', () => { const c = forecast(save.day + 1).sort((a, b) => b.ef - a.ef)[0]; say(`Tomorrow, the biggest one around ${fmtClock(Math.round(c.h))}: ${KINDS[c.kind].name.toLowerCase()} near ${c.place}, ${efRange(c)}.`, 3, 'TELESCOPE'); }], juke: ['Jukebox', () => { room.party = !room.party; snd.beep(room.party ? 700 : 400, .04); if (room.party) { dog.zoom = 3; say(save.furn.includes('disco') ? 'I am not dancing. This is a sensor test.' : 'All it needs is a disco ball.', 3); } }], lamp: [() => room.lamps ? 'Lights off' : 'Lights on', flipLights], galley: ['Make coffee', () => { snd.crackle(); snd.gulp(.5); hold('coffee'); }]
};
DEEDS_IN.bed2 = DEEDS_IN.bed; DEEDS_IN.sofa2 = DEEDS_IN.sofa; DEEDS_IN.chair = DEEDS_IN.desk;
for (const k of ['tv', 'tv2', 'tvS', 'stand']) DEEDS_IN[k] = [() => tv.on ? 'TV off' : 'TV on', () => tv.toggle()];
const EYEH = { desk: 1.3 };
/* the thing under the dot in the middle of the screen wins; without one, the furniture right in front of the player */
function roomDeed() {
  if (sheetOpen || fading) return null; if (room.sit) return { label: tv.label(), go: () => tv.use() }; let best = null, bs = 9; const m = room, cp = cos(m.tilt), gx = sin(m.yaw) * cp, gy = sin(m.tilt), gz = cos(m.yaw) * cp, sees = (x, z) => abs(wrapA(Math.atan2(x - m.x, z - m.z) - m.yaw)), take = (s, label, go, k) => { if (s < bs) { bs = s; best = { label: typeof label === 'function' ? label() : label, go: k ? () => { did(k); go(); } : go }; } };
  hots((p, max, label, go, w = 0) => { const dx = p[0] - m.x, dy = p[1] - m.y, dz = p[2] - m.z, d = hyp(dx, dy, dz) || .01; if (d > max || hyp(dx, dz) > max) return; const a = Math.acos(clamp((dx * gx + dy * gy + dz * gz) / d, -1, 1)); if (a < .34 + .10 / d) take(a + d * .05 + w, label, go); });
  if (m.held && ITEMS[m.held.k].act) { const A = ITEMS[m.held.k].act; take(.26, A, useHeld); }
  const offer = (g, a, label, go, k) => { if (g <= .85 && a <= 1.0) take(.42 + g * .5 + a * .4, label, go, k); };
  for (const d of DL) { const F = sideOf(d, m.id); if (!F) continue; const g = hyp(F.x - m.x, F.z - m.z), [t, go] = doorWord(d); if (g < 1.9 && sees(F.x, F.z) < .5) take(d.to ? .36 : .24, t, go, d.n === 'bath' ? 'bath' : undefined); if (!d.to) offer(g - .5, sees(F.x, F.z), t, go, d.n === 'bath' ? 'bath' : undefined); }
  /* furniture that the eyes rest on: a ray through its box */
  for (const q of m.items) { const D = DEEDS_IN[q.k]; if (!D) continue; const y1 = q.y + Math.max(q.h, EYEH[q.k] || 0), T = [[m.x, gx, q.x - q.hx, q.x + q.hx], [m.y, gy, q.y, y1], [m.z, gz, q.z - q.hz, q.z + q.hz]]; let a = 0, b = 2.3; for (const [o, d, l, h] of T) { const u = (l - o) / (d || 1e-6), v = (h - o) / (d || 1e-6); a = Math.max(a, Math.min(u, v)); b = Math.min(b, Math.max(u, v)); } if (a < b) take(.21 + a * .05, D[0], () => D[1](q), q.k); }
  for (const q of m.items) { const D = DEEDS_IN[q.k]; if (!D) continue; const px = clamp(m.x, q.x - q.hx, q.x + q.hx), pz = clamp(m.z, q.z - q.hz, q.z + q.hz); offer(hyp(px - m.x, pz - m.z), Math.min(sees(q.x, q.z), sees(px, pz)), D[0], () => D[1](q), q.k); }
  if (dog.pet <= 0 && !dog.job) { const g = dog.at === m.id ? hyp(dog.x - m.x, dog.z - m.z) : 9, a = Math.acos(clamp(((dog.x - m.x) * gx + (.45 - m.y) * gy + (dog.z - m.z) * gz) / hyp(dog.x - m.x, .45 - m.y, dog.z - m.z), -1, 1)); if (g < 1.6 && a < .40) take(a + .06, 'Pet Doppler', petDog, 'dog'); else offer(g - .5, sees(dog.x, dog.z) + .3, 'Pet Doppler', petDog, 'dog'); }
  for (const [s, a] of m.plan.frames) { const [x, , z] = onWall(s, a, 0); offer(hyp(x - m.x, z - m.z) + .1, sees(x, z) + .1, 'Photos', () => { aTab = 'photos'; openAlbum(); }, 'photos'); } return best;
}

/* ---------- sleep ---------- */
const DREAMS = ['You dreamed of a road without corners. Then it turned out to be a ceiling fan.', 'You dreamed that a cow drove and you were photographed.', 'You dreamed of silence. It was suspicious the whole time.', 'You dreamed the tornado apologized. It returned a mailbox. Not yours.', 'You dreamed of an umbrella salesman in Red Mesa. He was very optimistic.', 'You dreamed that Doppler could talk. He asked for a raise.', 'You dreamed of the perfect photo. Your thumb was in it.', 'You dreamed that all fourteen gnomes were on your roof, voting.', 'You dreamed of a truck with a working heater. You woke up warm and sad.', 'No dreams. Just eight hours of professional sleep.'];
const REST = { bed: .12, bed2: .20, camper: .08, truck: .04 };
let nightCard = null;
function sleepNow(k) {
  if (fading) return; if (!calmNow()) { toast('Nobody sleeps through that'); return; } const q = k === 'bed' && save.furn.includes('bed2') ? 'bed2' : k; snd.snore(); hush(); tv.off(); for (const d of DL) d.to = 0;
  fade(() => {
    if (wx.on) stormOver(); wx.gloom = 0; morning(); if (hunt) { fileShots(); newDayHunt(); hunt.rested = 0; } save.rest = REST[q]; hunt.rested = save.rest; save.stats.slept++; const siren = save.day > 3 && hash2(save.day, 41, save.stats.slept) < .17; nightCard = null; if (siren) { const c = forecast()[save.day % 3]; nightCard = { ...c, i: -1, night: true, mood: 'night', bow: false, pay: Math.round(c.pay * 30) / 20 }; save.clock = 3.2; } store(); rebuild(); parkTor(); wetNow = region.wet * .25; applySky();
    if (mode === 'home') { snapWindows(); roomLight(); if (!save.furn.includes('dogbed')) dog.idle = 9; } camFirst = true; hudMode(); if (k === 'bed') award('bed'); else award('camper');
    const pct = Math.round(save.rest * 100); if (nightCard) { snd.sirens(200); sheet('dream', `<h2>${fmtClock(3.2)}</h2><p class="lead">The county siren is singing. There is a tornado in the dark near ${nightCard.place}, ${KINDS[nightCard.kind].name.toLowerCase()}, ${efRange(nightCard)}. It pays ×${nightCard.pay.toFixed(2).replace(/0$/, '')}. Your boots are by the door, which is suspicious.</p><div class="acts two"><button class="cta" data-a="siren">Go out in pajamas</button><button class="btn" data-a="wake">Go back to sleep</button></div>`); }
    else sheet('dream', `<h2>Good morning</h2><p class="lead">Day ${save.day}, ${fmtClock(save.clock)}. ${DREAMS[(save.day * 7 + save.stats.slept) % DREAMS.length]}</p><p class="lead">You are rested. Everything pays <b>${pct}% more</b> today.</p><div class="acts"><button class="cta" data-a="wake">Get up</button></div>`);
  }, 900);
}

/* ---------- wardrobe and computer ---------- */
function openWardrobe() {
  const w = room.items.find(q => q.k === 'ward'); if (!room.look && w) { const [x, z] = placeAt({ x: w.x, z: w.z, a: w.ry }, 0, .95); Object.assign(foot, { x, z, y: 0, h: w.ry, v: 0, ph: 0, low: 0, fly: 0, tilt: 0, yaw: w.ry, busy: null }); room.look = 1; peeps.self = true; } const L = save.look, row = (k, list) => `<div class="sw ${list.length === 5 ? 'five' : ''}">${list.map(([n, c], i) => `<button data-a="look" data-k="${k}" data-v="${i}" class="${L[k] === i ? 'on' : ''}" aria-pressed="${L[k] === i}"><i style="background:${c}"></i>${n}</button>`).join('')}</div>`;
  sheet('wardrobe', `${head('Wardrobe')}<h3 class="sub">Jacket</h3>${row('jacket', JACKETS)}<h3 class="sub">Hat</h3>${row('hat', HATS.map(([n], i) => [n, ['#2c3a40', '#7a5836', '#4a5a60', '#e8c21e', '#3b2a1e'][i]]))}<h3 class="sub">Skin</h3>${row('skin', SKINS.map((c, i) => [`Tone ${i + 1}`, c]))}<p class="lead" style="margin-top:14px">Drag the picture to turn around.</p>`, true); layoutNotes();
}
let pTab = 'furn';
function openPc() {
  let h = ''; const rk = rankOf(save.rep);
  if (pTab === 'furn') h = Object.entries(FURN).map(([k, [n, d, c]]) => { const own = save.furn.includes(k); return `<div class="item"><h3>${n}</h3><button class="buy num ${own ? 'own' : ''}" data-a="furn" data-v="${k}" aria-label="${n}: ${own ? 'owned' : 'buy for ' + cash(c)}" ${own || save.money < c ? 'disabled' : ''}>${own ? 'Owned' : cash(c)}</button><p>${d}</p></div>`; }).join('');
  else if (pTab === 'homes') h = Object.entries(HOMES).map(([k, H]) => { const own = save.homes.includes(k), here = yardOf === k, shut = !own && UNLOCK[H.region] > rk; return `<div class="item"><h3>${H.name}, ${REGIONS[H.region].name}</h3><button class="buy num ${own ? 'own' : ''}" data-a="house" data-v="${k}" ${here || shut || (!own && save.money < H.price) ? 'disabled' : ''}>${here ? 'You are here' : own ? 'Drive there' : shut ? 'Locked' : cash(H.price)}</button><p>${H.text}${shut ? ` Opens at the rank of ${RANKS[UNLOCK[H.region]][1]}.` : ''}</p></div>`; }).join('') + '<p class="lead" style="margin-top:14px">Your furniture moves with you. Doppler supervises.</p>';
  else { const N = save.news; h = stormList() + (N ? `<h3 class="sub">In the paper</h3><p class="lead"><b>${esc(N.h)}.</b> ${esc(N.s)}</p>` : ''); }
  sheet('pc', `<div class="bar"><div><h2>Computer</h2><p class="num" style="font-weight:700;font-size:18px;margin-top:5px">${cash(save.money)} in the bank</p></div>${XB}</div>${tabs([['furn', 'Furniture'], ['homes', 'Homes'], ['news', 'Weather']], pTab)}${h}`);
}
function buyFurn(k, c = FURN[k] && FURN[k][2]) { if (!FURN[k] || save.furn.includes(k) || save.money < c) return false; save.money -= c; save.furn.push(k); if (save.furn.length >= 8) award('cozy'); store(); snd.buy(); buzz(20); if (mode === 'home') refit(); hudNums(); return true; }
/* the room changed: build it again around the player */
function refit() { const s = room.sit && room.sit.q.k; buildRoom(room.id); room.base = baseOf(room.id); roomLight(); if (s) { const q = room.items.find(q => q.k.startsWith(s.slice(0, 4))); if (q) { const [x, z] = placeAt({ x: q.x, z: q.z, a: q.ry }, 0, .02); room.sit = { ...room.sit, x, z, q }; } } else inRoom(room, .25); inRoom(dog, .2); }
/* actions of the sheets that belong to the house */
function homeAct(a, d) {
  if (a === 'call') { act('cont'); if (CALLS[d.v]) CALLS[d.v][1](); } else if (a === 'look') { if (LOOK0[d.k] === undefined) return true; save.look[d.k] = clamp(+d.v || 0, 0, LOOKN[d.k]); store(); openWardrobe(); } else if (a === 'furn') { if (buyFurn(d.v)) openPc(); else snd.ui('down'); } else if (a === 'house') { if (save.homes.includes(d.v)) { if (!travel(d.v)) snd.ui('down'); } else if (buyHome(d.v)) openPc(); else snd.ui('down'); } else if (a === 'roads') openTravel(); else if (a === 'go') travel(d.v); else if (a === 'waits') { act('cont'); waitStorm(); } else if (a === 'nap') { act('cont'); sleepNow(carC.camper ? 'camper' : 'truck'); }
  else if (a === 'wake' || a === 'siren') {
    const c = nightCard; nightCard = null; closeSheet(); deedT = 0; last = performance.now(); if (c && a === 'siren') { snd.ui('up'); stormComes(c); if (mode === 'home') dissolve(goOut); else hudMode(); } else { if (c) { save.clock = 7.3; passed(); applySky(); if (mode === 'home') { snapWindows(); roomLight(); } } hudMode(); }
  } else return false; return true;
}
