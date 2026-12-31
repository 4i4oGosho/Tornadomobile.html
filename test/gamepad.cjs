// gamepad, in the hunt and in the menus
const L = require('./lib.cjs'), ok = L.check('gamepad');
(async () => {
  const b = await L.launch(), p = await L.open(b, { w: 720, h: 450, touch: false, page: 'test/dev.html', save: { v: 2, money: 500, day: 6, rep: 3000, tut: true, cars: ['pickup', 'anvil'], car: 'anvil', up: { probe: 1, tele: 1 }, stats: { hunts: 5 }, set: { quality: '0' } }, init: () => { window.pad = null; navigator.getGamepads = () => [window.pad]; } });
  const ev = (f, a) => p.evaluate(f, a), wait = t => p.waitForTimeout(t), till = (f, a) => L.until(p, f, a), st = () => ev(() => ({ mode: storm.mode, v: storm.P.v, st: storm.I.st, pst: storm.P.st, h: storm.P.h, film: storm.hunt && storm.hunt.film, probes: storm.hunt && storm.hunt.probes, anchor: storm.I.anchor, mm: dev('mm'), vy: dev('vy'), look: dev('look'), paused: dev('paused'), view: storm.save.set.view, t: storm.hunt && storm.hunt.t }));
  const sheetIs = n => till(n => dev('sheetOpen') && dev('sheetName') === n, n), modeIs = m => till(m => storm.mode === m, m);
  await ev(() => { storm.play(); for (let i = 0; i < 900; i++) { storm.P.hp = 100; storm.P.vx = storm.P.vz = 0; storm.step(1 / 30); } }); let a;
  const pad = (ax = [0, 0, 0, 0], on = {}) => p.evaluate(([ax, on]) => { window.pad = { connected: true, axes: ax, buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: !!on[i], value: +on[i] || 0 })) }; }, [ax, on]);
  const hit = async (i, f, a) => { await pad([0, 0, 0, 0], { [i]: 1 }); const r = await till(f, a); await pad(); await wait(250); return r; };
  const calm = () => ev(() => { storm.P.hp = 100; storm.P.vx = storm.P.vz = 0; storm.tor.x = storm.P.x + 420; storm.tor.z = storm.P.z; storm.tor.life = 1e6; }); await calm(); await pad([.9, 0, 0, 0], { 7: 1 }); ok('trigger and stick', await till(() => storm.P.v > 2 && storm.I.st > .5)); await pad(); ok('released', await till(() => storm.I.st === 0 && !storm.I.gas));
  await calm(); ok('A opens the camera', await hit(0, () => storm.mode === 'vf')); a = await st(); ok('A takes a photo', await hit(0, n => storm.hunt.film === n - 1, a.film)); ok('B lowers the camera', await hit(1, () => storm.mode === 'drive'));
  ok('Start pauses', await hit(9, () => dev('paused'))); ok('Start goes on', await hit(9, () => !dev('paused')));
  /* out of film: home and on to the next hunt without a mouse */
  await ev(() => { storm.film = 0; storm.hunt.earn = 90; storm.tor.x = storm.P.x + 600; }); await wait(1300); ok('out of film: the first press only asks', await hit(0, () => storm.mode === 'drive' && /Press again to head home/.test(document.getElementById('toasts').textContent))); ok('the second goes home', await hit(0, () => storm.mode === 'end')); ok('results', await sheetIs('results')); await wait(650);
  ok('A goes to the forecast', await hit(0, () => dev('sheetName') === 'forecast')); await wait(500); ok('the cross chooses a card', await hit(13, () => document.activeElement.matches('.card[data-i="0"]')) && await hit(13, () => document.activeElement.matches('.card[data-i="1"]')) && await hit(12, () => document.activeElement.matches('.card[data-i="0"]'))); ok('B goes back', await hit(1, () => !dev('sheetOpen') && storm.mode === 'menu'));
  await wait(400); await hit(0, () => dev('sheetName') === 'forecast'); await wait(500); ok('A starts the storm', await hit(0, () => storm.mode === 'drive'));
  ok('no errors, no requests', !p.errors.length && !p.requests.length, p.errors.slice(0, 2).join(' | ')); ok.end(); await b.close();
})().catch(e => { console.log('FAIL  gamepad:', e.message.slice(0, 500)); process.exit(1); });
