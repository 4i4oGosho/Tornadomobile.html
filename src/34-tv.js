/* ==================== 34 television: seven channels, all of them drawn on the spot ==================== */
const tvOn = () => tv.on && mode === 'home';
const tv = (() => {
  let cv = null, x = null, tex_ = null, t = 0, hop = 0, acc = 0, ch = 0, talkT = 0, flick = 0, offerT = 0, slide = -1, slideIm = null; const seen = new Set(), W_ = 320, H_ = 180;
  const F = (w, s) => { x.font = `${w} ${s}px Overpass, "Arial Narrow", sans-serif`; };
  const txt = (s, a, b, size, col = '#fff', w = 700, al = 'left', max = 0) => { F(w, size); if (max) { const m = x.measureText(s).width; if (m > max) F(w, size * max / m); } x.fillStyle = col; x.textAlign = al; x.fillText(s, a, b); };
  const wrap = (s, a, b, max, size, col, w = 600, lh = size * 1.18, lim = 4) => { F(w, size); x.fillStyle = col; x.textAlign = 'left'; let l = ''; for (const q of s.split(' ')) { const n = l ? l + ' ' + q : q; if (x.measureText(n).width > max && l) { if (--lim <= 0) { x.fillText(l + ' …', a, b); return b + lh; } x.fillText(l, a, b); b += lh; l = q; } else l = n; } if (l) { x.fillText(l, a, b); b += lh; } return b; };
  const box_ = (a, b, w, h, c) => { x.fillStyle = c; x.fillRect(a, b, w, h); }, oval = (a, b, rx, ry, c, r = 0) => { x.fillStyle = c; x.beginPath(); x.ellipse(a, b, rx, ry, r, 0, TAU); x.fill(); };
  const talk = (p, dt) => { if ((talkT -= dt) < 0) { talkT = R() < .1 ? .55 : .11 + R() * .08; snd.tv('talk', p); return true; } return false; }, mouth = () => talkT < .16 && sin(t * 26) > -.2 ? 1 : 0;
  const funnel = (a, b, h, w, col, ph = 0) => { x.fillStyle = col; x.beginPath(); for (let i = 0; i <= 12; i++) { const k = i / 12; x.lineTo(a + sin(k * 5 + t * 3 + ph) * w * .16 * k - w * (.08 + .92 * (1 - k) ** 1.6) / 2, b + h * k); } for (let i = 12; i >= 0; i--) { const k = i / 12; x.lineTo(a + sin(k * 5 + t * 3 + ph) * w * .16 * k + w * (.08 + .92 * (1 - k) ** 1.6) / 2, b + h * k); } x.fill(); };
  /* somebody behind a desk */
  const host = (a, b, s, jacket, hair, skin, tall) => { const m = mouth(), nod = sin(t * 2.1) * 1.2 * s; oval(a, b + 34 * s, 25 * s, 22 * s, jacket); box_(a - 4 * s, b + 13 * s, 8 * s, 22 * s, '#f4efe4'); x.fillStyle = '#c22a1c'; x.beginPath(); x.moveTo(a - 3 * s, b + 15 * s); x.lineTo(a + 3 * s, b + 15 * s); x.lineTo(a, b + 34 * s); x.fill(); oval(a, b + nod, 13 * s, 16 * s, skin); oval(a, b - 9 * s + nod, 14 * s, (tall ? 14 : 9) * s, hair); oval(a, b - 1 * s + nod, 12 * s, 10 * s, skin); const blink_ = t % 3.7 < .12; for (const q of [-1, 1]) oval(a + q * 5 * s, b - 1 * s + nod, 1.7 * s, (blink_ ? .4 : 2) * s, '#1b1a17'); oval(a, b + 8 * s + nod, 4 * s, (m ? 2.8 : .8) * s, '#7a2f2a'); };
  const cow = (a, b, s, dir, head_, spin = 0) => { x.save(); x.translate(a, b); x.rotate(spin); x.scale(dir * s, s); for (const q of [-13, -8, 8, 13]) box_(q - 1.8, 4, 3.6, 13, '#efe9dd'); oval(0, 0, 19, 10, '#f4efe4'); oval(-6, -3, 6, 4.5, '#2b2320'); oval(8, 2, 5, 4, '#2b2320'); x.strokeStyle = '#efe9dd'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(-18, -4); x.quadraticCurveTo(-26, 0, -23, 9); x.stroke(); x.translate(18, -7 + head_ * 15); x.rotate(head_ * .8); oval(3, 0, 8, 6, '#f4efe4'); oval(10, 2, 4, 4.5, '#dc9a94'); oval(-1, -6, 4, 2, '#2b2320', -.5); oval(4, -2, 1.2, 1.4, '#17130f'); x.restore(); };
  const logo = (s, a = 10, b = 20) => { F(900, 14); const w = x.measureText(s).width + 12; box_(a, b - 13, w, 18, '#0009'); txt(s, a + 6, b + 1, 14, '#fff', 900); };
  const ticker = (s, col, ink) => { box_(0, 158, W_, 22, col); F(700, 15); const w = x.measureText(s).width + 60, o = -(t * 38 % w); x.fillStyle = ink; x.textAlign = 'left'; for (let a = o; a < W_; a += w) x.fillText(s, a, 174); };

  /* ---------- channels: each draws a frame and returns the color it throws into the room ---------- */
  const CH = {
    weather: { n: 'Weather', fps: 12, draw(dt) {
      box_(0, 0, W_, H_, '#15405a'); x.fillStyle = '#1d5878'; for (let i = 0; i < 6; i++) x.fillRect(0, i * 30 + 10, W_, 1); const C = forecast().slice(0, 3); box_(104, 26, 208, 124, '#0b2738'); txt('Today’s storms', 114, 44, 16, '#ffd23a', 800);
      C.forEach((c, i) => { const y = 66 + i * 28, on = Math.floor(t / 4) % 3 === i; if (on) box_(108, y - 15, 200, 26, '#1c6a8a'); funnel(122, y - 11, 18, 14, on ? '#fff' : '#9fc4d4', i); txt(c.place, 138, y + 2, 15, '#fff', 800, 'left', 96); txt(c.i <= save.done ? 'over' : fmtClock(Math.round(c.h)), 302, y + 2, 15, '#ffd23a', 800, 'right'); });
      talk(118, dt); host(52, 74, 1.25, '#7a4a2a', '#b9b2a4', '#d8a078'); box_(0, 134, 100, 24, '#0b2738'); txt('Dale Gust', 50, 151, 15, '#fff', 800, 'center'); ticker('Wind: yes.  Chance of cows: 30%.  If your barn is reading this, please come home.  Umbrellas are not recommended.', '#ffd23a', '#1a1505'); logo('Downdraft Weather'); return [.35, .75, 1.05];
    } },
    news: { n: 'News', fps: 12, draw(dt) {
      const N = save.news; box_(0, 0, W_, H_, '#3a1414'); box_(0, 0, W_, 100, '#5a1c1a'); talk(200, dt); host(58, 66, 1.2, '#22304a', '#6b2f1a', '#f0c4a0', 1); box_(0, 112, W_, 46, '#f4efe4'); box_(0, 108, W_, 4, '#c22a1c');
      if (N) { box_(118, 22, 192, 84, '#1b1a17'); picture(album.find(p => p.p === N.p && p.d === N.d) || album[0], 120, 24, 188, 80, () => { box_(120, 24, 188, 80, '#5a6a68'); funnel(214, 24, 74, 70, '#26302f'); }); txt(N.h, 8, 130, 18, '#1b1a17', 900, 'left', 304); txt(`${N.p}, day ${N.d}. ${N.m ? 'Damage to wallet: none, +' + cash(N.m) : 'No comment from the photographer.'}`, 8, 150, 14, '#3a3a34', 600, 'left', 304); }
      else { box_(118, 22, 192, 84, '#1b1a17'); cow(210, 66, 1.5, 1, 0); txt('Quiet day, says cow', 8, 130, 18, '#1b1a17', 900); txt('More on this as it fails to develop.', 8, 150, 14, '#3a3a34', 600); }
      ticker(N ? N.s : 'A local photographer has been seen buying a truck. Tornadoes are said to be flattered.', '#c22a1c', '#fff'); logo('Channel 5 News'); return [1, .55, .45];
    } },
    shop: { n: 'Shopping', fps: 12, draw(dt) {
      const D = dealOf(); box_(0, 0, W_, H_, '#5b1f5a'); x.save(); x.translate(214, 78); x.rotate(t * .25); for (let i = 0; i < 12; i++) { x.rotate(TAU / 12); x.fillStyle = i % 2 ? '#8a2f7a' : '#c8429a'; x.beginPath(); x.moveTo(0, 0); x.lineTo(260, -34); x.lineTo(260, 34); x.fill(); } x.restore(); talk(255, dt); host(52, 80, 1.2, '#e2b52b', '#e8d08a', '#f0c4a0', 1); box_(110, 24, 204, 120, '#fff7e0');
      if (D && save.deal !== save.day) { txt(D.n, 212, 48, 21, '#5b1f5a', 900, 'center', 190); wrap(D.d, 120, 68, 186, 14.5, '#3a2a3a', 600, 17, 3); txt(cash(D.was), 170, 134, 18, '#8a7a86', 700, 'center'); box_(146, 127, 48, 2, '#c22a1c'); txt(cash(D.c), 252, 136, 28, '#c22a1c', 900, 'center'); if (offerT > 0) offerT -= dt; ticker(offerT > 0 ? `Offer ends in ${Math.ceil(offerT)}. Operators are standing. We took the chairs.` : 'The offer is over. It will be back, exactly the same, forever.', '#e2b52b', '#1a1505'); }
      else { txt(D ? 'Sold!' : 'Sold out', 212, 84, 36, '#c22a1c', 900, 'center'); txt(D ? 'New bargain tomorrow' : 'You own everything', 212, 110, 17, '#3a2a3a', 700, 'center'); ticker('Thank you for shopping. No refunds after Tuesday, and it is always after Tuesday.', '#e2b52b', '#1a1505'); }
      logo('Gust & Go Shopping'); return [1.1, .55, .9];
    } },
    cows: { n: 'Cow Channel', fps: 12, draw() {
      const g = x.createLinearGradient(0, 0, 0, 110); g.addColorStop(0, '#6fa6c4'); g.addColorStop(1, '#f0d9a4'); x.fillStyle = g; x.fillRect(0, 0, W_, 110); oval(250, 44, 14, 14, '#fff3cf'); oval(90 + t * 1.2 % 340 - 60, 34, 34, 8, '#ffffffb0'); oval(110 + t * 1.2 % 340 - 60, 28, 22, 8, '#ffffffb0'); box_(0, 104, W_, 80, '#6f8a3c'); box_(0, 118, W_, 66, '#61803a'); x.fillStyle = '#7a5a3a'; for (let i = 0; i < 9; i++) x.fillRect(i * 40 + 6, 88, 4, 24); x.fillRect(0, 94, W_, 2.5);
      const chew = .5 + .5 * smooth(-.2, .3, sin(t * .35)), up = 1 - chew * .9 + .06 * sin(t * 6); cow(150, 122, 1.75, 1, 1 - up); cow(52, 106, .9, -1, .9 + .08 * sin(t * 5)); const h = t % 26; if (h > 20) { const k = (h - 20) / 6; cow(300 - k * 60, 40 - k * 30, .55, -1, .2, k * 9); } for (let i = 0; i < 46; i++) { x.fillStyle = i % 2 ? '#7f9a44' : '#567233'; x.fillRect((i * 53) % W_, 134 + (i * 37) % 44, 2, 6 + i % 4); }
      box_(0, 158, W_, 22, '#0008'); txt(['Hour 14. Still a cow.', 'She has not blinked since noon.', 'Coming up next: the same cow.', 'Nothing has happened. Stay tuned.', 'Did you see that? Neither did she.'][Math.floor(t / 7) % 5], 160, 174, 15, '#fff', 700, 'center'); logo('Cow Channel, live'); if (R() < .003) snd.moo(); return [.7, .85, .55];
    } },
    movie: { n: 'Old Movie', fps: 12, draw() {
      const S = t % 34, j = (Math.floor(t * 12) * 7 % 3 - 1) * .6; box_(0, 0, W_, H_, '#0c0c0b'); const card = (a, b) => { x.strokeStyle = '#cfc9b8'; x.lineWidth = 1.5; x.strokeRect(18, 18, 284, 144); x.strokeRect(23, 23, 274, 134); txt(a, 160, b ? 84 : 98, 22, '#e6e0cf', 700, 'center', 250); if (b) txt(b, 160, 114, 22, '#e6e0cf', 700, 'center', 250); };
      const set = () => { box_(0, 0, W_, 120, '#b9b4a6'); oval(80, 30, 70, 14, '#8f8b80'); oval(230, 24, 90, 16, '#8f8b80'); box_(0, 120, W_, 60, '#6b685f'); }, man = (a, b, hat, run) => { x.strokeStyle = '#171715'; x.lineWidth = 4; const l = sin(t * 15) * 8 * run; x.beginPath(); x.moveTo(a, b + 14); x.lineTo(a - l, b + 32); x.moveTo(a, b + 14); x.lineTo(a + l, b + 32); x.moveTo(a - 9, b + 6 - l * .5); x.lineTo(a, b); x.lineTo(a + 9, b + 6 + l * .5); x.stroke(); oval(a, b + 5, 6, 11, '#171715'); oval(a, b - 11, 6, 7, '#ded8c8'); oval(a, b - 8, 3, 1.4, '#171715'); if (hat) { box_(a - 6, b - 26, 12, 10, '#171715'); box_(a - 9, b - 17, 18, 2.5, '#171715'); } };
      if (S < 4) card('The Man Who', 'Chased the Wind'); else if (S < 10) { set(); const k = (S - 4) / 6; funnel(60 + k * 220, 4, 118, 60, '#4b4942'); man(-10 + k * 250, 116, 1, 1); } else if (S < 13.5) card('“Madam, have you', 'seen a tornado?”'); else if (S < 19) { set(); box_(196, 62, 70, 60, '#d6d0c0'); x.fillStyle = '#4b4942'; x.beginPath(); x.moveTo(186, 64); x.lineTo(231, 36); x.lineTo(276, 64); x.fill(); box_(222, 88, 18, 34, '#3a3832'); man(150, 116, 1, 0); man(188, 116, 0, 0); funnel(290, 4, 118, 50, '#4b4942'); } else if (S < 22) card('“What tornado?”'); else if (S < 28) { set(); const k = (S - 22) / 6; funnel(231, 4, 118, 90, '#4b4942'); x.save(); x.translate(231 + sin(k * 14) * 50, 96 - k * 90); x.rotate(k * 9); box_(-30, -20, 60, 44, '#d6d0c0'); x.fillStyle = '#3a3832'; x.beginPath(); x.moveTo(-38, -18); x.lineTo(0, -44); x.lineTo(38, -18); x.fill(); x.restore(); man(100, 116, k < .5, 0); if (k > .5) box_(160 + k * 60, 60 - k * 40, 12, 10, '#171715'); } else card('The End', '(of the house)');
      x.fillStyle = '#e6e0cf'; for (let i = 0; i < 3; i++) if (R() < .5) x.fillRect(R() * W_, 0, .7, H_); x.fillStyle = `rgba(0,0,0,${(.06 + R() * .1).toFixed(3)})`; x.fillRect(0, 0, W_, H_); x.setTransform(2, 0, 0, 2, 0, j); if (S % 1.55 < dt12) snd.tv('blip', [262, 330, 392, 330][Math.floor(t) % 4]); return [.8, .78, .7];
    } },
    arcade: { n: 'Cow Catcher', fps: 30, draw(dt) { return arcade(dt); } },
    photos: { n: 'Your photos', fps: 6, draw() {
      box_(0, 0, W_, H_, '#0b1012'); const n = album.length; if (!n) { txt('No photos yet', 160, 84, 26, '#fff', 800, 'center'); txt('The tornadoes are waiting.', 160, 110, 16, '#aab6b2', 600, 'center'); return [.15, .2, .22]; } const i = Math.floor(t / 5) % n, p = album[i]; picture(p, 0, 0, W_, H_, () => {}, 1); box_(0, 156, W_, 24, '#000a'); txt(`${p.p || 'Somewhere'}, day ${p.d || 1}`, 10, 173, 15, '#fff', 700); txt(cash(p.v), 310, 173, 16, '#ffd23a', 800, 'right'); return [.7, .72, .75];
    } }
  }, dt12 = 1 / 12, LIST = Object.keys(CH);
  /* a photo from the album, loaded when it is first needed */
  function picture(p, a, b, w, h, none, fit) {
    const k = p ? album.indexOf(p) : -1; if (!p) { none(); return; } if (slide !== k || !slideIm || slideIm.$u !== p.u) { slide = k; slideIm = new Image(); slideIm.$u = p.u; slideIm.src = p.u; } const im = slideIm; if (!im.complete || !im.width) { none(); return; }
    if (fit) { const s = Math.min(w / im.width, h / im.height); x.drawImage(im, a + (w - im.width * s) / 2, b + (h - im.height * s) / 2, im.width * s, im.height * s); } else { const r = w / h, q = im.width / im.height, sw = q > r ? im.height * r : im.width, sh = q > r ? im.height : im.width / r; x.drawImage(im, (im.width - sw) / 2, (im.height - sh) * .7, sw, sh, a, b, w, h); }
  }
  /* one thing per day at a silly discount: furniture first, then gear */
  function dealOf() {
    const r = rngOf(save.day * 101 + 7), L = Object.keys(FURN).filter(k => !save.furn.includes(k) || dealOf.k === 'f' + k && save.deal === save.day).map(k => ['f', k, FURN[k][0], FURN[k][1], FURN[k][2]]); for (const k in SHOPG) { const c = SHOPG[k][2][save.gear[k]]; if (c !== undefined) L.push(['g', k, SHOPG[k][0], SHOPG[k][1], c]); } if (!L.length) return null; const q = L[r() * L.length | 0]; return { t: q[0], k: q[1], n: q[2], d: q[3], was: q[4], c: Math.round(q[4] * .7 / 10) * 10 };
  }
  function buyDeal() { const D = dealOf(); if (!D || save.deal === save.day) return; if (save.money < D.c) { say('You are short on money. The TV is not surprised.', 3, 'TV'); offerT = 0; return; } if (D.t === 'f') { if (!buyFurn(D.k, D.c)) return; } else { save.money -= D.c; save.gear[D.k]++; snd.buy(); buzz(20); hudNums(); } save.deal = save.day; store(); say(`${D.n}. Delivered before you hung up.`, 3, 'TV'); }

  /* ---------- the game: cows go up, and must come down ---------- */
  const G = { x: 160, v: 0, cows: [], n: 0, lives: 3, t: 0, next: 1, over: 0, best: 0, pop: [] };
  function restart() { Object.assign(G, { x: 160, v: 0, cows: [], n: 0, lives: 3, t: 0, next: .8, over: 0, pop: [] }); }
  function arcade(dt) {
    const play_ = room.sit && G.over <= 0; box_(0, 0, W_, H_, '#101a3a'); for (let i = 0; i < 30; i++) box_((i * 71) % W_, (i * 43) % 120, 1.4, 1.4, '#8fa0d8'); box_(0, 150, W_, 30, '#2f5a34'); box_(0, 150, W_, 3, '#5ad06a'); const tx = 160 + sin(G.t * .9) * 110 + sin(G.t * 2.3) * 20; funnel(tx, 0, 46, 60, '#8a90b0');
    if (room.sit) { G.t += dt; if (G.over > 0) { if ((G.over -= dt) <= 0) restart(); } } if (play_) {
      G.x = clamp(G.x + G.v * dt * 210, 20, 300); if ((G.next -= dt) < 0) { G.next = clamp(1.5 - G.n * .03, .55, 1.5) * (.8 + R() * .5); G.cows.push({ x: clamp(tx, 20, 300), y: 40, vx: (R() - .5) * 60, vy: -20, a: 0, s: (R() - .5) * 8, bird: R() < .12 }); }
      for (let i = G.cows.length - 1; i >= 0; i--) { const c = G.cows[i]; c.vy += dt * (46 + G.n * .8); c.x += c.vx * dt; c.y += c.vy * dt; c.a += c.s * dt; if (c.x < 12 || c.x > 308) c.vx *= -1; c.x = clamp(c.x, 12, 308); if (c.y > 134 && c.y < 148 && abs(c.x - G.x) < 27) { G.cows.splice(i, 1); G.n += c.bird ? 3 : 1; save.stats.catcher++; G.pop.push({ x: c.x, y: 126, t: .7, s: c.bird ? '+3' : '+1' }); snd.tv('blip', 520 + Math.min(G.n, 20) * 26); if (save.stats.catcher >= 25) award('catcher'); } else if (c.y > 154) { G.cows.splice(i, 1); if (!c.bird) { G.lives--; snd.tv('whistle', 420); if (G.lives <= 0) { G.over = 3.2; G.best = Math.max(G.best, G.n); store(); } } } }
    }
    for (const c of G.cows) c.bird ? (oval(c.x, c.y, 6, 5, '#ffd23a'), oval(c.x + 5, c.y - 3, 3, 3, '#ffd23a')) : cow(c.x, c.y, .55, 1, .2, c.a); box_(G.x - 25, 139, 50, 5, '#f4efe4'); box_(G.x - 19, 144, 38, 9, '#ff7a2b'); box_(G.x + 5, 137, 12, 8, '#ff7a2b'); for (const q of [-11, 11]) oval(G.x + q, 154, 4.5, 4.5, '#0b0d12'); for (let i = G.pop.length - 1; i >= 0; i--) { const p = G.pop[i]; if ((p.t -= dt) < 0) { G.pop.splice(i, 1); continue; } txt(p.s, p.x, p.y - (1 - p.t) * 20, 15, '#ffd23a', 900, 'center'); }
    txt(`Cows ${G.n}`, 10, 172, 16, '#fff', 800); txt('♥'.repeat(Math.max(0, G.lives)), 310, 172, 16, '#ff6a5a', 800, 'right'); if (G.over > 0) { box_(60, 54, 200, 62, '#000c'); txt('Game over', 160, 82, 26, '#fff', 900, 'center'); txt(`${G.n} ${G.n === 1 ? 'cow' : 'cows'} saved, best ${G.best}`, 160, 104, 16, '#ffd23a', 700, 'center'); } else if (G.t < 4) txt(touch ? 'Move with the stick' : 'Move with A and D', 160, 84, 18, '#fff', 800, 'center'); return [.4, .5, 1];
  }

  /* ---------- the set itself ---------- */
  const name = () => LIST[ch];
  function tune(n) { if (name() === 'arcade') store(); ch = (n + LIST.length) % LIST.length; hop = .32; t = 0; talkT = 0; offerT = 13; snd.tv('static'); seen.add(name()); if (name() === 'arcade') restart(); if (seen.size === LIST.length) award('couch'); deedT = 0; }
  const buying = () => { const D = name() === 'shop' && offerT > 0 && save.deal !== save.day ? dealOf() : null; return D; };
  const api = {
    on: false, get ch() { return name(); }, G,
    tex() { if (!tex_) { cv = document.createElement('canvas'); cv.width = 640; cv.height = 360; x = cv.getContext('2d'); tex_ = new T3.CanvasTexture(cv); tex_.generateMipmaps = false; tex_.minFilter = T3.LinearFilter; } return tex_; },
    toggle() { if (api.on) api.off(); else { api.on = true; snd.tv('click'); tune(ch); } },
    off(quiet) { if (!api.on) return; api.on = false; if (name() === 'arcade') store(); if (!quiet) snd.tv('click'); if (screenM) screenM.visible = false; RU.uTc.value.set(0, 0, 0); },
    label() { if (!api.on) return 'TV on'; const D = buying(); return D ? `Buy, ${cash(D.c)}` : 'Next channel'; },
    use() { if (!api.on) api.toggle(); else if (buying()) buyDeal(); else tune(ch + 1); },
    /* the stick: left and right change the channel, in the game they drive the truck. True when it was used */
    stick(mx, my) { if (!api.on) return false; if (name() === 'arcade') { G.v = mx; return abs(mx) > .2; } if (abs(mx) > .75) { if (!flick) { flick = 1; tune(ch + (mx > 0 ? 1 : -1)); } return true; } if (abs(mx) < .3) flick = 0; return false; },
    step(dt) {
      if (!api.on || !x) return; const C = CH[name()]; acc += dt; if (hop > 0) hop -= dt; if (acc < 1 / (hop > 0 ? 20 : C.fps)) return; const d = Math.min(acc, .2); acc = 0; t += d; x.setTransform(2, 0, 0, 2, 0, 0); let c;
      if (hop > 0) { for (let j = 0; j < 45; j++) for (let i = 0; i < 40; i++) { const g = R() * 200 | 0; x.fillStyle = `rgb(${g},${g},${g + 12})`; x.fillRect(i * 8, j * 4, 8, 4); } box_(200, 12, 112, 28, '#000b'); txt(`${ch + 1}  ${C.n}`, 306, 32, 16, '#7dff9a', 800, 'right', 100); c = [.7, .75, .85]; } else { x.globalAlpha = 1; c = C.draw(d); }
      const f = (1.9 + .25 * sin(time * 9) * sin(time * 3.1)); RU.uTc.value.set(c[0] * f, c[1] * f, c[2] * f); screenM.visible = true; tex_.needsUpdate = true;
    },
    tune, get list() { return LIST; }, deal: dealOf
  };
  return api;
})();
