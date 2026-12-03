// Тахограф: правила и подписи остановок на 6 языках (ru, hy, en, de, tr, kk). Источник ru — RULES в tacho.js.
window.TACHO_I18N = {
 "ru": {
  "rules": [
   {
    "id": "cont",
    "t": "Непрерывное вождение",
    "n": "Не больше 4 ч 30 мин, затем перерыв 45 мин. Перерыв можно разделить: сначала не меньше 15 мин, потом не меньше 30 мин.",
    "s": "561/2006 ст. 7"
   },
   {
    "id": "day",
    "t": "Вождение за день",
    "n": "9 ч между двумя ежедневными отдыхами. Дважды в календарную неделю — до 10 ч.",
    "s": "561/2006 ст. 6(1)"
   },
   {
    "id": "week",
    "t": "Вождение за неделю",
    "n": "Не больше 56 ч в календарную неделю (пн 00:00 — вс 24:00) и не больше 90 ч в две недели подряд.",
    "s": "561/2006 ст. 6(2), 6(3)"
   },
   {
    "id": "drest",
    "t": "Ежедневный отдых",
    "n": "Обычный — не меньше 11 ч. Можно разделить на 3 ч + 9 ч (сначала 3 ч). Между двумя еженедельными отдыхами — до 3 раз сокращённый, не меньше 9 ч, без компенсации. Отдых должен закончиться в течение 24 ч после окончания предыдущего: значит, рабочий день — не больше 13 ч (при 9 ч отдыха — 15 ч).",
    "s": "561/2006 ст. 4, 8(1), 8(2), 8(4)"
   },
   {
    "id": "wrest",
    "t": "Еженедельный отдых",
    "n": "Начинается не позже чем через 6 × 24 ч после конца предыдущего. Обычный — 45 ч, сокращённый — 24 ч. За две недели подряд — два обычных или один обычный и один сокращённый. Недостающее до 45 ч компенсируется одним блоком до конца третьей недели, вместе с другим отдыхом не меньше 9 ч.",
    "s": "561/2006 ст. 8(6), 8(7)"
   },
   {
    "id": "wrest2",
    "t": "Два сокращённых подряд",
    "n": "При международной перевозке водитель может взять два сокращённых еженедельных отдыха подряд вне страны базы, если за четыре недели у него не меньше четырёх еженедельных отдыхов, из них не меньше двух обычных, и компенсация берётся до следующего еженедельного отдыха.",
    "s": "561/2006 ст. 8(6) (2020/1054)"
   },
   {
    "id": "cab",
    "t": "Где отдыхать",
    "n": "Ежедневный и сокращённый еженедельный отдых — можно в кабине на стоянке. Обычный еженедельный 45 ч и компенсацию в кабине проводить нельзя: нужно жильё с удобствами, его оплачивает работодатель.",
    "s": "561/2006 ст. 8(8)"
   },
   {
    "id": "home",
    "t": "Возвращение домой",
    "n": "Работодатель организует возвращение водителя в страну базы или проживания каждые 4 недели (или 3 недели, если два сокращённых еженедельных отдыха подряд).",
    "s": "561/2006 ст. 8(8a)"
   },
   {
    "id": "crew",
    "t": "Сменный экипаж",
    "n": "Если в машине два водителя, каждый должен получить ежедневный отдых не меньше 9 ч в каждые 30 ч. Перерыв засчитывается, пока ведёт второй водитель. В первый час второй водитель может присоединиться позже.",
    "s": "561/2006 ст. 4(o), 8(5)"
   },
   {
    "id": "ferry",
    "t": "Паром и поезд",
    "n": "Обычный ежедневный или сокращённый еженедельный отдых на пароме или поезде можно прерывать не больше двух раз, всего не больше 1 ч, если у водителя есть спальное место (каюта или купе). Обычный еженедельный отдых — так же, если поездка длится 8 ч и больше.",
    "s": "561/2006 ст. 9(1)"
   },
   {
    "id": "exc",
    "t": "Исключение, чтобы доехать",
    "n": "В исключительных случаях, без ущерба безопасности, можно превысить дневное и недельное вождение на 1 ч, чтобы доехать до базы или дома на еженедельный отдых, или на 2 ч — если перед этим был перерыв 30 мин. Причину надо записать на распечатке тахографа. Превышение компенсируется до конца третьей недели.",
    "s": "561/2006 ст. 12"
   },
   {
    "id": "wt",
    "t": "Рабочее время",
    "n": "Погрузка, выгрузка, таможня, ожидание — «другая работа» или «готовность». Перерыв 30 мин после 6 ч работы, 45 мин после 9 ч. В среднем не больше 48 ч работы в неделю, максимум 60 ч.",
    "s": "2002/15/ЕС ст. 4, 5"
   },
   {
    "id": "aetr",
    "t": "Страны вне ЕС (ЕСТР/AETR)",
    "n": "В Турции, на Кавказе, в Казахстане, России, Беларуси и на Балканах действует ЕСТР (AETR) с теми же нормами вождения, перерывов и отдыха. Правило о двух сокращённых еженедельных отдыхах подряд в ЕСТР применяется в своей редакции.",
    "s": "ЕСТР ст. 6–8"
   },
   {
    "id": "ban",
    "t": "Запреты движения",
    "n": "Во многих странах ЕС грузовикам свыше 7,5 т запрещено ездить в выходные и праздники. Время запрета можно использовать как отдых.",
    "s": "национальные правила"
   }
  ],
  "labels": {
   "Перерыв 45 мин": "Перерыв 45 мин",
   "после 4 ч 30 мин за рулём (можно 15 + 30 мин)": "после 4 ч 30 мин за рулём (можно 15 + 30 мин)",
   "Ежедневный отдых": "Ежедневный отдых",
   "Сокращённый ежедневный отдых": "Сокращённый ежедневный отдых",
   "Еженедельный отдых": "Еженедельный отдых",
   "Сокращённый еженедельный отдых": "Сокращённый еженедельный отдых",
   "ч": "ч",
   "мин": "мин",
   "сокращённый, {n} из 3 до еженедельного отдыха": "сокращённый, {n} из 3 до еженедельного отдыха",
   "перед ним день с 10 ч за рулём ({n} из 2 на неделе)": "перед ним день с 10 ч за рулём ({n} из 2 на неделе)",
   "компенсация 21 ч — одним блоком до конца третьей недели, вместе с отдыхом не меньше 9 ч; можно в кабине": "компенсация 21 ч — одним блоком до конца третьей недели, вместе с отдыхом не меньше 9 ч; можно в кабине",
   "обычный еженедельный — не в кабине: нужна гостиница или жильё": "обычный еженедельный — не в кабине: нужна гостиница или жильё",
   "недельная норма вождения исчерпана — стоим до понедельника": "недельная норма вождения исчерпана — стоим до понедельника",
   "сменный экипаж: 9 ч в течение 30 ч": "сменный экипаж: 9 ч в течение 30 ч"
  }
 },
 "hy": {
  "rules": [
   {
    "id": "cont",
    "t": "Անընդհատ վարում",
    "n": "Ոչ ավելի, քան 4 ժ 30 ր, այնուհետև՝ 45 ր ընդմիջում։ Ընդմիջումը կարելի է բաժանել՝ սկզբում առնվազն 15 ր, ապա առնվազն 30 ր։",
    "s": "561/2006 հոդ. 7"
   },
   {
    "id": "day",
    "t": "Օրական վարում",
    "n": "9 ժ երկու օրական հանգստի միջև։ Օրացուցային շաբաթում երկու անգամ՝ մինչև 10 ժ։",
    "s": "561/2006 հոդ. 6(1)"
   },
   {
    "id": "week",
    "t": "Շաբաթական վարում",
    "n": "Օրացուցային շաբաթում (երկ 00:00 — կիր 24:00) ոչ ավելի, քան 56 ժ, և անընդմեջ երկու շաբաթում ոչ ավելի, քան 90 ժ։",
    "s": "561/2006 հոդ. 6(2), 6(3)"
   },
   {
    "id": "drest",
    "t": "Օրական հանգիստ",
    "n": "Սովորական՝ առնվազն 11 ժ։ Կարելի է բաժանել 3 ժ + 9 ժ (սկզբում՝ 3 ժ)։ Երկու շաբաթական հանգստի միջև՝ մինչև 3 անգամ կրճատված, առնվազն 9 ժ, առանց փոխհատուցման։ Հանգիստը պետք է ավարտվի նախորդի ավարտից հետո 24 ժ-ի ընթացքում, հետևաբար աշխատանքային օրը ոչ ավելի է, քան 13 ժ (9 ժ հանգստի դեպքում՝ 15 ժ)։",
    "s": "561/2006 հոդ. 4, 8(1), 8(2), 8(4)"
   },
   {
    "id": "wrest",
    "t": "Շաբաթական հանգիստ",
    "n": "Սկսվում է նախորդի ավարտից ոչ ուշ, քան 6 × 24 ժ հետո։ Սովորական՝ 45 ժ, կրճատված՝ 24 ժ։ Անընդմեջ երկու շաբաթում՝ երկու սովորական կամ մեկ սովորական և մեկ կրճատված։ Մինչև 45 ժ պակասող ժամանակը փոխհատուցվում է մեկ բլոկով մինչև երրորդ շաբաթվա ավարտը՝ առնվազն 9 ժ այլ հանգստի հետ միասին։",
    "s": "561/2006 հոդ. 8(6), 8(7)"
   },
   {
    "id": "wrest2",
    "t": "Երկու կրճատված անընդմեջ",
    "n": "Միջազգային փոխադրման ժամանակ վարորդը կարող է բազայի երկրից դուրս վերցնել երկու կրճատված շաբաթական հանգիստ անընդմեջ, եթե չորս շաբաթվա ընթացքում ունի առնվազն չորս շաբաթական հանգիստ, որոնցից առնվազն երկուսը՝ սովորական, և փոխհատուցումը վերցվում է մինչև հաջորդ շաբաթական հանգիստը։",
    "s": "561/2006 հոդ. 8(6) (2020/1054)"
   },
   {
    "id": "cab",
    "t": "Որտեղ հանգստանալ",
    "n": "Օրական և կրճատված շաբաթական հանգիստը կարելի է անցկացնել խցիկում՝ կայանատեղիում։ Սովորական 45 ժ շաբաթական հանգիստը և փոխհատուցումը խցիկում անցկացնել չի թույլատրվում․ անհրաժեշտ է հարմարություններով կացարան, որի համար վճարում է գործատուն։",
    "s": "561/2006 հոդ. 8(8)"
   },
   {
    "id": "home",
    "t": "Վերադարձ տուն",
    "n": "Գործատուն կազմակերպում է վարորդի վերադարձը բազայի կամ բնակության երկիր յուրաքանչյուր 4 շաբաթը մեկ (կամ 3 շաբաթը մեկ, եթե եղել է երկու կրճատված շաբաթական հանգիստ անընդմեջ)։",
    "s": "561/2006 հոդ. 8(8a)"
   },
   {
    "id": "crew",
    "t": "Փոփոխական անձնակազմ",
    "n": "Եթե մեքենայում երկու վարորդ կա, յուրաքանչյուրը պետք է ստանա առնվազն 9 ժ օրական հանգիստ յուրաքանչյուր 30 ժ-ում։ Ընդմիջումը հաշվվում է, քանի դեռ երկրորդ վարորդն է վարում։ Առաջին ժամում երկրորդ վարորդը կարող է միանալ ավելի ուշ։",
    "s": "561/2006 հոդ. 4(o), 8(5)"
   },
   {
    "id": "ferry",
    "t": "Լաստանավ և գնացք",
    "n": "Սովորական օրական կամ կրճատված շաբաթական հանգիստը լաստանավում կամ գնացքում կարելի է ընդհատել ոչ ավելի, քան երկու անգամ, ընդհանուր առմամբ ոչ ավելի, քան 1 ժ, եթե վարորդն ունի քնելու տեղ (նավախցիկ կամ կուպե)։ Սովորական շաբաթական հանգիստը՝ նույնպես, եթե ուղևորությունը տևում է 8 ժ և ավելի։",
    "s": "561/2006 հոդ. 9(1)"
   },
   {
    "id": "exc",
    "t": "Բացառություն՝ տեղ հասնելու համար",
    "n": "Բացառիկ դեպքերում, առանց անվտանգությանը վնասելու, կարելի է գերազանցել օրական և շաբաթական վարումը 1 ժ-ով՝ շաբաթական հանգստի համար բազա կամ տուն հասնելու նպատակով, կամ 2 ժ-ով, եթե դրանից առաջ եղել է 30 ր ընդմիջում։ Պատճառը պետք է գրանցել տախոգրաֆի տպօրինակի վրա։ Գերազանցումը փոխհատուցվում է մինչև երրորդ շաբաթվա ավարտը։",
    "s": "561/2006 հոդ. 12"
   },
   {
    "id": "wt",
    "t": "Աշխատաժամանակ",
    "n": "Բեռնում, բեռնաթափում, մաքսատուն, սպասում՝ «այլ աշխատանք» կամ «պատրաստականություն»։ Ընդմիջում՝ 30 ր 6 ժ աշխատանքից հետո, 45 ր՝ 9 ժ-ից հետո։ Միջինում ոչ ավելի, քան 48 ժ աշխատանք շաբաթում, առավելագույնը՝ 60 ժ։",
    "s": "2002/15/ԵՀ հոդ. 4, 5"
   },
   {
    "id": "aetr",
    "t": "ԵՄ-ից դուրս երկրներ (ԵՍՏՐ/AETR)",
    "n": "Թուրքիայում, Կովկասում, Ղազախստանում, Ռուսաստանում, Բելառուսում և Բալկաններում գործում է ԵՍՏՐ-ը (AETR)՝ վարման, ընդմիջումների և հանգստի նույն նորմերով։ Անընդմեջ երկու կրճատված շաբաթական հանգստի կանոնը ԵՍՏՐ-ում կիրառվում է իր խմբագրությամբ։",
    "s": "ԵՍՏՐ հոդ. 6–8"
   },
   {
    "id": "ban",
    "t": "Երթևեկության արգելքներ",
    "n": "ԵՄ շատ երկրներում 7,5 տ-ից ավելի բեռնատարներին արգելվում է երթևեկել հանգստյան և տոն օրերին։ Արգելքի ժամանակը կարելի է օգտագործել որպես հանգիստ։",
    "s": "ազգային կանոններ"
   }
  ],
  "labels": {
   "Перерыв 45 мин": "Ընդմիջում 45 ր",
   "после 4 ч 30 мин за рулём (можно 15 + 30 мин)": "4 ժ 30 ր վարելուց հետո (կարելի է 15 + 30 ր)",
   "Ежедневный отдых": "Օրական հանգիստ",
   "Сокращённый ежедневный отдых": "Կրճատված օրական հանգիստ",
   "Еженедельный отдых": "Շաբաթական հանգիստ",
   "Сокращённый еженедельный отдых": "Կրճատված շաբաթական հանգիստ",
   "ч": "ժ",
   "мин": "ր",
   "сокращённый, {n} из 3 до еженедельного отдыха": "կրճատված, {n}-ը 3-ից՝ մինչև շաբաթական հանգիստը",
   "перед ним день с 10 ч за рулём ({n} из 2 на неделе)": "դրանից առաջ՝ 10 ժ վարման օր ({n}-ը 2-ից շաբաթում)",
   "компенсация 21 ч — одним блоком до конца третьей недели, вместе с отдыхом не меньше 9 ч; можно в кабине": "փոխհատուցում 21 ժ՝ մեկ բլոկով մինչև երրորդ շաբաթվա ավարտը, առնվազն 9 ժ հանգստի հետ միասին, կարելի է խցիկում",
   "обычный еженедельный — не в кабине: нужна гостиница или жильё": "սովորական շաբաթական՝ ոչ խցիկում, անհրաժեշտ է հյուրանոց կամ կացարան",
   "недельная норма вождения исчерпана — стоим до понедельника": "շաբաթական վարման նորման սպառված է՝ կանգնում ենք մինչև երկուշաբթի",
   "сменный экипаж: 9 ч в течение 30 ч": "փոփոխական անձնակազմ՝ 9 ժ 30 ժ-ի ընթացքում"
  }
 },
 "en": {
  "rules": [
   {
    "id": "cont",
    "t": "Continuous driving",
    "n": "No more than 4 h 30 min, then a 45-minute break. The break may be split: first at least 15 min, then at least 30 min.",
    "s": "561/2006 art. 7"
   },
   {
    "id": "day",
    "t": "Daily driving time",
    "n": "9 h between two daily rest periods. Twice per calendar week — up to 10 h.",
    "s": "561/2006 art. 6(1)"
   },
   {
    "id": "week",
    "t": "Weekly driving time",
    "n": "No more than 56 h per calendar week (Mon 00:00 — Sun 24:00) and no more than 90 h in any two consecutive weeks.",
    "s": "561/2006 art. 6(2), 6(3)"
   },
   {
    "id": "drest",
    "t": "Daily rest period",
    "n": "Regular — at least 11 h. It may be split into 3 h + 9 h (3 h first). Between two weekly rest periods — up to 3 reduced daily rest periods of at least 9 h, without compensation. The rest must be completed within 24 h of the end of the previous one, so the working day is no longer than 13 h (15 h with a 9-hour rest).",
    "s": "561/2006 art. 4, 8(1), 8(2), 8(4)"
   },
   {
    "id": "wrest",
    "t": "Weekly rest period",
    "n": "Starts no later than 6 × 24 h after the end of the previous one. Regular — 45 h, reduced — 24 h. In any two consecutive weeks — two regular, or one regular and one reduced. The shortfall up to 45 h is compensated en bloc before the end of the third week, attached to another rest period of at least 9 h.",
    "s": "561/2006 art. 8(6), 8(7)"
   },
   {
    "id": "wrest2",
    "t": "Two reduced in a row",
    "n": "In international transport, a driver may take two consecutive reduced weekly rest periods outside the country of establishment, provided that in any four consecutive weeks they take at least four weekly rest periods, of which at least two are regular, and the compensation is taken before the next weekly rest period.",
    "s": "561/2006 art. 8(6) (2020/1054)"
   },
   {
    "id": "cab",
    "t": "Where to rest",
    "n": "Daily rest periods and reduced weekly rest periods may be taken in the cab while parked. The regular 45-hour weekly rest period and compensation must not be taken in the cab: suitable accommodation with adequate facilities is required, paid for by the employer.",
    "s": "561/2006 art. 8(8)"
   },
   {
    "id": "home",
    "t": "Return home",
    "n": "The employer organises the driver's return to the country of establishment or of residence every 4 weeks (or every 3 weeks if two consecutive reduced weekly rest periods were taken).",
    "s": "561/2006 art. 8(8a)"
   },
   {
    "id": "crew",
    "t": "Multi-manning",
    "n": "With two drivers on board, each must have a daily rest period of at least 9 h within each period of 30 h. A break counts while the other driver is driving. During the first hour the second driver may join later.",
    "s": "561/2006 art. 4(o), 8(5)"
   },
   {
    "id": "ferry",
    "t": "Ferry and train",
    "n": "A regular daily rest period or a reduced weekly rest period on a ferry or train may be interrupted no more than twice, for no more than 1 h in total, if the driver has access to a sleeper (cabin or couchette). A regular weekly rest period — likewise, if the journey lasts 8 h or more.",
    "s": "561/2006 art. 9(1)"
   },
   {
    "id": "exc",
    "t": "Exception to reach base",
    "n": "In exceptional circumstances, without jeopardising road safety, daily and weekly driving time may be exceeded by 1 h to reach the operational centre or home for a weekly rest period, or by 2 h if a 30-minute break was taken just before. The reason must be noted on the tachograph printout. The excess is compensated before the end of the third week.",
    "s": "561/2006 art. 12"
   },
   {
    "id": "wt",
    "t": "Working time",
    "n": "Loading, unloading, customs, waiting — “other work” or “availability”. A 30-minute break after 6 h of work, 45 min after 9 h. On average no more than 48 h of work per week, 60 h maximum.",
    "s": "2002/15/EC art. 4, 5"
   },
   {
    "id": "aetr",
    "t": "Non-EU countries (AETR)",
    "n": "Turkey, the Caucasus, Kazakhstan, Russia, Belarus and the Balkans apply the AETR with the same driving time, break and rest rules. The rule on two consecutive reduced weekly rest periods applies under the AETR in its own wording.",
    "s": "AETR art. 6–8"
   },
   {
    "id": "ban",
    "t": "Driving bans",
    "n": "In many EU countries, lorries over 7.5 t are banned from driving at weekends and on public holidays. The ban period can be used as rest.",
    "s": "national rules"
   }
  ],
  "labels": {
   "Перерыв 45 мин": "45-min break",
   "после 4 ч 30 мин за рулём (можно 15 + 30 мин)": "after 4 h 30 min of driving (may be split 15 + 30 min)",
   "Ежедневный отдых": "Daily rest period",
   "Сокращённый ежедневный отдых": "Reduced daily rest period",
   "Еженедельный отдых": "Weekly rest period",
   "Сокращённый еженедельный отдых": "Reduced weekly rest period",
   "ч": "h",
   "мин": "min",
   "сокращённый, {n} из 3 до еженедельного отдыха": "reduced, {n} of 3 before the weekly rest period",
   "перед ним день с 10 ч за рулём ({n} из 2 на неделе)": "preceded by a 10-hour driving day ({n} of 2 this week)",
   "компенсация 21 ч — одним блоком до конца третьей недели, вместе с отдыхом не меньше 9 ч; можно в кабине": "21 h compensation — en bloc before the end of the third week, attached to a rest period of at least 9 h; may be taken in the cab",
   "обычный еженедельный — не в кабине: нужна гостиница или жильё": "regular weekly rest — not in the cab: a hotel or other accommodation is required",
   "недельная норма вождения исчерпана — стоим до понедельника": "weekly driving limit reached — stop until Monday",
   "сменный экипаж: 9 ч в течение 30 ч": "multi-manning: 9 h within 30 h"
  }
 },
 "de": {
  "rules": [
   {
    "id": "cont",
    "t": "Ununterbrochene Lenkzeit",
    "n": "Höchstens 4 Std. 30 Min., dann eine Fahrtunterbrechung von 45 Min. Die Fahrtunterbrechung kann aufgeteilt werden: zuerst mindestens 15 Min., dann mindestens 30 Min.",
    "s": "561/2006 Art. 7"
   },
   {
    "id": "day",
    "t": "Tägliche Lenkzeit",
    "n": "9 Std. zwischen zwei täglichen Ruhezeiten. Zweimal pro Kalenderwoche — bis zu 10 Std.",
    "s": "561/2006 Art. 6(1)"
   },
   {
    "id": "week",
    "t": "Wöchentliche Lenkzeit",
    "n": "Höchstens 56 Std. pro Kalenderwoche (Mo 00:00 — So 24:00) und höchstens 90 Std. in zwei aufeinanderfolgenden Wochen.",
    "s": "561/2006 Art. 6(2), 6(3)"
   },
   {
    "id": "drest",
    "t": "Tägliche Ruhezeit",
    "n": "Regelmäßig — mindestens 11 Std. Sie kann in 3 Std. + 9 Std. aufgeteilt werden (zuerst 3 Std.). Zwischen zwei wöchentlichen Ruhezeiten — bis zu 3-mal reduziert, mindestens 9 Std., ohne Ausgleich. Die Ruhezeit muss innerhalb von 24 Std. nach dem Ende der vorherigen beendet sein: Der Arbeitstag dauert also höchstens 13 Std. (bei 9 Std. Ruhezeit — 15 Std.).",
    "s": "561/2006 Art. 4, 8(1), 8(2), 8(4)"
   },
   {
    "id": "wrest",
    "t": "Wöchentliche Ruhezeit",
    "n": "Beginnt spätestens 6 × 24 Std. nach dem Ende der vorherigen. Regelmäßig — 45 Std., reduziert — 24 Std. In zwei aufeinanderfolgenden Wochen — zwei regelmäßige oder eine regelmäßige und eine reduzierte. Die Differenz zu 45 Std. wird en bloc bis zum Ende der dritten Woche ausgeglichen, zusammen mit einer anderen Ruhezeit von mindestens 9 Std.",
    "s": "561/2006 Art. 8(6), 8(7)"
   },
   {
    "id": "wrest2",
    "t": "Zwei reduzierte hintereinander",
    "n": "Im grenzüberschreitenden Verkehr darf der Fahrer zwei aufeinanderfolgende reduzierte wöchentliche Ruhezeiten außerhalb des Niederlassungslandes einlegen, wenn er in vier aufeinanderfolgenden Wochen mindestens vier wöchentliche Ruhezeiten hat, davon mindestens zwei regelmäßige, und der Ausgleich vor der nächsten wöchentlichen Ruhezeit genommen wird.",
    "s": "561/2006 Art. 8(6) (2020/1054)"
   },
   {
    "id": "cab",
    "t": "Wo die Ruhezeit verbringen",
    "n": "Tägliche Ruhezeiten und reduzierte wöchentliche Ruhezeiten dürfen im Fahrzeug auf einem Parkplatz verbracht werden. Die regelmäßige wöchentliche Ruhezeit von 45 Std. und den Ausgleich darf man nicht im Fahrzeug verbringen: Erforderlich ist eine geeignete Unterkunft mit angemessenen Einrichtungen, die der Arbeitgeber bezahlt.",
    "s": "561/2006 Art. 8(8)"
   },
   {
    "id": "home",
    "t": "Rückkehr nach Hause",
    "n": "Der Arbeitgeber organisiert die Rückkehr des Fahrers in das Niederlassungsland oder an seinen Wohnort alle 4 Wochen (oder alle 3 Wochen bei zwei aufeinanderfolgenden reduzierten wöchentlichen Ruhezeiten).",
    "s": "561/2006 Art. 8(8a)"
   },
   {
    "id": "crew",
    "t": "Mehrfahrerbetrieb",
    "n": "Sind zwei Fahrer im Fahrzeug, muss jeder innerhalb von jeweils 30 Std. eine tägliche Ruhezeit von mindestens 9 Std. erhalten. Die Fahrtunterbrechung zählt, während der andere Fahrer lenkt. In der ersten Stunde darf der zweite Fahrer später hinzukommen.",
    "s": "561/2006 Art. 4(o), 8(5)"
   },
   {
    "id": "ferry",
    "t": "Fähre und Zug",
    "n": "Eine regelmäßige tägliche Ruhezeit oder eine reduzierte wöchentliche Ruhezeit auf einer Fähre oder im Zug darf höchstens zweimal und insgesamt höchstens 1 Std. unterbrochen werden, wenn der Fahrer Zugang zu einer Schlafkabine oder einem Liegeplatz hat. Eine regelmäßige wöchentliche Ruhezeit — ebenso, wenn die Fahrt 8 Std. oder länger dauert.",
    "s": "561/2006 Art. 9(1)"
   },
   {
    "id": "exc",
    "t": "Ausnahme, um anzukommen",
    "n": "In Ausnahmefällen darf, ohne die Verkehrssicherheit zu gefährden, die tägliche und wöchentliche Lenkzeit um 1 Std. überschritten werden, um die Niederlassung oder den Wohnort für die wöchentliche Ruhezeit zu erreichen, oder um 2 Std., wenn unmittelbar davor eine Fahrtunterbrechung von 30 Min. eingelegt wurde. Der Grund ist auf dem Ausdruck des Fahrtenschreibers zu vermerken. Die Überschreitung wird bis zum Ende der dritten Woche ausgeglichen.",
    "s": "561/2006 Art. 12"
   },
   {
    "id": "wt",
    "t": "Arbeitszeit",
    "n": "Beladen, Entladen, Zoll, Warten — „andere Arbeiten“ oder „Bereitschaftszeit“. Pause von 30 Min. nach 6 Std. Arbeit, 45 Min. nach 9 Std. Im Durchschnitt höchstens 48 Std. Arbeit pro Woche, maximal 60 Std.",
    "s": "2002/15/EG Art. 4, 5"
   },
   {
    "id": "aetr",
    "t": "Länder außerhalb der EU (AETR)",
    "n": "In der Türkei, im Kaukasus, in Kasachstan, Russland, Belarus und auf dem Balkan gilt das AETR mit denselben Regeln für Lenkzeiten, Fahrtunterbrechungen und Ruhezeiten. Die Regel über zwei aufeinanderfolgende reduzierte wöchentliche Ruhezeiten gilt im AETR in eigener Fassung.",
    "s": "AETR Art. 6–8"
   },
   {
    "id": "ban",
    "t": "Fahrverbote",
    "n": "In vielen EU-Ländern dürfen Lkw über 7,5 t an Wochenenden und Feiertagen nicht fahren. Die Verbotszeit kann als Ruhezeit genutzt werden.",
    "s": "nationale Vorschriften"
   }
  ],
  "labels": {
   "Перерыв 45 мин": "Fahrtunterbrechung 45 Min.",
   "после 4 ч 30 мин за рулём (можно 15 + 30 мин)": "nach 4 Std. 30 Min. Lenkzeit (aufteilbar in 15 + 30 Min.)",
   "Ежедневный отдых": "Tägliche Ruhezeit",
   "Сокращённый ежедневный отдых": "Reduzierte tägliche Ruhezeit",
   "Еженедельный отдых": "Wöchentliche Ruhezeit",
   "Сокращённый еженедельный отдых": "Reduzierte wöchentliche Ruhezeit",
   "ч": "Std.",
   "мин": "Min.",
   "сокращённый, {n} из 3 до еженедельного отдыха": "reduziert, {n} von 3 bis zur wöchentlichen Ruhezeit",
   "перед ним день с 10 ч за рулём ({n} из 2 на неделе)": "davor ein Tag mit 10 Std. Lenkzeit ({n} von 2 in der Woche)",
   "компенсация 21 ч — одним блоком до конца третьей недели, вместе с отдыхом не меньше 9 ч; можно в кабине": "Ausgleich 21 Std. — en bloc bis zum Ende der dritten Woche, zusammen mit einer Ruhezeit von mindestens 9 Std.; im Fahrzeug möglich",
   "обычный еженедельный — не в кабине: нужна гостиница или жильё": "regelmäßige wöchentliche — nicht im Fahrzeug: Hotel oder Unterkunft erforderlich",
   "недельная норма вождения исчерпана — стоим до понедельника": "wöchentliche Lenkzeit ausgeschöpft — Stillstand bis Montag",
   "сменный экипаж: 9 ч в течение 30 ч": "Mehrfahrerbetrieb: 9 Std. innerhalb von 30 Std."
  }
 },
 "tr": {
  "rules": [
   {
    "id": "cont",
    "t": "Kesintisiz sürüş",
    "n": "En fazla 4 sa 30 dk, ardından 45 dk mola. Mola bölünebilir: önce en az 15 dk, sonra en az 30 dk.",
    "s": "561/2006 md. 7"
   },
   {
    "id": "day",
    "t": "Günlük sürüş süresi",
    "n": "İki günlük dinlenme arasında 9 sa. Takvim haftasında iki kez — 10 saate kadar.",
    "s": "561/2006 md. 6(1)"
   },
   {
    "id": "week",
    "t": "Haftalık sürüş süresi",
    "n": "Takvim haftasında (Pzt 00:00 — Paz 24:00) en fazla 56 sa ve art arda iki haftada en fazla 90 sa.",
    "s": "561/2006 md. 6(2), 6(3)"
   },
   {
    "id": "drest",
    "t": "Günlük dinlenme",
    "n": "Normal — en az 11 sa. 3 sa + 9 sa olarak bölünebilir (önce 3 sa). İki haftalık dinlenme arasında en fazla 3 kez azaltılmış, en az 9 sa, telafisiz. Dinlenme, bir öncekinin bitiminden itibaren 24 sa içinde tamamlanmalıdır: yani iş günü en fazla 13 saattir (9 saatlik dinlenmede 15 saat).",
    "s": "561/2006 md. 4, 8(1), 8(2), 8(4)"
   },
   {
    "id": "wrest",
    "t": "Haftalık dinlenme",
    "n": "Bir öncekinin bitiminden en geç 6 × 24 sa sonra başlar. Normal — 45 sa, azaltılmış — 24 sa. Art arda iki haftada — iki normal ya da bir normal ve bir azaltılmış. 45 saate kadar olan eksik, üçüncü haftanın sonuna kadar tek blok halinde, en az 9 saatlik başka bir dinlenmeyle birlikte telafi edilir.",
    "s": "561/2006 md. 8(6), 8(7)"
   },
   {
    "id": "wrest2",
    "t": "Art arda iki azaltılmış",
    "n": "Uluslararası taşımada sürücü, dört hafta içinde en az ikisi normal olmak üzere en az dört haftalık dinlenme yapması ve telafinin bir sonraki haftalık dinlenmeden önce kullanılması koşuluyla, üs ülkesi dışında art arda iki azaltılmış haftalık dinlenme yapabilir.",
    "s": "561/2006 md. 8(6) (2020/1054)"
   },
   {
    "id": "cab",
    "t": "Nerede dinlenilir",
    "n": "Günlük dinlenme ve azaltılmış haftalık dinlenme park halinde kabinde yapılabilir. 45 saatlik normal haftalık dinlenme ve telafi kabinde yapılamaz: işverenin ödediği, uygun olanaklara sahip bir konaklama yeri gerekir.",
    "s": "561/2006 md. 8(8)"
   },
   {
    "id": "home",
    "t": "Eve dönüş",
    "n": "İşveren, sürücünün her 4 haftada bir (art arda iki azaltılmış haftalık dinlenme yapıldıysa 3 haftada bir) üs ülkesine veya ikamet ettiği ülkeye dönüşünü organize eder.",
    "s": "561/2006 md. 8(8a)"
   },
   {
    "id": "crew",
    "t": "Çift sürücü",
    "n": "Araçta iki sürücü varsa, her biri her 30 saatlik süre içinde en az 9 saatlik günlük dinlenme yapmalıdır. Diğer sürücü araç kullanırken geçen süre mola sayılır. İlk saatte ikinci sürücü sonradan katılabilir.",
    "s": "561/2006 md. 4(o), 8(5)"
   },
   {
    "id": "ferry",
    "t": "Feribot ve tren",
    "n": "Normal günlük dinlenme veya azaltılmış haftalık dinlenme, sürücünün yatak imkânı (kabin veya kuşet) varsa feribotta ya da trende en fazla iki kez ve toplamda en fazla 1 sa kesilebilir. Normal haftalık dinlenme de yolculuk 8 sa veya daha uzun sürerse aynı şekilde.",
    "s": "561/2006 md. 9(1)"
   },
   {
    "id": "exc",
    "t": "Varmak için istisna",
    "n": "İstisnai durumlarda, yol güvenliğini tehlikeye atmadan, haftalık dinlenme için üsse veya eve ulaşmak amacıyla günlük ve haftalık sürüş süresi 1 sa, hemen öncesinde 30 dk mola verilmişse 2 sa aşılabilir. Sebep takograf çıktısına yazılmalıdır. Aşım, üçüncü haftanın sonuna kadar telafi edilir.",
    "s": "561/2006 md. 12"
   },
   {
    "id": "wt",
    "t": "Çalışma süresi",
    "n": "Yükleme, boşaltma, gümrük, bekleme — “diğer iş” veya “hazır bulunma”. 6 sa çalışmadan sonra 30 dk, 9 sa sonra 45 dk mola. Haftada ortalama en fazla 48 sa, en çok 60 sa çalışma.",
    "s": "2002/15/AT md. 4, 5"
   },
   {
    "id": "aetr",
    "t": "AB dışı ülkeler (AETR)",
    "n": "Türkiye, Kafkasya, Kazakistan, Rusya, Belarus ve Balkanlarda aynı sürüş, mola ve dinlenme kurallarıyla AETR uygulanır. Art arda iki azaltılmış haftalık dinlenme kuralı AETR kapsamında kendi metniyle uygulanır.",
    "s": "AETR md. 6–8"
   },
   {
    "id": "ban",
    "t": "Trafik yasakları",
    "n": "Birçok AB ülkesinde 7,5 tonun üzerindeki kamyonların hafta sonları ve resmî tatillerde trafiğe çıkması yasaktır. Yasak süresi dinlenme olarak kullanılabilir.",
    "s": "ulusal kurallar"
   }
  ],
  "labels": {
   "Перерыв 45 мин": "45 dk mola",
   "после 4 ч 30 мин за рулём (можно 15 + 30 мин)": "4 sa 30 dk sürüşten sonra (15 + 30 dk bölünebilir)",
   "Ежедневный отдых": "Günlük dinlenme",
   "Сокращённый ежедневный отдых": "Azaltılmış günlük dinlenme",
   "Еженедельный отдых": "Haftalık dinlenme",
   "Сокращённый еженедельный отдых": "Azaltılmış haftalık dinlenme",
   "ч": "sa",
   "мин": "dk",
   "сокращённый, {n} из 3 до еженедельного отдыха": "azaltılmış, haftalık dinlenmeye kadar {n}/3",
   "перед ним день с 10 ч за рулём ({n} из 2 на неделе)": "öncesinde 10 sa sürüşlü gün (haftada {n}/2)",
   "компенсация 21 ч — одним блоком до конца третьей недели, вместе с отдыхом не меньше 9 ч; можно в кабине": "21 sa telafi — üçüncü haftanın sonuna kadar tek blok halinde, en az 9 saatlik dinlenmeyle birlikte; kabinde yapılabilir",
   "обычный еженедельный — не в кабине: нужна гостиница или жильё": "normal haftalık — kabinde değil: otel veya konaklama gerekir",
   "недельная норма вождения исчерпана — стоим до понедельника": "haftalık sürüş sınırı doldu — pazartesiye kadar bekleme",
   "сменный экипаж: 9 ч в течение 30 ч": "çift sürücü: 30 sa içinde 9 sa"
  }
 },
 "kk": {
  "rules": [
   {
    "id": "cont",
    "t": "Үздіксіз жүргізу",
    "n": "Ең көбі 4 сағ 30 мин, содан кейін 45 мин үзіліс. Үзілісті бөлуге болады: алдымен кемінде 15 мин, содан кейін кемінде 30 мин.",
    "s": "561/2006 7-бап"
   },
   {
    "id": "day",
    "t": "Күндік жүргізу уақыты",
    "n": "Екі күнделікті демалыс арасында 9 сағ. Күнтізбелік аптада екі рет — 10 сағатқа дейін.",
    "s": "561/2006 6(1)-бап"
   },
   {
    "id": "week",
    "t": "Апталық жүргізу уақыты",
    "n": "Күнтізбелік аптада (дс 00:00 — жс 24:00) 56 сағаттан аспайды және қатарынан екі аптада 90 сағаттан аспайды.",
    "s": "561/2006 6(2), 6(3)-баптар"
   },
   {
    "id": "drest",
    "t": "Күнделікті демалыс",
    "n": "Қалыпты — кемінде 11 сағ. 3 сағ + 9 сағ етіп бөлуге болады (алдымен 3 сағ). Екі апталық демалыс арасында — 3 ретке дейін қысқартылған, кемінде 9 сағ, өтемақысыз. Демалыс алдыңғысы аяқталғаннан кейін 24 сағ ішінде аяқталуы тиіс: демек, жұмыс күні 13 сағаттан аспайды (9 сағ демалыста — 15 сағ).",
    "s": "561/2006 4, 8(1), 8(2), 8(4)-баптар"
   },
   {
    "id": "wrest",
    "t": "Апталық демалыс",
    "n": "Алдыңғысы аяқталғаннан кейін 6 × 24 сағаттан кешіктірмей басталады. Қалыпты — 45 сағ, қысқартылған — 24 сағ. Қатарынан екі аптада — екі қалыпты немесе бір қалыпты және бір қысқартылған. 45 сағатқа дейін жетпей тұрған уақыт үшінші аптаның соңына дейін бір блокпен, кемінде 9 сағаттық басқа демалыспен бірге өтеледі.",
    "s": "561/2006 8(6), 8(7)-баптар"
   },
   {
    "id": "wrest2",
    "t": "Қатарынан екі қысқартылған",
    "n": "Халықаралық тасымалда жүргізуші, егер төрт апта ішінде кемінде төрт апталық демалысы болса, оның кемінде екеуі қалыпты болса және өтемақы келесі апталық демалысқа дейін алынса, база елінен тыс жерде қатарынан екі қысқартылған апталық демалыс ала алады.",
    "s": "561/2006 8(6)-бап (2020/1054)"
   },
   {
    "id": "cab",
    "t": "Қайда демалу керек",
    "n": "Күнделікті және қысқартылған апталық демалысты тұрақта кабинада өткізуге болады. 45 сағаттық қалыпты апталық демалысты және өтемақыны кабинада өткізуге болмайды: жұмыс беруші төлейтін, жағдайы бар тұрғын орын қажет.",
    "s": "561/2006 8(8)-бап"
   },
   {
    "id": "home",
    "t": "Үйге оралу",
    "n": "Жұмыс беруші жүргізушінің база еліне немесе тұрғылықты еліне әр 4 апта сайын (қатарынан екі қысқартылған апталық демалыс болса, әр 3 апта сайын) оралуын ұйымдастырады.",
    "s": "561/2006 8(8a)-бап"
   },
   {
    "id": "crew",
    "t": "Ауыспалы экипаж",
    "n": "Көлікте екі жүргізуші болса, әрқайсысы әр 30 сағат ішінде кемінде 9 сағаттық күнделікті демалыс алуы тиіс. Екінші жүргізуші көлікті басқарып тұрғанда үзіліс есептеледі. Алғашқы сағатта екінші жүргізуші кейінірек қосыла алады.",
    "s": "561/2006 4(o), 8(5)-баптар"
   },
   {
    "id": "ferry",
    "t": "Паром және пойыз",
    "n": "Жүргізушінің ұйықтайтын орны (каюта немесе купе) болса, паромдағы немесе пойыздағы қалыпты күнделікті немесе қысқартылған апталық демалысты екі реттен көп емес, барлығы 1 сағаттан аспайтындай үзуге болады. Қалыпты апталық демалыс — сапар 8 сағ және одан көп созылса, дәл солай.",
    "s": "561/2006 9(1)-бап"
   },
   {
    "id": "exc",
    "t": "Жетіп алу үшін ерекшелік",
    "n": "Ерекше жағдайларда, қауіпсіздікке нұқсан келтірмей, апталық демалыс үшін базаға немесе үйге жету мақсатында күндік және апталық жүргізу уақытын 1 сағатқа, ал алдында 30 мин үзіліс болса — 2 сағатқа асыруға болады. Себебін тахограф басып шығарылымына жазу керек. Асып кеткен уақыт үшінші аптаның соңына дейін өтеледі.",
    "s": "561/2006 12-бап"
   },
   {
    "id": "wt",
    "t": "Жұмыс уақыты",
    "n": "Тиеу, түсіру, кеден, күту — «басқа жұмыс» немесе «әзірлік». 6 сағ жұмыстан кейін 30 мин, 9 сағаттан кейін 45 мин үзіліс. Аптасына орта есеппен 48 сағаттан аспайтын жұмыс, ең көбі 60 сағ.",
    "s": "2002/15/ЕҚ 4, 5-баптар"
   },
   {
    "id": "aetr",
    "t": "ЕО-дан тыс елдер (ЕСТР/AETR)",
    "n": "Түркияда, Кавказда, Қазақстанда, Ресейде, Беларусьте және Балқанда жүргізу, үзіліс және демалыс нормалары бірдей ЕСТР (AETR) қолданылады. Қатарынан екі қысқартылған апталық демалыс туралы ереже ЕСТР-да өз редакциясында қолданылады.",
    "s": "ЕСТР 6–8-баптар"
   },
   {
    "id": "ban",
    "t": "Қозғалысқа тыйымдар",
    "n": "ЕО-ның көптеген елдерінде 7,5 т-дан ауыр жүк көліктеріне демалыс және мереке күндері жүруге тыйым салынған. Тыйым уақытын демалыс ретінде пайдалануға болады.",
    "s": "ұлттық ережелер"
   }
  ],
  "labels": {
   "Перерыв 45 мин": "45 мин үзіліс",
   "после 4 ч 30 мин за рулём (можно 15 + 30 мин)": "4 сағ 30 мин жүргізгеннен кейін (15 + 30 мин етіп бөлуге болады)",
   "Ежедневный отдых": "Күнделікті демалыс",
   "Сокращённый ежедневный отдых": "Қысқартылған күнделікті демалыс",
   "Еженедельный отдых": "Апталық демалыс",
   "Сокращённый еженедельный отдых": "Қысқартылған апталық демалыс",
   "ч": "сағ",
   "мин": "мин",
   "сокращённый, {n} из 3 до еженедельного отдыха": "қысқартылған, апталық демалысқа дейін {n}/3",
   "перед ним день с 10 ч за рулём ({n} из 2 на неделе)": "алдында 10 сағ жүргізген күн (аптада {n}/2)",
   "компенсация 21 ч — одним блоком до конца третьей недели, вместе с отдыхом не меньше 9 ч; можно в кабине": "21 сағ өтемақы — үшінші аптаның соңына дейін бір блокпен, кемінде 9 сағ демалыспен бірге; кабинада болады",
   "обычный еженедельный — не в кабине: нужна гостиница или жильё": "қалыпты апталық — кабинада емес: қонақүй немесе тұрғын орын қажет",
   "недельная норма вождения исчерпана — стоим до понедельника": "апталық жүргізу нормасы таусылды — дүйсенбіге дейін тұрамыз",
   "сменный экипаж: 9 ч в течение 30 ч": "ауыспалы экипаж: 30 сағ ішінде 9 сағ"
  }
 }
};
