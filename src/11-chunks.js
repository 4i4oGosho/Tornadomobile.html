/* ==================== 11 chunks: what stands in every 200 m field ==================== */
let seed = 1, region = REGIONS.prairie;
const gone = new Map(), chunks = new Map();                           // destroyed objects, generated fields
const meshes = {};                                                     // instanced mesh per type
let lcx = 1e9, lcz = 1e9, wires, rubbleN = 0;

function chunk(cx, cz) {
  const key = cx + ',' + cz; let c = chunks.get(key); if (c) return c;
  c = []; const r = rngOf(Math.imul(cx, 374761393) + Math.imul(cz, 668265263) + Math.imul(seed, 974711)), F = cellAt(cx, cz), U0 = cx * CELL, V0 = cz * CELL;
  const su = cx & 1 ? -1 : 1, sv = cz & 1 ? -1 : 1, uc = cx & 1 ? U0 + CELL : U0, vc = cz & 1 ? V0 + CELL : V0;   // the paved crossing at one corner
  /* a: angle in road coordinates; o: extra fields */
  const add = (k, u, v, a = r() * TAU, s = 1, o) => {
    const [x, z] = unwarp(u, v), t = TYPES[k], alongU = abs(u - uc) < abs(v - vc), al = o && o.free ? 0 : alongU ? roadHeadingZ(z) : roadHeadingX(x) - Math.PI / 2;
    const e = { k, x, z, a: a + al, s, id: key + ':' + c.length, ...o };
    if (t.pal) e.c = t.pal[r() * t.pal.length | 0];
    if (t.sign) e.v = o && o.v !== undefined ? o.v : r() * 6 | 0;
    c.push(e); return e;
  };
  const p = (m = 20) => m + r() * (CELL - 2 * m), face = (k, d) => k === 'u' ? Math.atan2(-d, 0) : d > 0 ? Math.PI : 0;
  region.gen({ add, r, p, F, cx, cz, U0, V0, su, sv, uc, vc, face, h: (a, b) => hash2(a, b, seed), c }); addCellars(c, add); addHome(c, cx, cz);
  /* power poles follow the paved roads */
  if (region.poles) {
    if (!(cx & 1) && !(region.coast && cx < 0)) for (let i = 0; i < 4; i++) add('pole', U0 + 10.8, V0 + 25 + i * 50, 0, 1, { road: 0, pu: U0 + 10.8, pv: V0 + 25 + i * 50 });
    if (!(cz & 3) && !(region.coast && cx < 0)) for (let i = 0; i < 4; i++) if (!((cx & 1) === 0 && i === 0)) add('pole', U0 + 25 + i * 50, V0 - 10.8, Math.PI / 2, 1, { road: 1, pu: U0 + 25 + i * 50, pv: V0 - 10.8 });
  }
  if (!(cx & 1) && !(region.coast && cx < 0)) {
    if (r() < .34) add('sign', U0 - 8.4, V0 + 40 + r() * 120, Math.PI, 1, { v: r() * 8 | 0 });
    if (r() < .34) add('sign', U0 + 8.4, V0 + 40 + r() * 120, 0, 1, { v: r() * 8 | 0 });
    if (r() < .10) { const s = r() < .5 ? 1 : -1; add('board', U0 + s * 21, V0 + 60 + r() * 80, (s > 0 ? 0 : Math.PI) + s * .22, 1); }
  }
  if (chunks.size > 700) for (const k of chunks.keys()) { const [a, b] = k.split(','); if (abs(a - cx) > 9 || abs(b - cz) > 9) chunks.delete(k); }
  chunks.set(key, c); return c;
}
const isTown = (g, p) => (g.uc || g.vc) && g.h(g.uc / 400 + 91, g.vc / 400 - 37) < p;
/* one quarter of a small town, around a paved crossing */
function town(g, kit) {
  const { add, uc, vc, su, sv, face, r } = g, q = (su > 0 ? 0 : 1) + (sv > 0 ? 0 : 2);
  const U = (k, i, d, o) => add(k, uc + su * d, vc + sv * i, face('u', su), 1, o), V = (k, i, d, o) => add(k, uc + su * i, vc + sv * d, face('v', sv), 1, o);
  if (q === 0) { V('diner', 26, 17); U('siren', 15, 13); U('shop', 24, 16); U('shop', 34, 16); }
  if (q === 1) { V('gas', 27, 15); U('shop', 24, 16); U('shop', 34, 16); U('shop', 44, 16); }
  if (q === 2) { add(kit.big, uc + su * 58, vc + sv * 40, 0); U('shop', 20, 16); U('shop', 30, 16); V('shop', 30, 16); V('shop', 40, 16); }
  if (q === 3) { U('church', 34, 24); V(kit.home, 32, 20); V(kit.home, 54, 20); }
  for (let i = 0; i < 4; i++) { if (r() < .8) U(r() < .5 ? kit.home : kit.home2, 66 + i * 26, 24 + r() * 6); if (r() < .7) V(r() < .5 ? kit.home : kit.home2, 74 + i * 27, 24 + r() * 6); }
  for (let i = 0; i < 9; i++) add(kit.tree, uc + su * (36 + r() * 130), vc + sv * (36 + r() * 130), r() * 6, .8 + r() * .5);
  add('town', uc + (su > 0 ? 8.6 : -8.6), vc + sv * 176, sv > 0 ? 0 : Math.PI, 1, { v: kit.name });
}
REGIONS.prairie.poles = 1;
REGIONS.prairie.gen = g => {
  const { add, r, p, F, U0, V0, su, sv, uc, vc } = g;
  if (isTown(g, .13)) return town(g, { big: 'watertower', home: 'house', home2: 'ranch', tree: 'oak', name: 0 });
  const q = r();
  if (q < .19) {                                                       /* farmstead, set back from the paved road, yard facing it */
    const bu = uc + su * (46 + r() * 16), bv = vc + sv * (64 + r() * 40), f = g.face('u', su), n = f, L = (k, x, z, a = 0, s, o) => { const ca = cos(n), sa = sin(n); return add(k, bu + x * ca + z * sa, bv - x * sa + z * ca, n + a, s, o); };
    L('house', 0, 0, 0, 1, { farm: 1 }); L('barn', 26, -22, r() < .5 ? 0 : 1.57); L('silo', 12, -34); if (r() < .6) L('silo', 17.4, -34); if (r() < .7) L('bin', 41, -8); if (r() < .7) L('windmill', -17, -13); if (r() < .7) L('tractor', 20, 2, r() * 6);
    for (let i = 0; i < 6; i++) L(r() < .7 ? 'oak' : 'poplar', -24 + r() * 14, -30 + r() * 46, r() * 6, .8 + r() * .5); L('oak', 9, 13, 1, .9); L('bush', 5.6, 4.6); L('bush', -5.6, 4.4);
    add('mailbox', uc + su * 7.8, bv, f); for (let i = 0; i < 4; i++) add('rail', uc + su * 20, bv - 34 + i * 10 + (i > 1 ? 28 : 0), 0);
  } else if (q < .27) { add('ranch', uc + su * 40, vc + sv * (70 + r() * 60), g.face('u', su), 1, { farm: 1 }); add('mailbox', uc + su * 7.8, vc + sv * 80, g.face('u', su)); for (let i = 0; i < 5; i++) add('oak', uc + su * (56 + r() * 22), vc + sv * (50 + r() * 90), r() * 6, .8 + r() * .5); }
  else if (q < .37) { const bu = U0 + p(60), bv = V0 + p(60); for (let i = 0; i < 17; i++) add(r() < .75 ? 'oak' : 'poplar', bu + (r() - .5) * 74, bv + (r() - .5) * 74, r() * 6, .75 + r() * .65); for (let i = 0; i < 6; i++) add('bush', bu + (r() - .5) * 84, bv + (r() - .5) * 84); }
  else if (q < .47) { const al = r() < .5, e = al ? uc + su * 197 : vc + sv * 197, k = r() < .5 ? 'poplar' : 'oak'; for (let i = 0; i < 14; i++) { const t = 16 + i * 12.6 + r() * 4; al ? add(k, e + (r() - .5) * 2 - su * 4, V0 + t, r() * 6, .8 + r() * .4) : add(k, U0 + t, e + (r() - .5) * 2 - sv * 4, r() * 6, .8 + r() * .4); } }
  else if (q < .53) for (let i = 0; i < 2; i++) add('turbine', U0 + 50 + i * 95, V0 + p(50), -.6, .9 + r() * .15, { free: 1 });
  else if (q < .55) { add('elevator', uc + su * 48, vc + sv * 90, g.face('u', su)); add('bin', uc + su * 40, vc + sv * 120); add('bin', uc + su * 49, vc + sv * 124); }
  if (F === 3) { const bu = U0 + p(50), bv = V0 + p(50), n = 3 + r() * 5 | 0; for (let i = 0; i < n; i++) add('cow', bu + (r() - .5) * 46, bv + (r() - .5) * 46, r() * 6, .9 + r() * .2); for (let i = 0; i < 17; i++) { add('fence', uc + su * 18, V0 + 22 + i * 10, 0); if (i < 16) add('fence', U0 + 26 + i * 10, vc + sv * 18, Math.PI / 2); } }
  if (F === 5 || (F === 0 && r() < .3)) for (let i = 0; i < 8; i++) add('bale', U0 + p(24), V0 + p(24), r() * 6);
  for (let i = 0; i < 3; i++) if (r() < .7) add(r() < .5 ? 'oak' : r() < .6 ? 'poplar' : 'dead', U0 + p(22), V0 + p(22), r() * 6, .7 + r() * .7);
  for (let i = 0; i < 5; i++) { const e = r() < .5; add('bush', e ? uc + su * (13 + r() * 5) : U0 + p(), e ? V0 + p() : vc + sv * (13 + r() * 5), r() * 6, .6 + r() * .7); }
};

/* ---------- instancing ---------- */
const _m = new M4(), _q = new T3.Quaternion(), _p = new V3(), _s = new V3(), _e = new T3.Euler(), UP = new V3(0, 1, 0);
function meshOf(k) {
  let m = meshes[k]; if (m) return m;
  const t = TYPES[k] || {}, base = k.replace(/Far$/, ''), n = TYPES[k] ? t.n : k === 'rubble' ? 40 : TYPES[base].n * 2;
  if (t.sign) { const g = signGeo(t.w, SIGNS[k].h0, t.y, t.posts, t.th); g.setAttribute('rect', new T3.InstancedBufferAttribute(new Float32Array(n * 4), 4)); m = new T3.InstancedMesh(g, meshes.signMat || (meshes.signMat = signMaterial()), n); }
  else { m = new T3.InstancedMesh(PROPS[k](), objMat, n); if (t.pal) m.instanceColor = new T3.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); if (t.sh || k === 'rubble') m.layers.enable(1); }
  m.instanceMatrix.setUsage(T3.DynamicDrawUsage); m.frustumCulled = false; m.count = 0; m.renderOrder = 10; m.max = n; scene.add(m); return meshes[k] = m;
}
const groundY = o => TYPES[o.k].water ? -.55 : height(o.x, o.z) - (TYPES[o.k].hard ? .3 : .06);
/* every loaded object keeps its own matrix, so that filling the instance buffers is a plain copy */
function matrixOf(o) {
  if (o.mat) return o.mat;
  o.y = groundY(o); _m.compose(_p.set(o.x, o.y, o.z), _q.setFromAxisAngle(UP, o.a), _s.setScalar(o.s)); o.mat = new Float32Array(_m.elements);
  if (o.c) { const c = lin(o.c); o.col = [c.r, c.g, c.b]; }
  return o.mat;
}
function addRubble(o) { const m = meshOf('rubble'), i = rubbleN++ % 40, t = TYPES[o.k], s = t.box ? hyp(...t.box) / 5.2 : Math.max(.55, t.r / 4); _p.set(o.x, height(o.x, o.z) - .1, o.z); _q.setFromAxisAngle(UP, o.a); m.setMatrixAt(i, _m.compose(_p, _q, _s.set(s, Math.min(s, 1.1), s))); m.count = m.near = Math.min(40, rubbleN); m.instanceMatrix.updateRange.count = -1; m.instanceMatrix.needsUpdate = true; }
const around = (x, z, n = 1) => { const cx = Math.floor((x + warpU(z)) / CELL), cz = Math.floor((z + warpV(x)) / CELL), L = []; for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) L.push(chunk(cx + i, cz + j)); return L; };
const FARVIEW = 5;
let loaded = [], nearObjs = [], cullDirty = true;                      // all objects in the window, those close enough to hit
function world(x, z, force) {
  const st = GROUND_STEP; ground.position.set(Math.round(x / st) * st, 0, Math.round(z / st) * st); if (region.coast) water.position.set(x, -.62, z);
  const cx = Math.floor((x + warpU(z)) / CELL), cz = Math.floor((z + warpV(x)) / CELL);
  if (!force && cx === lcx && cz === lcz) return;
  lcx = cx; lcz = cz; loaded = []; nearObjs = []; const poles = new Map();
  for (let d = 0; d <= FARVIEW; d++) for (let i = -d; i <= d; i++) for (let j = -d; j <= d; j++) {
    if (Math.max(abs(i), abs(j)) !== d) continue;                      // nearest fields first, so limits drop far things only
    for (const o of chunk(cx + i, cz + j)) {
      const t = TYPES[o.k]; if (d < 2) nearObjs.push(o);
      if (d > 2 && !t.big && !t.tree && !t.pole && !t.hard) continue;
      matrixOf(o); loaded.push(o); if (t.pole && d < 4) poles.set(o.road + '|' + o.pu + '|' + o.pv, o);
    }
  }
  /* wires between neighbouring poles */
  let w = 0; const A = wires.geometry.attributes.a, B = wires.geometry.attributes.b, max = A.count; wires.list = [];
  for (const o of poles.values()) { if (w >= max || gone.has(o.id)) continue; const q = poles.get(o.road ? '1|' + (o.pu + 50) + '|' + o.pv : '0|' + o.pu + '|' + (o.pv + 50)); if (!q || gone.has(q.id)) continue; A.setXYZ(w, o.x, o.y + 9, o.z); B.setXYZ(w, q.x, q.y + 9, q.z); wires.list.push([o.id, q.id]); w++; }
  wires.geometry.instanceCount = w; A.needsUpdate = B.needsUpdate = true; cullDirty = true;
}
/* fill the instance buffers with what the camera can see; things close by always stay, because of their shadows */
const cul = { x: 1e9, z: 0, a: 0, h: 0 }, NEARR = 95;
function cull() {
  const x = cam.position.x, z = cam.position.z; cam.getWorldDirection(_p); const yaw = Math.atan2(_p.x, _p.z), half = Math.min(1.36, Math.atan(Math.tan(cam.fov * Math.PI / 360) * cam.aspect) + .2 + abs(_p.y) * .5);
  if (!cullDirty && hyp(x - cul.x, z - cul.z) < 6 && abs(wrapA(yaw - cul.a)) < .11 && abs(half - cul.h) < .06) return;
  cullDirty = false; cul.x = x; cul.z = z; cul.a = yaw; cul.h = half; const fx = sin(yaw), fz = cos(yaw), th = Math.tan(half);
  for (const k in meshes) if (meshes[k].isInstancedMesh && k !== 'rubble') meshes[k].count = 0;
  for (let pass = 0; pass < 2; pass++) {
    for (const o of loaded) {
      const dx = o.x - x, dz = o.z - z, d2 = dx * dx + dz * dz, close = d2 < NEARR * NEARR; if (close !== !pass) continue;
      const t = TYPES[o.k];
      if (pass) { if (d2 > (t.big || t.hard ? 1.3e6 : t.tree || t.pole ? 7.2e5 : 1.2e5)) continue; const al = dx * fx + dz * fz; if (al < -10 || abs(dx * fz - dz * fx) > Math.max(al, 0) * th + 14 + (t.hard ? 45 : 0)) continue; }
      if (gone.size && gone.has(o.id)) continue;
      const k = t.far && d2 > (t.pole ? 8100 : 19600) ? t.far : o.k, m = meshOf(k), i = m.count; if (i >= m.max) continue;
      m.instanceMatrix.array.set(o.mat, i * 16); m.count = i + 1;
      if (o.col && m.instanceColor) m.instanceColor.array.set(o.col, i * 3);
      if (t.sign) m.geometry.attributes.rect.array.set(rectOf(o.k, o.v), i * 4);
    }
    if (!pass) for (const k in meshes) if (meshes[k].isInstancedMesh && k !== 'rubble') meshes[k].near = meshes[k].count;
  }
  for (const k in meshes) {
    const m = meshes[k]; if (!m.isInstancedMesh || k === 'rubble') continue; m.visible = m.count > 0; if (!m.count) continue;
    m.instanceMatrix.updateRange.count = m.count * 16; m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) { m.instanceColor.updateRange.count = m.count * 3; m.instanceColor.needsUpdate = true; }
    const r = m.geometry.attributes.rect; if (r) { r.updateRange.count = m.count * 4; r.needsUpdate = true; }
  }
}
function cutWires(id) { const A = wires.geometry.attributes.a, B = wires.geometry.attributes.b; let hit = 0; wires.list.forEach((l, i) => { if (l[0] === id || l[1] === id) { A.setXYZ(i, 0, -90, 0); B.setXYZ(i, 0, -90, 0); hit = 1; } }); if (hit) A.needsUpdate = B.needsUpdate = true; }
function makeWires() {
  const P = []; for (const off of [-1.2, .4, 1.2]) for (let i = 0; i < 9; i++) P.push(off, i / 9, 0, off, (i + 1) / 9, 0);
  const g = new T3.InstancedBufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); const n = 420;
  g.setAttribute('a', new T3.InstancedBufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('b', new T3.InstancedBufferAttribute(new Float32Array(n * 3), 3)); g.instanceCount = 0;
  wires = new T3.LineSegments(g, mat(`attribute vec3 a,b;varying float al;varying vec3 w;void main(){vec3 d=b-a;vec2 s=normalize(vec2(-d.z,d.x));float t=position.y;w=mix(a,b,t);w.xz+=s*position.x;w.y-=t*(1.-t)*4.4+.02;float gu=sin(uT*2.3+a.x+t*3.)*.10*uWind.z;w.xz+=s*gu*t*(1.-t)*4.;float l=distance(w,uEye);al=.85*(1.-smoothstep(120.,420.,l));gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
    `varying float al;varying vec3 w;void main(){gl_FragColor=vec4(grade(fogit(vec3(.02),w,uFog)),al);}`, { transparent: true, depthWrite: false }));
  wires.frustumCulled = false; wires.renderOrder = 55; wires.list = []; scene.add(wires);
}
function resetWorld(s, rk) {
  const change = region !== REGIONS[rk]; seed = s; region = REGIONS[rk]; chunks.clear(); gone.clear(); clearMaps(); rubbleN = 0; if (meshes.rubble) meshes.rubble.count = 0;
  applyRegion(region, s); water.visible = !!region.coast;
  if (change || !signTex) { const c = drawSigns(rk); if (signTex) { signTex.image = c; signTex.needsUpdate = true; } else { signTex = new T3.CanvasTexture(c); signTex.anisotropy = 4; if (meshes.signMat) meshes.signMat.uniforms.tSign.value = signTex; } }
  lcx = lcz = 1e9;
}
