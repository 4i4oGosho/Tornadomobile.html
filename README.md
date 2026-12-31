# Storm Chaser

A first-person, open-world storm-chasing game in one HTML file. Three.js, no network, no assets to download.

- `node build.mjs` builds `index.html`. Open it in any browser with WebGL2.
- `bash android/build.sh` wraps the same file into an Android app. What it needs is written at the top of the script.
- `node test/all.cjs` runs the tests (needs Playwright with Chromium).

Three.js is under the MIT license and the Overpass font under the SIL Open Font License, see `vendor/`. This is a fan-made game: the real chase vehicles it is modeled on belong to their owners, who are not affiliated with it.
