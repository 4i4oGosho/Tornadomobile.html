/* ==================== 26 people: one jointed figure, drawn for everybody at once ==================== */
/* Every body part is one instanced mesh, so a crowd costs as many draw calls as one person. The instance colour is the paint. */
const CREW = 18, SKINS = ['#f0c4a0', '#d8a078', '#b77850', '#8a5636', '#5a3825'], PANTS = ['#2f3d4e', '#4a4638', '#3a3f42', '#5b4a35', '#26313a'];
const JACKETS = [['Rust', '#d9551e'], ['Teal', '#1f7378'], ['Mustard', '#d39a1c'], ['Red', '#b0261b'], ['Bone', '#d8d0bd'], ['Navy', '#22304a'], ['Forest', '#35573a'], ['Plum', '#6a3a5e']];
const HATS = [['Cap', 'cap'], ['Cowboy hat', 'cowboy'], ['Beanie', 'beanie'], ['Hard hat', 'helmet'], ['Bare head', '']];
const HIP = .92, SHOULDER = .50, THIGH = .45;
const soft = { p: 1, s: 1 }, PJ = { p: 1 };
const torsoParts = () => [[cbox(.33, .17, .22, .05), '#2b3238', [0, .01, 0]], [taper(.35, .23, .43, .27, .30), PAINTW, [0, .05, 0], [0, 0, 0], PJ], [cbox(.45, .25, .28, .09), PAINTW, [0, .44, 0], [0, 0, 0], PJ],
  ...[1, -1].flatMap(s => [[sph(.088, 10, 7), PAINTW, [s * .2, .5, 0], [0, 0, 0], soft], [cbox(.12, .1, .02, .008), PAINTW, [s * .11, .17, .132], [-.09, 0, 0], { p: 1, m: .72 }]]),
  [cyl(.085, .11, .075, 12), PAINTW, [0, .575, .005], [0, 0, 0], { p: 1, s: 1, m: .8 }], [box(.016, .43, .012), '#d8d4c6', [0, .33, .14], [-.03, 0, 0]], [cbox(.36, .045, .24, .012), '#1c2123', [0, .065, 0]], [box(.05, .04, .01), CHROME, [0, .065, .122], [0, 0, 0], CR]];
const FIGURE = {
  /* a storm chaser: pack on the back, camera on the chest */
  chaser: () => mk([...torsoParts(), [cbox(.30, .38, .15, .05), '#3d4a40', [0, .36, -.20]], [cbox(.22, .15, .06, .02), '#4d5b4e', [0, .28, -.29]], [cyl(.062, .062, .36, 10).rotateZ(Math.PI / 2), '#c98a1e', [0, .60, -.19], [0, 0, 0], { s: 1 }], ...[1, -1].map(s => [beam([s * .13, .55, .11], [s * .15, .2, .145], .035, .012), '#262d2c']),
    [cbox(.15, .10, .07, .015), DARK, [0, .27, .175]], [cyl(.036, .04, .07, 12).rotateX(Math.PI / 2), '#0d1011', [0, .265, .235], [0, 0, 0], { g: .6 }], [cyl(.026, .026, .005, 12).rotateX(Math.PI / 2), '#33506a', [0, .265, .272], [0, 0, 0], { g: 1 }], ...[1, -1].map(s => [beam([s * .06, .32, .17], [s * .09, .58, .06], .014), '#c8412c'])], { ao: 0 }),
  plain: () => mk(torsoParts(), { ao: 0 }),
  head: () => { const L = [[cyl(.05, .058, .12, 10), PAINTW, [0, .03, 0], [0, 0, 0], soft], [sph(.112, 14, 10).scale(1, 1.15, 1.06), PAINTW, [0, .195, .004], [0, 0, 0], soft], [sph(.075, 10, 7), PAINTW, [0, .125, .035], [0, 0, 0], soft], [cbox(.026, .04, .03, .01), PAINTW, [0, .175, .125], [0, 0, 0], { p: 1, m: .92 }],
    [sph(.124, 14, 8, 0, TAU, 0, 1.55).scale(1, 1.08, 1.06), '#3b2a1e', [0, .203, -.012], [-.42, 0, 0], { s: 1 }], [box(.05, .009, .01), '#6b3d30', [0, .117, .108]]]; for (const s of [1, -1]) L.push([sph(.024, 7, 5), PAINTW, [s * .112, .18, 0], [0, 0, 0], soft], [sph(.0135, 7, 5), '#17130f', [s * .041, .208, .112], [0, 0, 0], { g: .8 }], [box(.04, .009, .012), '#3b2a1e', [s * .042, .238, .113]]); return mk(L, { ao: 0 }); },
  uarm: () => mk([[cyl(.06, .05, .29, 10), PAINTW, [0, -.135, 0], [0, 0, 0], soft], [sph(.051, 9, 6), PAINTW, [0, -.28, 0], [0, 0, 0], soft]], { ao: 0 }),
  farm: () => mk([[cyl(.049, .041, .21, 10), PAINTW, [0, -.10, 0], [0, 0, 0], soft], [cyl(.045, .045, .03, 10), '#23282a', [0, -.21, 0]], [cbox(.05, .11, .075, .02), '#2a3032', [0, -.275, .005]], [cbox(.02, .055, .03, .008), '#2a3032', [.032, -.25, .03]]], { ao: 0 }),
  thigh: () => mk([[cyl(.088, .063, .43, 10), PAINTW, [0, -.20, 0], [0, 0, 0], soft], [sph(.064, 9, 6), PAINTW, [0, -.45, 0], [0, 0, 0], soft]], { ao: 0 }),
  shin: () => mk([[cyl(.062, .05, .30, 10), PAINTW, [0, -.15, 0], [0, 0, 0], soft], [cyl(.06, .056, .16, 10), '#4d3826', [0, -.35, 0], [0, 0, 0], { s: 1 }], [cbox(.10, .075, .27, .03), '#4d3826', [0, -.415, .05]], [cbox(.106, .025, .28, .008), '#1f1a16', [0, -.457, .05]]], { ao: 0 }),
  cap: () => mk([[sph(.129, 14, 7, 0, TAU, 0, 1.5).scale(1, .98, 1.06), PAINTW, [0, .215, .0], [-.1, 0, 0], soft], [cyl(.118, .118, .012, 14, false).scale(.92, 1, .9), PAINTW, [0, .222, .10], [.14, 0, 0], { p: 1, m: .75 }], [sph(.014, 6, 4), PAINTW, [0, .345, -.01], [0, 0, 0], PJ]], { ao: 0 }),
  cowboy: () => mk([[lathe([[.001, .13], [.06, .135], [.09, .115], [.108, .0], [.115, -.03]], 16), '#7a5836', [0, .29, -.005], [0, 0, 0], { s: 1 }], [cyl(.113, .117, .028, 16, true), '#3a2a1a', [0, .275, -.005], [0, 0, 0], { s: 1 }], [lathe([[.10, 0], [.17, -.006], [.225, .022], [.232, .03], [.17, .006], [.10, .01]], 18).scale(.94, 1, 1.12), '#7a5836', [0, .262, -.005]]], { ao: 0 }),
  beanie: () => mk([[sph(.131, 14, 8, 0, TAU, 0, 1.62).scale(1, 1.12, 1.05), PAINTW, [0, .205, -.008], [-.16, 0, 0], soft], [cyl(.134, .134, .05, 14, true).scale(1, 1, 1.05), PAINTW, [0, .225, -.006], [-.16, 0, 0], { p: 1, m: .7 }], [ico(.038, 1), '#e9e4d6', [0, .372, -.035]]], { ao: 0 }),
  helmet: () => mk([[sph(.15, 16, 8, 0, TAU, 0, 1.5).scale(1, .98, 1.12), PAINTW, [0, .215, -.004], [0, 0, 0], { p: 1, s: 1, g: .5 }], [cyl(.155, .17, .014, 16).scale(1, 1, 1.12), PAINTW, [0, .222, .01], [.03, 0, 0], { p: 1, m: .85 }], [cbox(.045, .025, .27, .01), PAINTW, [0, .362, -.004], [0, 0, 0], { p: 1, m: .85 }], [box(.012, .10, .012), DARK, [.112, .14, .03]], [box(.012, .10, .012), DARK, [-.112, .14, .03]]], { ao: 0 }),
  lens: () => mk([[cbox(.15, .10, .07, .015), DARK, [0, 0, 0]], [cyl(.038, .044, .10, 12).rotateX(Math.PI / 2), '#0d1011', [0, -.004, .08], [0, 0, 0], { g: .6 }], [cyl(.03, .03, .006, 12).rotateX(Math.PI / 2), '#4a7090', [0, -.004, .132], [0, 0, 0], { g: 1 }]], { ao: 0 })
};
let peeps = { self: false }, crewM = null;
function makePeople() {
  crewM = {}; for (const k in FIGURE) { const n = /arm|thigh|shin/.test(k) ? CREW * 2 : CREW, m = new T3.InstancedMesh(FIGURE[k](), objMat, n); m.instanceColor = new T3.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); m.instanceMatrix.setUsage(T3.DynamicDrawUsage); m.frustumCulled = false; m.renderOrder = 7; m.layers.enable(1); m.count = 0; m.visible = false; scene.add(m); crewM[k] = m; }
  /* a soft dark spot under everybody, which also works where the shadow map is off */
  const g = new T3.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), s = new T3.InstancedMesh(g, mat(`varying vec2 q;void main(){q=uv*2.-1.;gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.);}`, `varying vec2 q;void main(){float d=length(q);gl_FragColor=vec4(0.,0.,0.,.5*(1.-smoothstep(.1,1.,d)));}`, { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }), CREW);
  s.frustumCulled = false; s.renderOrder = 52; s.count = 0; scene.add(s); crewM.spot = s;
}
const _mA = new M4(), _mB = new M4(), _mC = new M4(), _mR = new M4(), _qp = new T3.Quaternion(), _ep = new T3.Euler(0, 0, 0, 'YXZ'), ONE = new V3(1, 1, 1), _vp = new V3();
const joint = (out, parent, x, y, z, rx = 0, ry = 0, rz = 0) => out.multiplyMatrices(parent, _mR.compose(_vp.set(x, y, z), _qp.setFromEuler(_ep.set(rx, ry, rz)), ONE));
function part(k, m, col) { const M = crewM[k]; if (M.count >= M.instanceMatrix.count) return; M.setMatrixAt(M.count, m); if (col) M.instanceColor.setXYZ(M.count, col.r, col.g, col.b); M.count++; }
/* one person. o: x y z, h heading, ph step phase, sp speed, act: '' | 'cam' | 'phone' | 'wave' | 'work' | 'up' | 'sit', low 0..1 lying, tilt pitch of a tumbling body, roll,
   jacket pants skin colours, hat, hatc, pack */
function person(o) {
  const k = clamp((o.sp || 0) / 5.5, 0, 1.15), ph = o.ph || 0, low = o.low || 0, act = o.act || '', crouch = act === 'work' ? .42 : act === 'sit' ? .5 : 0, s = o.s || 1, sway = sin(time * 1.7 + (o.seed || 0)) * .5;
  const amp = k > .02 ? .30 + .42 * k : 0, bob = amp ? abs(cos(ph)) * .045 * k : 0, y = lerp(HIP - crouch + bob, .15, low), lean = lerp(k * .17 + (act === 'work' ? .5 : 0), 1.5, low) + (o.tilt || 0);
  _mA.compose(_vp.set(o.x, o.y + y * s, o.z), _qp.setFromEuler(_ep.set(lean, o.h, o.roll || 0)), ONE); if (s !== 1) _mA.scale(_v3s.set(s, s, s)); const jk = o.jacket, sk = o.skin, pt = o.pants;
  part(o.pack ? 'chaser' : 'plain', _mA, jk);
  /* legs hang from the hips, not from the leaning back */
  const legLean = low > .5 ? 0 : -lean + (o.tilt || 0);
  for (const q of [1, -1]) {
    const f = ph + (q > 0 ? 0 : Math.PI), crawl = low * k, th = low > .5 ? sin(f) * .5 * crawl : act === 'work' || act === 'sit' ? -1.45 - q * .15 : -sin(f) * amp, kn = low > .5 ? .15 + crawl * .5 : act === 'work' ? 2 + q * .15 : act === 'sit' ? 1.5 : amp ? .12 + (.5 + 1.15 * k) * Math.pow(Math.max(0, cos(f)), 1.4) : .03, flail = o.flail ? sin(time * 9 + q * 2) * .9 : 0;
    joint(_mB, _mA, q * .092, 0, 0, th + legLean * (1 - low) + flail, 0, q * (.03 + low * .16)); part('thigh', _mB, pt); joint(_mC, _mB, 0, -THIGH, 0, kn + abs(flail) * .5); part('shin', _mC, pt);
    /* arms swing against the legs */
    let a = sin(f) * amp * .95 + .04, e = -(.18 + k * 1.15), z = q * (.10 + (amp ? 0 : .02 * sway));
    if (low > .4) { a = -2.5 + sin(f) * .35 * crawl; e = -.5; z = q * .45; } else if (act === 'cam') { a = -1.02 - lean; e = -1.75; z = -q * .32; } else if (act === 'phone') { a = -.55 - lean; e = -1.35; z = -q * .18; } else if (act === 'work') { a = -1.0 + sin(time * 9 + q) * .22; e = -.75; z = -q * .1; } else if (act === 'wave' && q > 0) { a = -2.75; e = -.35 + sin(time * 9) * .5; z = .25; } else if (act === 'up') { a = -2.9; e = -.2; z = q * .35 + sin(time * 10 + q) * .15; } else if (act === 'sit') { a = -.7; e = -.8; }
    if (o.flail) { a = sin(time * 8 + q) * 1.6 - 1.2; z = q * (1 + sin(time * 7 + q * 2) * .5); }
    joint(_mB, _mA, q * .235, SHOULDER, 0, a, 0, z); part('uarm', _mB, jk); joint(_mC, _mB, 0, -.28, 0, e); part('farm', _mC, jk);
  }
  const nod = low > .5 ? -1.15 : act === 'cam' ? -lean : act === 'work' ? .1 : -lean * .8 + (o.nod || 0); joint(_mB, _mA, 0, .57, 0, nod, o.turn || 0); part('head', _mB, sk); if (o.hat) part(o.hat, _mB, o.hatc || jk);
  if (act === 'cam') { joint(_mC, _mB, 0, .19, .20); part('lens', _mC); }
  if (low < .5 || o.flat) { const p = crewM.spot; if (p.count < CREW) { _mR.compose(_vp.set(o.x, o.g + .05, o.z), _qp.set(0, 0, 0, 1), _v3s.setScalar(1.15 * s)); p.setMatrixAt(p.count++, _mR); } }
}
const _v3s = new V3();
/* the player's own looks */
const LOOK = { get jacket() { return linOf(JACKETS[save.look.jacket][1]); }, get skin() { return linOf(SKINS[save.look.skin]); }, get hat() { return save.gear.helmet && inHunt() ? 'helmet' : HATS[save.look.hat][1]; }, get hatc() { return linOf(save.look.hat === 3 || save.gear.helmet ? '#e8c21e' : '#2c3a40'); } };
function drawPeople() {
  for (const k in crewM) crewM[k].count = 0;
  if (peeps.self) {
    const f = foot, b = f.busy; person({ x: f.x, y: f.y, z: f.z, g: f.fly ? groundAt(f.x, f.z) : f.y, h: f.h, ph: f.ph, sp: f.v, low: f.fly ? 0 : f.low, act: f.fly ? '' : b ? b.act || 'work' : mode === 'drone' || (mode === 'vf' && vfFrom === 'drone') ? 'phone' : inHunt() ? '' : f.pose || '', tilt: f.fly ? f.spin : 0, roll: f.fly ? f.spin * .7 : 0, flail: f.fly, pack: true, jacket: LOOK.jacket, skin: LOOK.skin, pants: linOf(PANTS[0]), flat: f.low > .5, hat: LOOK.hat, hatc: LOOK.hatc, nod: clamp(-f.tilt, -.5, .3), turn: f.v < .3 ? clamp(wrapA(f.yaw - f.h), -1, 1) : 0 });
  }
  const S = seer(); if (mode !== 'home' || snapping) for (const q of folk) if (hyp(q.x - S.x, q.z - S.z) < 190) person(q);
  for (const k in crewM) { const m = crewM[k]; m.visible = m.count > 0; if (!m.count) continue; m.instanceMatrix.updateRange.count = m.count * 16; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) { m.instanceColor.updateRange.count = m.count * 3; m.instanceColor.needsUpdate = true; } }
}
