/* ==================== 09 hull: pressed and plated car bodies ==================== */
/* A body is a row of cross-sections. Each section lists the same number of points [x, y] of the left half, from the sill up to the middle of the roof.
   A place on the body is (z, t): t counts along the section, so 4.5 lies halfway between points 4 and 5. Glass, doors, seams and lettering are laid on by these numbers */
const HP = Math.PI, side2 = f => [1, -1].flatMap(f);
function hull(S, arches = []) {
  S.sort((a, b) => a[0] - b[0]); const z0 = S[0][0], z1 = S[S.length - 1][0], n = S[0][1].length;
  const at = z => { z = clamp(z, z0, z1); let i = 0; while (i < S.length - 2 && z > S[i + 1][0]) i++; const [a, A] = S[i], [b, B] = S[i + 1], k = (z - a) / (b - a); return A.map((p, j) => [lerp(p[0], B[j][0], k), lerp(p[1], B[j][1], k)]); };
  const xAt = (r, y) => { for (let i = 0; i < n - 1; i++) if (y <= r[i + 1][1]) { const d = r[i + 1][1] - r[i][1]; return lerp(r[i][0], r[i + 1][0], d ? clamp((y - r[i][1]) / d, 0, 1) : 0); } return r[n - 1][0]; };
  const ring = z => { let r = at(z); for (const [az, ay, ar] of arches) { const d = abs(z - az); if (d < ar) { const h = ay + Math.sqrt(ar * ar - d * d); if (h > r[0][1]) { const x = xAt(r, h); r = r.map(p => p[1] >= h ? p : [x, h]); } } } return r; };
  const surf = (z, t) => { const r = at(z), i = clamp(Math.floor(t), 0, n - 2), k = t - i; return [lerp(r[i][0], r[i + 1][0], k), lerp(r[i][1], r[i + 1][1], k), z]; };
  const norm = (z, t) => { const a = surf(z + .02, t), b = surf(z - .02, t), c = surf(z, Math.min(t + .03, n - 1.001)), d = surf(z, t - .03), e = new V3(a[0] - b[0], a[1] - b[1], clamp(z + .02, z0, z1) - clamp(z - .02, z0, z1)), f = new V3(c[0] - d[0], c[1] - d[1], 0); return f.cross(e).normalize(); };
  const out = (z, t, k) => { const p = surf(z, t), m = norm(z, t); return [p[0] + m.x * k, p[1] + m.y * k, p[2] + m.z * k]; };
  return { at, xAt, ring, surf, out, z0, z1, n, S, arches, side: (z, y) => xAt(at(z), y) };
}
const tris = (P, both = true) => { const L = P.slice(); if (both) for (let i = 0; i < P.length; i += 9) L.push(-P[i], P[i + 1], P[i + 2], -P[i + 6], P[i + 7], P[i + 8], -P[i + 3], P[i + 4], P[i + 5]); const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(L, 3)); return g; };
/* the skin between two heights of the section. cap: close the front and the back */
function skin(H, o = {}) {
  const a = o.from !== undefined ? o.from : H.z0, b = o.to !== undefined ? o.to : H.z1, t0 = o.t0 || 0, t1 = o.t1 || H.n - 1, P = []; let Z = [a, b, ...H.S.map(s => s[0])];
  for (const [az, , ar] of H.arches) for (let i = 0; i <= 14; i++) { const c = -cos(i / 14 * HP) * ar; Z.push(az + c); if (i === 0 || i === 14) Z.push(az + c * 1.002); }
  if (o.fine) for (let z = a; z < b; z += o.fine) Z.push(z);
  Z = [...new Set(Z.filter(z => z >= a - 1e-6 && z <= b + 1e-6))].sort((x, y) => x - y);
  /* where the sheet twists, two flat triangles are not enough: glass laid on the true surface would sink into them */
  for (let k = 0; k < 4; k++) for (let i = Z.length - 2; i >= 0; i--) { if (Z[i + 1] - Z[i] < .06) continue; const p = H.ring(Z[i]), q = H.ring(Z[i + 1]); let w = 0; for (let j = t0; j < t1; j++) w = Math.max(w, hyp(p[j][0] + q[j + 1][0] - q[j][0] - p[j + 1][0], p[j][1] + q[j + 1][1] - q[j][1] - p[j + 1][1]) / 4); if (w > .003) Z.splice(i + 1, 0, (Z[i] + Z[i + 1]) / 2); }
  const R = Z.map(z => H.ring(z).slice(t0, t1 + 1).map(p => [p[0], p[1], z])), t = (p, q, r) => P.push(...p, ...q, ...r);
  for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < R[i].length - 1; j++) { const A = R[i][j], B = R[i + 1][j], C = R[i + 1][j + 1], D = R[i][j + 1]; if (hyp(A[0] - D[0], A[1] - D[1]) > 1e-4) t(A, D, C); if (hyp(B[0] - C[0], B[1] - C[1]) > 1e-4) t(A, C, B); }
  if (o.cap !== 0) for (const [r, f] of [[R[0], 1], [R[R.length - 1], 0]]) { const m = [0, r[0][1], r[0][2]]; for (let j = 0; j < r.length - 1; j++) f ? t(m, r[j + 1], r[j]) : t(m, r[j], r[j + 1]); }
  return tris(P, o.both !== 0);
}
/* a sheet on the surface with four corners (z, t): back bottom, front bottom, front top, back top. e: how square its corners are, k: how far it stands out */
function plateOn(H, C, k = .008, e = 9, o = {}) {
  const N = 36, M = o.m || 4, pt = (u, v) => { const a = (1 + u) / 2, b = (1 + v) / 2, L = (i, j) => lerp(lerp(C[0][i], C[1][i], a), lerp(C[3][i], C[2][i], a), b); return H.out(L(0), L(1), k); }, P = [], R = []; const q = x => Math.sign(x) * Math.pow(abs(x), 2 / e);
  for (let j = 0; j <= M; j++) { R.push([]); for (let i = 0; i < N; i++) { const a = (i + .5) / N * TAU, s = (M - j) / M; R[j].push(pt(q(cos(a)) * s, q(sin(a)) * s)); } }
  for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const i2 = (i + 1) % N, A = R[j][i], B = R[j][i2], D = R[j + 1][i], E = R[j + 1][i2]; P.push(...A, ...D, ...B); if (j < M - 1) P.push(...B, ...D, ...E); }
  const g = tris(P, o.both !== 0); if (o.right) g.scale(-1, 1, 1); return g;
}
/* one sheet from side to side, for windshields: z of the lower and the upper edge, t where it ends at the sides */
function screen_(H, zb, zt, t, k = .010, e = 26) {
  const n = H.n - 1, U_ = [0], P = [], M = 12; for (let i = 1; i <= 20; i++) U_.push(Math.pow(i / 20, .8)); for (let j = Math.ceil(t); j < n; j++) U_.push((n - j) / (n - t)); for (const x of [.985, .995]) U_.push(x); U_.sort((x, y) => x - y);
  const col = u => Array.from({ length: M + 1 }, (_, j) => { const v = (j / M * 2 - 1) * Math.pow(Math.max(0, 1 - Math.pow(u, e)), 1 / e); return H.out(lerp(zb, zt, (1 + v) / 2), Math.min(n - .001, lerp(n, t, u)), k); }), C = U_.map(col); for (const p of C[0]) p[0] = 0;
  for (let i = 0; i < C.length - 1; i++) for (let j = 0; j < M; j++) { const A = C[i][j], B = C[i + 1][j], D = C[i][j + 1], E = C[i + 1][j + 1]; P.push(...A, ...B, ...D, ...B, ...E, ...D); }
  return tris(P);
}
const grown = (C, dz, dt) => [[C[0][0] - dz, C[0][1] - dt], [C[1][0] + dz, C[1][1] - dt], [C[2][0] + dz * .8, C[2][1] + dt], [C[3][0] - dz, C[3][1] + dt]];
/* a window: black seal below, tinted glass above */
const pane = (H, C, e = 9, dz = .028, dt = .045) => [[plateOn(H, grown(C, dz, dt), .004, e), '#0b0d0e', [0, 0, 0], [0, 0, 0], { g: .35 }], [plateOn(H, C, .010, e), GLASS, [0, 0, 0], [0, 0, 0], GL_]];
/* a gap between two panels, along places on the body */
const seam = (H, L, w = .011, col = '#0a0c0d', k = .001) => side2(s => L.slice(1).flatMap((b, i) => { const a = L[i], n = Math.max(1, Math.round((abs(a[0] - b[0]) + abs(a[1] - b[1]) * .3) / .22)), o = []; for (let j = 0; j < n; j++) { const f = q => H.out(lerp(a[0], b[0], q), lerp(a[1], b[1], q), k), p = f(j / n), r = f((j + 1) / n); p[0] *= s; r[0] *= s; o.push([beam(p, r, w, w), col]); } return o; }));
/* bolt heads in a row */
const rivets = (H, L, step = .17, r = .013, col = '#7b8482') => side2(s => L.slice(1).flatMap((b, i) => { const a = L[i], A = H.surf(...a), B = H.surf(...b), n = Math.max(1, Math.round(hyp(A[0] - B[0], A[1] - B[1], A[2] - B[2]) / step)), o = []; for (let j = 0; j <= n; j++) { const p = H.out(lerp(a[0], b[0], j / n), lerp(a[1], b[1], j / n), .003); o.push([ico(r, 0), col, [p[0] * s, p[1], p[2]], [0, 0, 0], { g: .5 }]); } return o; }));
/* stencil letters, five by five */
const LETTERS = { A: '0111010001111111000110001', D: '1111010001100011000111110', E: '1111110000111101000011111', I: '1111100100001000010011111', M: '1000111011101011000110001', N: '1000111001101011001110001', O: '0111010001100011000101110', R: '1111010001111101001010001', T: '1111100100001000010000100', V: '1000110001100010101000100', W: '1000110001101011101110001', 1: '0010001100001000010001110', 2: '1111000001011101000011111', 3: '1111000001011100000111110', 7: '1111100001000100010000100', '-': '0000000000111110000000000', ' ': '0'.repeat(25) };
/* a word on both sides of the body, read from outside. z, y: its middle; h: height of a letter */
function lettering(H, str, z, y, h, col = '#e9e6da') {
  const u = h / 5, W = str.length * 6 * u - u, L = [];
  for (const s of [1, -1]) [...str].forEach((c, i) => { const f = LETTERS[c]; for (let r = 0; r < 5; r++) for (let a = 0; a < 5; a++) if (f[r * 5 + a] === '1') { let b = a; while (b < 4 && f[r * 5 + b + 1] === '1') b++; const zz = z + s * (W / 2 - (i * 6 + (a + b + 1) / 2) * u), yy = y + (2 - r) * u; L.push([box(.008, u * 1.02, (b - a + 1) * u), col, [s * (H.side(zz, yy) + .004), yy, zz], [0, 0, 0], { g: .3 }]); a = b; } });
  return L;
}
/* rolled edge around a wheel opening */
const lip = (H, z, y, r, w = .035, col = PAINTW, op = PT) => side2(s => { const L = []; for (let i = 0; i < 16; i++) { const f = a => { const zz = z - cos(a) * r, yy = y + sin(a) * r; return [s * (H.side(zz, Math.max(yy, H.at(zz)[0][1])) + .008), yy, zz]; }; L.push([beam(f(i / 16 * HP), f((i + 1.06) / 16 * HP), w, w * .8), col, [0, 0, 0], [0, 0, 0], op]); } return L; });
/* dark box above each wheel, so that nobody sees through the car */
const wells = (H, half) => H.arches.flatMap(([z, y, r]) => side2(s => [[cyl(r * .985, r * .985, .42, 20, true).rotateZ(HP / 2), '#090b0c', [s * (half - .26), y, z]], [box(.02, r * 1.6, r * 2), '#090b0c', [s * (half - .46), y + r * .2, z]]]));
/* a row of small bright lamps in a black housing */
const ledBar = (w, x, y, z, rx = 0, n = Math.round(w / .075)) => [[cbox(w + .05, .085, .07, .015), '#101314', [x, y, z], [rx, 0, 0], { g: .4 }], ...Array.from({ length: n }, (_, i) => [cbox(w / n * .78, .055, .03, .008), '#fff6dd', [x + (i + .5 - n / 2) * w / n, y + sin(-rx) * .03, z + .028], [rx, 0, 0], { e: 2, g: .6 }])];
/* expanded metal: slim crossed bars over a window */
const meshOn = (H, C, nz, nt, w = .010, col = '#1b1f20') => { const L = [], f = (u, v) => { const b = (i, j) => lerp(lerp(C[0][i], C[1][i], u), lerp(C[3][i], C[2][i], u), v); return [b(0), b(1)]; }; for (let i = 0; i <= nz; i++) L.push(...seam(H, [f(i / nz, 0), f(i / nz, 1)], w, col, .03)); for (let i = 0; i <= nt; i++) L.push(...seam(H, [f(0, i / nt), f(1, i / nt)], w, col, .03)); return L; };
