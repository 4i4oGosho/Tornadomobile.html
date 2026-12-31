/* ==================== 12 render: quality tiers, shadows, frame ==================== */
const TIERS = [
  { name: 'Low',    px: 1,    grass: 2600,  near: 34, far: 80,  steps: 15, vol: .34, sh: 0,    rain: 350, hail: 120 },
  { name: 'Medium', px: 1.25, grass: 6500,  near: 40, far: 105, steps: 22, vol: .42, sh: 1024, rain: 700, hail: 220 },
  { name: 'High',   px: 1.6,  grass: 13000, near: 44, far: 120, steps: 30, vol: .50, sh: 1536, rain: 1100, hail: 320 },
  { name: 'Ultra',  px: 2,    grass: 24000, near: 48, far: 140, steps: 42, vol: .62, sh: 2048, rain: 1500, hail: 420 }
];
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
  if (q.sh) DEFS.SHADOWS = 1; else delete DEFS.SHADOWS;
  for (const m of allMats) { if (q.sh) m.defines.SHADOWS = 1; else delete m.defines.SHADOWS; m.needsUpdate = true; }
  volMat.defines.STEPS = q.steps; volMat.needsUpdate = true;
  rainMesh.geometry.instanceCount = q.rain; hailMesh.geometry.instanceCount = q.hail; scaleK = 1; size();
}
function size() {
  W = Math.max(1, innerWidth); H = Math.max(1, innerHeight); const q = TIERS[tier];
  const px = Math.max(.5, Math.min(devicePixelRatio || 1, q.px) * scaleK);
  ren.setPixelRatio(px); ren.setSize(W, H, false); const bw = ren.domElement.width, bh = ren.domElement.height;
  U.uRes.value.set(bw, bh); const vw = Math.max(8, bw * q.vol | 0), vh = Math.max(8, bh * q.vol | 0); volRT.setSize(vw, vh); TU.uVt.value.set(1 / vw, 1 / vh);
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
  if (mode === 'home') { homeDraw(); return; } drawPeople(); drawThings();
  ren.info.reset(); U.uEye.value.copy(cam.position); cam.getWorldDirection(_sv); const l = hyp(_sv.x, _sv.z) || 1; U.uFw.value.set(_sv.x / l, _sv.z / l); if (U.uFt) U.uFt.value.set(foot.x, foot.z, mode === 'walk' || mode === 'yard' || (mode === 'vf' && vfFrom === 'walk') ? 1 : 0);
  rainMesh.visible = U.uRain.value > .01; hailMesh.visible = U.uHail.value > .01;
  cull(); renderShadows(); renderVolume(); ren.render(scene, cam);
}
