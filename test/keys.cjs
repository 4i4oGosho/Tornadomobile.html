// computer: keyboard and mouse, in the hunt and in the menus
const L = require('./lib.cjs'), ok = L.check('keys');
(async () => {
  const b = await L.launch(), p = await L.open(b, { w: 720, h: 450, touch: false, page: 'test/dev.html', save: { v: 2, money: 500, day: 6, rep: 3000, tut: true, cars: ['pickup', 'anvil'], car: 'anvil', up: { probe: 1, tele: 1 }, stats: { hunts: 5 }, set: { quality: '0' } } });
  const k = p.keyboard, ev = (f, a) => p.evaluate(f, a), wait = t => p.waitForTimeout(t), till = (f, a) => L.until(p, f, a), st = () => ev(() => ({ mode: storm.mode, v: storm.P.v, st: storm.I.st, pst: storm.P.st, h: storm.P.h, film: storm.hunt && storm.hunt.film, probes: storm.hunt && storm.hunt.probes, anchor: storm.I.anchor, mm: dev('mm'), vy: dev('vy'), look: dev('look'), paused: dev('paused'), view: storm.save.set.view, t: storm.hunt && storm.hunt.t }));
  const sheetIs = n => till(n => dev('sheetOpen') && dev('sheetName') === n, n), modeIs = m => till(m => storm.mode === m, m);
  /* menus with the keyboard */
  await p.locator('#go').focus(); await k.press('Enter'); ok('Enter on the main button opens the forecast', await sheetIs('forecast')); await k.press('Escape'); ok('Escape closes it', await till(() => document.getElementById('sheet').hidden && !document.getElementById('menu').hidden));
  await p.locator('#bset').focus(); await k.press('Enter'); await sheetIs('settings'); await p.locator('[data-k=units][data-v=imperial]').focus(); await k.press('Enter'); ok('a setting changes and the button keeps the focus', await till(() => storm.save.set.units === 'imperial' && document.activeElement.dataset.v === 'imperial')); await k.press('Escape'); await till(() => !dev('sheetOpen'));
  await wait(650); await k.press('Enter'); ok('Enter alone presses the main button', await sheetIs('forecast')); await wait(650); await k.press('Enter'); ok('and starts the first storm', await modeIs('drive')); await ev(() => storm.menu());
  await p.locator('#go').click(); await sheetIs('forecast'); await p.locator('.card').first().click(); ok('a card starts the hunt', await modeIs('drive')); await wait(300);
  /* driving */
  await k.down('w'); ok('W drives', await till(() => storm.P.v > 3)); const h0 = (await st()).h; await k.down('a'); ok('A steers left while W is held', await till(h => storm.P.st < -.5 && storm.P.h > h + .02, h0)); await k.up('a'); await k.up('w'); await k.down('ArrowRight'); ok('arrow right steers right', await till(() => storm.P.st > .4)); await k.up('ArrowRight');
  await k.down('s'); ok('S brakes and then reverses', await till(() => storm.P.v < -.5)); await k.up('s');
  await ev(() => { storm.P.vx = storm.P.vz = storm.P.v = 0; }); await wait(200); await k.press('f'); ok('F drops the anchors', await till(() => storm.I.anchor)); await k.press('f'); ok('F lifts them', await till(() => !storm.I.anchor));
  await k.press('v'); ok('V changes the view', await till(() => storm.save.set.view === 'hood')); await k.press('v'); await till(() => storm.save.set.view === 'chase');
  await p.mouse.move(360, 170); await p.mouse.down(); await p.mouse.move(510, 170, { steps: 4 }); ok('dragging the mouse looks around', await till(() => Math.abs(dev('look')) > .4)); await p.mouse.up();
  await ev(() => { for (let i = 0; i < 1100; i++) { storm.P.hp = 100; storm.P.vx = storm.P.vz = 0; storm.step(1 / 30); } }); let a = await st(); await k.press('q'); ok('Q drops a probe', await till(n => storm.hunt.probes === n - 1, a.probes));
  /* the camera */
  await k.press('c'); ok('C raises the camera', await modeIs('vf')); a = await st(); await k.press('ArrowRight'); ok('arrows aim', await till(v => dev('vy') !== v, a.vy)); const m = (await st()).mm; await p.mouse.move(360, 220); await p.mouse.wheel(0, -600); ok('the wheel zooms in', await till(m => dev('mm') > m * 1.5, m), `${m.toFixed(0)} to ${(await st()).mm.toFixed(0)} mm`);
  a = await st(); await k.press('Space'); ok('Space takes the photo', await till(n => storm.hunt.film === n - 1, a.film)); await k.press('Escape'); ok('Escape lowers the camera', await modeIs('drive'));
  await k.press('p'); await sheetIs('pause'); a = await st(); await wait(500); ok('P pauses', a.paused && (await st()).t === a.t); await k.press('Escape'); ok('Escape goes on', await till(t => !dev('paused') && storm.hunt.t > t, a.t));
  await ev(() => window.dispatchEvent(new Event('blur'))); ok('losing focus releases the controls', await ev(() => !storm.I.gas && !Object.keys(storm.I.key).length));
  ok('no errors, no requests', !p.errors.length && !p.requests.length, p.errors.slice(0, 2).join(' | ')); ok.end(); await b.close();
})().catch(e => { console.log('FAIL  keys:', e.message.slice(0, 500)); process.exit(1); });
