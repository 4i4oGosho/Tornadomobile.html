/* ==================== 13 the player's vehicle: model ==================== */
let truck, carMat, carId = '', carC = CARS.pickup, wheels = [], skirt = null, cage = null, blob, carEm = EM.slice();
const geoCache = {};
const cached = (k, f) => geoCache[k] || (geoCache[k] = f());
/* rebuild the model for the chosen car, paint and upgrades */
function buildTruck(id = save.car, up = save.up, paint = save.paint) {
  const key = [id, up.armor, up.radar, up.engine, up.tires].join(); carMat.uniforms.uPaint.value.copy(linV(PAINTS[paint][1]));
  if (key === carId) return; carId = key; const c = carC = CARS[id], w = c.wheel;
  while (truck.children.length) truck.remove(truck.children[0]);
  const add = (g, x = 0, y = 0, z = 0, s = 1, parent = truck) => { const m = new T3.Mesh(g, carMat); m.position.set(x, y, z); m.scale.setScalar(s); m.layers.enable(1); m.renderOrder = 5; parent.add(m); return m; };
  const big = Math.min(up.tires, 3) * .045, off = id === 'dune' || id === 'anvil' || up.tires > 0, lift = big * .9;
  const body = new T3.Group(); body.position.y = lift; truck.add(body); truck.body = body; body.lift = lift;
  add(cached('b' + id, c.body), 0, 0, 0, 1, body);
  if (id === 'pickup') { const d = c.dome; add(cached(up.radar ? 'dome' : 'dish', up.radar ? domeGeo : dishGeo), d[0], d[1], d[2], up.radar ? .8 + up.radar * .16 : 1.1, body); }
  else if (up.radar) { const p = id === 'dune' ? [0, 1.61, -1.2] : id === 'van' ? [0, 2.42, -.45] : [0, 2.02, -1.7]; add(cached('dome', domeGeo), p[0], p[1], p[2], .62 + up.radar * .12, body); }
  cage = up.armor > 0 ? add(cached('cage' + id, () => cageGeo(c)), 0, 0, 0, 1, body) : null;
  if (up.armor > 1 && id !== 'anvil') add(cached('plate' + id, () => plateGeo(c)), 0, 0, 0, 1, body);
  if (up.armor > 2 && id !== 'anvil') add(cached('hail' + id, () => hailGeo(c)), 0, id === 'van' ? .42 : id === 'dune' ? .06 : 0, id === 'van' ? .35 : 0, 1, body);
  if (up.engine > 0) { const p = { pickup: [0, 1.15, 1.75], van: [0, 1.12, 2.22], dune: [0, 1.27, 1.45], anvil: [0, 1.27, 2.05] }[id]; const m = add(cached('scoop', scoopGeo), p[0], p[1], p[2], .8 + up.engine * .12, body); m.rotation.x = id === 'anvil' ? .28 : .05; }
  if (up.engine > 2 && id !== 'van') add(cached('stack' + id, () => stackGeo(c)), 0, id === 'dune' ? .1 : 0, id === 'anvil' ? -1.35 : 0, 1, body);
  skirt = null; if (c.skirt) skirt = add(cached('skirt', c.skirt), 0, .32, 0, 1, body);
  wheels = []; const wr = w.r + big, wg = cached('w' + id + (off ? 1 : 0) + big, () => wheelGeo(wr, w.w + big * .7, off ? 1 : 0));
  for (const [x, z] of [[w.x, w.zf], [-w.x, w.zf], [w.x, w.zr], [-w.x, w.zr]]) { const g = new T3.Group(); g.position.set(x, wr, z); const m = add(wg, 0, 0, 0, 1, g); truck.add(g); wheels.push({ g, m, front: z > 0, x, z, r: wr }); }
}
function makeTruck() {
  carMat = objMaterial({ uEm: { value: carEm } }); truck = new T3.Group(); truck.rotation.order = 'YXZ'; scene.add(truck);
  /* soft contact shadow, also used when the shadow map is off */
  blob = new T3.Mesh(new T3.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), mat(`varying vec2 q;void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, `uniform float uA;varying vec2 q;void main(){float d=length(max(abs(q)-vec2(.45,.6),0.)/vec2(.55,.4));gl_FragColor=vec4(0.,0.,0.,uA*(1.-smoothstep(0.,1.,d)));}`, { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }, { uA: { value: .55 } }));
  blob.scale.set(3.1, 1, 6.6); blob.renderOrder = 52; blob.rotation.order = 'YXZ'; scene.add(blob);
}
