// Data for the drivers app, one file per country (owner 2026-12-22: a driver ticks the countries he drives in, the phone loads only those).
// Reads truck-parking.json, rest-areas.json, workshops.json and i18n/parking-<lang>.json, writes app-data/:
//   index.json        {updated, c: {CC: {n: places, v: version, g: [map cells with places]}}, t: {lang: {CC: version}}}
//   <CC>.json         {updated, stops, items, ws} — the same records as in the big files, only this country
//   t/<lang>/<CC>.json {"t": {"<ru>": "<translation>"}} — only the texts this country uses
// A map cell is half a degree: (floor((lat+90)*2))*1000 + floor((lon+180)*2) — the same formula is in the app (www/app.js).
// Run by .github/workflows/app-data.yml after every change of the source files:  node tools/parking/split-app.js
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const ROOT = path.join(__dirname, '..', '..'), OUT = path.join(ROOT, 'app-data');
const read = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
const CC = { 'Армения': 'AM', 'Грузия': 'GE', 'Азербайджан': 'AZ', 'Турция': 'TR', 'Иран': 'IR', 'Россия': 'RU', 'Беларусь': 'BY', 'Украина': 'UA', 'Молдова': 'MD',
  'Казахстан': 'KZ', 'Узбекистан': 'UZ', 'Кыргызстан': 'KG', 'Киргизия': 'KG', 'Таджикистан': 'TJ', 'Туркменистан': 'TM', 'Китай': 'CN', 'Монголия': 'MN',
  'Польша': 'PL', 'Литва': 'LT', 'Латвия': 'LV', 'Эстония': 'EE', 'Финляндия': 'FI', 'Германия': 'DE', 'Австрия': 'AT', 'Швейцария': 'CH', 'Чехия': 'CZ', 'Словакия': 'SK',
  'Венгрия': 'HU', 'Румыния': 'RO', 'Болгария': 'BG', 'Сербия': 'RS', 'Северная Македония': 'MK', 'Албания': 'AL', 'Босния и Герцеговина': 'BA', 'Черногория': 'ME', 'Косово': 'XK',
  'Хорватия': 'HR', 'Словения': 'SI', 'Греция': 'GR', 'Италия': 'IT', 'Франция': 'FR', 'Бельгия': 'BE', 'Нидерланды': 'NL', 'Люксембург': 'LU', 'Дания': 'DK', 'Швеция': 'SE',
  'Норвегия': 'NO', 'Испания': 'ES', 'Португалия': 'PT', 'Великобритания': 'GB', 'Ирландия': 'IE', 'Марокко': 'MA', 'Сирия': 'SY', 'Кипр': 'CY', 'Мальта': 'MT', 'Лихтенштейн': 'LI' };
const cell = (a, o) => Math.floor((a + 90) * 2) * 1000 + Math.floor((o + 180) * 2);
const ver = s => crypto.createHash('sha1').update(s).digest('hex').slice(0, 8);

const base = read('truck-parking.json'), rest = read('rest-areas.json'), ws = read('workshops.json');
const by = {}, unknown = {};
const add = (part, name, x, a, o) => {
  const c = CC[name]; if (!c) { unknown[name] = (unknown[name] || 0) + 1; return; }
  const b = by[c] = by[c] || { stops: [], items: [], ws: [], g: new Set() }; b[part].push(x); b.g.add(cell(a, o));
};
base.stops.forEach(s => add('stops', s.country, s, s.lat, s.lon));
rest.items.forEach(x => add('items', x.c, x, x.a, x.o));
ws.items.forEach(x => add('ws', x.c, x, x.a, x.o));
// a country without a code would silently disappear from the app
if (Object.keys(unknown).length) { console.error('No country code for:', unknown, '— add it to CC here and to www/mycountries.js in the app'); process.exit(1); }

fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(path.join(OUT, 't'), { recursive: true });
const idx = { updated: base.updated || '', c: {}, t: {} };
for (const c of Object.keys(by).sort()) {
  const b = by[c], body = JSON.stringify({ stops: b.stops, items: b.items, ws: b.ws });   // the date is only in the index: an unchanged country keeps its version
  fs.writeFileSync(path.join(OUT, c + '.json'), body);
  idx.c[c] = { n: b.stops.length + b.items.length + b.ws.length, v: ver(body), g: [...b.g].sort((x, y) => x - y) };
}
for (const f of fs.readdirSync(path.join(ROOT, 'i18n')).sort()) {
  const m = f.match(/^parking-(\w+)\.json$/); if (!m) continue;
  const T = read('i18n/' + f).t || {}, l = m[1]; idx.t[l] = {}; fs.mkdirSync(path.join(OUT, 't', l));
  for (const c of Object.keys(by).sort()) {
    const b = by[c], t = {}, use = s => { if (s && T[s]) t[s] = T[s]; };
    b.stops.forEach(s => { use(s.name); use(s.where); use(s.note); use(s.price); });
    b.items.forEach(x => { use(x.n); use(x.w); use(x.f); use(x.p); });
    b.ws.forEach(x => { use(x.n); use(x.c + (x.w ? ', ' + x.w : '')); });
    const body = JSON.stringify({ t }); fs.writeFileSync(path.join(OUT, 't', l, c + '.json'), body); idx.t[l][c] = ver(body);
  }
}
fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify(idx));
console.log(Object.entries(idx.c).map(([c, x]) => c + ' ' + x.n).join(', '), '| total', Object.values(idx.c).reduce((s, x) => s + x.n, 0));
