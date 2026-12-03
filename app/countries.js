// Country names in the 6 app languages (does not depend on the phone's built-in name tables).
// Keys are the Russian names used in the GL parking data.
window.COUNTRY_NAMES = (function () {
  const rows = [
    // ru, hy, en, de, tr, kk
    ['Австрия', 'Ավստրիա', 'Austria', 'Österreich', 'Avusturya', 'Австрия'],
    ['Азербайджан', 'Ադրբեջան', 'Azerbaijan', 'Aserbaidschan', 'Azerbaycan', 'Әзірбайжан'],
    ['Армения', 'Հայաստան', 'Armenia', 'Armenien', 'Ermenistan', 'Армения'],
    ['Беларусь', 'Բելառուս', 'Belarus', 'Belarus', 'Belarus', 'Беларусь'],
    ['Бельгия', 'Բելգիա', 'Belgium', 'Belgien', 'Belçika', 'Бельгия'],
    ['Болгария', 'Բուլղարիա', 'Bulgaria', 'Bulgarien', 'Bulgaristan', 'Болгария'],
    ['Босния и Герцеговина', 'Բոսնիա և Հերցեգովինա', 'Bosnia and Herzegovina', 'Bosnien und Herzegowina', 'Bosna-Hersek', 'Босния және Герцеговина'],
    ['Великобритания', 'Միացյալ Թագավորություն', 'United Kingdom', 'Vereinigtes Königreich', 'Birleşik Krallık', 'Ұлыбритания'],
    ['Венгрия', 'Հունգարիա', 'Hungary', 'Ungarn', 'Macaristan', 'Венгрия'],
    ['Германия', 'Գերմանիա', 'Germany', 'Deutschland', 'Almanya', 'Германия'],
    ['Греция', 'Հունաստան', 'Greece', 'Griechenland', 'Yunanistan', 'Грекия'],
    ['Грузия', 'Վրաստան', 'Georgia', 'Georgien', 'Gürcistan', 'Грузия'],
    ['Дания', 'Դանիա', 'Denmark', 'Dänemark', 'Danimarka', 'Дания'],
    ['Ирландия', 'Իռլանդիա', 'Ireland', 'Irland', 'İrlanda', 'Ирландия'],
    ['Норвегия', 'Նորվեգիա', 'Norway', 'Norwegen', 'Norveç', 'Норвегия'],
    ['Испания', 'Իսպանիա', 'Spain', 'Spanien', 'İspanya', 'Испания'],
    ['Италия', 'Իտալիա', 'Italy', 'Italien', 'İtalya', 'Италия'],
    ['Казахстан', 'Ղազախստան', 'Kazakhstan', 'Kasachstan', 'Kazakistan', 'Қазақстан'],
    ['Латвия', 'Լատվիա', 'Latvia', 'Lettland', 'Letonya', 'Латвия'],
    ['Литва', 'Լիտվա', 'Lithuania', 'Litauen', 'Litvanya', 'Литва'],
    ['Люксембург', 'Լյուքսեմբուրգ', 'Luxembourg', 'Luxemburg', 'Lüksemburg', 'Люксембург'],
    ['Марокко', 'Մարոկո', 'Morocco', 'Marokko', 'Fas', 'Марокко'],
    ['Нидерланды', 'Նիդեռլանդներ', 'Netherlands', 'Niederlande', 'Hollanda', 'Нидерланд'],
    ['Польша', 'Լեհաստան', 'Poland', 'Polen', 'Polonya', 'Польша'],
    ['Португалия', 'Պորտուգալիա', 'Portugal', 'Portugal', 'Portekiz', 'Португалия'],
    ['Россия', 'Ռուսաստան', 'Russia', 'Russland', 'Rusya', 'Ресей'],
    ['Румыния', 'Ռումինիա', 'Romania', 'Rumänien', 'Romanya', 'Румыния'],
    ['Северная Македония', 'Հյուսիսային Մակեդոնիա', 'North Macedonia', 'Nordmazedonien', 'Kuzey Makedonya', 'Солтүстік Македония'],
    ['Сербия', 'Սերբիա', 'Serbia', 'Serbien', 'Sırbistan', 'Сербия'],
    ['Словакия', 'Սլովակիա', 'Slovakia', 'Slowakei', 'Slovakya', 'Словакия'],
    ['Словения', 'Սլովենիա', 'Slovenia', 'Slowenien', 'Slovenya', 'Словения'],
    ['Турция', 'Թուրքիա', 'Türkiye', 'Türkei', 'Türkiye', 'Түркия'],
    ['Финляндия', 'Ֆինլանդիա', 'Finland', 'Finnland', 'Finlandiya', 'Финляндия'],
    ['Франция', 'Ֆրանսիա', 'France', 'Frankreich', 'Fransa', 'Франция'],
    ['Хорватия', 'Խորվաթիա', 'Croatia', 'Kroatien', 'Hırvatistan', 'Хорватия'],
    ['Черногория', 'Չեռնոգորիա', 'Montenegro', 'Montenegro', 'Karadağ', 'Черногория'],
    ['Китай', 'Չինաստան', 'China', 'China', 'Çin', 'Қытай'],
    ['Сирия', 'Սիրիա', 'Syria', 'Syrien', 'Suriye', 'Сирия'],
    ['Кыргызстан', 'Ղրղզստան', 'Kyrgyzstan', 'Kirgisistan', 'Kırgızistan', 'Қырғызстан'],
    ['Таджикистан', 'Տաջիկստան', 'Tajikistan', 'Tadschikistan', 'Tacikistan', 'Тәжікстан'],
    ['Чехия', 'Չեխիա', 'Czechia', 'Tschechien', 'Çekya', 'Чехия'],
    ['Швейцария', 'Շվեյցարիա', 'Switzerland', 'Schweiz', 'İsviçre', 'Швейцария'],
    ['Швеция', 'Շվեդիա', 'Sweden', 'Schweden', 'İsveç', 'Швеция'],
    ['Эстония', 'Էստոնիա', 'Estonia', 'Estland', 'Estonya', 'Эстония']
  ];
  const L = ['ru', 'hy', 'en', 'de', 'tr', 'kk'], map = {};
  for (const r of rows) map[r[0]] = Object.fromEntries(L.map((l, i) => [l, r[i]]));
  // "в сторону X" inside motorway rest-area addresses
  const TOWARD = { ru: 'в сторону', hy: 'դեպի', en: 'towards', de: 'Richtung', tr: 'yönü:', kk: 'бағыты:' };
  return {
    name: (ru, lang) => (map[ru] && map[ru][lang]) || ru,
    // "Германия, A1, в сторону Puttgarden" → localized country prefix and direction word
    where(w, lang) {
      if (!w || lang === 'ru') return w;
      let s = w;
      for (const ru of Object.keys(map)) if (s.startsWith(ru + ',') || s === ru) { s = map[ru][lang] + s.slice(ru.length); break; }
      return s.replace(/в сторону/g, TOWARD[lang] || 'towards');
    }
  };
})();
