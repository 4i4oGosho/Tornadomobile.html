/* ==================== 02 textures: tileable noise made at load time ==================== */
const fade5 = t => t * t * t * (t * (t * 6 - 15) + 10);

/* tileable 2D gradient noise, period "per" lattice cells */
function gradNoise2(per, seed) {
  const g = new Float32Array(per * per * 2), r = rngOf(seed);
  for (let i = 0; i < per * per; i++) { const a = r() * TAU; g[i * 2] = cos(a); g[i * 2 + 1] = sin(a); }
  return (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = fade5(xf), v = fade5(yf);
    const x0 = ((xi % per) + per) % per, y0 = ((yi % per) + per) % per, x1 = (x0 + 1) % per, y1 = (y0 + 1) % per;
    const d = (gx, gy, dx, dy) => { const i = (gy * per + gx) * 2; return g[i] * dx + g[i + 1] * dy; };
    return lerp(lerp(d(x0, y0, xf, yf), d(x1, y0, xf - 1, yf), u), lerp(d(x0, y1, xf, yf - 1), d(x1, y1, xf - 1, yf - 1), u), v) * 1.5;
  };
}
/* tileable cell noise: distance to the nearest random point */
function cellNoise2(per, seed) {
  const p = new Float32Array(per * per * 2), r = rngOf(seed);
  for (let i = 0; i < p.length; i++) p[i] = r();
  return (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y); let m = 9;
    for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) {
      const cx = xi + i, cy = yi + j, k = ((((cy % per) + per) % per) * per + (((cx % per) + per) % per)) * 2;
      const dx = cx + p[k] - x, dy = cy + p[k + 1] - y, d = dx * dx + dy * dy; if (d < m) m = d;
    }
    return Math.sqrt(m);
  };
}
/* 256 x 256 RGBA:  R soft clouds, G finer noise, B puffy cells, A per-pixel random */
function makeNoise2D() {
  const n = 256, out = new Uint8Array(n * n * 4), r = rngOf(9);
  const fbm = (per, oct, seed) => { const L = []; for (let i = 0; i < oct; i++) L.push([gradNoise2(per << i, seed + i), per << i, .5 ** i]); return (u, v) => { let s = 0, a = 0; for (const [f, p, w] of L) { s += f(u * p, v * p) * w; a += w; } return s / a; }; };
  const A = fbm(4, 5, 11), B = fbm(16, 4, 31), c1 = cellNoise2(7, 5), c2 = cellNoise2(15, 6), c3 = cellNoise2(31, 7);
  for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++, i += 4) {
    const u = x / n, v = y / n;
    out[i] = clamp((A(u, v) * .95 + .5) * 255, 0, 255);
    out[i + 1] = clamp((B(u, v) * 1.0 + .5) * 255, 0, 255);
    const w = A(v, u) * .05;                                          /* a little warp so the cells look less regular */
    out[i + 2] = clamp((1 - (c1((u + w) * 7, (v - w) * 7) * .55 + c2(u * 15, v * 15) * .28 + c3(u * 31, v * 31) * .17) * 1.15) * 255, 0, 255);
    out[i + 3] = r() * 255;
  }
  const t = new T3.DataTexture(out, n, n, T3.RGBAFormat);
  t.wrapS = t.wrapT = T3.RepeatWrapping; t.magFilter = T3.LinearFilter; t.minFilter = T3.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}
/* 64^3 volume: R soft, G fine. Used by the tornado. */
function makeNoise3D() {
  const n = 64, out = new Uint8Array(n * n * n * 4);
  const lattice = (per, seed) => { const g = new Float32Array(per * per * per * 3), r = rngOf(seed); for (let i = 0; i < g.length; i += 3) { const z = r() * 2 - 1, a = r() * TAU, s = Math.sqrt(1 - z * z); g[i] = cos(a) * s; g[i + 1] = sin(a) * s; g[i + 2] = z; } return g; };
  const add = (buf, per, seed, w) => {
    const g = lattice(per, seed), k = per / n;
    const X0 = new Int32Array(n), X1 = new Int32Array(n), F = new Float32Array(n), U = new Float32Array(n);
    for (let i = 0; i < n; i++) { const x = i * k, xi = Math.floor(x); X0[i] = xi % per; X1[i] = (xi + 1) % per; F[i] = x - xi; U[i] = fade5(x - xi); }
    const dot = (a, b, c, x, y, z) => { const i = (c * per * per + b * per + a) * 3; return g[i] * x + g[i + 1] * y + g[i + 2] * z; };
    for (let z = 0, o = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++, o++) {
      const x0 = X0[x], x1 = X1[x], y0 = X0[y], y1 = X1[y], z0 = X0[z], z1 = X1[z], fx = F[x], fy = F[y], fz = F[z], u = U[x], v = U[y];
      const a = lerp(lerp(dot(x0, y0, z0, fx, fy, fz), dot(x1, y0, z0, fx - 1, fy, fz), u), lerp(dot(x0, y1, z0, fx, fy - 1, fz), dot(x1, y1, z0, fx - 1, fy - 1, fz), u), v);
      const b = lerp(lerp(dot(x0, y0, z1, fx, fy, fz - 1), dot(x1, y0, z1, fx - 1, fy, fz - 1), u), lerp(dot(x0, y1, z1, fx, fy - 1, fz - 1), dot(x1, y1, z1, fx - 1, fy - 1, fz - 1), u), v);
      buf[o] += lerp(a, b, U[z]) * w;
    }
  };
  const a = new Float32Array(n * n * n), b = new Float32Array(n * n * n);
  add(a, 4, 1, 1); add(a, 8, 2, .55); add(a, 16, 3, .28);
  add(b, 16, 4, 1); add(b, 32, 5, .55);
  for (let i = 0; i < a.length; i++) { out[i * 4] = clamp((a[i] * .78 + .5) * 255, 0, 255); out[i * 4 + 1] = clamp((b[i] * .85 + .5) * 255, 0, 255); out[i * 4 + 2] = out[i * 4]; out[i * 4 + 3] = 255; }
  const t = new T3.Data3DTexture(out, n, n, n);
  t.format = T3.RGBAFormat; t.wrapS = t.wrapT = t.wrapR = T3.RepeatWrapping; t.magFilter = t.minFilter = T3.LinearFilter; t.needsUpdate = true;
  return t;
}
/* small single-channel map that is stamped on the CPU and wraps around the world */
function makeMap(n, linear = true) {
  const t = new T3.DataTexture(new Uint8Array(n * n), n, n, T3.RedFormat);
  t.wrapS = t.wrapT = T3.RepeatWrapping; t.magFilter = t.minFilter = linear ? T3.LinearFilter : T3.NearestFilter; t.unpackAlignment = 1; t.needsUpdate = true;
  return t;
}
