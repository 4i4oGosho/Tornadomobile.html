/* ==================== 12 render: quality tiers, shadows, frame ==================== */
const TIERS = [
  { name: 'Low',    px: 1,    grass: 2600,  near: 16, far: 80,  steps: 15, vol: .34, sh: 0,    rain: 350, hail: 120, msaa: 2, glow: 0, fine: 0, half: 0 },
  { name: 'Medium', px: 1.25, grass: 6500,  near: 22, far: 105, steps: 22, vol: .42, sh: 1024, rain: 700, hail: 220, msaa: 4, glow: 1, fine: 0, half: 0 },
  { name: 'High',   px: 1.6,  grass: 16000, near: 26, far: 125, steps: 30, vol: .50, sh: 1536, rain: 1100, hail: 320, msaa: 4, glow: 1, fine: 1, half: 1 },
  { name: 'Ultra',  px: 2,    grass: 30000, near: 30, far: 150, steps: 42, vol: .62, sh: 2048, rain: 1500, hail: 420, msaa: 4, glow: 1, fine: 1, half: 1 }
];
/* ---------- the game lies down although the phone does not ----------
   Many phones keep the screen upright. With save.set.turn the whole page is drawn a quarter turn to the right, and the player turns the phone to the left.
   The browser still measures the upright screen, so the size rules in the styles change sides, and touches and rectangles pass through ex, ey and screenBox */
let turned = false;
/* the page itself, not innerWidth: a phone widens that when something sticks out */
const viewW = () => document.documentElement.clientWidth || innerWidth, viewH = () => document.documentElement.clientHeight || innerHeight;
function turnScreen() {
  const w = viewW(), h = viewH(), on = save.set.turn && w < h, B = document.body.style; if (on !== turned) {
    turned = on; document.documentElement.classList.toggle('turned', on);
    for (const S of document.styleSheets) for (const r of S.cssRules) if (r.media && /orientation|width|height/.test(r.media.mediaText)) r.media.mediaText = r.media.mediaText.replace(/portrait|landscape|width|height/g, w => ({ portrait: 'landscape', landscape: 'portrait', width: 'height', height: 'width' })[w]);
  }
  B.width = on ? h + 'px' : ''; B.height = on ? w + 'px' : ''; B.transform = on ? `translateX(${w}px) rotate(90deg)` : '';
}
const ex = e => turned ? e.clientY : e.clientX, ey = e => turned ? viewW() - e.clientX : e.clientY;
function screenBox(q) { const r = q.getBoundingClientRect(); return turned ? { left: r.top, right: r.bottom, top: viewW() - r.right, bottom: viewW() - r.left, width: r.height, height: r.width } : r; }
let tier = 1, scaleK = 1, shRT = null, W = 1, H = 1;
const shCam = new T3.OrthographicCamera(-60, 60, 60, -60, 1, 420);
function guessTier() {
  let s = ''; try { const g = ren.getContext(), e = g.getExtension('WEBGL_debug_renderer_info'); s = String(g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER)).toLowerCase(); } catch (e) { /* unknown */ }
  let m; const phone = matchMedia('(pointer:coarse)').matches;
  if (/swiftshader|llvmpipe|software|basic render/.test(s)) return 0;
  if ((m = s.match(/adreno\D*(\d{3})/))) { const n = +m[1]; return n >= 730 || (n >= 650 && n < 700) ? 2 : n >= 610 ? 1 : 0; }
  if ((m = s.match(/mali-g(\d+)/))) { const n = +m[1]; return n >= 710 || (n >= 76 && n < 100) ? 2 : n >= 57 ? 1 : n >= 100 && n < 600 ? 1 : 0; }
  if (/immortalis|xclipse/.test(s)) return 2;
  if (/mali|powervr|videocore|adreno/.test(s)) return 0;
  if (/apple/.test(s)) return 2;
  if (/nvidia|geforce|radeon|rtx|arc/.test(s)) return 3;
  return phone ? 1 : 2;
}
function setTier(n) {
  tier = clamp(n, 0, 3); const q = TIERS[tier];
  makeGrass(q); U.uShS.value = q.sh || 1024;
  if (shRT) { shRT.depthTexture.dispose(); shRT.dispose(); shRT = null; U.tSh.value = null; }
  if (q.sh) { shRT = new T3.WebGLRenderTarget(q.sh, q.sh, { depthBuffer: true, stencilBuffer: false }); shRT.depthTexture = new T3.DepthTexture(q.sh, q.sh, T3.UnsignedIntType); U.tSh.value = shRT.depthTexture; }
  if (q.sh) DEFS.SHADOWS = 1; else delete DEFS.SHADOWS; for (const [k, n] of [['LITE', 1], ['CHEAP', 2]]) if (tier < n) DEFS[k] = 1; else delete DEFS[k]; if (q.fine) DEFS.SOFT = 1; else delete DEFS.SOFT;
  for (const m of allMats) { if (q.sh) m.defines.SHADOWS = 1; else delete m.defines.SHADOWS; for (const [k, n] of [['LITE', 1], ['CHEAP', 2]]) if (tier < n) m.defines[k] = 1; else delete m.defines[k]; if (q.fine) m.defines.SOFT = 1; else delete m.defines.SOFT; m.needsUpdate = true; }
  volMat.defines.STEPS = q.steps; if (q.fine) volMat.defines.LIT = 1; else delete volMat.defines.LIT; volMat.needsUpdate = true;
  rainMesh.geometry.instanceCount = q.rain; hailMesh.geometry.instanceCount = q.hail; scaleK = 1; size();
}
function size() {
  turnScreen(); W = Math.max(1, turned ? viewH() : viewW()); H = Math.max(1, turned ? viewW() : viewH()); const q = TIERS[tier];
  const px = Math.max(.5, Math.min(devicePixelRatio || 1, q.px) * scaleK);
  ren.setPixelRatio(px); ren.setSize(W, H, false); const bw = ren.domElement.width, bh = ren.domElement.height;
  sizePost(bw, bh); U.uRes.value.set(bw, bh); const vw = Math.max(8, bw * q.vol | 0), vh = Math.max(8, bh * q.vol | 0); volRT.setSize(vw, vh); TU.uVt.value.set(1 / vw, 1 / vh);
  const cs = getComputedStyle($('safe')); for (const [k, n] of [['t', 'Top'], ['r', 'Right'], ['b', 'Bottom'], ['l', 'Left']]) safe[k] = parseFloat(cs['padding' + n]) || 0;
  cam.aspect = W / H; cam.updateProjectionMatrix();
}
const _bias = new M4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1), _sv = new V3(), _sc = new V3();      // clip space to 0..1
function renderShadows() {
  if (!shRT) return;
  /* the box sits ahead of the camera and moves in whole texels, so edges do not crawl */
  const S = 62, d = U.uSunD.value, tx = S * 2 / shRT.width; cam.getWorldDirection(_sv); _sv.y = 0; _sv.normalize();
  _sc.copy(cam.position).addScaledVector(_sv, S * .72); _sc.y = height(_sc.x, _sc.z);
  shCam.position.copy(_sc).addScaledVector(d, 200); shCam.up.set(0, 1, 0); shCam.lookAt(_sc); shCam.updateMatrixWorld();
  const e = shCam.matrixWorld.elements, wx = _sc.x * e[0] + _sc.y * e[1] + _sc.z * e[2], wy = _sc.x * e[4] + _sc.y * e[5] + _sc.z * e[6], fx = wx - Math.round(wx / tx) * tx, fy = wy - Math.round(wy / tx) * tx;
  shCam.left = -S - fx; shCam.right = S - fx; shCam.top = S - fy; shCam.bottom = -S - fy; shCam.near = 20; shCam.far = 420; shCam.updateProjectionMatrix(); shCam.matrixWorldInverse.copy(shCam.matrixWorld).invert();
  U.uShM.value.multiplyMatrices(_bias, shCam.projectionMatrix).multiply(shCam.matrixWorldInverse);
  const keep = []; for (const k in meshes) { const m = meshes[k]; if (m.isInstancedMesh && m.count) { keep.push(m, m.count); m.count = m.near; } }
  shCam.layers.set(1); scene.overrideMaterial = depthMat; ren.setRenderTarget(shRT); ren.render(scene, shCam); ren.setRenderTarget(null); scene.overrideMaterial = null;
  for (let i = 0; i < keep.length; i += 2) keep[i].count = keep[i + 1];
}
function draw() {
  if (mode === 'home') { homeDraw(); return; } doorViews(); drawPeople(); drawThings();
  ren.info.reset(); U.uEye.value.copy(cam.position); cam.getWorldDirection(_sv); const l = hyp(_sv.x, _sv.z) || 1; U.uFw.value.set(_sv.x / l, _sv.z / l); if (U.uFt) U.uFt.value.set(foot.x, foot.z, mode === 'walk' || (mode === 'vf' && vfFrom === 'walk') ? 1 : 0);
  rainMesh.visible = U.uRain.value > .01; hailMesh.visible = U.uHail.value > .01;
  cull(); drawEnv(); renderShadows(); renderVolume(); filmed(scene);
}
