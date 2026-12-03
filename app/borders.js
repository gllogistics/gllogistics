// GLL drivers assistant — Borders tab: crossings on GL routes, nearest first, map, navigation, official live-queue sites.
// Data: borders-data.js (generated from the GL website list). Live queue numbers come later through a public GL endpoint.
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const dist = (a, b) => { const r = Math.PI / 180, dLat = (b[0] - a[0]) * r, dLon = (b[1] - a[1]) * r;
    const x = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLon / 2) ** 2; return 12742 * Math.asin(Math.sqrt(x)); };
  const T = {
    ru: { all: 'Все', cauc: 'Кавказ', tr: 'Турция и Балканы', eu: 'ЕС — Беларусь, Россия', asia: 'Центральная Азия', cn: 'Китай', nearest: 'Ближайшие ко мне', live: 'Очередь онлайн', intro: 'Пункты пропуска на маршрутах GL. Живая очередь — на официальном сайте страны (кнопки ниже). Цифры очередей прямо в приложении появятся в следующей версии.', noLink: 'Очередь на этом переходе не публикуется' },
    en: { all: 'All', cauc: 'Caucasus', tr: 'Türkiye & Balkans', eu: 'EU — Belarus, Russia', asia: 'Central Asia', cn: 'China', nearest: 'Nearest to me', live: 'Live queue', intro: 'Border crossings on GL routes. The live queue is on each country’s official website (buttons below). Queue numbers inside the app come in the next version.', noLink: 'No public queue for this crossing' },
    hy: { all: 'Բոլորը', cauc: 'Կովկաս', tr: 'Թուրքիա և Բալկաններ', eu: 'ԵՄ — Բելառուս, Ռուսաստան', asia: 'Կենտրոնական Ասիա', cn: 'Չինաստան', nearest: 'Ինձ մոտակաները', live: 'Հերթն առցանց', intro: 'Անցակետեր GL-ի երթուղիներում։ Կենդանի հերթը՝ երկրի պաշտոնական կայքում (կոճակները ներքևում)։ Հերթերի թվերը հենց հավելվածում կհայտնվեն հաջորդ տարբերակում։', noLink: 'Այս անցակետի հերթը չի հրապարակվում' },
    de: { all: 'Alle', cauc: 'Kaukasus', tr: 'Türkei & Balkan', eu: 'EU — Belarus, Russland', asia: 'Zentralasien', cn: 'China', nearest: 'In meiner Nähe', live: 'Wartezeit live', intro: 'Grenzübergänge auf GL-Routen. Die aktuelle Wartezeit steht auf der offiziellen Seite des Landes (Buttons unten). Wartezeiten direkt in der App kommen mit der nächsten Version.', noLink: 'Für diesen Übergang wird keine Warteschlange veröffentlicht' },
    tr: { all: 'Tümü', cauc: 'Kafkasya', tr: 'Türkiye ve Balkanlar', eu: 'AB — Belarus, Rusya', asia: 'Orta Asya', cn: 'Çin', nearest: 'Bana en yakın', live: 'Canlı kuyruk', intro: 'GL güzergâhlarındaki sınır kapıları. Canlı kuyruk ülkenin resmî sitesinde (aşağıdaki düğmeler). Kuyruk sayıları uygulamaya bir sonraki sürümde gelecek.', noLink: 'Bu kapı için kuyruk yayınlanmıyor' },
    kk: { all: 'Барлығы', cauc: 'Кавказ', tr: 'Түркия және Балқан', eu: 'ЕО — Беларусь, Ресей', asia: 'Орталық Азия', cn: 'Қытай', nearest: 'Маған ең жақын', live: 'Онлайн кезек', intro: 'GL маршруттарындағы өткізу бекеттері. Нақты кезек — елдің ресми сайтында (төмендегі батырмалар). Кезек сандары қосымшада келесі нұсқада пайда болады.', noLink: 'Бұл бекеттің кезегі жарияланбайды' },
  };
  // notes and odd labels from the site list, translated
  const X = {
    'Грузия: стоянка на трассе к Верхнему Ларсу': { en: 'Georgia: truck park on the road to Upper Lars', hy: 'Վրաստան՝ կայանատեղի Վերին Լարսի ճանապարհին', de: 'Georgien: Lkw-Parkplatz an der Straße zum Oberen Lars', tr: 'Gürcistan: Yukarı Lars yolundaki tır parkı', kk: 'Грузия: Жоғарғы Ларс жолындағы тұрақ' },
    'Россия → Грузия, электронная очередь': { en: 'Russia → Georgia, electronic queue', hy: 'Ռուսաստան → Վրաստան, էլեկտրոնային հերթ', de: 'Russland → Georgien, elektronische Warteschlange', tr: 'Rusya → Gürcistan, elektronik kuyruk', kk: 'Ресей → Грузия, электронды кезек' },
    'Публичной очереди для грузовиков нет. Информацию даёт Росгранстрой и перевозчики на пункте.': { en: 'There is no public truck queue. Information comes from Rosgranstroy and carriers at the crossing.', hy: 'Բեռնատարների հրապարակային հերթ չկա։ Տեղեկությունը տալիս են Ռոսգրանստրոյը և անցակետում գտնվող փոխադրողները։', de: 'Keine öffentliche Lkw-Warteschlange. Auskunft geben Rosgranstroi und Frachtführer am Übergang.', tr: 'Tırlar için kamuya açık kuyruk yok. Bilgiyi Rosgranstroy ve kapıdaki taşımacılar verir.', kk: 'Жүк көліктеріне ашық кезек жоқ. Ақпаратты Росгранстрой мен бекеттегі тасымалдаушылар береді.' },
    'Очередь на выезд из России идёт через электронную систему ГИС ЭПД; цифры доступны только после входа в систему. Для Забайкальска бронирование слота обязательно.': { en: 'The exit queue from Russia runs through the GIS EPD electronic system; numbers are visible only after logging in. A booked slot is mandatory for Zabaikalsk.', hy: 'Ռուսաստանից դուրս գալու հերթն անցնում է ԳԻՍ ԷՊԴ էլեկտրոնային համակարգով․ թվերը տեսանելի են միայն մուտք գործելուց հետո։ Զաբայկալսկի համար ժամանակի ամրագրումը պարտադիր է։', de: 'Die Ausreise-Warteschlange aus Russland läuft über das System GIS EPD; Zahlen sieht man nur nach Anmeldung. Für Sabaikalsk ist eine Slot-Buchung Pflicht.', tr: 'Rusya’dan çıkış kuyruğu GIS EPD elektronik sistemiyle yürür; sayılar yalnızca girişten sonra görünür. Zabaykalsk için slot rezervasyonu zorunludur.', kk: 'Ресейден шығу кезегі ГИС ЭПД электронды жүйесі арқылы жүреді; сандар тек жүйеге кіргеннен кейін көрінеді. Забайкальск үшін уақыт брондау міндетті.' },
    'Единственный переход Таджикистан — Китай, горный перевал на высоте около 4360 м. Очередь не публикуется; режим работы и сезон уточняйте у таможни Таджикистана и перевозчиков.': { en: 'The only Tajikistan — China crossing, a mountain pass at about 4,360 m. No queue is published; check opening hours and season with Tajik customs and carriers.', hy: 'Տաջիկստան — Չինաստան միակ անցակետը՝ լեռնանցք մոտ 4360 մ բարձրության վրա։ Հերթը չի հրապարակվում․ աշխատանքային ռեժիմը և սեզոնը ճշտեք Տաջիկստանի մաքսատանը և փոխադրողների մոտ։', de: 'Einziger Übergang Tadschikistan — China, Gebirgspass auf rund 4360 m. Keine Warteschlange veröffentlicht; Öffnungszeiten und Saison beim tadschikischen Zoll und bei Frachtführern erfragen.', tr: 'Tacikistan — Çin arasındaki tek kapı, yaklaşık 4360 m yükseklikte bir dağ geçidi. Kuyruk yayınlanmıyor; çalışma saatlerini ve sezonu Tacik gümrüğünden ve taşımacılardan öğrenin.', kk: 'Тәжікстан — Қытай арасындағы жалғыз бекет, шамамен 4360 м биіктіктегі тау асуы. Кезек жарияланбайды; жұмыс режимі мен маусымын Тәжікстан кеденінен және тасымалдаушылардан біліңіз.' },
  };
  const KG_NOTE = { en: 'No queue is published. The crossing is closed on Chinese weekends and holidays and works on Chinese time; closures are announced by the Kyrgyz Border Service.', hy: 'Հերթը չի հրապարակվում։ Անցակետը փակ է Չինաստանի հանգստյան և տոն օրերին, աշխատում է Չինաստանի ժամանակով․ փակման մասին հայտարարում է Ղրղզստանի սահմանապահ ծառայությունը։', de: 'Keine Warteschlange veröffentlicht. Der Übergang ist an chinesischen Wochenenden und Feiertagen geschlossen und arbeitet nach chinesischer Zeit; Schließungen meldet der kirgisische Grenzdienst.', tr: 'Kuyruk yayınlanmıyor. Kapı Çin hafta sonları ve tatillerinde kapalıdır, Çin saatine göre çalışır; kapanışları Kırgızistan Sınır Servisi duyurur.', kk: 'Кезек жарияланбайды. Бекет ҚХР демалыс және мереке күндері жабық, Қытай уақытымен жұмыс істейді; жабылуын Қырғызстан шекара қызметі хабарлайды.' };
  // Cyrillic → Latin for crossing names in Latin-script languages
  const TL = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'zh', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'kh', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'shch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya' };
  const translit = s => s.replace(/[А-Яа-яЁё]/g, c => { const l = c.toLowerCase(), r = TL[l] ?? c; return c === l ? r : r.charAt(0).toUpperCase() + r.slice(1); });
  const t = k => (T[I18N.lang] || T.en)[k] || T.en[k];
  const title = s => (I18N.lang === 'ru' || I18N.lang === 'kk') ? s : translit(s);
  const pair = s => { if (X[s]) return I18N.lang === 'ru' ? s : (X[s][I18N.lang] || X[s].en);
    return s.split(' — ').map(c => window.COUNTRY_NAMES ? COUNTRY_NAMES.name(c, I18N.lang) : c).join(' — '); };
  const note = s => { if (!s || I18N.lang === 'ru') return s; if (X[s]) return X[s][I18N.lang] || X[s].en; if (/^Очередь на этом переходе не публикуется/.test(s)) return KG_NOTE[I18N.lang] || KG_NOTE.en; return s; };
  const GROUP = b => /Китай/.test(b) && !/Казахстан|Кыргызстан|Таджикистан/.test(b) ? 'cn' : /Казахстан|Кыргызстан|Таджикистан/.test(b) ? 'asia'
    : /Беларусь|Россия — |— Россия|Польша|Литва|Латвия|Эстония/.test(b) && !/Грузия/.test(b) ? 'eu' : /Грузия|Армения|Азербайджан|Россия →/.test(b) ? 'cauc' : 'tr';
  let f = 'all', me = null, map = null, layer = null, view = 'list';

  function list() {
    let a = (window.BORDERS || []).map(p => Object.assign({ g: GROUP(p.b) }, p)).filter(p => (f === 'all' || p.g === f) && !p.b.split(/ — |: | → |, /).some(c => I18N.hidden(c.trim())));
    if (me) { a.forEach(p => p.d = dist(me, [p.a, p.o])); a.sort((x, y) => x.d - y.d); }
    return a;
  }
  function render() {
    $('bdChips').innerHTML = ['all', 'cauc', 'tr', 'eu', 'asia', 'cn'].map(k => `<button type="button" class="chip${f === k ? ' on' : ''}" data-g="${k}">${esc(t(k))}</button>`).join('');
    $('bdIntro').textContent = t('intro'); $('bdNear').textContent = t('nearest');
    const a = list();
    if (view === 'map') return drawMap(a);
    $('bdList').innerHTML = a.map(p => `<li class="card"><h3>${esc(title(p.t))}</h3><div class="w">${esc(pair(p.b))}${p.d != null ? ` · <b class="dist">${Math.round(p.d)} ${esc(I18N.t('kmAway'))}</b>` : ''}</div>
      ${p.n ? `<p class="note">${esc(note(p.n))}</p>` : ''}
      <div class="row" style="justify-content:flex-start;flex-wrap:wrap;margin-top:8px">
        <a class="btn small" href="${esc(window.GLL ? GLL.navUrl({ lat: p.a, lon: p.o, name: p.t }) : '#')}" target="_blank" rel="noopener">${esc(I18N.t('navigate'))}</a>
        ${p.l.length ? p.l.map(x => `<a class="btn small ghost" href="${esc(x[0])}" target="_blank" rel="noopener">${esc(t('live'))} · ${esc(x[1])}</a>`).join('') : `<span class="w">${esc(t('noLink'))}</span>`}
      </div></li>`).join('');
  }
  function drawMap(a) {
    if (!window.L) return;
    if (!map) { map = L.map('bdMap').setView(me || [45, 40], me ? 7 : 4);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '© OpenStreetMap' }).addTo(map); layer = L.layerGroup().addTo(map); }
    setTimeout(() => map.invalidateSize(), 50); layer.clearLayers();
    a.forEach(p => L.circleMarker([p.a, p.o], { radius: 7, color: '#fff', weight: 1.5, fillColor: '#C0392B', fillOpacity: .9 })
      .bindPopup(`<b>${esc(title(p.t))}</b><br>${esc(pair(p.b))}${p.l.map(x => `<br><a href="${esc(x[0])}" target="_blank" rel="noopener">${esc(t('live'))} · ${esc(x[1])}</a>`).join('')}`).addTo(layer));
  }
  $('bdChips').addEventListener('click', e => { const b = e.target.closest('[data-g]'); if (b) { f = b.dataset.g; render(); } });
  $('bdNear').addEventListener('click', () => navigator.geolocation && navigator.geolocation.getCurrentPosition(p => { me = [p.coords.latitude, p.coords.longitude]; render(); }, () => {}, { timeout: 15000, maximumAge: 300000 }));
  $('bdViewSeg').addEventListener('click', e => { const b = e.target.closest('[data-view]'); if (!b) return; view = b.dataset.view;
    [...$('bdViewSeg').children].forEach(x => x.classList.toggle('on', x === b)); $('bdMap').hidden = view !== 'map'; $('bdList').hidden = view !== 'list'; render(); });
  document.addEventListener('gll:lang', () => { $('bdViewSeg').children[0].textContent = I18N.t('list'); $('bdViewSeg').children[1].textContent = I18N.t('map'); render(); });
  $('bdViewSeg').children[0].textContent = I18N.t('list'); $('bdViewSeg').children[1].textContent = I18N.t('map');
  render();
})();
