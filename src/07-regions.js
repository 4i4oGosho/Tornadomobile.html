/* ==================== 07 regions, light moods ==================== */
/* Light. All numbers are linear light, before the film curve in tone(). */
const MOODS = {
  golden: { name: 'Golden hour', sun: [-.82, .16, .54], sunC: [2.35, 1.36, .66], ambU: [.20, .265, .295], ambD: [.10, .088, .066], hzC: [.075, .125, .13], hzW: [1.30, .62, .21], zen: [.40, .45, .38], cloA: [.016, .026, .031], cloB: [.135, .175, .172], core: [.036, .055, .062], exp: 1.05, night: 0, lamps: .35 },
  teal:   { name: 'Green sky',   sun: [-.60, .24, .76], sunC: [1.35, 1.42, .88], ambU: [.20, .31, .29], ambD: [.09, .11, .08], hzC: [.080, .165, .150], hzW: [.62, .86, .52], zen: [.38, .55, .47], cloA: [.013, .034, .033], cloB: [.105, .205, .180], core: [.026, .068, .062], exp: 1.05, night: 0, lamps: .3 },
  violet: { name: 'Dusk',        sun: [.78, .085, .62], sunC: [1.9, .62, .42], ambU: [.17, .165, .25], ambD: [.075, .06, .075], hzC: [.075, .075, .130], hzW: [1.05, .36, .27], zen: [.24, .21, .38], cloA: [.016, .017, .030], cloB: [.115, .110, .170], core: [.032, .034, .056], exp: 1.12, night: .35, lamps: .8 },
  night:  { name: 'Night',       sun: [.45, .42, .79], sunC: [.075, .095, .15], ambU: [.030, .038, .060], ambD: [.012, .014, .020], hzC: [.010, .015, .026], hzW: [.034, .040, .060], zen: [.012, .018, .034], cloA: [.0025, .0035, .006], cloB: [.016, .021, .033], core: [.006, .009, .014], exp: 1.35, night: 1, lamps: 1 },
  dust:   { name: 'Dust haze',   sun: [-.70, .30, .65], sunC: [2.5, 1.45, .70], ambU: [.30, .27, .24], ambD: [.17, .11, .07], hzC: [.23, .165, .115], hzW: [1.20, .70, .33], zen: [.50, .44, .36], cloA: [.040, .034, .032], cloB: [.24, .205, .175], core: [.085, .070, .058], exp: .98, night: 0, lamps: .3 },
  sea:    { name: 'Sea light',   sun: [.80, .20, .57], sunC: [2.1, 1.45, .85], ambU: [.24, .32, .36], ambD: [.12, .13, .12], hzC: [.115, .180, .205], hzW: [1.05, .74, .44], zen: [.34, .47, .52], cloA: [.020, .032, .040], cloB: [.160, .210, .225], core: [.050, .074, .084], exp: 1.02, night: 0, lamps: .3 }
};
/* real storms are greyer than paintings of them */
for (const k in MOODS) for (const c of ['sunC', 'hzC', 'hzW', 'cloA', 'cloB', 'core', 'zen', 'ambU', 'ambD']) { const a = MOODS[k][c], l = a[0] * .26 + a[1] * .64 + a[2] * .10, s = c === 'sunC' || c === 'hzW' ? .26 : k === 'teal' || k === 'violet' ? .42 : .30; for (let i = 0; i < 3; i++) a[i] = lerp(a[i], l, s); }
let moodKey = 'golden';
function applyMood(k) {
  const m = MOODS[moodKey = k];
  const s = (u, a) => U[u].value.set(...a);
  U.uSunD.value.set(...m.sun).normalize(); const l = hyp(m.sun[0], m.sun[2]); U.uSunH.value.set(m.sun[0] / l, m.sun[2] / l);
  s('uSunC', m.sunC); s('uAmbU', m.ambU); s('uAmbD', m.ambD); s('uHzC', m.hzC); s('uHzW', m.hzW); s('uZen', m.zen); s('uCloA', m.cloA); s('uCloB', m.cloB); s('uCoreC', m.core);
  U.uExp.value = m.exp; U.uNight.value = m.night; U.uFair.value = 0;
}
/* Fields. w: how common; a, b: ground colours; row: row spacing; tip, root: crop colours; h: height; cover: density;
   head, hs: ear or flower. Index 7 is always the weeds on verges. */
const REGIONS = {
  prairie: {
    name: 'The Prairie', hill: 1, ditch: 1, coast: 0, skyline: 0, dirt: '#8a6f4c', dust: '#94805f', fog: 660, wet: .35,
    fields: [
      { w: 34, a: '#c79a45', b: '#8c6a34', row: 2.2, con: .55, tip: '#c79a48', root: '#7d5c28', h: .86, cover: 1, head: '#d9ae5c', hs: .062 },
      { w: 19, a: '#5f7f38', b: '#4a3b26', row: 1.6, con: .75, tip: '#64863a', root: '#34491f', h: 1.4, cover: .8, head: '#a8924e', hs: .055 },
      { w: 11, a: '#6d5138', b: '#4c3726', row: 1.9, con: .85, tip: '#6d5138', root: '#4c3726', h: 0, cover: 0 },
      { w: 20, a: '#7d8a48', b: '#6a7340', row: .3, con: .3, tip: '#a0a85a', root: '#5e6a34', h: .34, cover: .85 },
      { w: 9, a: '#b98f1d', b: '#4b5a28', row: 1.4, con: .6, tip: '#5f7f38', root: '#3f5b28', h: 1.15, cover: .75, head: '#f5b915', hs: .19 },
      { w: 7, a: '#a99a58', b: '#8d8048', row: .8, con: .5, tip: '#bfae66', root: '#8d8048', h: .22, cover: .9 },
      { w: 0, a: '#7d8a48', b: '#6a7340', row: .3, con: .3 },
      { w: 0, a: '#6f7a40', b: '#59643a', row: .3, con: .3, tip: '#84854a', root: '#4c552e', h: .40, cover: .8 }]
  }
};
function applyRegion(r, seed) {
  HL.set(r.hill, r.ditch, r.coast, 0); U.uSkyline.value = r.skyline; U.uDirt.value.copy(linV(r.dirt)); U.uDust.value.copy(linV(r.dust)); U.uFog.value = r.fog;
  plantFields(r, seed);
}
