'use strict';

(() => {
  const APP_ID = 'fx-pocket-cheat';
  const LANG_KEY = APP_ID + '.language';
  const STATE_KEY = APP_ID + '.state.v1';
  const MAX_CARDS = 20;
  const MAX_PINS = 12;
  const ZERO_DECIMAL = new Set(['JPY', 'KRW', 'VND', 'IDR', 'TWD', 'HUF', 'CLP', 'ISK']);
  const RELEASE_LABEL = (typeof RELEASE === 'string' ? RELEASE : 'v001') + ' · Beta';

  const PRESETS = [
    { from: 'JPY', to: 'TWD', rate: 0.215, fee: 1.5, cb: 0, label: 'JPY → TWD' },
    { from: 'KRW', to: 'TWD', rate: 0.0235, fee: 1.5, cb: 0, label: 'KRW → TWD' },
    { from: 'USD', to: 'TWD', rate: 32.5, fee: 1.5, cb: 0, label: 'USD → TWD' },
    { from: 'EUR', to: 'TWD', rate: 35.2, fee: 1.5, cb: 0, label: 'EUR → TWD' },
    { from: 'THB', to: 'TWD', rate: 0.94, fee: 1.5, cb: 0, label: 'THB → TWD' },
    { from: 'EUR', to: 'USD', rate: 1.08, fee: 3.0, cb: 0, label: 'EUR → USD' },
    { from: 'JPY', to: 'USD', rate: 0.0066, fee: 3.0, cb: 0, label: 'JPY → USD' },
    { from: 'USD', to: 'JPY', rate: 151.5, fee: 2.2, cb: 0, label: 'USD → JPY' },
    { from: 'JPY', to: 'KRW', rate: 9.15, fee: 1.5, cb: 0, label: 'JPY → KRW' }
  ];

  const el = id => document.getElementById(id);
  const dialog = document.querySelector('dialog');
  const languageSelect = el('language');
  const toastEl = el('toast');
  let toastTimer = 0;

  function showToast(message, durationMs = 1900) {
    if (!toastEl) return;
    clearTimeout(toastTimer);
    toastEl.textContent = String(message ?? '');
    if (typeof toastEl.showPopover === 'function') {
      try { if (toastEl.matches(':popover-open')) toastEl.hidePopover(); } catch {}
      try { toastEl.showPopover(); } catch {}
    }
    toastEl.classList.add('show');
    toastTimer = setTimeout(() => {
      toastEl.classList.remove('show');
      if (typeof toastEl.hidePopover === 'function') {
        try { if (toastEl.matches(':popover-open')) toastEl.hidePopover(); } catch {}
      }
    }, durationMs);
  }

  let langChoice = matchLanguage(new URLSearchParams(location.search).get('lang'));
  try { langChoice ||= matchLanguage(localStorage.getItem(LANG_KEY)); } catch {}

  function currentLang() {
    return langChoice || detectLanguage(navigator.languages, navigator.language);
  }
  function t(key, vars) {
    const dict = messages[currentLang()] || messages.en;
    let str = dict[key] ?? messages.en[key] ?? key;
    if (vars) {
      for (const [k, v] of Object.entries(vars)) {
        str = str.replaceAll('{' + k + '}', String(v));
      }
    }
    return str;
  }

  // Safe currency / number helpers
  const cleanCode = (raw, fallback) => {
    const c = String(raw ?? '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 3);
    return c.length === 3 ? c : fallback;
  };
  const clampNum = (val, min, max, fallback) => {
    const n = Number(val);
    return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
  };
  const makeId = () => 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const nowStamp = () => {
    const d = new Date();
    const pad = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  };

  // Strict expression parser supporting +, - and decimals without eval/Function.
  function parseAmountExpr(raw) {
    const cleaned = String(raw ?? '').replaceAll(',', '').replaceAll('，', '').replace(/\s+/g, '');
    if (!cleaned) return null;
    if (!/^[+-]?\d*(?:\.\d*)?(?:[+-]\d*(?:\.\d*)?)*$/.test(cleaned)) return NaN;
    const tokens = cleaned.match(/[+-]?(?:\d+\.?\d*|\.\d+)/g);
    if (!tokens || tokens.join('') !== cleaned) return NaN;
    let total = 0;
    for (const tok of tokens) {
      const n = Number(tok);
      if (!Number.isFinite(n)) return NaN;
      total += n;
    }
    return total >= 0 && Number.isFinite(total) ? total : NaN;
  }

  function formatMoney(value, code, maxForceDecimals) {
    if (!Number.isFinite(value)) return '—';
    const isZero = ZERO_DECIMAL.has(code);
    let decimals = maxForceDecimals;
    if (decimals === undefined) {
      if (isZero) decimals = Math.abs(value) >= 10 ? 0 : 1;
      else if (Math.abs(value) >= 1000) decimals = 0;
      else if (Math.abs(value) >= 10) decimals = 2;
      else decimals = 2;
    }
    return value.toLocaleString('en-US', {
      minimumFractionDigits: isZero && Math.abs(value) >= 10 ? 0 : (decimals === 2 && !isZero && Math.abs(value) < 1000 ? 2 : 0),
      maximumFractionDigits: decimals
    });
  }

  function formatRate(value) {
    if (!Number.isFinite(value) || value <= 0) return '';
    if (value >= 100) return value.toFixed(2).replace(/\.?0+$/, '');
    if (value >= 1) return value.toFixed(4).replace(/\.?0+$/, '');
    if (value >= 0.01) return value.toFixed(5).replace(/\.?0+$/, '');
    return value.toFixed(6).replace(/\.?0+$/, '');
  }

  // Generate intuitive price steps tailored to the currency magnitude
  function buildDefaultSteps(unitValueInHome, code) {
    if (['JPY', 'KRW'].includes(code)) {
      return [100, 300, 500, 1000, 1500, 2000, 3000, 5000, 8000, 10000, 15000, 20000, 30000, 50000];
    }
    if (['VND', 'IDR'].includes(code)) {
      return [10000, 20000, 50000, 100000, 150000, 200000, 300000, 500000, 1000000, 2000000, 5000000];
    }
    if (['TWD', 'THB', 'HKD', 'CNY', 'PHP', 'MYR'].includes(code)) {
      return [50, 100, 200, 300, 500, 800, 1000, 1500, 2000, 3000, 5000, 10000, 20000];
    }
    if (unitValueInHome > 0 && unitValueInHome < 0.05) {
      return [100, 200, 500, 1000, 2000, 5000, 10000, 20000, 50000];
    }
    return [1, 2, 5, 10, 15, 20, 30, 50, 75, 100, 150, 200, 300, 500, 1000];
  }

  function defaultCardForLocale() {
    const lang = currentLang();
    if (lang === 'zh-TW' || lang === 'zh-CN') {
      return {
        id: 'card-default-jp',
        name: t('defaultCardName'),
        from: 'JPY',
        to: 'TWD',
        rate: 0.215,
        fee: 1.5,
        cb: 0,
        locked: true,
        updated: nowStamp(),
        pins: []
      };
    }
    if (lang === 'ja') {
      return {
        id: 'card-default-us',
        name: t('defaultCardName'),
        from: 'USD',
        to: 'JPY',
        rate: 151.5,
        fee: 2.2,
        cb: 0,
        locked: true,
        updated: nowStamp(),
        pins: []
      };
    }
    if (lang === 'ko') {
      return {
        id: 'card-default-jp',
        name: t('defaultCardName'),
        from: 'JPY',
        to: 'KRW',
        rate: 9.15,
        fee: 1.5,
        cb: 0,
        locked: true,
        updated: nowStamp(),
        pins: []
      };
    }
    return {
      id: 'card-default-eu',
      name: t('defaultCardName'),
      from: 'EUR',
      to: 'USD',
      rate: 1.08,
      fee: 3.0,
      cb: 0,
      locked: true,
      updated: nowStamp(),
      pins: []
    };
  }

  function sanitizeCard(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    const from = cleanCode(raw.from, '');
    const to = cleanCode(raw.to, '');
    const rate = Number(raw.rate);
    if (!from || !to || !Number.isFinite(rate) || rate <= 0 || rate > 1e7) return null;
    const pins = Array.isArray(raw.pins)
      ? [...new Set(raw.pins.map(Number).filter(n => Number.isFinite(n) && n > 0 && n <= 1e9))].slice(0, MAX_PINS)
      : [];
    return {
      id: typeof raw.id === 'string' && /^[\w-]{1,40}$/.test(raw.id) ? raw.id : makeId(),
      name: String(raw.name ?? `${from} → ${to}`).trim().slice(0, 28) || `${from} → ${to}`,
      from,
      to,
      rate,
      fee: clampNum(raw.fee, 0, 20, 1.5),
      cb: clampNum(raw.cb, 0, 20, 0),
      locked: raw.locked !== false,
      updated: typeof raw.updated === 'string' ? raw.updated.slice(0, 24) : nowStamp(),
      pins
    };
  }

  function sanitizeState(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    if (!Array.isArray(raw.cards)) return null;
    const cards = raw.cards.map(sanitizeCard).filter(Boolean).slice(0, MAX_CARDS);
    if (!cards.length) return null;
    const activeId = cards.some(c => c.id === raw.activeId) ? raw.activeId : cards[0].id;
    return {
      cards,
      activeId,
      rateInverted: raw.rateInverted === true,
      calcDir: raw.calcDir === 'to' ? 'to' : 'from',
      taxPct: [0, 8, 10].includes(Number(raw.taxPct)) ? Number(raw.taxPct) : 0,
      mobileSheet: raw.mobileSheet === 'home' ? 'home' : 'foreign'
    };
  }

  function initialState() {
    let loaded = null;
    try {
      const text = localStorage.getItem(STATE_KEY);
      if (text) loaded = sanitizeState(JSON.parse(text));
    } catch { loaded = null; }
    if (!loaded) {
      const first = defaultCardForLocale();
      const second = first.from === 'USD'
        ? { id: 'card-sample-2', name: 'EUR → USD', from: 'EUR', to: 'USD', rate: 1.08, fee: 3.0, cb: 0, locked: true, updated: nowStamp(), pins: [] }
        : { id: 'card-sample-2', name: 'USD → ' + first.to, from: 'USD', to: first.to, rate: first.to === 'TWD' ? 32.5 : (first.to === 'KRW' ? 1380 : 151.5), fee: 1.5, cb: 2.0, locked: true, updated: nowStamp(), pins: [] };
      loaded = {
        cards: [first, second],
        activeId: first.id,
        rateInverted: false,
        calcDir: 'from',
        taxPct: 0,
        mobileSheet: 'foreign'
      };
    }
    return loaded;
  }

  let state = initialState();
  let editDirty = false;
  let sharedNoticePending = false;
  let deleteArmTimer = 0;
  let deleteArmed = false;

  function disarmDelete() {
    clearTimeout(deleteArmTimer);
    deleteArmed = false;
    const label = el('deleteCard')?.querySelector('span');
    if (label) label.textContent = t('delete');
  }

  // Guard hook for manual SW updates
  window.__fxBusy = () => editDirty || Boolean(dialog?.open);

  function activeCard() {
    return state.cards.find(c => c.id === state.activeId) || state.cards[0];
  }

  function saveState() {
    try {
      localStorage.setItem(STATE_KEY, JSON.stringify(state));
    } catch {}
  }

  // Handle shareable URL parameters cleanly (non-sensitive only)
  function ingestShareParams() {
    const params = new URLSearchParams(location.search);
    const from = cleanCode(params.get('from'), '');
    const to = cleanCode(params.get('to'), '');
    const rate = Number(params.get('rate'));
    if (!from || !to || !Number.isFinite(rate) || rate <= 0 || rate > 1e7) return;
    const fee = clampNum(params.get('fee'), 0, 20, 1.5);
    const cb = clampNum(params.get('cb'), 0, 20, 0);
    const rawName = (params.get('name') || `${from} → ${to}`).trim().slice(0, 28);
    const existing = state.cards.find(c => c.from === from && c.to === to && Math.abs(c.rate - rate) < 1e-9 && c.fee === fee && c.cb === cb);
    if (existing) {
      state.activeId = existing.id;
    } else if (state.cards.length < MAX_CARDS) {
      const card = { id: makeId(), name: rawName || `${from} → ${to}`, from, to, rate, fee, cb, locked: true, updated: nowStamp(), pins: [] };
      state.cards.unshift(card);
      state.activeId = card.id;
      saveState();
    }
    sharedNoticePending = true;
  }
  ingestShareParams();

  // Populate language dropdown
  languageSelect.add(new Option('', 'auto'));
  for (const [code, text] of Object.entries(messages)) {
    languageSelect.add(new Option(text.name, code));
  }

  function translate() {
    const code = currentLang();
    const dict = messages[code] || messages.en;
    document.documentElement.lang = code;
    document.documentElement.dir = code === 'ar' ? 'rtl' : 'ltr';
    document.title = dict.appName;
    el('appTitle').textContent = dict.appName;
    el('version').textContent = RELEASE_LABEL;
    const activeVer = el('activeVersion');
    if (activeVer) activeVer.textContent = RELEASE_LABEL;
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc && dict.guideIntro) metaDesc.setAttribute('content', dict.guideIntro);

    languageSelect.options[0].textContent = dict.auto;
    languageSelect.value = langChoice || 'auto';
    languageSelect.setAttribute('aria-label', dict.language);
    el('help').setAttribute('aria-label', dict.help);
    el('close').setAttribute('aria-label', dict.close);
    el('swapPair').setAttribute('aria-label', dict.swapLabel);
    el('calcClear').setAttribute('aria-label', dict.clearAmount);
    el('shareCard').setAttribute('aria-label', dict.shareCardLink);
    el('deleteCard').setAttribute('aria-label', dict.delete);
    el('newCard').setAttribute('aria-label', dict.newCard);

    for (const node of document.querySelectorAll('[data-text]')) {
      const key = node.dataset.text;
      if (dict[key]) node.textContent = dict[key];
    }

    const fb = el('feedback');
    if (fb) {
      const params = new URLSearchParams({
        app: APP_ID,
        v: typeof RELEASE === 'string' ? RELEASE : 'v001',
        lang: code
      });
      fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
    }
    renderAll();
  }

  function renderTabs() {
    const list = el('cardTabList');
    list.replaceChildren();
    for (const card of state.cards) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tab-item' + (card.id === state.activeId ? ' active' : '');
      btn.setAttribute('aria-pressed', String(card.id === state.activeId));
      btn.textContent = `${card.name}`;
      btn.onclick = () => {
        disarmDelete();
        state.activeId = card.id;
        saveState();
        renderAll();
      };
      list.append(btn);
    }
    el('newCard').disabled = state.cards.length >= MAX_CARDS;
    el('deleteCard').disabled = state.cards.length <= 1;
  }

  function renderPresets(card) {
    const wrap = el('presetList');
    wrap.replaceChildren();
    for (const p of PRESETS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      const isMatch = card.from === p.from && card.to === p.to;
      btn.className = 'preset-btn' + (isMatch ? ' active' : '');
      btn.textContent = p.label;
      btn.onclick = () => {
        card.from = p.from;
        card.to = p.to;
        card.rate = p.rate;
        card.fee = p.fee;
        card.cb = p.cb;
        card.name = p.label;
        card.updated = nowStamp();
        card.pins = [];
        saveState();
        renderAll();
      };
      wrap.append(btn);
    }
  }

  function renderSetup(card) {
    el('cardLabel').value = card.name;
    el('rateUpdated').textContent = t('updatedAt', { time: card.updated });
    el('fromCode').value = card.from;
    el('toCode').value = card.to;

    const displayedRate = state.rateInverted ? (1 / card.rate) : card.rate;
    el('ratePrefix').textContent = state.rateInverted ? `1 ${card.to} =` : `1 ${card.from} =`;
    el('rateSuffix').textContent = state.rateInverted ? card.from : card.to;
    el('flipRate').textContent = state.rateInverted ? `1 ${card.from} =` : `1 ${card.to} =`;
    if (document.activeElement !== el('rateInput')) {
      el('rateInput').value = formatRate(displayedRate);
    }

    el('rateInput').readOnly = card.locked;
    el('rateInput').closest('.rate-control').classList.toggle('is-locked', card.locked);
    el('lockToggle').setAttribute('aria-pressed', String(card.locked));
    el('lockLabel').textContent = card.locked ? t('locked') : t('unlocked');
    const icon = el('lockIcon');
    icon.replaceChildren();
    const ns = 'http://www.w3.org/2000/svg';
    const rect = document.createElementNS(ns, 'rect');
    rect.setAttribute('x', '4'); rect.setAttribute('y', '11');
    rect.setAttribute('width', '16'); rect.setAttribute('height', '10');
    rect.setAttribute('rx', '2');
    const path = document.createElementNS(ns, 'path');
    path.setAttribute('d', card.locked ? 'M8 11V7a4 4 0 0 1 8 0v4' : 'M8 11V7a4 4 0 0 1 7.6-1.7');
    icon.append(rect, path);

    if (document.activeElement !== el('feeInput')) el('feeInput').value = String(card.fee);
    if (document.activeElement !== el('cashbackInput')) el('cashbackInput').value = String(card.cb);

    const netFactor = (1 + card.fee / 100) * (1 - card.cb / 100);
    const diffPct = (netFactor - 1) * 100;
    const verdictBox = el('verdictBox');
    verdictBox.classList.remove('is-good', 'is-warn');
    const pctAbs = Math.abs(diffPct).toFixed(2);
    if (Math.abs(diffPct) < 0.01) {
      el('verdictText').textContent = '±0.00%';
      el('verdictSub').textContent = t('cardSame');
    } else if (diffPct < 0) {
      verdictBox.classList.add('is-good');
      el('verdictText').textContent = `−${pctAbs}%`;
      el('verdictSub').textContent = t('cardSaves', { pct: pctAbs });
    } else {
      verdictBox.classList.add('is-warn');
      el('verdictText').textContent = `+${pctAbs}%`;
      el('verdictSub').textContent = t('cardMore', { pct: pctAbs });
    }
    renderPresets(card);
  }

  function computeCalc(card) {
    const rawVal = parseAmountExpr(el('calcInput').value);
    const hasVal = rawVal !== null && Number.isFinite(rawVal) && rawVal > 0;
    if (!hasVal) return null;
    const taxedAmount = rawVal * (1 - state.taxPct / 100);
    const feeMul = 1 + card.fee / 100;
    const cbMul = 1 - card.cb / 100;
    if (state.calcDir === 'from') {
      const cash = taxedAmount * card.rate;
      const cardCharged = cash * feeMul;
      const net = cardCharged * cbMul;
      return { input: rawVal, taxedAmount, inputCode: card.from, outCode: card.to, cash, cardCharged, net };
    }
    // Reverse: home currency → how much foreign currency
    const cash = taxedAmount / card.rate;
    const cardCharged = taxedAmount / (card.rate * feeMul);
    const net = taxedAmount / (card.rate * feeMul * cbMul);
    return { input: rawVal, taxedAmount, inputCode: card.to, outCode: card.from, cash, cardCharged, net };
  }

  function renderCalc(card) {
    el('calcFromBtn').textContent = `${card.from} → ${card.to}`;
    el('calcToBtn').textContent = `${card.to} → ${card.from}`;
    el('calcFromBtn').classList.toggle('active', state.calcDir === 'from');
    el('calcToBtn').classList.toggle('active', state.calcDir === 'to');
    el('calcFromBtn').setAttribute('aria-selected', String(state.calcDir === 'from'));
    el('calcToBtn').setAttribute('aria-selected', String(state.calcDir === 'to'));
    el('calcCurrency').textContent = state.calcDir === 'from' ? card.from : card.to;

    for (const taxBtn of [el('tax0'), el('tax8'), el('tax10')]) {
      const val = Number(taxBtn.dataset.tax);
      taxBtn.classList.toggle('active', val === state.taxPct);
      taxBtn.setAttribute('aria-pressed', String(val === state.taxPct));
    }

    const res = computeCalc(card);
    el('calcNetWrap').hidden = card.cb <= 0;
    if (!res) {
      el('calcCashOut').textContent = '—';
      el('calcCardOut').textContent = '—';
      el('calcNetOut').textContent = '—';
      return;
    }
    el('calcCashOut').textContent = `${formatMoney(res.cash, res.outCode)} ${res.outCode}`;
    el('calcCardOut').textContent = `${formatMoney(res.cardCharged, res.outCode)} ${res.outCode}`;
    el('calcNetOut').textContent = `${formatMoney(res.net, res.outCode)} ${res.outCode}`;
  }

  function buildCell(text, cls) {
    const td = document.createElement('td');
    td.dir = 'ltr';
    td.textContent = text;
    if (cls) td.className = cls;
    return td;
  }

  function renderTables(card) {
    const showNet = card.cb > 0;
    const feeMul = 1 + card.fee / 100;
    const cbMul = 1 - card.cb / 100;
    const isCardBetter = feeMul * cbMul < 0.9999;

    el('tabForeign').textContent = `${card.from} → ${card.to}`;
    el('tabHome').textContent = `${card.to} → ${card.from}`;
    el('tabForeign').classList.toggle('active', state.mobileSheet === 'foreign');
    el('tabHome').classList.toggle('active', state.mobileSheet === 'home');
    el('tabForeign').setAttribute('aria-selected', String(state.mobileSheet === 'foreign'));
    el('tabHome').setAttribute('aria-selected', String(state.mobileSheet === 'home'));
    el('sheetForeign').classList.toggle('mobile-hidden', state.mobileSheet !== 'foreign');
    el('sheetHome').classList.toggle('mobile-hidden', state.mobileSheet !== 'home');

    el('sheetForeignTitle').textContent = `${card.from} → ${card.to}`;
    el('sheetHomeTitle').textContent = `${card.to} → ${card.from}`;
    el('thFrom').textContent = card.from;
    el('thHome').textContent = card.to;
    el('thNet').hidden = !showNet;
    el('resetSteps').hidden = card.pins.length === 0;

    // Foreign → Home table
    const tbF = el('tbodyForeign');
    tbF.replaceChildren();
    const defaultForeign = buildDefaultSteps(card.rate, card.from);
    const foreignSteps = [
      ...card.pins.map(v => ({ val: v, pinned: true })),
      ...defaultForeign.filter(v => !card.pins.includes(v)).map(v => ({ val: v, pinned: false }))
    ];
    for (const item of foreignSteps) {
      const tr = document.createElement('tr');
      if (item.pinned) tr.className = 'is-pinned';
      const firstTd = document.createElement('td');
      firstTd.dir = 'ltr';
      if (item.pinned) {
        const span = document.createElement('span');
        span.className = 'pin-tag';
        span.textContent = formatMoney(item.val, card.from);
        const rm = document.createElement('button');
        rm.type = 'button';
        rm.className = 'unpin-btn';
        rm.textContent = '×';
        rm.setAttribute('aria-label', t('pinnedRemoved'));
        rm.onclick = () => {
          card.pins = card.pins.filter(p => p !== item.val);
          saveState();
          renderTables(card);
          showToast(t('pinnedRemoved'));
        };
        span.append(rm);
        firstTd.append(span);
      } else {
        firstTd.textContent = formatMoney(item.val, card.from);
      }
      const cash = item.val * card.rate;
      const charged = cash * feeMul;
      const net = charged * cbMul;
      tr.append(
        firstTd,
        buildCell(formatMoney(cash, card.to)),
        buildCell(formatMoney(charged, card.to), !showNet && card.fee > 0 ? 'val-warn' : '')
      );
      if (showNet) {
        tr.append(buildCell(formatMoney(net, card.to), isCardBetter ? 'val-good' : ''));
      }
      tbF.append(tr);
    }

    // Home → Foreign table
    const tbH = el('tbodyHome');
    tbH.replaceChildren();
    const homeSteps = buildDefaultSteps(1 / card.rate, card.to).slice(0, 12);
    for (const amt of homeSteps) {
      const tr = document.createElement('tr');
      const cashFor = amt / card.rate;
      const cardFor = amt / (card.rate * feeMul);
      tr.append(
        buildCell(formatMoney(amt, card.to)),
        buildCell(formatMoney(cashFor, card.from)),
        buildCell(formatMoney(cardFor, card.from))
      );
      tbH.append(tr);
    }
  }

  function renderAll() {
    const card = activeCard();
    renderTabs();
    renderSetup(card);
    renderCalc(card);
    renderTables(card);
  }

  async function copyText(text, successMsg) {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.append(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
      }
      showToast(successMsg);
    } catch {
      showToast(t('copyFailed'));
    }
  }

  function shareCurrentCard() {
    const card = activeCard();
    if (location.protocol === 'file:') {
      // In offline HTML, copy a clean text summary instead of a broken file:// link
      copySheetText();
      return;
    }
    const url = new URL(location.href);
    url.search = '';
    url.searchParams.set('from', card.from);
    url.searchParams.set('to', card.to);
    url.searchParams.set('rate', String(card.rate));
    url.searchParams.set('fee', String(card.fee));
    if (card.cb > 0) url.searchParams.set('cb', String(card.cb));
    if (card.name && card.name !== `${card.from} → ${card.to}`) {
      url.searchParams.set('name', card.name);
    }
    copyText(url.toString(), t('linkCopied'));
  }

  function copySheetText() {
    const card = activeCard();
    const feeMul = 1 + card.fee / 100;
    const cbMul = 1 - card.cb / 100;
    const lines = [
      `${card.name} (${card.from} → ${card.to})`,
      `1 ${card.from} = ${formatRate(card.rate)} ${card.to} | Fee ${card.fee}%` + (card.cb > 0 ? ` | CB ${card.cb}%` : ''),
      '---'
    ];
    const steps = [...new Set([...card.pins, ...buildDefaultSteps(card.rate, card.from).slice(0, 10)])];
    for (const v of steps) {
      const cash = v * card.rate;
      const charged = cash * feeMul;
      const net = charged * cbMul;
      const extra = card.cb > 0 ? ` / Net ${formatMoney(net, card.to)}` : '';
      lines.push(`${formatMoney(v, card.from)} ${card.from} = ${formatMoney(cash, card.to)} ${card.to} (Card ${formatMoney(charged, card.to)}${extra})`);
    }
    copyText(lines.join('\n'), t('sheetCopied'));
  }

  // Event bindings
  languageSelect.onchange = () => {
    langChoice = matchLanguage(languageSelect.value);
    try {
      if (langChoice) localStorage.setItem(LANG_KEY, langChoice);
      else localStorage.removeItem(LANG_KEY);
    } catch {}
    if (location.protocol !== 'file:') {
      const url = new URL(location.href);
      url.searchParams.delete('lang');
      history.replaceState(null, '', url);
    }
    translate();
  };
  window.addEventListener('languagechange', () => { if (!langChoice) translate(); });

  el('help').onclick = () => dialog.showModal();
  el('close').onclick = () => dialog.close();
  el('shareCard').onclick = shareCurrentCard;
  el('shareFromHelp').onclick = shareCurrentCard;

  el('newCard').onclick = () => {
    if (state.cards.length >= MAX_CARDS) return;
    const cur = activeCard();
    const card = {
      id: makeId(),
      name: `${t('newCardLabel')} ${state.cards.length + 1}`,
      from: cur.from,
      to: cur.to,
      rate: cur.rate,
      fee: cur.fee,
      cb: cur.cb,
      locked: false,
      updated: nowStamp(),
      pins: []
    };
    state.cards.push(card);
    state.activeId = card.id;
    saveState();
    renderAll();
    el('cardLabel').focus();
    el('cardLabel').select();
  };

  el('deleteCard').onclick = () => {
    if (state.cards.length <= 1) {
      showToast(t('needOneCard'));
      return;
    }
    if (!deleteArmed) {
      deleteArmed = true;
      const label = el('deleteCard').querySelector('span');
      if (label) label.textContent = t('delete') + ' ?';
      clearTimeout(deleteArmTimer);
      deleteArmTimer = setTimeout(disarmDelete, 3000);
      return;
    }
    disarmDelete();
    const idx = state.cards.findIndex(c => c.id === state.activeId);
    if (idx === -1) return;
    state.cards.splice(idx, 1);
    state.activeId = state.cards[Math.max(0, idx - 1)].id;
    saveState();
    renderAll();
    showToast(t('cardDeleted'));
  };

  el('cardLabel').oninput = () => {
    const card = activeCard();
    card.name = el('cardLabel').value.trim().slice(0, 28) || `${card.from} → ${card.to}`;
    editDirty = true;
    saveState();
    renderTabs();
  };
  el('cardLabel').onblur = () => { editDirty = false; };

  function updateCurrency(which, raw) {
    const card = activeCard();
    const code = cleanCode(raw, which === 'from' ? card.from : card.to);
    if (which === 'from') card.from = code;
    else card.to = code;
    card.updated = nowStamp();
    saveState();
    renderAll();
  }
  el('fromCode').onchange = () => updateCurrency('from', el('fromCode').value);
  el('toCode').onchange = () => updateCurrency('to', el('toCode').value);

  el('swapPair').onclick = () => {
    const card = activeCard();
    const prevFrom = card.from;
    card.from = card.to;
    card.to = prevFrom;
    card.rate = card.rate > 0 ? Number((1 / card.rate).toPrecision(7)) : 1;
    card.pins = [];
    card.updated = nowStamp();
    saveState();
    renderAll();
  };

  el('flipRate').onclick = () => {
    state.rateInverted = !state.rateInverted;
    saveState();
    renderSetup(activeCard());
  };

  el('lockToggle').onclick = () => {
    const card = activeCard();
    card.locked = !card.locked;
    saveState();
    renderSetup(card);
    if (!card.locked) {
      el('rateInput').focus();
      el('rateInput').select();
    }
  };

  el('rateInput').oninput = () => {
    const card = activeCard();
    if (card.locked) return;
    editDirty = true;
    const raw = Number(el('rateInput').value.replaceAll(',', '').trim());
    if (!Number.isFinite(raw) || raw <= 0 || raw > 1e7) return;
    card.rate = state.rateInverted ? (1 / raw) : raw;
    card.updated = nowStamp();
    saveState();
    renderCalc(card);
    renderTables(card);
    el('rateUpdated').textContent = t('updatedAt', { time: card.updated });
  };
  el('rateInput').onblur = () => {
    editDirty = false;
    const card = activeCard();
    const raw = Number(el('rateInput').value.replaceAll(',', '').trim());
    if (!Number.isFinite(raw) || raw <= 0 || raw > 1e7) {
      showToast(t('invalidRate'));
    }
    renderSetup(card);
  };

  el('feeInput').oninput = () => {
    const card = activeCard();
    card.fee = clampNum(el('feeInput').value, 0, 20, card.fee);
    card.updated = nowStamp();
    saveState();
    renderSetup(card);
    renderCalc(card);
    renderTables(card);
  };
  el('cashbackInput').oninput = () => {
    const card = activeCard();
    card.cb = clampNum(el('cashbackInput').value, 0, 20, card.cb);
    card.updated = nowStamp();
    saveState();
    renderSetup(card);
    renderCalc(card);
    renderTables(card);
  };

  el('calcFromBtn').onclick = () => {
    state.calcDir = 'from';
    saveState();
    renderCalc(activeCard());
  };
  el('calcToBtn').onclick = () => {
    state.calcDir = 'to';
    saveState();
    renderCalc(activeCard());
  };

  for (const taxBtn of [el('tax0'), el('tax8'), el('tax10')]) {
    taxBtn.onclick = () => {
      state.taxPct = Number(taxBtn.dataset.tax);
      saveState();
      renderCalc(activeCard());
    };
  }

  el('calcInput').oninput = () => renderCalc(activeCard());
  el('calcClear').onclick = () => {
    el('calcInput').value = '';
    renderCalc(activeCard());
    el('calcInput').focus();
  };

  el('pinAmount').onclick = () => {
    const card = activeCard();
    const raw = parseAmountExpr(el('calcInput').value);
    if (!Number.isFinite(raw) || raw <= 0) {
      el('calcInput').focus();
      return;
    }
    const targetForeign = state.calcDir === 'from'
      ? Number((raw * (1 - state.taxPct / 100)).toFixed(2))
      : Number(((raw * (1 - state.taxPct / 100)) / card.rate).toFixed(2));
    if (card.pins.includes(targetForeign)) {
      showToast(t('pinnedAdded'));
      return;
    }
    if (card.pins.length >= MAX_PINS) {
      showToast(t('pinLimit'));
      return;
    }
    card.pins.unshift(targetForeign);
    saveState();
    renderTables(card);
    showToast(t('pinnedAdded'));
  };

  el('copyCalc').onclick = () => {
    const card = activeCard();
    const res = computeCalc(card);
    if (!res) {
      el('calcInput').focus();
      return;
    }
    const taxNote = state.taxPct > 0 ? ` (-${state.taxPct}%)` : '';
    const text = `${formatMoney(res.input, res.inputCode)} ${res.inputCode}${taxNote} ≈ ${formatMoney(res.cash, res.outCode)} ${res.outCode} | Card ${formatMoney(res.cardCharged, res.outCode)}` + (card.cb > 0 ? ` | Net ${formatMoney(res.net, res.outCode)}` : '');
    copyText(text, t('copied'));
  };

  el('tabForeign').onclick = () => {
    state.mobileSheet = 'foreign';
    saveState();
    renderTables(activeCard());
  };
  el('tabHome').onclick = () => {
    state.mobileSheet = 'home';
    saveState();
    renderTables(activeCard());
  };
  el('resetSteps').onclick = () => {
    const card = activeCard();
    card.pins = [];
    saveState();
    renderTables(card);
    showToast(t('pinsCleared'));
  };
  el('copyTable').onclick = copySheetText;

  // JSON Backup & Restore
  el('exportJson').onclick = () => {
    const payload = {
      app: APP_ID,
      version: typeof RELEASE === 'string' ? RELEASE : 'v001',
      exportedAt: new Date().toISOString(),
      state
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.setAttribute('href', url);
    a.download = `${APP_ID}-backup.json`;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(t('exported'));
  };

  el('importJsonBtn').onclick = () => el('importJsonFile').click();
  el('importJsonFile').onchange = async ev => {
    const file = ev.target.files?.[0];
    ev.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      if (text.length > 200_000) throw Error('Too large');
      const parsed = JSON.parse(text);
      const next = sanitizeState(parsed?.state ?? parsed);
      if (!next) throw Error('Invalid schema');
      state = next;
      saveState();
      renderAll();
      showToast(t('imported'));
    } catch {
      showToast(t('importFailed'));
    }
  };

  // Seed default example calculation so first-time visitors immediately see live math
  el('calcInput').value = ['JPY', 'KRW'].includes(activeCard().from) ? '4980' : (['VND', 'IDR'].includes(activeCard().from) ? '250000' : '120');

  translate();
  if (sharedNoticePending) {
    showToast(t('sharedLoaded'));
  }
})();
