// looks for overlaps, cut off text, small text and small buttons on every screen, with the longest contents: node test/layout.cjs
const L = require('./lib.cjs'), ok = L.check('layout');
/* width, height, then the notch: top, bottom, sides. The lower ones are phones inside an app or a browser with its own bars */
const SIZES = [[320, 480], [320, 568], [344, 780], [360, 560], [360, 640], [375, 600], [390, 664], [390, 844, 47, 34], [412, 700], [430, 932, 59, 34], [540, 640], [600, 960], [768, 1024], [568, 320], [640, 300], [640, 360], [667, 375], [740, 340], [780, 340, 0, 21, 47], [844, 390, 0, 21, 47], [932, 430, 0, 21, 59], [1024, 480], [1024, 768], [1280, 600], [1280, 720], [1920, 1080]];
/* runs in the page: measures everything that can be seen */
const measure = () => {
  const out = [], W = innerWidth, H = innerHeight, $ = id => document.getElementById(id), sheet = !$('sheet').hidden, roots = sheet ? [$('sheet')] : ['menu', 'hud', 'vf', 'over'].map($).filter(e => !e.hidden), print = $('print').classList.contains('in');
  const vis = e => { for (let q = e; q && q.nodeType === 1; q = q.parentElement) { const s = getComputedStyle(q); if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity < .05) return false; if (s.overflow === 'hidden' && q !== e && e.getBoundingClientRect().bottom > q.getBoundingClientRect().bottom + 1) return false; } return true; };
  const name = e => (e.id ? '#' + e.id : e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(' ')[0] : e.tagName.toLowerCase()) + ' "' + e.textContent.trim().slice(0, 22) + '"';
  const box = [], text = [], add = (e, k) => { const R = [...e.getClientRects()].filter(r => r.width > 1 && r.height > 1); if (R.length) box.push([e, R, k]); };
  for (const r of roots) {
    for (const e of r.querySelectorAll('button,input,#tip,.toast,#say p,#ring,#stick,#est,#chips>span,#zoomw,#ef,#hpb,#cash,#frames,#spd,#vef,#vd')) if (vis(e)) add(e, e.tagName);
    const w = document.createTreeWalker(r, NodeFilter.SHOW_TEXT); while (w.nextNode()) { const n = w.currentNode, e = n.parentElement; if (!n.data.trim() || !vis(e)) continue; const g = document.createRange(); g.selectNodeContents(n); const R = [...g.getClientRects()].filter(q => q.width > 1 && q.height > 1); if (!R.length) continue; const f = parseFloat(getComputedStyle(e).fontSize); if (f < 13) out.push(`text of ${f}px: ${name(e)}`); text.push([n, R.map(q => ({ left: q.left, right: q.right, top: q.top + q.height * .2, bottom: q.bottom - q.height * .2 })), 'text']); }
  }
  if (print) { box.length = text.length = 0; for (const e of [$('print'), $('shut'), $('vx'), ...document.querySelectorAll('.toast')]) if (vis(e)) add(e, e.tagName); }   // a new photo flies in: only its price matters
  const nested = (a, b) => (a.contains && a.contains(b)) || (b.contains && b.contains(a)), hit = (A, B, m) => A.some(a => B.some(b => Math.min(a.right, b.right) - Math.max(a.left, b.left) > m && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > m)), who = x => x.nodeType === 3 ? name(x.parentElement) : name(x), all = [...box, ...text];
  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) if (!nested(all[i][0], all[j][0]) && !(all[i][0].nodeType === 3 && all[j][0].nodeType === 3 && all[i][0].parentElement === all[j][0].parentElement) && hit(all[i][1], all[j][1], 2)) out.push(`${who(all[i][0])} on ${who(all[j][0])}`);
  for (const [e, R] of all) for (const r of R) if (r.left < -1 || r.right > W + 1 || (!sheet && (r.top < -1 || r.bottom > H + 1))) { out.push(`outside the screen: ${who(e)}`); break; }
  for (const [e, R] of box) if (e.tagName === 'BUTTON') { const r = R[0]; if (r.width < 43.5 || r.height < 43.5) out.push(`small button ${r.width | 0}×${r.height | 0}: ${name(e)}`); if (e.scrollWidth > e.clientWidth + 1) out.push(`text too long: ${name(e)}`); }
  if (sheet && $('sheet').scrollWidth > $('sheet').clientWidth + 1) out.push('the sheet scrolls sideways'); return [...new Set(out)];
};
(async () => {
  const b = await L.launch(), jobs = SIZES.slice(); let n = 0;
  const worker = async i => {
    const p = await L.open(b, { w: 390, h: 760, tag: 'layout' + i, page: 'test/dev.html', save: { v: 2, money: 88888, day: 28, rep: 5200, best: 12345, tut: true, stats: { hunts: 27, photos: 211, earned: 64000, km: 512, flights: 3, warned: 12, probes: 9, wrecks: 4, maxEf: 5 }, cars: ['pickup', 'van', 'buggy', 'anvil'], car: 'anvil', up: { engine: 1, armor: 2, radar: 3, tires: 0, film: 3, probe: 3, tele: 1, wide: 1 }, gear: { kit: 3, helmet: 1, light: 1, rocket: 3, drone: 2, balloon: 2, tripod: 1, mast: 2 }, set: { quality: '0' } } });
    await p.addStyleTag({ content: '*{transition:none!important;animation:none!important}' }); await p.evaluate(m => { dev('draw = () => {}'); window.measure = eval('(' + m + ')'); }, measure.toString());
    while (jobs.length) {
      const [w, h, t = 0, bo = 0, side = 0] = jobs.shift(); await p.setViewportSize({ width: w, height: h }); await p.evaluate(([t, b, s]) => { const e = document.documentElement.style; e.setProperty('--t', t + 'px'); e.setProperty('--b', b + 'px'); e.setProperty('--l', s + 'px'); e.setProperty('--r', s + 'px'); dispatchEvent(new Event('resize')); }, [t, bo, side]); await p.waitForTimeout(350);
      const bad = await p.evaluate(() => {
        const out = [], see = k => { for (const m of measure()) out.push(k + ': ' + m); }, long = (o, f) => Object.keys(o).sort((a, b) => f(b).length - f(a).length), S = storm.save.set;
        const lines = dev('Object.values(LINES).flatMap(q => q.L)').sort((a, b) => b.length - a.length), jobs = long(dev('JOBS'), k => dev(`JOBS.${k}.t()`)).slice(0, 3), award = dev('Object.values(AWARDS).map(a => a[0])').sort((a, b) => b.length - a.length)[0], tips = Object.values(dev('tut.T')).map(t => t[0]).sort((a, b) => b.length - a.length);
        S.units = 'imperial'; storm.menu(); see('menu');
        for (const lefty of [false, true]) for (const steer of ['slider', 'buttons']) {
          S.lefty = lefty; S.steer = steer; const v = `${lefty ? 'left-handed ' : ''}${steer === 'buttons' ? 'buttons ' : ''}`; storm.play(storm.forecast()[0]); const H = storm.hunt; H.jobs = jobs.map(k => ({ k, b: 190, done: false, p: 0 })); H.earn = 12345; H.film = 24; storm.P.hp = 60;
          const talk = t => { dev(`say(${JSON.stringify(t)}, 3)`); }, toasts = () => { document.getElementById('toasts').textContent = ''; dev(`toast(${JSON.stringify('Award: ' + award)}, 'award')`); dev("toast('Family safe in the cellar +$150', 'good')"); }, tip = t => { const e = document.getElementById('tip'); e.hidden = false; e.textContent = t; };
          dev('jobsOpen = true; hudJobs(); hudNums(); hudProbes(); hudMode(); hud(.001)'); talk(lines[0]); toasts(); see(v + 'driving, contracts open');
          dev('jobsOpen = false; hudJobs()'); toasts(); tip(tips[0]); talk(lines[0]); see(v + 'driving, hint'); document.getElementById('tip').hidden = true;
          const { P, tor } = storm; tor.t = 100; tor.born = 10; tor.g = 1; tor.life = 1e4; P.x = tor.x + 200; P.z = tor.z; dev('jobsOpen = false; hudJobs()'); storm.vfOn(); H.jobs[0].k = 'live'; dev("hudHints({ vis: true }, { v: 1234, tags: ['Touchdown', 'Composition', 'Fills the frame', 'Debris', 'Lightning', 'Rainbow'] }); hud(.001)"); toasts(); talk(lines[0]); see(v + 'camera, talking'); dev('hush()'); tip(tips[0]); toasts(); see(v + 'camera, hint'); document.getElementById('tip').hidden = true; document.getElementById('toasts').textContent = ''; H.film = 9; H.jobs = ['touch', 'near', 'bolt'].map(k => ({ k, b: 95, done: false, p: 0 })); storm.save.ach = {}; storm.P.x = tor.x + 160; storm.step(1 / 60); storm.look(); storm.cam(); storm.shoot(); dev('hush()'); if (!H.shots.length) out.push('no photo'); see(v + 'new photo'); document.getElementById('print').classList.remove('in'); storm.vfOff(); document.getElementById('tip').hidden = true;
        }
        for (const lefty of [false, true]) {
          S.lefty = lefty; const v = lefty ? 'left-handed ' : ''; storm.play(storm.forecast()[0]); const H = storm.hunt; H.jobs = jobs.map(k => ({ k, b: 190, done: false, p: 0 })); H.earn = 12345; H.film = 24; const say = t => dev(`say(${JSON.stringify(t)}, 3)`), tip = t => { const e = document.getElementById('tip'); e.hidden = !t; e.textContent = t; dev('layoutNotes()'); }, tl = Object.values(dev('tips.T')).map(t => t()[0]).sort((a, b) => b.length - a.length)[0];
          storm.getOut(); if (storm.mode !== 'walk') out.push('could not get out'); dev("deed = { label: 'Clear the door', go() {} }; deedT = 9; hudUse(); hud(.001); jobsOpen = false; hudJobs()"); say(lines[0]); dev("toast('Hailstone, 6.4 cm +$150', 'good')"); see(v + 'on foot'); tip(tl); see(v + 'on foot, hint'); tip('');
          storm.hunt.sel = 'drone'; storm.gear(); if (storm.mode !== 'drone') out.push('no drone'); dev('hud(.001)'); say(lines[0]); see(v + 'drone'); tip(tl); see(v + 'drone, hint'); tip(''); dev('droneOff(); dr.out = dr.back = false'); storm.getIn();
        }
        S.lefty = false; S.steer = 'slider'; dev('hudMode()'); dev('pauseOn()'); see('pause'); storm.act('help'); see('help'); storm.act('settings'); see('settings'); storm.act('back'); storm.act('cont');
        const film = () => { storm.vfOn(); for (let i = 0; i < 4; i++) { storm.look(); storm.cam(); storm.shoot(); } storm.vfOff(); document.getElementById('print').classList.remove('in'); }; film(); storm.end('hp'); dev('openResults()'); see('results'); storm.menu(); storm.act('forecast'); see('forecast'); storm.act('garage'); see('garage, upgrades'); for (const t of ['gear', 'cars', 'paint']) { storm.act('tab', { v: t }); see('garage, ' + t); }
        storm.menu(); dev('openAlbum()'); see('album'); for (const e of [...document.querySelectorAll('#sh [data-a=tab]')].map(e => e.dataset.v)) { storm.act('tab', { v: e }); see('album, ' + e); } storm.menu(); storm.save.day = 28; return out;
      });
      n++; const L2 = [...new Set(bad)]; ok(`${w}×${h}${t || side ? ' with a notch' : ''}`, !L2.length, L2.length ? L2.length + ' problems\n        ' + L2.slice(0, +process.env.MAX || 12).join('\n        ') : '');
    }
    ok('no errors', !p.errors.length, p.errors.slice(0, 2).join(' | '));
  };
  await Promise.all([0, 1, 2].map(worker)); ok.end(); await b.close();
})().catch(e => { console.log('FAIL  layout:', e.message.slice(0, 700)); process.exit(1); });
