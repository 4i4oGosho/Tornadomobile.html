// closing the page in the middle of a storm loses nothing; erasing the progress works
const L = require('./lib.cjs'), ok = L.check('closing');
const size = { w: 412, h: 700, page: 'test/dev.html' }, get = p => p.evaluate(() => JSON.parse(JSON.stringify(storm.save))), again = async p => { await p.reload(); await L.ready(p); }, save = { v: 3, money: 100, day: 3, tut: true, rep: 500, stats: { hunts: 2 }, set: { quality: '0' } };
(async () => {
  const b = await L.launch();
  const jobs = [
    async () => {
      const p = await L.open(b, { ...size, tag: 'storm', save }); await p.evaluate(() => { storm.play(); const { P, tor } = storm; for (let i = 0; i < 1100 && tor.g < .95; i++) { P.hp = 100; P.vx = P.vz = 0; storm.step(1 / 30); } P.x = tor.x + 170; P.z = tor.z; storm.vfOn(); storm.look(); storm.cam(); storm.shoot(); storm.vfOff(); setInterval(() => { P.hp = 100; P.fly = 0; P.vx = P.vz = 0; P.x = tor.x + 200; P.z = tor.z; }, 30); });
      const m = await p.evaluate(() => storm.save.money), c = await p.evaluate(() => storm.clock()); ok('the photo is paid', m > 100, '$' + m); await p.waitForTimeout(3000); await again(p); const s = await get(p);
      ok('closed next to the tornado: every dollar is kept', s.money === m && s.pend === 0 && s.day === 3, '$' + s.money); ok('the clock and the photo too', s.clock >= c && await p.evaluate(() => JSON.parse(localStorage.getItem('storm1.album')).length === 1)); return p;
    },
    async () => {
      const p = await L.open(b, { ...size, tag: 'old', save: { ...save, v: 2, pend: 60 } }), s = await get(p); ok('money from an interrupted hunt of version 3.0 is paid out', s.money === 160 && s.pend === 0, '$' + s.money); return p;
    },
    async () => {
      const p = await L.open(b, { ...size, tag: 'erase', save }); await p.evaluate(() => storm.act('settings')); await p.locator('[data-a=wipe]').click(); ok('erase asks once more', await p.evaluate(() => storm.save.money === 100 && /again/.test(document.querySelector('[data-a=wipe]').textContent)));
      await p.locator('[data-a=wipe]').click(); await p.waitForTimeout(300); let s = await get(p); ok('erase works', s.money === 0 && s.day === 1); await again(p); s = await get(p); ok('and stays erased', s.money === 0 && s.day === 1); return p;
    },
  ];
  for (const p of await Promise.all(jobs.map(f => f()))) ok('no errors', !p.errors.length && !p.requests.length, p.errors.slice(0, 2).join(' | ')); ok.end(); await b.close();
})().catch(e => { console.log('FAIL  closing:', e.message.slice(0, 500)); process.exit(1); });
