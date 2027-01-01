/* ==================== 33 passage: doors that really open ==================== */
/* A door joins two places: the room I and the outside O (the yard, or the bathroom). Each side has a frame { x, y, z, a }: the middle of the sill and the way out of the room.
   While the door is open, the place behind it is drawn live into a picture of its own, from where the eyes would be over there, and the doorway shows that picture.
   Whoever walks over the sill changes places at that moment: position, view and speed carry over, so nothing jumps. The player opens, closes and walks; the door never does it for them. */
const DOOR_OUT = { house: [0, 3.86, .45, 1.10, 2.30, '#5d3b28', '#ece7db'], adobe: [.6, 3.61, .07, 1.10, 2.14, '#4d7f86', '#7a5233'], stilt: [.9, 3.02, 3.25, 1.70, 2.24, '#56757c', '#f4f2ec'] };   // where the front door hangs: sideways, ahead, sill, width, height, color, color of the frame
const DOOR_IN = { prairie: '#7a2f22', desert: '#2f7378', coast: '#4d8a94', nomad: '#dcd3bd' };
/* w, h: the opening. deep: how thick the wall is. g: the side of the hinges, 1 is left for somebody who leaves the room */
const doors = { front: { n: 'front', w: .92, h: 2.06, deep: .14, g: 1 }, van: { n: 'van', w: .60, h: 1.46, deep: .05, g: 1 }, bath: { n: 'bath', w: .82, h: 2.06, deep: .10, g: -1 } }, DL = Object.values(doors);
for (const d of DL) Object.assign(d, { k: 0, to: 0, s: 1, I: null, O: null, in: '', out: '', q: null, leafI: null, leafO: null, rim: null, t: 0, slam: 0 });
const here = () => mode === 'home' ? room.id : 'out';
let stageAt = null;                                                    // the place that is being drawn, when it is not the one the player is in
const sideOf = (d, sp) => sp === d.in ? d.I : sp === d.out ? d.O : null, otherOf = (d, sp) => sp === d.in ? d.out : d.in;
/* a place as seen from a frame: how far to the left of the way out, how far out */
const inFrame = (F, x, z) => { const dx = x - F.x, dz = z - F.z, s = sin(F.a), c = cos(F.a); return [dx * c - dz * s, dx * s + dz * c]; };
/* how far in front of the door, on this side of it, and how far off its middle */
const offDoor = (d, sp, x, z) => { const [u, v] = inFrame(sideOf(d, sp), x, z); return [u, sp === d.in ? -v : v]; };
const ajar = () => mode === 'home' ? Math.max(room.id === doors.front.in ? doors.front.k : 0, room.id === doors.van.in ? doors.van.k : 0) : 0;

/* ---------- the meshes: a leaf for each side, a frame on the house, the picture in the doorway ---------- */
function leafParts(d, cin, cout) {
  const w = d.w - .012, h = d.h - .012, t = d.n === 'van' ? .030 : .044, x0 = -d.g * d.w / 2, y0 = d.h / 2, L = [[box(w, h, t * .6), cin, [x0, y0, 0], [0, 0, 0], { g: .3 }]], glass = d.n === 'van' || cin === DOOR_IN.coast;
  for (const [s, c] of [[1, cout], [-1, cin]]) {
    L.push([box(w, h, t * .2), c, [x0, y0, s * t * .4], [0, 0, 0], { g: .3 }]); const at = (x, y, a, b, col, o) => L.push([box(a, b, .010), col, [x0 + x, y, s * (t / 2 + .003)], [0, 0, 0], o]);
    if (glass) { at(0, d.h * .72, w * .62, d.h * .30, '#1c2a2e', { g: 1 }); for (const q of [-1, 1]) { at(q * w * .33, d.h * .72, .035, d.h * .34, c, { g: .3, m: .86 }); at(0, d.h * .72 + q * d.h * .16, w * .70, .035, c, { g: .3, m: .86 }); } if (d.n !== 'van') for (const q of [-.19, .19]) at(q, .55, .28, .62, c, { g: .3, m: .84 }); else at(0, d.h * .28, w * .66, d.h * .34, c, { g: .3, m: .92 }); }
    else for (const [y, H2] of [[.55, .62], [1.42, .72]]) for (const q of [-.2, .2]) at(q * w / .9, y, .29, H2, c, { g: .3, m: .84 });
    const kx = -d.g * (d.w - .08), ky = d.n === 'van' ? .70 : 1.0; L.push([cyl(.010, .010, .05, 8).rotateX(Math.PI / 2), '#b08a3e', [kx, ky, s * (t / 2 + .02)], [0, 0, 0], { s: 1, g: .8 }], [sph(.030, 10, 8), '#b08a3e', [kx, ky, s * (t / 2 + .05)], [0, 0, 0], { s: 1, g: .8 }]);
  }
  if (d.n === 'bath') L.push([cbox(.12, .07, .008, .003), '#2f7378', [x0, 1.60, -t / 2 - .010]]); return L;
}
const doorMesh = (parts, m, to) => { const q = new T3.Mesh(mk(parts, { ao: 0 }), m); q.frustumCulled = false; to.add(q); return q; };
function makeDoors() {
  for (const d of DL) {
    d.q = new T3.Mesh(new T3.PlaneGeometry(1, 1), mat(`uniform float uOn;void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);if(uOn>.5)gl_Position.z=-gl_Position.w*.9999;}`, `uniform sampler2D tDo;void main(){gl_FragColor=vec4(texture2D(tDo,gl_FragCoord.xy/uRes).rgb,1.);}`, { side: T3.DoubleSide }, { tDo: { value: null }, uOn: { value: 0 } }));
    d.q.frustumCulled = false; d.q.visible = false; d.q.renderOrder = -20; d.q.scale.set(d.w, d.h, 1); d.q.rotation.order = 'YXZ'; scene.add(d.q);
  }
  const box_ = (x, y, z, w, h, t, c, o) => [box(w, h, t), c, [x, y, z], [0, 0, 0], o || { g: .25 }], d = doors.van;
  d.leafO = doorMesh(leafParts(d, DOOR_IN.nomad, '#dcd3bd'), objMat, scene); d.rim = doorMesh([...[1, -1].map(s => box_(s * (d.w / 2 + .03), d.h / 2, .0, .06, d.h + .06, .05, '#8d8a7c')), box_(0, d.h + .03, 0, d.w + .12, .06, .05, '#8d8a7c'), box_(0, -.03, .02, d.w + .10, .06, .10, '#7f8886', { g: .5 }), box_(0, -.34, .20, .58, .04, .26, '#7f8886', { g: .5 }), box_(0, -.66, .46, .58, .04, .26, '#7f8886', { g: .5 }), ...[1, -1].map(s => [beam([s * .27, -.05, .04], [s * .27, -.68, .55], .012, .012, 6), '#59625f'])], objMat, scene);
}
/* the front door of the house in this yard */
function hangFront() {
  const d = doors.front, k = homeObj.k, D = DOOR_OUT[k]; for (const q of ['leafO', 'rim']) if (d[q]) { scene.remove(d[q]); d[q].geometry.dispose(); d[q] = null; } if (!D) return; const [x, z] = placeAt(homeObj, D[0], D[1]), sw = (D[3] - d.w) / 2 + .07, sh = D[4] - d.h + .07, c = D[6], tr = { g: .25 };
  d.g = yardOf === 'desert' ? -1 : 1; d.out = 'out'; d.O = { x, z, y: homeObj.y + D[2], a: homeObj.a }; d.leafO = doorMesh(leafParts(d, DOOR_IN[yardOf], D[5]), objMat, scene); d.leafO.layers.enable(1);
  d.rim = doorMesh([...[1, -1].map(s => [box(sw, D[4] + .07, .11), c, [s * (d.w / 2 + sw / 2), (D[4] + .07) / 2, -.005], [0, 0, 0], tr]), [box(d.w, sh, .11), c, [0, d.h + sh / 2, -.005], [0, 0, 0], tr], [box(d.w + .16, .05, .20), '#6f6a60', [0, -.027, .03], [0, 0, 0], tr], [cbox(.84, .018, .5, .006), '#6b5a44', [0, .009, .48]]], objMat, scene); placeMesh(d.rim, d.O, 0, 0, 0);
}
function placeMesh(m, F, u, v, turn) { const [x, z] = placeAt(F, u, v); m.position.set(x, F.y, z); m.rotation.set(0, F.a + turn, 0); m.updateMatrixWorld(); }
/* the sides of the doorway, seen from both places; they belong to the room */
function jamb(d, s, a, c) {
  const L = [], T = d.deep, n = s === 'f' || s === 'b', add = (q, y, w, h) => L.push([n ? box(w, h, T) : box(T, h, w), c, onWall(s, a + q, y, -T / 2), [0, 0, 0], { g: .25 }]); if (!T) return L;
  for (const q of [1, -1]) add(q * (d.w / 2 + .01), d.h / 2, .02, d.h + .04); add(0, d.h + .01, d.w, .02); add(0, -.01, d.w, .02); return L;
}
/* the kit of a room hangs its doors when it is built */
function hangDoors(Q) {
  const mine = Q.bath ? [['bath', ...Q.door, 1]] : Q.tiny ? [['van', ...Q.door]] : [['front', ...Q.door], ['bath', 'f', -2.85 * Q.m]];
  for (const [k, s, a, far] of mine) {
    const d = doors[k], n = SIDES[s].n, p = onWall(s, a, 0, far ? 0 : -d.deep), F = { x: p[0], y: 0, z: p[2], a: Math.atan2(-n[0], -n[2]) + (far ? Math.PI : 0) }, L = far ? 'leafO' : 'leafI'; if (far) d.O = F; else d.I = F; if (k === 'bath') { if (far) d.out = 'bath'; else d.in = Q.id; } else d.in = Q.id; if (k === 'front') d.g = Q.m; 
    if (d[L]) { if (d[L].parent) d[L].parent.remove(d[L]); d[L].geometry.dispose(); } d[L] = doorMesh(leafParts(d, k === 'bath' ? '#e9e3d3' : DOOR_IN[Q.id], k === 'bath' ? '#e9e3d3' : k === 'van' ? '#dcd3bd' : (DOOR_OUT[homeObj.k] || [])[5] || '#5d3b28'), roomMat, kit.g);
  }
}
const swingOf = d => d.s * d.g * (d.s > 0 && d.n !== 'bath' ? 1.78 : 1.50) * smooth(0, 1, d.k);

/* ---------- opening and closing ---------- */
function openDoor(d, who = true) {
  const sp = here(); if (sp === 'out' && d.n !== 'bath') { const id = d.n === 'van' ? 'nomad' : yardOf; ready(id); d.in = id; if (d.k <= 0) freshen(id); } if (d.n === 'bath') ready(sp === 'bath' ? room.main : 'bath'); if (!d.I || !d.O) return;
  for (const q of DL) if (q !== d && q.n !== 'bath' && d.n !== 'bath') q.to = 0; if (d.k <= 0) d.s = d.n === 'van' || sp === d.in ? 1 : -1; d.to = 1; d.t = 0; if (who) { snd.door(); buzz(12); } if (calm) d.k = 1; deedT = 0;
}
function closeDoor(d) { d.to = 0; d.t = 0; snd.creak(false); deedT = 0; }
function shutDoors() { for (const d of DL) { d.k = d.to = 0; if (d.q) d.q.visible = false; } dropView(); }
/* somebody in the doorway keeps it open */
const inGap = (d, sp, q) => { const F = sideOf(d, sp); if (!F || (q === foot && me !== foot)) return false; const [u, v] = offDoor(d, sp, q.x, q.z); return abs(u) < d.w / 2 + .1 && v < .55 && v > -.55; };
/* walking: true while somebody is between the posts of an open door. They are kept off the posts, and the wall lets them through */
function throat(q, r, sp) {
  for (const d of DL) {
    const F = sideOf(d, sp); if (!F || d.k < .55) continue; const T = sp === d.in ? d.deep : .1, [u, v] = offDoor(d, sp, q.x, q.z), lim = d.w / 2 - .07; if (abs(u) > lim || v > r + T + .03 || v < -.6 || (sp === 'out' && q.y !== undefined && abs(q.y - F.y) > 1.15)) continue;
    const free = Math.max(.05, lerp(lim, d.w / 2 - .25, clamp((r + T - v) / r, 0, 1))), c = clamp(u, -free, free); if (c !== u) [q.x, q.z] = placeAt(F, c, sp === d.in ? -v : v); return d;
  }
  return null;
}
/* a doorway is narrower than a thumb is exact: who walks toward an open one drifts to its middle */
function funnel(q, sp, dt) { for (const d of DL) { const F = sideOf(d, sp); if (!F || (sp === 'out' && abs(q.y - F.y) > 1.15)) continue; const [u, v] = offDoor(d, sp, q.x, q.z); if (d.k < .55) { if (sp === 'out' && v > 0 && v < .44 && abs(u) < 1.25) [q.x, q.z] = placeAt(F, u, .44); continue; } if (v < 0 || v > 1.3 || abs(u) > d.w / 2 + .3) continue; if (sp === 'out' && v < 1) q.slow = Math.min(q.slow || 1, .55); const sg = sp === d.in ? 1 : -1, go = (q.vx * sin(F.a) + q.vz * cos(F.a)) * sg; if (go > .3) [q.x, q.z] = placeAt(F, u * Math.exp(-dt * 2.2 * go), sp === d.in ? -v : v); } }
/* 0 at an open door, 1 away from it: behind the shoulder there is no room for a camera in a doorway */
const doorFar = q => { let s = 1; for (const d of [doors.front, doors.van]) if (d.O && d.k > .2 && abs(q.y - d.O.y) < 1.4) s = Math.min(s, smooth(.9, 2.8, hyp(q.x - d.O.x, q.z - d.O.z))); return s; };
/* an open leaf is solid */
function offLeaf(q, r, sp) {
  for (const d of DL) { const F = sideOf(d, sp); if (!F || d.k < .9 || (d.s > 0) !== (sp === d.out) || (sp === 'out' && abs((q.y || 0) - F.y) > 1.3)) continue; const w = -d.g, th = swingOf(d), ux = w * cos(th), uz = -w * sin(th), [u, v] = inFrame(F, q.x, q.z), a = u - d.g * d.w / 2, t = clamp(a * ux + v * uz, 0, d.w), nx = a - ux * t, nz = v - uz * t, l = hyp(nx, nz) || .01; if (l < r) { const k = (r - l) / l; [q.x, q.z] = placeAt(F, u + nx * k, v + nz * k); } }
}
/* over the sill: the same step ends in the other place */
function stepOver(d) {
  const from = here(), to = otherOf(d, from), F = sideOf(d, from), G = sideOf(d, to), da = G.a - F.a, out = from === 'out', w = out ? foot : room, p = cam.position, turn_ = (x, z) => [x * cos(da) + z * sin(da), z * cos(da) - x * sin(da)], map = (x, z) => placeAt(G, ...inFrame(F, x, z)), [x, z] = map(w.x, w.z), [vx, vz] = turn_(w.vx, w.vz), [ex_, ez_] = map(p.x, p.z), ey_ = p.y - F.y + G.y, yaw = wrapA(w.yaw + da), tilt = w.tilt, ph = w.ph, walked = w.v; eye.set(ex_, ey_, ez_);
  if (to !== 'out') {
    useKit(to); Object.assign(room, { x, z, yaw, tilt: clamp(tilt, -1.2, 1.1), vx, vz, v: walked, ph, sit: null, look: 0, idle: 0, dragT: time, rise: 0 }); room.dy = ey_ - G.y - roomEye();
    if (out) { mode = 'home'; paused = false; foot.v = 0; foot.busy = null; foot.down = false; foot.low = 0; peeps.self = false; crewHome(false); doorstep(d); tips.stop(); if (d.n === 'front') { if (hunt && hunt.film < hunt.filmMax) { hunt.film = hunt.filmMax; toast('Film refilled', 'good'); } foot.hp = 100; } }
  } else {
    dropHeld(); room.look = 0; mode = 'walk'; me = foot; crewHome(true); Object.assign(foot, { x, z, y: G.y, h: yaw, yaw, tilt, vx, vz, v: walked, ph, down: false, low: 0, busy: null, fly: 0, lock: 0, safe: 2, dragT: time }); foot.dy = ey_ - G.y - 1.62 + stoop('out', foot); arm = .12; peeps.self = false; foot.pose = '';
  }
  camFirst = false; deed = null; deedT = 0; hudMode();
}
/* whoever is at home is, for the storm and the world, standing on the doorstep */
function doorstep(d = doors.front) { const F = d.O; if (!F || d.n === 'bath') return; const [x, z] = placeAt(F, 0, .8); Object.assign(foot, { x, z, y: F.y }); }

/* ---------- every step ---------- */
let nearT = 0; const snapQ = [];
/* built, or built again because something in it has changed */
const sigOf = id => [save.furn.join(), Object.keys(save.ach).length, album.length, album[0] ? album[0].u.length : 0, save.day, id].join('|');
function ready(id) { const k = kits[id]; if (k && k.sig === sigOf(id) && (kit === k ? room : k.f).plan) return; const was = kit && kit.id; makeRoom(id); if (was && was !== id && kits[was]) useKit(was); freshen(id); }
/* its windows get new pictures, one at a time */
function freshen(id) { const k = kits[id]; if (!k) return; const W_ = (kit === k ? room : k.f).wins; for (const s of new Set(W_.map(q => q[0]))) if (!snapQ.some(q => q[0] === id && q[1] === s)) snapQ.push([id, s]); }
function snapNext() { const [id, s] = snapQ.shift(); if (!kits[id]) return; const was = kit && kit.id; useKit(id); if (id === 'nomad') room.base = baseOf(id); snapWindows([s]); roomLight(); if (was && was !== id && kits[was]) useKit(was); }
function doorStep(dt) {
  if (!homeObj || mode === 'menu') return; const sp = here(), S = seer(), F = doors.front, V = doors.van, B = doors.bath, own = ownHere();
  if (carC.camper && !P.fly) { const [x, z] = placeAt(P, -1.19, .52); V.O = { x, z, y: P.y + 1.02 + (truck.body ? truck.body.lift : 0), a: P.h - Math.PI / 2 }; V.out = 'out'; } else if (V.k > 0 && sp !== 'nomad') { V.k = V.to = 0; }
  /* rooms are prepared while the player is still on the way */
  if ((nearT -= dt) < 0) {
    nearT = .15; if (sp === 'out') { const a = own && F.O && !fading ? hyp(S.x - F.O.x, S.z - F.O.z) : 99, b = V.O && carC.camper && me === foot ? hyp(S.x - V.O.x, S.z - V.O.z) : 99; if (a < 16) ready(yardOf); else if (b < 6) ready('nomad'); if (snapQ.length && Math.min(a, b) < 16) snapNext(); }
    else { if (kits[room.id] && !room.plan.bath && !room.plan.tiny && !kits.bath) ready('bath'); if (snapQ.length) snapNext(); }
  }
  for (const d of DL) {
    const L = d.leafI || d.leafO; if (!L) continue; const N = sideOf(d, sp); d.t += dt;
    if (d.to && sp === 'out' && d.O && d.n !== 'bath' && (hyp(S.x - d.O.x, S.z - d.O.z) > 24 || (d === V && (P.fly || me === P)))) { d.to = 0; if (hyp(S.x - d.O.x, S.z - d.O.z) > 60) d.k = 0; }
    /* the wind closes what nobody holds */
    if (d.to && d !== B && d.k >= 1 && wx.on && d.t > 4 && windAt(dT()) > 11 && !(N && inGap(d, sp, sp === 'out' ? foot : room))) { d.to = 0; d.slam = 1; }
    const stop = !d.to && d.k > 0 && ((N && inGap(d, sp, sp === 'out' ? foot : room)) || (dog.at && sideOf(d, dog.at) && inGap(d, dog.at, dog))), k0 = d.k; if (!stop) d.k = calm ? d.to : clamp(d.k + (d.to ? dt / .62 : -dt / (d.slam ? .18 : .5)), 0, 1);
    /* the dog makes room */
    if (!d.to && d.k > 0 && dog.at && sideOf(d, dog.at) && inGap(d, dog.at, dog)) { const G = sideOf(d, dog.at), [u, v] = offDoor(d, dog.at, dog.x, dog.z); dog.nap = null; [dog.x, dog.z] = placeAt(G, u, (dog.at === d.in ? -1 : 1) * (v + dt * 1.8)); }
    if (k0 > 0 && d.k <= 0) { snd.hit(d.slam ? 180 : 260, .16, d.slam ? .9 : .4); if (d.slam) { buzz(30); shake = Math.max(shake, .3); toast('The wind shut the door'); } d.slam = 0; }
    const th = swingOf(d); if (d.leafI && d.I) placeMesh(d.leafI, d.I, d.g * d.w / 2, 0, th); if (d.leafO && d.O) placeMesh(d.leafO, d.O, d.g * d.w / 2, 0, th);
    if (k0 !== d.k && N && sp !== 'out') roomLight();
  }
  const van = carC.camper && V.O; V.rim.visible = V.leafO.visible = !!van && V.k > 0; if (V.rim.visible) placeMesh(V.rim, V.O, 0, 0, 0);
  if (F.leafO) F.leafO.visible = F.rim.visible = homeDist(S) < 260; if (sp === 'out' && F.k > 0 && tv.on && kit && kit.id === yardOf) tv.step(dt);
  if (sp !== 'out' && !room.look) doorstep(sp === 'nomad' ? V : F);
  /* the walker */
  if (sp === 'out' ? mode === 'walk' && me === foot && !foot.fly && !foot.shel : !room.sit && !room.look) { const q = sp === 'out' ? foot : room; for (const d of DL) { if (!sideOf(d, sp) || d.k < .55 || (sp === 'out' && abs(foot.y - d.O.y) > 1.15)) continue; const [u, v] = offDoor(d, sp, q.x, q.z); if (v <= 0 && v > -.8 && abs(u) < d.w / 2) { stepOver(d); break; } } }
  dogDoors(dt); if (!DL.some(d => d.k > 0)) dropView();
}
/* the dog comes along, through the door like everybody else. Behind a closed one he finds his own way, and never says which */
function dogDoors(dt) {
  const sp = here(); if (!dog.at || dog.at === sp) { dog.gap = 0; return; } if ((sp === 'out' && !dogHome) || sp === 'nomad' && homeDist(P) > 60 && dog.at === 'out') { if (sp === 'nomad') dogTo(sp); return; }
  const d = DL.find(q => q.k > .7 && sideOf(q, sp) && sideOf(q, dog.at)); dog.gap = (dog.gap || 0) + dt; if (!d) { if (dog.gap > 1.6) dogTo(sp); return; } if (dog.gap > 9) { dogTo(sp); return; }
  const at = dog.at, N = sideOf(d, at), sg = at === d.in ? -1 : 1, [u, v] = offDoor(d, at, dog.x, dog.z), aim_ = abs(u) > .2 && v > .5 ? placeAt(N, 0, sg * .7) : placeAt(N, 0, -sg * .9); dog.nap = aim_; dog.fast = 1; if (at === 'out') { const w = upstairs(N.y); if (w) dog.nap = w; } dog.job = null; dog.idle = 0; dog.lie = dog.sit = 0;
  dogStep(dt, { x: dog.nap[0], z: dog.nap[1], v: 0 }, at !== 'out', at === 'out' ? q => onLawn(q, throat(q, .2, 'out')) : q => dogRoom(q, at)); const [, v2] = offDoor(d, at, dog.x, dog.z);
  if (v2 < 0) { const G = sideOf(d, sp), [x, z] = placeAt(G, ...inFrame(N, dog.x, dog.z)); Object.assign(dog, { x, z, y: G.y, h: dog.h + G.a - N.a, at: sp, nap: null, fast: 0, want: true, gap: 0 }); }
}
/* the house on stilts: the way to a place as high as y goes over the stairs. Null when he may walk straight on */
function upstairs(y) {
  if (!homeObj || homeObj.k !== 'stilt' || abs(y - dog.y) < 1) return null; const [u, v] = inFrame(homeObj, dog.x, dog.z), on = abs(u + 2.6) < .5, p = y > dog.y ? on && v < 9.5 && v > 4.4 ? [-2.6, 3.9] : [-2.6, 9.3] : on && v > 4.2 ? [-2.6, 9.7] : [-2.6, 4.5]; return placeAt(homeObj, ...p);
}
/* furniture of a room that may not be the current one */
function dogRoom(q, id) { const was = kit.id; if (id !== was) { if (!kits[id]) return; useKit(id); } inRoom(q, .2, id); q.y = 0; if (id !== was) useKit(was); }
function dogTo(sp) { const d = DL.find(q => q.n !== 'bath' && sideOf(q, sp)) || doors.front, F = sideOf(sp === 'bath' ? doors.bath : d, sp); dog.at = sp; dog.nap = null; dog.fast = 0; dog.job = null; dog.gap = 0; if (!F) return; const [x, z] = placeAt(F, .55, F === d.I ? -1.1 : 1.1); Object.assign(dog, { x, z, y: F.y, v: 0, wag: 1, idle: 1 }); if (sp === 'out') onLawn(dog); else inRoom(dog, .2); }

/* ---------- the view through an open door ---------- */
let viewRT = null; const _dc = new V3(), _dq = new T3.Quaternion(), _dt = new T3.Quaternion(), _up = new V3(0, 1, 0), _dn = new V3(), _c4 = new T3.Vector4(), _dv = new V3();
function dropView() { if (viewRT) { viewRT.dispose(); viewRT = null; } for (const d of DL) if (d.q) d.q.visible = false; }
/* nothing between the eyes and the sill may be in the picture: the near plane is laid into the doorway */
function nearAtDoor(G, sign) {
  const n = _dn.set(sin(G.a) * sign, 0, cos(G.a) * sign), p = _dv.set(G.x - n.x * .03, G.y, G.z - n.z * .03).applyMatrix4(cam.matrixWorldInverse); n.transformDirection(cam.matrixWorldInverse); const w = -n.dot(p); if (w > -.02) return; const c = _c4.set(n.x, n.y, n.z, w), e = cam.projectionMatrix.elements;
  const qx = (Math.sign(c.x) + e[8]) / e[0], qy = (Math.sign(c.y) + e[9]) / e[5], qw = (1 + e[10]) / e[14], k = 2 / (c.x * qx + c.y * qy - c.z + c.w * qw); e[2] = c.x * k; e[6] = c.y * k; e[10] = c.z * k + 1; e[14] = c.w * k;
}
/* the part of the screen that the doorway covers, in pixels of the picture, or null */
function gapBox(d, F, w, h) {
  let x0 = 9, x1 = -9, y0 = 9, y1 = -9, back = 0; for (const s of [1, -1]) for (const y of [0, d.h]) { const [x, z] = placeAt(F, s * d.w / 2, 0); _dv.set(x, F.y + y, z).applyMatrix4(cam.matrixWorldInverse); if (_dv.z > -.04) { back++; continue; } _dv.applyMatrix4(cam.projectionMatrix); x0 = Math.min(x0, _dv.x); x1 = Math.max(x1, _dv.x); y0 = Math.min(y0, _dv.y); y1 = Math.max(y1, _dv.y); }
  if (back === 4) return null; if (back) return [0, 0, w, h]; const a = Math.max(0, Math.floor((x0 * .5 + .5) * w) - 2), b = Math.min(w, Math.ceil((x1 * .5 + .5) * w) + 2), c = Math.max(0, Math.floor((y0 * .5 + .5) * h) - 2), e = Math.min(h, Math.ceil((y1 * .5 + .5) * h) + 2); return b - a < 2 || e - c < 2 ? null : [a, c, b - a, e - c];
}
function doorViews() {
  for (const d of DL) { if (d.q) d.q.visible = false; if (d.leafI) d.leafI.visible = true; if (d.leafO && d.n !== 'van') d.leafO.visible = true; } if (!homeObj || !doors.front.q || mode === 'menu' || view === 'garage' || snapping) return; const sp = here();
  /* two open doors share the picture; the one that may need all of it goes first */
  const gap = d => { const F = sideOf(d, sp); return F && d.k > .003 ? hyp(F.x - cam.position.x, F.z - cam.position.z) : 99; };
  for (const d of DL.slice().sort((a, b) => gap(a) - gap(b))) {
    const F = sideOf(d, sp); if (!F || d.k < .003 || !kits[d.in] || (d.n === 'bath' && !kits.bath)) continue; const to = otherOf(d, sp), G = sideOf(d, to); let [u, v] = offDoor(d, sp, cam.position.x, cam.position.z);
    /* a shaking head stays on this side of the sill as long as its feet do. Who looks away from the door needs no picture of it */
    if (v < .004) { cam.getWorldDirection(_sv); const sg = sp === d.in ? 1 : -1; if (v < -.12 || abs(u) > d.w / 2 || (_sv.x * sin(F.a) + _sv.z * cos(F.a)) * sg <= 0) continue; v = .004; const [x, z] = placeAt(F, u, -sg * v); cam.position.x = x; cam.position.z = z; cam.updateMatrixWorld(); } const R0 = POST.rt, q = TIERS[tier], w = R0.width, h = R0.height, b = gapBox(d, F, w, h); if (!b) continue;
    if (viewRT && (viewRT.width !== w || viewRT.height !== h || viewRT.samples !== q.msaa)) { viewRT.dispose(); viewRT = null; } if (!viewRT) viewRT = new T3.WebGLRenderTarget(w, h, { depthBuffer: true, stencilBuffer: false, samples: q.msaa, type: q.half && POST.half ? T3.HalfFloatType : T3.UnsignedByteType, minFilter: T3.NearestFilter, magFilter: T3.NearestFilter, generateMipmaps: false }); viewRT.scissorTest = true; viewRT.scissor.set(...b);
    const near = cam.near, self = peeps.self, m0 = mode, was = kit && kit.id; _dc.copy(cam.position); _dq.copy(cam.quaternion); stageAt = to;
    try {
      const [x, z] = placeAt(G, ...inFrame(F, _dc.x, _dc.z)); cam.position.set(x, _dc.y - F.y + G.y, z); cam.quaternion.premultiply(_dt.setFromAxisAngle(_up, G.a - F.a)); cam.near = to === 'out' ? .3 : .05; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); U.uEye.value.copy(cam.position); peeps.self = false;
      if (to === 'out') {
        const c = m0 === 'home'; mode = 'walk'; if (c) crewHome(true); drawPeople(); drawThings(); cam.getWorldDirection(_sv); const l = hyp(_sv.x, _sv.z) || 1; U.uFw.value.set(_sv.x / l, _sv.z / l); if (U.uFt) U.uFt.value.set(x, z, 1);
        rainMesh.visible = U.uRain.value > .01; hailMesh.visible = U.uHail.value > .01; truck.visible = true; if (cock) cock.visible = false; if (cage) cage.visible = true; cull(); drawEnv(); renderShadows(); renderVolume(); nearAtDoor(G, 1); ren.setRenderTarget(viewRT); ren.render(scene, cam);
      } else { mode = 'home'; useKit(to); crewHome(false); drawPeople(); drawThings(); ren.setRenderTarget(viewRT); ren.render(roomScene, cam); }
    } finally {
      ren.setRenderTarget(null); mode = m0; if (mode === 'home' && was && kit.id !== was) useKit(was); crewHome(mode !== 'home'); stageAt = null; peeps.self = self; cam.near = near; cam.position.copy(_dc); cam.quaternion.copy(_dq); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    }
    (sp === 'out' ? scene : kit.g).add(d.q); d.q.material.uniforms.tDo.value = viewRT.texture; d.q.material.uniforms.uOn.value = v < .5 && (d.k > .9 || (d.s > 0) === (sp === d.in)) ? 1 : 0; d.q.position.set(F.x, F.y + d.h / 2, F.z); d.q.rotation.set(0, F.a, 0); d.q.updateMatrixWorld(); d.q.visible = true; const L = sp === d.in ? d.leafI : d.leafO; if (L) L.visible = (d.s > 0) === (sp === d.out);
  }
}

/* ---------- what the big button offers at a door ---------- */
function doorWord(d) {
  if (d.to) return ['Close the door', () => closeDoor(d)];
  if (d.n === 'front' && here() === d.in && room.pizza < 0) return ['Get the pizza', () => { room.pizza = 0; room.slices = 8; openDoor(d); pizzaMan(); did('pizzaman'); say('“Eight slices, and a photo of the tornado for my mom, please.” It is on the table.', 3, 'PIZZA'); }];
  return ['Open the door', () => openDoor(d)];
}
/* from the yard. offer() comes from findDeed() */
function yardDoors(offer) {
  for (const d of [doors.front, doors.van]) { if (!d.O || (d.n === 'front' ? !ownHere() : !carC.camper || P.fly || (!calmNow() && !d.to))) continue; const [u, v] = inFrame(d.O, foot.x, foot.z), g = hyp(u, v); if (v < -.1 || g > 2.5 || abs(foot.y - d.O.y) > 1.4) continue; if (save.set.view === 'first' && abs(wrapA(Math.atan2(d.O.x - foot.x, d.O.z - foot.z) - foot.yaw)) > 1.15) continue; const [t, go] = doorWord(d); offer(g, 2.5, d.to ? .2 : 2.6, t, go); }
}
/* he was here a moment ago, and he leaves the way he came */
function pizzaMan() {
  const F = doors.front.O; if (!F) return; const [x, z] = placeAt(F, 0, 1.35), W_ = { house: [[0, 6.6], [0, 11], [-3, 30]], adobe: [[.6, 8], [-2, 30]], stilt: [[-2.6, 4.2], [-2.6, 8.6], [-2, 30]] }[homeObj.k] || [[0, 20]];
  newFolk({ x, z, y: F.y, h: F.a + Math.PI, job: 'pizza', jacket: linOf('#b0261b'), hat: 'cap', hatc: linOf('#b0261b'), life: 60, act: 'up', think(q) { if (q.t > 3) q.act = ''; if (q.t > 4.5 && !q.path) { q.path = W_.map(p => placeAt(homeObj, ...p)); q.vmax = 1.7; q.then = () => { q.out = true; }; } } });
}
/* straight out, without the walk: for the siren at night, and for tests */
function goOut() { if (mode !== 'home') return; standUp(); shutDoors(); outNow(); }

/* ---------- time and distance, without a black screen ---------- */
/* the last picture stays for a moment and melts into the new one */
function dissolve(f, ms = 750) {
  const g = $('ghost'), c = ren.domElement; release(); let ok = false; try { if (!lost) { draw(); g.width = c.width; g.height = c.height; g.getContext('2d').drawImage(c, 0, 0); ok = true; } } catch (e) { ok = false; }
  f(); if (!ok) return; g.hidden = false; const n = g.n = (g.n || 0) + 1, end = () => { if (g.n !== n) return; g.hidden = true; g.width = g.height = 1; }; if (g.animate) g.animate([{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: calm ? 'scale(1)' : 'scale(1.07)' }], { duration: ms, easing: 'ease-in-out', delay: 60, fill: 'both' }).onfinish = end; setTimeout(end, ms + 160);
}
/* the clock runs while you watch: sun, clouds and shadows move */
let lapse = null;
function timeLapse(to, T, f) { if (calm) { dissolve(() => { save.clock = to; f(); }); return; } fading = true; fadeN++; release(); lapse = { a: save.clock, b: to, t: 0, T, f }; }
function lapseStep(dt) {
  const l = lapse; if (!l) return; l.t += dt; const k = clamp(l.t / l.T, 0, 1); save.clock = lerp(l.a, l.b, smooth(0, 1, k)); applySky(); if (mode === 'home') snapT = Math.min(snapT, tier > 1 ? .12 : .4); if (k < 1) return; lapse = null; fading = false; l.f();
}
