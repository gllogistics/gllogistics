// Fills a/o (lat/lon) of places in data/workshops_seed.json that have only an address (q), via Nominatim (1 request a second, their rule).
// usage: node tools/parking/geocode-seed.js
const fs = require('fs');
const path = require('path');
const F = path.join(__dirname, 'data', 'workshops_seed.json');
const j = JSON.parse(fs.readFileSync(F, 'utf8'));
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  let n = 0;
  for (const x of j.items) {
    if (typeof x.a === 'number' || !x.q) continue;
    try {
      const r = await fetch('https://nominatim.openstreetmap.org/search?format=json&limit=1&q=' + encodeURIComponent(x.q), { headers: { 'User-Agent': 'gl-parking-map/1.0 (gllogistics.org)' } });
      const a = await r.json();
      if (a.length) { x.a = +(+a[0].lat).toFixed(5); x.o = +(+a[0].lon).toFixed(5); n++; console.log('ok', x.n, x.a, x.o, a[0].display_name.slice(0, 80)); }
      else console.log('not found', x.n, x.q);
    } catch (e) { console.log('error', x.n, e.message); }
    await sleep(1100);
  }
  fs.writeFileSync(F, JSON.stringify(j, null, 1) + '\n');
  console.log('geocoded', n);
})();
