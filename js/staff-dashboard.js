const API_URL = 'https://gl-api.gltransam.workers.dev';
const ADMIN_USER = 'TigranMetspagyan';
const SESSION_MAX_AGE_MS = 12 * 60 * 60 * 1000;

const user = localStorage.getItem('gl_staff_user');
const loginTime = parseInt(localStorage.getItem('gl_staff_login_time') || '0', 10);
const sessionValid = !!user && !!loginTime && (Date.now() - loginTime) <= SESSION_MAX_AGE_MS;

if (!sessionValid) {
  localStorage.removeItem('gl_staff_user');
  localStorage.removeItem('gl_staff_login_time');
  localStorage.removeItem('gl_staff_token');
  window.location.href = 'staff.html';
} else if (user !== ADMIN_USER) {
  window.location.href = 'staff-cargo.html';
} else {
  init();
}

function api(path, method = 'GET', body = null) {
  const opts = { method, headers: { 'Content-Type': 'application/json' } };
  const token = localStorage.getItem('gl_staff_token');
  if (token) opts.headers['Authorization'] = 'Bearer ' + token;
  if (body) opts.body = JSON.stringify(body);
  return fetch(API_URL + path, opts).then(r => {
    if (!r.ok) throw new Error(r.status);
    return r.json();
  });
}

function doLogout() {
  localStorage.removeItem('gl_staff_user');
  localStorage.removeItem('gl_staff_login_time');
  localStorage.removeItem('gl_staff_token');
  window.location.href = 'staff.html';
}

function togglePwd(id) {
  const inp = document.getElementById(id);
  inp.type = inp.type === 'password' ? 'text' : 'password';
}

let usersList = [], exchangeRates = null, bankBalances = {};

async function fetchBankBalances() {
  try {
    const data = await api('/api/bank-balances');
    bankBalances = {};
    data.forEach(item => { bankBalances[item.currency] = item.balance; });
    if (!bankBalances.overdraft_AMD) bankBalances.overdraft_AMD = 0;
    renderBankAccounts();
  } catch (e) { console.error('Банковские счета не загружены', e); }
}

async function updateBankBalance(currency, balance) {
  try {
    await api('/api/bank-balances', 'PUT', { currency, balance });
    bankBalances[currency] = balance;
    renderBankAccounts();
    loadData();
  } catch (e) { alert('Ошибка сохранения баланса'); }
}

function formatCurrency(amount, currency) {
  const symbols = { USD: '$', EUR: '€', AMD: '֏', RUB: '₽' };
  return (symbols[currency] || currency) + Number(amount).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function renderBankAccounts() {
  const accounts = [
    { currency: 'USD', flag: '🇺🇸', label: 'Доллар США' },
    { currency: 'EUR', flag: '🇪🇺', label: 'Евро' },
    { currency: 'AMD', flag: '🇦🇲', label: 'Армянский драм' },
    { currency: 'RUB', flag: '🇷🇺', label: 'Российский рубль' }
  ];
  document.getElementById('bankAccounts').innerHTML = accounts.map(acc => {
    const balance = bankBalances[acc.currency] || 0;
    let displayBalance = balance, extraHtml = '';
    if (acc.currency === 'AMD') {
      const overdraft = bankBalances.overdraft_AMD || 0;
      displayBalance = balance - overdraft;
      extraHtml = `<div class="bank-sub">Баланс: ${formatCurrency(balance,'AMD')}<br>Овердрафт: ${formatCurrency(overdraft,'AMD')}</div>
        <input type="number" id="overdraftInput_AMD" placeholder="Овердрафт" value="${overdraft}">
        <span class="overdraft-label">Овердрафт (займ)</span>
        <button class="btn-save-balance" data-action="overdraft">💾 Обновить овердрафт</button>`;
    }
    const cardClass = displayBalance < 0 ? ' bank-card-negative' : '';
    return `<div class="bank-row${cardClass ? ' neg' : ''}">
      <div class="bank-line"><span class="bank-currency">${acc.currency}${acc.currency === 'AMD' ? ' <small>доступно</small>' : ''}</span>
        <span class="bank-balance">${formatCurrency(displayBalance, acc.currency)}</span>
        <button type="button" class="bank-edit-btn" aria-expanded="false">Изменить</button></div>
      <div class="bank-edit" hidden>
        <input type="number" id="bankInput_${acc.currency}" placeholder="Баланс" value="${balance}" aria-label="Баланс ${acc.currency}">
        <button class="btn-save-balance" data-currency="${acc.currency}">Сохранить</button>
        ${extraHtml}
      </div>
    </div>`;
  }).join('');

  // Attach listeners after render (dynamic buttons)
  document.querySelectorAll('.btn-save-balance[data-currency]').forEach(btn => {
    btn.addEventListener('click', () => {
      const cur = btn.dataset.currency;
      const val = parseFloat(document.getElementById('bankInput_' + cur).value) || 0;
      updateBankBalance(cur, val);
    });
  });
  document.querySelectorAll('.btn-save-balance[data-action="overdraft"]').forEach(btn => {
    btn.addEventListener('click', () => {
      const val = parseFloat(document.getElementById('overdraftInput_AMD').value) || 0;
      updateBankBalance('overdraft_AMD', val);
    });
  });
}

async function fetchExchangeRates() {
  try {
    const data = await api('/api/rates');
    exchangeRates = data;
    document.getElementById('manualRateUSD').value = data.AMD;
    document.getElementById('manualRateEUR').value = data.EUR;
    document.getElementById('manualRateRUB').value = data.RUB;
    updateRateDisplay();
  } catch (e) {
    exchangeRates = { USD: 1, AMD: 400, EUR: 440, RUB: 4.5 };
  }
}

async function saveManualRates() {
  const usd = parseFloat(document.getElementById('manualRateUSD').value);
  const eur = parseFloat(document.getElementById('manualRateEUR').value);
  const rub = parseFloat(document.getElementById('manualRateRUB').value);
  if (!usd || !eur || !rub) return alert('Заполните все курсы');
  try {
    await api('/api/rates', 'PUT', { currency: 'AMD', rate: usd });
    await api('/api/rates', 'PUT', { currency: 'EUR', rate: eur });
    await api('/api/rates', 'PUT', { currency: 'RUB', rate: rub });
    exchangeRates = { USD: 1, AMD: usd, EUR: eur, RUB: rub };
    updateRateDisplay();
    loadData();
    alert('Курсы сохранены!');
  } catch (e) { alert('Ошибка сохранения курсов'); }
}

async function autoFetchRates() {
  try {
    const data = await api('/api/rates/refresh');
    if (data.error) throw new Error(data.error);
    document.getElementById('manualRateUSD').value = data.AMD;
    document.getElementById('manualRateEUR').value = data.EUR;
    document.getElementById('manualRateRUB').value = data.RUB;
    // Сразу применяем — не нужно нажимать Сохранить
    exchangeRates = { USD: 1, AMD: data.AMD, EUR: data.EUR, RUB: data.RUB };
    updateRateDisplay();
    loadData();
    alert(`Курс ЦБ Армении обновлён (${data.source || 'cb.am'}):\n1 USD = ${data.AMD} AMD\n1 EUR = ${data.EUR} AMD\n1 RUB = ${data.RUB} AMD`);
  } catch (e) { alert('Не удалось загрузить курсы ЦБ Армении: ' + e.message); }
}

function updateRateDisplay() {
  if (!exchangeRates) return;
  const f2 = v => Number(v || 0).toLocaleString('ru', { minimumFractionDigits: 2, maximumFractionDigits: 3 });
  document.getElementById('rateUSD').textContent = f2(exchangeRates.AMD);
  document.getElementById('rateEUR').textContent = f2(exchangeRates.EUR);
  document.getElementById('rateRUB').textContent = f2(exchangeRates.RUB);
}

// Комиссия всех агентов сделки в долларах (первый агент + agents_extra)
function agentsUSD(c) {
  if (!('agent_commission' in c)) return parseFloat(c.agents_usd || 0);   // логисту — только итог
  const cur = c.agent_currency || c.carrier_currency || c.currency || 'USD';
  let extra = []; try { extra = JSON.parse(c.agents_extra || '[]') || []; } catch (e) {}
  return convertToUSD(parseFloat(c.agent_commission || 0), cur) + (Array.isArray(extra) ? extra : []).reduce((t, a) => t + convertToUSD(parseFloat(a.amount || 0), a.currency || cur), 0);
}
function convertToUSD(amount, currency) {
  if (!exchangeRates || !amount) return 0;
  if (currency === 'USD') return amount;
  const rate = exchangeRates[currency];
  if (!rate) return 0;
  if (currency === 'AMD') return amount / exchangeRates.AMD;
  return (amount * rate) / exchangeRates.AMD;
}
function usdToAMD(usd) { return usd * (exchangeRates?.AMD || 400); }
function esc(s) { return (s || '').replace(/</g, '&lt;'); }

async function loadUsers() {
  try {
    usersList = await api('/api/users');
    renderLogists();
  } catch (err) { console.error(err); }
}

function renderLogists() {
  document.getElementById('logistListTable').innerHTML = usersList.map((u, i) =>
    `<tr><td>${esc(u.username)}</td><td>${u.role === 'admin' ? '👑 Админ' : '👤 Логист'}</td>
    <td><span style="color:#8fa8ab">зашифрован</span> <button class="show-pwd pwd-change" data-idx="${i}">Сменить пароль</button></td>
    <td>${u.email ? esc((u.display_name ? u.display_name + ' · ' : '') + u.email) : '<span style="color:#8fa8ab">не задан</span>'}${u.sig_title ? '<br><small style="color:#8fa8ab">' + esc(u.sig_title) + '</small>' : ''} <button class="show-pwd set-mail" data-idx="${i}">Подпись</button></td>
    <td>${u.role !== 'admin' ? `<button class="btn-sm-del" data-name="${esc(u.username)}">Удалить</button>` : ''}</td></tr>`
  ).join('');

  document.querySelectorAll('.pwd-change').forEach(btn => {
    btn.addEventListener('click', () => changePwd(usersList[parseInt(btn.dataset.idx)]));
  });
  document.querySelectorAll('.set-mail').forEach(btn => {
    btn.addEventListener('click', () => openSigModal(usersList[parseInt(btn.dataset.idx)]));
  });
  document.querySelectorAll('.btn-sm-del').forEach(btn => {
    btn.addEventListener('click', () => deleteLogist(btn.dataset.name));
  });
}

let pwdCache = {};
// Пароли хранятся зашифрованными, их нельзя показать — только задать новый
async function changePwd(u) {
  const p1 = prompt('Новый пароль для ' + u.username + ' (не короче 6 символов):');
  if (p1 === null) return;
  if (p1.length < 6) return alert('Пароль должен быть не короче 6 символов');
  const p2 = prompt('Повторите новый пароль:');
  if (p2 === null) return;
  if (p1 !== p2) return alert('Пароли не совпадают');
  const r = await api('/api/users', 'POST', { username: u.username, password: p1, role: u.role });
  if (r && r.error) return alert(r.error);
  alert('Пароль для ' + u.username + ' изменён');
}

async function addLogist() {
  const name = document.getElementById('newLogistName').value.trim();
  const pass = document.getElementById('newLogistPass').value.trim();
  if (!name || !pass) return alert('Введите имя и пароль');
  try {
    await api('/api/users', 'POST', { username: name, password: pass, role: 'logist' });
    pwdCache[name] = pass;
    document.getElementById('newLogistName').value = '';
    document.getElementById('newLogistPass').value = '';
    await loadUsers();
    alert('Логист ' + name + ' добавлен!');
  } catch (err) { alert('Ошибка'); }
}

async function deleteLogist(name) {
  if (name === ADMIN_USER) return alert('Нельзя удалить админа');
  if (!confirm('Удалить ' + name + '?')) return;
  await api('/api/users/' + name, 'DELETE');
  delete pwdCache[name];
  await loadUsers();
}

async function loadData() {
  try {
    const dashStart = document.getElementById('dashStart')?.value || '';
    const dashEnd   = document.getElementById('dashEnd')?.value || '';

    const [cargoAll, contracts, tripsFinance] = await Promise.all([
      api('/api/cargo'),
      api('/api/contracts-history').catch(() => []),
      api('/api/trips/finance' + (dashStart ? '?start=' + dashStart + (dashEnd ? '&end=' + dashEnd : '') : '')).catch(() => ({})),
    ])

    // Фильтруем cargo по периоду
    const cargo = cargoAll.filter(c => {
      const d = c.load_date || c.unload_date || '';
      if (dashStart && d < dashStart) return false;
      if (dashEnd && d > dashEnd) return false;
      return true;
    });
;

    // История договоров
    const cTable = document.getElementById('contractsTable');
    if (cTable) {
      if (!contracts.length) {
        cTable.innerHTML = '<tr><td colspan="7" style="text-align:center;color:#aaa;padding:1rem">Нет договоров</td></tr>';
      } else {
        cTable.innerHTML = contracts.slice(0, 20).map(c => `<tr>
          <td style="font-weight:700;color:#1E7A80">${c.contract_number||'—'}</td>
          <td style="font-size:.75rem;color:#8fa8ab">${(c.created_at||'').substring(0,10)}</td>
          <td>${c.company||'—'}</td>
          <td>${c.signatory||'—'}</td>
          <td style="font-size:.75rem">${c.customer_email||'—'}</td>
          <td><span style="font-size:.65rem;padding:2px 7px;border-radius:5px;background:#E0F4F5;color:#1E7A80;font-weight:700">${c.contract_type==='carrier'?'Перевозчик':'Клиент'} · ${c.language||''}</span></td>
          <td>${c.pdf_key ? `<a href="https://gl-api.gltransam.workers.dev/api/contract-pdf/${c.pdf_key}" target="_blank" style="color:#1E7A80;font-weight:700;font-size:.75rem">📄 PDF</a>` : '—'}</td>
        </tr>`).join('');
      }
    }

    let totalProfitAMD = 0, waitingClientsAMD = 0, waitingCarriersAMD = 0, receivedAMD = 0, paidAMD = 0;
    cargo.forEach(c => {
      const clientCur = c.client_currency || c.currency || 'USD';
      const carrierCur = c.carrier_currency || c.currency || 'USD';
      const clientUSD = convertToUSD(parseFloat(c.client_price || 0), clientCur);
      const carrierUSD = convertToUSD(parseFloat(c.carrier_price || 0), carrierCur);
      const agentUSD = agentsUSD(c);   // комиссия агентов
      const profitAMD = usdToAMD(clientUSD - carrierUSD - agentUSD);
      totalProfitAMD += profitAMD;
      // частичная оплата: внесённая часть — получено/оплачено, остаток — ждём/должны
      const gotUSD = c.client_paid ? clientUSD : Math.min(clientUSD, convertToUSD(parseFloat(c.client_paid_amount || 0), clientCur));
      const sentUSD = c.carrier_paid ? carrierUSD : Math.min(carrierUSD, convertToUSD(parseFloat(c.carrier_paid_amount || 0), carrierCur));
      receivedAMD += usdToAMD(gotUSD); waitingClientsAMD += usdToAMD(clientUSD - gotUSD);
      paidAMD += usdToAMD(sentUSD); waitingCarriersAMD += usdToAMD(carrierUSD - sentUSD);
    });

    const cashGapAMD = paidAMD - receivedAMD;
    const amdRate = exchangeRates?.AMD || 400;
    const rubRate = exchangeRates?.RUB || 4.5;
    const eurRate = exchangeRates?.EUR || 440;
    const bankAMD = (bankBalances.USD || 0) * amdRate + (bankBalances.EUR || 0) * eurRate + (bankBalances.RUB || 0) * rubRate + (bankBalances.AMD || 0) - (bankBalances.overdraft_AMD || 0);
    const netBalanceAMD = bankAMD + receivedAMD - paidAMD;

    const tripRevAMD = Math.round(tripsFinance.total_revenue_amd || 0);
    const tripExpAMD = Math.round((tripsFinance.total_expenses_amd || 0) + (tripsFinance.total_advance_amd || 0) + (tripsFinance.total_salary_amd || 0));
    const tripProfitAMD = tripRevAMD - tripExpAMD;
    const A = n => '֏' + Math.round(n).toLocaleString('ru');
    const kpi = (lbl, val, sub, cls) => `<div class="stat-card ${cls || ''}"><div class="lbl">${lbl}</div><div class="num">${val}</div><div class="sub">${sub}</div></div>`;
    const nDeals = cargo.length;
    const dealsWord = nDeals % 10 === 1 && nDeals % 100 !== 11 ? 'сделка' : nDeals % 10 >= 2 && nDeals % 10 <= 4 && (nDeals % 100 < 10 || nDeals % 100 >= 20) ? 'сделки' : 'сделок';
    document.getElementById('statsRowTop').innerHTML =
      kpi('Прибыль', A(totalProfitAMD), nDeals + ' ' + dealsWord + ' за период', totalProfitAMD < 0 ? 'neg' : '')
      + kpi('Получено от клиентов', A(receivedAMD), 'Ждём ещё ' + A(waitingClientsAMD))
      + kpi('Оплачено перевозчикам', A(paidAMD), 'Должны ещё ' + A(waitingCarriersAMD))
      + (cashGapAMD > 0
          ? kpi('Кассовый разрыв', A(cashGapAMD), 'На счетах ' + A(bankAMD), 'neg')
          : kpi('Свободные средства', A(-cashGapAMD), 'На счетах ' + A(bankAMD)));
    document.getElementById('statsRowBottom').innerHTML = `<div class="dash-line">
      <span>Рейсы за период: доход <b>${A(tripRevAMD)}</b> · расходы <b>${A(tripExpAMD)}</b> · прибыль <b class="${tripProfitAMD < 0 ? 'neg' : 'pos'}">${A(tripProfitAMD)}</b></span>
      <span>Чистый баланс <b class="${netBalanceAMD < 0 ? 'neg' : ''}">${A(netBalanceAMD)}</b></span></div>`;

    renderFinanceSummary(Math.round(receivedAMD), Math.round(paidAMD), Math.round(totalProfitAMD), Math.round(waitingClientsAMD), Math.round(waitingCarriersAMD));

    const lm = {};
    cargo.forEach(c => {
      const l = c.logist || '—';
      if (!lm[l]) lm[l] = { count: 0, turnoverAMD: 0, profitAMD: 0 };
      lm[l].count++;
      const cU = convertToUSD(parseFloat(c.client_price || 0), c.client_currency || c.currency || 'USD');
      const rU = convertToUSD(parseFloat(c.carrier_price || 0), c.carrier_currency || c.currency || 'USD');
      lm[l].turnoverAMD += usdToAMD(cU);
      const aU = agentsUSD(c);
      lm[l].profitAMD += usdToAMD(cU - rU - aU);
    });
    document.getElementById('logistTable').innerHTML = Object.entries(lm)
      .sort((a, b) => b[1].profitAMD - a[1].profitAMD)
      .map(([n, d]) => `<tr><td>${esc(n)}</td><td>${d.count}</td><td>֏${Math.round(d.turnoverAMD).toLocaleString()}</td><td class="profit-positive">֏${Math.round(d.profitAMD).toLocaleString()}</td></tr>`).join('');

    const sl = { loading:'На загрузке', onroad:'В пути', loaded:'Загружен', completed:'Завершён' };
    const sc = { loading:'status-loading', onroad:'status-onroad', loaded:'status-loaded', completed:'status-completed' };
    const sym = c => c === 'EUR' ? '€' : c === 'USD' ? '$' : c === 'RUB' ? '₽' : '֏';
    const fd = d => { const m = String(d || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? m[3] + '.' + m[2] + '.' + m[1] : (d || '—'); };
    const place = (city, country) => [city, country].filter(Boolean).join(', ') || '—';
    document.getElementById('recentTable').innerHTML = cargo.slice(0, 8).map(c => {
      const ref = c.unload_date || c.load_date;
      const overdue = !c.client_paid && ref && (Date.now() - new Date(ref).getTime()) > 30 * 86400000;
      const pay = c.client_paid ? '<span class="pill ok">Получено</span>' : overdue ? '<span class="pill bad">Просрочено</span>' : '<span class="pill wait">Ожидает</span>';
      return `<tr><td class="strong">${esc(c.client_name || '—')}</td>
        <td>${esc(place(c.city_load, c.country_load))} → ${esc(place(c.city_unload, c.country_unload))}</td>
        <td class="muted nowrap">${fd(c.load_date)}</td>
        <td class="r strong nowrap">${sym(c.client_currency || c.currency || 'USD')}${Math.round(parseFloat(c.client_price || 0)).toLocaleString('ru')}</td>
        <td class="r">${pay}</td></tr>`;
    }).join('') || '<tr><td colspan="5" class="muted" style="padding:16px">За этот период сделок нет</td></tr>';
  } catch (err) { document.getElementById('statsRowTop').innerHTML = '<p>Ошибка загрузки данных</p>'; }
}

function renderFinanceSummary(received, paid, profit, waitingClients, waitingCarriers) {
  const total = received + paid;
  const pct = total > 0 ? Math.round((received / total) * 100) : 50;
  const el = document.getElementById('financeSummary');
  if (!el) return;
  el.innerHTML = `
    <h4>Финансовый срез <span style="font-weight:400;color:#8fa8ab">Получено vs Оплачено</span></h4>
    <div class="fin-bar"><div class="fin-bar-get" style="width:${pct}%">✅ ${pct}%</div><div class="fin-bar-pay" style="width:${100-pct}%">📤 ${100-pct}%</div></div>
    <div class="fin-row"><span><b style="color:#1B7A3E">֏${received.toLocaleString('ru')}</b> получено</span><span style="color:#1E7A80;font-weight:700">Прибыль: <b>֏${profit.toLocaleString('ru')}</b></span><span><b style="color:#BF360C">֏${paid.toLocaleString('ru')}</b> оплачено</span></div>
    <div class="fin-extra"><span>🕐 Ждём: <b style="color:#1565C0">֏${waitingClients.toLocaleString('ru')}</b></span><span>📋 Должны: <b style="color:#7B1FA2">֏${waitingCarriers.toLocaleString('ru')}</b></span></div>`;
}

function init() {
  document.getElementById('logoutBtn').addEventListener('click', doLogout);
  document.getElementById('saveRatesBtn').addEventListener('click', saveManualRates);
  document.getElementById('autoRatesBtn').addEventListener('click', autoFetchRates);
  document.getElementById('addLogistBtn').addEventListener('click', addLogist);
  document.getElementById('togglePwdBtn').addEventListener('click', () => togglePwd('newLogistPass'));

  fetchExchangeRates().then(() => {
    fetchBankBalances().then(() => {
      updateRateDisplay();
      loadUsers();
      loadData();
    });
  });
}

// Фильтр дат на дашборде
document.addEventListener('DOMContentLoaded', function() {
  // Устанавливаем текущий месяц по умолчанию
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const firstDay = y + '-' + m + '-01';
  const lastDay = new Date(y, now.getMonth() + 1, 0).toISOString().slice(0, 10);
  const startEl = document.getElementById('dashStart');
  const endEl = document.getElementById('dashEnd');
  if (startEl) startEl.value = firstDay;
  if (endEl) endEl.value = lastDay;

  const applyBtn = document.getElementById('dashApplyBtn');
  const resetBtn = document.getElementById('dashResetBtn');
  if (applyBtn) applyBtn.addEventListener('click', () => loadData());
  if (resetBtn) resetBtn.addEventListener('click', () => {
    if (startEl) startEl.value = firstDay;
    if (endEl) endEl.value = lastDay;
    loadData();
  });
  ['dashStart','dashEnd'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('change', () => loadData());
  });
});

// ── Окно подписи логиста ──
function openSigModal(u) {
  let m = document.getElementById('sigModal');
  if (!m) {
    m = document.createElement('div');
    m.id = 'sigModal';
    m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true');
    m.style.cssText = 'position:fixed;inset:0;background:rgba(16,38,42,.45);z-index:1000;display:flex;align-items:flex-start;justify-content:center;padding:40px 12px;overflow:auto';
    m.innerHTML = `<div style="background:#fff;border-radius:10px;max-width:520px;width:100%;padding:20px;font-family:inherit">
      <h3 style="margin:0 0 4px;font-size:18px" id="sigTitle"></h3>
      <div style="font-size:13px;color:#5B6670;margin-bottom:14px">Эти данные попадут в подпись писем, которые логист отправляет перевозчикам.</div>
      <label style="display:block;font-size:12px;font-weight:600;color:#5B6670;margin-bottom:4px" for="sgName">Имя и фамилия</label>
      <input id="sgName" style="width:100%;margin-bottom:10px" placeholder="Армен Петросян">
      <label style="display:block;font-size:12px;font-weight:600;color:#5B6670;margin-bottom:4px" for="sgTitle">Должность</label>
      <input id="sgTitle" style="width:100%;margin-bottom:10px" placeholder="Logistics Manager, GL Logistics LLC">
      <label style="display:block;font-size:12px;font-weight:600;color:#5B6670;margin-bottom:4px" for="sgPhones">Телефоны (через запятую)</label>
      <input id="sgPhones" style="width:100%;margin-bottom:10px" placeholder="+37493661454, +37496664454">
      <label style="display:block;font-size:12px;font-weight:600;color:#5B6670;margin-bottom:4px" for="sgEmail">Рабочий email</label>
      <input id="sgEmail" type="email" style="width:100%;margin-bottom:12px" placeholder="armen@gllogistics.org">
      <label style="display:block;font-size:12px;font-weight:600;color:#5B6670;margin-bottom:4px">Номер WhatsApp для автоматических запросов (должен быть подключён в YCloud)</label>
      <input id="sgWa" type="tel" style="width:100%;margin-bottom:12px" placeholder="+374 93 000000">
      <div style="font-size:12px;font-weight:600;color:#5B6670;margin-bottom:6px">Так подпись будет выглядеть в письме</div>
      <div id="sgPreview" style="border:1px solid #E4E7EA;border-radius:8px;padding:10px 12px;margin-bottom:14px;background:#fff;overflow-x:auto"></div>
      <div style="display:flex;gap:8px;justify-content:flex-end">
        <button type="button" class="btn-sm" id="sgTest" style="background:#fff;color:#14202B;border:1px solid #D5DADF;margin-right:auto">Отправить тест себе</button>
        <button type="button" class="btn-sm" id="sgCancel" style="background:#fff;color:#14202B;border:1px solid #D5DADF">Отмена</button>
        <button type="button" class="btn-sm" id="sgSave">Сохранить</button>
      </div></div>`;
    document.body.appendChild(m);
    m.addEventListener('click', e => { if (e.target === m) m.style.display = 'none'; });
    document.getElementById('sgCancel').addEventListener('click', () => { m.style.display = 'none'; });
    ['sgName', 'sgTitle', 'sgPhones', 'sgEmail'].forEach(id => document.getElementById(id).addEventListener('input', sigPreview));
    document.getElementById('sgTest').addEventListener('click', async () => {
      if (m.dataset.user !== localStorage.getItem('gl_staff_user')) return alert('Тест можно отправить только себе. Откройте свою подпись.');
      document.getElementById('sgSave').click();
      await new Promise(r => setTimeout(r, 800));
      const r = await api('/api/signature-test', 'POST', {});
      alert(r && r.sent ? 'Тестовое письмо отправлено на ' + r.sent : 'Не отправлено: ' + ((r && r.error) || 'ошибка'));
    });
    document.getElementById('sgSave').addEventListener('click', async () => {
      const uname = m.dataset.user;
      const r = await api('/api/users/' + encodeURIComponent(uname) + '/email', 'PUT', {
        display_name: document.getElementById('sgName').value.trim(),
        sig_title: document.getElementById('sgTitle').value.trim(),
        sig_phones: document.getElementById('sgPhones').value.trim(),
        email: document.getElementById('sgEmail').value.trim(),
        wa_number: document.getElementById('sgWa').value.trim()
      });
      if (r && r.error) return alert(r.error);
      m.style.display = 'none';
      await loadUsers();
    });
  }
  m.dataset.user = u.username;
  document.getElementById('sigTitle').textContent = 'Подпись: ' + u.username;
  document.getElementById('sgName').value = u.display_name || '';
  document.getElementById('sgTitle').value = u.sig_title || '';
  document.getElementById('sgPhones').value = u.sig_phones || '';
  document.getElementById('sgEmail').value = u.email || '';
  document.getElementById('sgWa').value = u.wa_number || '';
  document.getElementById('sgTest').style.display = u.username === localStorage.getItem('gl_staff_user') ? '' : 'none';
  sigPreview();
  m.style.display = 'flex';
  document.getElementById('sgName').focus();
}

function glEmailSignature(me) {
  const e = s => String(s || '').replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const office = !me.email || String(me.email).toLowerCase() === 'info@gllogistics.org';
  const name = me.display_name || (office ? 'GLL Team' : me.username) || 'GLL Team';
  const title = me.sig_title || (office ? 'HQ, GL Logistics LLC' : 'GL Logistics LLC');
  const phones = String(me.sig_phones || '+37493661454, +37496664454').split(/[,;]+/).map(x => x.trim()).filter(Boolean).slice(0, 3);
  const mail = me.email || 'info@gllogistics.org';
  const wa = (phones[0] || '').replace(/\D/g, '');
  const a = 'color:#222222;text-decoration:underline';
  const html = `<br><div style="color:#888">--</div>
<table cellpadding="0" cellspacing="0" border="0" style="font-family:Arial,Helvetica,sans-serif;font-size:12px;color:#555555;margin-top:8px">
<tr>
<td style="vertical-align:top;padding:4px 12px 4px 0;text-align:center;width:70px">
<img src="https://gllogistics.org/images/gl_logo_email.png" width="44" alt="GL Logistics" style="display:block;margin:0 auto 4px;border:0">
<div style="font-size:9px;font-weight:bold;color:#222222">GL Logistics</div>
<div style="font-size:6px;color:#888888">Your supply chain partner everywhere.</div>
</td>
<td style="vertical-align:top;border-left:1px solid #cccccc;padding:2px 0 2px 16px">
<div style="font-size:16px;font-weight:bold;color:#555555">${e(name)}</div>
<div style="font-size:13px;font-weight:bold;color:#555555;margin-bottom:10px">${e(title)}</div>
<div style="margin-bottom:8px"><a href="https://www.gllogistics.org" style="color:#1a0dab">www.gllogistics.org</a></div>
<div style="margin-bottom:8px">${phones.map(p => `<a href="tel:${e(p.replace(/[^\d+]/g, ''))}" style="${a}">${e(p)}</a>`).join(' &nbsp;|&nbsp; ')} &nbsp;|&nbsp; <a href="mailto:${e(mail)}" style="${a}">${e(mail)}</a></div>
<div style="margin-bottom:8px"><span style="text-decoration:underline;color:#222222">Sevan ST 86/2</span></div>
${wa ? `<div><a href="https://wa.me/${wa}" style="color:#1B6B3F;font-weight:bold;text-decoration:none">WhatsApp</a></div>` : ''}
</td>
</tr>
</table>`;
  const text = `\n--\n${name}\n${title}\nwww.gllogistics.org\n${phones.join(' | ')} | ${mail}\nSevan ST 86/2`;
  return { html, text };
}

function sigPreview() {
  const v = id => document.getElementById(id).value.trim();
  document.getElementById('sgPreview').innerHTML = glEmailSignature({ username: document.getElementById('sigModal').dataset.user,
    display_name: v('sgName'), sig_title: v('sgTitle'), sig_phones: v('sgPhones'), email: v('sgEmail') }).html;
}

// Подпись периода в заголовке Главной
(function () {
  const months = ['январь','февраль','март','апрель','май','июнь','июль','август','сентябрь','октябрь','ноябрь','декабрь'];
  function label() {
    const el = document.getElementById('dashPeriodLabel'); if (!el) return;
    const s = document.getElementById('dashStart')?.value, e = document.getElementById('dashEnd')?.value;
    if (!s || !e) { el.textContent = 'Сводка за всё время'; return; }
    const ds = new Date(s), de = new Date(e);
    const whole = ds.getDate() === 1 && ds.getMonth() === de.getMonth() && ds.getFullYear() === de.getFullYear() && new Date(de.getFullYear(), de.getMonth() + 1, 0).getDate() === de.getDate();
    el.textContent = whole ? 'Сводка за ' + months[ds.getMonth()] + ' ' + ds.getFullYear()
      : 'Сводка с ' + ds.toLocaleDateString('ru') + ' по ' + de.toLocaleDateString('ru');
  }
  document.addEventListener('DOMContentLoaded', () => {
    setTimeout(label, 50);
    ['dashStart', 'dashEnd'].forEach(id => document.getElementById(id)?.addEventListener('change', label));
    ['dashApplyBtn', 'dashResetBtn'].forEach(id => document.getElementById(id)?.addEventListener('click', () => setTimeout(label, 30)));
  });
})();

// Счета: показать / скрыть правку
document.addEventListener('click', e => {
  const b = e.target.closest('.bank-edit-btn'); if (!b) return;
  const box = b.closest('.bank-row').querySelector('.bank-edit');
  box.hidden = !box.hidden; b.setAttribute('aria-expanded', String(!box.hidden)); b.textContent = box.hidden ? 'Изменить' : 'Скрыть';
});
