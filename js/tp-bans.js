// GL Logistics — запреты движения и перекрытия на карте «TIR парковки» + план рейса с учётом запретов и тахографа.
// Правила запретов: js/bans.js (местное время страны). Тахограф: js/tacho.js. Перекрытия: Autobahn GmbH (открытые данные, в реальном времени).
(function () {
  'use strict';
  const H = 3600e3;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const dist = (a, b) => { const r = Math.PI / 180, dLat = (b[0] - a[0]) * r, dLon = (b[1] - a[1]) * r;
    const x = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLon / 2) ** 2; return 12742 * Math.asin(Math.sqrt(x)); };
  const B = () => window.TRUCKBANS;
  const dt = (t, cc) => new Date(t).toLocaleString('ru-RU', { weekday: 'short', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit',
    timeZone: (B().TZ[cc] || undefined) });
  const hm = h => { const m = Math.round(h * 60); return Math.floor(m / 60) + ' ч ' + String(m % 60).padStart(2, '0') + ' мин'; };
  // русские названия стран в данных стоянок → код страны для правил запретов
  const ISO = { 'Германия': 'DE', 'Австрия': 'AT', 'Франция': 'FR', 'Италия': 'IT', 'Швейцария': 'CH', 'Чехия': 'CZ', 'Словакия': 'SK', 'Венгрия': 'HU', 'Словения': 'SI', 'Польша': 'PL' };

  let map = null, box = null, layer = null, closLayer = null, on = false, timer = null, closCache = null, planLayer = null;

  // ——— страны: запрет сейчас / скоро / нет ———
  function badge(cc, now) {
    const s = B().status(cc, now, 40), nm = B().NAME[cc];
    const cls = s.active ? 'on' : s.next && s.next[0] - now < 12 * H ? 'soon' : 'off';
    const txt = s.active ? '⛔ до ' + dt(s.until, cc) : s.next ? (s.next[0] - now < 48 * H ? '⚠ с ' + dt(s.next[0], cc) : 'нет') : 'нет';
    return { cls, txt, nm, s };
  }
  function drawCountries() {
    if (!layer) return; layer.clearLayers(); const now = Date.now(), rows = [];
    for (const cc of Object.keys(B().CENTER)) {
      const b = badge(cc, now);
      const next = B().upcoming(cc, now, 7 * 24, 40).slice(0, 4).map(w => dt(w[0], cc) + ' — ' + dt(w[1], cc)).join('<br>') || 'в ближайшие 7 дней нет';
      L.marker(B().CENTER[cc], { zIndexOffset: 2000, icon: L.divIcon({ className: '', html: `<div class="tb-badge ${b.cls}">${esc(cc)} · ${esc(b.txt)}</div>`, iconSize: null }) })
        .bindPopup(`<div class="tp-pop"><b>${esc(b.nm)}: запреты для грузовиков</b><div>${esc(B().BANS[cc].t)}</div><div><b>Ближайшие окна</b> (местное время):<br>${next}</div></div>`, { maxWidth: 320 })
        .addTo(layer);
      rows.push(`<span class="tb-row ${b.cls}"><b>${esc(b.nm)}</b> ${esc(b.txt)}</span>`);
    }
    box.innerHTML = `<div class="tb-head"><b>Запреты движения сейчас</b> · обновлено ${new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}</div><div class="tb-rows">${rows.join('')}</div>
      <div class="tp-sub">${esc(B().NOTE)} Красные и оранжевые линии в Германии — перекрытия и ремонты на автобанах прямо сейчас (Autobahn GmbH).</div><div class="tp-sub" id="tbClos">Загружаю перекрытия автобанов…</div>`;
  }
  // ——— перекрытия автобанов Германии в реальном времени ———
  async function loadClosures() {
    if (closCache && Date.now() - closCache.t < 10 * 60e3) return closCache.items;
    const roads = (await fetch('https://verkehr.autobahn.de/o/autobahn/').then(r => r.json())).roads || [];
    const items = []; let i = 0;
    const worker = async () => { while (i < roads.length) { const r = roads[i++];
      try { const j = await fetch('https://verkehr.autobahn.de/o/autobahn/' + encodeURIComponent(r) + '/services/closure').then(x => x.json());
        (j.closure || []).forEach(c => { if (!c.future) items.push(Object.assign({ road: r }, c)); }); } catch (e) {} } };
    await Promise.all(Array.from({ length: 8 }, worker));
    closCache = { t: Date.now(), items }; return items;
  }
  async function drawClosures() {
    try {
      const items = await loadClosures(); if (!on) return;
      closLayer.clearLayers(); let full = 0;
      items.forEach(c => {
        const g = c.geometry, color = c.isBlocked === 'true' || c.isBlocked === true ? '#C0392B' : '#E08A00';
        if (color === '#C0392B') full++;
        const html = `<div class="tp-pop"><b>${esc(c.title)} ${esc(c.subtitle || '')}</b><div>${(c.description || []).filter(Boolean).slice(0, 6).map(esc).join('<br>')}</div><div class="tp-sub">Autobahn GmbH, данные в реальном времени</div></div>`;
        if (g && g.type === 'LineString' && g.coordinates.length > 1) L.polyline(g.coordinates.map(([o, a]) => [a, o]), { color, weight: 6, opacity: .85 }).bindPopup(html, { maxWidth: 320 }).addTo(closLayer);
        else if (c.coordinate) L.circleMarker([+c.coordinate.lat, +c.coordinate.long], { radius: 6, color: '#fff', weight: 1.5, fillColor: color, fillOpacity: 1 }).bindPopup(html).addTo(closLayer);
      });
      const el = document.getElementById('tbClos'); if (el) el.textContent = `Германия: сейчас ${items.length} перекрытий и ремонтов на автобанах, из них полностью закрыто участков: ${full}.`;
    } catch (e) { const el = document.getElementById('tbClos'); if (el) el.textContent = 'Перекрытия автобанов сейчас недоступны.'; }
  }
  function toggle(btn) {
    on = !on; btn.classList.toggle('on', on); box.hidden = !on;
    if (on) { if (!layer) { layer = L.layerGroup(); closLayer = L.layerGroup(); }
      layer.addTo(map); closLayer.addTo(map); drawCountries(); drawClosures();
      clearInterval(timer); timer = setInterval(() => { if (!document.hidden) { drawCountries(); drawClosures(); } }, 5 * 60e3); }
    else { clearInterval(timer); if (layer) layer.remove(); if (closLayer) closLayer.remove(); }
  }

  // ——— план рейса: тахограф + запреты, лучшее время выезда ———
  // страна в точке маршрута: по ближайшей стоянке из базы (стоянки есть вдоль всех трасс)
  function countryIndex(stops) {
    const g = {}; stops.forEach(s => { const k = Math.floor(s.lat * 4) + ':' + Math.floor(s.lon * 4); (g[k] ||= []).push(s); });
    return p => { let best = null, bd = 40; const a = Math.floor(p[0] * 4), o = Math.floor(p[1] * 4);
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const s of g[(a + i) + ':' + (o + j)] || []) { const d = dist(p, [s.lat, s.lon]); if (d < bd) { bd = d; best = s; } }
      return best ? best.country : null; };
  }
  function samples(line, cOf) {
    const out = []; let acc = 0, last = line[0];
    out.push({ p: line[0], km: 0, c: ISO[cOf(line[0])] || null });
    for (let i = 1; i < line.length; i++) { acc += dist(line[i - 1], line[i]);
      if (acc - out[out.length - 1].km >= 5 || i === line.length - 1) out.push({ p: line[i], km: acc, c: ISO[cOf(line[i])] || null }); }
    // страна держится, пока не встретится другая (между стоянками бывают пустые участки)
    let prev = null; out.forEach(x => { if (x.c === null) x.c = prev; else prev = x.c; });
    return out;
  }
  // прогон рейса: средняя скорость 70 км/ч, перерывы и отдых по тахографу, стоим, пока действует запрет
  function simulate(S, start, truckT) {
    const P = new TACHO.Planner({ mode: 'opt', start: new Date(start) }); let t = start, wait = 0; const stops = [];
    for (let i = 1; i < S.length; i++) {
      let h = (S[i].km - S[i - 1].km) / 70;
      while (h > 1e-6) {
        const c = S[i].c, e = c ? B().banEnd(c, t, truckT) : 0;
        if (e > t) { const w = (e - t) / H; stops.push({ type: 'ban', c, t, end: e, p: S[i - 1].p, km: S[i - 1].km }); P.idle(t, w); wait += w; t = e; continue; }
        const al = P.allowance(t); if (al.h <= 1e-6) { const st = P.takeStop(t, al.stop); if (st.type !== 'break') stops.push({ type: st.type, t, end: t + st.dur * H, p: S[i - 1].p, km: S[i - 1].km, label: st.label }); t += st.dur * H; continue; }
        const step = Math.min(h, al.h); P.drive(t, step); t += step * H; h -= step;
      }
    }
    return { arrive: t, wait, stops };
  }
  function plan(route, stops, departValue, mapRef, outEl) {
    if (planLayer) planLayer.remove(); planLayer = null; if (!outEl) return;
    if (!window.TACHO || !B()) { outEl.textContent = ''; return; }
    const cOf = countryIndex(stops), S = samples(route.line, cOf);
    let start = departValue ? new Date(departValue).getTime() : Date.now() + H; start = Math.round(start / (15 * 60e3)) * 15 * 60e3;
    const base = simulate(S, start, 40);
    // лучшее время выезда в ближайшие 72 часа (шаг 1 час): раньше всего на месте, меньше простоя на запретах
    let best = null;
    for (let k = 0; k <= 72; k++) { const st = start + k * H, r = simulate(S, st, 40);
      if (!best || r.arrive < best.arrive - 60e3 || (Math.abs(r.arrive - best.arrive) <= 60e3 && r.wait < best.wait)) best = Object.assign({ start: st }, r); }
    const bans = base.stops.filter(x => x.type === 'ban');
    const lastC = S[S.length - 1].c;
    let html = `<b>План рейса с учётом тахографа и запретов</b> (средняя скорость 70 км/ч): выезд ${dt(start)} → прибытие <b>${dt(base.arrive, lastC)}</b>.`;
    html += bans.length ? ` Под запрет попадаете ${bans.length} раз, простой ${hm(base.wait)}: ` + bans.map(b => `${esc(B().NAME[b.c])} ${dt(b.t, b.c)} — ${dt(b.end, b.c)} (${Math.round(b.km)} км от старта)`).join('; ') + '.'
      : ' Под запреты движения не попадаете.';
    if (best && best.start !== start && (best.arrive < base.arrive - 30 * 60e3 || best.wait < base.wait - 0.5))
      html += ` <br><b>Лучше выехать ${dt(best.start)}</b> → прибытие ${dt(best.arrive, lastC)}${base.arrive - best.arrive > 30 * 60e3 ? ', на ' + hm((base.arrive - best.arrive) / H) + ' раньше' : ''}${best.wait < base.wait ? ', простой на запретах ' + (best.wait ? hm(best.wait) : 'не будет') : ''}.`;
    else html += ' Это время выезда уже оптимальное на ближайшие 3 суток.';
    outEl.innerHTML = html + ' <span class="tp-sub">Пробки и очереди на границах не учтены.</span>';
    if (mapRef) { planLayer = L.layerGroup(base.stops.filter(x => x.type !== 'break').map(x => L.marker(x.p, { zIndexOffset: 1500,
      icon: L.divIcon({ className: '', html: `<div class="tb-stop ${x.type}">${x.type === 'ban' ? '⛔' : x.type === 'weekly' ? '🏨' : '🛏'}</div>`, iconSize: [22, 22], iconAnchor: [11, 11] }) })
      .bindTooltip(x.type === 'ban' ? `Запрет: ${B().NAME[x.c]}, ${dt(x.t, x.c)} — ${dt(x.end, x.c)}` : `${x.label}: ${dt(x.t)} — ${dt(x.end)}`))).addTo(mapRef); }
  }
  function clearPlan() { if (planLayer) planLayer.remove(); planLayer = null; }

  const css = document.createElement('style');
  css.textContent = `.tb-badge{display:inline-block;transform:translate(-50%,-50%);white-space:nowrap;padding:3px 8px;border-radius:12px;font:600 12px/1.3 system-ui,sans-serif;border:2px solid #fff;box-shadow:0 1px 5px rgba(0,0,0,.35);color:#fff;background:#6B7A86}
    .tb-badge.on{background:#C0392B}.tb-badge.soon{background:#E08A00}
    #tpBansBox{padding:10px 12px;border:1px solid #F1D3CF;background:#FFF8F7;border-radius:8px;display:flex;flex-direction:column;gap:6px}
    .tb-rows{display:flex;flex-wrap:wrap;gap:6px}.tb-row{font-size:12.5px;padding:3px 9px;border-radius:12px;background:#EEF0F2}.tb-row.on{background:#F9D9D5}.tb-row.soon{background:#FDEBCF}
    .tb-stop{width:22px;height:22px;border-radius:50%;background:#fff;border:2px solid #C0392B;display:grid;place-items:center;font-size:12px;box-shadow:0 1px 4px rgba(0,0,0,.35)}.tb-stop.rest,.tb-stop.weekly{border-color:#146C72}
    #tpPlan{padding:8px 10px;border-radius:8px;background:#fff;border:1px solid #DCEBEC}#tpPlan:empty{display:none}
    .tp-btn.ghost.on{background:#C0392B;border-color:#C0392B;color:#fff}`;
  document.head.appendChild(css);
  window.TPBANS = { attach(m, el) { map = m; box = el; }, toggle, plan, clearPlan };
})();
