// GLL drivers assistant — stage 1: TIR parking (nearby list + map, offline copy), trip calculator, language by region.
(function () {
  'use strict';
  // in the native app and in the web version hosted elsewhere — absolute address; on gllogistics.org (and local test) — same origin
  const NATIVE = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
  const SITE = !NATIVE && /(^|\.)gllogistics\.org$|^localhost$|^127\.0\.0\.1$/.test(location.hostname) ? '' : 'https://gllogistics.org';
  const $ = id => document.getElementById(id);
  const t = k => I18N.t(k);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const dist = (a, b) => { const r = Math.PI / 180, dLat = (b[0] - a[0]) * r, dLon = (b[1] - a[1]) * r;
    const x = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLon / 2) ** 2; return 12742 * Math.asin(Math.sqrt(x)); };
  // country names in the data are Russian; show them in the interface language
  const CC = { 'Турция': 'TR', 'Болгария': 'BG', 'Румыния': 'RO', 'Венгрия': 'HU', 'Словакия': 'SK', 'Чехия': 'CZ', 'Польша': 'PL', 'Германия': 'DE', 'Словения': 'SI',
    'Хорватия': 'HR', 'Италия': 'IT', 'Франция': 'FR', 'Испания': 'ES', 'Австрия': 'AT', 'Россия': 'RU', 'Беларусь': 'BY', 'Казахстан': 'KZ', 'Грузия': 'GE', 'Армения': 'AM',
    'Азербайджан': 'AZ', 'Греция': 'GR', 'Нидерланды': 'NL', 'Бельгия': 'BE', 'Литва': 'LT', 'Латвия': 'LV', 'Эстония': 'EE', 'Дания': 'DK', 'Швеция': 'SE', 'Португалия': 'PT', 'Люксембург': 'LU' };
  const countryName = ru => COUNTRY_NAMES.name(ru, I18N.lang);

  // ——— data: curated GL base + all map layers (open data, DKV, LKW WALTER, TRAVIS, Bosch — used under the owner's contracts)
  const SRC = [['Autobahn GmbH', 'https://verkehr.autobahn.de/'], ['© OpenStreetMap', 'https://www.openstreetmap.org/copyright'], ['DKV Maps', 'https://my.dkv-mobility.com/maps/'],
    ['LKW WALTER', 'https://secure.lkw-walter.com/ru/loads/useful-info/secure-parking'], ['TRAVIS', 'https://www.yourtravis.com/map/en/'], ['Bosch Secure Truck Parking', 'https://portal.bosch-secure-truck-parking.com/en/'],
    ['Bison Futé', 'https://www.bison-fute.gouv.fr/action-e.html'], ['SISTRANS (Google My Maps)', 'https://www.google.com/maps/d/viewer?mid=1X8xQSUjwXwng9zO7HrtPXiOa8pAmTGU']];
  let stops = [], updated = '', me = null;
  const f = { q: '', kind: 'all', country: 'all', view: 'list' };

  // translations of the parking texts (the data is written in Russian): /i18n/parking-<lang>.json = {"t": {"<ru>": "<translation>"}}
  let dict = {};
  const tx = s => (s && dict[s]) || s;
  const txWhere = s => (s && dict[s]) || COUNTRY_NAMES.where(s, I18N.lang);
  async function loadDict() {
    const l = I18N.lang; if (l === 'ru') { dict = {}; return; }
    const cached = await DB.get('dict-' + l).catch(() => null); if (cached) dict = cached;
    try { const j = await fetch(SITE + '/i18n/parking-' + l + '.json', { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); });
      if (I18N.lang === l) dict = j.t || {}; await DB.set('dict-' + l, j.t || {}); } catch (e) { /* offline: keep the saved copy */ }
  }
  // offline copy in IndexedDB
  const DB = { open() { return new Promise((res, rej) => { const r = indexedDB.open('gll', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); },
    async get(k) { const d = await this.open(); return new Promise(res => { const q = d.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => res(q.result); q.onerror = () => res(null); }); },
    async set(k, v) { const d = await this.open(); return new Promise(res => { const tx = d.transaction('kv', 'readwrite'); tx.objectStore('kv').put(v, k); tx.oncomplete = res; tx.onerror = res; }); } };

  function normalize(base, rest) {
    const out = base.stops.map(s => ({ name: s.name, country: s.country, where: s.where, lat: s.lat, lon: s.lon, kind: s.kind, price: s.price, note: s.note, src: s.src || [] }));
    for (const x of (rest && rest.items) || []) {
      const S = SRC[x.src] || SRC[1];
      out.push({ name: x.n, country: x.c, where: x.w, lat: x.a, lon: x.o, kind: x.k || 'rest', price: x.p || '', note: x.f || '', spaces: x.s || 0,
        src: [x.u2 ? [S[0], x.u2] : x.u ? [S[0], 'https://www.openstreetmap.org/' + ({ n: 'node', w: 'way', r: 'relation' }[x.u[0]]) + '/' + x.u.slice(1)] : S].concat(x.u2t ? [['TRAVIS', x.u2t]] : []) });
    }
    return out;
  }
  async function load() {
    $('status').textContent = t('loading');
    const cached = await DB.get('data').catch(() => null);
    if (cached) { stops = cached.stops; updated = cached.updated; ready(); }
    try {
      const [base, rest] = await Promise.all([fetch(SITE + '/truck-parking.json', { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }),
        fetch(SITE + '/rest-areas.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null).catch(() => null)]);
      stops = normalize(base, rest); updated = base.updated || '';
      await DB.set('data', { stops, updated });
      ready();
    } catch (e) {
      if (cached) $('status').textContent = t('offline') + ' · ' + t('updated') + ' ' + updated;
      else $('status').textContent = t('loadErr') + ' (' + e.message + ')';
    }
  }

  // ——— list and map
  let map = null, layer = null;
  const KINDS = [['all', 'all'], ['price', 'kPrice'], ['free', 'kFree'], ['none', 'kNone'], ['rest', 'kRest'], ['safe', 'kSafe'], ['bosch', 'kBosch'], ['travis', 'kTravis'], ['dkv', 'kDkv']];
  function filtered() {
    const q = f.q.trim().toLowerCase();
    let a = stops.filter(s => !I18N.hidden(s.country) && (f.kind === 'all' || s.kind === f.kind) && (f.country === 'all' || s.country === f.country) &&
      (!q || (s.name + ' ' + tx(s.name) + ' ' + s.where + ' ' + txWhere(s.where) + ' ' + s.note + ' ' + tx(s.note) + ' ' + countryName(s.country)).toLowerCase().includes(q)));
    if (me) { a.forEach(s => s._d = dist(me, [s.lat, s.lon])); a.sort((x, y) => x._d - y._d); }
    return a;
  }
  function chips() {
    $('kindChips').innerHTML = KINDS.map(([k, l]) => `<button type="button" class="chip${f.kind === k ? ' on' : ''}" data-kind="${k}">${k === 'all' ? esc(t('all')) : `<span class="dot k-${k}"></span> ${esc(t(l))}`}</button>`).join('');
    const counts = {}; stops.forEach(s => { if (!I18N.hidden(s.country)) counts[s.country] = (counts[s.country] || 0) + 1; });
    const cs = Object.keys(counts).sort((a, b) => countryName(a).localeCompare(countryName(b), I18N.lang));
    $('countryChips').innerHTML = `<button type="button" class="chip${f.country === 'all' ? ' on' : ''}" data-country="all">${esc(t('allCountries'))}</button>` +
      cs.map(c => `<button type="button" class="chip${f.country === c ? ' on' : ''}" data-country="${esc(c)}">${esc(countryName(c))}<i>${counts[c]}</i></button>`).join('');
  }
  function navUrl(s) {
    // geo: opens the driver's own navigator on Android; Google Maps link elsewhere
    return /android/i.test(navigator.userAgent) ? `geo:${s.lat},${s.lon}?q=${s.lat},${s.lon}(${encodeURIComponent(s.name)})` : `https://www.google.com/maps/dir/?api=1&destination=${s.lat},${s.lon}`;
  }
  function card(s) {
    const kinds = t('kinds');
    return `<li class="card"><h3>${esc(tx(s.name))}</h3><div class="w">${esc(txWhere(s.where))}</div>
      <div class="row"><span class="dot k-${s.kind}"></span><span class="${s.price ? 'price' : ''}">${esc(tx(s.price) || kinds[s.kind] || '')}</span>${s.spaces ? `<span class="w">· ${s.spaces} ${esc(t('spaces'))}</span>` : ''}
      ${s._d != null ? `<span class="dist">${s._d < 10 ? s._d.toFixed(1) : Math.round(s._d)} ${esc(t('kmAway'))}</span>` : ''}</div>
      ${s.note ? `<p class="note">${esc(tx(s.note))}</p>` : ''}
      <div class="row"><a class="btn small" href="${esc(navUrl(s))}" target="_blank" rel="noopener">${esc(t('navigate'))}</a>
      <span class="src">${esc(t('source'))}: ${s.src.map(x => `<a href="${esc(x[1])}" target="_blank" rel="noopener">${esc(x[0])}</a>`).join(', ')}</span></div></li>`;
  }
  const LIMIT = 150;
  function render() {
    const a = filtered();
    $('status').textContent = t('count').replace('{n}', Math.min(a.length, f.view === 'list' ? LIMIT : a.length)).replace('{total}', a.length) + (updated ? ` · ${t('updated')} ${updated}` : '');
    if (f.view === 'list') $('list').innerHTML = a.slice(0, LIMIT).map(card).join('');
    else drawMap(a);
  }
  function drawMap(a) {
    if (!window.L) return;
    if (!map) {
      map = L.map('map', { preferCanvas: true }).setView(me || [45, 25], me ? 9 : 5);
      document.dispatchEvent(new CustomEvent('gll:map', { detail: map }));
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '© OpenStreetMap' }).addTo(map);
      layer = L.layerGroup().addTo(map);
    }
    setTimeout(() => map.invalidateSize(), 50);
    layer.clearLayers();
    const css = getComputedStyle(document.documentElement), col = k => css.getPropertyValue('--' + k).trim();
    a.forEach(s => L.circleMarker([s.lat, s.lon], { radius: ['rest', 'dkv'].includes(s.kind) ? 4 : 6, color: '#fff', weight: 1, fillColor: col(s.kind), fillOpacity: .9 })
      .bindPopup(() => `<ul class="list" style="min-width:220px">${card(s)}</ul>`).addTo(layer));
    if (me) L.circleMarker(me, { radius: 8, color: '#fff', weight: 2, fillColor: '#1E6FD9', fillOpacity: 1 }).addTo(layer);
  }
  function locate() {
    if (!navigator.geolocation) { $('status').textContent = t('noGps'); return; }
    $('status').textContent = t('locating');
    navigator.geolocation.getCurrentPosition(p => { me = [p.coords.latitude, p.coords.longitude]; if (map) map.setView(me, 9); render(); },
      () => { $('status').textContent = t('noGps'); setTimeout(render, 1500); }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 });
  }
  function ready() { chips(); render(); }

  // ——— language window with flags (only the region's languages, "All languages" for the rest)
  const FLAGS = {
    ru: '<rect width="30" height="20" fill="#fff"/><rect y="6.67" width="30" height="6.67" fill="#0039A6"/><rect y="13.33" width="30" height="6.67" fill="#D52B1E"/>',
    hy: '<rect width="30" height="6.67" fill="#D90012"/><rect y="6.67" width="30" height="6.67" fill="#0033A0"/><rect y="13.33" width="30" height="6.67" fill="#F2A800"/>',
    en: '<rect width="30" height="20" fill="#012169"/><path d="M0 0L30 20M30 0L0 20" stroke="#fff" stroke-width="4"/><path d="M0 0L30 20M30 0L0 20" stroke="#C8102E" stroke-width="1.6"/><path d="M15 0V20M0 10H30" stroke="#fff" stroke-width="6"/><path d="M15 0V20M0 10H30" stroke="#C8102E" stroke-width="3.4"/>',
    de: '<rect width="30" height="6.67" fill="#000"/><rect y="6.67" width="30" height="6.67" fill="#DD0000"/><rect y="13.33" width="30" height="6.67" fill="#FFCE00"/>',
    tr: '<rect width="30" height="20" fill="#E30A17"/><circle cx="11" cy="10" r="5" fill="#fff"/><circle cx="12.3" cy="10" r="4" fill="#E30A17"/><polygon points="15.10,10.00 16.79,9.41 16.83,7.62 17.91,9.05 19.62,8.53 18.60,10.00 19.62,11.47 17.91,10.95 16.83,12.38 16.79,10.59" fill="#fff"/>',
    kk: '<rect width="30" height="20" fill="#00AFCA"/><circle cx="15" cy="9" r="3.4" fill="#FEC50C"/><path d="M10.5 14.2q4.5 2.2 9 0" stroke="#FEC50C" stroke-width="1.2" fill="none"/><rect x="2" y="2" width="1.4" height="16" fill="#FEC50C" opacity=".85"/>'
  };
  const flag = c => `<svg class="flag" viewBox="0 0 30 20" aria-hidden="true">${FLAGS[c]}</svg>`;
  let showAll = false;
  function langUI() {
    const L = I18N.lang, btn = $('langBtn'), pop = $('langPop');
    btn.innerHTML = flag(L) + `<span>${esc(I18N.names[L])}</span>`;
    const list = showAll ? I18N.codes : I18N.allowed;
    pop.style.gridTemplateColumns = `repeat(${Math.min(3, list.length)},1fr)`;
    pop.innerHTML = `<div class="t">${esc(t('language'))}</div>` + list.map(c => `<button type="button" data-lang="${c}" aria-pressed="${c === L}">${flag(c)}<span>${esc(I18N.names[c])}</span></button>`).join('') +
      (showAll ? '' : `<button type="button" class="more" data-more>${esc(t('allLangs'))}</button>`);
  }
  function applyLang() {
    document.documentElement.lang = I18N.lang;
    document.querySelectorAll('[data-t]').forEach(el => el.textContent = t(el.dataset.t));
    $('q').placeholder = t('search'); $('locBtn').textContent = t('nearMe');
    $('viewSeg').children[0].textContent = t('list'); $('viewSeg').children[1].textContent = t('map');
    langUI(); if (stops.length) ready();
    document.dispatchEvent(new Event('gll:lang'));
  }
  $('langBtn').addEventListener('click', e => { e.stopPropagation(); const p = $('langPop'); p.hidden = !p.hidden; $('langBtn').setAttribute('aria-expanded', String(!p.hidden)); });
  $('langPop').addEventListener('click', e => { e.stopPropagation(); if (e.target.closest('[data-more]')) { showAll = true; langUI(); return; }
    const b = e.target.closest('[data-lang]'); if (!b) return; I18N.set(b.dataset.lang); $('langPop').hidden = true; showAll = false; applyLang(); loadDict().then(() => stops.length && ready()); });
  document.addEventListener('click', () => { $('langPop').hidden = true; });

  // ——— tabs
  $('nav').addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (!b) return;
    document.querySelectorAll('#nav button').forEach(x => x.classList.toggle('on', x === b));
    document.querySelectorAll('.tab').forEach(s => s.hidden = s.dataset.tab !== b.dataset.go);
    if (b.dataset.go === 'trip' && !$('tripFrame').src) $('tripFrame').src = SITE + '/truckcost.html';
    if (b.dataset.go === 'park' && f.view === 'map' && map) setTimeout(() => map.invalidateSize(), 50);
    window.scrollTo(0, 0); });
  $('kindChips').addEventListener('click', e => { const b = e.target.closest('[data-kind]'); if (b) { f.kind = b.dataset.kind; chips(); render(); } });
  $('countryChips').addEventListener('click', e => { const b = e.target.closest('[data-country]'); if (b) { f.country = b.dataset.country; chips(); render(); } });
  $('viewSeg').addEventListener('click', e => { const b = e.target.closest('[data-view]'); if (!b) return; f.view = b.dataset.view;
    [...$('viewSeg').children].forEach(x => x.classList.toggle('on', x === b)); $('map').hidden = f.view !== 'map'; $('list').hidden = f.view !== 'list'; render(); });
  let qT = null; $('q').addEventListener('input', e => { clearTimeout(qT); qT = setTimeout(() => { f.q = e.target.value; render(); }, 200); });
  $('locBtn').addEventListener('click', locate);

  window.GLL = { getStops: () => stops.filter(s => !I18N.hidden(s.country)), tx, navUrl };
  applyLang();
  loadDict().then(load).then(locate);
})();
