// GLL drivers assistant — truck driving bans on the map (shared rules: bans.js, local time of each country)
// and live Autobahn closures in Germany (Autobahn GmbH open data). Also tells the driver tab about bans where the truck is.
(function () {
  'use strict';
  const H = 3600e3;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const T = {
    ru: { btn: '⛔ Запреты', now: 'запрет до {t}', soon: 'запрет с {t}', none: 'нет запрета', next: 'Ближайшие окна запрета (местное время)', clos: 'Перекрытия автобанов Германии сейчас: {n}', live: 'данные Autobahn GmbH в реальном времени', drv: 'Запрет движения — {c}: {w}', drvNone: 'Сейчас запрета движения здесь нет' },
    en: { btn: '⛔ Bans', now: 'ban until {t}', soon: 'ban from {t}', none: 'no ban', next: 'Next ban windows (local time)', clos: 'German Autobahn closures now: {n}', live: 'Autobahn GmbH live data', drv: 'Driving ban — {c}: {w}', drvNone: 'No driving ban here now' },
    hy: { btn: '⛔ Արգելքներ', now: 'արգելք մինչև {t}', soon: 'արգելք {t}-ից', none: 'արգելք չկա', next: 'Մոտակա արգելքները (տեղական ժամով)', clos: 'Գերմանիայի ավտոբանների փակումներ հիմա՝ {n}', live: 'Autobahn GmbH, իրական ժամանակում', drv: 'Երթևեկության արգելք — {c}՝ {w}', drvNone: 'Այստեղ հիմա արգելք չկա' },
    de: { btn: '⛔ Fahrverbote', now: 'Fahrverbot bis {t}', soon: 'Fahrverbot ab {t}', none: 'kein Fahrverbot', next: 'Nächste Fahrverbote (Ortszeit)', clos: 'Sperrungen auf deutschen Autobahnen jetzt: {n}', live: 'Autobahn GmbH, Echtzeitdaten', drv: 'Fahrverbot — {c}: {w}', drvNone: 'Hier gilt gerade kein Fahrverbot' },
    tr: { btn: '⛔ Yasaklar', now: '{t} saatine kadar yasak', soon: '{t} itibarıyla yasak', none: 'yasak yok', next: 'Yaklaşan yasaklar (yerel saat)', clos: 'Almanya otoyollarında şu anki kapanmalar: {n}', live: 'Autobahn GmbH canlı verisi', drv: 'Sürüş yasağı — {c}: {w}', drvNone: 'Burada şu anda sürüş yasağı yok' },
    kk: { btn: '⛔ Тыйымдар', now: '{t} дейін тыйым', soon: '{t} бастап тыйым', none: 'тыйым жоқ', next: 'Жақын тыйымдар (жергілікті уақыт)', clos: 'Германия автобандарындағы жабылулар қазір: {n}', live: 'Autobahn GmbH, нақты уақыт', drv: 'Жүру тыйымы — {c}: {w}', drvNone: 'Мұнда қазір жүру тыйымы жоқ' },
  };
  const t = k => (T[I18N.lang] || T.en)[k];
  const B = () => window.TRUCKBANS;
  const cname = cc => window.COUNTRY_NAMES ? COUNTRY_NAMES.name(B().NAME[cc], I18N.lang) : B().NAME[cc];
  // own weekday names + 24 h time (phones do not always know Armenian or Kazakh date formats)
  const WD = { ru: ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'], en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], hy: ['կիր', 'երկ', 'երք', 'չրք', 'հնգ', 'ուրբ', 'շբթ'],
    de: ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'], tr: ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'], kk: ['жс', 'дс', 'сс', 'ср', 'бс', 'жм', 'сб'] };
  const when = (ms, cc) => { const l = B().local(cc, ms), hh = Math.floor(l.h + 1e-6), mm = Math.round((l.h - hh) * 60);
    return (WD[I18N.lang] || WD.en)[l.dow] + ' ' + String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0'); };
  const ISO = { 'Германия': 'DE', 'Австрия': 'AT', 'Франция': 'FR', 'Италия': 'IT', 'Швейцария': 'CH', 'Чехия': 'CZ', 'Словакия': 'SK', 'Венгрия': 'HU', 'Словения': 'SI', 'Польша': 'PL' };
  let map = null, layer = null, clos = null, on = false, closCache = null, btn = null;

  function info(cc, now) {
    const s = B().status(cc, now, 40);
    if (s.active) return { cls: 'on', txt: t('now').replace('{t}', when(s.until, cc)) };
    if (s.next && s.next[0] - now < 48 * H) return { cls: s.next[0] - now < 12 * H ? 'soon' : 'off', txt: t('soon').replace('{t}', when(s.next[0], cc)) };
    return { cls: 'off', txt: t('none') };
  }
  function drawCountries() {
    layer.clearLayers(); const now = Date.now();
    for (const cc of Object.keys(B().CENTER)) {
      const i = info(cc, now);
      const next = B().upcoming(cc, now, 7 * 24, 40).slice(0, 4).map(w => when(w[0], cc) + ' — ' + when(w[1], cc)).join('<br>') || '—';
      L.marker(B().CENTER[cc], { zIndexOffset: 2000, icon: L.divIcon({ className: '', html: `<div class="ban-badge ${i.cls}">${esc(cc)} · ${esc(i.txt)}</div>`, iconSize: null }) })
        .bindPopup(`<b>${esc(cname(cc))}</b>${I18N.lang === 'ru' ? '<br>' + esc(B().BANS[cc].t) : ''}<br><b>${esc(t('next'))}</b><br>${next}`, { maxWidth: 280 }).addTo(layer);
    }
  }
  async function drawClosures() {
    try {
      if (!closCache || Date.now() - closCache.t > 10 * 60e3) {
        const roads = (await fetch('https://verkehr.autobahn.de/o/autobahn/').then(r => r.json())).roads || [];
        const items = []; let k = 0;
        const worker = async () => { while (k < roads.length) { const r = roads[k++];
          try { const j = await fetch('https://verkehr.autobahn.de/o/autobahn/' + encodeURIComponent(r) + '/services/closure').then(x => x.json()); (j.closure || []).forEach(c => { if (!c.future) items.push(c); }); } catch (e) {} } };
        await Promise.all(Array.from({ length: 6 }, worker)); closCache = { t: Date.now(), items };
      }
      if (!on) return; clos.clearLayers();
      closCache.items.forEach(c => { const g = c.geometry, color = String(c.isBlocked) === 'true' ? '#C0392B' : '#E08A00';
        const pop = `<b>${esc(c.title)} ${esc(c.subtitle || '')}</b><br>${(c.description || []).filter(Boolean).slice(0, 4).map(esc).join('<br>')}<br><i>${esc(t('live'))}</i>`;
        if (g && g.type === 'LineString') L.polyline(g.coordinates.map(([o, a]) => [a, o]), { color, weight: 5, opacity: .85 }).bindPopup(pop, { maxWidth: 280 }).addTo(clos); });
      btn.title = t('clos').replace('{n}', closCache.items.length);
    } catch (e) {}
  }
  function toggle() {
    on = !on; btn.classList.toggle('on', on);
    if (on) { layer.addTo(map); clos.addTo(map); drawCountries(); drawClosures(); } else { layer.remove(); clos.remove(); }
  }
  // a button on the map itself
  document.addEventListener('gll:map', e => {
    if (map) return; map = e.detail; layer = L.layerGroup(); clos = L.layerGroup();
    const C = L.Control.extend({ onAdd() { btn = L.DomUtil.create('button', 'ban-btn'); btn.type = 'button'; btn.textContent = t('btn');
      L.DomEvent.disableClickPropagation(btn); btn.onclick = toggle; return btn; } });
    new C({ position: 'topright' }).addTo(map);
  });
  document.addEventListener('gll:lang', () => { if (btn) btn.textContent = t('btn'); if (on) drawCountries(); });
  setInterval(() => { if (on && !document.hidden) { drawCountries(); drawClosures(); } }, 5 * 60e3);

  // for the driver tab: ban in the country where the truck is now (country of the nearest truck park in the base)
  window.APPBANS = {
    here(lat, lon) {
      const stops = window.GLL ? GLL.getStops() : []; let best = null, bd = 30;
      for (const s of stops) { if (Math.abs(s.lat - lat) > 0.4 || Math.abs(s.lon - lon) > 0.6) continue;
        const d = Math.hypot((s.lat - lat) * 111, (s.lon - lon) * 111 * Math.cos(lat * Math.PI / 180)); if (d < bd) { bd = d; best = s; } }
      const cc = best && ISO[best.country]; if (!cc) return null;
      const i = info(cc, Date.now()); return { cls: i.cls, text: i.cls === 'off' && i.txt === t('none') ? t('drvNone') : t('drv').replace('{c}', cname(cc)).replace('{w}', i.txt) };
    }
  };
  const st = document.createElement('style');
  st.textContent = `.ban-badge{display:inline-block;transform:translate(-50%,-50%);white-space:nowrap;padding:3px 8px;border-radius:12px;font:600 11.5px/1.3 system-ui,sans-serif;border:2px solid #fff;box-shadow:0 1px 5px rgba(0,0,0,.35);color:#fff;background:#6B7A86}
    .ban-badge.on{background:#C0392B}.ban-badge.soon{background:#E08A00}
    .ban-btn{font:700 13px system-ui,sans-serif;padding:7px 10px;border-radius:10px;border:2px solid rgba(0,0,0,.2);background:#fff;color:#C0392B;cursor:pointer}.ban-btn.on{background:#C0392B;color:#fff}
    .drv-ban{margin:6px 0;padding:8px 10px;border-radius:10px;font-weight:600}.drv-ban.on{background:#C0392B;color:#fff}.drv-ban.soon{background:#E08A00;color:#13201F}.drv-ban.off{background:var(--brand-soft);color:var(--brand)}`;
  document.head.appendChild(st);
})();
