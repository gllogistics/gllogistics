// Builds workshops.json — help for a truck on the road: workshops, tyre service, parts and battery shops, roadside help / towing —
// for the «Мастерские» layers of the site and the drivers app.
// usage: node tools/parking/build-workshops.js <out workshops.json>
// Input: tools/parking/cache/osm_workshops.json (filled by `node tools/parking/fetch.js workshops`) and tools/parking/data/workshops_seed.json
// (places found by hand or by the daily web search: drivers' chats, forums, social pages — they win over OSM points nearby).
// Short keys like rest-areas.json: n name ('' = no name, the app shows its own word for it), c country (Russian), w town/street,
// a/o lat/lon, k 'repair' | 'tyre' | 'parts' | 'help', sv services ['tyre','repair','dealer','battery','tow','24'], h opening hours (OSM syntax), ph phone, b brand,
// u OSM id, or s source link for a seed place.
const fs = require('fs');
const path = require('path');
const CACHE = path.join(__dirname, 'cache');
const OUT = process.argv[2] || 'workshops.json';
const RU = { TR: 'Турция', BG: 'Болгария', RO: 'Румыния', HU: 'Венгрия', SK: 'Словакия', CZ: 'Чехия', PL: 'Польша', DE: 'Германия', AT: 'Австрия', SI: 'Словения',
  HR: 'Хорватия', IT: 'Италия', FR: 'Франция', ES: 'Испания', PT: 'Португалия', GR: 'Греция', NL: 'Нидерланды', BE: 'Бельгия', LU: 'Люксембург', DK: 'Дания',
  SE: 'Швеция', LT: 'Литва', LV: 'Латвия', EE: 'Эстония', RU: 'Россия', BY: 'Беларусь', KZ: 'Казахстан', GE: 'Грузия', AM: 'Армения', AZ: 'Азербайджан' };
const OSM = path.join(CACHE, 'osm_workshops.json');
const src = fs.existsSync(OSM) ? JSON.parse(fs.readFileSync(OSM, 'utf8')) : {};   // no OSM list yet: only the seed places
const r5 = x => +(+x).toFixed(5);
const clean = s => String(s || '').replace(/\s+/g, ' ').trim();
const items = [], count = {}, seen = new Map();
const HELP = /tractari|tractări|towing|abschlepp|pannenhilfe|эвакуат|пътна помощ|репатр|çekici|cekici|holowan|pomoc drogowa|assistance|road ?help|asistenta|asistență|non ?stop|mobil/i;
const BATT = /batter|акумул|аккумул|akü|aku\b|akumul|baterii|batterie/i;
// seed places first: OSM points of the same kind within 60 m of one are the same place
const SEED = path.join(__dirname, 'data', 'workshops_seed.json');
const seeds = fs.existsSync(SEED) ? JSON.parse(fs.readFileSync(SEED, 'utf8')).items.filter(x => typeof x.a === 'number' && typeof x.o === 'number') : [];
// phones / hours found later for OSM places that had none: data/workshops_fill.json {"<OSM id like n123>": {"ph": "...", "h": "...", "s": "<where found>"}}
const FILL = path.join(__dirname, 'data', 'workshops_fill.json');
const fill = fs.existsSync(FILL) ? JSON.parse(fs.readFileSync(FILL, 'utf8')).items || {} : {};
const nearSeed = (a, o, k) => seeds.some(x => x.k === k && Math.abs(x.a - a) < 0.0006 && Math.abs(x.o - o) < 0.0009);
for (const x of seeds) { const { note, q, added, ...it } = x; items.push(it); count.seed = (count.seed || 0) + 1; }
const CAR_ONLY = /(^|\W)(легков|pkw|car wash|автомойк|детейлинг|detailing)/i;
for (const [cc, list] of Object.entries(src)) {
  const c = RU[cc]; if (!c || !Array.isArray(list)) continue;
  for (const e of list) {
    const t = e.tags || {}, a = e.lat ?? (e.center && e.center.lat), o = e.lon ?? (e.center && e.center.lon);
    if (a == null || o == null) continue;
    if (['private', 'no'].includes(t.access) || t.disused || t['disused:shop'] || t.hgv === 'no') continue;
    const name = clean(t.name || t['name:en'] || '');
    // a car service with a truck word only in the name: keep it unless the name says it is for cars
    if (t.shop !== 'truck_repair' && t.shop !== 'truck' && CAR_ONLY.test(name)) continue;
    // the same workshop drawn twice (node + building) — once
    const key = Math.round(a * 2000) + ':' + Math.round(o * 2000) + ':' + name.toLowerCase();
    if (seen.has(key)) continue; seen.set(key, 1);
    const tyre = t.shop === 'tyres' || t['service:vehicle:tyres'] === 'yes';
    const help = t['service:vehicle:towing'] === 'yes' || t['service:vehicle:breakdown_service'] === 'yes' || t.amenity === 'vehicle_recovery' || (t.shop === 'car_repair' && HELP.test(name));
    const k = help ? 'help' : t.shop === 'car_parts' || t.shop === 'batteries' ? 'parts' : t.shop === 'tyres' ? 'tyre' : 'repair';
    if (nearSeed(a, o, k)) continue;
    const sv = [];
    if (tyre) sv.push('tyre');
    if (['car_repair', 'truck_repair', 'truck'].includes(t.shop) || t['service:vehicle:truck_repair'] === 'yes' || t['service:vehicle:repairs'] === 'yes') sv.push('repair');
    if (t.shop === 'truck') sv.push('dealer');
    if (t.shop === 'batteries' || t['service:vehicle:batteries'] === 'yes' || BATT.test(name)) sv.push('battery');
    if (help) sv.push('tow');
    const h = clean(t.opening_hours || (fill[e.type[0] + e.id] || {}).h).slice(0, 80);
    if (/^24\/7$/.test(h)) sv.push('24');
    const town = clean(t['addr:city'] || t['addr:place'] || t['addr:town'] || t['addr:village'] || '');
    const street = clean([t['addr:street'], t['addr:housenumber']].filter(Boolean).join(' '));
    const f = fill[e.type[0] + e.id] || {};
    const ph = clean(t.phone || t['contact:phone'] || t['contact:mobile'] || t.mobile || t['phone:mobile'] || t['contact:whatsapp'] || f.ph || '').split(/[;,]/)[0].slice(0, 30);
    const b = clean(t.brand || '').slice(0, 40);
    items.push({ n: name.slice(0, 90), c, w: [town, street].filter(Boolean).join(', ').slice(0, 120), a: r5(a), o: r5(o), k,
      ...(sv.length ? { sv } : {}), ...(h && h !== '24/7' ? { h } : {}), ...(ph ? { ph } : {}), ...(b && b !== name ? { b } : {}), u: e.type[0] + e.id });
    count[cc] = (count[cc] || 0) + 1;
  }
}
fs.writeFileSync(OUT, JSON.stringify({ updated: new Date().toISOString().slice(0, 10), items }));
console.log('workshops', items.length, JSON.stringify(count), (fs.statSync(OUT).size / 1024).toFixed(0) + 'KB');
