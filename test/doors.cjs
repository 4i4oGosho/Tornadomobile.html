// real doors: the player opens them, they stay open, the other side is live, and nobody is ever walked, cut or blacked out
const L = require('./lib.cjs'), ok = L.check('doors'), S = { v: 4, tut: true, money: 90000, rep: 90000, day: 3, clock: 8.2, homes: ['prairie', 'desert', 'coast'], cars: ['pickup', 'nomad'], set: { quality: '0' } };
/* helpers inside the page. The clock of the game stands still between the calls */
const kit = () => {
  const q = () => storm.mode === 'home' ? dev('room') : storm.foot, dark = () => +getComputedStyle(document.getElementById('dark')).opacity > .02 || !document.getElementById('ghost').hidden || dev('fading'); dev('paused = true');
  const H = window.H = { dark: 0,
    q, run(n) { dev('paused = false'); for (let i = 0; i < n; i++) { storm.step(1 / 30); dev('camera(1/30)'); if (dark()) H.dark++; } dev('paused = true'); },
    use() { dev('paused = false'); storm.use(); dev('paused = true'); }, d: n => dev(`doors.${n}`), side: n => dev(`sideOf(doors.${n}, here())`), at(n) { const p = q(); return dev('offDoor')(H.d(n), dev('here()'), p.x, p.z).map(v => +v.toFixed(2)); },
    /* stand u to the side of door n, v in front of it, and face it */
    stand(n, u, v) { const F = H.side(n), s = F === H.d(n).I ? -1 : 1, [x, z] = dev('placeAt')(F, u, s * v), a = Math.atan2(F.x - x, F.z - z), p = q(); Object.assign(p, { x, z, yaw: a, h: a, tilt: -.05, vx: 0, vz: 0, v: 0 }); if (p === storm.foot) p.y = dev('floorAt')(x, z, F.y); dev('camFirst = true'); H.run(6); },
    /* a small copy of the picture */
    look() { dev('U.uT.value = time; draw()'); const c = H.c || (H.c = document.createElement('canvas')); c.width = 48; c.height = 27; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(document.getElementById('gl'), 0, 0, 48, 27); return g.getImageData(0, 0, 48, 27).data; },
    diff(a, b) { let s = 0; for (let i = 0; i < a.length; i += 4) s += Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]); return s / (a.length / 4 * 3); },
    /* forward until the place changes. Pictures right at the sill: how much does the picture change at that step, and how much at the steps around it */
    cross(n, seen = true) {
      const from = dev('here()'), D = [], W = []; let p0 = null, hit = -1, t = 0, far = 0, e0 = null; storm.I.my = 1;
      while (t++ < 150 && (hit < 0 || D.length < hit + 4)) {
        const h0 = dev('here()'), F = dev(`sideOf(doors.${n}, here())`), c = dev('cam.position'), e = [...dev('inFrame')(F, c.x, c.z), c.y - F.y]; H.run(1); const F1 = dev(`sideOf(doors.${n}, here())`), c1 = dev('cam.position'), e1 = [...dev('inFrame')(F1, c1.x, c1.z), c1.y - F1.y]; far = Math.max(far, Math.hypot(e1[0] - e[0], e1[1] - e[1], e1[2] - e[2]));
        const near = H.at(n)[1] < .6 || hit >= 0; if (seen && near) { const p = H.look(); if (p0) D.push(H.diff(p0, p)); else D.push(0); p0 = p; } else D.push(0); if (h0 !== dev('here()') && hit < 0) hit = D.length - 1;
      }
      storm.I.my = 0; H.run(2); const around = D.filter((v, i) => i !== hit && v > 0).sort((a, b) => b - a); return { from, to: dev('here()'), hit, jump: +far.toFixed(2), cut: +(D[hit] || 0).toFixed(1), calm: +(around[0] || 0).toFixed(1), dark: H.dark };
    },
    /* the whole visit to one door, from this side */
    pass(n, u = .2, v = 1.5, seen = true) {
      H.stand(n, u, v); const a = storm.deed; H.use(); H.run(24); const k = H.d(n).k, p = [q().x, q().z]; H.run(60); const still = Math.hypot(q().x - p[0], q().z - p[1]), b = storm.deed; return { a, k, still, stays: H.d(n).k === 1, b, free: !dev('fading') && !dev('gone.has(-1)'), ...H.cross(n, seen) };
    }
  };
};
const good = (r, to) => /^(Open the door|Get the pizza)$/.test(r.a) && r.k === 1 && r.still < .02 && r.stays && /^(Close the door|Pet Doppler)$/.test(r.b) && r.to === to && r.jump < .22 && r.cut <= r.calm * 1.6 + 2.5 && r.dark === 0, txt = r => `${r.from} to ${r.to}, picture ${r.cut} against ${r.calm}, longest step ${r.jump}${r.still > .02 || r.dark || !r.stays ? ` moved ${r.still} dark ${r.dark} stays ${r.stays}` : ''} ${r.a}/${r.b}`;
(async () => {
  const b = await L.launch();
  const jobs = [
    ...['prairie', 'desert', 'coast'].map(k => async () => {
      const p = await L.open(b, { w: 640, h: 340, page: 'test/dev.html', save: S, tag: k }), ev = (f, a) => p.evaluate(f, a); await ev(kit);
      await ev(k => { storm.yard(k); H.run(8); H.stand('front', .2, k === 'coast' ? 1.3 : 1.6); }, k); const wall = await ev(() => { storm.I.my = 1; H.run(45); storm.I.my = 0; return [storm.mode, ...H.at('front')]; }); ok(`${k}: a closed door is solid`, wall[0] === 'walk' && wall[2] > .3, wall.join());
      const r = await ev(k => H.pass('front', .2, k === 'coast' ? 1.3 : 1.6), k); ok(`${k}: in through the front door`, good(r, k), txt(r));
      const t = await ev(() => { const a = H.d('front').k; H.stand('front', -.1, 1.4); const l = storm.deed, c = H.cross('front'); return { a: 'Open the door', k: a, still: 0, stays: true, b: l, ...c }; }); ok(`${k}: and straight out again, it is still open`, good(t, 'out'), txt(t));
      const n = await ev(k => { const c = H.cross; H.stand('front', 0, k === 'coast' ? 1.3 : 1.6); c('front', false); H.stand('front', .1, 1.3); const l = storm.deed; dev('closeDoor(doors.front)'); H.run(40); const a = H.d('front').k, w = (storm.I.my = 1, H.run(40), storm.I.my = 0, storm.mode); return [l, a, w]; }, k); ok(`${k}: closed from the inside`, /^(Close the door|Pet Doppler),0,home$/.test(n.join()), n.join());
      const m = await ev(() => H.pass('bath')); ok(`${k}: into the bathroom`, good(m, 'bath'), txt(m)); const o = await ev(() => { H.stand('bath', .1, 1.1); const a = storm.deed; return { a: 'Open the door', k: 1, still: 0, stays: true, b: a, ...H.cross('bath') }; }); ok(`${k}: and back`, good(o, k), txt(o));
      return p;
    }),
    async () => {
      const p = await L.open(b, { w: 390, h: 760, page: 'test/dev.html', save: { ...S, car: 'nomad' }, tag: 'camper' }), ev = (f, a) => p.evaluate(f, a); await ev(kit);
      const r = await ev(() => { storm.yard('prairie'); H.run(8); return H.pass('van', .1, 1.9); }); ok('camper: in, on an upright screen', good(r, 'nomad'), txt(r)); const o = await ev(() => { H.stand('van', 0, .8); const l = storm.deed; return { a: 'Open the door', k: 1, still: 0, stays: true, b: l, ...H.cross('van') }; }); ok('camper: out', good(o, 'out'), txt(o));
      const dr = await ev(() => { dev('paused = false'); storm.getIn(); dev('paused = true'); const m = storm.mode; H.run(30); const k = H.d('van').k; dev('paused = false'); storm.getOut(); dev('paused = true'); H.run(4); return [m, k, storm.mode]; }); ok('camper: nobody drives with an open door', dr.join() === 'drive,0,walk', dr.join());
      /* the dog */
      const g = await ev(() => { dev("goInside()"); H.run(20); H.stand('front', .1, 1.4); H.use(); H.run(24); H.cross('front', false); storm.I.my = 1; H.run(20); storm.I.my = 0; let n = 0; while (dev('dog.at') !== 'out' && n++ < 240) H.run(1); return [dev('dog.at'), n, H.dark]; }); ok('the dog comes out through the open door', g[0] === 'out' && g[1] < 240, g.join());
      const far = await ev(() => { const o = dev('homeObj'); Object.assign(storm.foot, { x: o.x + 40, z: o.z + 30 }); H.run(40); return H.d('front').k; }); ok('far away it falls shut', far === 0, far);
      const pz = await ev(() => { dev('goInside()'); H.run(6); dev('room.pizza = -1'); H.stand('front', .1, 1.4); const l = storm.deed; H.use(); H.run(24); return [l, H.d('front').k, storm.folk.some(q => q.job === 'pizza'), dev('room.pizza'), dev('room.slices')]; }); ok('the pizza man stands on the porch', pz[0] === 'Get the pizza' && pz[1] === 1 && pz[2] && pz[4] === 8, pz.join());
      const ball = await ev(() => { dev("room.loose.push({k:'ball',x:0,y:1.2,z:room.D/2-.4,a:0,rx:0,vx:0,vy:1,vz:6,t:0,rest:false})"); const F = H.side('front'); const q = dev('room.loose[room.loose.length-1]'), [x, z] = dev('placeAt')(F, 0, -.5), s = Math.sin(F.a), c = Math.cos(F.a); Object.assign(q, { x, z, vx: s * 6, vz: c * 6 }); const n = dev('room.loose.length'); H.run(15); return [n, dev('room.loose.length')]; }); ok('a ball thrown through the door is outside', ball[1] === ball[0] - 1, ball.join());
      const w = await ev(() => { const Q = dev('doors.front'); H.stand('front', 0, 2.5); dev("stormComes(forecast()[0]);Object.assign(tor,{max:4,t:tor.born+50,life:400,x:foot.x+45,z:foot.z})"); let n = 0; Q.t = 9; while (Q.k > 0 && n++ < 90) { dev("tor.x=foot.x+45;tor.z=foot.z"); H.run(1); } return [Q.k, n, Q.t.toFixed(1), dev('wx.on'), dev('windAt(dT())').toFixed(1), H.at('front').join('/')]; }); ok('a tornado slams it', w[0] === 0, w.join()); return p;
    },
    async () => {
      const p = await L.open(b, { w: 640, h: 340, page: 'test/dev.html', save: S, tag: 'stairs' }), ev = (f, a) => p.evaluate(f, a); await ev(kit);
      /* the house on stilts: from the sand over the stairs to the door, and the dog behind */
      const r = await ev(() => { storm.yard('coast'); H.run(8); const o = dev('homeObj'), f = storm.foot, go = (u, v) => { let n = 0, d = 9; while (n++ < 260) { const [x, z] = dev('placeAt')(o, u, v); d = Math.hypot(x - f.x, z - f.z); if (d < .3) break; f.yaw = Math.atan2(x - f.x, z - f.z); storm.I.my = 1; H.run(1); } storm.I.my = 0; return +d.toFixed(2); }; const [x, z] = dev('placeAt')(o, -2.6, 11); Object.assign(f, { x, z, y: dev('height')(x, z) }); const y0 = f.y, a = go(-2.6, 9.2), c = go(-2.6, 4.3), y1 = f.y, e = go(.9, 4.2); let n = 0; while (Math.abs(dev('dog.y') - f.y) > .3 && n++ < 400) H.run(1); return [a, c, +(y1 - y0).toFixed(2), e, n]; }); ok('up the stairs of the beach house', r[0] < .3 && r[1] < .4 && r[2] > 2.9 && r[3] < .3, r.join()); ok('the dog climbs them too', r[4] < 400, r[4]);
      const fall = await ev(() => { const f = storm.foot, o = dev('homeObj'); f.yaw = o.a; storm.I.my = 1; H.run(60); storm.I.my = 0; return +(f.y - o.y).toFixed(2); }); ok('the railing holds', fall > 3, fall); const q = await ev(() => H.pass('front', .1, 1.2, false)); ok('and in', good(q, 'coast'), txt(q));
      const w = await ev(() => { dev('paused=false'); storm.yard('prairie'); const c = storm.save.clock; storm.wait(); let d = 0; for (let i = 0; i < 900 && dev('!!lapse'); i++) { storm.step(1 / 30); if (+getComputedStyle(document.getElementById('dark')).opacity > .02) d++; } return [c, storm.save.clock, d, storm.wx.on]; }); ok('waiting for a storm: the day runs past', w[1] !== w[0] && w[2] === 0, w.join()); return p;
    },
    async () => {
      const p = await L.open(b, { w: 640, h: 340, page: 'test/dev.html', save: { ...S, set: { quality: '0', view: 'chase' } }, tag: 'still', extra: { reducedMotion: 'reduce' } }), ev = (f, a) => p.evaluate(f, a); await ev(kit);
      const r = await ev(() => { storm.yard('prairie'); H.run(8); H.stand('front', .2, 1.6); H.use(); H.run(1); const k = H.d('front').k, c = H.cross('front', false); return [k, c.to, c.dark]; }); ok('reduced motion, from behind the shoulder: the door is open at once, walking is the same', r.join() === '1,prairie,0', r.join());
      const watch = () => ev(() => { dev('paused = false'); window.t_dark = 0; clearInterval(window.t_i); window.t_i = setInterval(() => { if (+getComputedStyle(document.getElementById('dark')).opacity > .02) window.t_dark++; }, 16); }); await watch(); await ev(() => storm.out());
      await ev(() => storm.travel('desert')); ok('travel arrives', await L.until(p, () => dev('yardOf') === 'desert' && !dev('fading'), null, 20000)); ok('nothing went black', await ev(() => window.t_dark === 0), await ev(() => window.t_dark)); return p;
    }
  ];
  const one = process.argv[2]; for (const p of await L.some(one === undefined ? jobs : [jobs[+one]], 3)) ok('no errors, no requests', !p.errors.length && !p.requests.length, p.errors.slice(0, 2).join(' | ')); ok.end(); await b.close();
})().catch(e => { console.log('FAIL  doors:', e.message.slice(0, 500)); process.exit(1); });
