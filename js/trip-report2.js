const WORKER = 'https://gl-api.gltransam.workers.dev';
const ADMIN_USER = 'TigranMetspagyan';
const SESSION_MAX = 12 * 60 * 60 * 1000;
const WIALON_API = 'https://hst-api.wialon.com/wialon/ajax.html';
const WIALON_UNITS = { '284 HT 61': 28629144, '927 HS 61': 30121499 };
const WIALON_RES_ID = 28629123;
const WIALON_REP_ID = 1;

// ── Auth ─────────────────────────────────────────────────────────────────────
const user = localStorage.getItem('gl_staff_user');
const loginTime = parseInt(localStorage.getItem('gl_staff_login_time') || '0');
if (!user || !loginTime || (Date.now() - loginTime) > SESSION_MAX || user !== ADMIN_USER) {
  localStorage.removeItem('gl_staff_user');
  window.location.href = 'staff.html';
}

function api(path, method = 'GET', body = null) {
  const opts = { method, headers: { 'Content-Type': 'application/json' } };
  const token = localStorage.getItem('gl_staff_token');
  if (token) opts.headers['Authorization'] = 'Bearer ' + token;
  if (body) opts.body = JSON.stringify(body);
  return fetch(WORKER + path, opts).then(r => r.json());
}

function doLogout() {
  ['gl_staff_user','gl_staff_login_time','gl_staff_token'].forEach(k => localStorage.removeItem(k));
  window.location.href = 'staff.html';
}

// ── State ────────────────────────────────────────────────────────────────────
let trips = [], currentTrip = null, cargoList = [], wialonSid = null, aiOpen = true;
let aiMessages = [], aiTripContext = null;

// ── Wialon ───────────────────────────────────────────────────────────────────
async function wialonLogin() {
  try {
    // Ключ Wialon хранится только на сервере; он выдаёт временный сеанс
    const r = await fetch(WORKER + '/api/wialon/session', { method: 'POST' });
    const d = await r.json();
    if (d.sid) { wialonSid = d.sid; return true; }
    return false;
  } catch { return false; }
}

// Wialon — через ваш сервер: браузер напрямую к Wialon не пускают (нет CORS), сеанс держит сервер
async function wialonCall(svc, params) {
  const r = await fetch(WORKER + '/api/wialon/call', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ svc, params }) });
  return r.json();
}

async function fetchWialonData(trip) {
  if (!trip.date_start || !trip.date_end) return null;
  const unitId = WIALON_UNITS[trip.truck];
  if (!unitId) return null;

  const t1 = Math.floor(new Date(trip.date_start + 'T00:00:00').getTime() / 1000);
  const t2 = Math.floor(new Date(trip.date_end + 'T23:59:59').getTime() / 1000);

  // Запускаем отчёт
  const execR = await wialonCall('report/exec_report', {
    reportResourceId: WIALON_RES_ID,
    reportTemplateId: WIALON_REP_ID,
    reportTemplate: null,
    reportObjectId: unitId,
    reportObjectSecId: 0,
    interval: { from: t1, to: t2, flags: 0 }
  });
  if (execR.error) return null;

  // Читаем сводку (таблица 0)
  const summaryR = await wialonCall('report/get_result_rows', { tableIndex: 0, indexFrom: 0, indexTo: 50 });
  // Читаем заправки (таблица 1)
  const fillingsR = await wialonCall('report/get_result_rows', { tableIndex: 1, indexFrom: 0, indexTo: 50 });

  // Суммируем по всем дням
  let totalMileage = 0, totalFuel = 0;
  (summaryR || []).forEach(row => {
    const cols = row.c || [];
    const km = parseFloat((cols[2] || '0').replace(' km', '').replace(',', '.')) || 0;
    const fuel = parseFloat((cols[4] || '0').replace(' l', '').replace(',', '.')) || 0;
    totalMileage += km;
    totalFuel += fuel;
  });

  const fillings = (fillingsR || []).map(row => {
    const c = row.c || [];
    return {
      time: typeof c[0] === 'object' ? c[0].t : c[0],
      location: typeof c[1] === 'object' ? (c[1].a || '') : c[1],
      before: parseFloat((c[2] || '0').replace(' l', '')) || 0,
      filled: parseFloat((c[3] || '0').replace(' l', '')) || 0,
      after: parseFloat((c[4] || '0').replace(' l', '')) || 0,
    };
  });

  const avgRate = totalMileage > 0 ? (totalFuel / totalMileage * 100) : 0;

  return { mileage: totalMileage, fuelUsed: totalFuel, fuelRate: avgRate, fillings };
}

// ── Render ───────────────────────────────────────────────────────────────────
const catLabel = { fuel:'Топливо', toll:'Платная дорога', parking:'Стоянка', ferry:'Паром', transit:'Транзитные карты', adblue:'AdBlue', parts:'Запчасти', insurance:'Страховки', food:'Продукты', fine:'Штрафы', docs:'Оформление документов', advance:'Доплата аванса', salary:'Зарплата', bank:'Выписка', other:'Прочее' };
const catClass  = { fuel:'cat-fuel', toll:'cat-toll', parking:'cat-parking', ferry:'cat-ferry', transit:'cat-transit', adblue:'cat-adblue', parts:'cat-parts', insurance:'cat-insurance', food:'cat-food', fine:'cat-fine', docs:'cat-docs', advance:'cat-advance', salary:'cat-salary', bank:'cat-bank', other:'cat-other' };

function esc(s) { return (s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;'); }
function fmt(n) { return Number(n || 0).toLocaleString('ru', { maximumFractionDigits: 1 }); }

let tripTab = 'active'; // active | archive
function renderTripTabs() {
  const el = document.getElementById('tripsList');
  let tabs = document.getElementById('tripTabs');
  if (!tabs) {
    tabs = document.createElement('div');
    tabs.id = 'tripTabs';
    tabs.style.cssText = 'display:flex;gap:6px;margin-bottom:.8rem';
    el.parentNode.insertBefore(tabs, el);
    tabs.addEventListener('click', e => {
      const b = e.target.closest('[data-tab]');
      if (!b) return;
      tripTab = b.dataset.tab;
      renderTripsList();
    });
  }
  const nActive = trips.filter(t => t.status !== 'closed').length;
  const nArch = trips.length - nActive;
  const st = on => 'border:1px solid ' + (on ? '#146C72' : '#D5DADF') + ';background:' + (on ? '#146C72' : '#fff') + ';color:' + (on ? '#fff' : '#14202B') +
    ';border-radius:6px;padding:6px 14px;font:inherit;font-size:.8rem;font-weight:600;cursor:pointer';
  tabs.innerHTML = `<button type="button" data-tab="active" style="${st(tripTab === 'active')}">Активные (${nActive})</button>` +
                   `<button type="button" data-tab="archive" style="${st(tripTab === 'archive')}">Архив (${nArch})</button>`;
}
function fmtDate(d) { if (!d) return ''; const m = String(d).match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? m[3] + '.' + m[2] + '.' + m[1] : d; }
function setTripHeader(t, segRoute) {
  document.getElementById('detailTitle').textContent = t.truck || 'Рейс';
  const b = document.getElementById('detailBadge');
  if (b) { b.className = 'badge ' + (t.status === 'closed' ? 'badge-closed' : 'badge-open'); b.textContent = t.status === 'closed' ? 'Закрыт' : 'Открыт'; }
  const sub = document.getElementById('detailSub');
  if (sub) sub.textContent = (t.route_from || '') + ' → ' + (t.route_to || '') + (segRoute || '') + ' · ' + (t.date_end ? fmtDate(t.date_start) + ' — ' + fmtDate(t.date_end) : 'с ' + fmtDate(t.date_start)) + (t.route_variant || t.route_variant_back ? ' · ' + (t.route_variant_back && t.route_variant_back !== t.route_variant ? 'туда: ' + (t.route_variant || '—') + ', обратно: ' + t.route_variant_back : t.route_variant) : '');
  const note = document.getElementById('detailNote');
  if (note) { note.textContent = t.notes || ''; note.style.display = t.notes ? '' : 'none'; }
}
function renderTripsList() {
  const el = document.getElementById('tripsList');
  renderTripTabs();
  const list = trips.filter(t => tripTab === 'archive' ? t.status === 'closed' : t.status !== 'closed');
  if (!trips.length) { el.innerHTML = '<p style="color:#8fa8ab;font-size:.8rem">Нет рейсов. Создайте первый!</p>'; return; }
  if (!list.length) { el.innerHTML = '<p style="color:#8fa8ab;font-size:.8rem">' + (tripTab === 'archive' ? 'В архиве пока нет рейсов. Закрытые рейсы попадают сюда автоматически.' : 'Нет активных рейсов.') + '</p>'; return; }
  el.innerHTML = list.map(t => `
    <div class="trip-card ${currentTrip?.id === t.id ? 'active' : ''}" data-id="${t.id}">
      <div class="tc-top"><span class="trip-truck">${esc(t.truck)}</span>${t.profit_amd != null
        ? `<span class="tc-profit ${t.profit_amd < 0 ? 'neg' : ''}">֏${fmt(t.profit_amd)}</span>`
        : (t.total_expenses_amd ? `<span class="tc-exp">расх. ֏${fmt(t.total_expenses_amd)}</span>` : '')}</div>
      <div class="trip-route">${esc(t.route_from)} → ${esc(t.route_to)}${(t._segments||[]).map(s => s.route_to ? ' → '+esc(s.route_to) : '').join('')}</div>
      <div class="trip-dates">${fmtDate(t.date_start)} — ${t.date_end ? fmtDate(t.date_end) : '…'}</div>
    </div>`).join('');

  document.querySelectorAll('.trip-card').forEach(card => {
    card.addEventListener('click', () => {
      const id = parseInt(card.dataset.id);
      openTrip(trips.find(t => t.id === id));
    });
  });
}

async function openTrip(trip) {
  currentTrip = trip;
  renderTripsList();

  // Загружаем полные данные с расходами
  const full = await api('/api/trips/' + trip.id);
  currentTrip = full;

  // Загружаем промежуточные сегменты
  try {
    const loadedSegs = await api('/api/trips/' + trip.id + '/segments') || [];
    tripSegments = loadedSegs;
    console.log('Loaded segments:', tripSegments.length, tripSegments);
  } catch(e) { console.error('Segments error:', e); tripSegments = []; }

  document.getElementById('tripDetail').style.display = 'block';
  const segRoute = tripSegments.length
    ? ' → ' + tripSegments.map(s => s.route_to).filter(Boolean).join(' → ')
    : '';
  setTripHeader(full, segRoute);

  const segsSnapshot = [...tripSegments]; // снимок до любых изменений
  // Обновляем кнопку закрытия
  const closeBtn = document.getElementById('closeTripBtn');
  if (closeBtn) {
    if (full.status === 'closed') {
      closeBtn.textContent = 'Открыть рейс';
      closeBtn.style.background = '#5a5a5a';
    } else {
      closeBtn.textContent = 'Закрыть рейс';
      closeBtn.style.background = '#1E7A80';
    }
  }
  renderTripStats(full, segsSnapshot);
  renderExpenses(full.expenses || []);

  // Обновляем контекст для AI
  aiTripContext = {
    truck: full.truck,
    route: `${full.route_from} → ${full.route_to}`,
    dates: `${full.date_start} — ${full.date_end}`,
    fuel_start: full.fuel_start_liters,
    fuel_rate_plan: full.fuel_rate_plan,
    wialon_mileage: full.wialon_mileage,
    wialon_fuel_used: full.wialon_fuel_used,
    wialon_fuel_rate: full.wialon_fuel_rate,
    expenses: (full.expenses || []).map(e => ({ cat: e.category, amount: e.amount, currency: e.currency, desc: e.description, receipt_key: e.receipt_key })),
    total_expenses_amd: (full.expenses || []).reduce((s, e) => s + (e.amount_amd || 0), 0),
  };
}

function renderTripStats(trip, segs) {
  const segments = segs || tripSegments || [];
  const expenses = trip.expenses || [];
  const totalAMD = expenses.reduce((s, e) => s + (e.amount_amd || 0), 0);
  // Курсы из глобального объекта или дефолт
  const EUR_RATE = window._eurRate || 418;
  const USD_RATE = window._usdRate || 367;
  const getRate = cur => cur === 'AMD' ? 1 : cur === 'EUR' ? EUR_RATE : cur === 'USD' ? USD_RATE : EUR_RATE;

  const fuelExpAMD    = expenses.filter(e=>e.category==='fuel').reduce((s,e)=>s+(e.amount_amd||0),0);
  const tollExpAMD    = expenses.filter(e=>e.category==='toll').reduce((s,e)=>s+(e.amount_amd||0),0);
  const parkingExpAMD = expenses.filter(e=>e.category==='parking').reduce((s,e)=>s+(e.amount_amd||0),0);
  const ferryExpAMD   = expenses.filter(e=>e.category==='ferry').reduce((s,e)=>s+(e.amount_amd||0),0);
  const transitExpAMD = expenses.filter(e=>e.category==='transit').reduce((s,e)=>s+(e.amount_amd||0),0);
  const adblueExpAMD  = expenses.filter(e=>e.category==='adblue').reduce((s,e)=>s+(e.amount_amd||0),0);
  const partsExpAMD   = expenses.filter(e=>e.category==='parts').reduce((s,e)=>s+(e.amount_amd||0),0);
  const insurExpAMD   = expenses.filter(e=>e.category==='insurance').reduce((s,e)=>s+(e.amount_amd||0),0);
  const realExp = expenses.filter(e=>!['advance','salary','bank'].includes(e.category));
  const receiptsN = realExp.filter(e => e.category !== 'food').length;
  const cashExpAMD = realExp.filter(e=>e.paid_by==='cash').reduce((s,e)=>s+(e.amount_amd||0),0);
  const cardExpAMD = realExp.filter(e=>e.paid_by!=='cash').reduce((s,e)=>s+(e.amount_amd||0),0);
  const otherExpAMD   = expenses.filter(e=>!['advance','salary','bank','fuel','toll','parking','ferry','transit','adblue','parts','insurance','food'].includes(e.category)).reduce((s,e)=>s+(e.amount_amd||0),0);
  // Продукты водителя — часть его оплаты: показываем вместе с зарплатой, а не среди расходов рейса
  const foodAMD = expenses.filter(e=>e.category==='food').reduce((s,e)=>s+(e.amount_amd||0),0);

  const fuelCostAMD = (trip.fuel_cost || 0) * getRate(trip.fuel_cost_currency || 'EUR');
  // Доплаты аванса (категория «Аванс» в расходах) прибавляются к изначальному авансу — это не расход
  const topupAMD = expenses.filter(e=>e.category==='advance').reduce((s,e)=>s+(e.amount_amd||0),0);
  const advanceInitAMD = (trip.advance_amount || 0) * getRate(trip.advance_currency || 'AMD');
  const advanceAMD = advanceInitAMD + topupAMD;
  const salaryMainAMD = (trip.salary_amount || 0) * getRate(trip.salary_currency || 'AMD');
  let salaryExtra = []; try { salaryExtra = JSON.parse(trip.salary_extra || '[]') || []; } catch (e) {}
  const salaryExtraAMD = salaryExtra.reduce((t, x) => t + (parseFloat(x.amount) || 0) * getRate(x.currency || 'AMD'), 0);
  const salaryAMD  = salaryMainAMD + salaryExtraAMD;
  const extraSum = list => list.reduce((t, x) => t + (parseFloat(x.amount) || 0) * getRate(x.currency || 'EUR'), 0);
  const incomeExtraAMD = extraSum(parseExtra(trip.income_extra)) + segments.reduce((t, sg) => t + extraSum(parseExtra(sg.income_extra)), 0);
  const revenue1AMD = (trip.client_price_amd || ((trip.client_price || 0) * getRate(trip.client_currency || 'EUR'))) + extraSum(parseExtra(trip.income_extra));
  const segmentsRevenueAMD = segments.reduce((s,sg) => s + (sg.client_price_amd||((sg.client_price||0)*getRate(sg.client_currency||'EUR'))) + extraSum(parseExtra(sg.income_extra)), 0);
  const revenueAMD = revenue1AMD + segmentsRevenueAMD;
  const expensesOnlyAMD = fuelExpAMD + tollExpAMD + parkingExpAMD + ferryExpAMD + transitExpAMD + adblueExpAMD + partsExpAMD + insurExpAMD + otherExpAMD;
  // Наличные чеки водитель оплачивает из аванса, поэтому аванс считаем только в части, не покрытой чеками
  const advanceLeftAMD = advanceAMD - cashExpAMD;
  const allCostsAMD = expensesOnlyAMD + salaryAMD + foodAMD + Math.max(advanceLeftAMD, 0);
  const profitAMD  = revenueAMD - allCostsAMD;
  const planFuel = trip.wialon_mileage > 0 ? (trip.wialon_mileage * trip.fuel_rate_plan / 100) : 0;
  const diffFuel = trip.wialon_fuel_used > 0 ? (trip.wialon_fuel_used - planFuel) : 0;
  const kpi = (lbl, val, sub, cls) => `<div class="stat ${cls || ''}"><div class="lbl">${lbl}</div><div class="val">${val}</div>${sub ? `<div class="sub">${sub}</div>` : ''}</div>`;
  const revParts = [(trip.client_currency==='AMD'?'֏':trip.client_currency==='USD'?'$':'€') + fmt(trip.client_price)].concat(segments.map(sg => (sg.client_currency==='AMD'?'֏':sg.client_currency==='USD'?'$':'€') + fmt(sg.client_price)));
  const fuelSub = trip.wialon_fuel_rate ? `расход ${fmt(trip.wialon_fuel_rate)} л/100${trip.fuel_rate_plan ? ' (план ' + fmt(trip.fuel_rate_plan) + ')' : ''}${diffFuel > 5 ? ' · перерасход ' + fmt(diffFuel) + ' л' : ''}` : '';
  document.getElementById('tripStats').innerHTML =
    kpi('Доход', revParts.join(' + '), (segments.length ? 'все плечи · ֏' + fmt(revenueAMD) : '֏' + fmt(revenueAMD)) + (incomeExtraAMD ? ' · в т.ч. простои и доплаты ֏' + fmt(incomeExtraAMD) : ''))
    + kpi('Расходы', '֏' + fmt(expensesOnlyAMD), receiptsN + ' ' + (receiptsN % 10 === 1 && receiptsN % 100 !== 11 ? 'чек' : receiptsN % 10 >= 2 && receiptsN % 10 <= 4 && (receiptsN % 100 < 10 || receiptsN % 100 >= 20) ? 'чека' : 'чеков'))
    + kpi('Аванс и зарплата', '֏' + fmt(Math.max(advanceLeftAMD, 0) + salaryAMD + foodAMD), 'аванс ֏' + fmt(advanceAMD) + (topupAMD ? ' (в т.ч. доплаты ֏' + fmt(topupAMD) + ')' : '') + (cashExpAMD ? ' − наличные чеки ֏' + fmt(cashExpAMD) + ' (они уже в расходах) = ֏' + fmt(Math.max(advanceLeftAMD, 0)) : '') + ' · зарплата ֏' + fmt(salaryAMD) + (salaryExtra.length ? ' (основная ֏' + fmt(salaryMainAMD) + salaryExtra.map(x => ' + ' + (x.label || 'доп.') + ' ֏' + fmt((parseFloat(x.amount) || 0) * getRate(x.currency || 'AMD'))).join('') + ')' : '') + (foodAMD ? ' + продукты ֏' + fmt(foodAMD) + ' = ֏' + fmt(salaryAMD + foodAMD) : ''))
    + kpi(profitAMD >= 0 ? 'Прибыль' : 'Убыток', '֏' + fmt(profitAMD), '', profitAMD >= 0 ? 'green' : 'red')
    + kpi('Пробег GPS', fmt(trip.wialon_mileage) + ' км', fuelSub, diffFuel > 5 ? 'warn' : '');

  // Wialon блок
  if (trip.wialon_mileage > 0) {
    const fillings = trip.wialon_fillings ? JSON.parse(trip.wialon_fillings) : [];
    const fuelPct = Math.min(100, (trip.wialon_fuel_used / (trip.fuel_start_liters || 400)) * 100);
    document.getElementById('wialonBlock').style.display = 'block';
    document.getElementById('wialonData').innerHTML = `
      <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:.5rem;margin-bottom:.6rem">
        <div class="stat"><div class="val">${fmt(trip.wialon_fuel_used)}<span style="font-size:.6rem"> л</span></div><div class="lbl">Потрачено</div></div>
        <div class="stat"><div class="val">${fillings.length}</div><div class="lbl">Заправок</div></div>
        <div class="stat"><div class="val">${fmt(fillings.reduce((s,f)=>s+f.filled,0))}<span style="font-size:.6rem"> л</span></div><div class="lbl">Заправлено</div></div>
      </div>
      <div style="font-size:.72rem;color:#8fa8ab;margin-bottom:.3rem">Расход топлива:</div>
      <div class="fuel-bar"><div class="fuel-bar-fill" style="width:${fuelPct}%;background:${fuelPct>80?'#ef4444':'#55B7BD'}"></div></div>
      ${fillings.length ? `<div style="margin-top:.6rem;font-size:.72rem;color:#8fa8ab">Заправки:</div>
        ${fillings.map(f=>`<div style="font-size:.75rem;padding:.3rem 0;border-bottom:1px solid #1a3a42;display:flex;justify-content:space-between">
          <span>${f.time || ''} ${f.location ? '· ' + f.location.substring(0,30) : ''}</span>
          <span style="color:#55B7BD;font-weight:700">+${fmt(f.filled)} л</span>
        </div>`).join('')}` : ''}`;
  } else {
    document.getElementById('wialonBlock').style.display = 'none';
  }
}

function renderExpenses(expenses) {
  const el = document.getElementById('expensesList');
  const totEl = document.getElementById('expensesTotals');
  if (!expenses.length) { el.innerHTML = '<p style="color:#8fa8ab;font-size:.75rem">Нет расходов</p>'; totEl.innerHTML = ''; return; }

  const sym = c => c==='EUR'?'€':c==='USD'?'$':c==='RUB'?'₽':c==='GEL'?'₾':c==='TRY'?'₺':'֏';
  el.innerHTML = `<div class="exp-scroll"><table class="exp-table"><thead><tr><th>Категория</th><th>Описание</th><th>Дата</th><th>Оплата</th><th class="r">Сумма</th><th></th></tr></thead><tbody>` +
    expenses.map(e => `<tr data-id="${e.id}">
      <td><span class="expense-cat ${catClass[e.category] || ''}">${catLabel[e.category] || e.category}</span></td>
      <td class="exp-desc">${esc(e.description || '')}${e.receipt_key ? ` <img class="receipt-thumb" src="${WORKER}/api/receipt/${e.receipt_key.replace('receipts/','')}" alt="чек" onclick="window.open(this.src)">` : ''}</td>
      <td class="exp-date">${fmtDate(e.date)}</td>
      <td>${e.category === 'advance' ? (e.paid_by === 'company_cash' ? '<span class="pay-tag pay-adv">Обналичено картой фирмы</span>' : '<span class="pay-tag pay-adv">На карту водителю</span>') : ['salary','bank'].includes(e.category) ? '' : (e.paid_by === 'cash' ? '<span class="pay-tag pay-cash">Наличные</span>' : e.paid_by === 'dkv' ? '<span class="pay-tag pay-dkv">DKV</span>' : '<span class="pay-tag pay-card">Карта</span>')}</td>
      <td class="r exp-amt">${sym(e.currency)}${fmt(e.amount)}</td>
      <td class="r exp-act"><button type="button" class="exp-btn" onclick="editExpense(${e.id})">Изм.</button><button type="button" class="exp-btn del" onclick="deleteExpense(${e.id})">Удалить</button></td>
    </tr>`).join('') + `</tbody></table></div>`;

  // Итоги по категориям
  const bycat = {};
  let totalAMD = 0;
  expenses.forEach(e => {
    bycat[e.category] = (bycat[e.category] || 0) + (e.amount_amd || 0);
    if (!['advance', 'food', 'salary', 'bank'].includes(e.category)) totalAMD += (e.amount_amd || 0);   // доплаты аванса — не расход; продукты учтены в зарплате
  });
  totEl.innerHTML = `<div class="exp-tot">
    <span class="exp-cats">${Object.entries(bycat).map(([cat,amt]) => `${catLabel[cat] || cat}: <b>֏${fmt(amt)}</b>`).join(' · ')}</span>
    <span class="exp-sum">Итого расходов <b>֏${fmt(totalAMD)}</b>${bycat.food ? `<br><small style="opacity:.75">без продуктов ֏${fmt(bycat.food)} — они в блоке «Аванс и зарплата»</small>` : ''}</span>
  </div>` + (() => {   // сумма по карте DKV — для сверки со счётом DKV
    const dkv = expenses.filter(e => e.paid_by === 'dkv');
    if (!dkv.length) return '';
    const byCur = {}; dkv.forEach(e => { const c = e.currency || 'EUR'; byCur[c] = (byCur[c] || 0) + (parseFloat(e.amount) || 0); });
    return `<div class="exp-dkv">Оплачено картой DKV: <b>${Object.entries(byCur).map(([c, a]) => sym(c) + fmt(Math.round(a * 100) / 100)).join(' + ')}</b> (֏${fmt(dkv.reduce((t, e) => t + (e.amount_amd || 0), 0))}) · ${dkv.length} ${(n => n % 10 === 1 && n % 100 !== 11 ? 'операция' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? 'операции' : 'операций')(dkv.length)}</div>`;
  })();
}

// ── Actions ──────────────────────────────────────────────────────────────────
let editingTripId = null;

function addIncomeRow(containerId, x) {
  x = x || {};
  const row = document.createElement('div'); row.className = 'sal-row inc-row';
  row.innerHTML = `<input class="sal-label" placeholder="За что: простой 2 дня, доплата за 2-ю выгрузку…" value="${esc(x.label || '')}">
    <input class="sal-amount" type="number" step="0.01" placeholder="Сумма" value="${x.amount || ''}">
    <select class="sal-cur"><option value="EUR">EUR €</option><option value="AMD">AMD ֏</option><option value="USD">USD $</option></select>
    <button type="button" class="sal-del" title="Убрать строку" aria-label="Убрать строку">✕</button>`;
  row.querySelector('.sal-cur').value = x.currency || 'EUR';
  row.querySelector('.sal-del').addEventListener('click', () => row.remove());
  document.getElementById(containerId).appendChild(row);
  return row;
}
const readExtraRows = id => [...document.querySelectorAll('#' + id + ' .sal-row')].map(r => ({ label: r.querySelector('.sal-label').value.trim(),
  amount: parseFloat(r.querySelector('.sal-amount').value) || 0, currency: r.querySelector('.sal-cur').value })).filter(x => x.amount > 0);
const parseExtra = t => { try { const v = JSON.parse(t || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; } };
document.addEventListener('click', e => { const b = e.target.closest('[data-income-add]'); if (!b) return; const r = addIncomeRow(b.dataset.incomeAdd, {}); r.querySelector('.sal-label').focus(); });
function addSalaryRow(x) {
  x = x || {};
  const row = document.createElement('div'); row.className = 'sal-row';
  row.innerHTML = `<input class="sal-label" placeholder="За что: второй рейс, простой 3 дня…" value="${esc(x.label || '')}">
    <input class="sal-amount" type="number" step="0.01" placeholder="Сумма" value="${x.amount || ''}">
    <select class="sal-cur"><option value="AMD">AMD ֏</option><option value="EUR">EUR €</option><option value="USD">USD $</option></select>
    <button type="button" class="sal-del" title="Убрать строку" aria-label="Убрать строку">✕</button>`;
  row.querySelector('.sal-cur').value = x.currency || 'AMD';
  row.querySelector('.sal-del').addEventListener('click', () => row.remove());
  document.getElementById('fSalaryExtra').appendChild(row);
  return row;
}
document.addEventListener('click', e => { if (e.target.id === 'fSalaryAdd') { const r = addSalaryRow({}); r.querySelector('.sal-label').focus(); } });
function openTripModal(trip = null) {
  editingTripId = trip?.id || null;
  document.getElementById('tripModalTitle').textContent = trip ? 'Редактировать рейс' : 'Новый рейс';
  document.getElementById('fTruck').value = trip?.truck || '284 HT 61';
  document.getElementById('fCargoId').value = trip?.cargo_id || '';
  document.getElementById('fFrom').value = trip?.route_from || '';
  document.getElementById('fTo').value = trip?.route_to || '';
  document.getElementById('fDateStart').value = trip?.date_start || '';
  document.getElementById('fDateEnd').value = trip?.date_end || '';
  document.getElementById('fClientPrice').value = trip?.client_price || '';
  document.getElementById('fClientCurrency').value = trip?.client_currency || 'EUR';
  // Загружаем промежуточные сегменты
  currentTripId = trip?.id || null;
  tripSegments = [];
  resetSegForms();
  if (trip?.id) loadTripSegments(trip.id);
  document.getElementById('fFuelStart').value = trip?.fuel_start_liters || '';
  document.getElementById('fFuelRate').value = trip?.fuel_rate_plan || 30;
  document.getElementById('fAdvance').value = trip?.advance_amount || '';
  document.getElementById('fAdvanceCur').value = trip?.advance_currency || 'AMD';
  document.getElementById('fSalary').value = trip?.salary_amount || '';
  document.getElementById('fSalaryCur').value = trip?.salary_currency || 'AMD';
  let extra = []; try { extra = JSON.parse(trip?.salary_extra || '[]') || []; } catch (e) {}
  document.getElementById('fSalaryExtra').innerHTML = '';
  extra.forEach(addSalaryRow);
  document.getElementById('fIncomeExtra').innerHTML = '';
  parseExtra(trip?.income_extra).forEach(x => addIncomeRow('fIncomeExtra', x));
  document.getElementById('fNotes').value = trip?.notes || '';
  // Вариант пути: стартовый список + все, что уже встречались в рейсах
  const VARIANTS = ['По суше через Капыкуле', 'Ro-Ro Пендик — Триест', 'Ro-Ro Пендик — Бари', 'Паром Поти/Батуми — Черноморск/Констанца', 'Через Россию (Верхний Ларс)'];
  const usedV = trips.flatMap(t => [t.route_variant, t.route_variant_back]).filter(Boolean);
  document.getElementById('fVariantList').innerHTML = [...new Set(VARIANTS.concat(usedV))].map(v => `<option value="${esc(v)}">`).join('');
  document.getElementById('fVariant').value = trip?.route_variant || '';
  document.getElementById('fVariantBack').value = trip?.route_variant_back || '';
  document.getElementById('tripModal').classList.add('open');
}

async function saveTrip() {
  const truckSel = document.getElementById('fTruck');
  const truck = truckSel.value;
  const wialon_unit_id = WIALON_UNITS[truck];
  const body = {
    client_price: parseFloat(document.getElementById('fClientPrice').value) || 0,
    client_currency: document.getElementById('fClientCurrency').value,
    is_roundtrip: 0,
    route2_from: '', route2_to: '',
    client2_price: 0, client2_currency: 'EUR',
    truck, wialon_unit_id,
    cargo_id: document.getElementById('fCargoId').value || null,
    route_from: document.getElementById('fFrom').value,
    route_to: document.getElementById('fTo').value,
    date_start: document.getElementById('fDateStart').value,
    date_end: document.getElementById('fDateEnd').value,
    fuel_start_liters: parseFloat(document.getElementById('fFuelStart').value) || 0,
    fuel_rate_plan: parseFloat(document.getElementById('fFuelRate').value) || 30,
    notes: document.getElementById('fNotes').value,
    route_variant: document.getElementById('fVariant').value.trim(),
    route_variant_back: document.getElementById('fVariantBack').value.trim(),
    status: (editingTripId && (trips.find(t => t.id === editingTripId) || {}).status) || 'open',   // правка закрытого рейса больше не открывает его
    fuel_cost: 0,
    fuel_cost_currency: 'EUR',
    advance_amount: parseFloat(document.getElementById('fAdvance').value) || 0,
    advance_currency: document.getElementById('fAdvanceCur').value,
    salary_amount: parseFloat(document.getElementById('fSalary').value) || 0,
    salary_currency: document.getElementById('fSalaryCur').value,
    income_extra: JSON.stringify(readExtraRows('fIncomeExtra')),
    salary_extra: JSON.stringify([...document.querySelectorAll('#fSalaryExtra .sal-row')].map(r => ({ label: r.querySelector('.sal-label').value.trim(),
      amount: parseFloat(r.querySelector('.sal-amount').value) || 0, currency: r.querySelector('.sal-cur').value })).filter(x => x.amount > 0)),
  };
  if (editingTripId) {
    const existing = trips.find(t => t.id === editingTripId);
    await api('/api/trips/' + editingTripId, 'PUT', { ...existing, ...body });
    await saveTripSegments(editingTripId);
  } else {
    const result = await api('/api/trips', 'POST', body);
    // сервер при создании пишет только основу рейса — сразу дозаписываем все поля (аванс, зарплата, топливо, путь…)
    if (result?.id) { currentTripId = result.id; await api('/api/trips/' + result.id, 'PUT', body); await saveTripSegments(result.id); }
  }
  document.getElementById('tripModal').classList.remove('open');
  await loadTrips();
}

async function deleteTrip() {
  if (!currentTrip || !confirm('Удалить рейс и все расходы?')) return;
  await api('/api/trips/' + currentTrip.id, 'DELETE');
  currentTrip = null;
  document.getElementById('tripDetail').style.display = 'none';
  await loadTrips();
}

async function syncWialon() {
  if (!currentTrip) return;
  const btn = document.getElementById('wialonSyncBtn');
  btn.textContent = 'Загрузка...'; btn.disabled = true;
  try {
    const data = await api('/api/trips/' + currentTrip.id + '/wialon-sync', 'POST');
    if (data.error) { alert('Ошибка Wialon: ' + data.error); return; }
    await openTrip({ id: currentTrip.id });
    await loadTrips();
    alert(`Данные Wialon загружены!\nПробег: ${fmt(data.mileage)} км\nРасход: ${fmt(data.fuelUsed)} л\nЗаправок: ${data.fillings?.length || 0}`);
  } catch (e) {
    alert('Ошибка: ' + e.message);
  } finally {
    btn.textContent = 'Wialon'; btn.disabled = false;
  }
}

async function addExpense() {
  if (!currentTrip) return;
  const receiptDZ = document.getElementById('eReceiptDropzone');
  const receiptFiles = receiptDZ?.getFiles?.() || [];
  const receiptFile = receiptFiles[0] || null;
  let receipt_key = null;

  // Загружаем чек если есть
  if (receiptFile) {
    const uploadR = await fetch(WORKER + '/api/trips/upload-receipt', {
      method: 'POST',
      headers: { 'Content-Type': receiptFile.type || 'image/jpeg' },
      body: receiptFile,
    });
    const uploadD = await uploadR.json();
    receipt_key = uploadD.key;
  }

  const expAmount = parseFloat(document.getElementById('eAmount').value) || 0;
  const expCurrency = document.getElementById('eCurrency').value;
  const expRate = expCurrency === 'AMD' ? 1 : expCurrency === 'EUR' ? (window._eurRate || 422) : expCurrency === 'RUB' ? (window._rubRate || 4.4) : (window._usdRate || 366);
  const expAmountAMD = expCurrency === 'AMD' ? expAmount : expAmount * expRate;

  const editId = document.getElementById('expenseModal')._editId;
  document.getElementById('expenseModal')._editId = null;
  const _t2 = document.getElementById('expModalTitle'); if(_t2) _t2.textContent = 'Добавить расход';
  const expBody = {
    category: document.getElementById('eCat').value,
    amount: expAmount,
    currency: expCurrency,
    amount_amd: expAmountAMD,
    date: document.getElementById('eDate').value,
    description: document.getElementById('eDesc').value,
    receipt_key,
    paid_by: document.getElementById('ePaidBy')?.value || 'card',
  };
  if (editId) {
    await api('/api/trips/expenses/' + editId, 'PUT', expBody);
  } else {
    await api('/api/trips/' + currentTrip.id + '/expenses', 'POST', expBody);
  }

  document.getElementById('expenseModal').classList.remove('open');
  document.getElementById('eAmount').value = '';
  document.getElementById('eDesc').value = '';
  document.getElementById('eReceiptDropzone')?.reset?.();
  await openTrip({ id: currentTrip.id });
  await loadTrips();
}


// «Кто оплатил»: для аванса — как передали деньги водителю, для остального — карта фирмы или наличные
const PAY_OPTS = {
  normal: [['card', 'Карта фирмы'], ['cash', 'Наличные водителя (из аванса)']],
  // топливо, AdBlue и платные дороги можно оплатить топливной картой DKV (счёт DKV приходит фирме — аванс водителя не трогает)
  dkv: [['card', 'Карта фирмы'], ['dkv', 'Карта DKV'], ['cash', 'Наличные водителя (из аванса)']],
  advance: [['driver_card', 'Отправил на карту водителю'], ['company_cash', 'Обналичил по карте фирмы']]
};
function syncPaidBy(val) {
  const sel = document.getElementById('ePaidBy'), cat = document.getElementById('eCat');
  if (!sel || !cat) return;
  const kind = cat.value === 'advance' ? 'advance' : ['fuel', 'adblue', 'toll'].includes(cat.value) ? 'dkv' : 'normal';
  if (sel.dataset.kind !== kind) {
    sel.innerHTML = PAY_OPTS[kind].map(([v, l]) => `<option value="${v}">${l}</option>`).join('');
    sel.dataset.kind = kind;
  }
  if (val && [...sel.options].some(o => o.value === val)) sel.value = val;
}
function initPaidBy() {
  document.getElementById('eCat')?.addEventListener('change', () => syncPaidBy());
  document.getElementById('addExpenseBtn')?.addEventListener('click', () => setTimeout(() => syncPaidBy(), 0));
  syncPaidBy();
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initPaidBy); else initPaidBy();

window.editExpense = function(id) {
  const exp = (currentTrip?.expenses || []).find(e => e.id === id);
  if (!exp) return;
  // Заполняем форму
  document.getElementById('eCat').value = exp.category || 'fuel';
  document.getElementById('eAmount').value = exp.amount || '';
  document.getElementById('eCurrency').value = exp.currency || 'AMD';
  document.getElementById('eDate').value = exp.date || '';
  document.getElementById('eDesc').value = exp.description || '';
  syncPaidBy(exp.paid_by || (exp.category === 'advance' ? 'driver_card' : 'card'));
  // Помечаем что редактируем
  document.getElementById('expenseModal')._editId = id;
  const _t = document.getElementById('expModalTitle'); if(_t) _t.textContent = 'Редактировать расход';
  document.getElementById('expenseModal').classList.add('open');
};

async function deleteExpense(id) {
  if (!confirm('Удалить расход?')) return;
  await api('/api/trips/expenses/' + id, 'DELETE');
  await openTrip({ id: currentTrip.id });
  await loadTrips();
}

// ── AI Chat ──────────────────────────────────────────────────────────────────
async function sendAI() {
  const input = document.getElementById('aiInput');
  const text = input.value.trim();
  if (!text) return;
  input.value = '';

  const aiBody = document.getElementById('aiBody');

  if (!aiTripContext) {
    aiBody.innerHTML += `<div class="ai-msg assistant" style="color:#ef4444">Сначала выберите рейс слева!</div>`;
    aiBody.scrollTop = aiBody.scrollHeight;
    return;
  }

  const hasBankDocs = aiTripContext.expenses?.some(e => e.cat === 'bank' && e.receipt_key);

  const body = document.getElementById('aiBody');

  // Добавляем сообщение пользователя
  aiMessages.push({ role: 'user', content: text });
  aiBody.innerHTML += `<div class="ai-msg user">${esc(text)}</div>`;

  const loadId = 'ai-load-' + Date.now();
  aiBody.innerHTML += `<div class="ai-msg loading" id="${loadId}">...</div>`;
  aiBody.scrollTop = aiBody.scrollHeight;

  try {
    const r = await api('/api/trips/ai', 'POST', {
      messages: aiMessages.slice(-10),
      tripContext: aiTripContext,
    });

    document.getElementById(loadId)?.remove();
    const reply = r.content || r.error || 'Нет ответа';
    aiMessages.push({ role: 'assistant', content: reply });
    aiBody.innerHTML += `<div class="ai-msg assistant">${esc(reply)}</div>`;
  } catch (e) {
    document.getElementById(loadId)?.remove();
    aiBody.innerHTML += `<div class="ai-msg assistant" style="color:#ef4444">Ошибка: ${e.message}</div>`;
  }
  aiBody.scrollTop = aiBody.scrollHeight;
}

// ── Init ─────────────────────────────────────────────────────────────────────
async function loadTrips() {
  trips = await api('/api/trips');
  // Загружаем сегменты для всех рейсов
  await Promise.all(trips.map(async t => {
    try {
      t._segments = await api('/api/trips/' + t.id + '/segments') || [];
    } catch(_) { t._segments = []; }
  }));
  renderTripsList();
  // Переход со страницы «Маршруты»: /trip-report.html?trip=ID — сразу открываем рейс
  const want = new URLSearchParams(location.search).get('trip');
  if (want) {
    const t = trips.find(x => String(x.id) === want);
    if (t) openTrip(t);
    history.replaceState(null, '', location.pathname);
  }
}

async function loadCargo() {
  try {
    cargoList = await api('/api/cargo');
    const sel = document.getElementById('fCargoId');
    sel.innerHTML = '<option value="">— Без сделки —</option>' +
      cargoList.map(c => `<option value="${c.id}">${c.client_name || 'Сделка'} #${c.id}</option>`).join('');
  } catch {}
}

// Events
document.getElementById('uploadBankBtn').addEventListener('click', () => document.getElementById('bankFileInput').click());
document.getElementById('bankFileInput').addEventListener('change', async (e) => {
  if (!currentTrip || !e.target.files[0]) return;
  const file = e.target.files[0];
  const btn = document.getElementById('uploadBankBtn');
  btn.textContent = '...'; btn.disabled = true;
  try {
    const uploadR = await fetch(WORKER + '/api/trips/upload-receipt', {
      method: 'POST',
      headers: { 'Content-Type': file.type || 'application/pdf' },
      body: file,
    });
    const uploadD = await uploadR.json();
      const body2 = {
      category: 'bank',
      amount: 0,
      currency: 'AMD',
      date: new Date().toISOString().slice(0,10),
      description: 'Банковская выписка: ' + file.name,
      receipt_key: uploadD.key,
    };
    await api('/api/trips/' + currentTrip.id + '/expenses', 'POST', body2);
    await openTrip({ id: currentTrip.id });
    e.target.value = '';
    alert('Выписка загружена!');
  } catch(err) {
    alert('Ошибка: ' + err.message);
  } finally {
    btn.textContent = 'Выписка'; btn.disabled = false;
  }
});

document.getElementById('logoutBtn').addEventListener('click', doLogout);
document.getElementById('newTripBtn').addEventListener('click', () => openTripModal());
document.getElementById('saveTripBtn').addEventListener('click', saveTrip);
document.getElementById('cancelTripModal').addEventListener('click', () => document.getElementById('tripModal').classList.remove('open'));
document.getElementById('editTripBtn').addEventListener('click', () => currentTrip && openTripModal(currentTrip));
document.getElementById('wialonSyncBtn').addEventListener('click', syncWialon);
document.getElementById('deleteTripBtn').addEventListener('click', deleteTrip);

// ── Распознавание скана чека через Claude ──────────────────────────────────
document.getElementById('btnScanReceipt')?.addEventListener('click', async () => {
  const scanDZ = document.getElementById('eScanDropzone');
  const file = scanDZ?.getFiles?.()[0] || document.getElementById('eScanFile')?.files?.[0];
  if (!file) { alert('Выберите файл'); return; }

  const btn = document.getElementById('btnScanReceipt');
  const status = document.getElementById('scanStatus');
  btn.disabled = true;
  btn.textContent = 'Распознаю...';
  status.textContent = 'Claude читает документ...';
  status.style.color = '#55B7BD';

  try {
    // Конвертируем файл в base64
    const base64 = await new Promise((res, rej) => {
      const reader = new FileReader();
      reader.onload = () => res(reader.result.split(',')[1]);
      reader.onerror = rej;
      reader.readAsDataURL(file);
    });

    const mediaType = file.type || 'image/jpeg';
    const isPdf = file.type === 'application/pdf';

    // Запрос к Claude API
    const response = await fetch(WORKER + '/api/scan-receipt', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'claude-sonnet-4-6',
        max_tokens: 500,
        messages: [{
          role: 'user',
          content: [
            isPdf ? {
              type: 'document',
              source: { type: 'base64', media_type: 'application/pdf', data: base64 }
            } : {
              type: 'image',
              source: { type: 'base64', media_type: mediaType, data: base64 }
            },
            {
              type: 'text',
              text: `Это чек или счёт за расход. Извлеки данные и верни ТОЛЬКО JSON без markdown:
{
  "amount": число (только цифры, без валюты),
  "currency": "EUR" или "AMD" или "USD" или "GEL" или "TRY" или "RUB",
  "date": "YYYY-MM-DD",
  "category": "fuel" или "toll" или "parking" или "transit" или "adblue" или "parts" или "insurance" или "food" или "fine" или "docs" или "other",
  "description": "краткое описание на русском (название места, тип расхода)"
}
Категории: fuel=топливо/заправка, toll=платная дорога/toll, parking=парковка/стоянка, transit=транзитная карта/транзитка/разрешение на проезд, adblue=AdBlue/мочевина/DEF, parts=запчасти/детали/ремонт/шиномонтаж/автосервис, insurance=страховка/полис/зелёная карта, fine=штраф/пеня/protocol/mandat/Bußgeld, docs=оформление документов/брокер/таможенное оформление/декларация/CMR/TIR-карнет/нотариус/справка, food=продукты/еда/магазин/супермаркет/кафе для водителя, other=всё остальное.
Если не можешь определить поле — используй null.`
            }
          ]
        }]
      })
    });

    const data = await response.json();

    // Проверяем ошибки от Claude
    if (data.type === 'error') {
      throw new Error(data.error?.message || 'Ошибка Claude API');
    }

    const text = data.content?.[0]?.text || '';
    if (!text) throw new Error('Claude не вернул ответ');

    // Парсим JSON из ответа — ищем {} в тексте
    let parsed;
    try {
      const match = text.match(/\{[\s\S]*\}/);
      if (!match) throw new Error('JSON не найден');
      parsed = JSON.parse(match[0]);
    } catch(_) {
      // Если не JSON — пробуем извлечь данные из текста
      const amountMatch = text.match(/(\d+[.,]?\d*)\s*(EUR|AMD|USD|GEL|TRY|RUB)?/i);
      if (amountMatch) {
        parsed = {
          amount: parseFloat(amountMatch[1].replace(',','.')),
          currency: amountMatch[2] || 'AMD',
          date: null, category: 'other',
          description: text.slice(0, 100)
        };
      } else {
        throw new Error('Не удалось распознать документ');
      }
    }

    // Заполняем поля формы
    if (parsed.amount) document.getElementById('eAmount').value = parsed.amount;
    if (parsed.currency) document.getElementById('eCurrency').value = parsed.currency;
    if (parsed.date) document.getElementById('eDate').value = parsed.date;
    if (parsed.category) { document.getElementById('eCat').value = parsed.category; syncPaidBy(); }
    if (parsed.description) document.getElementById('eDesc').value = parsed.description;

    // Копируем файл в dropzone чека
    const receiptDZ = document.getElementById('eReceiptDropzone');
    if (receiptDZ?.getFiles && !receiptDZ.getFiles().find(f => f.name === file.name)) {
      receiptDZ.getFiles().push(file);
      receiptDZ.querySelector('.dropzone-files').innerHTML += `
        <div class="dropzone-chip">${file.name}</div>`;
    }

    status.textContent = 'Распознано! Проверьте и сохраните.';
    status.style.color = '#1a6b3c';

  } catch(e) {
    status.textContent = 'Ошибка: ' + e.message;
    status.style.color = '#C62828';
  } finally {
    btn.disabled = false;
    btn.textContent = 'Распознать';
  }
});

document.getElementById('addExpenseBtn').addEventListener('click', () => {
  document.getElementById('eDate').value = new Date().toISOString().slice(0,10);
  document.getElementById('expenseModal').classList.add('open');
});
document.getElementById('cancelExpenseModal').addEventListener('click', () => document.getElementById('expenseModal').classList.remove('open'));
document.getElementById('saveExpenseBtn').addEventListener('click', addExpense);

// AI
document.getElementById('aiToggle').addEventListener('click', () => {
  aiOpen = !aiOpen;
  document.getElementById('aiBody').classList.toggle('hidden', !aiOpen);
  document.getElementById('aiInputRow').classList.toggle('hidden', !aiOpen);
  document.getElementById('aiToggleIcon').textContent = aiOpen ? '▼' : '▲';
});
document.getElementById('aiSendBtn').addEventListener('click', sendAI);
document.getElementById('aiInput').addEventListener('keydown', e => {
  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendAI(); }
});

// ── Промежуточные плечи рейса (фиксированные: промежуточный + обратный) ────
let tripSegments = [];
let currentTripId = null;

// Переключатели блоков
// ── Сегменты рейса ────────────────────────────────────────────────────────

window.toggleSegType = function() {
  const inp = document.getElementById('fSeg1Type');
  const lbl = document.getElementById('seg1Label');
  const btn = document.getElementById('segTypeBtn');
  const cur = parseInt(inp.value);
  const next = cur === 1 ? 2 : 1;
  inp.value = next;
  lbl.textContent = next === 1 ? 'Промежуточный рейс' : 'Обратный рейс';
  btn.textContent = next === 1 ? '→ Сделать обратным' : '→ Сделать промежуточным';
};

window.closeSeg = async function() {
  document.getElementById('seg1Block').style.display = 'none';
  document.getElementById('toggleSeg1').textContent = '+ Промежуточный / Обратный рейс';
  document.getElementById('fSeg1Type').value = '1';
  document.getElementById('seg1Label').textContent = 'Промежуточный рейс';
  document.getElementById('segTypeBtn').textContent = '→ Сделать обратным';
  ['Client','Price','From','To'].forEach(f => {
    const el = document.getElementById('fSeg1' + f);
    if (el) el.value = '';
  });
  // Удаляем из БД если есть
  for (const s of tripSegments) {
    await api('/api/trips/segments/' + s.id, 'DELETE').catch(() => {});
  }
  tripSegments = [];
  if (currentTrip) {
    setTripHeader(currentTrip, '');
  }
};

document.getElementById('toggleSeg1')?.addEventListener('click', () => {
  const block = document.getElementById('seg1Block');
  const isOpen = block.style.display !== 'none';
  block.style.display = isOpen ? 'none' : 'block';
  document.getElementById('toggleSeg1').textContent =
    isOpen ? '+ Промежуточный / Обратный рейс' : '− Промежуточный / Обратный рейс';
  if (isOpen) {
    document.getElementById('fSeg1Type').value = '1';
    ['Client','Price','From','To'].forEach(f => {
      const el = document.getElementById('fSeg1' + f); if (el) el.value = '';
    });
  }
});

function resetSegForms() {
  document.getElementById('seg1Block').style.display = 'none';
  document.getElementById('toggleSeg1').textContent = '+ Промежуточный / Обратный рейс';
  const inp = document.getElementById('fSeg1Type');
  if (inp) inp.value = '1';
  const lbl = document.getElementById('seg1Label');
  if (lbl) lbl.textContent = 'Промежуточный рейс';
  const btn = document.getElementById('segTypeBtn');
  if (btn) btn.textContent = '→ Сделать обратным';
  ['Client','Price','From','To'].forEach(f => {
    const el = document.getElementById('fSeg1' + f); if (el) el.value = '';
  });
  document.getElementById('fSeg1IncomeExtra').innerHTML = '';
}

function getSegFromForm() {
  const open = document.getElementById('seg1Block').style.display !== 'none';
  if (!open) return null;
  const price  = parseFloat(document.getElementById('fSeg1Price').value) || 0;
  const from   = (document.getElementById('fSeg1From').value || '').trim();
  const to     = (document.getElementById('fSeg1To').value || '').trim();
  const client = (document.getElementById('fSeg1Client').value || '').trim();
  const cur    = document.getElementById('fSeg1Currency').value || 'EUR';
  const segNum = parseInt(document.getElementById('fSeg1Type').value) || 1;
  const extra = readExtraRows('fSeg1IncomeExtra');
  if (!price && !from && !to && !client && !extra.length) return null;
  return { segment_num: segNum, route_from: from, route_to: to, client_name: client, client_price: price, client_currency: cur, income_extra: JSON.stringify(extra) };
}

function fillSegForm(seg) {
  if (!seg) return;
  const segNum = seg.segment_num || 1;
  document.getElementById('seg1Block').style.display = 'block';
  document.getElementById('toggleSeg1').textContent = '− Промежуточный / Обратный рейс';
  const inp = document.getElementById('fSeg1Type');
  if (inp) inp.value = segNum;
  const lbl = document.getElementById('seg1Label');
  if (lbl) lbl.textContent = segNum === 2 ? 'Обратный рейс' : 'Промежуточный рейс';
  const btn = document.getElementById('segTypeBtn');
  if (btn) btn.textContent = segNum === 2 ? '→ Сделать промежуточным' : '→ Сделать обратным';
  document.getElementById('fSeg1Client').value   = seg.client_name || '';
  document.getElementById('fSeg1Price').value    = seg.client_price || '';
  document.getElementById('fSeg1Currency').value = seg.client_currency || 'EUR';
  document.getElementById('fSeg1From').value     = seg.route_from || '';
  document.getElementById('fSeg1To').value       = seg.route_to || '';
  document.getElementById('fSeg1IncomeExtra').innerHTML = '';
  parseExtra(seg.income_extra).forEach(x => addIncomeRow('fSeg1IncomeExtra', x));
}

async function loadTripSegments(tripId) {
  try {
    tripSegments = await api('/api/trips/' + tripId + '/segments') || [];
  } catch(_) { tripSegments = []; }
  resetSegForms();
  if (tripSegments.length > 0) fillSegForm(tripSegments[0]);
}

async function saveTripSegments(tripId) {
  // Удаляем старые
  for (const s of tripSegments) {
    await api('/api/trips/segments/' + s.id, 'DELETE').catch(() => {});
  }
  tripSegments = [];
  // Сохраняем новый если есть
  const seg = getSegFromForm();
  if (seg) {
    await api('/api/trips/' + tripId + '/segments', 'POST', seg);
  }
}

// Загружаем курсы валют// Загружаем курсы валют
fetch(WORKER + '/api/rates').then(r=>r.json()).then(d=>{
  window._eurRate = d.EUR || 418;
  window._usdRate = d.AMD || 367;
}).catch(()=>{ window._eurRate = 418; window._usdRate = 367; });

// Wialon логин в фоне
wialonLogin().then(ok => console.log('Wialon:', ok ? 'connected' : 'failed'));

// Загрузка данных

// Закрытие рейса
document.getElementById('closeTripBtn')?.addEventListener('click', async () => {
  if (!currentTrip) return;
  const btn = document.getElementById('closeTripBtn');
  if (currentTrip.status === 'closed') {
    if (!confirm('Открыть рейс снова?')) return;
    await api('/api/trips/' + currentTrip.id, 'PUT', { ...currentTrip, status: 'open' });
    btn.textContent = 'Закрыть рейс';
    btn.style.background = '#1E7A80';
  } else {
    if (!confirm('Закрыть рейс? Все данные будут зафиксированы.')) return;
    await api('/api/trips/' + currentTrip.id, 'PUT', { ...currentTrip, status: 'closed' });
    btn.textContent = 'Открыть рейс';
    btn.style.background = '#5a5a5a';
  }
  await loadTrips();
  await openTrip({ id: currentTrip.id });
});

Promise.all([loadTrips(), loadCargo()]);
