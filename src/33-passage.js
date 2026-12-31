/* ==================== 33 passage: through a door without a cut ==================== */
/* The place behind the door is photographed from its own side of the threshold a moment before the leaf opens. The doorway shows that picture
   the way a window would: the closer you come, the more exact it is, and on the threshold it is what the camera really sees there.
   gate = { half: 1 on the way to the threshold, 2 behind it, t, T, ... } */
let gate = null, leafM = null, doorRT = null;
const DOOR_OUT = { house: [0, 3.86, .45, 1.10, 2.30, '#5d3b28'], adobe: [.6, 3.61, 0, 1.10, 2.20, '#4d7f86'], stilt: [.9, 3.02, 3.36, 1.02, 2.08, '#56757c'] };   // where the front door hangs: sideways, ahead, sill, width, height, color
const STAIRS = [[-2.6, 8.4, 0], [-2.6, 7.6, .1], [-2.6, 5, 3.25], [-1.6, 4.1, 3.25], [.5, 4, 3.25]];                     // the house on stilts: up to the deck
function makeLeaf() {
  leafM = new T3.Mesh(new T3.PlaneGeometry(1, 1), mat(`varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`, `uniform sampler2D tDo;uniform vec3 dO,dN,dR,dC,dL;uniform vec4 dS;uniform vec3 dV;varying vec3 w;
void main(){vec3 e=normalize(w-uEye);float vn=max(dot(e,dN),.001),vr=dot(e,dR),x=dot(w-dO,dR),y=w.y-dO.y;
 vec3 h=w-dO+e*(dV.x/vn);h-=dN*dV.y;h.y-=dV.z;float f=max(dot(h,dN),.01);vec2 q=vec2(dot(h,dR)/dS.z,h.y/dS.w)/f*.5+.5;vec3 c=texture2D(tDo,clamp(q,.002,.998)).rgb;
 /* the leaf turns away from whoever opens it, around its left edge */
 vec2 g=vec2(-dS.x*.5,0.),a=vec2(cos(dL.x),sin(dL.x)),m=vec2(-a.y,a.x),d=vec2(vr,vn);float k=dot(d,m);
 if(abs(k)>1e-4){float s=dot(g-vec2(x,0.),m)/k;if(s>-.001){float u=dot(vec2(x,0.)+d*s-g,a),v=y+e.y*s;if(u>0.&&u<dS.x&&v>0.&&v<dS.y){
  vec2 z=vec2(u/dS.x,v/dS.y),b=abs(vec2(abs(z.x-.5)-.215,z.y<.5?z.y-.27:z.y-.69))-vec2(.155,z.y<.5?.15:.175);float r=max(b.x,b.y),kb=length(vec2(u-dS.x*.90,(v-dS.y*.49)));
  vec3 l=dC*(r<0.?.84:1.)*(1.-.35*smoothstep(.022,.0,abs(r)))*mix(1.,.62,sin(dL.x))*(.95+.05*sin(u*190.+sin(v*9.)*2.));if(kb<.035)l=vec3(.42,.27,.08)*(1.4-kb*22.);
  c=enc(l*dL.y);}}}
 gl_FragColor=vec4(c,1.);}`, {}, { tDo: { value: null }, dO: { value: new V3() }, dN: { value: new V3() }, dR: { value: new V3() }, dC: { value: new V3() }, dL: { value: new V3() }, dS: { value: new T3.Vector4() }, dV: { value: new V3() } }));
  leafM.frustumCulled = false; leafM.visible = false; scene.add(leafM);
}
/* on an upright screen the picture is wider than the screen: the last steps turn toward the side */
const doorSize = () => { const { width: a, height: b } = POST.rt, r = Math.max(a / b, 1.05), h = Math.min(b * 1.3, 2048 / r) | 0; return [Math.round(h * r), h]; };
function clearGate() { gate = null; if (leafM) leafM.visible = false; if (doorRT) { doorRT.dispose(); doorRT = null; } }
/* one picture from the other side: x, y, z, heading */
function doorShot(S, [x, y, z], a, fov) {
  const keep = [cam.fov, cam.aspect, cam.near, U.uRes.value.x, U.uRes.value.y], at = cam.position.clone(), q0 = cam.quaternion.clone(), [w, h] = doorSize(), q = TIERS[tier]; if (doorRT) doorRT.dispose();
  doorRT = new T3.WebGLRenderTarget(w, h, { depthBuffer: true, stencilBuffer: false, samples: q.msaa, type: q.half && POST.half ? T3.HalfFloatType : T3.UnsignedByteType, generateMipmaps: false }); if (cam.view) cam.clearViewOffset();
  const ty = Math.tan(fov * Math.PI / 360) * 1.3; cam.fov = Math.atan(ty) * 360 / Math.PI; cam.aspect = w / h; cam.near = S === scene ? .2 : .05; cam.updateProjectionMatrix(); cam.position.set(x, y, z); cam.lookAt(x + sin(a) * 9, y, z + cos(a) * 9); cam.updateMatrixWorld(); U.uEye.value.copy(cam.position); U.uRes.value.set(w, h);
  if (S === scene) { U.uFw.value.set(sin(a), cos(a)); if (U.uFt) U.uFt.value.set(0, 0, 0); world(x, z, true); cullDirty = true; cull(); drawEnv(true); renderShadows(); renderVolume(); }
  ren.setRenderTarget(doorRT); ren.render(S, cam); ren.setRenderTarget(null); cullDirty = true;
  [cam.fov, cam.aspect, cam.near] = keep; cam.position.copy(at); cam.quaternion.copy(q0); cam.updateMatrixWorld(); U.uRes.value.set(keep[3], keep[4]); cam.updateProjectionMatrix(); return ty;
}
const inDoor = (s, a) => { const [x, , z] = onWall(s, a, 0, .125), n = SIDES[s].n; return { x, y: 0, z, a: Math.atan2(-n[0], -n[2]) }; };       // a door of the room: a is the way out
function outDoor(van) {
  if (van) { const [x, z] = placeAt(P, -1.18, .52); return { x, z, y: P.y + .98, w: .68, h: 1.52, a: P.h + Math.PI / 2, col: '#dcd3bd', eye: 1.2 }; }
  const D = DOOR_OUT[homeObj.k], [x, z] = placeAt(homeObj, D[0], D[1]); return { x, z, y: homeObj.y + D[2], w: D[3], h: D[4], a: homeObj.a + Math.PI, col: D[5], eye: 1.6 };
}
/* d: the door on this side, seen by whoever goes through; ty: how much the picture shows; deep: how far away its things are, about */
function openGate(S, d, ty, deep, light, path, swap, k2) {
  if (!leafM) makeLeaf(); S.add(leafM); const u = leafM.material.uniforms, n = [sin(d.a), 0, cos(d.a)], c = lin(d.col), [w, h] = doorSize(), T = { yaw: 0, tilt: 0 }; cam.getWorldDirection(_sv); T.yaw = Math.atan2(_sv.x, _sv.z); T.tilt = Math.asin(clamp(_sv.y, -1, 1));
  u.tDo.value = doorRT.texture; u.dO.value.set(d.x, d.y, d.z); u.dN.value.set(...n); u.dR.value.set(-n[2], 0, n[0]); u.dC.value.set(c.r, c.g, c.b); u.dL.value.set(0, light, 0); u.dS.value.set(d.w, d.h, ty * w / h, ty); u.dV.value.set(deep, .1, d.eye);
  leafM.scale.set(d.w, d.h, 1); leafM.position.set(d.x, d.y + d.h / 2, d.z); leafM.rotation.y = d.a + Math.PI; leafM.updateMatrixWorld(); leafM.visible = true;
  const end = [d.x - n[0] * .13, d.y + d.eye, d.z - n[2] * .13], near = [d.x - n[0] * 1.15, d.y + d.eye, d.z - n[2] * 1.15], p0 = cam.position, L = [[p0.x, p0.y, p0.z], ...(path || []), ...(hyp(p0.x - d.x, p0.z - d.z) > 1.3 || path ? [near] : []), end], len = lengthOf(L);
  fading = true; fadeN++; release(); snd.door(); gate = { half: 1, t: 0, T: path ? clamp(len / 3.4, .9, 3) : clamp(len / 2.4, .85, 1.5), L, len, a: d.a, ...T, fov0: cam.fov, fov: k2.fov, near: cam.near, swap, back: k2.path, step: 0, long: !!path };
}
const lengthOf = L => { let s = 0; for (let i = 1; i < L.length; i++) s += Math.hypot(...L[i].map((v, j) => v - L[i - 1][j])); return s; };
/* a point of the path; the corners are rounded by taking the middle of a stretch */
function alongPath(L, len, s) {
  const at = q => { for (let i = 1; i < L.length; i++) { const l = Math.hypot(...L[i].map((v, j) => v - L[i - 1][j])); if (q <= l || i === L.length - 1) return L[i - 1].map((v, j) => lerp(v, L[i][j], l ? Math.min(q / l, 1) : 1)); q -= l; } return L[0]; };
  const r = Math.min(.7, s, len - s), o = [0, 0, 0]; for (let i = -3; i < 4; i++) at(s + r * i / 3).forEach((v, j) => o[j] += v / 7); return o;
}
/* time: called at the end of every step */
function gateStep(dt) {
  const g = gate; if (!g) return; g.t += dt; const n = Math.floor(g.t * 2.6); if (n > g.step) { g.step = n; if (g.half === 1 || g.long) snd.step(2, 2); }
  if (g.half === 1) { leafM.material.uniforms.dL.value.x = 1.62 * smooth(0, 1, (g.t - g.T + .85) / .68); if (g.t < g.T) return; leafM.visible = false; const s = g.swap; g.half = 2; g.t = 0; g.fresh = true; fading = false; s(); if (gate !== g) return; if (g.back) fading = true; g.T = g.back ? 2.4 : .42; if (doorRT) { doorRT.dispose(); doorRT = null; } }
  else if (g.t >= g.T) { clearGate(); fading = false; }
}
/* on the way to the threshold the camera belongs to the door */
function gateCamera() {
  const g = gate, k = clamp(g.t / g.T, 0, 1), e = g.long ? k : k * k * (2 - k), p = alongPath(g.L, g.len, g.len * e), b = calm ? 0 : abs(sin(g.t * 8.2)) * .018 * Math.min(1, (1 - k) * 4); let a = g.a;
  if (g.long && k < .8) { const q = alongPath(g.L, g.len, Math.min(g.len, g.len * e + .6)), d = Math.atan2(q[0] - p[0], q[2] - p[2]); a = d + wrapA(g.a - d) * smooth(.5, .8, k); }
  const y = g.yaw + wrapA(a - g.yaw) * smooth(0, g.long ? .2 : .8, k), t = g.tilt * (1 - smooth(0, .85, k)); peeps.self = false; cam.near = .06; cam.fov = lerp(g.fov0, g.fov, smooth(0, .9, k)); if (cam.view) cam.clearViewOffset();
  cam.position.set(p[0], p[1] + b, p[2]); cam.lookAt(p[0] + sin(y) * cos(t), p[1] + b + sin(t), p[2] + cos(y) * cos(t)); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
}
/* behind it, the camera hurries to where it belongs */
const _gq = new T3.Quaternion();
function gateSettle() {
  const g = gate; if (g.fresh) { g.fresh = false; g.a0 = g.out; } const k = smooth(0, 1, g.t / g.T), o = g.out, p = cam.position; if (!o) return;
  if (g.back) { const L = g.L2 || (g.L2 = [o.p, ...g.back, [p.x, p.y, p.z]]), l = lengthOf(L), s = l * k, q = alongPath(L, l, s), r = alongPath(L, l, Math.min(l, s + .6)), d = l - s < .4 ? o.a : Math.atan2(r[0] - q[0], r[2] - q[2]), y = o.a + wrapA(d - o.a) * smooth(0, .15, k) * (1 - smooth(.72, .95, k)); peeps.self = false; cam.position.set(...q); cam.lookAt(q[0] + sin(y), q[1] - .04, q[2] + cos(y)); cam.updateMatrixWorld(); return; }
  _gq.copy(cam.quaternion); cam.position.set(...o.p); cam.lookAt(o.p[0] + sin(o.a), o.p[1], o.p[2] + cos(o.a)); cam.quaternion.slerp(_gq, k); cam.position.set(...o.p.map((c, i) => lerp(c, g.to[i], k))); cam.updateMatrixWorld();
}
function camera(dt) {
  if (gate && gate.half === 1) return gateCamera(); aim_(dt); if (!gate || (mode !== 'walk' && mode !== 'home') || (mode === 'walk' && save.set.view !== 'first')) return; gate.to = [cam.position.x, cam.position.y, cam.position.z]; gateSettle();
}

/* ---------- the three kinds of door ---------- */
const doorEye = (d, k = .1) => [d.x + sin(d.a) * k, d.y + d.eye, d.z + cos(d.a) * k], roomFov = () => W < H ? 68 : 55, yardFov = () => W < H ? 66 : 53;
const stairs = () => STAIRS.map(([x, z, y]) => { const [X, Z] = placeAt(homeObj, x, z); return [X, homeObj.y + y + 1.62, Z]; });
const outLight = () => .10 + .5 * clamp(U.uSunC.value.x, 0, 1.4) * (1 - dusk) + .25 * U.uAmbU.value.x;
/* the last steps behind a door may be cut short by the next door */
const inDoorway = () => { if (gate && !fading) clearGate(); return fading || !!gate; };
function walkIn(id = save.home) {
  if (inDoorway()) return; if (calm || !PLANS[id]) { dissolve(() => goInside(id)); return; } const van = id === 'nomad', d = outDoor(van), stilt = !van && homeObj.k === 'stilt';
  prepRoom(id); const D = room.plan.door, i = inDoor(D[0], D[1]), a = i.a + Math.PI, e = { ...i, a, eye: van ? 1.35 : 1.6 }, m0 = mode, d0 = { ...dog }, self = peeps.self; let ty;
  dogIn(); mode = 'home'; peeps.self = false; try { drawPeople(); drawThings(); ty = doorShot(roomScene, doorEye(e, .1), a, roomFov()); } finally { mode = m0; Object.assign(dog, d0); peeps.self = self; crewHome(true); }
  openGate(scene, d, ty, 3.2, outLight(), stilt ? stairs() : null, () => { goInside(id, false, true); gate.out = { p: doorEye(e, .1), a }; }, { fov: roomFov() }); world(foot.x, foot.z, true); cullDirty = true;
}
function goOut() {
  const van = room.id === 'nomad'; if (!room.id || inDoorway()) return; standUp(); if (calm) { snd.door(); dissolve(outNow); return; } const o = outDoor(van), a = o.a + Math.PI, D = room.plan.door, i = inDoor(D[0], D[1]), stilt = !van && homeObj.k === 'stilt';
  const e = { x: o.x, y: o.y, z: o.z, a, eye: van ? 1.35 : 1.6 }, d = { ...i, w: van ? .60 : .92, h: van ? 1.72 : 2.06, eye: e.eye, col: { prairie: '#7a2f22', desert: '#2f7378', coast: '#4d8a94', nomad: '#dcd3bd' }[room.id] || '#e9e3d3' }, d0 = { ...dog }; let ty;
  mode = 'walk'; dogHome = !van && ownHere(); try { crewHome(true); dogOutside(van); drawPeople(); drawThings(); ty = doorShot(scene, doorEye(e, .1), a, yardFov()); } finally { mode = 'home'; Object.assign(dog, d0); crewHome(false); }
  openGate(roomScene, d, ty, 24, .55, null, () => { outNow(); gate.out = { p: doorEye(e, .1), a }; }, { fov: yardFov(), path: stilt ? stairs().reverse() : null });
}
/* from the room to the bathroom and back */
function stepTo(id) {
  if (inDoorway()) return; did('bath'); if (calm) { snd.door(); dissolve(() => swapRoom(id)); return; }
  const from = room.id, back = id !== 'bath', Q = room.plan, i = back ? inDoor(...Q.door) : inDoor('f', -2.85 * Q.m), d = { ...i, w: back ? .92 : .82, h: 2.06, eye: 1.6, col: '#e9e3d3' }, keep = ['x', 'z', 'yaw', 'tilt', 'ph'].map(k => [k, room[k]]), dg = { ...dog };
  swapRoom(id); const N = room.plan, j = back ? inDoor('f', -2.85 * N.m) : inDoor(...N.door), e = { ...j, a: j.a + Math.PI, eye: 1.6 }; drawPeople(); drawThings(); const ty = doorShot(roomScene, doorEye(e, .1), e.a, roomFov());
  swapRoom(from); for (const [k, v] of keep) room[k] = v; Object.assign(dog, dg); hudMode(); openGate(roomScene, d, ty, back ? 3.6 : 1.8, .6, null, () => { swapRoom(id); gate.out = { p: doorEye(e, .1), a: e.a }; }, { fov: roomFov() });
}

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
