/* ==================== 14 two more regions: desert and coast ==================== */
REGIONS.desert = {
  name: 'Red Mesa', hill: 1.15, ditch: .35, coast: 0, skyline: 1, dirt: '#a4623f', dust: '#a8714e', fog: 880, wet: .12, poles: 1,
  fields: [
    { w: 30, a: '#b8794f', b: '#a2623e', row: .12, con: .25, tip: '#b9a468', root: '#8d7146', h: .34, cover: .34 },
    { w: 24, a: '#ad6d47', b: '#96583a', row: .1, con: .3, tip: '#8f9070', root: '#6c6a4c', h: .30, cover: .42 },
    { w: 16, a: '#c48a5c', b: '#b0744a', row: .1, con: .3, tip: '#c7b06c', root: '#977a48', h: .42, cover: .5 },
    { w: 14, a: '#a35f40', b: '#8a4d34', row: .1, con: .35, tip: '#a35f40', root: '#8a4d34', h: 0, cover: 0 },
    { w: 10, a: '#bd9a62', b: '#a98350', row: .12, con: .3, tip: '#d0bd7a', root: '#a08a50', h: .5, cover: .72 },
    { w: 6, a: '#c9a37a', b: '#b98d62', row: .1, con: .2, tip: '#c9a37a', root: '#b98d62', h: 0, cover: 0 },
    { w: 0, a: '#b8794f', b: '#a2623e', row: .1, con: .3 },
    { w: 0, a: '#a9805a', b: '#8f6a48', row: .3, con: .3, tip: '#b7a566', root: '#7f6b40', h: .32, cover: .42 }],
  gen(g) {
    const { add, r, p, U0, V0, su, sv, uc, vc, cx, cz, F } = g;
    if (isTown(g, .10)) return town(g, { big: 'watertower', home: 'adobe', home2: 'trailer', tree: 'cactus', name: 1 });
    const q = r(), C = [U0 + 100, V0 + 100]; let open = true;
    if (q < .16 && !(cx === 0 && cz === 0) && !(cx === -1 && cz === 0)) { add('mesa', C[0] + (r() - .5) * 24, C[1] + (r() - .5) * 24, r() * 6, .82 + r() * .3); open = false; for (let i = 0; i < 6; i++) { const a = r() * TAU; add('rock', C[0] + cos(a) * 82, C[1] + sin(a) * 82, r() * 6, 1 + r() * 1.6); } }
    else if (q < .27) for (let i = 0, n = 1 + r() * 2.4 | 0; i < n; i++) { const u = U0 + p(48), v = V0 + p(48); add('spire', u, v, r() * 6, .6 + r() * .6); for (let k = 0; k < 4; k++) add('rock', u + (r() - .5) * 44, v + (r() - .5) * 44, r() * 6, .7 + r() * 1.4); }
    else if (q < .42) { const n = 2 + r() * 3 | 0; for (let i = 0; i < n; i++) add('pump', U0 + 48 + (i % 2) * 74 + r() * 12, V0 + 52 + (i / 2 | 0) * 72 + r() * 12, r() * 6); add('tank', uc + su * 34, vc + sv * 60); add('tank', uc + su * 42, vc + sv * 62); }
    else if (q < .56) { const bv = vc + sv * (60 + r() * 60), f = g.face('u', su); add(r() < .5 ? 'adobe' : 'trailer', uc + su * 34, bv, f, 1, { farm: 1 }); add('mailbox', uc + su * 7.8, bv, f); if (r() < .6) add('windmill', uc + su * 56, bv + 16); if (r() < .5) add('tank', uc + su * 52, bv - 16, 0, .6); for (let i = 0; i < 3; i++) add('cactus', uc + su * (22 + r() * 44), bv + (r() - .5) * 60, r() * 6, .7 + r() * .6); }
    else if (q < .60) add(r() < .5 ? 'gas' : 'diner', uc + su * 24, vc + sv * 60, g.face('u', su));
    if (F === 4 && open) for (let i = 0, n = 2 + r() * 4 | 0, u = U0 + p(50), v = V0 + p(50); i < n; i++) add('cow', u + (r() - .5) * 40, v + (r() - .5) * 40, r() * 6, .9 + r() * .2);
    const n = open ? 1 : .35;
    for (let i = 0; i < 9 * n; i++) add('cactus', U0 + p(16), V0 + p(16), r() * 6, .55 + r() * .8);
    for (let i = 0; i < 13 * n; i++) add('sage', U0 + p(14), V0 + p(14), r() * 6, .7 + r() * 1.1);
    for (let i = 0; i < 6 * n; i++) add('rock', U0 + p(20), V0 + p(20), r() * 6, .4 + r() * .9);
    if (r() < .5) add('dead', U0 + p(24), V0 + p(24), r() * 6, .6 + r() * .4);
  }
};
REGIONS.coast = {
  name: 'Gulf Coast', hill: .4, ditch: 0, coast: 1, skyline: 0, dirt: '#c0a67c', dust: '#a99c82', fog: 760, wet: .5, poles: 1, sand: 6,
  fields: [
    { w: 30, a: '#7f8f4c', b: '#6d7a42', row: .3, con: .3, tip: '#93a052', root: '#55662f', h: .34, cover: .85 },
    { w: 20, a: '#8a8a52', b: '#5d6238', row: .5, con: .4, tip: '#a8a05c', root: '#5a6034', h: 1.15, cover: .8, head: '#8a5a34', hs: .06 },
    { w: 14, a: '#b8a273', b: '#a58d60', row: .2, con: .25, tip: '#b9b06c', root: '#8a8450', h: .5, cover: .45 },
    { w: 20, a: '#728a45', b: '#5f7539', row: .3, con: .3, tip: '#8aa24e', root: '#4d6230', h: .24, cover: .9 },
    { w: 10, a: '#5f7f38', b: '#4a4026', row: 1.7, con: .7, tip: '#6d8f3e', root: '#3a4f22', h: 1.0, cover: .7 },
    { w: 6, a: '#9a9458', b: '#847d48', row: .3, con: .3, tip: '#b0a860', root: '#7d7844', h: .3, cover: .7 },
    { w: 0, a: '#d3bd92', b: '#c2a87c', row: .25, con: .25, tip: '#a9a765', root: '#8f8a55', h: .42, cover: .16 },
    { w: 0, a: '#a99a68', b: '#8b8250', row: .3, con: .3, tip: '#9aa055', root: '#5f6a36', h: .36, cover: .7 }],
  gen(g) {
    const { add, r, p, F, U0, V0, su, sv, uc, vc, cx, cz } = g;
    if (cx < -1) return;
    if (cx === -1) {                                                   /* the beach and the sea; the shore road is at u = 0 */
      const quiet = cz === 0 || cz === -1;
      if (!quiet && g.h(cz, 77) < .12) { add('lighthouse', -34, V0 + 100, 0, 1, { free: 1 }); for (let i = 0; i < 7; i++) add('rock', -38 - r() * 12, V0 + 80 + r() * 40, r() * 6, .7 + r()); }
      else for (let i = 0; i < 5; i++) if (r() < (quiet ? .35 : .6)) add('stilt', -25 - r() * 2, V0 + 24 + i * 37 + r() * 6, Math.PI / 2 * -1, 1, i === 2 ? { farm: 1 } : undefined);
      for (let i = 0; i < 6; i++) if (r() < .7) add('umbrella', -36 - r() * 7, V0 + r() * 200, r() * 6, .9 + r() * .2);
      for (let i = 0; i < 6; i++) add('palm', -13.5 - r() * 4, V0 + 14 + i * 32 + r() * 16, r() * 6, .75 + r() * .45);
      for (let i = 0; i < 3; i++) if (r() < .5) add('boat', -84 - r() * 90, V0 + r() * 200, r() * 6, .9 + r() * .5);
      return;
    }
    if (isTown(g, .16)) return town(g, { big: 'watertower', home: 'stilt', home2: 'ranch', tree: 'palm', name: 2 });
    const q = r();
    if (q < .20) { const bv = vc + sv * (60 + r() * 70), f = g.face('u', su); add(r() < .5 ? 'ranch' : 'stilt', uc + su * 34, bv, f, 1, { farm: 1 }); add('mailbox', uc + su * 7.8, bv, f); for (let i = 0; i < 6; i++) add(r() < .6 ? 'palm' : 'oak', uc + su * (22 + r() * 50), bv + (r() - .5) * 70, r() * 6, .7 + r() * .5); }
    else if (q < .36) { const u = U0 + p(60), v = V0 + p(60); for (let i = 0; i < 13; i++) add(r() < .5 ? 'oak' : 'palm', u + (r() - .5) * 80, v + (r() - .5) * 80, r() * 6, .7 + r() * .6); }
    else if (q < .44) for (let i = 0; i < 2; i++) add('turbine', U0 + 50 + i * 95, V0 + p(50), -.6, .85 + r() * .15, { free: 1 });
    if (F === 3) { const u = U0 + p(50), v = V0 + p(50); for (let i = 0, n = 3 + r() * 4 | 0; i < n; i++) add('cow', u + (r() - .5) * 46, v + (r() - .5) * 46, r() * 6, .9 + r() * .2); for (let i = 0; i < 17; i++) add('rail', uc + su * 18, V0 + 22 + i * 10, 0); }
    for (let i = 0; i < 6; i++) if (r() < .75) add('palm', uc + su * (13 + r() * 3), V0 + 16 + i * 31 + r() * 14, r() * 6, .75 + r() * .45);
    for (let i = 0; i < 3; i++) add(r() < .7 ? 'palm' : 'oak', U0 + p(22), V0 + p(22), r() * 6, .7 + r() * .6);
    for (let i = 0; i < 6; i++) add('bush', U0 + p(), V0 + p(), r() * 6, .6 + r() * .8);
  }
};
