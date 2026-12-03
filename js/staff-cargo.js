let currentSegments = [];
const API_URL = 'https://gl-api.gltransam.workers.dev';
const ADMIN_USER = 'TigranMetspagyan';
const SESSION_MAX_AGE_MS = 12 * 60 * 60 * 1000;
const INACTIVITY_MS = 30 * 60 * 1000; // 30 минут неактивности → выход
let inactivityTimer;

function resetInactivityTimer() {
  clearTimeout(inactivityTimer);
  inactivityTimer = setTimeout(() => {
    alert('Сессия завершена из-за неактивности (30 мин).');
    doLogout();
  }, INACTIVITY_MS);
}
['click','keydown','mousemove','touchstart'].forEach(e =>
  document.addEventListener(e, resetInactivityTimer, { passive: true })
);
resetInactivityTimer();

const user = localStorage.getItem('gl_staff_user');
const loginTime = parseInt(localStorage.getItem('gl_staff_login_time') || '0', 10);
const sessionValid = !!user && !!loginTime && (Date.now() - loginTime) <= SESSION_MAX_AGE_MS;
const isAdmin = user === ADMIN_USER;

if (!sessionValid) {
  // Раньше здесь просто заменялся document.body.innerHTML, но скрипт продолжал
  // выполняться дальше и падал с ошибкой на следующей же строке (обращение
  // к элементам, которых уже нет). Плюс сессия не истекала никогда.
  // Теперь: чистим localStorage, показываем сообщение и НЕ запускаем остальной код.
  localStorage.removeItem('gl_staff_user');
  localStorage.removeItem('gl_staff_login_time');
  localStorage.removeItem('gl_staff_token');
  document.body.innerHTML = '<div style="text-align:center;padding:100px;">Сессия истекла или вы не вошли. Пожалуйста, <a href="staff.html">войдите</a></div>';
} else {
  init();
}

function doLogout() {
  localStorage.removeItem('gl_staff_user');
  localStorage.removeItem('gl_staff_login_time');
  localStorage.removeItem('gl_staff_token');
  window.location.href = 'staff.html';
}

async function api(path, method='GET', body=null) {
  const opts = { method, headers: { 'Content-Type': 'application/json' } };
  // Как только Worker начнёт выдавать и проверять токены (см. worker-additions.js),
  // это заработает само — сейчас, если токена нет, просто не добавляем заголовок.
  const token = localStorage.getItem('gl_staff_token');
  if (token) opts.headers['Authorization'] = 'Bearer ' + token;
  if (body) opts.body = JSON.stringify(body);
  const res = await fetch(API_URL + path, opts);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

async function loadCargo() { return api('/api/cargo'); }
async function addCargo(data) { return api('/api/cargo', 'POST', data); }
async function updateCargo(id, data) { return api('/api/cargo/' + id, 'PUT', data); }
async function removeCargo(id) { return api('/api/cargo/' + id, 'DELETE'); }
async function loadClients() { return api('/api/clients'); }
async function addClient(name) { return api('/api/clients', 'POST', { name }); }
async function loadCarriers() { return api('/api/carriers'); }
async function addCarrier(name) { return api('/api/carriers', 'POST', { name }); }

let allCargoData = [], clientsData = [], carriersData = [], exchangeRates = null;

async function fetchExchangeRates() {
  try {
    const res = await fetch(API_URL + '/api/rates');
    if (!res.ok) throw new Error('Ошибка получения курсов');
    const data = await res.json();
    exchangeRates = data;
    console.log('Курсы загружены с сервера:', exchangeRates);
  } catch (e) {
    console.warn('Не удалось загрузить курсы, резерв');
    exchangeRates = { USD: 1, AMD: 400, EUR: 440, RUB: 4.5, source: 'hardcoded' };
  }
}

function convertToUSD(amount, currency) {
  if (!exchangeRates || !amount) return 0;
  if (currency === 'USD') return amount;
  const rate = exchangeRates[currency];
  if (!rate) return 0;
  if (currency === 'AMD') return amount / exchangeRates.AMD;
  const amdEquivalent = amount * rate;
  return amdEquivalent / exchangeRates.AMD;
}

function usdToAMD(usd) { return usd * (exchangeRates?.AMD || 400); }
function currencySymbol(cur) { if (cur === 'EUR') return '€'; if (cur === 'AMD') return '֏'; return '$'; }

// Комиссия агента (посредника) в долларах — вычитается из прибыли сделки
// Дополнительные агенты: JSON [{name, amount, currency}] в agents_extra
function agentsExtra(c) { try { const v = JSON.parse(c.agents_extra || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; } }
function agentUSD(c) {
  if (!('agent_commission' in c)) return parseFloat(c.agents_usd || 0);   // логисту сервер отдаёт только итог по агентам
  const defCur = c.agent_currency || c.carrier_currency || c.currency || 'USD';
  return convertToUSD(parseFloat(c.agent_commission || 0), defCur)
    + agentsExtra(c).reduce((t, a) => t + convertToUSD(parseFloat(a.amount || 0), a.currency || defCur), 0);
}
function addAgentRow(a) {
  a = a || {};
  const row = document.createElement('div'); row.className = 'form-row agent-row';
  row.innerHTML = `<div><input type="text" class="ag-name" placeholder="Ещё агент" value="${esc(a.name || '')}"></div>
    <div><div class="price-group"><input type="number" class="ag-amt" min="0" step="0.01" placeholder="0" value="${a.amount || ''}">
      <select class="ag-cur"><option value="USD">$</option><option value="EUR">€</option><option value="AMD">֏</option></select>
      <button type="button" class="ag-del" title="Убрать агента" aria-label="Убрать агента">✕</button></div></div>`;
  row.querySelector('.ag-cur').value = a.currency || document.getElementById('fAgentCurrency').value || 'USD';
  row.querySelector('.ag-del').addEventListener('click', () => { row.remove(); calcCommission(); });
  row.querySelector('.ag-amt').addEventListener('input', calcCommission);
  row.querySelector('.ag-cur').addEventListener('change', calcCommission);
  document.getElementById('fAgentsExtra').appendChild(row);
  return row;
}
function readAgentRows() {
  return [...document.querySelectorAll('#fAgentsExtra .agent-row')].map(r => ({ name: r.querySelector('.ag-name').value.trim(),
    amount: parseFloat(r.querySelector('.ag-amt').value) || 0, currency: r.querySelector('.ag-cur').value })).filter(a => a.amount > 0 || a.name);
}
function calcCommission() {
  const cp = parseFloat(document.getElementById('fClientPrice').value) || 0;
  const crp = parseFloat(document.getElementById('fCarrierPrice').value) || 0;
  const ccur = document.getElementById('fClientCurrency').value;
  const rcur = document.getElementById('fCarrierCurrency').value;
  if (!exchangeRates) return;
  const clientUSD = convertToUSD(cp, ccur);
  const carrierUSD = convertToUSD(crp, rcur);
  const agUSD = !isAdmin ? (window.__editAgentsUSD || 0) : convertToUSD(parseFloat(document.getElementById('fAgentPrice').value) || 0, document.getElementById('fAgentCurrency').value)
    + readAgentRows().reduce((t, a) => t + convertToUSD(a.amount, a.currency), 0);
  const profitAMD = usdToAMD(clientUSD - carrierUSD - agUSD);
  document.getElementById('fCommission').value = '֏ ' + Math.round(profitAMD).toLocaleString();
}

function populateDatalists() {
  document.getElementById('clientList').innerHTML = clientsData.map(c => `<option value="${esc(c.name)}">`).join('');
  document.getElementById('carrierList').innerHTML = carriersData.map(c => `<option value="${esc(c.name)}">`).join('');
}

/* ──────────────────────────────────────────────────────────
   ФИКС БАГА (уже был сделан ранее):
   toggleForm(show, reset) — сброс полей выполняется только
   когда reset === true, чтобы editCargo() могла показать форму
   с уже подставленными данными, не затирая их.
   ────────────────────────────────────────────────────────── */
function toggleForm(show = true, reset = true) {
  const form = document.getElementById('addForm');
  if (show) {
    form.style.display = 'block';
    if (reset) {
      document.getElementById('fLogist').value = user;
      document.getElementById('fClientCurrency').value = 'USD';
      document.getElementById('fCarrierCurrency').value = 'USD';
      document.getElementById('formTitle').textContent = 'Новая сделка';
      document.getElementById('editId').value = '';
      currentSegments = [];
      document.getElementById('segmentsList').innerHTML = '';
      document.getElementById('segmentsBlock').style.display = 'none';
      if (window.setCarrierType) window.setCarrierType('AM');
      document.getElementById('paymentCheckboxes').style.display = isAdmin ? 'flex' : 'none';
      ['fClient','fCarrier','fProduct','fCityLoad','fCountryLoad','fCityUnload','fCountryUnload','fLoadDate','fUnloadDate','fClientPrice','fCarrierPrice','fCommission','fAgent','fAgentPrice'].forEach(id => document.getElementById(id).value = '');
      document.getElementById('fAgentCurrency').value = 'USD';
      document.getElementById('fAgentsExtra').innerHTML = '';
      window.__editAgentsUSD = 0;
      document.getElementById('agentBlock').style.display = isAdmin ? '' : 'none';
      document.getElementById('fStatus').value = 'loading';
      document.getElementById('fClientPaid').checked = false;
      document.getElementById('fCarrierPaid').checked = false;
    }
  } else {
    form.style.display = 'none';
  }
}

const fmtN = n => (Math.round((parseFloat(n) || 0) * 100) / 100).toLocaleString('ru');
// Меню оплаты: полностью / частично (сумма) / не оплачено. Отправляем не больше 2 полей — так понимает и старый сервер
function openPayMenu(ev, cargoId, field) {
  ev.stopPropagation();
  const c = allCargoData.find(x => x.id == cargoId); if (!c) return;
  document.getElementById('payMenu')?.remove();
  const isClient = field === 'client_paid', cur = isClient ? (c.client_currency || c.currency || 'USD') : (c.carrier_currency || c.currency || 'USD');
  const total = parseFloat((isClient ? c.client_price : c.carrier_price) || 0), amt = parseFloat(c[field + '_amount'] || 0);
  const m = document.createElement('div'); m.id = 'payMenu'; m.className = 'pay-menu';
  m.innerHTML = `<div class="pm-t">${isClient ? 'Оплата от клиента' : 'Оплата перевозчику'} · ${currencySymbol(cur)}${fmtN(total)}</div>
    <button type="button" data-a="full" class="${c[field] ? 'on' : ''}">Оплачено полностью</button>
    <div class="pm-part"><label>Частично, ${currencySymbol(cur)}</label><input type="number" min="0" step="0.01" value="${!c[field] && amt > 0 ? amt : ''}" placeholder="сумма"><button type="button" data-a="part">Сохранить</button></div>
    <button type="button" data-a="none" class="${!c[field] && !amt ? 'on' : ''}">Не оплачено</button>`;
  document.body.appendChild(m);
  const r = ev.currentTarget.getBoundingClientRect();
  m.style.top = (window.scrollY + r.bottom + 6) + 'px';
  m.style.left = Math.max(8, Math.min(window.scrollX + r.left, window.scrollX + document.documentElement.clientWidth - m.offsetWidth - 8)) + 'px';
  const inp = m.querySelector('input');
  const save = async (paid, sum) => { m.remove(); await updateCargo(cargoId, { [field]: paid, [field + '_amount']: sum }); await refreshData(); };
  m.addEventListener('click', async e => {
    e.stopPropagation();
    const b = e.target.closest('button[data-a]'); if (!b) return;
    if (b.dataset.a === 'full') return save(true, total);
    if (b.dataset.a === 'none') return save(false, 0);
    const v = parseFloat(inp.value) || 0;
    if (v <= 0) { inp.focus(); return; }
    if (v >= total && total > 0) return save(true, total);   // внесли всю сумму — значит оплачено
    return save(false, Math.round(v * 100) / 100);
  });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') m.querySelector('[data-a="part"]').click(); if (e.key === 'Escape') m.remove(); });
  setTimeout(() => document.addEventListener('click', function close(e) { if (!m.contains(e.target)) { m.remove(); document.removeEventListener('click', close); } }), 0);
}
async function togglePaid(cargoId, field) {
  if (!isAdmin) return;
  const cargo = allCargoData.find(c => c.id == cargoId);
  if (!cargo) return;
  const current = cargo[field] || false;
  await updateCargo(cargoId, { [field]: !current });
  await refreshData();
}

async function saveCargo() {
  const editId = document.getElementById('editId').value;
  const cn = f('fClient'), crn = f('fCarrier');
  if (!cn || !crn) return alert('Введите клиента и перевозчика');
  try {
    if (!clientsData.find(c => c.name === cn)) { await addClient(cn); clientsData = await loadClients(); }
    if (!carriersData.find(c => c.name === crn)) { await addCarrier(crn); carriersData = await loadCarriers(); }
    let logistToSave = f('fLogist') || user;
    if (editId && !isAdmin) { const orig = allCargoData.find(c => c.id == editId); if (orig) logistToSave = orig.logist; }
    const clientCur = document.getElementById('fClientCurrency').value;
    const carrierCur = document.getElementById('fCarrierCurrency').value;
    const clientPrice = parseFloat(f('fClientPrice')) || 0;
    const carrierPrice = parseFloat(f('fCarrierPrice')) || 0;
    const clientUSD = convertToUSD(clientPrice, clientCur);
    const carrierUSD = convertToUSD(carrierPrice, carrierCur);
    const agentPrice = parseFloat(f('fAgentPrice')) || 0, agentCur = document.getElementById('fAgentCurrency').value;
    const extraAgents = readAgentRows();
    const agentsTotalUSD = isAdmin ? convertToUSD(agentPrice, agentCur) + extraAgents.reduce((t, a) => t + convertToUSD(a.amount, a.currency), 0) : (editId ? (window.__editAgentsUSD || 0) : 0);
    const commissionUSD = clientUSD - carrierUSD - agentsTotalUSD;
    const cargo = {
      product: f('fProduct'), city_load: f('fCityLoad'), country_load: f('fCountryLoad'),
      city_unload: f('fCityUnload'), country_unload: f('fCountryUnload'),
      load_date: f('fLoadDate'), unload_date: f('fUnloadDate'), status: f('fStatus'),
      client_price: clientPrice, carrier_price: carrierPrice,
      commission: commissionUSD.toFixed(2),
      logist: logistToSave, client_name: cn, carrier_name: crn,
      currency: 'MIX', client_currency: clientCur, carrier_currency: carrierCur,
      client_paid: isAdmin ? document.getElementById('fClientPaid').checked : false,
      carrier_paid: isAdmin ? document.getElementById('fCarrierPaid').checked : false,
      client_paid_amount: isAdmin ? (document.getElementById('fClientPaid').checked ? clientPrice : (parseFloat(document.getElementById('fClientPaidAmt').value) || 0)) : undefined,
      carrier_paid_amount: isAdmin ? (document.getElementById('fCarrierPaid').checked ? carrierPrice : (parseFloat(document.getElementById('fCarrierPaidAmt').value) || 0)) : undefined,
      carrier_type: document.getElementById('fCarrierType').value || 'AM',
      agent_name: isAdmin ? f('fAgent') : undefined, agent_commission: isAdmin ? agentPrice : undefined, agent_currency: isAdmin ? agentCur : undefined,
      agents_extra: isAdmin ? JSON.stringify(extraAgents) : undefined
    };
    if (!cargo.product) return alert('Введите товар');
    let savedId = null;
    if (editId) {
      await updateCargo(editId, cargo);
      savedId = editId;
    } else {
      const newCargo = await addCargo(cargo);
      savedId = newCargo?.id || null;
    }
    if (savedId) {
      if (typeof window.saveSegments === 'function') await window.saveSegments(savedId).catch(() => {});
    }
    await refreshData(); toggleForm(false);
  } catch (err) { alert('Ошибка сохранения: ' + err.message); }
}

function f(id) { return document.getElementById(id).value.trim(); }

async function editCargo(id) {
  const c = allCargoData.find(x => x.id == id);
  if (!c) return;
  if (!isAdmin && c.logist !== user) return alert('Нет доступа');
  populateDatalists();
  document.getElementById('editId').value = c.id;
  document.getElementById('fClient').value = c.client_name || '';
  document.getElementById('fCarrier').value = c.carrier_name || '';
  document.getElementById('fProduct').value = c.product || '';
  document.getElementById('fCityLoad').value = c.city_load || '';
  document.getElementById('fCountryLoad').value = c.country_load || '';
  document.getElementById('fCityUnload').value = c.city_unload || '';
  document.getElementById('fCountryUnload').value = c.country_unload || '';
  document.getElementById('fLoadDate').value = c.load_date || '';
  document.getElementById('fUnloadDate').value = c.unload_date || '';
  document.getElementById('fStatus').value = c.status || 'loading';
  document.getElementById('fClientPrice').value = c.client_price || '';
  document.getElementById('fCarrierPrice').value = c.carrier_price || '';
  document.getElementById('fClientCurrency').value = c.client_currency || c.currency || 'USD';
  document.getElementById('fCarrierCurrency').value = c.carrier_currency || c.currency || 'USD';
  window.__editAgentsUSD = agentUSD(c);
  document.getElementById('agentBlock').style.display = isAdmin ? '' : 'none';
  document.getElementById('fAgent').value = c.agent_name || '';
  document.getElementById('fAgentPrice').value = parseFloat(c.agent_commission || 0) > 0 ? c.agent_commission : '';
  document.getElementById('fAgentCurrency').value = c.agent_currency || c.carrier_currency || c.currency || 'USD';
  document.getElementById('fAgentsExtra').innerHTML = '';
  agentsExtra(c).forEach(addAgentRow);
  calcCommission();
  document.getElementById('fLogist').value = c.logist || user;
  if (isAdmin) {
    document.getElementById('paymentCheckboxes').style.display = 'flex';
    document.getElementById('fClientPaid').checked = c.client_paid || false;
    document.getElementById('fCarrierPaid').checked = c.carrier_paid || false;
    document.getElementById('fClientPaidAmt').value = !c.client_paid && parseFloat(c.client_paid_amount || 0) > 0 ? c.client_paid_amount : '';
    document.getElementById('fCarrierPaidAmt').value = !c.carrier_paid && parseFloat(c.carrier_paid_amount || 0) > 0 ? c.carrier_paid_amount : '';
  }
  // Тип перевозчика
  if (window.setCarrierType) window.setCarrierType(c.carrier_type || 'AM');
  document.getElementById('formTitle').textContent = 'Редактировать сделку';
  toggleForm(true, false);
  // Загружаем сегменты
  currentSegments = [];
  document.getElementById('segmentsList').innerHTML = '';
  document.getElementById('segmentsBlock').style.display = 'none';
  if (window.loadSegments) window.loadSegments(c.id);
}

async function deleteCargo(id) {
  if (!isAdmin) { const c = allCargoData.find(x => x.id == id); if (c && c.logist !== user) return alert('Нет доступа'); }
  if (confirm('Удалить?')) { await removeCargo(id); await refreshData(); }
}

function clearFilter() {
  document.getElementById('filterStart').value = '';
  document.getElementById('filterEnd').value = '';
  document.getElementById('filterLogist').value = 'all';
  document.getElementById('filterPayment').value = 'all';
  renderAll();
}

function setCurrentMonthFilter() {
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  const formatDate = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };
  document.getElementById('filterStart').value = formatDate(startOfMonth);
  document.getElementById('filterEnd').value = formatDate(endOfMonth);
}

async function refreshData() {
  try {
    allCargoData = await loadCargo();
    clientsData = await loadClients();
    carriersData = await loadCarriers();
    populateDatalists();
    if (!exchangeRates) await fetchExchangeRates();
    if (!document.getElementById('filterStart').value && !document.getElementById('filterEnd').value) {
      setCurrentMonthFilter();
    }
    renderAll();
  } catch (err) { document.getElementById('emptyMsg').textContent = 'Ошибка загрузки.'; }
}

function renderAll() {
  const start = document.getElementById('filterStart').value,
        end = document.getElementById('filterEnd').value,
        fl = document.getElementById('filterLogist').value,
        fp = document.getElementById('filterPayment').value,
        search = (document.getElementById('searchInput')?.value || '').toLowerCase().trim();

  let list = isAdmin ? [...allCargoData] : allCargoData.filter(c => c.logist === user);
  if (start) list = list.filter(c => c.load_date >= start);
  if (end) list = list.filter(c => c.load_date <= end);
  if (isAdmin && fl !== 'all') list = list.filter(c => c.logist === fl);
  if (fp === 'client_pending') list = list.filter(c => !c.client_paid);
  if (fp === 'client_paid') list = list.filter(c => c.client_paid);
  if (fp === 'partial') list = list.filter(c => (!c.client_paid && parseFloat(c.client_paid_amount || 0) > 0) || (!c.carrier_paid && parseFloat(c.carrier_paid_amount || 0) > 0));
  if (fp === 'carrier_pending') list = list.filter(c => !c.carrier_paid);
  if (fp === 'carrier_paid') list = list.filter(c => c.carrier_paid);
  if (fp === 'gap') list = list.filter(c => c.carrier_paid && !c.client_paid);
  if (search) list = list.filter(c =>
    [c.client_name, c.carrier_name, c.product, c.logist, c.city_load, c.city_unload, c.country_load, c.country_unload]
      .some(v => v && v.toLowerCase().includes(search))
  );

  if (isAdmin) {
    const logists = [...new Set(allCargoData.map(c => c.logist).filter(Boolean))];
    document.getElementById('filterLogist').innerHTML = '<option value="all">Все</option>' + logists.map(l => `<option value="${l}" ${fl===l?'selected':''}>${l}</option>`).join('');
  }

  let totalProfitAMD = 0, waitingClientsAMD = 0, waitingCarriersAMD = 0, receivedAMD = 0, paidAMD = 0;
  list.forEach(c => {
    const clientCur = c.client_currency || c.currency || 'USD';
    const carrierCur = c.carrier_currency || c.currency || 'USD';
    const clientUSD = convertToUSD(parseFloat(c.client_price||0), clientCur);
    const carrierUSD = convertToUSD(parseFloat(c.carrier_price||0), carrierCur);
    const carrierUSDwSeg = carrierUSD + (c.segments_carrier_usd||0);
    const profitAMD = usdToAMD(clientUSD - carrierUSDwSeg - agentUSD(c));
    totalProfitAMD += profitAMD;
    // частичная оплата: учитываем внесённую сумму, остаток — в «ждём» / «должны»
    const gotUSD = c.client_paid ? clientUSD : Math.min(clientUSD, convertToUSD(parseFloat(c.client_paid_amount || 0), clientCur));
    const sentUSD = c.carrier_paid ? carrierUSD : Math.min(carrierUSD, convertToUSD(parseFloat(c.carrier_paid_amount || 0), carrierCur));
    receivedAMD += usdToAMD(gotUSD); waitingClientsAMD += usdToAMD(clientUSD - gotUSD);
    paidAMD += usdToAMD(sentUSD); waitingCarriersAMD += usdToAMD(carrierUSD - sentUSD);
  });
  const cashGapAMD = paidAMD - receivedAMD;

  const A = n => '֏' + Math.round(n).toLocaleString('ru');
  const statsHTML = `
    <div class="dl-card pos"><div class="lbl">Прибыль</div><div class="num">${A(totalProfitAMD)}</div></div>
    ${isAdmin ? `
    <div class="dl-card"><div class="lbl">Получено от клиентов</div><div class="num">${A(receivedAMD)}</div></div>
    <div class="dl-card"><div class="lbl">Оплачено перевозчикам</div><div class="num">${A(paidAMD)}</div></div>
    <div class="dl-card ${cashGapAMD > 0 ? 'neg' : ''}"><div class="lbl">${cashGapAMD > 0 ? 'Кассовый разрыв' : 'Свободные средства'}</div><div class="num">${A(Math.abs(cashGapAMD))}</div></div>
    <div class="dl-line">Ждём от клиентов <b class="w">${A(waitingClientsAMD)}</b> · Должны перевозчикам <b class="d">${A(waitingCarriersAMD)}</b></div>
    ` : `<div class="dl-card"><div class="lbl">Сделок</div><div class="num">${list.length}</div></div>`}
  `;
  // подзаголовок: период, логист, число сделок
  { const st = document.getElementById('filterStart').value, en = document.getElementById('filterEnd').value, lg = document.getElementById('filterLogist').value;
    const d = x => x ? x.split('-').reverse().join('.') : '';
    const per = st || en ? (st && en ? d(st) + ' — ' + d(en) : st ? 'с ' + d(st) : 'по ' + d(en)) : 'все даты';
    const n = list.length, w = n % 10 === 1 && n % 100 !== 11 ? 'сделка' : (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20)) ? 'сделки' : 'сделок';
    document.getElementById('dlSub').textContent = per + ' · ' + (lg && lg !== 'all' ? lg : 'все логисты') + ' · ' + n + ' ' + w;
    const pay = document.getElementById('filterPayment').value, act = (lg && lg !== 'all' ? 1 : 0) + (pay && pay !== 'all' ? 1 : 0);
    const fb = document.getElementById('dlFiltersBtn'); fb.innerHTML = 'Фильтры' + (act ? `<span class="dl-dot">${act}</span>` : ''); }
  document.getElementById('statsRow').innerHTML = statsHTML;

  const sl = { loading:'На загрузке', onroad:'В пути', loaded:'Загружен', completed:'Завершён' };
  const sc = { loading:'status-loading', onroad:'status-onroad', loaded:'status-loaded', completed:'status-completed' };
  document.getElementById('emptyMsg').style.display = list.length ? 'none' : 'block';
  document.getElementById('tableBody').innerHTML = list.map((c, idx) => {
    const clientCur = c.client_currency || c.currency || 'USD';
    const carrierCur = c.carrier_currency || c.currency || 'USD';
    const clientUSD = convertToUSD(parseFloat(c.client_price||0), clientCur);
    const carrierUSD = convertToUSD(parseFloat(c.carrier_price||0), carrierCur) + (c.segments_carrier_usd||0);
    const profitAMD = usdToAMD(clientUSD - carrierUSD - agentUSD(c));
    const agCur0 = c.agent_currency || carrierCur;
    const agList = [{ name: c.agent_name, amount: parseFloat(c.agent_commission || 0), currency: agCur0 }].concat(agentsExtra(c).map(a => ({ name: a.name, amount: parseFloat(a.amount || 0), currency: a.currency || agCur0 }))).filter(a => a.amount > 0);
    const agentLine = agList.map(a => `<div class="dl-s dl-agent">агент${a.name ? ' ' + esc(a.name) : ''}: ${currencySymbol(a.currency)}${a.amount.toLocaleString('ru')}</div>`).join('');
    const load = [c.city_load, c.country_load].filter(Boolean).join(', ') || '-';
    const unload = [c.city_unload, c.country_unload].filter(Boolean).join(', ') || '-';
    const pc = (paid, who, field) => {
      const amt = parseFloat(c[field + '_amount'] || 0), cur = field === 'client_paid' ? clientCur : carrierCur;
      const total = parseFloat((field === 'client_paid' ? c.client_price : c.carrier_price) || 0);
      const part = !paid && amt > 0;
      const txt = paid ? who + ' ✓' : part ? `${who} ${currencySymbol(cur)}${fmtN(amt)} из ${fmtN(total)}` : who + ' ✗';
      const cls = paid ? 'paid' : part ? 'part' : '';
      return isAdmin
        ? `<button type="button" class="pay-chip btn-pay ${cls}" onclick="openPayMenu(event,${c.id},'${field}')" title="Отметить оплату: полностью, частично или не оплачено">${txt}</button>`
        : `<span class="pay-chip ${cls}">${txt}</span>`;
    };
    const dd = c.load_date ? c.load_date.slice(8, 10) + '.' + c.load_date.slice(5, 7) : '';
    return `<tr>
      <td data-label="Клиент"><div class="dl-name">${esc(c.client_name)}</div><div class="dl-s">${esc(c.carrier_name)}${c.product ? ' · ' + esc(c.product) : ''}</div></td>
      <td data-label="Маршрут">${esc(load)} → ${esc(unload)}<div class="dl-s">${dd ? 'загрузка ' + dd : 'без даты'}${c.logist ? ' · ' + esc(c.logist) : ''}</div></td>
      <td data-label="Статус"><button type="button" class="status-badge status-btn ${sc[c.status]||''}" data-st="${c.id}" title="Нажмите, чтобы сменить статус">${sl[c.status]||c.status}</button></td>
      <td data-label="Клиент / перевоз" class="r">${currencySymbol(clientCur)}${parseFloat(c.client_price||0).toLocaleString('ru')}<div class="dl-s">${currencySymbol(carrierCur)}${parseFloat(c.carrier_price||0).toLocaleString('ru')}</div>${agentLine}</td>
      <td data-label="Прибыль" class="r"><span class="dl-profit ${profitAMD < 0 ? 'neg' : 'pos'}">֏${Math.round(profitAMD).toLocaleString('ru')}</span></td>
      <td data-label="Оплата"><div class="dl-pays">${pc(c.client_paid, 'клиент', 'client_paid')}${pc(c.carrier_paid, 'перевоз', 'carrier_paid')}${(isAdmin && /Վալան|Պրոմ\s*Գրուպ|prom\s*group/i.test(c.client_name||'') && (c.load_date||'') >= '2026-10-01') ? `<span class="my-check ${c.my_check?'on':''}" onclick="togglePaid(${c.id},'my_check')" title="Моя отметка"></span>` : ''}</div></td>
      <td class="dl-acts"><button class="btn-edit" onclick="editCargo(${c.id})" title="Изменить" aria-label="Изменить сделку">✎</button>${isAdmin ? `<button class="btn-del" onclick="deleteCargo(${c.id})" title="Удалить" aria-label="Удалить сделку">✕</button>` : ''}</td>
    </tr>`;
  }).join('');
}

function esc(s) { return (s||'').replace(/</g,'&lt;'); }

function init() {
  document.getElementById('userInfo').textContent = '👤 ' + user;
  if (isAdmin) document.getElementById('adminBadge').style.display = 'inline-block';
  const adminNav = '<a href=\"/staff-dashboard.html\"><svg width=\"18\" height=\"18\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"3\" y=\"3\" width=\"7\" height=\"7\" rx=\"1\"/><rect x=\"14\" y=\"3\" width=\"7\" height=\"7\" rx=\"1\"/><rect x=\"3\" y=\"14\" width=\"7\" height=\"7\" rx=\"1\"/><rect x=\"14\" y=\"14\" width=\"7\" height=\"7\" rx=\"1\"/></svg><span>Главная</span></a><a href=\"/staff-cargo.html\" class=\"active\"><svg width=\"18\" height=\"18\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M20 7H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2z\"/><polyline points=\"16 3 12 7 8 3\"/></svg><span>Сделки</span></a><a href=\"/rateconfirmation\"><svg width=\"18\" height=\"18\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z\"/><polyline points=\"14 2 14 8 20 8\"/><line x1=\"16\" y1=\"13\" x2=\"8\" y2=\"13\"/></svg><span>Заявки</span></a><a href=\"/invoice\"><svg width=\"18\" height=\"18\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"2\" y=\"5\" width=\"20\" height=\"14\" rx=\"2\"/><line x1=\"2\" y1=\"10\" x2=\"22\" y2=\"10\"/></svg><span>Инвойс</span></a><a href=\"/trip-report\"><svg width=\"18\" height=\"18\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"1\" y=\"3\" width=\"15\" height=\"13\" rx=\"2\"/><path d=\"M16 8h4l3 3v5h-7V8z\"/><circle cx=\"5.5\" cy=\"18.5\" r=\"2.5\"/><circle cx=\"18.5\" cy=\"18.5\" r=\"2.5\"/></svg><span>Рейсы</span></a><a href=\"/clients\"><svg width=\"18\" height=\"18\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2\"/><circle cx=\"9\" cy=\"7\" r=\"4\"/></svg><span>Клиенты</span></a><a href=\"/files\"><svg width=\"18\" height=\"18\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z\"/></svg><span>Файлы</span></a><a href=\"/expenses.html\"><svg width=\"18\" height=\"18\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><line x1=\"12\" y1=\"1\" x2=\"12\" y2=\"23\"/><path d=\"M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6\"/></svg><span>Расходы</span></a><a href=\"/dispatch.html\"><svg width=\"18\" height=\"18\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"12\" r=\"10\"/><line x1=\"2\" y1=\"12\" x2=\"22\" y2=\"12\"/><path d=\"M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z\"/></svg><span>Диспатчинг</span></a>';
  const logistNav = '<a href=\"/staff-cargo.html\" class=\"active\"><svg width=\"18\" height=\"18\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M20 7H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2z\"/><polyline points=\"16 3 12 7 8 3\"/></svg><span>Сделки</span></a><a href=\"/rateconfirmation\"><svg width=\"18\" height=\"18\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z\"/><polyline points=\"14 2 14 8 20 8\"/><line x1=\"16\" y1=\"13\" x2=\"8\" y2=\"13\"/></svg><span>Заявки</span></a><a href=\"/invoice\"><svg width=\"18\" height=\"18\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"2\" y=\"5\" width=\"20\" height=\"14\" rx=\"2\"/><line x1=\"2\" y1=\"10\" x2=\"22\" y2=\"10\"/></svg><span>Инвойс</span></a><a href=\"/trip-report\"><svg width=\"18\" height=\"18\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"1\" y=\"3\" width=\"15\" height=\"13\" rx=\"2\"/><path d=\"M16 8h4l3 3v5h-7V8z\"/><circle cx=\"5.5\" cy=\"18.5\" r=\"2.5\"/><circle cx=\"18.5\" cy=\"18.5\" r=\"2.5\"/></svg><span>Рейсы</span></a>';
  document.getElementById('navLinks').innerHTML = isAdmin ? adminNav : logistNav;
  document.getElementById('logoutBtn').addEventListener('click', doLogout);
  document.getElementById('newDealBtn').addEventListener('click', () => toggleForm());
  document.getElementById('dlFiltersBtn').addEventListener('click', () => { const fb = document.getElementById('filterBar'); fb.hidden = !fb.hidden; document.getElementById('dlFiltersBtn').setAttribute('aria-expanded', String(!fb.hidden)); });
  document.getElementById('cancelBtn').addEventListener('click', () => toggleForm(false));

  // Переключатель типа перевозчика
  window.setCarrierType = function(type) {
    document.getElementById('fCarrierType').value = type;
    const btnAM = document.getElementById('btnCarrierAM');
    const btnFR = document.getElementById('btnCarrierFR');
    if (type === 'AM') {
      btnAM.style.background = '#55B7BD'; btnAM.style.color = '#fff'; btnAM.style.borderColor = '#55B7BD';
      btnFR.style.background = '#F5FAFA'; btnFR.style.color = '#5a7a80'; btnFR.style.borderColor = 'rgba(85,183,189,.3)';
    } else {
      btnFR.style.background = '#55B7BD'; btnFR.style.color = '#fff'; btnFR.style.borderColor = '#55B7BD';
      btnAM.style.background = '#F5FAFA'; btnAM.style.color = '#5a7a80'; btnAM.style.borderColor = 'rgba(85,183,189,.3)';
    }
  };
  document.getElementById('saveBtn').addEventListener('click', saveCargo);

  // ── Сегменты (доп перевозчики) ──
   // локальные сегменты в форме

  document.getElementById('toggleSegmentsBtn').addEventListener('click', () => {
    const block = document.getElementById('segmentsBlock');
    const isVisible = block.style.display !== 'none';
    block.style.display = isVisible ? 'none' : 'block';
    if (!isVisible) {
      const existing = document.querySelectorAll('.segment-row');
      if (existing.length === 0) addSegmentRow();
    }
  });

  document.getElementById('addSegmentBtn').addEventListener('click', addSegmentRow);

  function addSegmentRow(seg = {}) {
    const div = document.createElement('div');
    div.className = 'segment-row';
    div.style.cssText = 'background:#F5FAFA;border:1px solid rgba(85,183,189,.2);border-radius:10px;padding:8px;margin-bottom:6px;display:grid;grid-template-columns:1fr 1fr 80px 80px auto;gap:6px;align-items:center';
    div.innerHTML = `
      <input placeholder="Перевозчик" class="seg-carrier" value="${esc(seg.carrier_name||'')}" style="background:#fff;border:1.5px solid rgba(85,183,189,.2);border-radius:8px;padding:6px 10px;font-size:.8rem;outline:none">
      <div style="display:flex;gap:4px">
        <input placeholder="Маршрут от" class="seg-from" value="${esc(seg.city_from||'')}" style="background:#fff;border:1.5px solid rgba(85,183,189,.2);border-radius:8px;padding:6px 8px;font-size:.78rem;outline:none;flex:1">
        <input placeholder="до" class="seg-to" value="${esc(seg.city_to||'')}" style="background:#fff;border:1.5px solid rgba(85,183,189,.2);border-radius:8px;padding:6px 8px;font-size:.78rem;outline:none;flex:1">
      </div>
      <input type="number" placeholder="Цена" class="seg-price" value="${seg.carrier_price||''}" step="0.01" style="background:#fff;border:1.5px solid rgba(85,183,189,.2);border-radius:8px;padding:6px 8px;font-size:.8rem;outline:none">
      <select class="seg-cur" style="background:#fff;border:1.5px solid rgba(85,183,189,.2);border-radius:8px;padding:6px 6px;font-size:.78rem;outline:none">
        <option value="EUR" ${seg.carrier_currency==='EUR'?'selected':''}>EUR</option>
        <option value="AMD" ${seg.carrier_currency==='AMD'?'selected':''}>AMD</option>
        <option value="USD" ${seg.carrier_currency==='USD'?'selected':''}>USD</option>
      </select>
      <button onclick="this.closest('.segment-row').remove()" style="background:#FEF2F2;color:#C62828;border:none;border-radius:6px;padding:4px 8px;cursor:pointer;font-size:.8rem">✕</button>`;
    div.dataset.segId = seg.id || '';
    document.getElementById('segmentsList').appendChild(div);
  }

  function getSegmentsFromForm() {
    return Array.from(document.querySelectorAll('.segment-row')).map(row => ({
      id: row.dataset.segId || null,
      carrier_name: row.querySelector('.seg-carrier').value,
      city_from: row.querySelector('.seg-from').value,
      city_to: row.querySelector('.seg-to').value,
      carrier_price: parseFloat(row.querySelector('.seg-price').value) || 0,
      carrier_currency: row.querySelector('.seg-cur').value,
    })).filter(s => s.carrier_name);
  }

  async function loadSegments(cargoId) {
    try {
      const segs = await api('/api/cargo/' + cargoId + '/segments');
      document.getElementById('segmentsList').innerHTML = '';
      currentSegments = segs;
      if (segs.length > 0) {
        document.getElementById('segmentsBlock').style.display = 'block';
        segs.forEach(s => addSegmentRow(s));
      } else {
        document.getElementById('segmentsBlock').style.display = 'none';
      }
    } catch(_) {}
  }

  async function saveSegments(cargoId) {
    const segs = getSegmentsFromForm();
    // Получаем актуальные сегменты с сервера
    const existing = await api('/api/cargo/' + cargoId + '/segments').catch(()=>[]);
    // Удаляем все существующие
    for (const s of (existing||[])) {
      await api('/api/cargo/segments/' + s.id, 'DELETE').catch(()=>{});
    }
    // Создаём новые только если есть данные
    for (const s of segs) {
      if (s.carrier_name) {
        await api('/api/cargo/' + cargoId + '/segments', 'POST', s);
      }
    }
    currentSegments = [];
  }
  window.saveSegments = saveSegments;
  window.addSegmentRow = addSegmentRow;
  window.loadSegments = loadSegments;
  window.getSegmentsFromForm = getSegmentsFromForm;
  document.getElementById('resetFilterBtn').addEventListener('click', clearFilter);
  document.getElementById('filterStart').addEventListener('change', renderAll);
  document.getElementById('filterEnd').addEventListener('change', renderAll);
  document.getElementById('filterLogist').addEventListener('change', renderAll);
  document.getElementById('filterPayment').addEventListener('change', renderAll);
  document.getElementById('searchInput')?.addEventListener('input', renderAll);
  document.getElementById('exportExcelBtn')?.addEventListener('click', exportToExcel);
  document.getElementById('fClientPrice').addEventListener('input', calcCommission);
  document.getElementById('fCarrierPrice').addEventListener('input', calcCommission);
  document.getElementById('fClientCurrency').addEventListener('change', calcCommission);
  document.getElementById('fCarrierCurrency').addEventListener('change', calcCommission);
  document.getElementById('fAgentPrice').addEventListener('input', calcCommission);
  document.getElementById('fAgentCurrency').addEventListener('change', calcCommission);
  document.getElementById('fAgentAdd').addEventListener('click', () => addAgentRow({}).querySelector('.ag-name').focus());

  fetchExchangeRates().then(refreshData);
}

// ── Экспорт в Excel по шаблону ────────────────────────────────────────────────
async function exportToExcel() {
  // Загружаем ExcelJS
  if (!window.ExcelJS) {
    await new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'https://cdnjs.cloudflare.com/ajax/libs/exceljs/4.4.0/exceljs.min.js';
      s.onload = resolve; s.onerror = reject;
      document.head.appendChild(s);
    });
  }

  const year = new Date().getFullYear();
  const rates = exchangeRates || {USD:366, EUR:422, RUB:4.4};
  const getRate = (cur) => cur==='AMD'?1 : cur==='EUR'?(rates.EUR||422) : cur==='RUB'?(rates.RUB||4.4) : (rates.USD||366);
  const fmtDate = (s) => {
    if (!s) return '';
    if (s.includes('-')) { const p=s.split('-'); return `${p[2]}.${p[1]}.${p[0]}`; }
    return s;
  };

  // Загружаем все данные
  const list = allCargoData || [];
  let trips = [];
  try {
    const tr = await api('/api/trips');
    trips = (tr||[]).filter(t=>t.client_price>0);
  } catch(_) {}

  const getQ = (d) => {
    if (!d) return 1;
    try { const m = parseInt((d.includes('-')?d.split('-')[1]:d.split('.')[0])||'1'); return Math.ceil(m/3); }
    catch(_) { return 1; }
  };

  const quarters = {1:[],2:[],3:[],4:[]};
  const tripQ = {1:[],2:[],3:[],4:[]};
  list.sort((a,b)=>(a.load_date||'')>(b.load_date||'')?1:-1);
  list.forEach(d => quarters[getQ(d.unload_date||d.load_date)].push(d));
  trips.sort((a,b)=>(a.date_start||'')>(b.date_start||'')?1:-1);
  trips.forEach(t => tripQ[getQ(t.date_start)].push(t));

  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Sheet1');

  // Ширины колонок
  const widths = [18,14,12,8,10,18,14,12,8,10,18,18,12,16,8,8,10,18];
  widths.forEach((w,i) => { ws.getColumn(i+1).width = w; });

  const FONT = 'Sylfaen';
  const thin = {style:'thin'};
  const bdr = {top:thin,left:thin,bottom:thin,right:thin};
  const fn = (bold,color) => ({name:FONT,size:11,bold:!!bold,color:{argb:color||'FF000000'}});
  const fillY = {type:'pattern',pattern:'solid',fgColor:{argb:'FFFFFF00'}};
  const fillG = {type:'pattern',pattern:'solid',fgColor:{argb:'FFC6EFCE'}};
  const alC = {horizontal:'center',vertical:'middle'};
  const alL = {horizontal:'left',vertical:'middle'};
  const alR = {horizontal:'right',vertical:'middle'};

  const sc = (row, col, val, opts={}) => {
    const cell = ws.getCell(row, col);
    cell.value = val;
    if (opts.font) cell.font = opts.font;
    if (opts.fill) cell.fill = opts.fill;
    if (opts.border) cell.border = opts.border;
    if (opts.alignment) cell.alignment = opts.alignment;
    return cell;
  };

  const merge = (r1,c1,r2,c2) => ws.mergeCells(r1,c1,r2,c2);

  // Строка 1 — год
  sc(1,1,`${year}թ. `,{font:{name:FONT,size:14,bold:true}});
  merge(1,1,1,18);
  ws.getRow(1).height = 20;

  let row = 2;
  const qNames = {1:'1-ին եռամսյակ',2:'2-րդ եռամսյակ',3:'3-րդ եռամսյակ',4:'4-րդ եռամսյակ'};

  for (const q of [1,2,3,4]) {
    const qdata = quarters[q];
    const tdata = tripQ[q];
    if (!qdata.length && !tdata.length) continue;

    // Заголовок квартала
    sc(row,1,qNames[q],{font:{name:FONT,size:14,bold:true}});
    merge(row,1,row,18);
    ws.getRow(row).height = 22;
    row++;

    // Заголовки групп
    sc(row,2,'Գնված ծառայություն',{font:fn(true),border:bdr,alignment:alC});
    merge(row,2,row,6);
    sc(row,7,'Վաճառված ծառայություն',{font:fn(true),border:bdr,alignment:alC});
    merge(row,7,row,11);
    sc(row,13,'Ոչ ռեզիդենտ',{font:fn(true),border:bdr,alignment:alC});
    merge(row,13,row,18);
    row++;

    // Заголовки колонок
    const hdrs = ['','Ամսաթիվ','Գումար','Արժույթ','Փոխարժեք','Ընդամենը ՀՀ դրամ',
      'Ամսաթիվ','Գումար','Արժույթ','Փոխարժեք','Ընդամենը ՀՀ դրամ',
      'Շրջ հարկի հարկման բազա ՀՀ դրամ','Գումարը ','Վճարման ամսաթիվը',
      '0.05','Արժույթը','Փոխարժեք','Ոչ ռեզի շահ գումարը'];
    hdrs.forEach((h,i) => { if(h) sc(row,i+1,h,{font:fn(true),border:bdr,alignment:alC}); });
    row++;

    const dataStart = row;

    // Данные сделок
    qdata.forEach(d => {
      const kcur = d.carrier_currency||d.currency||'USD';
      const ccur = d.client_currency||d.currency||'AMD';
      const kamt = parseFloat(d.carrier_price||0);
      const camt = parseFloat(d.client_price||0);
      let comm = d.commission!=null&&d.commission!=='' ? parseFloat(d.commission) : null;

      sc(row,2,fmtDate(d.unload_date||d.load_date),{font:fn(),border:bdr,alignment:alC});
      sc(row,3,kamt,{font:fn(),border:bdr,alignment:alC});
      sc(row,4,kcur,{font:fn(),border:bdr,alignment:alC});
      sc(row,5,getRate(kcur),{font:fn(),border:bdr,alignment:alC});
      sc(row,6,{formula:`+C${row}*E${row}`},{font:fn(),border:bdr});
      sc(row,7,fmtDate(d.load_date),{font:fn(),border:bdr,alignment:alC});
      sc(row,8,camt,{font:fn(),border:bdr,alignment:alC});
      sc(row,9,ccur,{font:fn(),border:bdr,alignment:alC});
      sc(row,10,getRate(ccur),{font:fn(),border:bdr,alignment:alC});
      sc(row,11,{formula:`+H${row}*J${row}`},{font:fn(),border:bdr});
      sc(row,12,{formula:`+K${row}-F${row}`},{font:fn(),border:bdr});
      sc(row,13,comm!==null?comm:'ՉԿԱ',{font:{name:FONT,size:11,color:{argb:'FFFF0000'}},fill:fillY,border:bdr,alignment:alC});
      sc(row,14,d.client_paid&&d.payment_date?fmtDate(d.payment_date):'',{font:fn(),border:bdr,alignment:alC});
      if (comm!==null) {
        sc(row,15,{formula:`M${row}*5/100`},{font:fn(),border:bdr});
        sc(row,16,ccur,{font:fn(),border:bdr,alignment:alC});
        sc(row,17,getRate(ccur),{font:fn(),border:bdr,alignment:alC});
        sc(row,18,{formula:`O${row}*Q${row}`},{font:fn(),border:bdr});
      } else {
        [15,16,17,18].forEach(c=>sc(row,c,'',{font:fn(),border:bdr}));
      }
      row++;
    });

    // Зелёные строки — рейсы
    tdata.forEach(t => {
      const ccur = t.client_currency||'EUR';
      const camt = parseFloat(t.client_price||0);
      const fG = {name:FONT,size:11,color:{argb:'FF1E6B1E'}};
      [2,3,4,5,6].forEach(c=>sc(row,c,'-',{font:fG,fill:fillG,border:bdr,alignment:alC}));
      sc(row,7,fmtDate(t.date_start),{font:fG,fill:fillG,border:bdr,alignment:alL});
      sc(row,8,camt,{font:fG,fill:fillG,border:bdr,alignment:alC});
      sc(row,9,ccur,{font:fG,fill:fillG,border:bdr,alignment:alC});
      sc(row,10,getRate(ccur),{font:fG,fill:fillG,border:bdr,alignment:alR});
      sc(row,11,{formula:`H${row}*J${row}`},{font:fG,fill:fillG,border:bdr});
      sc(row,12,{formula:`K${row}`},{font:fG,fill:fillG,border:bdr});
      sc(row,13,'ՉԿԱ',{font:{name:FONT,size:11,color:{argb:'FFFF0000'}},fill:fillY,border:bdr,alignment:alC});
      sc(row,14,`${t.route_from||''} → ${t.route_to||''}`,{font:fG,fill:fillG,border:bdr});
      [15,16,17,18].forEach(c=>sc(row,c,'',{font:fG,fill:fillG,border:bdr}));
      row++;
    });

    // Итого квартала
    row++;
    sc(row,1,`Ընդամենը ${year}թ.`,{font:{name:FONT,size:12,bold:true}});
    row++;
    sc(row,12,{formula:`SUM(L${dataStart}:L${row-2})`},{font:fn(true),border:bdr});
    row+=2;
  }

  // Скачиваем
  const buf = await wb.xlsx.writeBuffer();
  const blob = new Blob([buf],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `GL_${year}_${new Date().toISOString().slice(0,10)}.xlsx`;
  a.click();
}

// Маленькая личная отметка (только админ, только Վալան Գրուպ и Պրոմ Գրուպ, с 01.10.2026)
(function(){
  const st = document.createElement('style');
  st.textContent = '.my-check{display:inline-block;width:13px;height:13px;border:1.5px solid #55B7BD;border-radius:3px;margin-left:6px;vertical-align:middle;cursor:pointer;background:#fff}' +
                   '.my-check.on{background:#2E7D32;border-color:#2E7D32;box-shadow:inset 0 0 0 2px #fff}';
  document.head.appendChild(st);
})();


// ── Статус сделки кнопкой: На загрузке → Загружен → В пути → Завершён (сохраняется сразу) ──
(function () {
  const NEXT = { loading: 'loaded', loaded: 'onroad', onroad: 'completed', completed: 'loading' };
  const st = document.createElement('style');
  st.textContent = '.status-btn{cursor:pointer;font-family:inherit;white-space:nowrap;transition:box-shadow .15s}.status-btn:hover{box-shadow:inset 0 0 0 1px currentColor}.status-btn:disabled{opacity:.6;cursor:default}';
  document.head.appendChild(st);
  document.addEventListener('click', async e => {
    const b = e.target.closest('#tableBody [data-st]'); if (!b) return;
    const c = (typeof allCargoData !== 'undefined' ? allCargoData : []).find(x => x.id == b.dataset.st); if (!c) return;
    if (c.status === 'completed' && !confirm('Сделка уже завершена. Вернуть статус «На загрузке»?')) return;
    const next = NEXT[c.status] || 'loaded';
    b.disabled = true;
    try {
      // Отправляем полную запись (старый сервер сохраняет всё как есть), а новый сервер по _only меняет только статус
      await updateCargo(c.id, Object.assign({}, c, { status: next, _only: 'status' }));
      await refreshData();
    } catch (err) { alert('Не удалось сменить статус: ' + err.message); b.disabled = false; }
  });
})();

window.openPayMenu = openPayMenu;
