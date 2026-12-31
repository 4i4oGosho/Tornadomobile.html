// builds the game and runs every test, a few at a time: node test/all.cjs
const { spawn, execFileSync } = require('child_process'), path = require('path'), root = path.join(__dirname, '..');
for (const a of [[], ['--dev']]) process.stdout.write(execFileSync('node', [path.join(root, 'build.mjs'), ...a]));
const list = ['world', 'doors', 'devices', 'layout', 'home', 'things prairie', 'things desert', 'things nomad', 'flow', 'monkey', 'foot', 'touch', 'keys', 'photos', 'gamepad', 'closing', 'saves', 'hosted', 'turn', 'app', 'gear', 'trouble'], t0 = Date.now(); let bad = 0, n = 0, open = 0;
const next = () => {
  const k = list.shift(); if (!k) { if (!open) { console.log(`${n} checks, ${bad ? bad + ' FAILED' : 'all fine'}, ${((Date.now() - t0) / 1000).toFixed(0)} s`); process.exit(bad ? 1 : 0); } return; }
  open++; const [file, ...args] = k.split(' '), p = spawn('node', [path.join(__dirname, file + '.cjs'), ...args]); let out = ''; p.stdout.on('data', d => { out += d; }); p.stderr.on('data', d => { out += d; }); const stop = setTimeout(() => p.kill(), 110000);
  p.on('close', c => { clearTimeout(stop); open--; const L = out.split('\n'), good = L.filter(l => /^ok /.test(l)).length, f = L.filter(l => /^FAIL/.test(l)).length; n += good + f; bad += f || (c ? 1 : 0); console.log(`${c || f ? 'FAIL' : 'ok  '}  ${k}: ${good} of ${good + f}`); if (c || f) console.log(out.trim()); next(); });
};
const many = Math.max(2, Math.min(4, require('os').cpus().length - 1)); for (let i = 0; i < many; i++) next();
