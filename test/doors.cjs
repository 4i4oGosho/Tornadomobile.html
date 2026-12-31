// no loading screens: every door is walked through live, and travel melts instead of going black
const L = require('./lib.cjs'), ok = L.check('doors'), S = { v: 4, tut: true, money: 90000, rep: 90000, day: 3, clock: 10, homes: ['prairie', 'desert', 'coast'], cars: ['pickup', 'nomad'], set: { quality: '0' } };
(async () => {
  const b = await L.launch();
  /* walks to the end of the door that is open now. Returns [seconds, was it ever dark, did the camera stay smooth, longest jump] */
  const prep = p => p.evaluate(() => { dev('paused = true'); window.go = () => {
    let t = 0, dark = 0, jump = 0, q = null, sc = '', half = 0; const C = dev('cam'); if (!dev('!!gate')) return ['no gate'];
    while (dev('!!gate') && t < 12) { storm.step(1 / 30); dev('camera(1/30)'); t += 1 / 30; if (+getComputedStyle(document.getElementById('dark')).opacity > .02) dark++; const g = dev('gate'), h = g ? g.half : 2, p = C.position; if (q && h === half) jump = Math.max(jump, Math.hypot(p.x - q[0], p.y - q[1], p.z - q[2])); q = [p.x, p.y, p.z]; half = h; }
    return [+t.toFixed(2), dark, +jump.toFixed(2), storm.mode, dev('room.id') || '-'];
  }; });
  const fine = (r, mode, room, slow = 4) => r[0] > .6 && r[0] < slow && r[1] === 0 && r[2] < .6 && r[3] === mode && (!room || r[4] === room);
  const jobs = [
    async () => {
      const p = await L.open(b, { w: 640, h: 340, page: 'test/dev.html', save: S, tag: 'doors' }), ev = (f, a) => p.evaluate(f, a); await prep(p);
      for (const k of ['prairie', 'desert', 'coast']) {
        const r = await ev(k => { storm.yard(k); dev("(()=>{const D=DOORS[homeObj.k],[x,z]=placeAt(homeObj,D[0]+.4,D[1]+1.4);Object.assign(foot,{x,z,y:height(x,z)})})()"); dev('camFirst=true;camera(.03);walkIn()'); return go(); }, k); ok(`${k}: in through the front door`, fine(r, 'home', k, 5.5), r.join());
        const m = await ev(() => { dev("stepTo('bath')"); return go(); }); ok(`${k}: into the bathroom`, fine(m, 'home', 'bath'), m.join()); const n = await ev(() => { dev('stepTo(room.main)'); return go(); }); ok(`${k}: and back`, fine(n, 'home', k), n.join());
        const o = await ev(() => { storm.out(); return go(); }); ok(`${k}: out into the yard`, fine(o, 'walk', '', 6.5), o.join()); ok(`${k}: standing at the house`, await ev(() => dev('homeDist()') < 16));
      }
      return p;
    },
    async () => {
      const p = await L.open(b, { w: 390, h: 760, page: 'test/dev.html', save: { ...S, car: 'nomad' }, tag: 'camper' }), ev = (f, a) => p.evaluate(f, a); await prep(p);
      const r = await ev(() => { storm.yard('prairie'); const { P, foot } = storm; dev("(()=>{const [x,z]=placeAt(P,-2.4,.9);Object.assign(foot,{x,z,y:height(x,z)})})()"); dev("camFirst=true;camera(.03);walkIn('nomad')"); return go(); }); ok('camper: in, on an upright screen', fine(r, 'home', 'nomad'), r.join()); const o = await ev(() => { storm.out(); return go(); }); ok('camper: out', fine(o, 'walk'), o.join());
      const q = await ev(() => { dev("walkIn('nomad')"); for (let i = 0; i < 200 && dev('gate&&gate.half') === 1; i++) storm.step(1 / 30); const a = storm.mode; storm.out(); return [a, dev('!!gate&&gate.half'), go()].join(); }); ok('turning around in the doorway works', /^home,1,.*walk/.test(q), q);
      const w = await ev(() => { dev('paused=false'); storm.yard('prairie'); const c = storm.save.clock; storm.wait(); let d = 0; for (let i = 0; i < 900 && dev('!!lapse'); i++) { storm.step(1 / 30); if (+getComputedStyle(document.getElementById('dark')).opacity > .02) d++; } return [c, storm.save.clock, d, storm.wx.on]; }); ok('waiting for a storm: the day runs past the window', w[1] !== w[0] && w[2] === 0, w.join()); return p;
    },
    async () => {
      const p = await L.open(b, { w: 640, h: 340, page: 'test/dev.html', save: S, tag: 'still', extra: { reducedMotion: 'reduce' } }), ev = (f, a) => p.evaluate(f, a);
      const watch = () => ev(() => { window.t_dark = 0; clearInterval(window.t_i); window.t_i = setInterval(() => { if (+getComputedStyle(document.getElementById('dark')).opacity > .02) window.t_dark++; }, 16); });
      await ev(() => storm.yard('prairie')); await watch(); await ev(() => dev('walkIn()')); ok('reduced motion: inside without a walk', await L.until(p, () => storm.mode === 'home' && !dev('fading') && !dev('gate'))); await ev(() => storm.out()); ok('reduced motion: outside', await L.until(p, () => storm.mode === 'walk' && !dev('fading'), null, 20000));
      await ev(() => storm.travel('desert')); ok('travel arrives', await L.until(p, () => dev('yardOf') === 'desert' && !dev('fading'), null, 20000)); ok('nothing went black', await ev(() => window.t_dark === 0), await ev(() => window.t_dark)); return p;
    }
  ];
  for (const p of await L.some(jobs, 2)) ok('no errors, no requests', !p.errors.length && !p.requests.length, p.errors.slice(0, 2).join(' | ')); ok.end(); await b.close();
})().catch(e => { console.log('FAIL  doors:', e.message.slice(0, 500)); process.exit(1); });
