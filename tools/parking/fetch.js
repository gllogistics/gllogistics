// GL Logistics — refresh of truck-parking sources for the «TIR парковки» map layers.
// usage: node tools/parking/fetch.js [de] [osm] [dkv] [travis] [lkw] [fr] [sistrans] [kamo] [countries] [workshops]   (no args = all)
// OSM_CC=RU,BY node tools/parking/fetch.js osm   — only these countries
// Writes raw source files into tools/parking/cache/. Each source is independent: a failure is logged and the
// previous cache file is kept, so build-rest.js always has something to build from.
// Bosch Secure Truck Parking has no fetcher: its list (data/bosch.txt) is read from the public map page in a browser.
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const CACHE = path.join(__dirname, 'cache');
fs.mkdirSync(CACHE, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const save = (name, data) => { fs.writeFileSync(path.join(CACHE, name), typeof data === 'string' || Buffer.isBuffer(data) ? data : JSON.stringify(data)); };
const UA = { 'User-Agent': 'gl-parking-map/1.0 (gllogistics.org)' };
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);

// Germany: Autobahn GmbH open data, truck rest areas on every motorway
async function de() {
  const roads = (await fetch('https://verkehr.autobahn.de/o/autobahn/', { headers: UA }).then(r => r.json())).roads;
  const all = {};
  for (const r of roads) {
    try { const j = await fetch('https://verkehr.autobahn.de/o/autobahn/' + encodeURIComponent(r) + '/services/parking_lorry', { headers: UA }).then(x => x.json());
      for (const p of j.parking_lorry || []) all[p.identifier] = { ...p, road: r }; } catch (e) { log('de: road', r, e.message); }
    await sleep(150);
  }
  const list = Object.values(all);
  if (list.length < 1000) throw new Error('only ' + list.length + ' rest areas, keeping old file');
  save('de_lorry.json', list); return list.length;
}

// OpenStreetMap: truck parkings (the «P» on the map) per country, via a public Overpass server
async function osm() {
  const SERVERS = ['https://maps.mail.ru/osm/tools/overpass/api/interpreter', 'https://overpass-api.de/api/interpreter'];
  const out = {};
  const LIST = process.env.OSM_CC ? process.env.OSM_CC.split(',') : ['TR', 'BG', 'RO', 'HU', 'SK', 'CZ', 'PL', 'SI', 'HR', 'IT', 'FR', 'ES', 'RU', 'BY', 'KZ', 'GE', 'AM', 'AZ'];
  // Russia is too big for one query: European part and the Urals in 6 tiles (s,w,n,e), merged by OSM id
  const TILES = { RU: [[41, 27, 50, 45], [50, 27, 56, 45], [56, 27, 62, 45], [41, 45, 50, 62], [50, 45, 56, 62], [56, 45, 62, 62]] };
  const all = [];
  for (const cc of LIST) for (const t of TILES[cc] || [null]) all.push([cc, t]);
  const parts = {};
  for (const [cc, tile] of all) {
    const f = tile ? `(area.a)(${tile.join(',')})` : '(area.a)';
    const q = `[out:json][timeout:250];area["ISO3166-1"="${cc}"][admin_level=2]->.a;(nwr["amenity"="parking"]["hgv"~"^(designated|yes)$"]${f};nwr["amenity"="parking"]["parking"="truck"]${f};nwr["highway"~"^(rest_area|services)$"]["hgv"~"^(designated|yes)$"]${f};);out center tags;`;
    let ok = false;
    for (let t = 0; t < 6 && !ok; t++) {
      const s = SERVERS[t % SERVERS.length];
      try {
        const r = await fetch(s, { method: 'POST', headers: { ...UA, 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'data=' + encodeURIComponent(q), signal: AbortSignal.timeout(280000) });
        const txt = await r.text();
        if (r.ok && txt.trim().startsWith('{')) { const e = JSON.parse(txt).elements || [];
          if (parts[cc] !== null) (parts[cc] = parts[cc] || []).push(...e); ok = true; break; }
        log('osm', cc, 'HTTP', r.status);
      } catch (e) { log('osm', cc, e.message); }
      await sleep(20000);
    }
    if (!ok) { out[cc] = 'failed (old file kept)'; parts[cc] = null; }
    else if (parts[cc] !== null && all.filter(x => x[0] === cc).pop()[1] === tile) {
      // last tile of this country: save if every tile succeeded
      const e = [...new Map(parts[cc].map(x => [x.type + x.id, x])).values()];
      const oldF = path.join(CACHE, 'osm_' + cc + '.json');
      const old = fs.existsSync(oldF) ? JSON.parse(fs.readFileSync(oldF, 'utf8')).length : 0;
      if (e.length === 0 && old > 0) out[cc] = 'empty answer, old file kept';
      else { save('osm_' + cc + '.json', e); out[cc] = e.length; }
    }
    await sleep(3000);
  }
  return out;
}

// OpenStreetMap: truck workshops (repair, tyres, dealer service), truck parts and battery shops, towing / roadside help, per country, for the «Мастерские» layer (owner's ask 2026-12-21)
// WS_CC=AM,GE node tools/parking/fetch.js workshops   — only these countries
const WS_CC = ['TR', 'BG', 'RO', 'HU', 'SK', 'CZ', 'PL', 'DE', 'AT', 'SI', 'HR', 'IT', 'FR', 'ES', 'PT', 'GR', 'NL', 'BE', 'LU', 'DK', 'SE', 'LT', 'LV', 'EE',
  'RU', 'BY', 'KZ', 'GE', 'AM', 'AZ'];
async function workshops() {
  const SERVERS = ['https://overpass-api.de/api/interpreter', 'https://maps.mail.ru/osm/tools/overpass/api/interpreter'];
  const LIST = process.env.WS_CC ? process.env.WS_CC.split(',') : WS_CC;
  const TILES = { RU: [[41, 19, 56, 45], [56, 19, 70, 45], [41, 45, 56, 70], [56, 45, 75, 70], [41, 70, 78, 110], [41, 110, 78, 180]] };
  const oldF = path.join(CACHE, 'osm_workshops.json');
  const prev = fs.existsSync(oldF) ? JSON.parse(fs.readFileSync(oldF, 'utf8')) : {};
  const out = {}, res = { ...prev };
  // the truck word in the name, in the languages of the countries above
  const TRUCK = 'truck|lkw|nutzfahrzeug|tir|tır|kamyon|грузов|камаз|ciężar|ciezar|camion|vrachtwagen|kamion|nákladn|teherautó|kravtransport|sunkvež|kravas|veoauto|lastbil|φορτηγ|բեռնատ|სატვირთ|yük';
  for (const cc of LIST) {
    const got = new Map(); let ok = true;
    for (const tile of TILES[cc] || [null]) {
      const f = tile ? `(area.a)(${tile.join(',')})` : '(area.a)';
      const q = `[out:json][timeout:250];area["ISO3166-1"="${cc}"][admin_level=2]->.a;(` +
        `nwr["shop"="truck_repair"]${f};nwr["shop"="truck"]${f};` +
        `nwr["shop"~"^(car_repair|tyres)$"]["hgv"~"^(yes|designated)$"]${f};` +
        `nwr["shop"~"^(car_repair|tyres)$"]["service:vehicle:truck_repair"="yes"]${f};` +
        `nwr["shop"~"^(car_repair|tyres)$"]["service:vehicle:hgv"="yes"]${f};` +
        `nwr["shop"~"^(car_repair|tyres|car_parts)$"]["name"~"${TRUCK}",i]${f};` +
        `nwr["shop"="car_parts"]["hgv"~"^(yes|designated)$"]${f};nwr["shop"="batteries"]${f};` +
        `nwr["service:vehicle:towing"="yes"]${f};nwr["shop"="car_repair"]["service:vehicle:breakdown_service"="yes"]${f};nwr["amenity"="vehicle_recovery"]${f};` +
        `);out center tags;`;
      let done = false;
      for (let t = 0; t < 6 && !done; t++) {
        try {
          const r = await fetch(SERVERS[t % SERVERS.length], { method: 'POST', headers: { ...UA, 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'data=' + encodeURIComponent(q), signal: AbortSignal.timeout(280000) });
          const txt = await r.text();
          if (r.ok && txt.trim().startsWith('{')) { for (const e of JSON.parse(txt).elements || []) got.set(e.type + e.id, e); done = true; break; }
          log('workshops', cc, 'HTTP', r.status);
        } catch (e) { log('workshops', cc, e.message); }
        await sleep(15000);
      }
      if (!done) { ok = false; break; }
      await sleep(2000);
    }
    if (!ok) { out[cc] = 'failed (old list kept)'; continue; }
    const list = [...got.values()];
    if (!list.length && (prev[cc] || []).length) { out[cc] = 'empty answer, old list kept'; continue; }
    res[cc] = list; out[cc] = list.length;
    save('osm_workshops.json', res);   // after every country, so a later failure keeps what is done
  }
  return out;
}

// DKV Maps: public map (no login), truck-suitable parking stations; added at the owner's request
async function dkv() {
  const U = 'https://my.dkv-mobility.com/apidnext/web-maps/api/pois/search/station-list/v1';
  const out = []; let total = 1;
  for (let p = 1; p <= total && p <= 40; p++) {
    const body = { page: p, pageSize: 100, location: { latitude: 47, longitude: 15 }, upperLeftLat: 55.2, upperLeftLong: -9.6, lowerRightLat: 35.8, lowerRightLong: 45,
      filters: [{ id: 'parking_station' }], isSuitableForTrucks: true, withNovofleetAcceptance: false };
    const r = await fetch(U, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    if (!r.ok) throw new Error('HTTP ' + r.status + ' on page ' + p);
    const j = await r.json(); total = j.totalPages || total; (j.pois || []).forEach(x => out.push(x));
    await sleep(2000);
  }
  if (out.length < 500) throw new Error('only ' + out.length + ', keeping old file');
  save('dkv.json', out); return out.length;
}

// TRAVIS: the public map page on yourtravis.com embeds all locations; keep those with parking
async function travis() {
  const h = await fetch('https://www.yourtravis.com/map/en/', { headers: { 'User-Agent': 'Mozilla/5.0' } }).then(r => r.text());
  const i = h.indexOf('mapData = '); if (i < 0) throw new Error('mapData not found on the page');
  let d = 0, j = i + 10; for (; j < h.length; j++) { if (h[j] === '{') d++; else if (h[j] === '}') { d--; if (d === 0) { j++; break; } } }
  const park = JSON.parse(h.slice(i + 10, j)).locations.filter(l => (l.services || []).includes('parking'));
  if (park.length < 300) throw new Error('only ' + park.length + ', keeping old file');
  save('travis.json', park); return park.length;
}

// LKW WALTER: secure parkings PDF that LKW WALTER publishes for its carriers
async function lkw() {
  const pdf = path.join(CACHE, 'lkw_list.pdf');
  const r = await fetch('https://catalog.walter-group.com/catalog/LKW_WALTER/EN/catalogs/Liste_Parkplaetze/pdf/Liste_Parkplaetze.pdf');
  if (!r.ok) throw new Error('HTTP ' + r.status);
  fs.writeFileSync(pdf, Buffer.from(await r.arrayBuffer()));
  const raw = path.join(CACHE, 'lkw_rows_raw.json');
  execFileSync('python', ['-I', path.join(__dirname, 'lkw_parse.py'), pdf, raw], { stdio: 'inherit' });
  let rows = JSON.parse(fs.readFileSync(raw, 'utf8'));
  // pypdf loses some umlauts (U+FFFD); restore them from pdftotext output when available
  try {
    const txtFile = path.join(CACHE, 'lkw_list.txt');
    execFileSync('pdftotext', ['-enc', 'UTF-8', '-layout', pdf, txtFile]);
    const txt = fs.readFileSync(txtFile, 'utf8');
    const cells = [...new Set(txt.split(/\r?\n/).flatMap(l => l.split(/\s{2,}/).map(s => s.trim())).filter(Boolean))];
    const words = [...new Set(txt.split(/[\s,;]+/).filter(Boolean))];
    const pat = s => new RegExp('^' + s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/�/g, '.') + '$');
    const fix = s => typeof s !== 'string' || !s.includes('�') ? s : (cells.find(c => pat(s).test(c)) || s.split(' ').map(w => w.includes('�') ? (words.find(x => pat(w).test(x)) || w.replace(/�/g, '?')) : w).join(' '));
    rows = rows.map(r => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, fix(v)])));
  } catch (e) { log('lkw: pdftotext not available, umlauts may be broken:', e.message); }
  if (rows.length < 100) throw new Error('only ' + rows.length + ' rows, keeping old file');
  save('lkw_rows.json', rows); return rows.length;
}

// France: Bison Futé (Ministère des Transports) static data on truck rest areas of the toll motorways
// (réseau concédé), xlsx, Licence Ouverte Etalab. Page: https://www.bison-fute.gouv.fr/action-e.html
function unzip(buf) { // minimal zip reader (stored/deflate), enough for xlsx
  const zlib = require('zlib'), out = {};
  let e = buf.length - 22; while (e >= 0 && buf.readUInt32LE(e) !== 0x06054b50) e--;
  if (e < 0) throw new Error('not a zip');
  let p = buf.readUInt32LE(e + 16);
  for (let i = buf.readUInt16LE(e + 10); i--;) {
    const method = buf.readUInt16LE(p + 10), size = buf.readUInt32LE(p + 20), nl = buf.readUInt16LE(p + 28), xl = buf.readUInt16LE(p + 30), cl = buf.readUInt16LE(p + 32);
    const name = buf.toString('utf8', p + 46, p + 46 + nl), lh = buf.readUInt32LE(p + 42);
    const start = lh + 30 + buf.readUInt16LE(lh + 26) + buf.readUInt16LE(lh + 28), data = buf.subarray(start, start + size);
    out[name] = method === 8 ? zlib.inflateRawSync(data) : data;
    p += 46 + nl + xl + cl;
  }
  return out;
}
function xlsxRows(buf) {
  const z = unzip(buf), dec = s => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
  const ss = [...String(z['xl/sharedStrings.xml'] || '').matchAll(/<si>([\s\S]*?)<\/si>/g)].map(m => dec([...m[1].matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map(t => t[1]).join('')));
  const rows = [];
  for (const r of String(z['xl/worksheets/sheet1.xml']).matchAll(/<row[^>]*>([\s\S]*?)<\/row>/g)) {
    const row = {};
    for (const c of r[1].matchAll(/<c r="([A-Z]+)\d+"([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const v = (c[3] || '').match(/<v>([\s\S]*?)<\/v>/), t = (c[3] || '').match(/<t[^>]*>([\s\S]*?)<\/t>/);
      const val = / t="s"/.test(c[2]) && v ? ss[+v[1]] : v ? dec(v[1]) : t ? dec(t[1]) : '';
      if (String(val).trim() !== '') row[c[1]] = String(val).trim();
    }
    if (Object.keys(row).length) rows.push(row);
  }
  return rows;
}
async function fr() {
  const r = await fetch('https://www.bison-fute.gouv.fr/IMG/xlsx/Donnees_statiques_aire_PL_2025_SCA.xlsx', { headers: UA });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const list = [];
  for (const x of xlsxRows(Buffer.from(await r.arrayBuffer()))) {
    const m = String(x.B || '').match(/^\s*(-?\d+(?:\.\d+)?)\s*[,;]\s*(-?\d+(?:\.\d+)?)\s*$/);
    if (!m || !x.A) continue;
    list.push({ name: x.A, lat: +m[1], lon: +m[2], road: x.C || '', free: x.D || '', secure: x.E || '', paid: x.F || '', price: x.G || '', operator: x.H || '' });
  }
  if (list.length < 200) throw new Error('only ' + list.length + ' rest areas, keeping old file');
  save('fr_pl.json', list); return list.length;
}

// SISTRANS: a public Google My Maps map of truck parks shared with GL by a fellow carrier (free, paid, guarded, near Amazon sites)
async function sistrans() {
  const r = await fetch('https://www.google.com/maps/d/kml?mid=1X8xQSUjwXwng9zO7HrtPXiOa8pAmTGU&forcekml=1', { headers: { 'User-Agent': 'Mozilla/5.0' } });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const xml = await r.text();
  const un = s => String(s || '').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
  const KEEP = { 'niestrzeżone - bezpłatne': 'free', 'niestrzeżone - płatne': 'paid', 'strzeżone - płatne': 'guarded', 'Alternative Parking List Amazon': 'amazon' };
  const out = [];
  for (const f of xml.split('<Folder>').slice(1)) {
    const fname = un((f.match(/<name>([\s\S]*?)<\/name>/) || [])[1]).replace(/[^\p{L}\p{N} -]/gu, '').trim();
    const kind = Object.entries(KEEP).find(([k]) => fname.includes(k)); if (!kind) continue;
    for (const pm of f.split('<Placemark>').slice(1)) {
      const c = (pm.match(/<coordinates>\s*([-\d.]+),([-\d.]+)/) || []); if (!c[1]) continue;
      const data = {}; for (const m of pm.matchAll(/<Data name="([^"]*)">\s*<value>([\s\S]*?)<\/value>/g)) data[un(m[1])] = un(m[2]).replace(/ /g, ' ').trim();
      out.push({ k: kind[1], name: un((pm.match(/<name>([\s\S]*?)<\/name>/) || [])[1]).trim(), lat: +c[2], lon: +c[1],
        desc: un((pm.match(/<description>([\s\S]*?)<\/description>/) || [])[1]).replace(/<br\s*\/?>/g, '\n').replace(/<[^>]+>/g, '').trim(), data });
    }
  }
  if (out.length < 500) throw new Error('only ' + out.length + ' points, keeping old file');
  save('sistrans.json', out); return out.length;
}

// Fraunhofer ISI / KAMO «European Truck Parking Locations» (Zenodo record 14643147, CC BY 4.0): CSV of truck parking
// locations along the TEN-T network in the EU, EFTA and the UK. A versioned dataset, rarely changes.
async function kamo() {
  const r = await fetch('https://zenodo.org/api/records/14643147/files/truckParkingLocationsEurope_N13323_v04.csv/content', { headers: UA });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const rows = (await r.text()).trim().split(/\r?\n/), head = rows.shift().split(';');
  const out = rows.map(l => { const v = l.split(';'), o = {}; head.forEach((h, i) => { if (h) o[h] = v[i]; }); return o; })
    .filter(x => isFinite(+x.lat) && isFinite(+x.lon) && x.country);
  if (out.length < 10000) throw new Error('only ' + out.length + ' locations, keeping old file');
  save('kamo.json', out); return out.length;
}

// country borders for locating Bosch points
async function countries() {
  const r = await fetch('https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/countries-50m.json');
  if (!r.ok) throw new Error('HTTP ' + r.status);
  save('countries-50m.json', await r.text()); return 'ok';
}

(async () => {
  const steps = { countries, de, osm, dkv, travis, lkw, fr, sistrans, kamo, workshops };
  const want = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(steps);
  const report = {};
  for (const k of want) {
    if (!steps[k]) { report[k] = 'unknown source'; continue; }
    if (k === 'countries' && fs.existsSync(path.join(CACHE, 'countries-50m.json'))) { report[k] = 'cached'; continue; }
    log('source', k);
    try { report[k] = await steps[k](); } catch (e) { report[k] = 'FAILED: ' + e.message; }
  }
  console.log(JSON.stringify(report, null, 1));
})();
