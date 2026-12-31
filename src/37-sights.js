/* ==================== 37 sights: photos sell without a tornado in them too, only for less ==================== */
/* key: [name, price]. The keys of the first part are the models of the world */
const SIGHTS = {
  cow: ['Cow', 14], barn: ['Barn', 16], house: ['Farmhouse', 12], silo: ['Silo', 10], windmill: ['Windmill', 18], tractor: ['Tractor', 16], bale: ['Hay bale', 7], watertower: ['Water tower', 20], church: ['Church', 22], diner: ['Diner', 20], gas: ['Gas station', 15], shop: ['Main street', 14], elevator: ['Grain elevator', 20], turbine: ['Wind turbine', 20],
  cactus: ['Cactus', 14], mesa: ['Mesa', 26], spire: ['Rock spire', 26], pump: ['Pumpjack', 18], adobe: ['Adobe house', 14], trailer: ['Trailer', 12], palm: ['Palm tree', 14], stilt: ['Beach house', 18], lighthouse: ['Lighthouse', 34], boat: ['Boat', 22],
  dog: ['Doppler', 24], gnome: ['Garden gnome', 20], truck: ['Your own truck', 14], traffic: ['Passing traffic', 8], crew: ['Rival chasers', 18], home: ['Home sweet home', 18], sun: ['Low sun', 28], moon: ['A clear night', 20], bolt: ['Lightning', 60], bow: ['Rainbow', 55]
};
const SAME = { ranch: 'house', bin: 'silo', tank: 'silo' };            // models that count as the same subject
/* the best subject in the frame that is not a tornado, or null */
function scenic(s, c) {
  const ex_ = cam.position.x, ey_ = cam.position.y, ez_ = cam.position.z, half = Math.tan(cam.fov * Math.PI / 360) * c.h / H; let best = null;
  const add = (k, x, y, z, hh) => { const p = vis3(x, y + hh * .5, z, c, .9); if (!inF(p)) return; const size = hh / hyp(x - ex_, z - ez_, y + hh * .5 - ey_) / (2 * half), fit = smooth(.05, .24, size) * (1 - smooth(1.1, 2, size) * .7); if (fit < .12) return; const v = SIGHTS[k][1] * fit; if (!best || v > best.v) best = { k, v, x: p[0], fit }; };
  for (const o of loaded) { const k = o.id === 'home' ? 'home' : SAME[o.k] || o.k; if (!SIGHTS[k] || gone.has(o.id)) continue; const q = hyp(o.x - ex_, o.z - ez_); if (q > 420 || q < 1.5) continue; add(k, o.x, o.y === undefined ? groundY(o) : o.y, o.z, TYPES[o.k].h * o.s); }
  if (dogHome && hyp(dog.x - ex_, dog.z - ez_) < 40) add('dog', dog.x, dog.y, dog.z, .75); if (dogHome) save.gnomes.forEach((g, i) => { const [x, z] = gnomeSpot(i); add('gnome', x, height(x, z), z, .7); }); if (gnome) add('gnome', gnome.x, gnome.y, gnome.z, .7);
  if (seer() !== P && !P.fly) add('truck', P.x, P.y, P.z, carC.top); for (const q of cars) if (!q.park) add('traffic', q.x, q.y || 0, q.z, 1.7); for (const q of folk) if (q.job === 'rival') add('crew', q.x, q.y, q.z, 1.8);
  const flat = (k, v) => { if (!best || v > best.v) best = { k, v, x: .333, fit: 1 }; }; if (s.bolt) flat('bolt', 60); if (s.bow) flat('bow', 55);
  if (wx.gloom < .4) { const d = U.uSunD.value, up = d.y, day = save.clock > OPEN && save.clock < CLOSE, p = up < (day ? .42 : 9) && vis3(ex_ + d.x * 900, ey_ + d.y * 900, ez_ + d.z * 900, c, .85); if (inF(p)) flat(day ? 'sun' : 'moon', day ? 28 : 20); }
  return best;
}
/* price and captions of such a picture. New subjects pay three times, and the same one less and less until tomorrow */
function priceSight(q) {
  const n = dayShots[q.k] || 0, neu = !save.sights[q.k], gold = wx.gloom < .5 && dusk < .5 && U.uSunD.value.y < .5, comp = abs(abs(q.x) - .333) < .12 || abs(q.x) < .07, tags = [SIGHTS[q.k][0]]; let k = 1;
  if (neu) { k *= 3; tags.push('New subject'); } else if (n) { k *= Math.max(.12, Math.pow(.5, n)); tags.push('Repeat'); } if (gold && q.k !== 'sun') { k *= 1.3; tags.push('Golden light'); } if (comp) { k *= 1.2; tags.push('Composition'); } if (q.fit > .97 && q.k !== 'sun' && q.k !== 'moon') tags.push('Fills the frame');
  return { v: Math.max(1, Math.round(q.v * k * carC.pay * (1 + save.rest))), tags, k, L: [] };
}
function keepSight(q, v, tags, up) { save.stats.photos++; const shot = { v, u: shotCv.toDataURL('image/jpeg', .74), tags, d: 0, ef: 0, kind: 'sight', set: [], place: SIGHTS[q.k][0], up }; hunt.shots.push(shot); hunt.unfiled = true; pay(v); return shot; }
function soldSight(q) { dayShots[q.k] = (dayShots[q.k] || 0) + 1; const neu = !save.sights[q.k]; save.sights[q.k] = (save.sights[q.k] || 0) + 1; if (neu) { const n = Object.keys(SIGHTS).filter(k => save.sights[k]).length; toast(`${SIGHTS[q.k][0]}, sight ${n} of ${Object.keys(SIGHTS).length}`, 'good'); if (n >= 12) award('sights'); if (n >= Object.keys(SIGHTS).length) award('allsights'); } }
const sightsTab = () => { const K = Object.keys(SIGHTS), n = K.filter(k => save.sights[k]).length; return `<p class="lead">${n} of ${K.length} sights photographed. A new one pays three times its price, and everything pays again tomorrow.</p><div class="sights">${K.map(k => `<div class="${save.sights[k] ? 'y' : ''}"><b>${save.sights[k] ? SIGHTS[k][0] : k === 'mesa' || k === 'spire' || k === 'pump' || k === 'cactus' || k === 'adobe' ? 'In Red Mesa' : k === 'lighthouse' || k === 'palm' || k === 'stilt' || k === 'boat' ? 'On the coast' : 'Not yet'}</b><span class="num">${save.sights[k] ? save.sights[k] + (save.sights[k] === 1 ? ' photo' : ' photos') : cash(SIGHTS[k][1] * 3)}</span></div>`).join('')}</div>`; };
