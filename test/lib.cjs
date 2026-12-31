// shared helpers for the browser tests
const path = require('path'), fs = require('fs'); let pw; try { pw = require('playwright'); } catch (e) { pw = require('playwright-core'); }
const ROOT = path.join(__dirname, '..'), OUT = process.env.OUT || path.join(ROOT, 'test', 'out'); fs.mkdirSync(OUT, { recursive: true });
const ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'];
exports.launch = strict => pw.chromium.launch({ args: ARGS.filter(a => !strict || !/autoplay/.test(a)) });   // strict: sound needs a touch first, as on a phone
const ready = exports.ready = p => p.waitForFunction(() => window.storm && storm.mode === 'menu' && document.getElementById('loading').style.opacity === '0', null, { timeout: 60000 });
exports.open = async (b, { w = 412, h = 870, d = 1, touch = true, save, extra = {}, init, tag = '', wait = true, page = process.env.PAGE || 'index.html' } = {}) => {
  const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: d, hasTouch: touch, isMobile: touch, ...extra }), p = await c.newPage(), errors = [], requests = [];
  p.on('console', m => { const t = m.text(); if (/GPU stall|GL_CLOSE_PATH|GL Driver Message/.test(t)) return; if (m.type() === 'error' || m.type() === 'warning') { errors.push(t); console.log(tag, m.type(), t.slice(0, 900)); } });
  p.on('pageerror', e => { errors.push(e.message); console.log(tag, 'PAGE ERROR', e.message, (e.stack || '').split('\n').slice(1, 4).join(' | ').slice(0, 500)); }); p.on('request', r => { if (!/^(file|data|blob|about):/.test(r.url())) requests.push(r.url()); });
  if (init) await p.addInitScript(init);
  if (save) { await p.goto('file://' + path.join(ROOT, 'src/page.html')); await p.evaluate(s => localStorage.setItem('storm1', s), typeof save === 'string' ? save : JSON.stringify(save)); }   // from a light page: what an init script writes does not survive a reload
  await p.goto('file://' + path.join(ROOT, page)); if (wait) await ready(p); p.errors = errors; p.requests = requests; p.shot = n => p.screenshot({ path: path.join(OUT, n + '.png') }); return p;
};
/* waits until something becomes true, up to eight seconds: a busy computer must not make a test fail */
exports.until = (p, f, arg, ms = 8000) => p.waitForFunction(f, arg, { timeout: ms, polling: 50 }).then(() => true, () => false);
/* small test runner: ok(name, value) prints a line and remembers failures */
exports.check = title => { let bad = 0; const ok = (n, v, more = '') => { if (!v) bad++; console.log(`${v ? 'ok  ' : 'FAIL'}  ${title}: ${n}${more !== '' ? '  ' + more : ''}`); return v; }; ok.end = () => { process.exitCode = bad ? 1 : process.exitCode; }; return ok; };
/* runs the jobs n at a time and closes each page when its job is done: many open pages slow each other down */
exports.some = async (jobs, n = 2) => { const out = [], left = jobs.map((f, i) => [f, i]); await Promise.all(Array.from({ length: n }, async () => { while (left.length) { const [f, i] = left.shift(), p = await f(); out[i] = p; await p.close(); } })); return out; };
