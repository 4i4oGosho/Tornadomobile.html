// the way the game is hosted: inside a sandboxed frame, with a strict content policy and no network
const fs = require('fs'), path = require('path'), L = require('./lib.cjs'), ok = L.check('hosted');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8'), CSP = "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; media-src data: blob:; connect-src 'none'; frame-ancestors *";
(async () => {
  const b = await L.launch();
  for (const [name, box] of [['with storage', 'allow-scripts allow-same-origin'], ['without storage', 'allow-scripts']]) {
    const c = await b.newContext({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true }), errors = [], out = []; await c.route('**/*', r => { const u = r.request().url(); if (u === 'https://host.test/') return r.fulfill({ contentType: 'text/html', body: `<!DOCTYPE html><meta name="viewport" content="width=device-width"><style>body{margin:0}iframe{border:0;width:100vw;height:100vh;display:block}</style><iframe sandbox="${box}" src="https://game.test/"></iframe>` }); if (u === 'https://game.test/') return r.fulfill({ headers: { 'content-type': 'text/html; charset=utf-8', 'content-security-policy': CSP }, body: html }); out.push(u); return r.abort(); });
    const p = await c.newPage(); p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); }); p.on('pageerror', e => errors.push(e.message)); await p.goto('https://host.test/'); const f = p.frames().find(f => f.url() === 'https://game.test/'); await L.ready(f);
    await f.locator('#go').tap(); await p.waitForTimeout(700); ok(`${name}: starts at home`, await f.evaluate(() => storm.mode === 'home'));
    await f.evaluate(() => { storm.play(); for (let i = 0; i < 1000; i++) { storm.P.hp = 100; storm.P.vx = storm.P.vz = 0; storm.step(1 / 30); } storm.P.x = storm.tor.x + 200; storm.P.z = storm.tor.z; storm.step(1 / 60); storm.vfOn(); storm.look(); storm.cam(); storm.shoot(); storm.vfOff(); storm.over(); }); await f.waitForFunction(() => storm.result && storm.result.img, null, { timeout: 30000 });
    ok(`${name}: photo and front page`, await f.evaluate(async () => { const i = new Image(); i.src = storm.result.img; await i.decode(); return storm.result.best.length === 1 && i.naturalWidth === 900; })); ok(`${name}: no errors, nothing loaded from outside`, !errors.length && !out.length, [...errors, ...out].slice(0, 3).join(' | ').slice(0, 300)); await c.close();
  }
  ok.end(); await b.close();
})().catch(e => { console.log('FAIL  hosted:', e.message.slice(0, 500)); process.exit(1); });
