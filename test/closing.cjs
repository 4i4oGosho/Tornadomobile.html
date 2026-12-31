// closing the page in the middle of a hunt, and erasing the progress
const L = require('./lib.cjs'), ok = L.check('closing');
const size = { w: 412, h: 700 }, get = p => p.evaluate(() => JSON.parse(JSON.stringify(storm.save))), again = async p => { await p.reload(); await L.ready(p); }, save = { v: 2, money: 100, day: 3, tut: true, rep: 500, stats: { hunts: 2 }, set: { quality: '0' } };
(async () => {
  const b = await L.launch();
  const jobs = [
    async () => {
      const p = await L.open(b, { ...size, tag: 'far', save }); await p.evaluate(() => { storm.play(); for (let i = 0; i < 30; i++) storm.step(1 / 30); storm.hunt.earn = 300; }); await p.waitForTimeout(3000); await again(p);
      const s = await get(p); ok('far from the storm: all the money is kept', s.money === 400 && s.pend === 0 && s.day === 3, '$' + s.money); return p;
    },
    async () => {
      const p = await L.open(b, { ...size, tag: 'near', save }); await p.evaluate(() => { storm.play(); for (let i = 0; i < 900; i++) { storm.P.hp = 100; storm.P.vx = storm.P.vz = 0; storm.step(1 / 30); } storm.hunt.earn = 300; setInterval(() => { storm.P.hp = 100; storm.P.vx = storm.P.vz = 0; storm.P.x = storm.tor.x + 150; storm.P.z = storm.tor.z; }, 30); }); await p.waitForTimeout(3000); await again(p);
      const s = await get(p); ok('next to the storm: half of it', s.money === 250 && s.pend === 0, '$' + s.money); return p;
    },
    async () => {
      const p = await L.open(b, { ...size, tag: 'erase', save }); await p.evaluate(() => storm.act('settings')); await p.locator('[data-a=wipe]').click(); ok('erase asks once more', await p.evaluate(() => storm.save.money === 100 && /again/.test(document.querySelector('[data-a=wipe]').textContent)));
      await p.locator('[data-a=wipe]').click(); await p.waitForTimeout(300); let s = await get(p); ok('erase works', s.money === 0 && s.day === 1); await again(p); s = await get(p); ok('and stays erased', s.money === 0 && s.day === 1); return p;
    },
  ];
  for (const p of await Promise.all(jobs.map(f => f()))) ok('no errors', !p.errors.length && !p.requests.length, p.errors.slice(0, 2).join(' | ')); ok.end(); await b.close();
})().catch(e => { console.log('FAIL  closing:', e.message.slice(0, 500)); process.exit(1); });
