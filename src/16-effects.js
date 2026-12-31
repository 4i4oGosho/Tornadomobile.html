/* ==================== 16 particles, debris, lightning flashes ==================== */
/* ---------- soft round puffs: dust, spray, smoke, sparks ---------- */
const PN = 170, parts = Array.from({ length: PN }, () => ({ l: 0 })); let partMesh, partI = 0;
/* life, start size, end size, opacity (negative = glowing), gravity, drag */
const PTYPE = { dust: [1.5, .45, 2.7, .30, .3, 1.6], spray: [.5, .16, .85, .26, -5, 1.5], smoke: [1.7, .35, 2.2, .42, 1.4, .8], spark: [.55, .05, .02, -1, -13, .3], flash: [.38, 4, 9, -1, 0, 0], dirt: [.9, .10, .16, .95, -15, .2], splash: [.8, .3, 1.8, .5, -7, .8] };
function makeParticles() {
  const g = new T3.InstancedBufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  for (const k of ['pa', 'pc']) { const a = new T3.InstancedBufferAttribute(new Float32Array(PN * 4), 4); a.setUsage(T3.DynamicDrawUsage); g.setAttribute(k, a); } g.instanceCount = 0;
  partMesh = new T3.Mesh(g, mat(`attribute vec4 pa,pc;varying vec4 c;varying vec3 q;void main(){vec4 v=viewMatrix*vec4(pa.xyz,1.);v.xy+=position.xy*pa.w;q=vec3(position.xy,fract(pa.x*.13+pa.w*.07));c=pc;c.a*=smoothstep(.5,2.4,-v.z);gl_Position=projectionMatrix*v;}`,
    `varying vec4 c;varying vec3 q;void main(){float d=dot(q.xy,q.xy);if(d>1.)discard;float a=(1.-d)*(1.-d);if(c.a<0.){float k=a*a*-c.a;gl_FragColor=vec4(c.rgb*k,0.);}else{a*=c.a*(.35+1.3*texture2D(tN,q.xy*.09+q.z).r);gl_FragColor=vec4(tone(c.rgb)*a,a);}}`,
    { transparent: true, depthWrite: false, blending: T3.CustomBlending, blendSrc: T3.OneFactor, blendDst: T3.OneMinusSrcAlphaFactor }));
  partMesh.frustumCulled = false; partMesh.renderOrder = 80; scene.add(partMesh);
}
function puff(k, x, y, z, vx = 0, vy = 0, vz = 0, col, size = 1) {
  const t = PTYPE[k], p = parts[partI = (partI + 1) % PN]; p.k = t; p.l = p.L = t[0] * (.75 + R() * .5); p.x = x; p.y = y; p.z = z; p.vx = vx; p.vy = vy; p.vz = vz; p.s = size;
  const c = col || U.uDust.value, a = U.uAmbU.value, s = U.uSunC.value; if (t[3] < 0) { p.r = c.x; p.g = c.y; p.b = c.z; } else { p.r = c.x * (a.x * 1.5 + s.x * .22); p.g = c.y * (a.y * 1.5 + s.y * .22); p.b = c.z * (a.z * 1.5 + s.z * .22); }
}
const WHITEV = new V3(.75, .8, .82), SMOKEV = new V3(.03, .03, .03), SPARKV = new V3(3, 1.5, .5), POWERV = new V3(.5, 1.5, 1.7);
function partsStep(dt) {
  const A = partMesh.geometry.attributes.pa, C = partMesh.geometry.attributes.pc; let n = 0;
  for (const p of parts) {
    if (p.l <= 0) continue; p.l -= dt; if (p.l <= 0) continue; const t = p.k, k = 1 - p.l / p.L, dr = Math.exp(-t[5] * dt);
    p.vx *= dr; p.vz *= dr; p.vy = p.vy * dr + t[4] * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
    if (t[4] < -4) { const g = height(p.x, p.z) + .04; if (p.y < g) { p.y = g; p.vy *= -.3; } }
    const f = t[3] < 0 ? -(1 - k) * (1 - k) : t[3] * Math.min(1, k * 8) * (1 - k);
    A.setXYZW(n, p.x, p.y, p.z, lerp(t[1], t[2], Math.sqrt(k)) * p.s); C.setXYZW(n, p.r, p.g, p.b, f); n++;
  }
  partMesh.geometry.instanceCount = n; partMesh.visible = n > 0; A.updateRange.count = C.updateRange.count = n * 4; A.needsUpdate = C.needsUpdate = true;
}

/* ---------- debris: planks, sheets, and the occasional cow ---------- */
const debris = {}; const DEBN = { bit: 190, cow: 5, car: 4, bale: 7, tree: 7 };
function makeDebris() {
  const geo = { bit: mk([[box(1, .1, .55), '#ffffff', [0, 0, 0], [0, 0, 0], { p: 1 }]], { ao: 0 }), cow: PROPS.cow(), car: TRAFFIC.sedan(), bale: PROPS.bale(), tree: PROPS.oakFar() };
  for (const k in DEBN) {
    const m = new T3.InstancedMesh(geo[k], objMat, DEBN[k]); m.frustumCulled = false; m.renderOrder = 12; m.count = 0; m.instanceMatrix.setUsage(T3.DynamicDrawUsage);
    if (k === 'bit' || k === 'car') m.instanceColor = new T3.InstancedBufferAttribute(new Float32Array(DEBN[k] * 3).fill(1), 3);
    scene.add(m); debris[k] = { m, L: Array.from({ length: DEBN[k] }, () => ({ l: 0 })), i: 0 };
  }
}
const linCache = {}, linOf = c => linCache[c] || (linCache[c] = lin(c));
/* throw something into the wind. amb: background bits that do not count for photos */
function toss(k, x, z, s, col, amb, y = 0) {
  const D = debris[k], d = D.L[D.i = (D.i + 1) % D.L.length], dx = x - tor.x, dz = z - tor.z;
  Object.assign(d, { l: 5 + R() * 6, k, mode: 0, amb: !!amb, a: Math.atan2(dz, dx), r: Math.max(2, hyp(dx, dz)), h: y + .5 + R() * 3, v: .6 + R() * .9, w: R() * 9, s, sx: k === 'bit' ? .5 + R() * 1.4 : 1, sz: k === 'bit' ? .4 + R() * 1.5 : 1, x, z, y: 0, c: col ? linOf(col) : null, t: 0 }); return d;
}
function burst(o, n) { const t = TYPES[o.k], c = t.deb || ['#77695a']; for (let i = 0; i < n; i++) toss('bit', o.x + (R() - .5) * 6, o.z + (R() - .5) * 6, .35 + R() * (t.big ? 1.5 : .7), c[R() * c.length | 0], false, R() * (t.big ? Math.min(t.h, 12) : 2)); if (o.c && t.big) for (let i = 0; i < n / 3; i++) toss('bit', o.x, o.z, .5 + R() * 1.4, o.c, false, R() * 6); }
function clearDebris() { for (const k in debris) { debris[k].L.forEach(d => { d.l = 0; }); debris[k].m.count = 0; } parts.forEach(p => { p.l = 0; }); }
function debrisStep(dt) {
  const base = groundAt(tor.x, tor.z), live = inHunt();
  for (const k in debris) {
    const D = debris[k]; let n = 0;
    for (const d of D.L) {
      if (d.l <= 0) continue; d.l -= dt; d.t += dt; if (d.l <= 0) continue; let g;
      if (d.mode === 0) {                                              /* circling the funnel, counter-clockwise like the wind */
        d.a -= 34 / (d.r + 12) * (1 + .4 * d.v) * dt * (k === 'bit' ? 1 : .8); d.h += (d.l > 3 ? 9 * d.v : -13) * dt; d.r = lerp(d.r, tor.r * (1.1 + d.v * 1.35) + d.h * .12, clamp(dt * .7, 0, 1));
        const px = d.x, pz = d.z; d.x = tor.x + cos(d.a) * d.r; d.z = tor.z + sin(d.a) * d.r; g = groundAt(d.x, d.z); d.y = Math.max(g, base - 2) + Math.max(.2, d.h);
        if (d.h < 0) { if (R() < .4 && k === 'bit' && !d.amb) { d.mode = 2; d.l = 7; d.y = g + .06; } else d.l = 0; }
        else if (!d.amb && d.h < 34 && d.t > .8 && R() < dt * .13 && dt > 0) { d.mode = 1; d.vx = clamp((d.x - px) / dt, -34, 34) * .8 + cos(d.a) * 9; d.vz = clamp((d.z - pz) / dt, -34, 34) * .8 + sin(d.a) * 9; d.vy = 3 + R() * 5; d.l = 9; }
      } else if (d.mode === 1) { d.vy -= 12 * dt; d.x += d.vx * dt; d.z += d.vz * dt; d.y += d.vy * dt; g = groundAt(d.x, d.z); if (d.y < g + .1) { d.y = g + .08; if (d.vy < -7 && k !== 'bit') { d.vy *= -.35; d.vx *= .6; d.vz *= .6; } else { d.mode = 2; d.l = 6; } if (hyp(d.x - me.x, d.z - me.z) < 60) for (let i = 0; i < 3; i++) puff('dust', d.x, d.y, d.z, (R() - .5) * 5, 1 + R() * 2, (R() - .5) * 5); } }
      else g = d.y;
      const sp = d.mode === 2 ? 0 : 1; if (sp) d.w += dt * 4 * d.v; const f = d.l < .6 && d.mode === 2 ? d.l / .6 : 1, s = d.s * f;
      if (d.mode === 2) _q.setFromEuler(_e.set(0, d.w, k === 'bit' ? 0 : 1.3)); else _q.setFromEuler(_e.set(d.w * 1.2, d.w * .7, d.w * .9));
      D.m.setMatrixAt(n, _m.compose(_p.set(d.x, d.y, d.z), _q, _s.set(s * d.sx, s, s * d.sz))); if (d.c && D.m.instanceColor) D.m.instanceColor.setXYZ(n, d.c.r, d.c.g, d.c.b); n++;
      if (live && !P.fly && d.mode < 2 && abs(d.y - P.y - 1) < 2.1 && hyp(d.x - P.x, d.z - P.z) < 2.1 + (k === 'bit' ? 0 : 1.2)) { d.l = 0; const big = k !== 'bit'; hurt(big ? 16 : 3.5 + d.s * 2.6, 'debris'); if (me === P) shake = Math.max(shake, .9); snd.hit(900, .25, big ? 2 : 1.2); for (let i = 0; i < 5; i++) puff('spark', d.x, d.y, d.z, (R() - .5) * 8, R() * 5, (R() - .5) * 8, SPARKV); }
      if (live && me === foot && !foot.fly && !foot.shel && d.mode < 2 && abs(d.y - foot.y - (foot.down ? .3 : .9)) < (foot.down ? .5 : 1.2) && hyp(d.x - foot.x, d.z - foot.z) < .8 + d.s * .4) { d.l = 0; const big = k !== 'bit'; harm(big ? 38 : 9 + d.s * 5, 'debris'); shake = Math.max(shake, .8); snd.hit(700, .2, 1); }
    }
    D.m.count = n; D.m.visible = n > 0; if (n) { D.m.instanceMatrix.updateRange.count = n * 16; D.m.instanceMatrix.needsUpdate = true; if (D.m.instanceColor) { D.m.instanceColor.updateRange.count = n * 3; D.m.instanceColor.needsUpdate = true; } }
  }
}

/* ---------- lightning ---------- */
let nextL = 5, flash = 0, power = 0;                                   // power: seconds since a power line blew
const flashMax = calm ? .3 : 1;
function strike(x, z) {
  if (x === undefined) {
    const a = R() * TAU, close = hunt && R() < .10 && tor.ef > .6, d = close ? 14 + R() * 60 : 70 + R() * 420, c = close ? me : tor; x = c.x + cos(a) * d; z = c.z + sin(a) * d;
  }
  const B = bolts.reduce((a, b) => b.t < a.t ? b : a); buildBolt(B, x, z, CLOUD_H - 25); B.t = B.T = .46; B.m.visible = true; flash = flashMax; U.uFlP.value.set(B.x, B.z);
  const d = hyp(B.x - me.x, B.z - me.z); snd.thunder(d); if (!inHunt()) return B;
  for (let i = 0; i < 6; i++) puff('spark', B.x, height(B.x, B.z) + .5, B.z, (R() - .5) * 14, R() * 9, (R() - .5) * 14, SPARKV, 2.5);
  if (d < 700) { const o = nearObjs.find(o => TYPES[o.k].tree && !gone.has(o.id) && hyp(o.x - B.x, o.z - B.z) < 14); if (o) { smash(o, 0); for (let i = 0; i < 6; i++) puff('smoke', o.x, o.y + 2 + i, o.z, 0, 1, 0, SMOKEV, 2); } }
  if (d < 13 && !me.fly && !foot.shel) { shake = 1; award('zap'); if (me === P) { hurt(16, 'bolt'); doris('zap', 2); } else { harm(d < 7 ? 46 : 22, 'bolt'); doris('zapfoot', 2); } } else if (d < 70) doris('bolt');
  if (me !== P && hyp(B.x - P.x, B.z - P.z) < 13) hurt(16, 'bolt');
  return B;
}
function lightningStep(dt) {
  nextL -= dt; flash = Math.max(0, flash - dt * 2.3); power = Math.max(0, power - dt);
  if (!wx.on && mode !== 'menu') nextL = Math.max(nextL, 1); else if (nextL < 0) { strike(); const n = hunt && hunt.card.night; nextL = n ? 1.7 + R() * 2.6 : 3.2 + R() * 5.5; if (R() < .25) nextL = .35 + R() * .5; }
  let fl = flash; for (const B of bolts) { if (B.t <= 0) continue; B.t -= dt; const k = 1 - B.t / B.T; B.br.value = B.t <= 0 ? 0 : k < .13 ? 1 : k < .22 ? .3 : k < .36 ? .95 : Math.max(0, 1 - (k - .36) / .64); if (B.t <= 0) B.m.visible = false; else fl = Math.max(fl, B.br.value * .55 * flashMax); }
  U.uFl.value = fl;
}
function powerFlash(o) { power = 2.2; puff('flash', o.x, o.y + 8, o.z, 0, 0, 0, POWERV); for (let i = 0; i < 9; i++) puff('spark', o.x, o.y + 8, o.z, (R() - .5) * 11, R() * 6, (R() - .5) * 11, POWERV, 2.4); if (flash < .4) { flash = .45 * flashMax; U.uFlP.value.set(o.x, o.z); } snd.zap(hyp(o.x - me.x, o.z - me.z)); }
