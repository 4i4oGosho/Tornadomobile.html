// every contract can be done, through the same code the player uses; money, days and ranks add up
const L = require('./lib.cjs'), ok = L.check('contracts');
const inPage = () => {
  const { P, tor, I, save } = storm, card = o => ({ i: 0, region: 'prairie', kind: 'cone', ef: 3.4, place: 'Test', mood: 'golden', night: false, hail: false, wrapped: false, bow: false, pay: 1, seed: 12, ...o });
  const T = window.T = {
    hold() { P.hp = 100; P.fly = 0; P.vx = P.vz = 0; }, wait(s) { for (let i = 0; i < s * 30; i++) { T.hold(); storm.step(1 / 30); } }, until(f, max = 230) { let t = 0; while (!f() && t < max) { T.wait(.2); t += .2; } return f(); },
    at(d, a = 0) { P.x = tor.x + Math.sin(a) * d; P.z = tor.z + Math.cos(a) * d; T.hold(); storm.step(1 / 60); T.hold(); }, start(k, o) { storm.menu(); storm.play(card(o)); storm.hunt.jobs = [{ k, b: 100, done: false, p: 0 }]; storm.film = 40; }, up() { T.until(() => tor.g > .98 && tor.ef > 1.5); },
    photo(mm = 18) { storm.vfOn(); dev(`mm = ${mm}`); storm.look(); storm.cam(); storm.shoot(); storm.vfOff(); return T.done(); }, frame() { storm.vfOn(); storm.look(); storm.cam(); const s = dev('evalFrame()'); storm.vfOff(); return s; }, done: () => storm.hunt.jobs[0].done
  };
  window.S = {
    near() { T.up(); T.at(150); return T.photo(); }, close() { T.up(); T.at(100); return T.photo(); }, touch() { T.up(); T.at(260); return T.photo(); }, long() { T.up(); T.at(200); return T.photo(50); },
    bolt() { T.up(); T.at(300); storm.strike(tor.x + 20, tor.z); return T.photo(); }, debris() { T.up(); for (let i = 0; i < 25 && !T.done(); i++) { T.at(170, i); T.wait(.7); T.photo(); } return T.done(); },
    scale() { T.up(); for (let i = 0; i < 90 && !T.done(); i++) { T.at(170 + i % 5 * 35, i * .37); if (T.frame().fg) T.photo(); } return T.done(); }, sides() { T.up(); for (const a of [0, 2.1, 4.2]) { T.at(190, a); T.photo(); } return T.done(); },
    live() { T.up(); T.at(330); storm.vfOn(); storm.look(); storm.cam(); for (let i = 0; i < 200; i++) { dev('hints(.12)'); storm.step(.01); T.hold(); } storm.vfOff(); return T.done(); },
    warn() { T.up(); for (let i = 0; i < 40 && !T.done(); i++) { P.x += 90; T.wait(.1); for (const o of dev('loaded').filter(o => o.farm)) { P.x = o.x + 25; P.z = o.z + 10; T.wait(.6); } } return T.done(); },
    probe() { T.up(); for (let i = 0; i < 4 && !T.done(); i++) { storm.hunt.probes = 1; P.x = tor.x + Math.sin(tor.h) * (45 + i * 12); P.z = tor.z + Math.cos(tor.h) * (45 + i * 12); T.hold(); storm.probe(); P.x += Math.cos(tor.h) * 260; P.z -= Math.sin(tor.h) * 260; T.wait(16); } return T.done(); },
    cow() { for (let i = 0; i < 60 && !T.done(); i++) { P.x += 70; T.wait(.1); const c = dev('loaded').find(o => dev('TYPES')[o.k].cow); if (!c) continue; P.x = c.x - 14; P.z = c.z; T.wait(.1); storm.vfOn(); dev(`vy = ${Math.atan2(c.x - P.x, c.z - P.z)}; vp = 0; mm = 40`); storm.cam(); storm.shoot(); storm.vfOff(); } return T.done(); },
    top() { I.gas = 1; I.st = 0; for (let i = 0; i < 900 && !T.done(); i++) { P.hp = 100; tor.x = P.x + 900; storm.step(1 / 30); } I.gas = 0; return T.done(); },
    back() { T.up(); const s = dev('U.uSunH.value'), a = Math.atan2(-s.x, -s.y); T.at(260, a); return T.photo(); }, tidy() { T.up(); T.at(300); T.photo(); P.hp = 75; storm.end('ok'); return storm.result.jobs === 1; }, stay() { T.up(); for (let i = 0; i < 24; i++) { T.at(280); T.wait(1); } return T.done(); },
    birth() { T.until(() => tor.t > tor.born + 6 && tor.g > .3); T.at(300); return T.photo(); }, rope() { T.up(); T.until(() => tor.rope > .4); T.at(200); return T.photo(); }
  };
};
(async () => {
  const b = await L.launch(), open = (tag, save) => L.open(b, { w: 420, h: 280, touch: false, tag, page: 'test/dev.html', save: { v: 2, money: 0, day: 4, rep: 0, tut: true, stats: { hunts: 3 }, set: { quality: '0' }, ...save } }), pages = [];
  const names = 'near close touch long bolt debris scale sides live | warn probe cow top back tidy stay birth rope'.split(' | ').map(s => s.split(' '));
  const part = async list => { const p = await open(list[0]); pages.push(p); await p.evaluate(inPage); for (const k of list) { const r = await p.evaluate(k => { try { T.start(k); return S[k](); } catch (e) { return e.message; } }, k); ok(k, r === true, r === true ? '' : String(r)); } return p; };
  const money = async () => {
    const p = await open('money', { up: { film: 0 } }); pages.push(p); await p.evaluate(inPage);
    const r = await p.evaluate(() => {
      const o = {}, { save, tor } = storm, sum = () => storm.hunt.shots.reduce((a, s) => a + s.v, 0); const one = (ef, d, how) => { T.start('touch', { ef }); T.up(); T.until(() => tor.ef > ef - .6, 60); dev('nextL = 1e9; for (const b of bolts) b.t = 0'); T.at(d); if (how) how(); T.photo(); return storm.hunt.shots[0].v; };
      o.near = one(3.4, 120); o.far = one(3.4, 330); o.strong = one(4.8, 330); o.bolt = one(3.4, 330, () => storm.strike(tor.x + 20, tor.z));
      T.start('touch'); T.up(); T.at(200); T.photo(); T.photo(); o.repeat = storm.hunt.shots[1].v < storm.hunt.shots[0].v * .6; const earn = storm.hunt.earn, m = save.money, day = save.day; o.adds = earn === sum() + 100; storm.end('ok'); o.home = save.money === m + Math.round(earn) && save.day === day + 1;
      T.start('touch'); T.up(); T.at(200); T.photo(); const e2 = storm.hunt.earn, m2 = save.money; storm.end('fly'); o.half = save.money === m2 + Math.round(e2 / 2); storm.menu();
      save.rep = 0; const regs = () => new Set(Array.from({ length: 40 }, (_, i) => storm.forecast(i + 1)).flat().map(c => c.region)); o.r0 = [...regs()].join(); save.rep = 400; o.r1 = regs().size; save.rep = 1200; o.r2 = regs().size; const all = Array.from({ length: 300 }, (_, i) => storm.forecast(i + 1, 9000)).flat(); o.kinds = new Set(all.map(c => c.kind)).size; o.names = all.every((c, i) => i % 3 === 0 || c.place !== all[i - 1].place); o.same = JSON.stringify(storm.forecast(7)) === JSON.stringify(storm.forecast(7));
      return o;
    });
    ok('closer pays more', r.near > r.far * 1.5, `$${r.near} and $${r.far}`); ok('stronger pays more', r.strong > r.far, `$${r.strong} and $${r.far}`); ok('lightning pays more', r.bolt > r.far * 1.3, `$${r.bolt} and $${r.far}`); ok('the same picture twice pays less', r.repeat); ok('photos and contracts add up', r.adds); ok('home: all of the money, next day', r.home); ok('thrown by the tornado: half of it', r.half);
    ok('regions open with rank', r.r0 === 'prairie' && r.r1 === 2 && r.r2 === 3, [r.r0, r.r1, r.r2].join()); ok('all seven kinds turn up', r.kinds === 7, r.kinds); ok('forecast: three different towns, the same after a reload', r.names && r.same); return p;
  };
  await Promise.all([part(names[0]), part(names[1]), money()]); for (const p of pages) ok('no errors', !p.errors.length && !p.requests.length, p.errors.slice(0, 2).join(' | ')); ok.end(); await b.close();
})().catch(e => { console.log('FAIL  contracts:', e.message.slice(0, 600)); process.exit(1); });
