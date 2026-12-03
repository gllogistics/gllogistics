// GL Logistics — запреты движения грузовиков по странам (выходные, праздники, ночь) по МЕСТНОМУ времени страны.
// Один модуль для калькулятора, карты TIR парковок и приложения GLL drivers assistant.
(function (root) {
  'use strict';
  const H = 3600e3;
  // часовой пояс страны: время запрета считается по местным часам, а не по часам того, кто смотрит
  const TZ = { DE: 'Europe/Berlin', AT: 'Europe/Vienna', FR: 'Europe/Paris', IT: 'Europe/Rome', CH: 'Europe/Zurich', CZ: 'Europe/Prague', SK: 'Europe/Bratislava',
    HU: 'Europe/Budapest', SI: 'Europe/Ljubljana', PL: 'Europe/Warsaw', ES: 'Europe/Madrid', RO: 'Europe/Bucharest', BG: 'Europe/Sofia', GR: 'Europe/Athens', HR: 'Europe/Zagreb' };
  const easter = y => { const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3),
    h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), mo = Math.floor((h + l - 7 * m + 114) / 31);
    return new Date(Date.UTC(y, mo - 1, (h + l - 7 * m + 114) % 31 + 1)); };
  const HOLI = { // фиксированные даты ММ-ДД и смещения от Пасхи (дни)
    DE: { f: ['01-01', '05-01', '10-03', '12-25', '12-26'], e: [-2, 1, 39, 50] },
    AT: { f: ['01-01', '01-06', '05-01', '08-15', '10-26', '11-01', '12-08', '12-25', '12-26'], e: [1, 39, 50, 60] },
    FR: { f: ['01-01', '05-01', '05-08', '07-14', '08-15', '11-01', '11-11', '12-25'], e: [1, 39, 50] },
    IT: { f: ['01-01', '01-06', '04-25', '05-01', '06-02', '08-15', '11-01', '12-08', '12-25', '12-26'], e: [1] },
    CH: { f: ['01-01', '08-01', '12-25', '12-26'], e: [-2, 1, 39, 50] },
    CZ: { f: ['01-01', '05-01', '05-08', '07-05', '07-06', '09-28', '10-28', '11-17', '12-24', '12-25', '12-26'], e: [-2, 1] },
    SK: { f: ['01-01', '01-06', '05-01', '05-08', '07-05', '08-29', '11-01', '11-17', '12-24', '12-25', '12-26'], e: [-2, 1] },
    HU: { f: ['01-01', '03-15', '05-01', '08-20', '10-23', '11-01', '12-25', '12-26'], e: [-2, 1, 50] },
    SI: { f: ['01-01', '01-02', '02-08', '04-27', '05-01', '05-02', '06-25', '08-15', '10-31', '11-01', '12-25', '12-26'], e: [1] },
    PL: { f: ['01-01', '01-06', '05-01', '05-03', '08-15', '11-01', '11-11', '12-25', '12-26'], e: [0, 1, 60] } };
  const hcache = {};
  const isHoliday = (c, y, mm, dd) => { const H0 = HOLI[c]; if (!H0) return false; const k = c + y;
    if (!hcache[k]) { const s = new Set(H0.f), E = easter(y); H0.e.forEach(o => { const x = new Date(E.getTime() + o * 864e5);
      s.add(String(x.getUTCMonth() + 1).padStart(2, '0') + '-' + String(x.getUTCDate()).padStart(2, '0')); }); hcache[k] = s; }
    return hcache[k].has(String(mm).padStart(2, '0') + '-' + String(dd).padStart(2, '0')); };
  // местная дата и время в стране c в момент t
  const fmtCache = {};
  function local(c, t) {
    const tz = TZ[c] || 'Europe/Berlin';
    const f = fmtCache[tz] || (fmtCache[tz] = new Intl.DateTimeFormat('en-GB', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', weekday: 'short', hourCycle: 'h23' }));
    const p = {}; f.formatToParts(new Date(t)).forEach(x => p[x.type] = x.value);
    return { y: +p.year, m: +p.month, d: +p.day, h: +p.hour + (+p.minute) / 60, dow: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday) };
  }
  // окна запрета [с, до] в часах местного дня
  const BANS = {
    DE: { min: 7.5, f: s => [...(s.sun ? [[0, 22]] : []), ...(s.dow === 6 && (s.m === 7 || s.m === 8) ? [[7, 20]] : [])],
      t: 'Свыше 7,5 т: воскресенья и праздники 0:00–22:00; в июле–августе по субботам 7:00–20:00 на основных автобанах.' },
    AT: { min: 7.5, f: s => [...(s.sun ? [[0, 22]] : []), ...(s.dow === 6 ? [[15, 24]] : []), [0, 5], [22, 24]],
      t: 'Свыше 7,5 т: суббота 15:00 — воскресенье 22:00, праздники 0:00–22:00. Ночной запрет каждый день 22:00–5:00 (малошумные машины с табличкой «L» могут ехать, кроме отдельных трасс). В Тироле дополнительно: секторальные запреты и дозированный пропуск у Куфштайна.' },
    FR: { min: 7.5, f: s => [...(s.sun ? [[0, 22]] : []), ...(s.eve ? [[22, 24]] : [])],
      t: 'Свыше 7,5 т: с 22:00 субботы (и кануна праздника) до 22:00 воскресенья (праздника). Летом есть дополнительные субботние запреты.' },
    IT: { min: 7.5, f: s => s.sun ? [s.m >= 6 && s.m <= 9 ? [7, 22] : [9, 22]] : [],
      t: 'Свыше 7,5 т: воскресенья и праздники 9:00–22:00, с июня по сентябрь 7:00–22:00. Летом и в отдельные дни — дополнительные даты по календарю министерства.' },
    CH: { min: 3.5, f: s => s.sun ? [[0, 24]] : [[0, 5], [22, 24]],
      t: 'Свыше 3,5 т: ночной запрет каждый день 22:00–5:00, воскресенья и праздники весь день.' },
    CZ: { min: 7.5, f: s => [...(s.sun ? [[13, 22]] : []), ...(s.m === 7 || s.m === 8 ? s.dow === 5 ? [[17, 21]] : s.dow === 6 ? [[7, 13]] : [] : [])],
      t: 'Свыше 7,5 т на трассах и дорогах I класса: воскресенья и праздники 13:00–22:00; июль–август: пятница 17:00–21:00, суббота 7:00–13:00.' },
    SK: { min: 7.5, f: s => [...(s.sun ? [[0, 22]] : []), ...(s.dow === 6 && (s.m === 7 || s.m === 8) ? [[7, 19]] : [])],
      t: 'Свыше 7,5 т: воскресенья и праздники 0:00–22:00; июль–август суббота 7:00–19:00.' },
    HU: { min: 7.5, f: s => [...(s.sun ? [[0, 22]] : []), ...(s.eve ? [[22, 24]] : []), ...(s.dow === 6 && (s.m === 7 || s.m === 8 || (s.m === 6 && s.d >= 15)) ? [[15, 24]] : [])],
      t: 'Свыше 7,5 т: с 22:00 субботы (кануна праздника) до 22:00 воскресенья (праздника); летом с 15 июня — с 15:00 субботы.' },
    SI: { min: 7.5, f: s => [...(s.sun ? [[8, 21]] : []), ...(s.dow === 6 && s.m >= 7 && s.m <= 8 ? [[8, 13]] : [])],
      t: 'Свыше 7,5 т: воскресенья и праздники 8:00–21:00; летом субботы 8:00–13:00.' },
    PL: { min: 12, f: s => { const summer = (s.m === 6 && s.d >= 26) || s.m === 7 || s.m === 8;
      if (s.hol) return [[8, 22]]; if (summer) return s.dow === 5 ? [[18, 22]] : s.dow === 6 ? [[8, 14]] : s.dow === 0 ? [[8, 22]] : [];
      return s.eveHol ? [[18, 22]] : []; },
      t: 'Свыше 12 т: праздники 8:00–22:00, накануне праздника 18:00–22:00; в каникулы (с 26 июня до конца августа) пятница 18–22, суббота 8–14, воскресенье 8–22.' },
  };
  const NAME = { DE: 'Германия', AT: 'Австрия', FR: 'Франция', IT: 'Италия', CH: 'Швейцария', CZ: 'Чехия', SK: 'Словакия', HU: 'Венгрия', SI: 'Словения', PL: 'Польша' };
  const CENTER = { DE: [51.1, 10.4], AT: [47.6, 14.1], FR: [46.6, 2.4], IT: [43.0, 12.5], CH: [46.8, 8.2], CZ: [49.8, 15.5], SK: [48.7, 19.6], HU: [47.2, 19.4], SI: [46.1, 14.8], PL: [52.1, 19.4] };
  function dayWindows(c, t) {
    const B = BANS[c], s = local(c, t), nxt = local(c, t + 24 * H);
    const hol = isHoliday(c, s.y, s.m, s.d), nhol = isHoliday(c, nxt.y, nxt.m, nxt.d);
    return B.f({ dow: s.dow, m: s.m, d: s.d, hol, sun: s.dow === 0 || hol, eve: nxt.dow === 0 || nhol, eveHol: nhol });
  }
  // если в момент t грузовик массой truckT в стране c под запретом — момент окончания запрета, иначе 0
  function banEnd(c, t, truckT) {
    const B = BANS[c]; if (!B || (truckT || 40) <= B.min) return 0;
    let end = 0;
    for (let k = 0; k < 4; k++) {
      const s = local(c, t), w = dayWindows(c, t).find(x => s.h >= x[0] && s.h < x[1]); if (!w) break;
      end = t + (w[1] - s.h) * H;               // конец окна в этих местных сутках
      if (w[1] < 24) break; t = end + 60e3;      // окно до 24:00 — проверяем следующие сутки
    }
    return end ? Math.round(end / 60e3) * 60e3 : 0;
  }
  // ближайшие окна запрета в стране c начиная с t (до hours часов вперёд)
  function upcoming(c, t, hours, truckT) {
    const out = []; const step = 15 * 60e3; let cur = null;
    // шаг по ровным четвертям часа, чтобы начало окна было точным (22:00, а не 22:14)
    const first = banEnd(c, t, truckT) ? t : Math.ceil(t / step) * step;
    for (let x = first; x < t + hours * H; x += step) {
      const e = banEnd(c, x, truckT);
      if (e) { if (!cur) cur = [x, e]; else cur[1] = Math.max(cur[1], e); x = Math.max(x, e - step); }
      else if (cur) { out.push(cur); cur = null; }
    }
    if (cur) out.push(cur);
    return out;
  }
  function status(c, t, truckT) {
    const end = banEnd(c, t, truckT);
    const next = end ? null : (upcoming(c, t, 96, truckT)[0] || null);
    return { active: !!end, until: end || null, next };
  }
  root.TRUCKBANS = { BANS, HOLI, TZ, NAME, CENTER, local, isHoliday, banEnd, upcoming, status,
    NOTE: 'Учтены общенациональные запреты (DE, AT, FR, IT, CH, CZ, SK, HU, SI, PL) по местному времени страны; региональные, разовые запреты и исключения для отдельных грузов не учтены.' };
})(typeof window !== 'undefined' ? window : globalThis);
