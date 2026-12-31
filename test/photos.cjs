// what a photo is worth, paid at once, and what a rank opens
const L = require('./lib.cjs'), ok = L.check('photos');
const inPage = () => {
  const { P, tor, save } = storm, card = o => ({ i: 0, region: 'prairie', kind: 'cone', ef: 3.4, place: 'Test', mood: 'golden', night: false, hail: false, wrapped: false, bow: false, pay: 1, seed: 12, ...o });
  const T = window.T = {
    hold() { P.hp = 100; P.fly = 0; P.vx = P.vz = 0; }, wait(s) { for (let i = 0; i < s * 30; i++) { T.hold(); storm.step(1 / 30); } }, until(f, max = 230) { let t = 0; while (!f() && t < max) { T.wait(.2); t += .2; } return f(); },
    at(d, a = 0) { P.x = tor.x + Math.sin(a) * d; P.z = tor.z + Math.cos(a) * d; T.hold(); storm.step(1 / 60); T.hold(); }, start(o) { storm.menu(); storm.play(card(o)); storm.film = 40; T.until(() => tor.g > .98 && tor.ef > 1.5); },
    photo() { storm.vfOn(); dev('mm = 18'); storm.look(); storm.cam(); storm.shoot(); storm.vfOff(); return storm.hunt.shots[storm.hunt.shots.length - 1]; }
  };
  const o = {}, one = (ef, d, how) => { T.start({ ef }); T.until(() => tor.ef > ef - .6, 60); dev('nextL = 1e9; for (const b of bolts) b.t = 0'); T.at(d); if (how) how(); return T.photo().v; };
  o.near = one(3.4, 120); o.far = one(3.4, 330); o.strong = one(4.8, 330); o.bolt = one(3.4, 330, () => storm.strike(tor.x + 20, tor.z));
  T.start(); T.at(200); const m = save.money, a = T.photo(), m1 = save.money, c = T.photo(); o.once = m1 === m + a.v && save.money === m1 + c.v; o.repeat = c.v < a.v * .6; o.earn = storm.hunt.earn === a.v + c.v; const m2 = save.money, d2 = save.day; storm.over(); o.over = save.money === m2 && save.day === d2 && !storm.wx.on && storm.result.best.length === 2;
  storm.menu(); save.day = 4; const all = Array.from({ length: 200 }, (_, i) => ['prairie', 'desert', 'coast'].map(r => storm.forecast(i + 1, r, 9000))).flat(); o.kinds = new Set(all.flat().map(c => c.kind)).size; o.names = all.every(d => new Set(d.map(c => c.place)).size === d.length); o.hours = all.every(d => d.every((c, i) => !i || c.h > d[i - 1].h + 1)); o.same = JSON.stringify(storm.forecast(7)) === JSON.stringify(storm.forecast(7)); o.count = all.every(d => d.length >= 3);
  save.rep = 0; storm.yard('prairie'); o.r0 = storm.travel('desert') === false; save.rep = 60000; o.r1 = storm.travel('desert') === true; return o;
};
(async () => {
  const b = await L.launch(), p = await L.open(b, { w: 420, h: 280, touch: false, tag: 'photos', page: 'test/dev.html', save: { v: 3, money: 0, day: 4, rep: 0, tut: true, stats: { hunts: 3 }, set: { quality: '0' } } }), r = await p.evaluate(inPage);
  ok('closer pays more', r.near > r.far * 1.5, `$${r.near} and $${r.far}`); ok('stronger pays more', r.strong > r.far, `$${r.strong} and $${r.far}`); ok('lightning pays more', r.bolt > r.far * 1.3, `$${r.bolt} and $${r.far}`); ok('the same picture twice pays less', r.repeat); ok('every photo is paid at once', r.once && r.earn); ok('the end of a storm changes neither money nor day', r.over);
  ok('all seven kinds turn up', r.kinds === 7, r.kinds); ok('three storms a day or more, hours apart, over different towns', r.count && r.names && r.hours); ok('the same forecast after a reload', r.same); ok('the road to the desert opens with rank', r.r0 && r.r1);
  ok('no errors', !p.errors.length && !p.requests.length, p.errors.slice(0, 2).join(' | ')); ok.end(); await b.close();
})().catch(e => { console.log('FAIL  photos:', e.message.slice(0, 600)); process.exit(1); });
