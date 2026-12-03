// GLL drivers assistant — driver mode: trip on/off, motion detection from GPS, tachograph counters (shared rules: tacho.js),
// warnings 40 and 15 min before a mandatory stop, truck parks ahead that the truck can still reach.
// Stage 2a: works while the app is open (screen kept on). Background GPS comes with the native plugin in the next build.
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const H = 3600e3, KEY = 'gll_drv_v1';
  const NATIVE = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
  const BG = NATIVE && window.Capacitor.Plugins && window.Capacitor.Plugins.BackgroundGeolocation;   // GPS with the screen off (foreground service)
  const LN = NATIVE && window.Capacitor.Plugins && window.Capacitor.Plugins.LocalNotifications;     // warnings as system notifications
  const t = k => I18N.t(k);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const hm = h => { h = Math.max(0, h); const m = Math.round(h * 60); return Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0'); };
  const dist = (a, b) => { const r = Math.PI / 180, dLat = (b[0] - a[0]) * r, dLon = (b[1] - a[1]) * r;
    const x = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLon / 2) ** 2; return 12742 * Math.asin(Math.sqrt(x)); };
  const bearing = (a, b) => { const r = Math.PI / 180, y = Math.sin((b[1] - a[1]) * r) * Math.cos(b[0] * r),
    x = Math.cos(a[0] * r) * Math.sin(b[0] * r) - Math.sin(a[0] * r) * Math.cos(b[0] * r) * Math.cos((b[1] - a[1]) * r); return (Math.atan2(y, x) / r + 360) % 360; };
  // translate planner labels/notes into the interface language (tacho-i18n.js)
  const L = s => { const d = window.TACHO_I18N && TACHO_I18N[I18N.lang]; if (!d || !s) return s;
    return s.split('; ').map(part => { if (d.labels[part]) return d.labels[part];
      for (const [ru, tr] of Object.entries(d.labels)) { if (!ru.includes('{n}')) continue;
        const re = new RegExp('^' + ru.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace('\\{n\\}', '(\\d+)') + '$'); const m = part.match(re); if (m) return tr.replace('{n}', m[1]); }
      return part.replace(/^(Сокращённый ежедневный отдых|Ежедневный отдых|Сокращённый еженедельный отдых|Еженедельный отдых) (\d+) ч/, (x, a, n) => (d.labels[a] || a) + ' ' + n + ' ' + (d.labels['ч'] || 'h'));
    }).join('; '); };

  // ——— state ———
  let S = { on: false, mode: 'stop', since: 0, lastTick: 0, started: 0, ended: 0, stopKind: '', warned: {}, planner: null, track: [] };
  let P = null;
  function save() { try { S.planner = P ? P.save() : null; localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  function load() { try { const j = JSON.parse(localStorage.getItem(KEY) || 'null'); if (j) { S = Object.assign(S, j); if (S.planner) P = TACHO.Planner.load(S.planner); } } catch (e) {} }

  // ——— motion detection ———
  // driving: speed ≥ 8 km/h for 30 s; stopped: speed < 3 km/h and moved < 50 m for 2 min (hysteresis, so traffic lights do not cut the driving time)
  let watch = null, last = null, cand = null, wakeLock = null, timer = null;
  function onFix(pos) {
    const now = pos.timestamp || Date.now(), here = [pos.coords.latitude, pos.coords.longitude];
    let v = pos.coords.speed != null && pos.coords.speed >= 0 ? pos.coords.speed * 3.6 : null;
    if (v == null && last) { const dt = (now - last.t) / H; v = dt > 0 ? dist(last.p, here) / dt : 0; }
    // GPS gap (tunnel, border): if the truck is far from the last point, the time in between was driving
    if (last && now - last.t > 60e3) { const dt = (now - last.t) / H, d = dist(last.p, here);
      if (S.mode === 'drive' && d / dt < 8) switchTo('stop', last.t);
      // a "stop" set by the silence timer, but the truck is now far away — it was a tunnel or GPS loss: the time was driving
      else if (S.mode === 'stop' && S.gapStop && d / dt >= 8) { S.mode = 'drive'; S.gapStop = false; S.lastTick = S.since; }
    }
    last = { t: now, p: here, v: v || 0, acc: pos.coords.accuracy };
    S.track.push([now, here[0], here[1]]); if (S.track.length > 400) S.track.splice(0, S.track.length - 400);
    if ((v || 0) >= 8) { if (!cand || cand.k !== 'drive') cand = { k: 'drive', t: now, p: here }; if (S.mode !== 'drive' && now - cand.t >= 30e3) switchTo('drive', cand.t); }
    else if ((v || 0) < 3) { if (!cand || cand.k !== 'stop') cand = { k: 'stop', t: now, p: here };
      if (S.mode !== 'stop' && now - cand.t >= 120e3 && dist(cand.p, here) < 0.05) switchTo('stop', cand.t); }
    tick(now); render();
  }
  function tick(now) {
    if (!S.on || !P) return; now = now || Date.now();
    // no new points for 2 min while "driving": with background GPS that means the truck stands still
    if (S.mode === 'drive' && last && now - last.t > 120e3) { switchTo('stop', last.t); S.gapStop = true; }
    const from = Math.max(S.lastTick || now, S.since || now), dt = (now - from) / H;
    if (dt > 0 && S.mode === 'drive') P.drive(from, dt);
    S.lastTick = now; warnings(now); save();
  }
  function switchTo(mode, at) {
    tick(at);
    if (mode === 'drive' && S.mode === 'stop' && S.since) {
      const h = (at - S.since) / H;
      if (S.stopKind !== 'jam' && S.stopKind !== 'work') P.idle(S.since, h);       // a stop of 15, 30, 45 min, 9, 11, 24, 45 h counts as break or rest
      else if (S.stopKind === 'work' && h >= 11) P.idle(S.since, h);
      S.warned = {};
    }
    S.mode = mode; S.since = at; S.lastTick = at; S.stopKind = ''; S.gapStop = false; save();
  }

  // ——— warnings 40 and 15 minutes before the mandatory stop ———
  function warnings(now) {
    const a = P.allowance(now), left = a.h * 60;
    for (const m of [40, 15]) if (S.mode === 'drive' && left <= m && !S.warned[m]) {
      S.warned[m] = 1; const txt = (a.stop === 'break' ? t('dBreakIn') : t('dRestIn')).replace('{m}', Math.max(0, Math.round(left)));
      try { navigator.vibrate && navigator.vibrate([300, 150, 300]); } catch (e) {}
      try { if (LN) LN.schedule({ notifications: [{ id: (Date.now() % 100000) + m, title: 'GLL drivers assistant', body: txt }] });
        else if (window.Notification && Notification.permission === 'granted') new Notification('GLL drivers assistant', { body: txt }); } catch (e) {}
      $('drvAlert').textContent = txt; $('drvAlert').hidden = false;
    }
  }

  // ——— truck parks ahead: in the direction of travel, within what the truck can still drive ———
  function ahead(hLeft) {
    const stops = window.GLL ? GLL.getStops() : []; if (!last || !stops.length) return [];
    const tr = S.track, back = tr.filter(x => last.t - x[0] >= 120e3 && last.t - x[0] <= 900e3);
    const from = back.length ? [back[back.length - 1][1], back[back.length - 1][2]] : null;
    const head = from && dist(from, last.p) > 0.3 ? bearing(from, last.p) : null;
    const recent = tr.filter(x => last.t - x[0] <= 1800e3);
    let v = 70; if (recent.length > 2) { let d = 0; for (let i = 1; i < recent.length; i++) d += dist([recent[i - 1][1], recent[i - 1][2]], [recent[i][1], recent[i][2]]);
      const hrs = (recent[recent.length - 1][0] - recent[0][0]) / H; if (hrs > 0.1) v = Math.min(85, Math.max(30, d / hrs)); }
    const reach = Math.max(5, v * hLeft * 0.9);
    return stops.map(s => { const d = dist(last.p, [s.lat, s.lon]); const b = bearing(last.p, [s.lat, s.lon]);
        const diff = head == null ? 0 : Math.abs(((b - head + 540) % 360) - 180); return { s, d, diff }; })
      .filter(x => x.d <= reach && x.d >= 0.3 && x.diff <= 50)
      // near the limit: the farthest ones still in reach first; earlier: the nearest first
      .sort((x, y) => hLeft <= 0.75 ? y.d - x.d : x.d - y.d).slice(0, 5).map(x => Object.assign({ reach, near: hLeft <= 0.75 }, x));
  }

  // ——— UI ———
  function render() {
    const on = S.on && P;
    $('drvIdle').hidden = !!on; $('drvOn').hidden = !on;
    if (!on) { $('drvResume').hidden = !(S.ended && Date.now() - S.ended < 12 * H); return; }
    const now = Date.now(), a = P.allowance(now), wk = TACHO.weekKey(now);
    const dayLim = P.dayLimit(now), weekUsed = P.week[wk] || 0;
    $('drvState').textContent = S.mode === 'drive' ? t('dDriving') + (last ? ` · ${Math.round(last.v)} ${t('kmh')}` : '') : t('dStopped') + ` ${hm((now - S.since) / H)}`;
    $('drvState').className = 'pill ' + (S.mode === 'drive' ? 'on' : '');
    const card = (lbl, val, frac) => `<div class="kv"><span>${esc(lbl)}</span><b>${esc(val)}</b><i style="--f:${Math.min(1, Math.max(0, frac))}"></i></div>`;
    $('drvCounters').innerHTML =
      (P.crew === 1 ? card(t('dToBreak'), hm(TACHO.N.contDrive - P.cont), P.cont / TACHO.N.contDrive) : '') +
      card(t('dToday'), `${hm(P.day)} / ${hm(dayLim)}`, P.day / dayLim) +
      card(t('dWeek'), `${hm(weekUsed)} / 56:00`, weekUsed / 56) +
      card(t('dReduced'), `${P.reduced} / 3`, P.reduced / 3) +
      card(t('dSinceWeekly'), hm((now - P.weeklyEnd) / H) + ' / 144:00', (now - P.weeklyEnd) / H / 144);
    const next = a.stop === 'break' ? L('Перерыв 45 мин') : P.weeklyDue(now) ? L('Еженедельный отдых') : (P.nextDailyRest() < 11 ? L('Сокращённый ежедневный отдых') : L('Ежедневный отдых')) + ' ' + P.nextDailyRest() + ' ' + L('ч');
    $('drvNext').innerHTML = `<b>${esc(next)}</b> — ${esc(t('dIn'))} ${hm(a.h)}`;
    // driving ban in the country where the truck is now
    const ban = last && window.APPBANS ? APPBANS.here(last.p[0], last.p[1]) : null;
    $('drvBan').hidden = !ban; if (ban) { $('drvBan').className = 'drv-ban ' + ban.cls; $('drvBan').textContent = ban.text; }
    $('drvStopKind').hidden = S.mode !== 'stop';
    [...$('drvStopKind').querySelectorAll('button')].forEach(b => b.classList.toggle('on', b.dataset.kind === S.stopKind));
    const show = a.h <= 0.5 || $('drvAhead').dataset.force === '1';
    const list = show ? ahead(a.h) : [];
    $('drvAhead').innerHTML = show ? (list.length ? `<h3>${esc(t('dAhead'))}</h3>` + list.map((x, i) =>
      `<div class="card"><b>${esc(GLL.tx(x.s.name))}</b> · ${x.d.toFixed(0)} ${esc(t('kmAway'))}${i === 0 && x.near && x.d > x.reach * 0.8 ?` · <b>${esc(t('dLast'))}</b>` : ''}<div class="w">${esc(GLL.tx(x.s.price) || (t('kinds')[x.s.kind] || ''))}</div>
        <a class="btn small" href="${esc(GLL.navUrl(x.s))}" target="_blank" rel="noopener">${esc(t('navigate'))}</a></div>`).join('') : `<p class="w">${esc(t('dNoAhead'))}</p>`) : '';
  }
  function startTrip(resume) {
    if (!resume) P = new TACHO.Planner({ mode: $('drvMode').value, crew: +$('drvCrew').value, start: new Date(), weekDriven: +$('drvWeek').value || 0,
      reducedUsed: +$('drvRed').value || 0, extUsed: +$('drvExt').value || 0 });
    S.on = true; S.ended = 0; S.mode = 'stop'; S.since = Date.now(); S.lastTick = Date.now(); S.started = S.started && resume ? S.started : Date.now(); S.warned = {};
    save(); gps(true); render();
    try { if (LN) LN.requestPermissions(); else if (window.Notification && Notification.permission === 'default') Notification.requestPermission(); } catch (e) {}
  }
  function endTrip() { tick(); S.on = false; S.ended = Date.now(); save(); gps(false); render(); }
  async function gps(on) {
    if (BG) {
      if (on && !watch) watch = await BG.addWatcher({ backgroundTitle: t('dBgTitle'), backgroundMessage: t('dBgMsg'), requestPermissions: true, stale: false, distanceFilter: 15 },
        (loc, err) => { if (err) { $('drvState').textContent = err.code === 'NOT_AUTHORIZED' ? t('dNeedLoc') : t('noGps');
            if (err.code === 'NOT_AUTHORIZED' && confirm(t('dNeedLoc'))) BG.openSettings(); return; }
          if (loc) onFix({ timestamp: loc.time || Date.now(), coords: { latitude: loc.latitude, longitude: loc.longitude, speed: loc.speed, accuracy: loc.accuracy } }); });
      if (!on && watch) { BG.removeWatcher({ id: watch }); watch = null; }
    } else {
      if (on && !watch && navigator.geolocation) watch = navigator.geolocation.watchPosition(onFix, () => { $('drvState').textContent = t('noGps'); }, { enableHighAccuracy: true, maximumAge: 5000, timeout: 30000 });
      if (!on && watch != null) { navigator.geolocation.clearWatch(watch); watch = null; }
    }
    try { if (on && !BG && navigator.wakeLock && !wakeLock) wakeLock = await navigator.wakeLock.request('screen'); if (!on && wakeLock) { wakeLock.release(); wakeLock = null; } } catch (e) {}
    clearInterval(timer); if (on) timer = setInterval(() => { tick(); render(); }, 15000);
  }
  function rules() {
    const d = (window.TACHO_I18N && TACHO_I18N[I18N.lang]) || null, list = d ? d.rules : TACHO.RULES;
    $('drvRules').innerHTML = list.map(r => `<p><b>${esc(r.t)}.</b> ${esc(r.n)} <i class="w">(${esc(r.s)})</i></p>`).join('');
  }
  function labels() {
    document.querySelectorAll('[data-td]').forEach(el => el.textContent = t(el.dataset.td === 'dNote' && BG ? 'dNoteApp' : el.dataset.td));
    $('drvMode').options[0].textContent = t('dModeOpt'); $('drvMode').options[1].textContent = t('dModeStd');
    $('drvCrew').options[0].textContent = t('dCrew1'); $('drvCrew').options[1].textContent = t('dCrew2');
    rules(); render();
  }

  // events
  $('drvStart').addEventListener('click', () => startTrip(false));
  $('drvResume').addEventListener('click', () => startTrip(true));
  $('drvEnd').addEventListener('click', () => { if (confirm(t('dEndConfirm'))) endTrip(); });
  $('drvStopKind').addEventListener('click', e => { const b = e.target.closest('[data-kind]'); if (!b) return; S.stopKind = b.dataset.kind; save(); render(); });
  $('drvShowAhead').addEventListener('click', () => { $('drvAhead').dataset.force = $('drvAhead').dataset.force === '1' ? '' : '1'; render(); });
  document.addEventListener('gll:lang', labels);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && S.on) { tick(); render(); } });

  load(); labels(); if (S.on && P) gps(true);
})();
