// Builds the single-file game: node build.mjs  ->  index.html
import { readFileSync as rd, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const dir = fileURLToPath(new URL('.', import.meta.url)), at = p => dir + p;
const files = readdirSync(at('src')).filter(f => /^[0-8]\d-.*\.js$/.test(f)).sort();
const code = files.map(f => rd(at('src/' + f), 'utf8').trim()).join('\n\n');
const three = rd(at('vendor/three-0.149.0.min.js'), 'utf8').trim(), font = rd(at('vendor/overpass-latin-variable.woff2')).toString('base64');
for (const [n, t] of [['game', code], ['three', three]]) if (/<\/script/i.test(t) || /<!--/.test(t)) throw new Error('closing tag inside ' + n);
const icon = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><rect width='64' height='64' rx='13' fill='#0a5a41'/><rect x='4' y='4' width='56' height='56' rx='9.500' fill='none' stroke='#f4f2e8' stroke-width='3'/><path d='M14 17h36M18 25h28M23 33h20M27 41h13M31 49h6' stroke='#f4f2e8' stroke-width='5' stroke-linecap='round'/></svg>`.replace('9.500', '9.5');
const about = 'Storm Chaser is a first-person, open-world 3D storm-chasing game for phones and computers, fully in English. Live in your own house, drive or walk out whenever you like, photograph tornadoes, farms and landmarks, and get paid for every picture on the spot. Storms arrive by themselves, day and night, in three regions. Nine vehicles with cockpits, seven kinds of tornado, a drone, probes, a storm map, and homes with a dog, a working TV and dozens of things to use and throw. It runs offline and saves progress on the device.';
const dev = process.argv.includes('--dev'), out = dev ? 'test/dev.html' : 'index.html', hook = dev ? '\nwindow.dev = s => eval(s);' : '';   // the dev build lets tests look inside
const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Storm Chaser</title>
<meta name="claude:search" content="${about}">
<meta name="description" content="${about}">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#10181a">
<meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<link rel="icon" href="data:image/svg+xml,${encodeURIComponent(icon)}">
<style>
@font-face{font-family:Overpass;font-weight:100 900;font-display:block;src:url(data:font/woff2;base64,${font}) format('woff2')}
${rd(at('src/style.css'), 'utf8').trim()}
</style>
</head>
<body>
${rd(at('src/page.html'), 'utf8').trim()}
<script>/* three.js 0.149.0, MIT license, threejs.org */
${three}
</script>
<script>
(() => {
'use strict';
${code}${hook}
})();
</script>
</body>
</html>
`;
writeFileSync(at(out), html); console.log(`${out}: ${(html.length / 1024).toFixed(0)} KB, ${files.length} modules, ${code.split('\n').length} lines of game code`);
