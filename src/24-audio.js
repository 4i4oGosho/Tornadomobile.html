/* ==================== 24 sound: everything is made on the spot, no audio files ==================== */
const snd = (() => {
  let A = null, out, world, wlp, uib, mus, echoIn, noise, brown, L = null, paused_ = false, sirenT = 0, nextNote = 0, beat = 0, bar = 0, plucks = null, lastTick = 0, tense = 0;
  const now = () => A.currentTime, ramp = (p, v, t = .08) => p.setTargetAtTime(v, now(), t);
  const gain = (v, to) => { const g = A.createGain(); g.gain.value = v; g.connect(to); return g; };
  const filt = (type, f, q, to) => { const b = A.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; };
  const loop = (buf, to, rate = 1) => { const s = A.createBufferSource(); s.buffer = buf; s.loop = true; s.playbackRate.value = rate; s.connect(to); s.start(0, Math.random() * buf.duration); return s; };
  const osc = (type, f, to) => { const o = A.createOscillator(); o.type = type; o.frequency.value = f; o.connect(to); o.start(); return o; };
  const pan = to => { if (!A.createStereoPanner) return { node: to, set() {} }; const p = A.createStereoPanner(); p.connect(to); return { node: p, set: v => p.pan.setTargetAtTime(clamp(v, -1, 1), now(), .12) }; };

  function init() {
    if (A) { wake(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    try { A = new C({ latencyHint: 'interactive' }); } catch (e) { try { A = new C(); } catch (e2) { A = null; return; } }
    const comp = A.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 6; comp.attack.value = .004; comp.release.value = .22; comp.connect(A.destination);
    out = gain(save.mute ? 0 : .85, comp); uib = gain(.8, out); world = gain(1, out); wlp = filt('lowpass', 18000, .3, world); mus = gain(0, out);
    /* one shared echo instead of a heavy reverb */
    echoIn = A.createGain(); const d = A.createDelay(1); d.delayTime.value = .29; const f = filt('lowpass', 1500, .2, d), fb = A.createGain(); fb.gain.value = .42; echoIn.connect(f); d.connect(fb); fb.connect(f); const eo = gain(.5, out); d.connect(eo);
    const sr = A.sampleRate, n = sr * 3; noise = A.createBuffer(1, n, sr); brown = A.createBuffer(1, n, sr); const a = noise.getChannelData(0), b = brown.getChannelData(0); let v = 0;
    for (let i = 0; i < n; i++) { a[i] = Math.random() * 2 - 1; v = (v + a[i] * .02) / 1.02; b[i] = v * 3.4; } for (let i = 0; i < 2000; i++) { const k = i / 2000; a[i] = a[i] * k + a[n - 2000 + i] * (1 - k); b[i] = b[i] * k + b[n - 2000 + i] * (1 - k); }
    build(); wake();
  }
  function wake() { if (A && A.state !== 'running' && !document.hidden) A.resume().catch(() => {}); }
  function build() {
    L = {}; const q = {};
    /* engine: two saws and a sub through a filter that opens with the gas */
    q.eg = gain(0, wlp); q.ef = filt('lowpass', 500, 1.2, q.eg); q.o1 = osc('sawtooth', 40, gain(.34, q.ef)); q.o2 = osc('sawtooth', 40.4, gain(.26, q.ef)); q.o3 = osc('square', 20, gain(.22, q.ef)); q.ei = gain(0, q.eg); loop(noise, filt('bandpass', 1300, .8, q.ei));
    /* tires, skid, wind, storm, rain, hail on the roof */
    q.rg = gain(0, wlp); q.rf = filt('bandpass', 500, .5, q.rg); loop(noise, q.rf);
    q.sg = gain(0, wlp); q.sf = filt('bandpass', 1150, 5, q.sg); loop(noise, q.sf); q.so = osc('triangle', 860, gain(.12, q.sg));
    q.wg = gain(0, wlp); q.wf = filt('bandpass', 420, 1.6, q.wg); loop(noise, q.wf); q.hg = gain(0, wlp); q.hf = filt('bandpass', 950, 9, q.hg); loop(noise, q.hf, .7);
    const p = q.tp = pan(wlp); q.tg = gain(0, p.node); q.tf = filt('lowpass', 170, .7, q.tg); q.tt = gain(.8, q.tf); loop(brown, q.tt, .8); q.lfo = osc('sine', 5.2, gain(.32, q.tt.gain)); q.t2 = gain(0, p.node); loop(noise, filt('bandpass', 260, .7, q.t2), .5);
    q.ng = gain(0, wlp); loop(noise, filt('highpass', 2300, .3, q.ng)); q.n2 = gain(0, wlp); loop(noise, filt('bandpass', 620, .6, q.n2));
    /* low drone, louder when the storm is close */
    q.dg = gain(0, mus); q.df = filt('lowpass', 210, 1, q.dg); q.d1 = osc('sawtooth', 55, gain(.3, q.df)); q.d2 = osc('sawtooth', 55.35, gain(.3, q.df)); q.d3 = osc('triangle', 82.4, gain(.35, q.df));
    /* drone: four small propellers, a little out of tune with each other */
    q.qg = gain(0, wlp); q.qf = filt('bandpass', 760, .8, q.qg); q.q1 = osc('sawtooth', 176, gain(.6, q.qf)); q.q2 = osc('sawtooth', 180, gain(.6, q.qf)); L = q;
    makePlucks();
  }
  /* ---------- a plucked string (Karplus-Strong), rendered once per note ---------- */
  const NOTES = [40, 43, 45, 47, 48, 50, 52, 55, 57, 59, 60, 62, 64, 67, 69, 71, 74, 76];
  function makePlucks() {
    plucks = {}; const sr = Math.min(A.sampleRate, 48000);
    for (const m of NOTES) { const f = 440 * Math.pow(2, (m - 69) / 12), N = Math.round(sr / f), n = Math.round(sr * 1.9), b = A.createBuffer(1, n, sr), d = b.getChannelData(0), q = new Float32Array(N); let s = 0; for (let i = 0; i < N; i++) { s = s * .45 + (Math.random() * 2 - 1) * .55; q[i] = s; } let j = 0, pr = 0; const k = .4965 + Math.min(.0025, 60 / f * .0008); for (let i = 0; i < n; i++) { const c = q[j], x = (c + pr) * k; pr = c; q[j] = x; j = (j + 1) % N; d[i] = c * Math.min(1, (n - i) / 3000); } plucks[m] = b; }
  }
  function pluck(m, t, v) { const b = plucks[m]; if (!b) return; const s = A.createBufferSource(), g = A.createGain(); s.buffer = b; g.gain.value = v; s.connect(g); g.connect(mus); g.connect(echoIn2()); s.start(Math.max(t, now())); }
  let ei2 = null; const echoIn2 = () => { if (!ei2) { ei2 = A.createGain(); ei2.gain.value = 0; ei2.connect(echoIn); } return ei2; };

  /* ---------- short sounds ---------- */
  function burst({ buf = noise, type = 'lowpass', f = 800, f2, q = .7, v = .5, a = .003, d = .3, t = 0, to = wlp, rate = 1, echo = 0 }) {
    if (!A || A.state !== 'running') return; const T = now() + t, s = A.createBufferSource(), b = A.createBiquadFilter(), g = A.createGain(); s.buffer = buf; s.playbackRate.value = rate; b.type = type; b.frequency.setValueAtTime(f, T); if (f2) b.frequency.exponentialRampToValueAtTime(f2, T + d); b.Q.value = q;
    g.gain.setValueAtTime(0, T); g.gain.linearRampToValueAtTime(v, T + a); g.gain.exponentialRampToValueAtTime(.0008, T + a + d); s.connect(b); b.connect(g); g.connect(to); if (echo) { const e = A.createGain(); e.gain.value = echo; g.connect(e); e.connect(echoIn); } s.start(T, Math.random() * 1.5); s.stop(T + a + d + .05);
  }
  function tone({ type = 'sine', f = 440, f2, v = .3, a = .004, d = .2, t = 0, to = wlp, hold = 0, vib = 0, lp = 0, echo = 0 }) {
    if (!A || A.state !== 'running') return; const T = now() + t, o = A.createOscillator(), g = A.createGain(); o.type = type; o.frequency.setValueAtTime(f, T); if (f2) o.frequency.exponentialRampToValueAtTime(f2, T + a + hold + d);
    g.gain.setValueAtTime(0, T); g.gain.linearRampToValueAtTime(v, T + a); g.gain.setValueAtTime(v, T + a + hold); g.gain.exponentialRampToValueAtTime(.0008, T + a + hold + d); let n = o; if (lp) { const b = A.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = lp; b.Q.value = 2; o.connect(b); n = b; } n.connect(g); g.connect(to);
    if (vib) { const l = A.createOscillator(), lg = A.createGain(); l.frequency.value = 5.5; lg.gain.value = vib; l.connect(lg); lg.connect(o.frequency); l.start(T); l.stop(T + a + hold + d + .05); } if (echo) { const e = A.createGain(); e.gain.value = echo; g.connect(e); e.connect(echoIn); } o.start(T); o.stop(T + a + hold + d + .05);
  }

  /* ---------- engine, wind, storm: called every frame ---------- */
  let rpm = 0, gear = 1, tU = 0;
  function update(dt) {
    if (!A || !L || A.state !== 'running') return; if ((tU -= dt) > 0) return; tU = .05; const q = L, live = inHunt() && !paused, vf = mode === 'vf', v = abs(P.v || 0), S = seer(), d = dT(S), ins = me === P ? 1 : clamp(1 - hyp(P.x - S.x, P.z - S.z) / 45, 0, 1) * .4;
    /* four gears; the note falls at every change */
    const G = [0, 9, 17, 26, 60]; if (v > G[gear] && gear < 4) gear++; if (gear > 1 && v < G[gear - 1] * .78) gear--; const lo = gear === 1 ? 0 : G[gear - 1] * .7, hi = gear === 4 ? 44 : G[gear], want = clamp((v - lo) / (hi - lo), 0, 1.1) * .75 + (I.g ? .16 : 0); rpm += (want - rpm) * .35;
    const f = (carC.hz || 33) * (1 + rpm * 2.1), lvl = (live && !P.fly && P.hp > 0 && (me === P || v > .5) ? (vf ? .035 : .07 + rpm * .08 + (I.g ? .06 : 0)) : P.fly && live ? .06 : 0) * ins;
    ramp(q.o1.frequency, f); ramp(q.o2.frequency, f * 1.008); ramp(q.o3.frequency, f * .5); ramp(q.ef.frequency, 260 + rpm * 900 + (I.g ? 700 : 0)); ramp(q.eg.gain, lvl); ramp(q.ei.gain, .05 + (I.g ? .12 : 0) + rpm * .08);
    const gnd = live && me === P && !P.air && !P.fly && !vf ? clamp(v / 34, 0, 1) : 0; ramp(q.rg.gain, gnd * (P.surf === 2 ? .10 : .22)); ramp(q.rf.frequency, P.surf === 2 ? 700 + v * 14 : 260 + v * 9); ramp(q.sg.gain, live && !vf && P.surf === 2 ? skid * .10 : 0, .05);
    const st = live ? (foot.shel ? .45 : 1) : mode === 'menu' ? .4 : mode === 'home' ? lerp(.14, .7, ajar()) : 0, w = live ? clamp((S.wind || 0) / 26, 0, 1) : 0, gust = .7 + .3 * sin(time * .9) * sin(time * .37 + 1); ramp(q.wg.gain, st * (.035 + w * .30 + gnd * .05) * gust, .2); ramp(q.wf.frequency, 300 + w * 520 + v * 8, .3); ramp(q.hg.gain, st * w * w * .20 * gust, .2); ramp(q.hf.frequency, 620 + w * 700 + 160 * sin(time * 1.7), .3);
    const near = tor.g > .3 && (wx.on || mode === 'menu') ? Math.pow(clamp(1 - (d - tor.r) / 640, 0, 1), 2) * clamp(.3 + tor.ef * .2, 0, 1.25) * tor.g : 0; ramp(q.tg.gain, st * near * 1.5, .3); ramp(q.t2.gain, st * near * near * .55, .3); ramp(q.tf.frequency, 110 + near * 210, .4); const h = mode === 'vf' ? vy : S === foot ? foot.yaw : S.h; q.tp.set(-sin(wrapA(bearing(S) - h)) * .75);
    ramp(q.qg.gain, live && dr.out ? (S === dr ? .055 : .05 * clamp(1 - hyp(dr.x - S.x, dr.z - S.z) / 70, 0, 1)) : 0, .1); const hum = 176 + (dr.v || 0) * 3.2 + clamp(dr.vy || 0, -8, 8) * 5; ramp(q.q1.frequency, hum); ramp(q.q2.frequency, hum * 1.021); if (mode === 'walk' && !wx.on && rainNow < .1 && dusk < .6 && Math.random() < .03) chirp();
    const r = U.uRain.value, stg = live ? (foot.shel ? .4 : 1) : .3; ramp(q.ng.gain, stg * r * .16, .3); ramp(q.n2.gain, stg * r * .11, .3);
    ramp(wlp.frequency, vf ? 1050 : 18000, .1); ramp(world.gain, paused_ || document.hidden ? 0 : 1, .05); ramp(mus.gain, save.set.music && !paused_ ? (vf ? .5 : live ? (wx.on ? 1.1 : 1.2) : mode === 'home' ? (room.party ? 2 : tvOn() ? .12 : .8) : 1.7) : 0, .3); music(live && wx.on, near, d);
  }
  /* ---------- music: a slow guitar in the menus, a drone and a pulse near the storm ---------- */
  const CH = [[40, 47, 52, 55, 59, 64], [48, 52, 55, 60, 64, 67], [43, 50, 55, 59, 62, 67], [45, 52, 57, 60, 64, 69]], PAT = [0, 3, 2, 4, 1, 3, 5, 4], CHD = [[40, 47, 52, 55, 59], [40, 48, 52, 55, 60], [45, 52, 57, 60, 64], [43, 50, 55, 59, 62]];
  function music(live, near, d) {
    const q = L, close = live ? near : 0; tense += (close - tense) * .03; ramp(q.dg.gain, live ? .035 + tense * .17 : 0, .6); ramp(q.df.frequency, 150 + tense * 480, .5); const root = [55, 51.9, 55, 49][bar >> 1 & 3]; ramp(q.d1.frequency, live && tense > .15 ? root : 55, .8); ramp(q.d2.frequency, (live && tense > .15 ? root : 55) * 1.006, .8); ramp(q.d3.frequency, (live && tense > .5 ? 77.8 : 82.4), .8);
    const T = now(); ramp(echoIn2().gain, save.set.music ? .5 : 0, .2); if (nextNote < T) nextNote = T + .15; const step = live ? lerp(.42, .235, clamp(tense * 1.3, 0, 1)) : room.party ? .21 : .31;
    while (nextNote < T + .22) {
      const i = beat % 8, t = nextNote + (Math.random() - .5) * .012; if (live) { const c = CHD[bar & 3]; if ((i === 0 || (i === 4 && tense > .2) || (i % 2 === 0 && tense > .45)) && tense > .05) thump(t, .06 + tense * .30, i === 0 ? 62 : 52); if (Math.random() < .16 + (i === 0 ? .4 : 0) * (1 - tense)) pluck(c[(Math.random() * c.length) | 0], t, .10 + Math.random() * .05); }
      else { const c = CH[bar & 3]; if (room.party && i % 2 === 0) thump(t, i % 4 ? .16 : .34, i % 4 ? 90 : 54); if (i === 0 || Math.random() < .72) pluck(c[PAT[i]], t, (i === 0 ? .20 : .125) * (.8 + Math.random() * .3)); if (i === 6 && Math.random() < .3) pluck([71, 74, 76, 67][bar & 3], t + step / 2, .09); }
      nextNote += step; if (++beat % 8 === 0) bar++;
    }
  }
  function chirp() { const f = 2600 + Math.random() * 1500, n = 1 + (Math.random() * 4 | 0); for (let i = 0; i < n; i++) tone({ f: f * (1 + i * .03), f2: f * 1.35, v: .012 + Math.random() * .012, a: .006, d: .05, t: i * .11 }); }
  function thump(t, v, f) { t = Math.max(t, now()); const o = A.createOscillator(), g = A.createGain(); o.frequency.setValueAtTime(f * 1.8, t); o.frequency.exponentialRampToValueAtTime(f, t + .06); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .006); g.gain.exponentialRampToValueAtTime(.0008, t + .34); o.connect(g); g.connect(mus); o.start(t); o.stop(t + .4); }

  return {
    init, wake, update, get ready() { return !!A && A.state === 'running'; },
    mute(m) { if (A) ramp(out.gain, m ? 0 : .85, .05); },
    pause(on) { paused_ = on; if (A) { ramp(world.gain, on ? 0 : 1, .05); ramp(mus.gain, on || !save.set.music ? 0 : 1, .1); } },
    calm() { paused_ = false; tense = 0; },
    hit(f = 500, d = .3, v = 1) { burst({ f: f * 2.2, f2: Math.max(60, f * .4), v: Math.min(.7, .38 * v), d }); burst({ buf: brown, f: f * .8, f2: 50, v: Math.min(.9, .7 * v), d: d * 1.6 }); if (v > .9) tone({ f: 95, f2: 38, v: Math.min(.5, .26 * v), d: .22 }); },
    thunder(d) {
      const t = Math.min(d / 343, 2.6), k = clamp(1 - d / 1100, .12, 1), slow = mode === 'vf' ? 1.7 : 1; if (d < 260) { burst({ type: 'highpass', f: 1500, f2: 500, v: .55 * k, d: .16, t: t * slow }); burst({ f: 4200, f2: 300, v: .6 * k, d: .5, t: t * slow + .03 }); }
      for (let i = 0; i < 4; i++) burst({ buf: brown, f: 420 - i * 70, f2: 45, v: (1.15 - i * .2) * k, a: .02 + i * .10, d: 1.1 + i * .7, t: (t + i * (.16 + Math.random() * .3)) * slow, echo: .3 });
    },
    tick() { const t = A ? A.currentTime : 0; if (t - lastTick < .04) return; lastTick = t; burst({ type: 'bandpass', f: 1500 + Math.random() * 1900, q: 6, v: .34, a: .001, d: .045 }); tone({ type: 'triangle', f: 340 + Math.random() * 260, f2: 190, v: .10, a: .001, d: .05 }); },
    zap(d) { const v = clamp(130 / (d + 20), .05, .7); for (let i = 0; i < 5; i++) burst({ type: 'bandpass', f: 2600, f2: 700, q: 2, v, d: .07, t: i * .06 + Math.random() * .03 }); tone({ type: 'sawtooth', f: 120, f2: 60, v: v * .35, d: .4, lp: 900 }); },
    glass(v) { const k = clamp(v / 14, .15, .8); for (let i = 0; i < 5; i++) tone({ type: 'sine', f: 2400 + Math.random() * 3600, v: .045 * k, a: .001, d: .10 + Math.random() * .16, t: Math.random() * .16 }); burst({ type: 'highpass', f: 3800, v: .22 * k, d: .16 }); },
    moo() { for (const [f, k] of [[1, .2], [2, .10], [3, .05]]) tone({ type: 'sawtooth', f: 168 * f, f2: 104 * f, v: k, a: .12, hold: .35, d: .5, vib: 3 * f, lp: 720 }); },
    whoosh() { burst({ type: 'bandpass', f: 180, f2: 1500, q: 1.1, v: .7, a: .5, d: 1.5 }); burst({ buf: brown, f: 300, v: .9, a: .3, d: 2 }); },
    horn(k = 1) { for (const [t, h] of [[0, .16], [.27, .34]]) for (const f of [392, 494]) tone({ type: 'sawtooth', f, v: .075 * k, a: .012, hold: h, d: .06, t, lp: 1700, echo: .15 }); },
    drop() { burst({ f: 900, f2: 200, v: .4, d: .12 }); for (let i = 0; i < 3; i++) tone({ type: 'square', f: 1480, v: .035, a: .002, d: .05, t: .25 + i * .13, to: uib }); },
    shutter() { burst({ type: 'highpass', f: 2600, v: .5, a: .001, d: .028, to: uib }); burst({ type: 'bandpass', f: 1700, q: 1, v: .5, a: .001, d: .05, t: .055, to: uib }); tone({ type: 'triangle', f: 210, f2: 90, v: .18, a: .001, d: .05, to: uib }); burst({ type: 'bandpass', f: 3300, q: 7, v: .10, a: .02, d: .22, t: .10, to: uib }); },
    cash() { for (const [f, t] of [[1319, .16], [1976, .24]]) tone({ type: 'triangle', f, v: .15, a: .002, d: .3, t, to: uib, echo: .12 }); burst({ type: 'highpass', f: 5200, v: .08, d: .05, t: .15, to: uib }); },
    ui(k) { if (k === 'up') tone({ type: 'triangle', f: 330, f2: 620, v: .12, d: .09, to: uib }); else if (k === 'down') tone({ type: 'triangle', f: 560, f2: 300, v: .11, d: .09, to: uib }); else { burst({ type: 'bandpass', f: 2100, q: 3, v: .16, a: .001, d: .03, to: uib }); tone({ type: 'triangle', f: 440, v: .05, a: .001, d: .04, to: uib }); } },
    radio() { burst({ type: 'bandpass', f: 1900, q: 1.4, v: .07, a: .004, d: .07, to: uib }); tone({ type: 'square', f: 990, v: .014, a: .002, d: .05, t: .06, to: uib }); },
    award() { [523, 659, 784, 1047].forEach((f, i) => tone({ type: 'triangle', f, v: .13, a: .004, d: .34, t: .1 + i * .09, to: uib, echo: .2 })); },
    buy() { burst({ type: 'bandpass', f: 900, q: 2, v: .3, a: .001, d: .06, to: uib }); burst({ type: 'bandpass', f: 1500, q: 2, v: .3, a: .001, d: .06, t: .09, to: uib }); for (const [f, t] of [[988, .2], [1319, .27]]) tone({ type: 'triangle', f, v: .14, d: .3, t, to: uib, echo: .15 }); },
    /* on foot. sf: 2 paved or wooden floor, 1 dirt, 0 field, -1 water */
    step(sf, v) { const k = clamp(.07 + v * .03, .06, .26); if (sf < 0) { burst({ type: 'bandpass', f: 900, f2: 380, q: .8, v: k * 1.4, a: .012, d: .17 }); return; } burst({ type: 'bandpass', f: sf === 2 ? 1500 : sf === 1 ? 760 : 2100, f2: sf === 2 ? 600 : 330, q: .9, v: k * (sf === 0 ? .8 : 1), a: .002, d: sf === 0 ? .11 : .06, rate: .9 + Math.random() * .2 }); tone({ f: 112, f2: 56, v: k * .8, a: .002, d: .07 }); },
    crackle() { burst({ type: 'bandpass', f: 900 + Math.random() * 2600, q: 3, v: .05 + Math.random() * .12, a: .001, d: .02 + Math.random() * .03 }); },
    door() { burst({ type: 'bandpass', f: 1500, q: 2.5, v: .26, a: .001, d: .04 }); burst({ buf: brown, f: 420, f2: 90, v: .8, a: .004, d: .2, t: .13 }); burst({ type: 'bandpass', f: 820, q: 1.2, v: .28, a: .001, d: .06, t: .13 }); },
    cellar() { tone({ type: 'sawtooth', f: 92, f2: 148, v: .035, a: .08, d: .5, vib: 9, lp: 900 }); burst({ buf: brown, f: 300, f2: 60, v: 1, a: .004, d: .34, t: .52, echo: .25 }); burst({ type: 'bandpass', f: 640, q: 1.4, v: .3, a: .001, d: .09, t: .52 }); },
    rattle() { for (let i = 0; i < 4; i++) burst({ type: 'bandpass', f: 500 + Math.random() * 500, q: 3, v: .28, a: .002, d: .06, t: i * .07 + Math.random() * .03 }); },
    rocket() { burst({ type: 'bandpass', f: 320, f2: 2300, q: .7, v: .9, a: .02, d: 1.3 }); burst({ buf: brown, f: 640, f2: 110, v: 1, a: .006, d: 1.5, echo: .3 }); },
    whoop() { tone({ f: 240, f2: 720, v: .14, a: .03, d: .5, echo: .2 }); burst({ type: 'highpass', f: 2600, v: .12, a: .05, d: .4 }); },
    drone(on) { for (let i = 0; i < 3; i++) tone({ type: 'square', f: on ? 880 + i * 220 : 1320 - i * 220, v: .025, a: .002, d: .06, t: i * .09, to: uib }); },
    bark() { for (const t of [0, .19]) { tone({ type: 'sawtooth', f: 430, f2: 190, v: .16, a: .006, d: .11, t, lp: 1500 }); burst({ type: 'bandpass', f: 900, f2: 480, q: 1.2, v: .22, a: .004, d: .09, t }); } },
    water(k = .5) { burst({ type: 'bandpass', f: 1500 + Math.random() * 900, q: .8, v: .16 * k, a: .04, d: .16 }); burst({ type: 'highpass', f: 4200, v: .06 * k, a: .04, d: .14 }); },
    drip() { tone({ f: 900, f2: 1500, v: .06, a: .002, d: .05 }); burst({ type: 'bandpass', f: 700, q: 3, v: .14, a: .001, d: .05 }); }, squeak() { tone({ type: 'triangle', f: 900, f2: 1700, v: .16, a: .01, d: .10 }); tone({ type: 'triangle', f: 1500, f2: 1000, v: .10, a: .01, d: .09, t: .13 }); },
    crunch() { for (let i = 0; i < 4; i++) burst({ type: 'bandpass', f: 1400 + Math.random() * 1600, q: 1.6, v: .22, a: .001, d: .035, t: i * .045 }); }, gulp(k = 1) { for (let i = 0; i < 2; i++) tone({ f: 190 + Math.random() * 60, f2: 330, v: .12 * k, a: .01, d: .08, t: i * .19 }); },
    scrub() { burst({ type: 'highpass', f: 3000, v: .11, a: .02, d: .09 }); burst({ type: 'highpass', f: 3800, v: .09, a: .02, d: .08, t: .12 }); }, sizzle() { burst({ type: 'highpass', f: 5200, v: .05 + Math.random() * .03, a: .03, d: .42 }); snd.crackle(); },
    ring(n = 1) { for (let i = 0; i < n; i++) for (const [f, t] of n > 1 ? [[784, 0], [622, .32]] : [[1320, 0], [1056, .05], [1320, .10], [1056, .15], [1320, .20]]) tone({ type: 'triangle', f, v: .15, a: .003, d: n > 1 ? .5 : .06, t: t + i * 1.0, echo: .15 }); }, flush() { burst({ buf: brown, type: 'bandpass', f: 500, f2: 160, q: .6, v: .9, a: .2, d: 2.2 }); burst({ type: 'bandpass', f: 1600, f2: 500, q: .8, v: .22, a: .15, d: 1.7 }); },
    pop() { snd.hit(700, .07, .6); tone({ f: 420, f2: 900, v: .14, a: .002, d: .07 }); snd.rattle(); }, creak(o) { tone({ type: 'sawtooth', f: o ? 170 : 260, f2: o ? 260 : 150, v: .035, a: .03, d: .22, lp: 900 }); burst({ buf: brown, f: 380, f2: 100, v: o ? .25 : .7, a: .004, d: .14, t: o ? 0 : .2 }); },
    beep(f = 1200, v = .03) { tone({ type: 'square', f, v, a: .002, d: .05, to: uib }); },
    snore() { for (let i = 0; i < 2; i++) { burst({ buf: brown, type: 'bandpass', f: 180, f2: 320, q: 2.5, v: .7, a: .5, d: .5, t: i * 1.5 }); burst({ type: 'bandpass', f: 900, f2: 1500, q: 1.5, v: .05, a: .3, d: .4, t: i * 1.5 + .85 }); } },
    /* the TV talks without words. k: talk, blip, static, whistle, click */
    tv(k, f) { if (k === 'talk') { const p = f || 150; tone({ type: 'sawtooth', f: p * (.9 + Math.random() * .3), f2: p * (.8 + Math.random() * .4), v: .03, a: .012, d: .07 + Math.random() * .06, lp: 700 + Math.random() * 900, to: uib }); } else if (k === 'static') burst({ type: 'highpass', f: 1800, v: .05, a: .01, d: .22, to: uib }); else if (k === 'click') { burst({ type: 'bandpass', f: 2600, q: 2, v: .18, a: .001, d: .025, to: uib }); burst({ type: 'highpass', f: 2600, v: .05, a: .01, d: .16, t: .03, to: uib }); } else tone({ type: k === 'whistle' ? 'sine' : 'square', f: f || 660, f2: k === 'whistle' ? (f || 660) * .5 : undefined, v: k === 'whistle' ? .06 : .035, a: .003, d: k === 'whistle' ? .3 : .08, to: uib }); },
    strum(n) { if (!A || A.state !== 'running') return; ramp(mus.gain, 1.7, .02); CH[n & 3].forEach((m, i) => pluck(m, now() + i * .035, .22)); },
    /* the county siren: slow, rising, far away */
    sirens(d) { if (!A || now() - sirenT < 60) return; sirenT = now(); const v = clamp(70 / (d + 300), .03, .11); for (const f of [1, 1.19]) { const o = A.createOscillator(), g = A.createGain(), b = A.createBiquadFilter(), T = now() + 1; o.type = 'sawtooth'; b.type = 'lowpass'; b.frequency.value = 850; o.frequency.setValueAtTime(190 * f, T); g.gain.setValueAtTime(0, T); g.gain.linearRampToValueAtTime(v, T + 2.5); for (let i = 0; i < 3; i++) { o.frequency.linearRampToValueAtTime(455 * f, T + 3 + i * 6); o.frequency.linearRampToValueAtTime(300 * f, T + 6 + i * 6); } g.gain.setValueAtTime(v, T + 15); g.gain.linearRampToValueAtTime(0, T + 20); o.connect(b); b.connect(g); g.connect(wlp); const e = A.createGain(); e.gain.value = .5; g.connect(e); e.connect(echoIn); o.start(T); o.stop(T + 20.2); } },
    end(ok) { paused_ = false; const N = ok ? [523, 659, 784, 988, 1047] : [392, 349, 311, 233]; N.forEach((f, i) => tone({ type: 'triangle', f, v: .13, a: .006, d: ok ? .5 : .6, t: (ok ? .15 : .5) + i * (ok ? .11 : .24), to: uib, echo: .3 })); }
  };
})();
