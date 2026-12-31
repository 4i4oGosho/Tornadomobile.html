// when things go wrong: no 3D graphics, a graphics chip that resets, slow phones
const L = require('./lib.cjs'), ok = L.check('trouble'), size = { w: 412, h: 700, page: 'test/dev.html' };
(async () => {
  const b = await L.launch();
  const jobs = [
    async () => { // no WebGL at all
      const p = await L.open(b, { ...size, tag: '(expected)', wait: false, init: () => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, ...a) { return /webgl/.test(k) ? null : g.call(this, k, ...a); }; } });
      await p.waitForFunction(() => /cannot draw the storm/.test(document.getElementById('lmsg').textContent), null, { timeout: 20000 }); ok('without WebGL there is a clear message', await p.evaluate(() => { const l = document.getElementById('loading'); return !l.hidden && getComputedStyle(l).opacity === '1'; })); await p.shot('no-webgl');
    },
    async () => { // the graphics chip resets during a hunt
      const p = await L.open(b, { ...size, tag: '(harmless)', save: { v: 2, money: 100, day: 3, tut: true, rep: 500, stats: { hunts: 2 }, set: { quality: '0' } } });
      await p.evaluate(() => { storm.play(); for (let i = 0; i < 1000; i++) { storm.P.hp = 100; storm.P.vx = storm.P.vz = 0; storm.step(1 / 30); } storm.P.x = storm.tor.x + 420; storm.P.z = storm.tor.z; storm.look(); window.ext = document.getElementById('gl').getContext('webgl2').getExtension('WEBGL_lose_context'); }); await p.waitForTimeout(900); await p.shot('reset-before');
      await p.evaluate(() => ext.loseContext()); await p.waitForTimeout(500); ok('chip reset: the hunt pauses', await p.evaluate(() => dev('paused') && dev('lost'))); await p.evaluate(() => ext.restoreContext()); await p.waitForTimeout(800); ok('chip is back', await p.evaluate(() => !dev('lost') && document.getElementById('loading').hidden));
      await p.locator('[data-a=cont]').click(); await p.waitForTimeout(1500); await p.shot('reset-after'); const t = await p.evaluate(() => storm.hunt.t); await p.waitForTimeout(600); ok('the hunt goes on', await p.evaluate(t => storm.hunt.t > t && !dev('paused'), t)); const bad = p.errors.filter(e => !/context (was )?lost|CONTEXT_LOST|delete\w*: object does not belong to this context/i.test(e)); ok('chip reset: no other errors', !bad.length, bad.slice(0, 2).join(' | '));
    },
    async () => { // the frame governor against made-up phones
      const p = await L.open(b, { ...size, tag: 'pace' }); const run = (tier, ms, n = 6000) => p.evaluate(([tier, ms, n]) => {
        const f = eval('(' + ms + ')'); dev('lost = true'); dev("save.set.quality = 'auto'"); dev(`setTier(${tier})`); dev('capK = 1; was = vain = pace = good = fT = fN = 0; frameN = 100; rescale(1)'); const out = []; let old = ''; for (let i = 0; i < n; i++) { const t = dev('tier'), k = dev('scaleK'); dev('frameN++'); dev(`govern(${f(t, k, i) / 1000})`); const now = dev('tier') + ':' + dev('scaleK').toFixed(2); if (now !== old) out.push(i + ' ' + now); old = now; } const t = dev('tier'), k = dev('scaleK'); return { t, k, ms: f(t, k, n), log: out }; }, [tier, ms.toString(), n]);
      let r = await run(2, () => 8.3); ok('fast phone: nothing changes', r.t === 2 && r.k === 1, r.log.join(', ')); r = await run(2, () => 33.4); ok('phone saving power (30 frames): full resolution stays', r.t === 2 && r.k > .95, r.log.join(', ')); r = await run(2, () => 45); ok('slow processor: goes to the lowest level, not to a blur', r.t === 0 && r.k > .95, r.log.join(', '));
      r = await run(3, (t, k) => 4 + [9, 15, 26, 44][t] * k * k); ok('slow graphics chip: ends smooth', r.ms < 25, `${r.ms.toFixed(1)} ms  ` + r.log.join(', ')); r = await run(1, (t, k) => 6 + [60, 90, 120, 160][t] * k * k); ok('very slow chip: lowest level, lowest resolution', r.t === 0 && r.k <= .66, `${r.ms.toFixed(1)} ms  ` + r.log.join(', '));
      r = await run(2, (t, k, i) => i < 1500 ? 4 + 34 * k * k : 9, 9000); ok('a hot phone cools down: the resolution comes back', r.k > .9, r.log.slice(-3).join(', '));
    },
  ];
  await Promise.all(jobs.map(f => f())); ok.end(); await b.close();
})().catch(e => { console.log('FAIL  trouble:', e.message.slice(0, 500)); process.exit(1); });
