// GLL drivers assistant — Paperwork tab: a request to GL Logistics (vignette, road toll box, insurance, permits, transit docs).
// No server: the request is sent from the driver's phone through WhatsApp or e-mail with the text filled in.
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const WA = '37493661454', MAIL = 'info@gllogistics.org', KEY = 'gll_order_v1';
  const T = {
    ru: { intro: 'Оставьте заявку — менеджер GL Logistics свяжется с вами и пришлёт стоимость.', svc: 'Что нужно', cc: 'Страна', plate: 'Номер тягача / прицепа', from: 'С даты', days: 'Срок, дней', name: 'Имя', phone: 'Телефон (WhatsApp)', note: 'Комментарий', wa: 'Отправить в WhatsApp', mail: 'Отправить на e-mail', need: 'Заполните услугу, номер машины и телефон', head: 'Заявка из приложения GLL drivers assistant',
      s: { vig: 'Виньетка', toll: 'Бортовое устройство / дорожный сбор', ins: 'Страховка (Зелёная карта, CMR)', perm: 'Разрешение (ЕКМТ, двустороннее)', tr: 'Транзитные документы (T1, TIR)', park: 'Бронь стоянки', other: 'Другое' } },
    en: { intro: 'Send a request — a GL Logistics manager will contact you with the price.', svc: 'Service', cc: 'Country', plate: 'Tractor / trailer registration', from: 'From', days: 'Days', name: 'Name', phone: 'Phone (WhatsApp)', note: 'Comment', wa: 'Send via WhatsApp', mail: 'Send by e-mail', need: 'Please fill in the service, registration and phone', head: 'Request from the GLL drivers assistant app',
      s: { vig: 'Vignette', toll: 'On-board unit / road toll', ins: 'Insurance (Green Card, CMR)', perm: 'Permit (ECMT, bilateral)', tr: 'Transit documents (T1, TIR)', park: 'Truck park booking', other: 'Other' } },
    hy: { intro: 'Թողեք հայտ․ GL Logistics-ի մենեջերը կկապվի ձեզ հետ և կուղարկի արժեքը։', svc: 'Ինչ է պետք', cc: 'Երկիր', plate: 'Քարշակի / կցասայլի համարանիշ', from: 'Ամսաթվից', days: 'Ժամկետ, օր', name: 'Անուն', phone: 'Հեռախոս (WhatsApp)', note: 'Մեկնաբանություն', wa: 'Ուղարկել WhatsApp-ով', mail: 'Ուղարկել էլ. փոստով', need: 'Լրացրեք ծառայությունը, համարանիշը և հեռախոսը', head: 'Հայտ GLL drivers assistant հավելվածից',
      s: { vig: 'Վինյետ', toll: 'Բորտային սարք / ճանապարհավճար', ins: 'Ապահովագրություն (Կանաչ քարտ, CMR)', perm: 'Թույլտվություն (ԵԿՄՏ, երկկողմ)', tr: 'Տարանցման փաստաթղթեր (T1, TIR)', park: 'Կայանատեղիի ամրագրում', other: 'Այլ' } },
    de: { intro: 'Anfrage senden – ein Disponent von GL Logistics meldet sich mit dem Preis.', svc: 'Leistung', cc: 'Land', plate: 'Kennzeichen Zugmaschine / Auflieger', from: 'Ab', days: 'Tage', name: 'Name', phone: 'Telefon (WhatsApp)', note: 'Kommentar', wa: 'Per WhatsApp senden', mail: 'Per E-Mail senden', need: 'Bitte Leistung, Kennzeichen und Telefon ausfüllen', head: 'Anfrage aus der App GLL drivers assistant',
      s: { vig: 'Vignette', toll: 'Mautbox / Maut', ins: 'Versicherung (Grüne Karte, CMR)', perm: 'Genehmigung (CEMT, bilateral)', tr: 'Transitdokumente (T1, TIR)', park: 'Parkplatzbuchung', other: 'Sonstiges' } },
    tr: { intro: 'Talep gönderin — GL Logistics yetkilisi sizinle iletişime geçip fiyatı iletir.', svc: 'Hizmet', cc: 'Ülke', plate: 'Çekici / dorse plakası', from: 'Başlangıç', days: 'Gün', name: 'Ad', phone: 'Telefon (WhatsApp)', note: 'Not', wa: 'WhatsApp ile gönder', mail: 'E-posta ile gönder', need: 'Hizmeti, plakayı ve telefonu doldurun', head: 'GLL drivers assistant uygulamasından talep',
      s: { vig: 'Vinyet', toll: 'OBU cihazı / geçiş ücreti', ins: 'Sigorta (Yeşil Kart, CMR)', perm: 'İzin belgesi (CEMT, ikili)', tr: 'Transit belgeleri (T1, TIR)', park: 'Park yeri rezervasyonu', other: 'Diğer' } },
    kk: { intro: 'Өтінім қалдырыңыз — GL Logistics менеджері сізбен байланысып, бағасын жібереді.', svc: 'Не керек', cc: 'Ел', plate: 'Тартқыш / тіркеме нөмірі', from: 'Күннен бастап', days: 'Мерзімі, күн', name: 'Аты', phone: 'Телефон (WhatsApp)', note: 'Пікір', wa: 'WhatsApp арқылы жіберу', mail: 'E-mail арқылы жіберу', need: 'Қызметті, көлік нөмірін және телефонды толтырыңыз', head: 'GLL drivers assistant қосымшасынан өтінім',
      s: { vig: 'Виньетка', toll: 'Борттық құрылғы / жол ақысы', ins: 'Сақтандыру (Жасыл карта, CMR)', perm: 'Рұқсат (ЕКМТ, екіжақты)', tr: 'Транзит құжаттары (T1, TIR)', park: 'Тұрақты брондау', other: 'Басқа' } },
  };
  const CC = ['Турция', 'Болгария', 'Румыния', 'Венгрия', 'Словакия', 'Чехия', 'Польша', 'Германия', 'Австрия', 'Словения', 'Хорватия', 'Италия', 'Франция', 'Испания', 'Греция', 'Грузия', 'Армения', 'Азербайджан', 'Казахстан', 'Россия', 'Беларусь'];
  const t = k => (T[I18N.lang] || T.en)[k];
  let saved = {}; try { saved = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) {}

  function render() {
    const s = t('s'), cn = c => window.COUNTRY_NAMES ? COUNTRY_NAMES.name(c, I18N.lang) : c;
    $('ordForm').innerHTML = `<p class="w">${esc(t('intro'))}</p>
      <div class="opts">
        <label><span>${esc(t('svc'))}</span><select id="oSvc">${Object.keys(s).map(k => `<option value="${k}">${esc(s[k])}</option>`).join('')}</select></label>
        <label><span>${esc(t('cc'))}</span><select id="oCc">${CC.filter(c => !I18N.hidden(c)).map(c => `<option value="${esc(c)}">${esc(cn(c))}</option>`).join('')}</select></label>
        <label><span>${esc(t('plate'))}</span><input id="oPlate" autocomplete="off" value="${esc(saved.plate || '')}"></label>
        <label><span>${esc(t('from'))}</span><input id="oFrom" type="date"></label>
        <label><span>${esc(t('days'))}</span><input id="oDays" type="number" min="1" max="365" value="10"></label>
        <label><span>${esc(t('name'))}</span><input id="oName" autocomplete="name" value="${esc(saved.name || '')}"></label>
        <label><span>${esc(t('phone'))}</span><input id="oPhone" type="tel" autocomplete="tel" value="${esc(saved.phone || '')}"></label>
      </div>
      <label class="opts" style="grid-template-columns:1fr"><span class="w">${esc(t('note'))}</span><textarea id="oNote" rows="3" style="font:inherit;color:var(--ink);background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:8px"></textarea></label>
      <p class="alert" id="oErr" hidden></p>
      <div class="row" style="flex-wrap:wrap;justify-content:flex-start"><button type="button" class="btn" id="oWa">${esc(t('wa'))}</button><button type="button" class="btn ghost" id="oMail">${esc(t('mail'))}</button></div>`;
    $('oWa').onclick = () => send('wa'); $('oMail').onclick = () => send('mail');
  }
  function text() {
    const s = T.ru.s, v = id => $(id).value.trim();
    // the text goes to the GL office, so it is written in Russian (plus the driver's language for reference)
    return [T.ru.head + (I18N.lang !== 'ru' ? ` (${I18N.lang})` : ''), `${T.ru.svc}: ${s[v('oSvc')]}`, `${T.ru.cc}: ${v('oCc')}`, `${T.ru.plate}: ${v('oPlate')}`,
      v('oFrom') ? `${T.ru.from}: ${v('oFrom')}` : '', `${T.ru.days}: ${v('oDays')}`, v('oName') ? `${T.ru.name}: ${v('oName')}` : '', `${T.ru.phone}: ${v('oPhone')}`, v('oNote') ? `${T.ru.note}: ${v('oNote')}` : '']
      .filter(Boolean).join('\n');
  }
  function send(how) {
    if (!$('oPlate').value.trim() || !$('oPhone').value.trim()) { $('oErr').textContent = t('need'); $('oErr').hidden = false; return; }
    $('oErr').hidden = true;
    saved = { plate: $('oPlate').value.trim(), name: $('oName').value.trim(), phone: $('oPhone').value.trim() };
    try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch (e) {}
    const body = text();
    const url = how === 'wa' ? `https://wa.me/${WA}?text=${encodeURIComponent(body)}` : `mailto:${MAIL}?subject=${encodeURIComponent(T.ru.head)}&body=${encodeURIComponent(body)}`;
    window.open(url, '_blank');
  }
  document.addEventListener('gll:lang', render);
  render();
})();
