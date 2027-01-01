/* CashFolio – Phase 4 (adds Android app and iPhone support) */
(() => {
'use strict';
const C = window.CONFIG, EN = window.STR_EN;
// The version shown in Settings and Help. It travels with each update, so VERSION in config.js is no longer used.
// Keep it the same as the number in sw.js.
const VER = '4.28.0';
const R = window.REGION || { TZ: {}, CUR: {}, PAY: {}, MILES: [] };
// Languages the app can show. To add one: put its file in lang/ (for example lang/pt.js, which sets window.STR_PT) and add a line here.
// partial: true marks a translation that is not finished yet (it is never picked automatically). dir: 'rtl' for right-to-left scripts.
const LANG_LIST = [
  { code: 'en', name: 'English' },
  { code: 'es', name: 'Español' },
  { code: 'pt', name: 'Português (Brasil)' },
  { code: 'fr', name: 'Français' },
  { code: 'de', name: 'Deutsch' },
  { code: 'tr', name: 'Türkçe' },
  { code: 'ru', name: 'Русский' },
  { code: 'id', name: 'Bahasa Indonesia' },
  { code: 'sw', name: 'Kiswahili' },
  { code: 'ar', name: 'العربية', dir: 'rtl' },
  { code: 'hi', name: 'हिन्दी' },
  { code: 'zh', name: '简体中文' }
];
const LANGS = { en: window.STR_EN };
const langVar = c => 'STR_' + c.toUpperCase().replace(/-/g, '_');
// ask the offline helper to keep this language's file on the phone
function keepLang(c) { if (navigator.serviceWorker) navigator.serviceWorker.ready.then(r => { const w = r.active; if (w) w.postMessage({ lang: c }); }).catch(() => { }); }
async function loadLang(c) {
  if (!c || LANGS[c]) return;
  if (!LANG_LIST.some(l => l.code === c)) return;
  // on a dead connection the app opens in English after a few seconds rather than waiting for ever
  const f = loadScript('lang/' + c + '.js').then(() => { LANGS[c] = window[langVar(c)] || {}; }, () => { });
  await Promise.race([f, new Promise(r => setTimeout(r, 4000))]);
  keepLang(c);
}
// which country the phone is in: its time zone first (most reliable), then the region in its language setting
function detectRegion() {
  try { const z = Intl.DateTimeFormat().resolvedOptions().timeZone; if (R.TZ[z]) return R.TZ[z]; } catch (e) { }
  for (const l of (navigator.languages || [navigator.language || ''])) { const m = /[-_]([A-Za-z]{2})\b/.exec(l); if (m) return m[1].toUpperCase(); }
  return '';
}
// the phone's own language, if the app has a finished translation for it
function detectLang() {
  for (const l of (navigator.languages || [navigator.language || 'en'])) {
    const lc = l.toLowerCase(), hit = LANG_LIST.find(x => !x.partial && (x.code.toLowerCase() === lc || x.code.toLowerCase() === lc.split('-')[0]));
    if (hit) return hit.code;
  }
  return C.DEFAULT_LANG || 'en';
}
// payment modes: Cash or Online. Any older or imported word that is not cash (bank transfer, POS, card...) shows as Online; the record keeps its own word
const CASH = ['cash', 'by cash', 'in cash', 'cash payment', 'cash in hand', 'petty cash', 'efectivo', 'dinheiro', 'espèces', 'especes', 'bargeld', 'bar', 'nakit', 'наличные', 'tunai', 'taslimu', 'نقدًا', 'نقدا', 'नकद', '现金'];
const pmKind = pm => { const x = String(pm || '').trim().toLowerCase(); return !x ? '' : CASH.includes(x) ? 'cash' : 'online'; };
const pmWord = k => k === 'cash' ? arr('pay_modes')[0] : k ? t('pay_online') : '';
const pmName = pm => pmWord(pmKind(pm));
const payModes = () => [pmWord('cash'), pmWord('online')];
let L = EN;
const has = v => v != null && v !== '' && !(Array.isArray(v) && !v.length) && !(typeof v === 'object' && !Array.isArray(v) && !Object.keys(v).length);
function t(k, v) {
  let s = has(L[k]) ? L[k] : (EN[k] != null ? EN[k] : k);
  if (v) for (const x in v) s = String(s).split('{' + x + '}').join(v[x]);
  return s;
}
const arr = k => has(L[k]) ? L[k] : EN[k];

/* ---------- small helpers ---------- */
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const today = () => ymd(new Date());
const nowT = () => { const d = new Date(); return pad(d.getHours()) + ':' + pad(d.getMinutes()); };
const pd = s => { const p = String(s).split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]); };
const addDays = n => { const d = new Date(); d.setDate(d.getDate() + n); return ymd(d); };
const addMonths = (s, n) => { const d = pd(s); d.setMonth(d.getMonth() + n); return ymd(d); };
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
const num = v => { const n = parseFloat(String(v ?? '').replace(/[,\s]/g, '')); return isFinite(n) ? n : null; };
// works out sums typed in the amount box, such as 1500+300-250 or 2x1500; no eval
function calcAmt(v) {
  const src = String(v ?? '').replace(/[,\s]/g, '').replace(/[×xX*]/g, '*').replace(/[÷/]/g, '/').replace(/[−–]/g, '-');
  if (!src) return null;
  if (!/^[\d.+\-*/()]+$/.test(src)) return num(src);
  let i = 0;
  const peek = () => src[i];
  const atom = () => {
    if (peek() === '(') { i++; const x = expr(); if (peek() === ')') i++; return x; }
    if (peek() === '-') { i++; return -atom(); }
    if (peek() === '+') { i++; return atom(); }
    const m = /^\d*\.?\d+|^\d+\.?/.exec(src.slice(i)); if (!m) throw 0; i += m[0].length; return parseFloat(m[0]);
  };
  const term = () => { let x = atom(); while (peek() === '*' || peek() === '/') { const op = src[i++]; const y = atom(); x = op === '*' ? x * y : x / y; } return x; };
  const expr = () => { let x = term(); while (peek() === '+' || peek() === '-') { const op = src[i++]; const y = term(); x = op === '+' ? x + y : x - y; } return x; };
  try { const r = expr(); return i === src.length && isFinite(r) ? Math.round(r * 100) / 100 : null; } catch (e) { return null; }
}
const hasOp = v => /\d\s*[+\-−×xX*/÷]/.test(String(v || ''));
const NL = navigator.language || 'en-GB';
const nf = new Intl.NumberFormat(NL, { maximumFractionDigits: 2 });
const nf0 = new Intl.NumberFormat(NL, { maximumFractionDigits: 0 });
const nf1 = new Intl.NumberFormat(NL, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const ICON_BOOK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 2h12a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zm2 0v9l2.5-1.6L13 11V2z"/></svg>';
const ICON_PEOPLE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5s-3 1.34-3 3 1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z"/></svg>';
const ICON_CAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 11l1.6-4.4A2 2 0 0 1 8.5 5h7a2 2 0 0 1 1.9 1.6L19 11a2 2 0 0 1 2 2v4a1 1 0 0 1-1 1h-1a2 2 0 0 1-4 0H9a2 2 0 0 1-4 0H4a1 1 0 0 1-1-1v-4a2 2 0 0 1 2-2zm2.2 0h9.6l-1.2-3.4a1 1 0 0 0-1-.6h-5.2a1 1 0 0 0-1 .6zM7 15.5a1.2 1.2 0 1 0 0-.01zm10 0a1.2 1.2 0 1 0 0-.01z"/></svg>';

/* ---------- state ---------- */
const DEF = { lang: C.DEFAULT_LANG, currency: C.DEFAULT_CURRENCY, dist: 'km', vol: 'L', econ: 'kmL', datef: 'long', theme: 'system', pin: null, salt: null, payModes: null, onboarded: false, lastBackup: 0, persisted: false };
let S = Object.assign({}, DEF), items = {}, storageOK = true;
let bkQ = '', cur = null, view = 'books', sub = 'entries', rptBook = null, rptPer = 'month', limit = 200, showAll = false, showArch = false, lastView = '';
const F0 = { q: '', per: 'all', dir: '', cat: '', pm: '', veh: '', from: '', to: '', st: '' };
let flt = Object.assign({}, F0);
let installEvt = null, hiddenAt = 0;
const QS = new URLSearchParams(location.search);
const IS_IOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const STANDALONE = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
// Inside the Google Play app, Premium is included free during launch (no payments are offered there).
const playFree = () => !!S.android && C.PLAY_FREE !== false;
let me = null, syncPending = false, cloudOn = false, cloudFail = false, joinCode = null;
// the name the book holds for an account; the name written on a record is used only for people who have left
const whoIs = (b, u, n) => { const x = u && Object.prototype.hasOwnProperty.call(b.names || {}, u) && b.names[u]; return typeof x === 'string' && x ? x : n || ''; };
const counts = e => (!e.status || e.status === 'approved') && e.amt >= 0;
const roleOf = b => b && b.cloud ? (b.role || 'viewer') : 'owner';
const isOwnerB = b => roleOf(b) === 'owner';
const canEdit = b => roleOf(b) === 'owner' || roleOf(b) === 'editor';
const shared = b => !!(b && b.cloud && Object.keys(b.members || {}).length > 1);
function canModify(b, e) {
  const r = roleOf(b);
  if (r === 'owner') return true;
  if (r !== 'editor') return false;
  if (e.kind !== 'entry') return true;
  return e.by === (me && me.uid) && (!e.status || e.status === 'pending');
}
function needsApproval(b, e) { const ap = b.approval || {}; return !!(b.cloud && ap.on && e.dir === 'out' && e.amt >= (ap.threshold || 0)); }

/* ---------- formatting ---------- */
const locale = () => {
  const l = S.lang || 'en', r = S.region, want = r ? l + '-' + r : (l === 'en' ? 'en-GB' : l);
  try { if (Intl.DateTimeFormat.supportedLocalesOf([want]).length) return want; } catch (e) { }
  return l === 'en' ? 'en-GB' : l;
};
const mf = {};
// a currency is three capital letters; anything else (a damaged or doctored record) is shown with the general sign
const okCur = c => typeof c === 'string' && /^[A-Z]{3}$/.test(c);
function money(n, c) {
  c = c || S.currency; if (!okCur(c)) c = 'XXX';
  if (!mf[c]) {
    const o = { style: 'currency', currency: c, minimumFractionDigits: 0, maximumFractionDigits: 2 };
    try { mf[c] = new Intl.NumberFormat(NL, Object.assign({ currencyDisplay: 'narrowSymbol' }, o)); }
    catch (e) { try { mf[c] = new Intl.NumberFormat(NL, o); } catch (e2) { mf[c] = { format: x => c + ' ' + nf.format(x) }; } }
  }
  return (n < 0 ? '−' : '') + mf[c].format(Math.abs(n || 0));
}
function fmtDate(s) {
  if (!s) return '';
  const d = pd(s);
  switch (S.datef) {
    case 'dmy': return pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + '/' + d.getFullYear();
    case 'mdy': return pad(d.getMonth() + 1) + '/' + pad(d.getDate()) + '/' + d.getFullYear();
    case 'ymd': return s;
    default: return d.toLocaleDateString(locale(), { day: 'numeric', month: 'long', year: 'numeric' });
  }
}
const mon = d => d.toLocaleDateString(locale(), { month: 'short' });
function tm(x) { if (!x) return ''; if (S.lang !== 'en') return x; let [h, m] = x.split(':').map(Number); const ap = h >= 12 ? 'pm' : 'am'; h = h % 12 || 12; return h + ':' + pad(m) + ' ' + ap; }
function ago(ts) {
  if (!ts) return t('ago_never');
  const m = (Date.now() - ts) / 6e4;
  if (m < 1) return t('ago_now');
  if (m < 60) return t('ago_min', { n: Math.floor(m) });
  if (m < 1440) { const h = Math.floor(m / 60); return h === 1 ? t('ago_hr1') : t('ago_hr', { n: h }); }
  if (m < 2880) return t('ago_yest');
  return t('ago_on', { d: fmtDate(ymd(new Date(ts))) });
}

/* ---------- units (stored as km and litres) ---------- */
const KM_MI = 1.609344, GAL = { galUS: 3.785411784, galUK: 4.54609 };
const distIn = (v, u) => v == null ? null : ((u || S.dist) === 'mi' ? v * KM_MI : v);
const distOut = (v, u) => (u || S.dist) === 'mi' ? v / KM_MI : v;
const uOf = v => (v && v.unit) || S.dist;
const volIn = v => v == null ? null : (GAL[S.vol] ? v * GAL[S.vol] : v);
const volOut = v => GAL[S.vol] ? v / GAL[S.vol] : v;
const dU = u => (u || S.dist) === 'mi' ? 'mi' : 'km';
const vU = () => S.vol === 'L' ? 'L' : 'gal';
const showDist = (km, u) => nf0.format(Math.round(distOut(km, u))) + ' ' + dU(u);
function econ(kmL) {
  if (!kmL) return '—';
  switch (S.econ) {
    case 'L100': return nf1.format(100 / kmL) + ' L/100 km';
    case 'mpgUS': return nf1.format(kmL * 2.352145) + ' mpg (US)';
    case 'mpgUK': return nf1.format(kmL * 2.824809) + ' mpg (UK)';
    default: return nf1.format(kmL) + ' km/L';
  }
}

/* ---------- records from outside (shared books, backups): every field is brought to the type the app expects ---------- */
const NUMF = ['amt', 'odo', 'qty', 'start', 'dueKm', 'everyKm', 'everyMonths', 'day', 'ts', 'upd', 'created', 'budget'];
const DATEF = ['date', 'dueDate', 'next', 'sd'];
const PICKF = { dir: ['in', 'out'], mode: ['in', 'out', 'ie', 'mixed'], status: ['', 'pending', 'approved', 'rejected'], every: ['week', 'month', 'year'], unit: ['km', 'mi'] };
const ymdOk = v => typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v) && !isNaN(new Date(v));
function tidy(o) {
  const n = v => { const x = typeof v === 'number' ? v : parseFloat(v); return isFinite(x) ? x : 0; }, str = v => typeof v === 'string' ? v : typeof v === 'number' ? String(v) : '';
  const strs = l => Array.isArray(l) ? l.map(str).filter(Boolean) : [];
  for (const k of Object.keys(o)) {
    const v = o[k];
    if (NUMF.includes(k)) { if (v != null && typeof v !== 'number') o[k] = n(v); }
    else if (DATEF.includes(k)) { if (v && !ymdOk(v)) o[k] = k === 'date' ? today() : ''; }
    else if (k === 'time') { if (v && !/^\d\d:\d\d$/.test(v)) o[k] = ''; }
    else if (PICKF[k]) { if (v != null && (v !== '' || k === 'dir') && !PICKF[k].includes(v)) o[k] = k === 'dir' ? 'out' : k === 'mode' ? 'mixed' : k === 'every' ? 'month' : k === 'unit' ? 'km' : 'pending'; }
    else if (k === 'reads') o[k] = (Array.isArray(v) ? v : []).filter(x => x && ymdOk(x.d)).map(x => ({ d: x.d, o: n(x.o) }));
    else if (o.kind === 'book') {
      if (k === 'currency') { if (!okCur(v)) o[k] = 'XXX'; }
      else if (k === 'cats') o[k] = { in: strs(v && v.in), out: strs(v && v.out) };
      else if (k === 'catBudgets') o[k] = Object.fromEntries(Object.entries(v && typeof v === 'object' ? v : {}).map(([a, b]) => [a, n(b)]));
      else if (k === 'goal') o[k] = v && typeof v === 'object' ? { amt: n(v.amt), date: ymdOk(v.date) ? v.date : '' } : null;
      else if (k === 'approval') o[k] = v && typeof v === 'object' ? { on: !!v.on, threshold: n(v.threshold) } : {};
      else if (['name', 'tpl', 'owner'].includes(k)) o[k] = str(v);
      else if (k === 'vehicles' || k === 'archived') o[k] = !!v;
    }
    else if (v && typeof v === 'object') o[k] = '';
  }
  return o;
}

/* ---------- data ---------- */
const inTotal = b => !(S.noTotal || []).includes(b.id);
// While a screen is being drawn nothing changes, so the records are sorted by book once and looked up, not searched again each time.
let ix = null;
function quick(f) {
  if (ix) return f();
  ix = { kind: new Map(), book: new Map() };
  for (const x of Object.values(items)) {
    const k = ix.kind.get(x.kind); if (k) k.push(x); else ix.kind.set(x.kind, [x]);
    if (x.book) { const n = x.kind + ' ' + x.book, l = ix.book.get(n); if (l) l.push(x); else ix.book.set(n, [x]); }
  }
  try { return f(); } finally { ix = null; }
}
const all = (kind, book) => ix ? ((book ? ix.book.get(kind + ' ' + book) : ix.kind.get(kind)) || []).slice() : Object.values(items).filter(x => x.kind === kind && (!book || x.book === book));
// when each book last had an entry added or changed
function lastAll() {
  if (ix && ix.last) return ix.last;
  const m = {}; all('entry').forEach(x => { if ((x.upd || 0) > (m[x.book] || 0)) m[x.book] = x.upd; });
  if (ix) ix.last = m;
  return m;
}
const lastTs = b => lastAll()[b] || 0;
function bookList() {
  if (ix && ix.list) return ix.list.slice();
  const last = lastAll(), l = all('book').sort((a, b) => (last[b.id] || b.created || 0) - (last[a.id] || a.created || 0));
  if (ix) ix.list = l.slice();
  return l;
}
function storageFail() { showToast(t(storageOK ? 'phone_full' : 'storage_fail')); }
// A change shows on the screen at once. If the phone cannot store it (most often because it is full), it is taken back
// off the screen and the person is told, every time, and can try again. Messages such as "Entry saved" wait for the result.
let saving = null, failed = [];
function track(jobs) {
  const r = Promise.all(saving ? [saving, ...jobs] : jobs).then(a => a.every(Boolean));
  saving = r; r.then(() => { if (saving === r) saving = null; });
  return r;
}
async function fromDisk(ids, prev) {
  for (const id of ids) {
    let d; try { d = await DB.get(id); } catch (e) { d = prev[id]; } // storage that cannot even be read: back to what was on the screen
    if (d) items[id] = d; else delete items[id];
  }
  if (cur && !items[cur]) cur = null;
  relist();
}
function notSaved(again) {
  const s = $('#sheet');
  if (!s.querySelector('#svT')) failed = [];
  failed.push(again);
  $('#toast').hidden = true;
  openSheet(`<h2>${esc(t('save_stop_h'))}</h2><p>${esc(t('save_stop'))}</p><div class="acts"><button data-close>${esc(t('cancel'))}</button><button class="primary" id="svT">${esc(t('try_again'))}</button></div>`, x => {
    x.querySelector('#svT').onclick = async () => { const f = failed; failed = []; closeSheet(); if ((await Promise.all(f.map(g => g()))).every(Boolean)) toast(t('saved')); };
  });
}
// The cloud answers late or not at all when offline, so only a quick refusal by this phone holds a message back.
function cloudJob(p, back, again) {
  const r = Promise.resolve(p).then(ok => { if (ok !== false) return true; back(); if (cur && !items[cur]) cur = null; relist(); notSaved(again); return false; });
  return Promise.race([r, new Promise(k => setTimeout(() => k(true), 250))]);
}
function save(list, logText, files) {
  const now = Date.now(), local = [], cloud = {}, jobs = [], prev = {};
  list = list.filter(o => o.kind === 'entry' ? typeof o.amt === 'number' && o.amt >= 0 : o.kind !== 'recur' || o.amt > 0);
  const back = l => () => l.forEach(o => { if (items[o.id] !== o) return; if (!prev[o.id]) delete items[o.id]; else items[o.id] = prev[o.id]; });
  list.forEach(o => {
    prev[o.id] = items[o.id];
    o.upd = now; items[o.id] = o;
    const bk = o.kind === 'book' ? o : items[o.book];
    if (bk && bk.cloud && window.Cloud) { if (o.kind === 'book') jobs.push(cloudJob(Cloud.saveBook(o, logText), back([o]), () => save([o], logText))); else (cloud[o.book] = cloud[o.book] || []).push(o); }
    else local.push(o);
  });
  for (const b in cloud) jobs.push(cloudJob(Cloud.saveItems(b, cloud[b], logText), back(cloud[b]), () => save(cloud[b], logText)));
  render();
  if (local.length) {
    jobs.push(DB.putMany(local, files).then(() => true, async () => { await fromDisk(local.map(o => o.id), prev); notSaved(() => save(local, logText, files)); return false; }));
    askPersist();
  }
  return track(jobs);
}
const put = (o, logText, files) => save([o], logText, files);
function remove(ids, logText) {
  const local = [], pics = [], cloud = {}, jobs = [], prev = {};
  ids.forEach(id => {
    const o = items[id]; if (!o) return;
    prev[id] = o;
    const bk = o.kind === 'book' ? o : items[o.book];
    if (bk && bk.cloud && o.kind !== 'book' && window.Cloud) {
      const c = cloud[o.book] = cloud[o.book] || { ids: [], rc: [] };
      c.ids.push(id); if (o.hasReceipt) c.rc.push(id);
    } else { local.push(id); if (o.hasReceipt) pics.push(id); }
    delete items[id];
  });
  for (const b in cloud) { const l = cloud[b].ids; jobs.push(cloudJob(Cloud.deleteItems(b, l, cloud[b].rc, logText), () => l.forEach(id => { if (!items[id]) items[id] = prev[id]; }), () => remove(l, logText))); }
  render();
  if (local.length) jobs.push(DB.delMany(local, pics).then(() => true, async () => { await fromDisk(local, prev); notSaved(() => remove(local, logText)); return false; }));
  return track(jobs);
}
function saveS() { DB.setMeta('settings', S).catch(storageFail); }
async function askPersist() {
  if (S.persisted || !navigator.storage || !navigator.storage.persist) return;
  try { S.persisted = await navigator.storage.persist(); saveS(); } catch (e) { }
}

/* ---------- books ---------- */
const dirsOf = b => b.mode === 'in' ? ['in'] : b.mode === 'out' ? ['out'] : ['in', 'out'];
const dirLabel = (b, d) => t(b.mode === 'ie' ? (d === 'in' ? 'income' : 'expense') : (d === 'in' ? 'cash_in' : 'cash_out'));
function catsOf(b, d) {
  let c = ((b.cats || {})[d] || []).slice();
  if (b.vehicles) c = (arr('vcats')[d] || []).concat(c);
  return [...new Set(c.filter(Boolean))];
}
const ekey = e => e.date + ' ' + (e.time || '00:00') + ' ' + String(e.ts || 0).padStart(15, '0');
const sorted = l => l.map(e => [ekey(e), e]).sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0).map(x => x[1]);
// the newest n entries, newest first, without putting all the others in order
function newest(l, n) {
  const top = [];
  for (const e of l) {
    const k = ekey(e); if (top.length === n && k <= top[n - 1][0]) continue;
    let i = top.length; while (i && top[i - 1][0] < k) i--;
    top.splice(i, 0, [k, e]); if (top.length > n) top.pop();
  }
  return top.map(x => x[1]);
}
const sums = l => { let i = 0, o = 0, f = 0; l.forEach(e => { if (!counts(e)) return; if (e.bf) f += e.dir === 'in' ? e.amt : -e.amt; else if (e.dir === 'in') i += e.amt; else o += e.amt; }); return { i, o, n: i - o + f }; };
const modeEntries = b => all('entry', b.id).filter(e => dirsOf(b).includes(e.dir));
function headline(b, l) {
  const s = sums(l);
  return {
    in: { k: 'total_collected', v: s.i, c: 'in' },
    out: { k: 'total_spent', v: s.o, c: 'out' },
    ie: { k: 'profit_loss', v: s.n, c: s.n < 0 ? 'out' : 'in' },
    mixed: { k: 'net_balance', v: s.n, c: s.n < 0 ? 'out' : 'in' }
  }[b.mode || 'mixed'];
}
/* ---------- book groups (kept on this device with your settings, like the totals switch) ---------- */
const grpOf = b => ((S.groups || {})[b.id] || '');
function grpNames() {
  const m = new Set();
  Object.entries(S.groups || {}).forEach(([id, g]) => { if (g && items[id] && items[id].kind === 'book' && !items[id].archived) m.add(g); });
  return [...m].sort((a, b) => a.localeCompare(b, NL, { sensitivity: 'base' }));
}
const grpBooks = g => bookList().filter(b => !b.archived && grpOf(b) === g);
const grpIdx = g => grpNames().indexOf(g);
// entries of a group, without money moved between two books of the same group (it cancels out)
function grpEntries(g) {
  const ids = new Set(grpBooks(g).map(b => b.id));
  return grpBooks(g).flatMap(b => modeEntries(b).filter(e => !(e.xfer && ids.has(e.xbook))));
}
// money in, money out and balance of a group, split by currency; main = the currency most books use
function grpSums(g, a, z) {
  const by = {}, cnt = {};
  grpBooks(g).forEach(b => { const c = b.currency || S.currency; cnt[c] = (cnt[c] || 0) + 1; by[c] = by[c] || { i: 0, o: 0, n: 0 }; });
  grpEntries(g).forEach(e => {
    if (a && (e.date < a || e.date > z)) return;
    const c = items[e.book].currency || S.currency, s = sums([e]);
    by[c].i += s.i; by[c].o += s.o; by[c].n += s.n;
  });
  const cs = Object.keys(by).sort((x, y) => (cnt[y] - cnt[x]) || (x === S.currency ? -1 : y === S.currency ? 1 : 0));
  return { by, main: cs[0] || S.currency, cs };
}
// a hidden list on the Books screen opens when a book is added to it, so the book never seems to be missing
function reveal(g) { if (g) S.grpHide = false; else S.othHide = false; saveS(); }
function setGroup(ids, g) {
  const m = Object.assign({}, S.groups || {});
  ids.forEach(id => { if (g) m[id] = g; else delete m[id]; });
  S.groups = m; reveal(g);
}

// a "month" runs from the chosen start day (payday) to the day before it next month
function monthRange(off) { const st = Math.min(28, Math.max(1, +S.monthStart || 1)), d = new Date(); let m = d.getMonth(); if (st > 1 && d.getDate() < st) m--; return [ymd(new Date(d.getFullYear(), m + off, st)), ymd(new Date(d.getFullYear(), m + off + 1, st - 1))]; }
function rangeOf(per, from, to) {
  const d = new Date(), y = d.getFullYear();
  switch (per) {
    case 'month': return monthRange(0);
    case 'last': return monthRange(-1);
    case '3m': return [monthRange(-2)[0], monthRange(0)[1]];
    case 'year': return [y + '-01-01', y + '-12-31'];
    case 'custom': return [from || '0000-01-01', to || '9999-12-31'];
    default: return ['0000-01-01', '9999-12-31'];
  }
}
// search text: every word must be found, in any order, in the remark, category or person; numbers also match the amount
const fold = x => String(x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
function finder(q) {
  const ws = fold(q).split(/\s+/).filter(Boolean).map(w => ({ w, n: /\p{L}/u.test(w) ? '' : w.replace(/[^\d.]/g, '') }));
  return e => { const h = fold([e.note, e.cat, e.pp].filter(Boolean).join('\n')); return ws.every(x => h.includes(x.w) || (x.n && String(e.amt).includes(x.n))); };
}
function applyF(l, f) {
  f = f || flt;
  const [a, z] = rangeOf(f.per, f.from, f.to), q = f.q.trim(), hit = finder(q);
  return l.filter(e => e.date >= a && e.date <= z && (!f.dir || e.dir === f.dir) && (!f.cat || e.cat === f.cat) &&
    (!f.pm || pmKind(e.pm) === f.pm) && (!f.veh || e.veh === f.veh) && (!f.st || (e.status || '') === f.st) &&
    (!q || hit(e)));
}
const isF = () => ['q', 'per', 'dir', 'cat', 'pm', 'veh', 'st'].some(k => flt[k] !== F0[k]);

/* ---------- free-plan limits ---------- */
function blocked(kind) {
  if (!C.ENFORCE_LIMITS || isPremium()) return false;
  const n = { books: all('book').filter(b => roleOf(b) === 'owner').length, vehicles: all('vehicle').length, reminders: all('rem').length }[kind];
  if (n < C.FREE_LIMITS[kind]) return false;
  openSheet(`<h2>${esc(t('limit_title'))}</h2><p>${esc(t('limit_' + kind, { n: C.FREE_LIMITS[kind] }))}</p><p class="note">${esc(t('limit_premium'))}</p><div class="acts"><button data-close>${esc(t('close'))}</button><button class="primary" id="lGo">${esc(t('go_premium'))}</button></div>`, s => { s.querySelector('#lGo').onclick = premiumSheet; });
  return true;
}

/* ---------- vehicles ---------- */
function vehOdo(v) { let m = +v.odo || 0; for (const e of all('entry', v.book)) if (e.veh === v.id && +e.odo > m) m = +e.odo; return m; }
function vstats(v, list) {
  const es = (list || all('entry', v.book)).filter(e => e.veh === v.id);
  const outs = es.filter(e => e.dir === 'out'), ins = es.filter(e => e.dir === 'in');
  const spend = outs.reduce((s, e) => s + e.amt, 0), income = ins.reduce((s, e) => s + e.amt, 0);
  const odos = all('entry', v.book).filter(e => e.veh === v.id).map(e => +e.odo).filter(x => x > 0);
  const now = vehOdo(v), start = Math.min(+v.start || now, ...odos, now), km = now - start;
  const fuel = all('entry', v.book).filter(e => e.veh === v.id && +e.odo > 0 && +e.qty > 0).sort((a, b) => a.odo - b.odo);
  let kmL = null;
  if (fuel.length > 1) { const d = fuel[fuel.length - 1].odo - fuel[0].odo, q = fuel.slice(1).reduce((s, e) => s + (+e.qty), 0); if (d > 0 && q > 0) kmL = d / q; }
  const svc = sorted(all('entry', v.book).filter(e => e.veh === v.id && e.svc)).pop();
  return { spend, income, now, km, kmL, cpk: km > 0 ? spend / km : null, svc };
}
/* ---------- distance by date: odometer readings on entries plus "Update odometer" history ---------- */
function odoReads(v) {
  const r = all('entry', v.book).filter(e => e.veh === v.id && +e.odo > 0 && counts(e) && e.date).map(e => ({ d: e.date, o: +e.odo }));
  (v.reads || []).forEach(x => { if (x && x.d && +x.o > 0) r.push({ d: x.d, o: +x.o }); });
  if (v.sd && +v.start > 0) r.push({ d: v.sd, o: +v.start });
  return r.sort((a, b) => a.d.localeCompare(b.d) || a.o - b.o);
}
const dayN = d => Math.round(new Date(d + 'T12:00').getTime() / 864e5);
// distance covered between two dates (inclusive)
function distBetween(rs, a, z) {
  let base = null, end = null;
  for (const x of rs) {
    if (x.d < a) base = Math.max(base ?? 0, x.o);
    else if (x.d <= z) { end = Math.max(end ?? 0, x.o); if (base === null) base = x.o; }
  }
  if (base === null || end === null) return 0;
  return Math.max(0, end - base);
}
// recent average per day: from the last reading at least 90 days old (or the first reading) to the latest one
function avgPerDay(rs) {
  if (rs.length < 2) return null;
  const last = rs[rs.length - 1], cut = dayN(today()) - 90;
  let first = rs[0];
  for (const x of rs) if (dayN(x.d) <= cut) first = x;
  const days = dayN(last.d) - dayN(first.d);
  return days >= 1 && last.o > first.o ? (last.o - first.o) / days : null;
}
function fleetRow(v) {
  const rs = odoReads(v), [a, z] = monthRange(0), s = vstats(v);
  return { v, month: distBetween(rs, a, z), avg: avgPerDay(rs), s, u: uOf(v) };
}
function fleetHtml(b, vs) {
  if (vs.length < 2) return '';
  const rows = vs.map(fleetRow), cu = b.currency, one = rows.every(r => r.u === rows[0].u), u = rows[0].u;
  const cpk = r => r.s.cpk ? money(Math.round(r.s.cpk / distOut(1, r.u) * 100) / 100, cu) : '—';
  let h = `<div class="card fleet"><h3>${esc(t('fleet_sum'))}</h3><div class="ftab"><table><thead><tr><th>${esc(t('vehicle'))}</th><th>${esc(t('this_month'))}</th><th>${esc(t('veh_avg'))}</th><th>${esc(t('cost_per', { u: one ? dU(u) : 'km' }))}</th></tr></thead><tbody>`;
  rows.forEach(r => { h += `<tr><td>${esc(r.v.name)}</td><td>${r.month ? showDist(r.month, r.u) : '—'}</td><td>${r.avg ? showDist(r.avg, r.u) : '—'}</td><td>${cpk(r)}</td></tr>`; });
  if (one) {
    const m = rows.reduce((x, r) => x + r.month, 0), av = rows.reduce((x, r) => x + (r.avg || 0), 0), sp = rows.reduce((x, r) => x + r.s.spend, 0), km = rows.reduce((x, r) => x + (r.s.km || 0), 0);
    h += `<tr class="tot"><td>${esc(t('fleet_total'))}</td><td>${m ? showDist(m, u) : '—'}</td><td>${av ? showDist(av, u) : '—'}</td><td>${km > 0 ? money(Math.round(sp / km / distOut(1, u) * 100) / 100, cu) : '—'}</td></tr>`;
  }
  h += `</tbody></table></div><p class="sub">${esc(t('fleet_note'))}</p><div class="tools"><button data-act="fleetCsv">${esc(t('fleet_csv'))}</button></div></div>`;
  return h;
}
function fleetCSV(b) {
  const q = x => '"' + String(x ?? '').replace(/"/g, '""') + '"', [a, z] = monthRange(0), [la, lz] = monthRange(-1);
  const rows = [[t('vehicle'), t('plate'), t('dist_unit'), t('odometer'), t('this_month') + ` (${a} – ${z})`, `${la} – ${lz}`, t('veh_avg'), t('fuel_economy'), t('total_spent'), t('cost_per', { u: 'unit' })]];
  all('vehicle', b.id).forEach(v => {
    const rs = odoReads(v), s = vstats(v), u = uOf(v), avg = avgPerDay(rs), r1 = n => n ? Math.round(distOut(n, u)) : '';
    rows.push([v.name, v.plate || '', dU(u), r1(s.now), r1(distBetween(rs, a, z)), r1(distBetween(rs, la, lz)), avg ? Math.round(distOut(avg, u) * 10) / 10 : '', s.kmL ? econ(s.kmL) : '', s.spend, s.cpk ? Math.round(s.cpk / distOut(1, u) * 100) / 100 : '']);
  });
  download(safeName(b.name) + ' fleet ' + today() + '.csv', '\ufeff' + rows.map(r => r.map(q).join(',')).join('\r\n'), 'text/csv');
}
function remState(r) {
  const v = items[r.veh], odo = v ? vehOdo(v) : 0, why = [];
  let st = 'ok';
  if (r.dueDate) {
    const d = Math.round((pd(r.dueDate) - pd(today())) / 864e5);
    if (d < 0) { st = 'over'; why.push(t('days_over', { n: -d })); }
    else { if (d <= C.DUE_SOON_DAYS && st !== 'over') st = 'soon'; why.push(d === 0 ? t('due_today') : t('due_on', { d: fmtDate(r.dueDate), n: d })); }
  }
  if (r.dueKm) {
    const left = r.dueKm - odo;
    const u = uOf(v);
    if (left < 0) { st = 'over'; why.push(t('dist_over', { n: showDist(-left, u) })); }
    else { if (left <= C.DUE_SOON_KM && st !== 'over') st = 'soon'; why.push(t('dist_left', { at: showDist(r.dueKm, u), n: showDist(left, u) })); }
  }
  return { st, why: why.join(' · ') };
}
const dueRems = () => all('rem').filter(r => { const b = items[r.book]; return b && b.vehicles && !b.archived && remState(r).st !== 'ok'; });

/* ---------- render ---------- */
function status() {
  const p = $('#pill'), off = !navigator.onLine, anyCloud = me && all('book').some(b => b.cloud);
  p.textContent = anyCloud ? (off ? t('st_cloud_off') : syncPending ? t('st_syncing') : t('st_synced')) : (off ? t('st_offline') : t('st_device'));
  p.classList.toggle('off', off);
  const b = cur && items[cur], s = $('#tsub'); if (!b) return;
  const n = b.cloud && shared(b) ? Object.keys(b.members || {}).length : 0;
  s.textContent = (b.cloud ? t(off ? 'st_cloud_off' : syncPending ? 'st_syncing' : 'st_synced') : t(off ? 'st_offline' : 'st_device')) + (n > 1 ? ' · ' + t('members') + ': ' + nf.format(n) : '');
  s.classList.toggle('off', off);
}
let rT = 0;
const soon = () => { cancelAnimationFrame(rT); rT = requestAnimationFrame(render); };
function render() { quick(draw); }
function draw() {
  status();
  if (cur && !items[cur]) cur = null;
  const inBook = !!cur;
  $('#vBooks').hidden = inBook || view !== 'books';
  $('#vBook').hidden = !inBook;
  $('#vReports').hidden = inBook || view !== 'reports';
  $('#vSettings').hidden = inBook || view !== 'settings';
  $('#bnav').hidden = inBook;
  $('#back').hidden = !inBook;
  $('#bmenu').hidden = !inBook;
  $('#bPdf').hidden = !inBook;
  $('#bShare').hidden = !inBook || !(items[cur].cloud || cloudOn);
  $('#tsub').hidden = !inBook; $('#pill').hidden = inBook;
  $('.top').classList.toggle('inb', inBook);
  document.querySelectorAll('#bnav button').forEach(x => x.classList.toggle('on', x.dataset.v === view));
  if (inBook) renderBook();
  else if (view === 'books') renderBooks();
  else if (view === 'reports') renderReports();
  else if (lastView !== 'settings') renderSettings();
  lastView = inBook ? 'book' : view;
}

function renderBooks() {
  $('#ttl').textContent = C.APP_NAME;
  const bl = bookList(), act = bl.filter(b => !b.archived), arch = bl.filter(b => b.archived);
  const per = S.homePer === 'today' ? 'all' : S.homePer || 'month', wd0 = (new Date().getDay() + 6) % 7;
  const [a, z] = per === 'all' ? ['', '9999'] : per === 'year' ? [today().slice(0, 4) + '-01-01', today().slice(0, 4) + '-12-31'] : per === 'week' ? [addDays(-wd0), addDays(6 - wd0)] : monthRange(0), byC = {};
  $('#hPer').innerHTML = [['all', t('all_time')], ['week', t('this_week')], ['month', t('this_month')], ['year', t('this_year')]].map(([k, l]) => `<button type="button" data-per="${k}" class="${k === per ? 'on' : ''}" aria-pressed="${k === per}">${esc(l)}</button>`).join('');
  for (const e of all('entry')) {
    const b = items[e.book];
    if (!b || b.archived || !inTotal(b) || e.xfer || e.bf || !counts(e) || e.date < a || e.date > z || !dirsOf(b).includes(e.dir)) continue;
    const c = b.currency || S.currency;
    byC[c] = byC[c] || { i: 0, o: 0 };
    if (e.dir === 'in') byC[c].i += e.amt; else byC[c].o += e.amt;
  }
  const cs = Object.keys(byC), main = cs.includes(S.currency) || !cs.length ? S.currency : cs[0], m = byC[main] || { i: 0, o: 0 };
  $('#hNet').textContent = money(m.i - m.o, main);
  $('#hIn').textContent = money(m.i, main);
  $('#hOut').textContent = money(m.o, main);
  const cnt = act.filter(inTotal), skip = act.length - cnt.length;
  $('#hN').textContent = skip ? t('n_of_t', { n: nf.format(cnt.length), t: nf.format(act.length) }) : nf.format(cnt.length);
  $('#hBk').disabled = !act.length;
  $('#hTtl').textContent = t(skip ? 'this_month_counted' : 'this_month_all');
  $('#hOther').innerHTML = cs.filter(c => c !== main).map(c => `<span>${esc(c)}: ${esc(t('in_short'))} ${money(byC[c].i, c)} · ${esc(t('out_short'))} ${money(byC[c].o, c)}</span>`).join('') + (skip ? `<button type="button" id="hSkip">${esc(t(skip === 1 ? 'not_counted_1' : 'not_counted_n', { n: skip }))}</button>` : '');
  let al = '';
  const due = dueRems();
  const pend = all('entry').filter(e => e.status === 'pending' && items[e.book] && isOwnerB(items[e.book]) && !items[e.book].archived).length;
  if (pend) al += `<div class="alert"><span><b>${esc(t('pending_alert', { n: pend }))}</b></span></div>`;
  if (due.length) al += `<div class="alert"><span><b>${esc(t('rem_alert', { n: due.length }))}</b> ${due.slice(0, 3).map(r => esc(r.title)).join(', ')}${due.length > 3 ? '…' : ''}</span></div>`;
  if (all('entry').filter(e => items[e.book] && !items[e.book].cloud).length >= 5 && Date.now() - (S.lastBackup || 0) > C.BACKUP_NUDGE_DAYS * 864e5) al += `<div class="alert"><span>${esc(S.lastBackup ? t('backup_nudge_old', { d: ago(S.lastBackup) }) : t('backup_nudge'))}</span><button id="nudgeBk">${esc(t('backup_now'))}</button></div>`;
  if (IS_IOS && !STANDALONE && !S.iosHintOff) al += `<div class="alert" style="background:var(--mist);color:var(--gd)"><span>${esc(t('install_ios'))}</span><button id="iosOk">${esc(t('ok'))}</button></div>`;
  if (installEvt) al += `<div class="alert" style="background:var(--mist);color:var(--gd)"><span>${esc(t('install_hint'))}</span><button id="instBtn2">${esc(t('install'))}</button></div>`;
  $('#hAlert').innerHTML = al;
  const row = b => {
    const h = headline(b, modeEntries(b));
    const nm = Object.keys(b.members || {}).length, sh = shared(b);
    const sub = (sh ? esc(t('n_members', { n: nf.format(nm) })) + ' · ' : '') + esc(t('updated', { t: ago(lastTs(b.id) || b.created || b.upd) }));
    return `<li class="book bk2"><span class="ic${sh ? ' pp' : ''}">${sh ? ICON_PEOPLE : b.vehicles ? ICON_CAR : ICON_BOOK}</span><div class="nm" data-open="${esc(b.id)}" role="button" tabindex="0"><div class="r1"><b>${esc(b.name)}</b><span class="amt ${h.c}">${money(h.v, b.currency)}</span></div><span class="sub">${sub}</span></div><button class="dots" data-menu="${esc(b.id)}" aria-label="${esc(t('book_options'))}">⋮</button></li>`;
  };
  // search and sort
  $('#bkBar').hidden = bl.length < 2; $('#bkQ').placeholder = t('search_all_ph'); $('#vBooks').classList.toggle('srch', !$('#bkQ').hidden && !$('#bkBar').hidden);
  const so = S.bookSort || 'recent';
  fillSel('#bkSort', [['recent', t('sort_recent')], ['name', t('sort_name')], ['high', t('sort_high')], ['low', t('sort_low')]], so);
  const q = $('#bkBar').hidden ? '' : bkQ.trim(), qw = fold(q).split(/\s+/), match = b => !q || qw.every(w => fold(b.name).includes(w));
  const sv = b => { const h = headline(b, modeEntries(b)); return h.c === 'out' ? -Math.abs(h.v) : h.v; };
  const srt = l => so === 'name' ? l.slice().sort((a, b) => a.name.localeCompare(b.name, NL, { sensitivity: 'base' })) : so === 'high' ? l.slice().sort((a, b) => sv(b) - sv(a)) : so === 'low' ? l.slice().sort((a, b) => sv(a) - sv(b)) : l;
  const shownA = srt(act.filter(match));
  if (q) $('#books').innerHTML = shownA.map(row).join('');
  else {
    const gs = grpNames(), opened = S.grpOpen || [];
    const ghead = g => {
      const mem = srt(grpBooks(g)), r = grpSums(g), m = r.by[r.main], open = opened.includes(g), cnt = mem.filter(inTotal).length;
      const tot = cnt === mem.length ? '' : ' · ' + t(cnt ? 'grp_some_counted' : 'not_in_total', { n: cnt });
      const others = r.cs.slice(1).map(c => `<small class="go">${esc(c)}: ${esc(t('in_short'))} ${money(r.by[c].i, c)} · ${esc(t('out_short'))} ${money(r.by[c].o, c)} · ${esc(t('balance'))} ${money(r.by[c].n, c)}</small>`).join('');
      return `<li class="grp${open ? ' open' : ''}"><div class="gh" data-gtog="${grpIdx(g)}" role="button" tabindex="0" aria-expanded="${open}"><span class="chev" aria-hidden="true">›</span><span class="gnm"><b>${esc(g)}</b><small>${esc(t(mem.length === 1 ? 'grp_books_1' : 'grp_books_n', { n: mem.length }))}${esc(tot)} · ${esc(t('all_time'))}</small></span><button class="dots" data-gmenu="${grpIdx(g)}" aria-label="${esc(t('grp_options'))}">⋮</button></div>
${open ? `<div class="gk"><div><span>${esc(t('money_in'))}</span><b class="in">${money(m.i, r.main)}</b></div><div><span>${esc(t('money_out'))}</span><b class="out">${money(m.o, r.main)}</b></div><div><span>${esc(t('balance'))}</span><b class="${m.n < 0 ? 'out' : 'in'}">${money(m.n, r.main)}</b></div></div>${others}` : ''}</li>` + (open ? mem.map(b => row(b).replace('<li class="book bk2">', '<li class="book bk2 ing">')).join('') : '');
    };
    // with two or more groups, one line shows or hides them all; the choice is remembered on this phone
    const many = gs.length > 1, gOpen = !many || !S.grpHide;
    const oth = shownA.filter(b => !grpOf(b) || !gs.includes(grpOf(b))), oOpen = !gs.length || !S.othHide;
    $('#books').innerHTML = (many ? `<li class="gall"><div class="rech" id="grpT" role="button" tabindex="0" aria-expanded="${gOpen}"><span class="chev" aria-hidden="true">›</span><b>${esc(t('grp_all', { n: nf.format(gs.length) }))}</b></div></li>` : '') + (gOpen ? gs.map(ghead).join('') : '') + (gs.length && oth.length ? `<li class="gall"><div class="rech" id="othT" role="button" tabindex="0" aria-expanded="${oOpen}"><span class="chev" aria-hidden="true">›</span><b>${esc(t('grp_other_n', { n: nf.format(oth.length) }))}</b></div></li>` : '') + (oOpen ? oth.map(row).join('') : '');
  }
  $('#hEmpty').hidden = bl.length > 0;
  // quick add and recent transactions
  const qi = quickBooks('in'), qo = quickBooks('out');
  $('#qAdd').hidden = !qi.length && !qo.length;
  $('#qIn').hidden = !qi.length; $('#qIn').textContent = '+ ' + t('money_in');
  $('#qOut').hidden = !qo.length; $('#qOut').textContent = '− ' + t('money_out');
  $('#qPasteW').hidden = !qi.length && !qo.length; $('#qPaste').textContent = '📋 ' + t('paste_alert');
  const reRow = e => { const b = items[e.book]; return `<div class="ent" data-re="${esc(e.id)}" role="button" tabindex="0"><div class="note">${esc(e.note || e.cat || t('no_remark'))}</div><div class="amt ${e.dir}${counts(e) ? '' : ' muted'}">${e.dir === 'in' ? '+' : '−'}${money(e.amt, b.currency)}</div><div class="meta">${esc(b.name)} · ${esc(fmtDate(e.date))}</div></div>`; };
  // searching: entries from every book that is not archived, newest first
  const hit = finder(q), found = q ? all('entry').filter(e => { const b = items[e.book]; return b && !b.archived && dirsOf(b).includes(e.dir) && hit(e); }).map(e => [ekey(e), e]).sort((x, y) => x[0] < y[0] ? 1 : x[0] > y[0] ? -1 : 0).map(x => x[1]) : [];
  $('#bkNone').hidden = !q || shownA.length > 0 || found.length > 0;
  $('#bkNone').textContent = t('no_found', { q });
  if (!$('#bkQ').hidden && !$('#bkBar').hidden) { $('#hRecent').innerHTML = found.length ? `<div class="bkbar"><b>${esc(t('entries'))}</b></div>` + (found.length > 50 ? `<p class="count">${esc(t('showing', { n: 50, t: nf.format(found.length) }))}</p>` : '') + found.slice(0, 50).map(reRow).join('') : ''; return; }
  const td0 = today(), rec = newest(all('entry').filter(e => { const b = items[e.book]; return b && !b.archived && !e.bf && e.status !== 'rejected' && e.date <= td0; }), 5);
  $('#hRecent').innerHTML = loanHomeHtml() + (rec.length ? `<div class="rech" id="recT" role="button" tabindex="0" aria-expanded="${!!S.recOpen}"><span class="chev" aria-hidden="true">›</span><b>${esc(t('recent'))}</b></div>` + (S.recOpen ? rec.map(reRow).join('') : '') : '');
  $('#arch').innerHTML = arch.length ? `<div class="tools"><button id="archT">${esc(t(showArch ? 'hide_archived' : 'show_archived', { n: arch.length }))}</button></div>${showArch ? `<ul class="list">${srt(arch.filter(match)).map(row).join('')}</ul>` : ''}` : '';
}

/* ---------- savings goal: progress is the book's balance ---------- */
function goalInfo(b) {
  const g = b.goal; if (!g || !(g.amt > 0) || b.mode === 'out') return null;
  const s = sums(modeEntries(b)), have = b.mode === 'in' ? s.i : s.n, pct = Math.max(0, Math.min(100, have / g.amt * 100)), togo = Math.max(0, Math.round((g.amt - have) * 100) / 100);
  let perM = 0, late = false;
  if (g.date && togo > 0) {
    const td = today();
    if (g.date < td) late = true;
    else perM = togo / Math.max(1, Math.ceil((new Date(g.date + 'T00:00') - new Date(td + 'T00:00')) / 864e5 / 30.44));
  }
  return { g, have, pct, togo, perM, late };
}
function goalHtml(b) {
  const x = goalInfo(b); if (!x) return '';
  const c = b.currency, sub = x.togo <= 0 ? t('goal_done') : [t('goal_togo', { x: money(x.togo, c) }), x.g.date ? t('goal_by', { d: fmtDate(x.g.date) }) : '', x.late ? t('goal_late') : x.perM ? t('goal_pm', { x: money(Math.ceil(x.perM), c) }) : ''].filter(Boolean).join(' · ');
  return `<div class="goal" role="button" tabindex="0"><div>🎯 ${esc(t('goal_line', { x: money(x.g.amt, c), p: Math.floor(x.pct) }))}</div><div class="gt"><i style="width:${x.pct.toFixed(1)}%"></i></div><small>${esc(sub)}</small></div>`;
}
function goalForm(id) {
  const b = items[id], g = b.goal || {};
  openSheet(`<form id="gf" novalidate><h2>${esc(t('goal_title'))}</h2><p class="note">${esc(t('goal_note'))}</p>
<label class="f">${esc(t('goal_amt'))} (${esc(b.currency)})<input id="gA" inputmode="decimal" value="${g.amt || ''}" data-focus></label>
<label class="f">${esc(t('goal_date'))}<input type="date" id="gD" value="${esc(g.date || '')}"></label>
<p class="err" id="gE"></p><div class="acts">${g.amt ? `<button type="button" class="danger" id="gR">${esc(t('goal_rm'))}</button>` : ''}<button type="button" data-close>${esc(t('cancel'))}</button><button class="primary">${esc(t('save'))}</button></div></form>`, s => {
    s.querySelector('#gf').onsubmit = ev => {
      ev.preventDefault();
      const a = num(val(s, 'gA')), dt = val(s, 'gD') || '';
      if (!(a > 0)) { s.querySelector('#gE').textContent = t('err_amount'); return; }
      closeSheet(); put(Object.assign({}, b, { goal: { amt: a, date: dt } }), t('log_settings')); toast(t('goal_saved'));
    };
    const r = s.querySelector('#gR'); if (r) r.onclick = () => { closeSheet(); put(Object.assign({}, b, { goal: null }), t('log_settings')); toast(t('goal_removed')); };
  });
}

/* ---------- loans and credit: who owes whom ---------- */
// Entries with a person's name count towards that person: money out to them = they owe you, money in from them = less owed (or you owe them)
const ppKey = s => String(s || '').trim().toLowerCase().replace(/\s+/g, ' ');
function people(bid, skipId) {
  const m = {};
  sorted(all('entry', bid)).forEach(e => {
    if (!e.pp || e.id === skipId || !counts(e)) return;
    const k = ppKey(e.pp), x = m[k] = m[k] || { key: k, name: '', bal: 0, n: 0, last: '' };
    if (!x.name) x.name = String(e.pp).trim(); x.bal = Math.round((x.bal + (e.dir === 'out' ? e.amt : -e.amt)) * 100) / 100; x.n++; if (e.date > x.last) x.last = e.date;
  });
  return m;
}
const ppOpen = x => Math.abs(x.bal) >= 0.005;
const ppLine = (bal, name, c) => Math.abs(bal) < 0.005 ? t('pp_settled', { p: name }) : bal > 0 ? t('pp_owes_you', { p: name, x: money(bal, c) }) : t('pp_you_owe', { p: name, x: money(-bal, c) });
function loanTotals(bid) { let i = 0, o = 0; Object.values(people(bid)).forEach(x => { if (!ppOpen(x)) return; if (x.bal > 0) i += x.bal; else o -= x.bal; }); return { i, o }; }
function goBook(bid) { if (cur !== bid) openBook(bid); }
function loansSheet(bid) {
  const b = items[bid], list = Object.values(people(bid)).sort((a, z) => Math.abs(z.bal) - Math.abs(a.bal) || z.last.localeCompare(a.last));
  const open = list.filter(ppOpen), done = list.filter(x => !ppOpen(x)), tot = loanTotals(bid), c = b.currency;
  const row = x => `<li class="ent" data-pp="${esc(x.key)}" role="button" tabindex="0"><div class="note">${esc(x.name)}</div><div class="amt ${x.bal > 0.004 ? 'in' : x.bal < -0.004 ? 'out' : 'muted'}">${ppOpen(x) ? money(Math.abs(x.bal), c) : '✓'}</div><div class="meta">${esc(t(x.bal > 0.004 ? 'pp_owes_you_s' : x.bal < -0.004 ? 'pp_you_owe_s' : 'pp_settled_s'))} · ${esc(fmtDate(x.last))}</div></li>`;
  openSheet(`<h2>${esc(t('pp_title'))}</h2><p class="note">${esc(b.name)}</p>
${list.length ? `<div class="pptot"><div><span>${esc(t('pp_owed_total'))}</span><b class="in">${money(tot.i, c)}</b></div><div><span>${esc(t('pp_owe_total'))}</span><b class="out">${money(tot.o, c)}</b></div></div>` : `<p class="note">${esc(t('pp_empty'))}</p>`}
${open.length ? `<ul class="list">${open.map(row).join('')}</ul>` : ''}
${done.length ? `<details class="ppdone"><summary>${esc(t('pp_settled_n', { n: done.length }))}</summary><ul class="list">${done.map(row).join('')}</ul></details>` : ''}
<div class="acts"><button data-close>${esc(t('close'))}</button>${canEdit(b) ? `<button class="primary" id="ppNew">${esc(t('pp_new'))}</button>` : ''}</div>`, s => {
    s.querySelectorAll('[data-pp]').forEach(el => el.onclick = () => personSheet(bid, el.dataset.pp));
    const nb = s.querySelector('#ppNew'); if (nb) nb.onclick = () => { closeSheet(); goBook(bid); setTimeout(() => entryForm(dirsOf(b).includes('out') ? 'out' : dirsOf(b)[0], null, { _pp: 1 }), 60); };
  });
}
function personSheet(bid, key) {
  const b = items[bid], x = people(bid)[key]; if (!x) return;
  const c = b.currency, ds = dirsOf(b), back = x.bal > 0.004 ? 'in' : x.bal < -0.004 ? 'out' : '';
  const es = sorted(all('entry', bid).filter(e => ppKey(e.pp) === key)).reverse();
  openSheet(`<h2>${esc(x.name)}</h2><p class="ppbig ${x.bal > 0.004 ? 'in' : x.bal < -0.004 ? 'out' : ''}">${esc(ppLine(x.bal, x.name, c))}</p>
<ul class="list">${es.map(e => `<li class="ent" data-pe="${esc(e.id)}" role="button" tabindex="0"><div class="note">${esc(e.note || e.cat || t(e.dir === 'out' ? 'pp_gave' : 'pp_got'))}</div><div class="amt ${e.dir}${counts(e) ? '' : ' muted'}">${e.dir === 'in' ? '+' : '−'}${money(e.amt, c)}</div><div class="meta">${esc(fmtDate(e.date))} · ${esc(t(e.dir === 'out' ? 'pp_gave' : 'pp_got'))}</div></li>`).join('')}</ul>
<div class="acts col">${canEdit(b) && back && ds.includes(back) ? `<button class="primary" id="ppRep">${esc(t(back === 'in' ? 'pp_rec_in' : 'pp_rec_out'))}</button>` : ''}${back === 'in' ? `<button id="ppRem">💬 ${esc(t('pp_remind'))}</button>` : ''}${canEdit(b) ? `<button id="ppMore">${esc(t('pp_more', { p: x.name }))}</button>` : ''}<button id="ppBack">${esc(t('back'))}</button></div>`, s => {
    s.querySelectorAll('[data-pe]').forEach(el => el.onclick = () => { const e = items[el.dataset.pe]; if (!e) return; closeSheet(); goBook(bid); setTimeout(() => entryView(e), 60); });
    const on = (k, f) => { const el = s.querySelector('#' + k); if (el) el.onclick = f; };
    on('ppRep', () => { closeSheet(); goBook(bid); setTimeout(() => entryForm(back, null, { amt: Math.abs(x.bal), pp: x.name, note: t('pp_repay') }), 60); });
    on('ppMore', () => { closeSheet(); goBook(bid); setTimeout(() => entryForm(ds.includes('out') ? 'out' : ds[0], null, { pp: x.name }), 60); });
    on('ppBack', () => loansSheet(bid));
    on('ppRem', async () => {
      const msg = t('pp_remind_msg', { p: x.name, x: money(x.bal, c) });
      try { if (navigator.share) { await navigator.share({ text: msg }); return; } } catch (er) { if (er && er.name === 'AbortError') return; }
      try { await navigator.clipboard.writeText(msg); toast(t('pp_copied')); } catch (er) { toast(msg); }
    });
  });
}
let loanBooks = [];
function loansHome() {
  if (loanBooks.length === 1) return loansSheet(loanBooks[0]);
  openSheet(`<h2>${esc(t('pp_title'))}</h2><div class="acts col">${loanBooks.map(id => { const b = items[id], tt = loanTotals(id); return `<button data-lb="${esc(id)}">${esc(b.name)} · <span class="in">${money(tt.i, b.currency)}</span> / <span class="out">${money(tt.o, b.currency)}</span></button>`; }).join('')}<button data-close>${esc(t('close'))}</button></div>`, s => {
    s.querySelectorAll('[data-lb]').forEach(el => el.onclick = () => loansSheet(el.dataset.lb));
  });
}
function loanHomeHtml() {
  const lo = {}; loanBooks = [];
  all('book').filter(b => !b.archived).forEach(b => { const tt = loanTotals(b.id); if (!tt.i && !tt.o) return; loanBooks.push(b.id); const x = lo[b.currency] = lo[b.currency] || { i: 0, o: 0 }; x.i += tt.i; x.o += tt.o; });
  if (!loanBooks.length) return '';
  const part = k => Object.entries(lo).filter(([, v]) => v[k]).map(([cc, v]) => money(v[k], cc)).join(' + ');
  const pi = part('i'), po = part('o');
  return `<div class="hloan" id="hLoan" role="button" tabindex="0"><b>👤 ${esc(t('pp_title'))}</b><span>${pi ? `<span class="in">${esc(t('pp_owed_total'))}: ${pi}</span>` : ''}${pi && po ? ' · ' : ''}${po ? `<span class="out">${esc(t('pp_owe_total'))}: ${po}</span>` : ''}</span></div>`;
}

/* ---------- bank alerts: paste an SMS or email alert to fill in an entry ---------- */
// Reads a bank debit/credit alert (SMS or email text) and returns what it can
function parseAlert(raw, loose) {
  const s = String(raw || '').replace(/\u00a0/g, ' ').replace(/[ \t]+/g, ' ').trim();
  if (!s) return null;
  const MON = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
  const p2 = n => String(n).padStart(2, '0');
  // amount: prefer "Amt/Amount", then a currency sign
  let m = s.match(/\b(?:amt|amount|amnt|value)\b\s*[:=\-]?\s*(?:ngn|ghs|kes|usd|n|₦|\$|£|€|[^\d\s\n]{1,3})?\s*([\d,]*\d(?:\.\d{1,2})?)/i)
    || s.match(/(?:ngn|₦|ghs|kes|usd|\$|£|€)\s*([\d,]+(?:\.\d{1,2})?)/i);
  const amt = m ? parseFloat(m[1].replace(/,/g, '')) : 0;
  if (!(amt > 0) && !loose) return null;
  // money in or out
  const dm = s.match(/\b(debit(?:ed)?|dr|withdrawal|debit alert|purchase|payment|spent|sent|receiver|beneficiary|trf to|transfer to|transferred to)\b/i), cm = s.match(/\b(credit(?:ed)?|cr|deposit|received|reversal|refund|credit alert|sender|trf from|transfer from)\b/i);
  let dir = null;
  if (dm && cm) dir = dm.index < cm.index ? 'out' : 'in'; else if (dm) dir = 'out'; else if (cm) dir = 'in';
  // date and time
  let date = '', time = '';
  let d = s.match(/\b(\d{1,2})[-\/ ]([A-Za-z]{3})[A-Za-z]*[-\/ ,]+(\d{2,4})\b/);
  if (d && MON[d[2].toLowerCase()]) { let y = +d[3]; if (y < 100) y += 2000; date = `${y}-${p2(MON[d[2].toLowerCase()])}-${p2(+d[1])}`; }
  if (!date && (d = s.match(/\b(\d{4})[-\/](\d{1,2})[-\/](\d{1,2})\b/))) date = `${d[1]}-${p2(+d[2])}-${p2(+d[3])}`;
  if (!date && (d = s.match(/\b(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{2,4})\b/))) { let y = +d[3]; if (y < 100) y += 2000; const a = +d[1], b = +d[2]; const day = a > 12 ? a : (b > 12 ? b : a), mon = a > 12 ? b : (b > 12 ? a : b); if (mon >= 1 && mon <= 12) date = `${y}-${p2(mon)}-${p2(day)}`; }
  const tm = s.match(/\b([01]?\d|2[0-3]):([0-5]\d)(?::[0-5]\d)?\s*(am|pm)?\b/i);
  if (tm) { let h = +tm[1]; const ap = (tm[3] || '').toLowerCase(); if (ap === 'pm' && h < 12) h += 12; if (ap === 'am' && h === 12) h = 0; time = `${p2(h)}:${tm[2]}`; }
  // description
  let desc = '';
  const dd = s.match(/\b(?:desc(?:ription)?|des|narration|details|remarks?|ref(?:erence)?)\b\s*[:\-]\s*([\s\S]+?)(?=\s*(?:\b(?:avail(?:able)?(?:\s+bal(?:ance)?)?|bal(?:ance)?|date|time|amt|amount|acc(?:t|ount)?|total)\b\s*[:\-]|$|\n))/i);
  if (dd) desc = cleanDesc(dd[1]);
  return { dir, amt: amt > 0 ? amt : '', date, time, note: desc };
}
function cleanDesc(x) {
  let parts = String(x).replace(/[\r\n]+/g, ' ').split(/[\/|]+/).map(p => p.trim()).filter(Boolean);
  parts = parts.map(p => p.replace(/^(?:REM|TRF|TRANSFER|NIP|FBNMOBILE|MOB|USSD|POS|WEB)\s*:\s*/i, m0 => /POS|WEB|TRF|TRANSFER|NIP|USSD/i.test(m0) ? m0.replace(/\s*:\s*$/, ' ').trim() + ' ' : '').trim())
    .filter(p => p && !(/^[A-Za-z0-9\-]{8,}$/.test(p) && (p.match(/\d/g) || []).length >= 4) && !/^[A-Z]-?\d{3,}$/i.test(p) && !/^\d+$/.test(p));
  let out = parts.join(' · ').replace(/[+.,;:\s]+$/, '').replace(/\s{2,}/g, ' ').trim();
  if (out.length > 60) out = out.slice(0, 60).trim() + '…';
  return out;
}
const CAT_HINTS = [[/salar|\bsal\b|ippis|payroll|pyt.*staff|staff.*pay/i, 'Salary'], [/airtime|\bdata\b|\bmtn\b|\bglo\b|airtel|9mobile|recharge/i, 'Airtime and data'], [/fuel|petrol|filling|diesel/i, 'Fuel'], [/stamp duty|sms alert|\bvat\b|charge|maint(?:enance)? fee|commission/i, 'Charges and fees'], [/dstv|gotv|startimes|aedc|ikedc|ekedc|phcn|electric|prepaid meter|water bill/i, 'Bills'], [/rent\b/i, 'Rent']];
const CAT_HINTS2 = [[/offering|tithe|church|seed|donat|charity|harvest|thanksgiving|zakat|mosque|almsgiv/i, ['Giving', 'Church', 'Offering', 'Tithe', 'Donations', 'Charity']], [/restaurant|eatery|chicken republic|kfc|dominos|food|grocer|supermarket|shoprite|spar\b|market/i, ['Food', 'Groceries', 'Food and groceries', 'Household']], [/uber|bolt|taxi|indrive|transport|bus fare|keke|okada|flight|airline|air peace/i, ['Transport', 'Travel']], [/school|tuition|fees|exam|jamb|waec|neco|book/i, ['Education', 'School fees']], [/hospital|clinic|pharm|medic|drug|lab\b|diagnost|hmo/i, ['Health', 'Medical']], [/shop|jumia|konga|amazon|aliexpress/i, ['Shopping']], [/loan|repay/i, ['Loan']], [/refund|reversal/i, ['Refund']], [/savings|piggyvest|cowrywise|target sav/i, ['Savings']]];
const CAT_STOP = new Set('from via trf transfer nip ussd mob mobile app pos web ref reference narration payment pay paid acct account bank naira the and for to of on in at by with credit debit alert txn transaction ngn'.split(' '));
const catWords = n => String(n || '').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').split(' ').filter(w => w.length > 2 && !CAT_STOP.has(w) && !/^\d+$/.test(w));
// learn from this book's earlier entries: a remark that shares unusual words with past remarks gets the same category
function learnCat(note, cats, bid, dir) {
  if (!bid) return '';
  const past = all('entry', bid).filter(e => e.cat && e.note && (!dir || e.dir === dir) && cats.includes(e.cat)).slice(-400);
  if (!past.length) return '';
  const words = new Set(catWords(note)); if (!words.size) return '';
  const df = {}; past.forEach(e => new Set(catWords(e.note)).forEach(w => df[w] = (df[w] || 0) + 1));
  const score = {};
  past.forEach(e => { let sc = 0; new Set(catWords(e.note)).forEach(w => { if (words.has(w) && df[w] <= Math.max(2, past.length * 0.4)) sc += 1 / df[w]; }); if (sc > 0) score[e.cat] = (score[e.cat] || 0) + sc; });
  let best = '', bs = 0; for (const c in score) if (score[c] > bs) { bs = score[c]; best = c; }
  return bs >= 0.2 ? best : '';
}
const guessCat = (note, cats, bid, dir) => {
  if (!note || !cats || !cats.length) return '';
  const l = learnCat(note, cats, bid, dir); if (l) return l;
  for (const [re, c] of CAT_HINTS) if (re.test(note) && cats.includes(c)) return c;
  for (const [re, list] of CAT_HINTS2) if (re.test(note)) { const c = list.find(x => cats.includes(x)); if (c) return c; }
  // the remark names one of the book's own categories (any language)
  const low = ' ' + String(note).toLowerCase().replace(/[^\p{L}\p{N} ]+/gu, ' ') + ' ';
  for (const c of cats) { const w = String(c).toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(x => x.length > 3); if (w.length && w.some(x => low.includes(' ' + x + ' '))) return c; }
  return '';
};
// bank alerts come from the bank, so default the payment mode to bank transfer
const bankPm = () => pmWord('online');
async function pasteAlertHome(shared) {
  let x = shared || ''; if (!x) try { x = await navigator.clipboard.readText(); } catch (er) { }
  // always go straight to the entry form, filled with whatever could be read; the user checks it and saves
  const p = x ? parseAlert(x, true) : null, dir = (p && p.dir) || 'out';
  if (!quickBooks(dir).length) { toast(t('alert_wrong')); return true; }
  if (!x) toast(t('alert_none')); else if (!p.amt) toast(t('alert_noamt'));
  quickAdd(dir, p ? { dir, amt: p.amt, date: p.date || today(), time: p.time || nowT(), note: p.note, pm: bankPm() || undefined, _guess: p.note, _alert: p.amt ? 1 : undefined } : { pm: bankPm() || undefined });
  return true;
}
// books the user can add money in (or out) to, last used first
function quickBooks(dir) {
  const l = bookList().filter(b => !b.archived && canEdit(b) && dirsOf(b).includes(dir));
  return l.sort((x, y) => (y.id === S.lastBook) - (x.id === S.lastBook));
}
function quickAdd(dir, pre) {
  const l = quickBooks(dir);
  const go = id => { closeSheet(); openBook(id); entryForm(dir, null, pre); };
  if (!l.length) return;
  if (l.length === 1) return go(l[0].id);
  openSheet(`<h2>${esc(t('choose_book'))}</h2><div class="pick">${l.map(b => `<button type="button" data-pk="${esc(b.id)}" class="${b.id === S.lastBook ? 'last' : ''}"><b>${esc(b.name)}</b><small>${esc(dirLabel(b, dir))} · ${esc(b.currency || S.currency)}${grpOf(b) ? ' · ' + esc(grpOf(b)) : ''}</small></button>`).join('')}</div><div class="acts"><button type="button" data-close>${esc(t('cancel'))}</button></div>`, s => {
    s.querySelector('.pick').onclick = ev => { const p = ev.target.closest('[data-pk]'); if (p) go(p.dataset.pk); };
  });
}
function fillSel(sel, opts, val) {
  $(sel).innerHTML = opts.map(([v, l]) => `<option value="${esc(v)}"${v === val ? ' selected' : ''}>${esc(l)}</option>`).join('');
}
const perOpts = withCustom => [['all', t('per_all')], ['month', t('per_month')], ['last', t('per_last')], ['3m', t('per_3m')], ['year', t('per_year')]].concat(withCustom ? [['custom', t('per_custom')]] : []);

/* ---------- which books count towards the overall totals ---------- */
const totN = () => { const l = bookList().filter(b => !b.archived); return t('tot_n', { n: nf.format(l.filter(inTotal).length), t: nf.format(l.length) }); };
function totalsSheet() {
  openSheet(`<h2>${esc(t('tot_title'))}</h2><p class="note">${esc(t('tot_note'))}</p><div id="totL"></div><p class="note">${esc(t('tot_arch'))}</p><div class="acts"><button class="primary" data-close>${esc(t('done'))}</button></div>`, s => {
    const box = s.querySelector('#totL');
    const draw = () => {
      const l = bookList().filter(b => !b.archived).sort((a, b) => (grpOf(a) ? 0 : 1) - (grpOf(b) ? 0 : 1) || grpOf(a).localeCompare(grpOf(b), NL) || String(a.name).localeCompare(String(b.name), NL));
      const row = b => { const h = headline(b, modeEntries(b)); return `<label class="sw tgl"><span>${esc(b.name)}<small>${grpOf(b) ? esc(grpOf(b)) + ' · ' : ''}${money(h.v, b.currency)}</small></span><input type="checkbox" role="switch" data-tb="${esc(b.id)}"${inTotal(b) ? ' checked' : ''}></label>`; };
      const part = (k, m) => m.length ? `<h3 class="toth">${esc(t(k, { n: nf.format(m.length) }))}</h3>${m.map(row).join('')}` : '';
      box.innerHTML = part('tot_in', l.filter(inTotal)) + part('tot_out', l.filter(b => !inTotal(b)));
    };
    box.onchange = ev => {
      const id = ev.target.dataset.tb; if (!id) return;
      S.noTotal = (S.noTotal || []).filter(x => x !== id).concat(ev.target.checked ? [] : [id]);
      saveS(); draw(); render();
      const n = $('#totN'); if (n) n.textContent = totN();
      const again = [...box.querySelectorAll('[data-tb]')].find(x => x.dataset.tb === id); if (again) again.focus({ preventScroll: true });
    };
    draw();
  });
}
/* ---------- filters, all on one sheet ---------- */
const FK = ['per', 'dir', 'cat', 'pm', 'veh', 'st'];
const fOn = () => FK.filter(k => flt[k] !== F0[k]).length;
function filterSheet() {
  const b = items[cur]; if (!b) return;
  const ds = dirsOf(b), vis = all('entry', b.id).filter(e => showAll || ds.includes(e.dir)), d = Object.assign({}, flt);
  const cats = [...new Set(vis.map(e => e.cat).filter(Boolean))].sort(), vs = b.vehicles ? all('vehicle', b.id) : [];
  const G = [['per', t('date_range'), perOpts(true)]];
  if (ds.length > 1 || showAll) G.push(['dir', t('entry_type'), [['', t('all_types')], ['in', dirLabel(b, 'in')], ['out', dirLabel(b, 'out')]]]);
  if (cats.length || d.cat) G.push(['cat', t('category'), [['', t('all_cats')]].concat(cats.map(x => [x, x]))]);
  G.push(['pm', t('pay_mode'), [['', t('all_modes')], ['cash', pmWord('cash')], ['online', pmWord('online')]]]);
  if (vs.length) G.push(['veh', t('vehicle'), [['', t('all_vehicles')]].concat(vs.map(v => [v.id, v.name]))]);
  openSheet(`<h2>${esc(t('filter'))}</h2>${G.map(([k, l, o]) => `<div class="f">${esc(l)}${o.length > 9
    ? `<select data-fs="${k}" aria-label="${esc(l)}">${o.map(([v, n]) => opt(v, n, d[k])).join('')}</select>`
    : `<div class="chips" data-fg="${k}">${o.map(([v, n]) => `<button type="button" data-v="${esc(v)}" class="${v === d[k] ? 'on' : ''}" aria-pressed="${v === d[k]}">${esc(n)}</button>`).join('')}</div>`}</div>${k === 'per' ? `<div class="g2" id="fsC"${d.per === 'custom' ? '' : ' hidden'}><label class="f">${esc(t('from'))}<input type="date" id="fsA" value="${esc(d.from || '')}"></label><label class="f">${esc(t('to'))}<input type="date" id="fsZ" value="${esc(d.to || '')}"></label></div>` : ''}`).join('')}
<div class="acts fsacts"><button type="button" id="fsX">${esc(t('clear_all'))}</button><button type="button" class="primary" id="fsGo"></button></div>`, s => {
    const upd = () => { s.querySelector('#fsGo').textContent = t('show_n', { n: nf.format(applyF(vis, d).length) }); s.querySelector('#fsC').hidden = d.per !== 'custom'; };
    s.querySelectorAll('[data-fg]').forEach(g => { g.onclick = ev => { const c = ev.target.closest('[data-v]'); if (!c) return; d[g.dataset.fg] = c.dataset.v; g.querySelectorAll('button').forEach(x => { x.classList.toggle('on', x === c); x.setAttribute('aria-pressed', x === c); }); upd(); }; });
    s.querySelectorAll('[data-fs]').forEach(x => { x.onchange = () => { d[x.dataset.fs] = x.value; upd(); }; });
    s.querySelector('#fsA').onchange = ev => { d.from = ev.target.value; upd(); };
    s.querySelector('#fsZ').onchange = ev => { d.to = ev.target.value; upd(); };
    const go = f => { flt = f; limit = 200; closeSheet(); render(); };
    s.querySelector('#fsX').onclick = () => go(Object.assign({}, F0, { q: flt.q }));
    s.querySelector('#fsGo').onclick = () => go(d);
    upd();
  });
}
// the share button at the top of a book
function shareBook(id) {
  const b = items[id]; if (!b) return;
  if (b.cloud) { membersSheet(id); return; }
  if (!me) { signInSheet(); return; }
  ask(t('share_move'), t('move_cloud'), async () => { closeSheet(); await moveToCloud([id]); if (items[id] && items[id].cloud && cur === id) membersSheet(id); });
}

function renderBook() {
  const b = items[cur], ds = dirsOf(b);
  $('#ttl').textContent = b.name;
  if (!b.vehicles && sub === 'vehicles') sub = 'entries';
  $('#btabs').hidden = !b.vehicles;
  document.querySelectorAll('#btabs button').forEach(x => x.classList.toggle('on', x.dataset.s === sub));
  $('#pEntries').hidden = sub !== 'entries';
  $('#pVehicles').hidden = sub !== 'vehicles';
  const allE = sorted(all('entry', b.id)), vis = allE.filter(e => showAll || ds.includes(e.dir));
  const hiddenN = allE.length - allE.filter(e => ds.includes(e.dir)).length;
  let bal = 0; const balMap = {};
  vis.forEach(e => { if (counts(e)) bal += e.dir === 'in' ? e.amt : -e.amt; balMap[e.id] = bal; });
  const f = applyF(vis), s = sums(f), c = b.currency;
  const [ma, mz] = monthRange(0), mon0 = sums(vis.filter(e => e.date >= ma && e.date <= mz));
  const filt = isF() ? ' ' + t('filtered') : '';
  let big, label, split;
  if (b.mode === 'in') { label = t('total_collected'); big = money(s.i, c); split = [[t('this_month'), money(mon0.i, c)], [t('entries'), nf.format(f.length)]]; }
  else if (b.mode === 'out') {
    label = t('total_spent'); big = money(s.o, c); split = [[t('this_month'), money(mon0.o, c)]];
    if (b.budget > 0) split.push([t('left_month'), money(b.budget - mon0.o, c)]);
    split.push([t('entries'), nf.format(f.length)]);
  }
  else if (b.mode === 'ie') { label = t('profit_loss'); big = money(s.n, c); split = [[t('income'), money(s.i, c)], [t('expenses'), money(s.o, c)], [t('entries'), nf.format(f.length)]]; }
  else { label = t('net_balance'); big = money(s.n, c); split = [[t('total_in'), money(s.i, c)], [t('total_out'), money(s.o, c)], [t('entries'), nf.format(f.length)]]; }
  $('#bSub').textContent = label + filt;
  $('#bBig').textContent = big;
  $('#bSplit').innerHTML = split.map(([k, v]) => `<div><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join('');
  let gc = $('#bGoal'); if (!gc) { gc = document.createElement('div'); gc.id = 'bGoal'; $('#bSplit').after(gc); gc.onclick = () => { const bb = items[cur]; if (bb && isOwnerB(bb)) goalForm(cur); }; }
  gc.innerHTML = goalHtml(b);
  renderSummary(b, vis, ds);
  // filters
  const fn = fOn(), fb = $('#fBtn');
  fb.classList.toggle('on', fn > 0); fb.querySelector('span').textContent = t('filter') + (fn ? ' · ' + nf.format(fn) : '');
  // buttons
  $('#fab').innerHTML = !canEdit(b) ? '' : ds.map(d => `<button class="${d === 'in' ? 'cin' : 'cout'}" data-dir="${d}">${d === 'in' ? '+' : '−'} ${esc(dirLabel(b, d))}</button>`).join('');
  if (sub === 'entries') renderEntries(b, f, balMap, vis.length, hiddenN);
  else renderVehicles(b);
}

function renderSummary(b, vis, ds) {
  const open = !!S.sumOpen, c = b.currency, btn = $('#bSumT'), box = $('#bSum');
  btn.textContent = t(open ? 'sum_hide' : 'sum_show'); btn.setAttribute('aria-expanded', open);
  box.hidden = !open; if (!open) { box.innerHTML = ''; return; }
  const d = new Date(), td = today(), wd = (d.getDay() + 6) % 7, wk = addDays(-wd), mo = monthRange(0)[0], yr = td.slice(0, 5) + '01-01';
  const rows = [[t('today'), td], [t('this_week'), wk], [t('this_month'), mo], [t('this_year'), yr], [t('all_time'), '']];
  const hasIn = ds.includes('in'), hasOut = ds.includes('out'), both = hasIn && hasOut;
  const head = [''].concat(hasIn ? [dirLabel(b, 'in')] : [], hasOut ? [dirLabel(b, 'out')] : [], both ? [t('balance')] : []);
  const body = rows.map(([l, a]) => { const s = sums(vis.filter(e => (!a || e.date >= a) && e.date <= td || (!a && e.date > td))); const cells = [];
    if (hasIn) cells.push(`<td class="in">${money(s.i, c)}</td>`); if (hasOut) cells.push(`<td class="out">${money(s.o, c)}</td>`); if (both) cells.push(`<td class="${s.n < 0 ? 'out' : ''}">${money(s.n, c)}</td>`);
    return `<tr><th>${esc(l)}</th>${cells.join('')}</tr>`; }).join('');
  box.innerHTML = `<table><thead><tr>${head.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table>`;
}

function renderEntries(b, f, balMap, total, hiddenN) {
  const vn = {}; all('vehicle', b.id).forEach(v => vn[v.id] = v.name);
  const desc = f.slice().reverse();
  let h = `<p class="count">${esc(t('showing', { n: nf.format(desc.length), t: nf.format(total) }))}${isF() ? ` <button type="button" class="link" id="clr">${esc(t('clear_filters'))}</button>` : ''}</p>`, d = '';
  const pendN = all('entry', b.id).filter(e => e.status === 'pending' && (isOwnerB(b) || e.by === (me && me.uid))).length;
  if (pendN) h += `<div class="alert"><span>${esc(t(isOwnerB(b) ? 'pending_owner' : 'pending_mine', { n: pendN }))}</span><button id="revBtn">${esc(t(flt.st === 'pending' ? 'show_all' : 'review'))}</button></div>`;
  const over = budgetRows(b).filter(r => r.pct >= 1);
  if (over.length) h += `<div class="alert"><span>${esc(t('over_budget_banner', { c: over.map(r => r.cat).join(', ') }))}</span></div>`;
  if (hiddenN > 0) h += `<p class="hid">${esc(t(showAll ? 'hidden_shown' : 'hidden_n', { n: hiddenN }))} <button class="link" id="togAll">${esc(t(showAll ? 'hide' : 'show'))}</button></p>`;
  if (!desc.length) h += `<div class="empty">${esc(total ? t('no_match') : t('no_entries'))}</div>`;
  for (const e of desc.slice(0, limit)) {
    if (e.date !== d) { d = e.date; h += `<div class="day"><span>${esc(fmtDate(d))}</span></div>`; }
    const meta = [tm(e.time), shared(b) && e.byName ? esc(t('by_x', { n: whoIs(b, e.by, e.byName) })) : '', e.veh && vn[e.veh] ? esc(vn[e.veh]) : '', e.odo ? showDist(e.odo, uOf(items[e.veh])) : '', e.qty ? nf.format(+volOut(e.qty).toFixed(2)) + ' ' + vU() : ''].filter(Boolean).join(' · ');
    h += `<div class="ent" data-e="${esc(e.id)}" role="button" tabindex="0"><div>${e.status === 'pending' ? `<span class="tag pend">${esc(t('st_pending'))}</span>` : e.status === 'rejected' ? `<span class="tag rej">${esc(t('st_rejected'))}</span>` : ''}${e.hasReceipt ? `<span class="tag c2">${esc(t('receipt'))}</span>` : ''}${e.rid ? `<span class="tag c2">${esc(t('repeat_tag'))}</span>` : ''}${e.xfer ? `<span class="tag c2">${esc(t('transfer'))}</span>` : ''}${e.bf ? `<span class="tag c2">${esc(t('cf_tag'))}</span>` : ''}${e.pm ? `<span class="tag">${esc(pmName(e.pm))}</span>` : ''}${e.cat ? `<span class="tag c2">${esc(e.cat)}</span>` : ''}${e.pp ? `<span class="tag pp">👤 ${esc(e.pp)}</span>` : ''}</div><div class="amt ${e.dir}${counts(e) ? '' : ' muted'}">${e.dir === 'in' ? '+' : '−'}${money(e.amt, b.currency)}</div><div class="note">${esc(e.note || e.cat || t('no_remark'))}</div><div class="bal">${b.mode === 'mixed' ? esc(t('balance')) + ': ' + money(balMap[e.id], b.currency) : ''}</div>${meta ? `<div class="meta">${meta}</div>` : ''}</div>`;
  }
  if (desc.length > limit) h += `<div class="tools"><button id="more">${esc(t('show_more'))}</button></div>`;
  $('#ents').innerHTML = h;
}

function kpis(s, b, u, v) {
  const k = [[t('total_spent'), money(s.spend, b.currency)]];
  if (b.mode !== 'out' && b.mode !== 'in' && s.income) k.push([t('profit_vehicle'), money(s.income - s.spend, b.currency)]);
  if (v) { const rs = odoReads(v), [ma, mz] = monthRange(0), md = distBetween(rs, ma, mz), av = avgPerDay(rs); k.push([t('dist_month'), md ? showDist(md, u) : '—'], [t('veh_avg'), av ? showDist(av, u) : '—']); }
  k.push([t('odometer'), s.now ? showDist(s.now, u) : '—'], [t('fuel_economy'), econ(s.kmL)], [t('cost_per', { u: dU(u) }), s.cpk ? money(Math.round(s.cpk / distOut(1, u) * 100) / 100, b.currency) : '—']);
  return `<div class="kpis">${k.map(([a, v]) => `<div class="kpi"><span>${esc(a)}</span><b>${esc(v)}</b></div>`).join('')}</div>`;
}
function renderVehicles(b) {
  const vs = all('vehicle', b.id), order = { over: 0, soon: 1, ok: 2 };
  const rs = all('rem', b.id).map(r => [r, remState(r)]).sort((a, c) => order[a[1].st] - order[c[1].st]);
  let h = '';
  if (!vs.length) h += `<div class="empty">${esc(t('no_vehicles'))}</div>`;
  for (const v of vs) {
    const s = vstats(v);
    h += `<div class="card"><div class="vh"><div><h3>${esc(v.name)}</h3><p>${esc(v.plate || t('no_plate'))}${s.svc ? ' · ' + esc(t('last_service', { d: fmtDate(s.svc.date) })) : ''}</p></div><span class="ic">${ICON_CAR}</span></div>${kpis(s, b, uOf(v), v)}<div class="btns"${canEdit(b) ? '' : ' hidden'}><button data-act="odo" data-id="${esc(v.id)}">${esc(t('update_odo'))}</button><button data-act="fuel" data-id="${esc(v.id)}">${esc(t('log_fuel'))}</button><button data-act="editVeh" data-id="${esc(v.id)}">${esc(t('edit'))}</button></div></div>`;
  }
  h += fleetHtml(b, vs);
  if (canEdit(b)) h += `<div class="tools"><button class="primary" data-act="addVeh">${esc(t('add_vehicle'))}</button>${vs.length ? `<button data-act="addRem">${esc(t('add_reminder'))}</button>` : ''}</div>`;
  if (vs.length) h += `<div class="card"><h3>${esc(t('service_rems'))}</h3>${rs.length ? rs.map(([r, s]) => `<div class="rem"><span class="dot ${s.st}"></span><div><b>${esc(r.title)}</b><span class="${s.st === 'over' ? 'over' : ''}">${esc(items[r.veh] ? items[r.veh].name : '')} · ${esc(s.why)}</span></div>${canEdit(b) ? `<button data-act="done" data-id="${esc(r.id)}">${esc(t('done'))}</button><button class="dots" data-act="editRem" data-id="${esc(r.id)}" aria-label="${esc(t('edit'))}">⋮</button>` : ''}</div>`).join('') : `<p class="sub">${esc(t('no_rems'))}</p>`}</div>`;
  $('#pVehicles').innerHTML = h;
}

function group(l, key) { const m = {}; l.forEach(e => { if (!counts(e) || e.bf) return; const k = key(e) || t('uncat'); m[k] = (m[k] || 0) + e.amt; }); return Object.entries(m).sort((a, b) => b[1] - a[1]); }
function bars(rows, cls, c) {
  if (!rows.length) return `<p class="sub">${esc(t('nothing_yet'))}</p>`;
  const mx = Math.max(1, ...rows.map(r => r[1]));
  return rows.map(r => `<div class="bar"><div class="bl"><span>${esc(r[0])}</span><b>${money(r[1], c)}</b></div><div class="bt"><i class="${cls}" style="width:${(r[1] / mx * 100).toFixed(1)}%"></i></div></div>`).join('');
}
function renderReports() {
  $('#ttl').textContent = t('reports');
  const bl = bookList().filter(b => !b.archived);
  if (!bl.length) { $('#rBook').hidden = $('#rPer').hidden = true; $('#rBody').innerHTML = `<div class="empty">${esc(t('reports_empty'))}</div>`; return; }
  $('#rBook').hidden = $('#rPer').hidden = false;
  const gs = grpNames();
  if (rptBook && rptBook.startsWith('g:') && !gs.includes(rptBook.slice(2))) rptBook = '';
  if (!rptBook || (!rptBook.startsWith('g:') && (!items[rptBook] || items[rptBook].archived))) rptBook = bl[0].id;
  fillSel('#rBook', gs.map(g => ['g:' + g, t('grp_opt', { g, n: grpBooks(g).length })]).concat(bl.map(b => [b.id, b.name])), rptBook);
  fillSel('#rPer', perOpts(false), rptPer);
  if (rptBook.startsWith('g:')) { renderGroupReport(rptBook.slice(2)); return; }
  const b = items[rptBook], c = b.currency, ds = dirsOf(b), list = modeEntries(b);
  const [a, z] = rangeOf(rptPer), f = list.filter(e => e.date >= a && e.date <= z), s = sums(f);
  if (!list.length) { $('#rBody').innerHTML = `<div class="empty">${esc(t('reports_empty_book'))}</div>`; return; }
  let k;
  if (b.mode === 'in') k = [[t('total_collected'), money(s.i, c)], [t('entries'), nf.format(f.length)], [t('average'), money(f.length ? s.i / f.length : 0, c)]];
  else if (b.mode === 'out') k = [[t('total_spent'), money(s.o, c)], [t('entries'), nf.format(f.length)], [t('average'), money(f.length ? s.o / f.length : 0, c)]];
  else if (b.mode === 'ie') k = [[t('profit_loss'), money(s.n, c)], [t('income'), money(s.i, c)], [t('expenses'), money(s.o, c)]];
  else k = [[t('net_for_period'), money(s.n, c)], [t('total_in'), money(s.i, c)], [t('total_out'), money(s.o, c)]];
  let h = `<div class="card"><h3>${esc(b.name)}</h3><p class="sub">${esc(perOpts(false).find(p => p[0] === rptPer)[1])}</p><div class="kpis">${k.map(([x, v]) => `<div class="kpi"><span>${esc(x)}</span><b>${esc(v)}</b></div>`).join('')}</div></div>`;
  const outs = f.filter(e => e.dir === 'out'), ins = f.filter(e => e.dir === 'in');
  if (ds.includes('out')) h += budgetHtml(b);
  if (ds.includes('out')) { const top = group(outs, e => e.cat)[0]; h += `<div class="card"><h3>${esc(top ? t('biggest_cost', { c: top[0] }) : t('no_spending'))}</h3><p class="sub">${esc(t('out_by_cat', { x: dirLabel(b, 'out') }))}</p>${bars(group(outs, e => e.cat), '', c)}</div>`; }
  if (ds.includes('in')) h += `<div class="card"><h3>${esc(t('in_by_cat', { x: dirLabel(b, 'in') }))}</h3>${bars(group(ins, e => e.cat), 'g', c)}</div>`;
  const ms = [], d0 = new Date();
  for (let i = 5; i >= 0; i--) { const [ma, mz] = monthRange(-i); ms.push([mon(new Date(ma + 'T00:00')), sums(list.filter(e => e.date >= ma && e.date <= mz))]); }
  const mx = Math.max(1, ...ms.map(m => Math.max(ds.includes('in') ? m[1].i : 0, ds.includes('out') ? m[1].o : 0)));
  h += `<div class="card"><h3>${esc(t('six_months'))}</h3><p class="sub">${esc(ds.length > 1 ? t('six_legend') : '')}</p>${ms.map(([lbl, m]) => {
    const bi = ds.includes('in') ? `<div class="bt"><i class="g" style="width:${(m.i / mx * 100).toFixed(1)}%"></i></div>` : '';
    const bo = ds.includes('out') ? `<div class="bt"><i style="width:${(m.o / mx * 100).toFixed(1)}%"></i></div>` : '';
    const txt = b.mode === 'in' ? t('collected_x', { x: money(m.i, c) }) : b.mode === 'out' ? t('spent_x', { x: money(m.o, c) }) : t('in_out_net', { i: money(m.i, c), o: money(m.o, c), n: money(m.n, c), l: b.mode === 'ie' ? t('profit') : t('net') });
    return `<div class="mrow"><b>${esc(lbl)}</b><div>${bi}${bo}</div><small>${esc(txt)}</small></div>`;
  }).join('')}</div>`;
  h += `<div class="tools"><button id="rPdf" class="primary">${esc(t('pdf_statement'))}</button></div>`;
  h += `<div class="card"><h3>${esc(t('by_pay_mode'))}</h3>${bars(group(f, e => pmName(e.pm)), ds.includes('out') ? '' : 'g', c)}</div>`;
  if (b.vehicles) all('vehicle', b.id).forEach(v => { const vs = vstats(v, f); h += `<div class="card"><h3>${esc(v.name)}</h3>${kpis(vs, b, uOf(v))}${bars(group(f.filter(e => e.veh === v.id && e.dir === 'out'), e => e.cat), '', c)}</div>`; });
  $('#rBody').innerHTML = h;
}

function renderGroupReport(g) {
  const mem = grpBooks(g), r = grpSums(g), c = r.main, ids = new Set(mem.filter(b => (b.currency || S.currency) === c).map(b => b.id));
  const list = grpEntries(g).filter(e => ids.has(e.book)), [a, z] = rangeOf(rptPer), f = list.filter(e => e.date >= a && e.date <= z), s = sums(f);
  const k = [[t('net_for_period'), money(s.n, c)], [t('total_in'), money(s.i, c)], [t('total_out'), money(s.o, c)]];
  let h = `<div class="card"><h3>${esc(g)}</h3><p class="sub">${esc(perOpts(false).find(p => p[0] === rptPer)[1])} · ${esc(t(mem.length === 1 ? 'grp_books_1' : 'grp_books_n', { n: mem.length }))}</p><div class="kpis">${k.map(([x, v]) => `<div class="kpi"><span>${esc(x)}</span><b>${esc(v)}</b></div>`).join('')}</div>`;
  r.cs.slice(1).forEach(cc => { const o = sums(grpEntries(g).filter(e => (items[e.book].currency || S.currency) === cc && e.date >= a && e.date <= z)); h += `<p class="sub">${esc(cc)}: ${esc(t('in_short'))} ${money(o.i, cc)} · ${esc(t('out_short'))} ${money(o.o, cc)} · ${esc(t('net'))} ${money(o.n, cc)}</p>`; });
  h += `</div>`;
  h += `<div class="card"><h3>${esc(t('grp_by_book'))}</h3>${mem.map(b => { const o = sums(modeEntries(b).filter(e => e.date >= a && e.date <= z)), cc = b.currency || S.currency; return `<div class="gb" data-open="${esc(b.id)}" role="button" tabindex="0"><div class="bl"><span>${esc(b.name)}</span><b class="${o.n < 0 ? 'out' : 'in'}">${money(o.n, cc)}</b></div><small>${esc(t('in_short'))} ${money(o.i, cc)} · ${esc(t('out_short'))} ${money(o.o, cc)}</small></div>`; }).join('')}</div>`;
  const outs = f.filter(e => e.dir === 'out'), ins = f.filter(e => e.dir === 'in');
  if (outs.length) h += `<div class="card"><h3>${esc(t('out_by_cat', { x: t('cash_out') }))}</h3>${bars(group(outs, e => e.cat), '', c)}</div>`;
  if (ins.length) h += `<div class="card"><h3>${esc(t('in_by_cat', { x: t('cash_in') }))}</h3>${bars(group(ins, e => e.cat), 'g', c)}</div>`;
  const ms = [], d0 = new Date();
  for (let i = 5; i >= 0; i--) { const [ma, mz] = monthRange(-i); ms.push([mon(new Date(ma + 'T00:00')), sums(list.filter(e => e.date >= ma && e.date <= mz))]); }
  const mx = Math.max(1, ...ms.map(m => Math.max(m[1].i, m[1].o)));
  h += `<div class="card"><h3>${esc(t('six_months'))}</h3><p class="sub">${esc(t('six_legend'))}</p>${ms.map(([lbl, m]) => `<div class="mrow"><b>${esc(lbl)}</b><div><div class="bt"><i class="g" style="width:${(m.i / mx * 100).toFixed(1)}%"></i></div><div class="bt"><i style="width:${(m.o / mx * 100).toFixed(1)}%"></i></div></div><small>${esc(t('in_out_net', { i: money(m.i, c), o: money(m.o, c), n: money(m.n, c), l: t('net') }))}</small></div>`).join('')}</div>`;
  h += `<div class="tools"><button id="rPdf" class="primary">${esc(t('pdf_statement'))}</button></div>`;
  if (r.cs.length > 1) h += `<p class="note">${esc(t('grp_cur_note', { c }))}</p>`;
  if (mem.some(b => all('entry', b.id).some(e => e.xfer && grpOf(items[e.xbook] || {}) === g))) h += `<p class="note">${esc(t('grp_xfer_note'))}</p>`;
  $('#rBody').innerHTML = h;
}

/* ---------- settings ---------- */
function currencyOptions(sel) {
  let list = [];
  try { list = Intl.supportedValuesOf('currency'); } catch (e) { }
  const top = ['NGN', 'USD', 'EUR', 'GBP', 'GHS', 'KES', 'ZAR', 'XOF', 'XAF', 'EGP', 'INR', 'CAD', 'AUD', 'AED'];
  list = top.concat(list.filter(c => !top.includes(c)));
  let dn = null; try { dn = new Intl.DisplayNames([locale()], { type: 'currency' }); } catch (e) { }
  return list.map(c => { let n = ''; try { n = dn ? dn.of(c) : ''; } catch (e) { } return `<option value="${c}"${c === sel ? ' selected' : ''}>${c}${n && n !== c ? ' – ' + esc(n) : ''}</option>`; }).join('');
}
function countryOptions(sel) {
  let dn = null; try { dn = new Intl.DisplayNames([locale()], { type: 'region' }); } catch (e) { }
  const list = Object.keys(R.CUR).map(c => { let n = c; try { n = dn ? dn.of(c) : c; } catch (e) { } return [c, n]; }).sort((a, b) => a[1].localeCompare(b[1], locale()));
  return opt('', t('country_none'), sel || '') + list.map(([c, n]) => opt(c, n, sel)).join('');
}
function opt(v, l, sel) { return `<option value="${esc(v)}"${v === sel ? ' selected' : ''}>${esc(l)}</option>`; }
function renderSettings() {
  $('#ttl').textContent = t('settings');
  const plan = playFree() ? t('plan_android') : isPremium() ? (S.premium && !C.IS_PREMIUM ? t('premium_until', { d: fmtDate(S.premium.u) }) : t('plan_premium')) : C.ENFORCE_LIMITS ? t('plan_free_limits', { b: C.FREE_LIMITS.books, v: C.FREE_LIMITS.vehicles, r: C.FREE_LIMITS.reminders }) : t('plan_testing');
  $('#sBody').innerHTML = accountHtml() + `
<div class="sec" data-k="pref"><h3>${esc(t('s_general'))}</h3>
${bookList().some(b => !b.archived) ? `<div class="row"><span>${esc(t('tot_title'))}<small id="totN">${esc(totN())}</small></span><button id="totB">${esc(t('open'))}</button></div>` : ''}
<label class="row"><span>${esc(t('language'))}</span><select id="sLang">${LANG_LIST.map(l => opt(l.code, l.name + (l.partial ? ' (' + t('incomplete') + ')' : ''), S.lang)).join('')}</select></label>
<label class="row"><span>${esc(t('country'))}</span><select id="sRegion">${countryOptions(S.region)}</select></label>
<label class="row"><span>${esc(t('default_currency'))}<small>${esc(t('default_currency_note'))}</small></span><select id="sCur">${currencyOptions(S.currency)}</select></label>
<label class="row"><span>${esc(t('date_format'))}</span><select id="sDate">${opt('long', fmtDateAs('long'), S.datef)}${opt('dmy', fmtDateAs('dmy'), S.datef)}${opt('mdy', fmtDateAs('mdy'), S.datef)}${opt('ymd', fmtDateAs('ymd'), S.datef)}</select></label>
<label class="row"><span>${esc(t('ms_label'))}<small>${esc(t('ms_note'))}</small></span><select id="sMs">${Array.from({ length: 28 }, (_, i) => opt(String(i + 1), i ? String(i + 1) : t('ms_1'), String(S.monthStart || 1))).join('')}</select></label>
<label class="row"><span>${esc(t('theme'))}</span><select id="sTheme">${opt('system', t('theme_system'), S.theme)}${opt('light', t('theme_light'), S.theme)}${opt('dark', t('theme_dark'), S.theme)}</select></label></div>
<div class="sec" data-k="units"><h3>${esc(t('s_units'))}</h3>
<label class="row"><span>${esc(t('distance'))}</span><select id="sDist">${opt('km', t('u_km'), S.dist)}${opt('mi', t('u_mi'), S.dist)}</select></label>
<label class="row"><span>${esc(t('fuel_unit'))}</span><select id="sVol">${opt('L', t('u_L'), S.vol)}${opt('galUS', t('u_galUS'), S.vol)}${opt('galUK', t('u_galUK'), S.vol)}</select></label>
<label class="row"><span>${esc(t('fuel_economy'))}</span><select id="sEcon">${opt('kmL', 'km/L', S.econ)}${opt('L100', 'L/100 km', S.econ)}${opt('mpgUS', 'mpg (US)', S.econ)}${opt('mpgUK', 'mpg (UK)', S.econ)}</select></label></div>

<div class="sec" data-k="security"><h3>${esc(t('s_security'))}</h3>
<div class="row"><span>${esc(t('pin_lock'))}<small>${esc(S.pin ? t('pin_on') : t('pin_off'))}</small></span><span style="flex:none;display:flex;gap:8px">${S.pin ? `<button id="pinChg">${esc(t('change'))}</button><button id="pinOff">${esc(t('turn_off'))}</button>` : `<button id="pinSet" class="primary">${esc(t('set_pin'))}</button>`}</span></div></div>
<div class="sec" data-k="data"><h3>${esc(t('s_data'))}</h3>
<div class="row"><span>${esc(t('backup'))}<small>${esc(S.lastBackup ? t('last_backup', { d: ago(S.lastBackup) }) : t('never_backed'))}</small></span><button id="bkup" class="primary">${esc(t('backup_now'))}</button></div>
<div class="row"><span>${esc(t('restore'))}<small>${esc(t('restore_note'))}</small></span><button id="rest">${esc(t('choose_file'))}</button><input type="file" id="restF" accept=".json,application/json" hidden></div>
<div class="row"><span>${esc(t('storage'))}<small>${esc(S.persisted ? t('storage_safe') : t('storage_not'))}</small></span></div>
<div class="row"><span class="danger">${esc(t('erase_all'))}<small>${esc(t('erase_note'))}</small></span><button id="erase" class="danger">${esc(t('erase'))}</button></div></div>
<div class="sec" data-k="app"><h3>${esc(t('s_plan_app'))}</h3>
${S.android ? '' : installEvt ? `<div class="row"><span>${esc(t('install_hint'))}</span><button id="instBtn" class="primary">${esc(t('install'))}</button></div>` : STANDALONE ? `<p class="note">${esc(t('installed_ok'))}</p>` : `<p class="note">${esc(t(IS_IOS ? 'install_ios' : 'install_manual'))}</p>`}
<div class="row"><span>${esc(t('plan'))}<small>${esc(plan)}</small></span>${S.android ? '' : `<button id="planBtn"${isPremium() ? '' : ' class="primary"'}>${esc(t(isPremium() ? 'details' : 'go_premium'))}</button>`}</div>
<div class="row"><span>${esc(t('compare_plans'))}<small>${esc(t('compare_plans_sub'))}</small></span><button id="cmpBtn">${esc(t('compare'))}</button></div>
<div class="row"><span>${esc(t('share_app'))}<small>${esc(t('share_app_sub'))}</small></span><button class="primary" id="shareApp">${esc(t('share'))}</button></div>
</div>` + helpHtml() + `
<div class="sec" data-k="about"><h3>${esc(t('s_about'))}</h3>
<div class="row"><span>${esc(t('privacy'))}<small>${esc(t(me ? 'privacy_cloud' : 'privacy_text'))}</small></span><a class="btnlink" href="privacy.html" target="_blank" rel="noopener">${esc(t('read'))}</a></div>
<div class="row"><span>${esc(t('terms'))}<small>${esc(t('terms_note'))}</small></span><a class="btnlink" href="terms.html" target="_blank" rel="noopener">${esc(t('read'))}</a></div>
<div class="row"><span>${esc(t('version'))}<small>${esc(C.APP_NAME)} ${esc(VER)}</small></span></div></div>`;
  foldSettings();
  const tb = $('#totB'); if (tb) tb.onclick = totalsSheet;
  const bind = (id, fn) => { const el = $('#' + id); if (el) el.onchange = fn; };
  bind('sLang', async e => { const c = e.target.value; await loadLang(c); S.lang = c; L = LANGS[c] || EN; saveS(); applyI18n(); relist(); });
  bind('sRegion', e => { S.region = e.target.value; saveS(); applyI18n(); relist(); toast(t('saved')); });
  bind('sCur', e => { S.currency = e.target.value; saveS(); toast(t('saved')); });
  bind('sDate', e => { S.datef = e.target.value; saveS(); toast(t('saved')); });
  bind('sMs', e => { S.monthStart = +e.target.value || 1; saveS(); toast(t('saved')); });
  bind('sTheme', e => { S.theme = e.target.value; applyTheme(); saveS(); });
  bind('sDist', e => { S.dist = e.target.value; saveS(); toast(t('saved')); });
  bind('sVol', e => { S.vol = e.target.value; saveS(); toast(t('saved')); });
  bind('sEcon', e => { S.econ = e.target.value; saveS(); toast(t('saved')); });
  const pc = (id, fn) => { const el = $('#' + id); if (el) el.onclick = fn; };
  pc('pinSet', () => pinForm(false)); pc('pinChg', () => pinForm(true)); pc('pinOff', pinOffForm);
  pc('bkup', backup); pc('rest', () => $('#restF').click()); pc('erase', eraseForm);
  pc('instBtn', doInstall); pc('introBtn', () => showIntro(0));
  pc('gIn', async () => { try { await Cloud.google(); } catch (e) { toast(cloudErr(e)); } });
  pc('eIn', () => emailForm('in')); pc('sOut', signOutAsk);
  pc('planBtn', premiumSheet); pc('cmpBtn', plansSheet); pc('shareApp', shareApp); pc('delAcc', deleteAccountForm);
  pc('mvAll', () => moveToCloud(all('book').filter(b => !b.cloud).map(b => b.id)));
  $('#restF').onchange = restore;
}
/* Settings: each section folds under its heading; open ones stay open while the screen refreshes */
const SEC_ORDER = ['account', 'pref', 'units', 'security', 'data', 'app', 'help', 'about'], secOpen = new Set();
function secSub(k) {
  return ({
    account: me ? me.email : t('sub_account_out'), pref: t('sub_pref'),
    units: t('sub_units'), security: t('pin_lock') + ': ' + t(S.pin ? 'on_s' : 'off_s'), data: S.lastBackup ? t('last_backup', { d: ago(S.lastBackup) }) : t('never_backed'),
    app: t('sub_app'), help: t(C.SUPPORT_WHATSAPP ? 'sub_help' : 'sub_help_email'), about: t('sub_about')
  })[k] || '';
}
function foldSettings() {
  const box = $('#sBody'), secs = {};
  box.querySelectorAll(':scope > .sec[data-k]').forEach(el => { secs[el.dataset.k] = el; });
  box.innerHTML = '';
  SEC_ORDER.forEach(k => {
    const el = secs[k]; if (!el) return;
    const h3 = el.querySelector(':scope > h3'), d = document.createElement('details');
    d.className = 'sec fold'; d.dataset.k = k; if (secOpen.has(k)) d.open = true;
    d.innerHTML = `<summary><span><b>${esc(h3 ? h3.textContent : k)}</b><small>${esc(secSub(k))}</small></span></summary>`;
    if (h3) h3.remove();
    const body = document.createElement('div'); body.className = 'secb';
    while (el.firstChild) body.appendChild(el.firstChild);
    d.appendChild(body); box.appendChild(d);
    d.addEventListener('toggle', () => { if (d.open) secOpen.add(k); else secOpen.delete(k); });
  });
}
function helpHtml() {
  const faq = arr('faq').map(([q, a]) => `<details class="faq"><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('');
  const ver = C.APP_NAME + ' ' + VER + (S.android ? ' (Android app)' : IS_IOS ? ' (iPhone)' : '');
  const wa = C.SUPPORT_WHATSAPP ? `https://wa.me/${encodeURIComponent(String(C.SUPPORT_WHATSAPP).replace(/\D/g, ''))}?text=${encodeURIComponent(t('wa_help', { v: ver }))}` : '';
  const em = C.SUPPORT_EMAIL ? `mailto:${C.SUPPORT_EMAIL}?subject=${encodeURIComponent(t('mail_help_subject', { a: C.APP_NAME }))}&body=${encodeURIComponent(t('mail_help_body', { v: ver }))}` : '';
  return `<div class="sec" data-k="help"><h3>${esc(t('s_help'))}</h3>
<p class="note">${esc(t('faq_title'))}</p>${faq}
<div class="tools help-btns">${wa ? `<a class="btnlink primary" href="${esc(wa)}" target="_blank" rel="noopener">${esc(t('help_whatsapp'))}</a>` : ''}${em ? `<a class="btnlink" href="${esc(em)}">${esc(t('help_email'))}</a>` : ''}</div>
${!wa && !em ? `<p class="note">${esc(t('help_none'))}</p>` : ''}
<div class="row"><span>${esc(t('intro'))}</span><button id="introBtn">${esc(t('show'))}</button></div></div>`;
}
function fmtDateAs(f) { const o = S.datef; S.datef = f; const r = fmtDate(today()); S.datef = o; return r; }
const relist = () => { lastView = ''; render(); };

/* ---------- sheets, dialogs, toast ---------- */
let sheetOpen = false, pendingBack = false, queued = [], backTimer = 0;
function push(state) { if (pendingBack) queued.push(state); else history.pushState(state, ''); }
function flushPushes() { pendingBack = false; clearTimeout(backTimer); const q = queued; queued = []; q.forEach(st => history.pushState(st, '')); }
function openSheet(html, mount) {
  const s = $('#sheet');
  s.className = 'sheet';
  s.innerHTML = html;
  $('#scrim').hidden = false;
  s.scrollTop = 0;
  if (!sheetOpen) { sheetOpen = true; push({ sheet: 1 }); }
  if (mount) mount(s);
  const f = s.querySelector('input[data-focus]');
  if (f) setTimeout(() => f.focus(), 60);
}
function closeSheet(fromPop) {
  $('#scrim').hidden = true;
  $('#sheet').innerHTML = '';
  if (sheetOpen) { sheetOpen = false; if (!fromPop) { pendingBack = true; history.back(); backTimer = setTimeout(flushPushes, 600); } }
}
function ask(msg, yes, fn) {
  openSheet(`<h2>${esc(t('sure'))}</h2><p>${esc(msg)}</p><div class="acts"><button data-close>${esc(t('cancel'))}</button><button class="primary" id="yes">${esc(yes)}</button></div>`, s => { s.querySelector('#yes').onclick = () => { closeSheet(); fn(); }; });
}
let tt;
function toast(msg, act, fn) {
  if (saving) { saving.then(ok => { if (ok) showToast(msg, act, fn); }); return; }
  showToast(msg, act, fn);
}
function showToast(msg, act, fn) {
  const el = $('#toast');
  el.innerHTML = `<span>${esc(msg)}</span>${act ? `<button id="tAct">${esc(act)}</button>` : ''}`;
  el.hidden = false;
  if (act) $('#tAct').onclick = () => { el.hidden = true; fn(); };
  clearTimeout(tt); tt = setTimeout(() => { el.hidden = true; }, 5500);
}
const val = (s, id) => { const el = s.querySelector('#' + id); return el ? el.value.trim() : ''; };
const chipsHtml = (id, list, on, attr) => `<div class="chips" id="${id}">${list.map(x => `<button type="button" data-${attr}="${esc(x)}" class="${x === on ? 'on' : ''}">${esc(x)}</button>`).join('')}</div>`;
function chipPick(s, id, attr, fn) {
  s.querySelector('#' + id).onclick = ev => { const c = ev.target.closest('[data-' + attr + ']'); if (!c) return; s.querySelectorAll('#' + id + ' button').forEach(x => x.classList.toggle('on', x === c)); fn(c.dataset[attr]); };
}

/* ---------- forms ---------- */
const MODES = ['in', 'out', 'ie', 'mixed'];
const modeCards = sel => `<div class="modes" id="mCards">${MODES.map(m => `<button type="button" data-md="${m}" class="${m === sel ? 'on' : ''}"><b>${esc(t('mode_' + m))}</b><span>${esc(t('mode_' + m + '_ex'))}</span></button>`).join('')}</div>`;
function bookForm(b) {
  const edit = !!b;
  if (!edit && blocked('books')) return;
  const tpls = arr('tpl');
  b = b ? Object.assign({}, b) : { currency: S.currency, mode: 'mixed', vehicles: false, tpl: 'personal' };
  let mode = b.mode, tpl = b.tpl, veh = !!b.vehicles;
  const ap = b.approval || {};
  const offerCloud = !edit && cloudOn && me && (C.SYNC_FOR_ALL || C.IS_PREMIUM);
  const tplChips = Object.keys(tpls).map(k => `<button type="button" data-tp="${k}" class="${k === tpl ? 'on' : ''}">${esc(tpls[k].name)}</button>`).join('');
  openSheet(`<form id="bf" novalidate><h2>${esc(t(edit ? 'book_settings' : 'new_book'))}</h2>
<label class="f">${esc(t('book_name'))}<input id="bName" value="${esc(b.name || '')}" placeholder="${esc(t('book_name_ph'))}" ${edit ? '' : 'data-focus'}></label>
<label class="f">${esc(t('currency'))}<select id="bCur">${currencyOptions(b.currency)}</select></label>
${edit ? '' : `<div class="f">${esc(t('template'))}<div class="chips" id="tChips">${tplChips}</div></div>`}
<div class="f">${esc(t('use_for'))}${modeCards(mode)}</div>
${offerCloud ? `<label class="sw"><span>${esc(t('keep_cloud'))}<small>${esc(t('keep_cloud_note'))}</small></span><input type="checkbox" role="switch" id="bCloud" checked></label>` : ''}
${edit ? `<label class="sw"><span>${esc(t('veh_tracking'))}<small>${esc(t('veh_tracking_note'))}</small></span><input type="checkbox" role="switch" id="bVeh"${veh ? ' checked' : ''}></label>
${b.cloud ? `<label class="sw"><span>${esc(t('approval_rule'))}<small>${esc(t('approval_note'))}</small></span><input type="checkbox" role="switch" id="bAp"${ap.on ? ' checked' : ''}></label>
<label class="f" id="apW">${esc(t('approval_from'))} (${esc(b.currency)})<input id="bApT" inputmode="decimal" value="${ap.threshold || C.APPROVAL_DEFAULT}"></label>` : ''}
<label class="f" id="budW">${esc(t('monthly_budget'))}<input id="bBud" inputmode="decimal" value="${b.budget || ''}" placeholder="${esc(t('optional'))}"></label>
<div class="f" id="cbW"><span>${esc(t('cat_budgets'))}${C.ENFORCE_LIMITS && !isPremium() ? ' · ' + esc(t('premium_word')) : ''}</span><small class="note">${esc(t('cat_budgets_note'))}</small><div class="cbud">${catsOf(b, 'out').map(cname => `<label><span>${esc(cname)}</span><input data-cb="${esc(cname)}" inputmode="decimal" value="${(b.catBudgets || {})[cname] || ''}" placeholder="—"></label>`).join('')}</div></div>
<label class="f" id="catInW">${esc(t('cats_for', { x: t('in_word') }))}<textarea id="bCatIn">${esc(((b.cats || {}).in || []).join('\n'))}</textarea></label>
<label class="f" id="catOutW">${esc(t('cats_for', { x: t('out_word') }))}<textarea id="bCatOut">${esc(((b.cats || {}).out || []).join('\n'))}</textarea></label>` : ''}
<p class="err" id="bErr"></p><div class="acts"><button type="button" data-close>${esc(t('cancel'))}</button><button class="primary">${esc(t(edit ? 'save' : 'create_book'))}</button></div></form>`, s => {
    const sync = () => {
      s.querySelectorAll('#mCards button').forEach(x => x.classList.toggle('on', x.dataset.md === mode));
      if (edit) {
        s.querySelector('#budW').hidden = mode !== 'out';
        s.querySelector('#cbW').hidden = mode === 'in';
        s.querySelector('#catInW').hidden = mode === 'out';
        s.querySelector('#catOutW').hidden = mode === 'in';
        const apS = s.querySelector('#bAp'); if (apS) s.querySelector('#apW').hidden = !apS.checked || mode === 'in';
      }
    };
    sync();
    const apS = s.querySelector('#bAp'); if (apS) apS.onchange = sync;
    s.querySelector('#mCards').onclick = ev => { const c = ev.target.closest('[data-md]'); if (c) { mode = c.dataset.md; sync(); } };
    if (!edit) s.querySelector('#tChips').onclick = ev => {
      const c = ev.target.closest('[data-tp]'); if (!c) return;
      tpl = c.dataset.tp; mode = tpls[tpl].mode; veh = !!tpls[tpl].vehicles;
      s.querySelectorAll('#tChips button').forEach(x => x.classList.toggle('on', x === c));
      const nm = s.querySelector('#bName'); if (!nm.value.trim() && tpl !== 'blank') nm.placeholder = tpls[tpl].name;
      sync();
    };
    s.querySelector('#bf').onsubmit = ev => {
      ev.preventDefault();
      let n = val(s, 'bName');
      if (!n && !edit && tpl !== 'blank') n = tpls[tpl].name;
      if (!n) { s.querySelector('#bErr').textContent = t('err_name'); return; }
      const rec = Object.assign({}, b, { id: b.id || uid(), kind: 'book', name: n, currency: val(s, 'bCur') || S.currency, mode, created: b.created || Date.now() });
      if (edit) {
        rec.vehicles = s.querySelector('#bVeh').checked;
        rec.budget = num(val(s, 'bBud')) || 0;
        const lines = id => s.querySelector('#' + id).value.split('\n').map(x => x.trim()).filter(Boolean);
        rec.cats = { in: lines('bCatIn'), out: lines('bCatOut') };
        if (b.cloud) rec.approval = { on: s.querySelector('#bAp').checked, threshold: num(val(s, 'bApT')) || C.APPROVAL_DEFAULT };
        const cb = {}; s.querySelectorAll('[data-cb]').forEach(x => { const v = num(x.value); if (v > 0) cb[x.dataset.cb] = v; });
        if (Object.keys(cb).length && JSON.stringify(cb) !== JSON.stringify(b.catBudgets || {}) && !premiumGate()) return;
        rec.catBudgets = cb;
        if (rec.mode !== b.mode) showAll = false;
        closeSheet(); put(rec, t('log_settings')); toast(t('saved'));
        return;
      }
      rec.tpl = tpl; rec.vehicles = veh; rec.archived = false;
      rec.cats = { in: (tpls[tpl].in || []).slice(), out: (tpls[tpl].out || []).slice() };
      const cb = s.querySelector('#bCloud'), toCloud = !!(cb && cb.checked);
      reveal(''); closeSheet();
      if (toCloud) {
        Object.assign(rec, { cloud: true, role: 'owner', owner: me.uid, members: { [me.uid]: 'owner' }, memberUids: [me.uid], names: { [me.uid]: me.name } });
        items[rec.id] = rec;
        Cloud.uploadBook(rec, t('log_created')).catch(e => toast(cloudErr(e)));
      } else put(rec);
      openBook(rec.id);
    };
  });
}
function bookMenu(id, inBook) {
  const b = items[id], own = isOwnerB(b), ce = canEdit(b);
  const tile = (k, ic, label) => `<button id="${k}"><span aria-hidden="true">${ic}</span>${esc(label)}</button>`;
  const row = (k, ic, label, cls) => `<button id="${k}"${cls ? ` class="${cls}"` : ''}><span aria-hidden="true">${ic}</span>${esc(label)}</button>`;
  // most-used tools as a grid
  let g = tile('mP', '📄', t('pdf_statement'));
  if (ce || all('entry', id).some(e => e.pp)) g += tile('mW', '👤', t('pp_title'));
  if (own && b.mode !== 'out') g += tile('mY', '🎯', t('goal_title'));
  if (ce) g += tile('mR', '🔁', t('recurring'));
  if (ce && dirsOf(b).includes('out') && xferTargets(id).length) g += tile('mT', '↔️', t('transfer_title'));
  g += tile('mE', '📊', t('excel_csv'));
  // book management as a short list
  let r = '';
  if (own) r += row('mS', '⚙️', t('book_settings'));
  if (b.cloud) r += row('mM', '👥', t(own ? 'members_share' : 'members')) + row('mL', '🕘', t('activity'));
  else if (cloudOn) r += row('mU', '☁️', t(me ? 'move_cloud' : 'signin_to_share'));
  // rarely used, folded away
  let m = '';
  if (!b.archived) m += row('mG', '🗂️', grpOf(b) ? t('grp_in', { g: grpOf(b) }) : t('grp_add'));
  if (!b.archived) m += row('mN', '∑', t(inTotal(b) ? 'total_exclude' : 'total_include'));
  m += row('mF', '➡️', t('carry_forward'));
  if (own) m += row('mA', '📦', t(b.archived ? 'unarchive' : 'archive')) + row('mD', '🗑️', t('delete_book'), 'danger');
  else m += row('mX', '🚪', t('leave_book'), 'danger');
  openSheet(`<h2>${esc(b.name)}</h2>${b.cloud ? `<p class="note">${esc(t(own ? (shared(b) ? 'shared_owner' : 'in_cloud') : 'role_' + roleOf(b)))}</p>` : ''}
${inBook ? '' : `<div class="acts col"><button class="primary" id="mO">${esc(t('open'))}</button></div>`}
<div class="mgrid">${g}</div>${r ? `<div class="mrows">${r}</div>` : ''}
<details class="mmore"><summary>${esc(t('more_options'))}</summary><div class="mrows">${m}</div></details>
<div class="acts col"><button data-close>${esc(t('close'))}</button></div>`, s => {
    const on = (k, f) => { const el = s.querySelector('#' + k); if (el) el.onclick = f; };
    on('mO', () => { closeSheet(); openBook(id); });
    on('mS', () => bookForm(b));
    on('mM', () => membersSheet(id));
    on('mL', () => activitySheet(id));
    on('mU', () => { closeSheet(); if (me) moveToCloud([id]); else signInSheet(); });
    on('mC', () => { closeSheet(); exportCSV(id); });
    on('mI', () => importForm(id));
    on('mE', () => openSheet(`<h2>${esc(t('excel_csv'))}</h2><div class="mrows">${row('mC2', '⬇️', t('export_csv'))}${ce && (own || !b.cloud) ? row('mI2', '⬆️', t('imp_title')) : ''}</div><div class="acts col"><button id="mBk">${esc(t('back'))}</button></div>`, s2 => {
      s2.querySelector('#mC2').onclick = () => { closeSheet(); exportCSV(id); };
      const im = s2.querySelector('#mI2'); if (im) im.onclick = () => importForm(id);
      s2.querySelector('#mBk').onclick = () => bookMenu(id, inBook);
    }));
    on('mW', () => loansSheet(id));
    on('mY', () => goalForm(id));
    on('mR', () => recurringSheet(id));
    on('mT', () => transferForm(id));
    on('mP', () => pdfForm(id));
    on('mF', () => carryForm(id));
    on('mG', () => groupForm(id));
    on('mN', () => {
      const was = inTotal(b), l = (S.noTotal || []).filter(x => x !== id);
      if (was) l.push(id);
      S.noTotal = l; saveS(); closeSheet(); render();
      toast(t(was ? 'total_excluded' : 'total_included', { b: b.name }));
    });
    on('mA', () => { closeSheet(); if (b.archived) reveal(grpOf(b)); put(Object.assign({}, b, { archived: !b.archived }), t(b.archived ? 'unarchived' : 'archived')); toast(t(b.archived ? 'unarchived' : 'archived')); });
    on('mX', () => leaveBook(id));
    on('mD', () => {
      const kids = Object.values(items).filter(x => x.book === id);
      ask(t(b.cloud && shared(b) ? 'delete_shared_q' : 'delete_book_q', { b: b.name, n: kids.length }), t('delete'), () => {
        if (!b.cloud) { if (cur === id) cur = null; if (moving.has(id) && cloudOn && me) Cloud.deleteBook(id).catch(() => { }); remove([id, ...kids.map(x => x.id)]); toast(t('book_deleted')); return; }
        if (!navigator.onLine) { toast(t('need_online')); return; }
        toast(t('deleting'));
        Cloud.deleteBook(id).then(() => { purgeBook(id); render(); toast(t('book_deleted')); }).catch(e => toast(cloudErr(e)));
      });
    });
  });
}

function groupForm(id) {
  const b = items[id], curG = grpOf(b), gs = grpNames();
  openSheet(`<form id="gF" novalidate><h2>${esc(t('grp_title'))}</h2><p class="note">${esc(t('grp_intro', { b: b.name }))}</p>
<label class="f">${esc(t('grp_name'))}<input id="gName" list="gL" value="${esc(curG)}" placeholder="${esc(t('grp_ph'))}" maxlength="40" data-focus></label><datalist id="gL">${gs.map(g => `<option value="${esc(g)}">`).join('')}</datalist>
${gs.length ? `<div class="chips" id="gChips">${gs.map(g => `<button type="button" data-g="${esc(g)}" class="${g === curG ? 'on' : ''}">${esc(g)}</button>`).join('')}</div>` : ''}
<p class="err" id="gErr"></p><div class="acts">${curG ? `<button type="button" class="danger" id="gOut">${esc(t('grp_remove'))}</button>` : ''}<button type="button" data-close>${esc(t('cancel'))}</button><button class="primary">${esc(t('save'))}</button></div></form>`, s => {
    const ch = s.querySelector('#gChips');
    if (ch) ch.onclick = ev => { const x = ev.target.closest('[data-g]'); if (!x) return; s.querySelector('#gName').value = x.dataset.g; ch.querySelectorAll('button').forEach(y => y.classList.toggle('on', y === x)); };
    const out = s.querySelector('#gOut');
    if (out) out.onclick = () => { setGroup([id], ''); closeSheet(); render(); toast(t('grp_removed', { b: b.name, g: curG })); };
    s.querySelector('#gF').onsubmit = ev => {
      ev.preventDefault();
      let g = val(s, 'gName').replace(/\s+/g, ' ').trim();
      if (!g) { s.querySelector('#gErr').textContent = t('grp_err'); return; }
      const same = gs.find(x => x.toLowerCase() === g.toLowerCase()); if (same) g = same;
      setGroup([id], g);
      closeSheet(); render(); toast(t('grp_added', { b: b.name, g }));
    };
  });
}
function groupMenu(g) {
  const mem = grpBooks(g); if (!mem.length) return;
  const allIn = mem.every(inTotal);
  const btn = (k, label, cls) => `<button id="${k}"${cls ? ` class="${cls}"` : ''}>${esc(label)}</button>`;
  openSheet(`<h2>${esc(g)}</h2><p class="note">${esc(t(mem.length === 1 ? 'grp_books_1' : 'grp_books_n', { n: mem.length }))}: ${esc(mem.map(b => b.name).join(', '))}</p><div class="acts col">${btn('gR', t('grp_report'))}${btn('gP', t('pdf_statement'))}${btn('gN', t(allIn ? 'grp_exclude' : 'grp_include'))}${btn('gE', t('grp_rename'))}${btn('gU', t('grp_ungroup'), 'danger')}<button data-close>${esc(t('close'))}</button></div>`, s => {
    const on = (k, f) => { s.querySelector('#' + k).onclick = f; };
    on('gR', () => { closeSheet(); rptBook = 'g:' + g; cur = null; view = 'reports'; render(); scrollTo(0, 0); });
    on('gP', () => grpPdfForm(g));
    on('gN', () => {
      const ids = mem.map(b => b.id), l = (S.noTotal || []).filter(x => !ids.includes(x));
      if (allIn) l.push(...ids);
      S.noTotal = l; saveS(); closeSheet(); render();
      toast(t(allIn ? 'total_excluded' : 'total_included', { b: g }));
    });
    on('gE', () => {
      openSheet(`<form id="gRn" novalidate><h2>${esc(t('grp_rename'))}</h2><label class="f">${esc(t('grp_name'))}<input id="gNew" value="${esc(g)}" maxlength="40" data-focus></label><p class="err" id="gErr"></p><div class="acts"><button type="button" data-close>${esc(t('cancel'))}</button><button class="primary">${esc(t('save'))}</button></div></form>`, s2 => {
        s2.querySelector('#gRn').onsubmit = ev => {
          ev.preventDefault();
          const n = val(s2, 'gNew').replace(/\s+/g, ' ').trim();
          if (!n) { s2.querySelector('#gErr').textContent = t('grp_err'); return; }
          const m = Object.assign({}, S.groups || {}); Object.keys(m).forEach(id => { if (m[id] === g) m[id] = n; });
          S.groups = m; S.grpOpen = (S.grpOpen || []).map(x => x === g ? n : x); saveS();
          if (rptBook === 'g:' + g) rptBook = 'g:' + n;
          closeSheet(); render(); toast(t('saved'));
        };
      });
    });
    on('gU', () => ask(t('grp_ungroup_q', { g }), t('grp_ungroup'), () => {
      const m = Object.assign({}, S.groups || {}); Object.keys(m).forEach(id => { if (m[id] === g) delete m[id]; });
      S.groups = m; reveal(''); if (rptBook === 'g:' + g) rptBook = ''; render(); toast(t('grp_ungrouped', { g }));
    }));
  });
}
function grpPdfForm(g) {
  if (!premiumGate()) return;
  let per = 'month';
  openSheet(`<form id="pdfF" novalidate><h2>${esc(t('pdf_statement'))}</h2><p class="note">${esc(t('grp_pdf_note', { g }))}</p>
<label class="f">${esc(t('date_range'))}<select id="pdP">${perOpts(true).map(([v, l]) => opt(v, l, per)).join('')}</select></label>
<div class="g2" id="pdC" hidden><label class="f">${esc(t('from'))}<input type="date" id="pdF"></label><label class="f">${esc(t('to'))}<input type="date" id="pdT"></label></div>
<p class="err" id="pdErr"></p><div class="acts"><button type="button" data-close>${esc(t('cancel'))}</button><button class="primary">${esc(t('make_pdf'))}</button></div></form>`, s => {
    s.querySelector('#pdP').onchange = ev => { per = ev.target.value; s.querySelector('#pdC').hidden = per !== 'custom'; };
    s.querySelector('#pdfF').onsubmit = async ev => {
      ev.preventDefault();
      s.querySelector('#pdErr').textContent = t('please_wait');
      try { await loadScript('pdf.bundle.js'); } catch (e) { s.querySelector('#pdErr').textContent = t('pdf_load_fail'); return; }
      const [a, z] = rangeOf(per, val(s, 'pdF'), val(s, 'pdT'));
      const label = per === 'custom' ? (fmtDate(val(s, 'pdF')) || '…') + ' – ' + (fmtDate(val(s, 'pdT')) || '…') : perOpts(true).find(p => p[0] === per)[1];
      let file;
      try { file = exportGroupPDF(g, a, z, label); } catch (e) { s.querySelector('#pdErr').textContent = t('pdf_fail'); return; }
      fileActions(file, g);
    };
  });
}
function exportGroupPDF(g, a, z, label) {
  const r = grpSums(g), c = r.main, mem = grpBooks(g).filter(b => (b.currency || S.currency) === c);
  const ids = new Set(mem.map(b => b.id)), list = sorted(grpEntries(g).filter(e => ids.has(e.book)));
  const nfc = new Intl.NumberFormat(NL, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const m = x => nfc.format(x), mc = x => (x < 0 ? '-' : '') + c + ' ' + nfc.format(Math.abs(x));
  let open = 0; list.forEach(e => { if (e.date < a && counts(e)) open += e.dir === 'in' ? e.amt : -e.amt; });
  const f = list.filter(e => e.date >= a && e.date <= z), s = sums(f);
  const st = e => e.status === 'pending' ? ' (' + t('st_pending') + ')' : e.status === 'rejected' ? ' (' + t('st_rejected') + ')' : '';
  let bal = open;
  const head = [t('date'), t('book'), t('remark'), t('category'), t('cash_in'), t('cash_out'), t('balance')];
  let rows = [[fmtDate(a === '0000-01-01' ? (f[0] || {}).date || today() : a), '', t('opening_balance'), '', '', '', m(open)]].concat(f.map(e => { if (counts(e)) bal += e.dir === 'in' ? e.amt : -e.amt; return [fmtDate(e.date), items[e.book].name, (e.note || '') + st(e), e.cat || '', e.dir === 'in' ? m(e.amt) : '', e.dir === 'out' ? m(e.amt) : '', m(bal)]; }));
  if (!f.length) rows.push(['', '', t('no_entries_period'), '', '', '', '']);
  const summary = [[t('opening_balance'), mc(open), open < 0 ? 'neg' : ''], [t('total_in'), mc(s.i)], [t('total_out'), mc(s.o)], [t('closing_balance'), mc(open + s.n), open + s.n < 0 ? 'neg' : '']];
  const perBook = mem.map(b => { let x = 0; modeEntries(b).forEach(e => { if (e.date <= z && counts(e)) x += e.dir === 'in' ? e.amt : -e.amt; }); return [b.name, m(x)]; });
  const skipped = grpBooks(g).length - mem.length;
  const blob = window.makeStatement({
    title: g, subtitle: t('pdf_sub', { p: label, c }) + ' · ' + t(mem.length === 1 ? 'grp_books_1' : 'grp_books_n', { n: mem.length }) + (skipped ? ' · ' + t('grp_pdf_skip', { n: skipped }) : ''), app: C.APP_NAME, statementLabel: t('pdf_statement'),
    summary, head, rows, colStyles: { 4: { halign: 'right' }, 5: { halign: 'right' }, 6: { halign: 'right' } },
    cats: perBook, catsTitle: t('grp_bal_by_book', { d: fmtDate(z > today() ? today() : z) }), amountLabel: t('balance') + ' (' + c + ')',
    footer: t('pdf_footer', { a: C.APP_NAME, d: fmtDate(today()) }), pageLabel: t('page')
  });
  return { blob, name: safeName(g) + ' group statement ' + today() + '.pdf' };
}

const entryDesc = (b, e) => dirLabel(b, e.dir) + ' ' + money(e.amt, b.currency) + (e.cat ? ' · ' + e.cat : '') + (e.note ? ' · ' + e.note : '');
const okImg = d => typeof d === 'string' && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(d);
async function compressImage(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    let w = img.naturalWidth, h = img.naturalHeight, max = 1280, out = '';
    for (let pass = 0; pass < 3; pass++) {
      const k = Math.min(1, max / Math.max(w, h)), cw = Math.round(w * k), ch = Math.round(h * k);
      const c = document.createElement('canvas'); c.width = cw; c.height = ch;
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cw, ch); g.drawImage(img, 0, 0, cw, ch);
      for (let q = 0.7; q >= 0.35; q -= 0.1) { out = c.toDataURL('image/jpeg', q); if (out.length < 280000) return out; }
      max = Math.round(max * 0.7);
    }
    return out.length < 390000 ? out : null;
  } catch (e) { return null; } finally { URL.revokeObjectURL(url); }
}
async function loadReceipt(b, id) { try { return b.cloud ? await Cloud.getReceipt(b.id, id) : await DB.getFile(id); } catch (e) { return null; } }
function storeReceipt(b, id, data) { Promise.resolve(Cloud.saveReceipt(b.id, id, data)).then(ok => { if (ok === false) notSaved(() => { storeReceipt(b, id, data); return true; }); }); }
function showImage(d) { if (!okImg(d)) return; openSheet(`<h2>${esc(t('receipt'))}</h2><img src="${d}" alt="${esc(t('receipt'))}" style="width:100%;border-radius:12px"><div class="acts"><button data-close>${esc(t('close'))}</button></div>`); }

// remarks used before (this book first, then other books), newest first, with the category last used with each
function pastNotes(b, dir) {
  const seen = new Map(), add = list => sorted(list).reverse().forEach(e => { const n = (e.note || '').trim(); if (n && !e.bf && !e.xfer && !seen.has(n.toLowerCase())) seen.set(n.toLowerCase(), { note: n, cat: e.cat || '' }); });
  add(all('entry', b.id).filter(e => e.dir === dir));
  bookList().filter(x => x.id !== b.id).forEach(x => add(all('entry', x.id).filter(e => e.dir === dir)));
  return [...seen.values()].slice(0, 80);
}
// categories typed on earlier entries of this book that are not in its list, so they can be picked again
const usedCats = (b, dir) => [...new Set(all('entry', b.id).filter(e => e.dir === dir && e.cat && !e.bf).map(e => e.cat))].sort((x, y) => x.localeCompare(y, NL, { sensitivity: 'base' }));
function entryForm(dir, e, pre) {
  const b = items[cur], ds = dirsOf(b), own = isOwnerB(b);
  if (pre && pre._guess && !pre.cat) pre = Object.assign({}, pre, { cat: guessCat(pre._guess, catsOf(b, pre.dir || dir || ds[0]), b.id, pre.dir || dir || ds[0]) });
  e = Object.assign({ dir: dir || ds[0], date: today(), time: nowT(), pm: payModes()[0] }, e || {}, pre || {});
  dir = e.dir;
  const cats = catsOf(b, dir), vs = all('vehicle', b.id), pms = payModes();
  if (b.vehicles && !e.id && !e.veh && vs.length === 1 && !pre) e.veh = vs[0].id;
  const odoV = e.odo ? Math.round(distOut(e.odo, uOf(items[e.veh]))) : '', qtyV = e.qty ? +volOut(e.qty).toFixed(2) : '';
  const both = ds.length > 1 || !ds.includes(dir);
  const reviewing = own && b.cloud && e.status === 'pending';
  openSheet(`<form id="ef" novalidate><h2>${esc(e.id ? t('edit_entry') : dirLabel(b, dir))}</h2>
${reviewing ? `<div class="alert"><span>${esc(t('review_note', { n: whoIs(b, e.by, e.byName) || t('member') }))}</span></div><div class="acts" style="justify-content:stretch;margin-bottom:12px"><button type="button" class="danger" id="eRej">${esc(t('reject'))}</button><button type="button" class="primary" id="eApp">${esc(t('approve'))}</button></div>` : ''}
${e.status === 'rejected' ? `<div class="alert"><span>${esc(t('rejected_note'))}</span></div>` : ''}
${both ? `<div class="chips seg"><button type="button" data-dir="in" class="${dir === 'in' ? 'on' : ''}">${esc(dirLabel(b, 'in'))}</button><button type="button" data-dir="out" class="${dir === 'out' ? 'on o' : ''}">${esc(dirLabel(b, 'out'))}</button></div>` : ''}
<label class="f">${esc(t('amount'))} (${esc(b.currency)})<span class="amtw"><input id="eAmt" inputmode="decimal" autocomplete="off" value="${e.amt ?? ''}" placeholder="0" data-focus><button type="button" class="opk" data-op="+" aria-label="${esc(t('calc_add'))}">+</button><button type="button" class="opk" data-op="-" aria-label="${esc(t('calc_sub'))}">−</button></span></label>
<p class="calc" id="eCalc" hidden></p>
${e.id ? '' : `<p style="margin:2px 0 8px"><button type="button" class="linkbtn" id="ePaste">📋 ${esc(t('paste_alert'))}</button></p><textarea id="eAlert" class="sel" rows="3" style="width:100%;min-height:80px" hidden placeholder="${esc(t('alert_ph'))}"></textarea>`}
<p class="note" id="apNote" hidden></p>
<div class="g2"><label class="f">${esc(t('date'))}<input type="date" id="eDate" value="${esc(e.date)}"></label><label class="f">${esc(t('time'))}<input type="time" id="eTime" value="${esc(e.time || '')}"></label></div>
<label class="f">${esc(t('remark'))}<input id="eNote" list="noteL" autocomplete="off" value="${esc(e.note || '')}" placeholder="${esc(t(dir === 'in' ? 'remark_ph_in' : 'remark_ph_out'))}"></label><datalist id="noteL">${pastNotes(b, dir).map(x => `<option value="${esc(x.note)}">`).join('')}</datalist>
<p style="margin:0 0 8px" id="ppOnW"${e.pp || e._pp ? ' hidden' : ''}><button type="button" class="linkbtn" id="ppOn">👤 ${esc(t('pp_add'))}</button></p>
<label class="f" id="ppF"${e.pp || e._pp ? '' : ' hidden'}>${esc(t('pp_label'))}<input id="ePp" list="ppL" autocomplete="off" maxlength="40" value="${esc(e.pp || '')}" placeholder="${esc(t('pp_ph'))}"><small class="note" id="ppHint"></small></label><datalist id="ppL">${Object.values(people(b.id)).map(x => `<option value="${esc(x.name)}">`).join('')}</datalist>
<label class="f">${esc(t('category'))}<select id="eCatS"><option value="">${esc(t('cat_choose'))}</option>${(e.cat && !cats.includes(e.cat) ? [e.cat] : []).concat(cats, usedCats(b, dir).filter(c => !cats.includes(c) && c !== e.cat)).map(c => `<option value="${esc(c)}"${c === e.cat ? ' selected' : ''}>${esc(c)}</option>`).join('')}<option value="__new">${esc(t('cat_new'))}</option></select></label>
<input id="eCat" class="catnew" value="${esc(e.cat || '')}" placeholder="${esc(t('cat_new_ph'))}" maxlength="40" hidden>
<div class="f">${esc(t('pay_mode'))}${chipsHtml('ePm', pms, pmName(e.pm), 'm')}</div>
${b.vehicles ? `<div class="g2"><label class="f">${esc(t('vehicle'))}<select id="eVeh"><option value="">${esc(t('none'))}</option>${vs.map(v => `<option value="${esc(v.id)}"${v.id === e.veh ? ' selected' : ''}>${esc(v.name)}</option>`).join('')}</select></label><label class="f"><span id="eOdoL">${esc(t('odometer'))} (${dU(uOf(items[e.veh]))})</span><input id="eOdo" inputmode="numeric" value="${odoV}" placeholder="${esc(t('optional'))}"></label></div>
<div class="g2"><label class="f">${esc(t('fuel_qty'))} (${vU()})<input id="eQty" inputmode="decimal" value="${qtyV}" placeholder="${esc(t('for_economy'))}"></label><label class="sw"><span>${esc(t('is_service'))}</span><input type="checkbox" id="eSvc"${e.svc ? ' checked' : ''}></label></div>` : ''}
<div class="f"><span id="rLbl">${esc(t('receipt_photo'))}</span><div class="rc"><img id="rImg" alt="" hidden><div class="btns"><button type="button" id="rCamB">📷 ${esc(t('take_photo'))}</button><button type="button" id="rAdd">🖼️ ${esc(t('choose_gallery'))}</button><button type="button" id="rView" hidden>${esc(t('view'))}</button><button type="button" id="rDel" class="danger"${e.hasReceipt ? '' : ' hidden'}>${esc(t('remove'))}</button></div></div><input type="file" id="rFile" accept="image/*" hidden><input type="file" id="rCam" accept="image/*" capture="environment" hidden></div>
<p class="err" id="eErr"></p>
<div class="acts">${e.id ? `<button type="button" class="danger" id="eDel">${esc(t('delete'))}</button>` : ''}<button type="button" data-close>${esc(t('cancel'))}</button>${e.id ? '' : `<button type="button" id="eAgain">${esc(t('save_another'))}</button>`}<button class="primary">${esc(t('save'))}</button></div></form>`, s => {
    let pm = e.pm || '', rData = null, rDrop = false, shown = null;
    const collect = () => {
      const o = { id: e.id, ts: e.ts, dir, amt: calcAmt(val(s, 'eAmt')), date: val(s, 'eDate') || today(), time: val(s, 'eTime'), note: val(s, 'eNote'), cat: val(s, 'eCat').trim(), pm, pp: s.querySelector('#ppF').hidden ? '' : val(s, 'ePp').trim().slice(0, 40) };
      if (b.vehicles) { o.veh = val(s, 'eVeh'); o.odo = distIn(num(val(s, 'eOdo')), uOf(items[o.veh])); o.qty = volIn(num(val(s, 'eQty'))); o.svc = s.querySelector('#eSvc').checked; }
      return o;
    };
    const img = s.querySelector('#rImg'), rV = s.querySelector('#rView');
    // the button says what the next tap does: View larger, then View smaller
    const bigR = on => { img.classList.toggle('full', on); rV.textContent = t(on ? 'view_small' : 'view'); };
    const showR = d => { shown = d; img.src = d; img.hidden = false; rV.hidden = false; bigR(false); };
    if (e.hasReceipt && e.id) loadReceipt(b, e.id).then(d => { if (okImg(d) && !rData && !rDrop) showR(d); });
    const apNote = () => {
      const o = collect(), need = !own && needsApproval(b, o);
      const el = s.querySelector('#apNote'); el.hidden = !need; el.textContent = need ? t('needs_approval', { x: money(b.approval.threshold, b.currency) }) : '';
      s.querySelector('#rLbl').textContent = t('receipt_photo') + (need ? ' (' + t('required') + ')' : '');
    };
    const amtI = s.querySelector('#eAmt'), calcP = s.querySelector('#eCalc');
    const showCalc = () => { const v = amtI.value, r = calcAmt(v), on = hasOp(v); calcP.hidden = !on; calcP.textContent = on ? (r != null ? '= ' + money(r, b.currency) : t('calc_err')) : ''; };
    amtI.oninput = () => { showCalc(); apNote(); ppHint(); };
    const ppF = s.querySelector('#ppF'), ppI = s.querySelector('#ePp'), ppH = s.querySelector('#ppHint');
    function ppHint() {
      const nm = ppI.value.trim(); if (!nm) { ppH.textContent = t('pp_hint'); return; }
      const was = (people(b.id, e.id)[ppKey(nm)] || { bal: 0 }).bal, a = calcAmt(amtI.value) || 0;
      ppH.textContent = t('pp_after') + ' ' + ppLine(Math.round((was + (dir === 'out' ? a : -a)) * 100) / 100, nm, b.currency);
    }
    ppI.oninput = ppHint; ppHint();
    s.querySelector('#ppOn').onclick = () => { ppF.hidden = false; s.querySelector('#ppOnW').hidden = true; ppI.focus(); };
    s.querySelectorAll('.opk').forEach(k => k.onclick = () => {
      let v = amtI.value.replace(/\s+$/, ''); if (!v) { amtI.focus(); return; }
      if (/[+\-−×*/]$/.test(v)) v = v.slice(0, -1);
      amtI.value = v + k.dataset.op; amtI.focus(); try { amtI.setSelectionRange(amtI.value.length, amtI.value.length); } catch (er) {} showCalc();
    });
    apNote();
    const noteI = s.querySelector('#eNote');
    noteI.addEventListener('change', () => {
      const hit = pastNotes(b, dir).find(x => x.note.toLowerCase() === noteI.value.trim().toLowerCase()); if (!hit) return;
      if (hit.cat && !s.querySelector('#eCat').value) setCat(hit.cat);
    });
    const eVeh = s.querySelector('#eVeh');
    if (eVeh) eVeh.addEventListener('change', () => { s.querySelector('#eOdoL').textContent = t('odometer') + ' (' + dU(uOf(items[eVeh.value])) + ')'; });
    s.querySelector('#rAdd').onclick = () => s.querySelector('#rFile').click();
    s.querySelector('#rCamB').onclick = () => s.querySelector('#rCam').click();
    s.querySelector('#rFile').onchange = s.querySelector('#rCam').onchange = async ev => {
      const f = ev.target.files[0]; ev.target.value = ''; if (!f) return;
      const d = await compressImage(f);
      if (!d) { s.querySelector('#eErr').textContent = t('err_photo'); return; }
      rData = d; rDrop = false; showR(d); s.querySelector('#rDel').hidden = false;
    };
    rV.onclick = () => { if (shown) bigR(!img.classList.contains('full')); };
    s.querySelector('#rDel').onclick = () => { rData = null; rDrop = true; shown = null; img.hidden = true; s.querySelector('#rView').hidden = true; s.querySelector('#rDel').hidden = true; };
    s.querySelectorAll('[data-dir]').forEach(x => x.onclick = () => { if (x.dataset.dir !== dir) { const o = collect(); o.dir = x.dataset.dir; o.status = e.status; o.hasReceipt = e.hasReceipt; o.by = e.by; o.byName = e.byName; if (!catsOf(b, o.dir).includes(o.cat)) o.cat = ''; entryForm(o.dir, o); } });
    const catS = s.querySelector('#eCatS'), catI = s.querySelector('#eCat');
    const setCat = v => {
      if (v && ![...catS.options].some(o => o.value === v)) { const o = document.createElement('option'); o.value = v; o.textContent = v; catS.insertBefore(o, catS.options[1]); }
      catS.value = v; catI.value = v; catI.hidden = true;
    };
    const ePaste = s.querySelector('#ePaste');
    if (ePaste) {
      const ta = s.querySelector('#eAlert'), errEl = s.querySelector('#eErr');
      const fill = txt => {
        const p = parseAlert(txt); if (!p) { errEl.textContent = t('alert_bad'); return false; }
        errEl.textContent = '';
        const nd = p.dir || dir;
        if (!ds.includes(nd)) { errEl.textContent = t('alert_wrong'); return true; }
        const o = collect();
        entryForm(nd, null, Object.assign(o, { dir: nd, amt: p.amt, date: p.date || o.date, time: p.time || o.time, note: o.note || p.note, cat: nd === dir ? o.cat : '', pm: bankPm() || o.pm, _guess: p.note, _alert: 1 })); return true;
      };
      ePaste.onclick = async () => { let x = ''; try { x = await navigator.clipboard.readText(); } catch (er) { } if (x && parseAlert(x)) { ta.hidden = true; fill(x); } else { ta.hidden = false; ta.focus(); } };
      ta.oninput = () => { if (parseAlert(ta.value)) { const v = ta.value; ta.value = ''; ta.hidden = true; fill(v); } };
    }
    if (pre && pre._alert) setTimeout(() => toast(t('alert_ok')), 50);
    catS.onchange = () => {
      const v = catS.value;
      if (v === '__new') { catI.value = ''; catI.hidden = false; catI.focus(); return; }
      catI.value = v; catI.hidden = true;
      const sv = s.querySelector('#eSvc'); if (sv && /servic|entretien/i.test(v)) sv.checked = true;
    };
    chipPick(s, 'ePm', 'm', v => { if (pmName(pm) !== v) pm = pmName(e.pm) === v ? e.pm : v; });
    if (e.id) s.querySelector('#eDel').onclick = () => {
      const copy = Object.assign({}, items[e.id]), twin = copy.xfer && Object.values(items).find(x => x.kind === 'entry' && x.xfer === copy.xfer && x.id !== copy.id);
      if (twin && items[twin.book] && canModify(items[twin.book], twin)) {
        ask(t('delete_twin_q', { b: items[twin.book].name }), t('delete_both'), () => { remove([copy.id], t('log_deleted', { x: entryDesc(b, copy) })); remove([twin.id], t('log_deleted', { x: entryDesc(items[twin.book], twin) })); toast(t('entry_deleted')); });
        return;
      }
      closeSheet(); remove([e.id], t('log_deleted', { x: entryDesc(b, copy) })); toast(t('entry_deleted'), t('undo'), () => put(Object.assign(copy, { hasReceipt: false }), t('log_added', { x: entryDesc(b, copy) }))); };
    const finish = (forced, again) => {
      const o = collect(), err = m => { s.querySelector('#eErr').textContent = m; };
      // 0 is allowed in your own books; a blank or negative amount never is. The cloud takes only amounts above 0 from invited members.
      if (o.amt == null || !(o.amt >= 0)) return err(t(own ? 'err_amount0' : 'err_amount'));
      if (!o.amt) { if (!own) return err(t('err_amount')); o.amt = 0; }
      const rec = { id: o.id || uid(), kind: 'entry', book: b.id, dir: o.dir, amt: o.amt, date: o.date, time: o.time, note: o.note, cat: o.cat, pm: o.pm, ts: o.ts || Date.now() };
      if (o.pp) rec.pp = o.pp;
      if (b.vehicles) { rec.veh = o.veh || ''; rec.odo = o.odo || null; rec.qty = o.qty || null; rec.svc = !!o.svc; }
      else if (e.id) ['veh', 'odo', 'qty', 'svc'].forEach(k => { if (e[k] != null) rec[k] = e[k]; });
      if (e.by) { rec.by = e.by; rec.byName = e.byName; }
      ['xfer', 'xbook', 'rid', 'bf'].forEach(k => { if (e[k]) rec[k] = e[k]; });
      rec.hasReceipt = !!(rData || (e.hasReceipt && !rDrop));
      if (b.cloud) {
        const need = needsApproval(b, rec);
        if (own) rec.status = forced || (e.status === 'pending' && need ? 'pending' : e.status === 'rejected' ? 'rejected' : '');
        else {
          rec.status = need ? 'pending' : '';
          if (need && !rec.hasReceipt) return err(t('err_receipt'));
        }
      }
      const logKey = forced === 'approved' ? 'log_approved' : forced === 'rejected' ? 'log_rejected' : e.id ? 'log_edited' : 'log_added';
      closeSheet();
      // on the phone, the photo is stored together with the entry, so there is never one without the other
      const pic = rData || (rDrop && e.hasReceipt ? null : undefined);
      const done = put(rec, t(logKey, { x: entryDesc(b, rec) }), b.cloud || pic === undefined ? null : { [rec.id]: pic });
      if (b.cloud && pic) done.then(ok => { if (ok) storeReceipt(b, rec.id, pic); });
      else if (b.cloud && pic === null) Cloud.deleteReceipt(b.id, rec.id);
      done.then(ok => { if (ok) setTimeout(() => budgetWarn(b, rec), 1200); });
      toast(t(forced === 'approved' ? 'approved_t' : forced === 'rejected' ? 'rejected_t' : rec.status === 'pending' ? 'sent_approval' : e.id ? 'entry_updated' : again ? 'saved_next' : 'entry_saved'));
      if (again) done.then(ok => { if (ok) setTimeout(() => entryForm(rec.dir, null, { date: rec.date, pm: rec.pm, veh: rec.veh || undefined }), 60); });
    };
    s.querySelector('#ef').onsubmit = ev => { ev.preventDefault(); finish(''); };
    const ag = s.querySelector('#eAgain'); if (ag) ag.onclick = () => finish('', true);
    const ap = s.querySelector('#eApp'); if (ap) ap.onclick = () => finish('approved');
    const rj = s.querySelector('#eRej'); if (rj) rj.onclick = () => finish('rejected');
  });
}
function entryView(e) {
  const b = items[e.book], vn = items[e.veh], can = canModify(b, e);
  const rows = [[t('date'), fmtDate(e.date) + (e.time ? ' · ' + tm(e.time) : '')], [t('remark'), e.note || '—'], [t('category'), e.cat || '—'], [t('pay_mode'), pmName(e.pm) || '—']];
  if (vn) rows.push([t('vehicle'), vn.name]);
  if (e.odo) rows.push([t('odometer'), showDist(e.odo, uOf(vn))]);
  if (e.byName) rows.push([t('added_by'), whoIs(b, e.by, e.byName)]);
  if (e.status) rows.push([t('status'), t('st_' + e.status)]);
  openSheet(`<h2>${esc(dirLabel(b, e.dir))}</h2><p class="amt ${e.dir}" style="font-size:30px;margin:0 0 10px">${money(e.amt, b.currency)}</p>${rows.map(([k, v]) => `<div class="row"><span>${esc(k)}</span><span style="flex:none;text-align:right">${esc(v)}</span></div>`).join('')}<img id="vImg" alt="" hidden style="width:100%;border-radius:12px;margin-top:12px">${can ? '' : `<p class="note">${esc(t(roleOf(b) === 'viewer' ? 'view_only' : 'not_yours'))}</p>`}<div class="acts"><button data-close>${esc(t('close'))}</button><button type="button" id="vShr">${esc(t('share'))}</button>${can ? `<button class="primary" id="vEdit">✎ ${esc(t('edit_entry'))}</button>` : ''}</div>`, s => {
    s.querySelector('#vShr').onclick = async () => {
      const txt = [b.name, dirLabel(b, e.dir) + ': ' + money(e.amt, b.currency)].concat(rows.filter(r => r[1] !== '—' && r[0] !== t('added_by')).map(r => r[0] + ': ' + r[1])).join('\n');
      if (navigator.share) { try { await navigator.share({ text: txt }); return; } catch (er) { if (er && er.name === 'AbortError') return; } }
      window.open('https://wa.me/?text=' + encodeURIComponent(txt), '_blank', 'noopener');
    };
    const ed = s.querySelector('#vEdit'); if (ed) ed.onclick = () => entryForm(null, Object.assign({}, items[e.id] || e));
    if (e.hasReceipt) loadReceipt(b, e.id).then(d => { if (okImg(d)) { const i = s.querySelector('#vImg'); if (i) { i.src = d; i.hidden = false; } } });
  });
}


/* ---------- Phase 3: Premium ---------- */
function isPremium() {
  if (C.IS_PREMIUM || playFree()) return true;
  const p = S.premium;
  if (!p || !p.u || p.u < today()) return false;
  return !p.e || !!(me && me.email && me.email.toLowerCase() === p.e.toLowerCase());
}
function premiumGate() { if (!C.ENFORCE_LIMITS || isPremium()) return true; premiumSheet(); return false; }
const b64u = s => { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return Uint8Array.from(atob(s), c => c.charCodeAt(0)); };
async function verifyCode(code) {
  const parts = String(code || '').replace(/\s+/g, '').split('.');
  if (parts.length !== 2 || !C.PREMIUM_PUBLIC_KEY || !(window.crypto && crypto.subtle)) return null;
  try {
    const key = await crypto.subtle.importKey('jwk', C.PREMIUM_PUBLIC_KEY, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
    const ok = await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, b64u(parts[1]), new TextEncoder().encode(parts[0]));
    if (!ok) return null;
    const d = JSON.parse(new TextDecoder().decode(b64u(parts[0])));
    return d && /^\d{4}-\d{2}-\d{2}$/.test(d.u) ? d : null;
  } catch (e) { return null; }
}
/* Free and Premium side by side, built from config.js so it always matches what the app enforces */
function plansSheet() {
  const L = C.FREE_LIMITS || {}, Y = 'y', N = 'n', cloudFree = !!C.SYNC_FOR_ALL;
  const rows = [
    [t('pl_books'), L.books, t('unlimited')],
    [t('pl_shared'), t('unlimited'), t('unlimited')],
    [t('pl_entries'), t('unlimited'), t('unlimited')],
    [t('pl_modes'), Y, Y],
    [t('pl_reports'), Y, Y],
    [t('pl_budget'), Y, Y],
    [t('pl_transfer'), Y, Y],
    [t('pl_loans'), Y, Y],
    [t('pl_goals'), Y, Y],
    [t('pl_csv'), Y, Y],
    [t('pl_import'), N, Y],
    [t('pl_offline'), Y, Y],
    [t('pl_cloud'), cloudFree ? Y : N, Y],
    [t('pl_vehicles'), L.vehicles, t('unlimited')],
    [t('pl_rems'), L.reminders, t('unlimited')],
    [t('pl_pdf'), N, Y],
    [t('pl_recur'), N, Y],
    [t('pl_catbud'), N, Y]
  ];
  const cell = v => v === Y ? `<td class="yes" aria-label="${esc(t('yes'))}">✓</td>` : v === N ? `<td class="no" aria-label="${esc(t('no'))}">—</td>` : `<td>${esc(String(v))}</td>`;
  const pr = C.PRICES || {}, price = [pr.monthly, pr.yearly].filter(Boolean).join(' · ');
  const note = playFree() ? t('pl_note_android') : !C.ENFORCE_LIMITS ? t('pl_note_all_free') : isPremium() ? t('pl_note_you_premium') : '';
  const canBuy = !S.android && !isPremium() && C.ENFORCE_LIMITS;
  openSheet(`<h2>${esc(t('compare_plans'))}</h2>${note ? `<div class="alert">${esc(note)}</div>` : ''}
<table class="plans"><thead><tr><th>${esc(t('feature'))}</th><th>${esc(t('plan_free_s'))}</th><th>${esc(t('plan_premium_s'))}</th></tr></thead>
<tbody>${rows.map(r => `<tr><th scope="row">${esc(r[0])}</th>${cell(r[1])}${cell(r[2])}</tr>`).join('')}</tbody></table>
${price && !S.android ? `<p class="note">${esc(t('pl_price', { p: price }))}</p>` : ''}
<div class="acts"><button type="button" data-close>${esc(t('close'))}</button>${canBuy ? `<button class="primary" id="plGo">${esc(t('go_premium'))}</button>` : ''}</div>`, s => {
    const g = s.querySelector('#plGo'); if (g) g.onclick = premiumSheet;
  });
}
/* tell friends: the phone's share menu, or WhatsApp where sharing isn't available */
async function shareApp() {
  const url = new URL('get.html', location.href).href, text = t('share_app_text', { a: C.APP_NAME });
  if (navigator.share) {
    try { await navigator.share({ title: C.APP_NAME, text, url }); return; }
    catch (e) { if (e && e.name === 'AbortError') return; }
  }
  window.open('https://wa.me/?text=' + encodeURIComponent(text + ' ' + url), '_blank', 'noopener');
}
// Pay buttons: PAY_LINKS { monthly, yearly } gives one button per plan; PAY_LINK alone gives a single button
function payButtons() {
  const L = C.PAY_LINKS || {}, btn = (href, label, cls) => `<a class="btnlink${cls}" href="${esc(href)}" target="_blank" rel="noopener">${esc(label)}</a>`;
  const out = [];
  if (L.monthly) out.push(btn(L.monthly, t('pay_now') + ' – ' + t('monthly'), L.yearly ? '' : ' primary'));
  if (L.yearly) out.push(btn(L.yearly, t('pay_now') + ' – ' + t('yearly'), ' primary'));
  if (!out.length && C.PAY_LINK) out.push(btn(C.PAY_LINK, t('pay_now'), ' primary'));
  return out.join('');
}
function premiumSheet(prefill, msg) {
  const p = S.premium, active = isPremium();
  const perks = arr('premium_perks').map(x => `<li>${esc(x)}</li>`).join('');
  const wa = C.SUPPORT_WHATSAPP ? `https://wa.me/${encodeURIComponent(C.SUPPORT_WHATSAPP)}?text=${encodeURIComponent(t('wa_paid', { a: C.APP_NAME, e: me ? me.email : '' }))}` : '';
  openSheet(`<h2>${esc(t(active ? 'premium_active' : 'go_premium'))}</h2>
${active && p ? `<p class="note">${esc(t('premium_until', { d: fmtDate(p.u) }))}${p.e ? ' · ' + esc(p.e) : ''}</p>` : `<p class="note">${esc(t('premium_intro'))}</p>`}
<ul class="perks">${perks}</ul><p><button type="button" class="linkbtn" id="pCmp">${esc(t('compare_plans'))} →</button></p>
${active ? '' : `<div class="kpis">${C.PRICES && C.PRICES.monthly ? `<div class="kpi"><span>${esc(t('monthly'))}</span><b>${esc(C.PRICES.monthly)}</b></div>` : ''}${C.PRICES && C.PRICES.yearly ? `<div class="kpi"><span>${esc(t('yearly'))}</span><b>${esc(C.PRICES.yearly)}</b></div>` : ''}</div>
<ol class="steps"><li>${esc(t('pay_step1'))}</li><li>${esc(t('pay_step2'))}</li><li>${esc(t('pay_step3'))}</li></ol>
<div class="tools">${payButtons()}${wa ? `<a class="btnlink" href="${esc(wa)}" target="_blank" rel="noopener">${esc(t('send_receipt'))}</a>` : ''}</div>
${C.SUPPORT_EMAIL ? `<p class="note">${esc(t(wa ? 'or_email' : 'email_receipt', { e: C.SUPPORT_EMAIL }))}</p>` : ''}`}
<label class="f">${esc(t('unlock_code'))}<textarea id="pCode" rows="3" style="min-height:80px;font-size:14px" placeholder="${esc(t('unlock_ph'))}">${esc(typeof prefill === 'string' ? prefill : '')}</textarea></label>
<p><button type="button" class="linkbtn" id="pPaste">${esc(t('paste'))}</button></p>
<p class="err" id="pErr">${esc(msg || '')}</p>
<div class="acts"><button type="button" data-close>${esc(t('close'))}</button><button class="primary" id="pGo">${esc(t('unlock'))}</button></div>`, s => {
    s.querySelector('#pCmp').onclick = plansSheet;
    s.querySelector('#pPaste').onclick = async () => {
      const box = s.querySelector('#pCode');
      try { const x = await navigator.clipboard.readText(); if (x) box.value = x.trim(); } catch (e) { }
      box.focus();
    };
    s.querySelector('#pGo').onclick = async () => {
      const err = m => { s.querySelector('#pErr').textContent = m; };
      const d = await verifyCode(s.querySelector('#pCode').value);
      if (!d) return err(t(C.PREMIUM_PUBLIC_KEY ? 'code_bad' : 'code_not_ready'));
      if (d.u < today()) return err(t('code_expired'));
      if (d.e && !(me && me.email && me.email.toLowerCase() === d.e.toLowerCase())) return err(t('code_email', { e: d.e }));
      S.premium = { u: d.u, e: d.e || '', p: d.p || '' }; saveS(); clearUnlock();
      closeSheet(); relist(); toast(t('premium_on', { d: fmtDate(d.u) }));
    };
  });
}

/* ---------- Phase 3: recurring entries ---------- */
function nextDate(r, from) {
  const d = pd(from);
  if (r.every === 'week') d.setDate(d.getDate() + 7);
  else if (r.every === 'year') d.setFullYear(d.getFullYear() + 1);
  else { const day = r.day || d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + 1); d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); }
  return ymd(d);
}
let recurT = 0;
const recurSoon = () => { clearTimeout(recurT); recurT = setTimeout(runRecurring, 1500); };
function runRecurring() {
  const td = today(), add = [];
  for (const r of all('recur')) {
    const b = items[r.book];
    if (!b || b.archived || !canEdit(b) || r.paused || !r.next || r.next > td) continue;
    if (!(r.amt > 0)) continue;
    if (b.cloud && !(r.by ? r.by === (me && me.uid) : isOwnerB(b))) continue; // only the person who set it up adds the entries
    const o = Object.assign({}, r); let n = 0;
    while (o.next <= td && n < 36) {
      const id = r.id + '_' + o.next;
      if (!items[id] && dirsOf(b).includes(r.dir)) {
        const e = { id, kind: 'entry', book: b.id, dir: r.dir, amt: r.amt, date: o.next, time: '', note: r.note, cat: r.cat, pm: r.pm, rid: r.id, ts: Date.now() + n };
        if (b.cloud && !isOwnerB(b)) e.status = needsApproval(b, e) ? 'pending' : '';
        else if (b.cloud) e.status = '';
        add.push(e);
      }
      o.next = nextDate(r, o.next); n++;
    }
    add.push(o);
  }
  if (add.length) save(add, t('log_recurring'));
}
const everyLabel = e => t({ week: 'every_week', month: 'every_month', year: 'every_year' }[e] || 'every_month');
function recurringSheet(id) {
  const b = items[id], rs = all('recur', id).sort((x, y) => (x.next || '').localeCompare(y.next || ''));
  openSheet(`<h2>${esc(t('recurring'))}</h2><p class="note">${esc(t('recurring_note'))}</p>
${rs.length ? rs.map(r => `<div class="rem"><span class="dot${r.paused ? ' soon' : ''}"></span><div><b>${esc(r.note || r.cat || dirLabel(b, r.dir))} · <span class="${r.dir}">${money(r.amt, b.currency)}</span></b><span>${esc(dirLabel(b, r.dir))} · ${esc(everyLabel(r.every))} · ${esc(r.paused ? t('paused') : t('next_on', { d: fmtDate(r.next) }))}</span></div>${canEdit(b) ? `<button data-rc="${esc(r.id)}">${esc(t('edit'))}</button>` : ''}</div>`).join('') : `<p class="sub">${esc(t('no_recurring'))}</p>`}
<div class="acts">${canEdit(b) ? `<button class="primary" id="rcAdd">${esc(t('add_recurring'))}</button>` : ''}<button data-close>${esc(t('close'))}</button></div>`, s => {
    const a = s.querySelector('#rcAdd'); if (a) a.onclick = () => { if (premiumGate()) recurForm(id); };
    s.querySelectorAll('[data-rc]').forEach(x => x.onclick = () => recurForm(id, Object.assign({}, items[x.dataset.rc])));
  });
}
function recurForm(bid, r) {
  const b = items[bid], ds = dirsOf(b), pms = payModes();
  r = r || { dir: ds.includes('out') ? 'out' : 'in', every: 'month', next: today(), pm: pms[0] };
  let dir = r.dir, pm = r.pm || '';
  const cats = () => catsOf(b, dir);
  openSheet(`<form id="rcf" novalidate><h2>${esc(t(r.id ? 'edit_recurring' : 'add_recurring'))}</h2>
${ds.length > 1 ? `<div class="chips seg" id="rcDir"><button type="button" data-d="in" class="${dir === 'in' ? 'on' : ''}">${esc(dirLabel(b, 'in'))}</button><button type="button" data-d="out" class="${dir === 'out' ? 'on o' : ''}">${esc(dirLabel(b, 'out'))}</button></div>` : ''}
<label class="f">${esc(t('amount'))} (${esc(b.currency)})<input id="rcAmt" inputmode="decimal" value="${r.amt ?? ''}" data-focus></label>
<label class="f">${esc(t('remark'))}<input id="rcNote" value="${esc(r.note || '')}" placeholder="${esc(t('recurring_ph'))}"></label>
<label class="f">${esc(t('category'))}<input id="rcCat" list="rcCatL" value="${esc(r.cat || '')}"></label><datalist id="rcCatL">${cats().map(c => `<option value="${esc(c)}">`).join('')}</datalist>
<div class="f">${esc(t('pay_mode'))}${chipsHtml('rcPm', pms, pmName(pm), 'm')}</div>
<div class="g2"><label class="f">${esc(t('repeats'))}<select id="rcEv">${opt('week', t('every_week'), r.every)}${opt('month', t('every_month'), r.every)}${opt('year', t('every_year'), r.every)}</select></label><label class="f">${esc(t(r.id ? 'next_date' : 'first_date'))}<input type="date" id="rcNext" value="${esc(r.next || today())}"></label></div>
${r.id ? `<label class="sw"><span>${esc(t('pause'))}</span><input type="checkbox" id="rcPause"${r.paused ? ' checked' : ''}></label>` : ''}
<p class="note">${esc(t('recurring_how'))}</p><p class="err" id="rcErr"></p>
<div class="acts">${r.id ? `<button type="button" class="danger" id="rcDel">${esc(t('delete'))}</button>` : ''}<button type="button" data-close>${esc(t('cancel'))}</button><button class="primary">${esc(t('save'))}</button></div></form>`, s => {
    const dd = s.querySelector('#rcDir');
    if (dd) dd.onclick = ev => { const c = ev.target.closest('[data-d]'); if (!c) return; dir = c.dataset.d; dd.querySelectorAll('button').forEach(x => { x.classList.toggle('on', x === c); x.classList.toggle('o', x === c && dir === 'out'); }); s.querySelector('#rcCatL').innerHTML = cats().map(c2 => `<option value="${esc(c2)}">`).join(''); };
    chipPick(s, 'rcPm', 'm', v => { if (pmName(pm) !== v) pm = pmName(r.pm) === v ? r.pm : v; });
    if (r.id) s.querySelector('#rcDel').onclick = () => { closeSheet(); remove([r.id], t('log_recurring_del', { x: r.note || r.cat || '' })); toast(t('deleted')); };
    s.querySelector('#rcf').onsubmit = ev => {
      ev.preventDefault();
      const amt = num(val(s, 'rcAmt')), next = val(s, 'rcNext') || today();
      if (!(amt > 0)) { s.querySelector('#rcErr').textContent = t('err_amount'); return; }
      const rec = Object.assign({}, r, { id: r.id || uid(), kind: 'recur', book: bid, dir, amt, note: val(s, 'rcNote'), cat: val(s, 'rcCat'), pm, every: val(s, 'rcEv'), next, day: pd(next).getDate() });
      const ps = s.querySelector('#rcPause'); rec.paused = !!(ps && ps.checked);
      closeSheet(); put(rec, t('log_recurring_save', { x: rec.note || rec.cat || '' })); runRecurring(); toast(t('saved'));
    };
  });
}

/* ---------- Phase 3: budgets per category ---------- */
function budgetRows(b) {
  const bud = b.catBudgets || {}, keys = Object.keys(bud).filter(k => bud[k] > 0);
  if (!keys.length) return [];
  const [a, z] = monthRange(0), spent = {};
  all('entry', b.id).forEach(e => { if (e.dir === 'out' && counts(e) && e.date >= a && e.date <= z) spent[e.cat] = (spent[e.cat] || 0) + e.amt; });
  return keys.map(k => ({ cat: k, budget: bud[k], spent: spent[k] || 0, pct: (spent[k] || 0) / bud[k] })).sort((x, y) => y.pct - x.pct);
}
function budgetHtml(b) {
  const rows = budgetRows(b); if (!rows.length) return '';
  return `<div class="card"><h3>${esc(t('budgets_month'))}</h3>${rows.map(r => {
    const cls = r.pct >= 1 ? '' : r.pct >= 0.8 ? 'w' : 'g', left = r.budget - r.spent;
    return `<div class="bar"><div class="bl"><span>${esc(r.cat)}</span><b>${money(r.spent, b.currency)} / ${money(r.budget, b.currency)}</b></div><div class="bt"><i class="${cls}" style="width:${Math.min(100, r.pct * 100).toFixed(1)}%"></i></div><small class="${left < 0 ? 'out' : 'note'}">${esc(left < 0 ? t('over_by', { x: money(-left, b.currency) }) : t('left_x', { x: money(left, b.currency) }))}</small></div>`;
  }).join('')}</div>`;
}
function budgetWarn(b, e) {
  if (e.dir !== 'out' || !e.cat || !(b.catBudgets || {})[e.cat]) return;
  const r = budgetRows(b).find(x => x.cat === e.cat);
  if (r && r.pct >= 1) toast(t('budget_over', { c: e.cat }));
  else if (r && r.pct >= 0.8) toast(t('budget_near', { c: e.cat, p: Math.round(r.pct * 100) }));
}

/* ---------- Phase 3: transfers between books ---------- */
const xferTargets = id => all('book').filter(x => x.id !== id && !x.archived && canEdit(x) && dirsOf(x).includes('in'));
function transferForm(fromId) {
  const from = items[fromId], tg = xferTargets(fromId);
  if (!tg.length) { toast(t('no_targets')); return; }
  openSheet(`<form id="xf2" novalidate><h2>${esc(t('transfer_title'))}</h2><p class="note">${esc(t('transfer_note', { b: from.name }))}</p>
<label class="f">${esc(t('to_book'))}<select id="xTo">${tg.map(x => `<option value="${esc(x.id)}">${esc(x.name)} (${esc(x.currency)})</option>`).join('')}</select></label>
<label class="f">${esc(t('amount'))} (${esc(from.currency)})<input id="xAmt" inputmode="decimal" data-focus></label>
<label class="f" id="xRecW" hidden><span id="xRecL"></span><input id="xRec" inputmode="decimal"></label>
<div class="g2"><label class="f">${esc(t('date'))}<input type="date" id="xDate" value="${today()}"></label><label class="f">${esc(t('remark'))}<input id="xNote" placeholder="${esc(t('optional'))}"></label></div>
<p class="err" id="xErr"></p><div class="acts"><button type="button" data-close>${esc(t('cancel'))}</button><button class="primary">${esc(t('transfer'))}</button></div></form>`, s => {
    const sync = () => { const to = items[val(s, 'xTo')], diff = to.currency !== from.currency; s.querySelector('#xRecW').hidden = !diff; s.querySelector('#xRecL').textContent = t('amount_received', { c: to.currency }); };
    sync(); s.querySelector('#xTo').onchange = sync;
    s.querySelector('#xf2').onsubmit = ev => {
      ev.preventDefault();
      const to = items[val(s, 'xTo')], amt = num(val(s, 'xAmt')), diff = to.currency !== from.currency, rec = diff ? num(val(s, 'xRec')) : amt;
      if (!(amt > 0)) { s.querySelector('#xErr').textContent = t('err_amount'); return; }
      if (!(rec > 0)) { s.querySelector('#xErr').textContent = t('err_received'); return; }
      const x = uid(), date = val(s, 'xDate') || today(), note = val(s, 'xNote'), tm0 = nowT(), cat = t('transfer');
      const outE = { id: uid(), kind: 'entry', book: from.id, dir: 'out', amt, date, time: tm0, cat, pm: '', note: t('transfer_to', { b: to.name }) + (note ? ' · ' + note : ''), xfer: x, xbook: to.id, ts: Date.now() };
      const inE = { id: uid(), kind: 'entry', book: to.id, dir: 'in', amt: rec, date, time: tm0, cat, pm: '', note: t('transfer_from', { b: from.name }) + (note ? ' · ' + note : ''), xfer: x, xbook: from.id, ts: Date.now() + 1 };
      [[from, outE], [to, inE]].forEach(([bk, e]) => { if (bk.cloud) e.status = !isOwnerB(bk) && needsApproval(bk, e) ? 'pending' : ''; });
      closeSheet();
      if (!from.cloud && !to.cloud) save([outE, inE]); // both halves together
      else { save([outE], t('log_added', { x: entryDesc(from, outE) })); save([inE], t('log_added', { x: entryDesc(to, inE) })); }
      toast(t('transfer_done', { b: to.name }));
    };
  });
}

/* ---------- Phase 3: PDF statements ---------- */
const loaded = {};
function loadScript(src) {
  if (!loaded[src]) loaded[src] = new Promise((res, rej) => { const sc = document.createElement('script'); sc.src = src; sc.onload = res; sc.onerror = () => { delete loaded[src]; rej(new Error('load')); }; document.body.appendChild(sc); });
  return loaded[src];
}
function pdfForm(id) {
  if (!premiumGate()) return;
  let per = 'month';
  openSheet(`<form id="pdfF" novalidate><h2>${esc(t('pdf_statement'))}</h2><p class="note">${esc(items[id].name)}</p>
<label class="f">${esc(t('date_range'))}<select id="pdP">${perOpts(true).map(([v, l]) => opt(v, l, per)).join('')}</select></label>
<div class="g2" id="pdC" hidden><label class="f">${esc(t('from'))}<input type="date" id="pdF"></label><label class="f">${esc(t('to'))}<input type="date" id="pdT"></label></div>
<p class="err" id="pdErr"></p><div class="acts"><button type="button" data-close>${esc(t('cancel'))}</button><button class="primary">${esc(t('make_pdf'))}</button></div></form>`, s => {
    s.querySelector('#pdP').onchange = ev => { per = ev.target.value; s.querySelector('#pdC').hidden = per !== 'custom'; };
    s.querySelector('#pdfF').onsubmit = async ev => {
      ev.preventDefault();
      s.querySelector('#pdErr').textContent = t('please_wait');
      try { await loadScript('pdf.bundle.js'); } catch (e) { s.querySelector('#pdErr').textContent = t('pdf_load_fail'); return; }
      const [a, z] = rangeOf(per, val(s, 'pdF'), val(s, 'pdT'));
      const label = per === 'custom' ? (fmtDate(val(s, 'pdF')) || '…') + ' – ' + (fmtDate(val(s, 'pdT')) || '…') : perOpts(true).find(p => p[0] === per)[1];
      let file;
      try { file = exportPDF(id, a, z, label); } catch (e) { s.querySelector('#pdErr').textContent = t('pdf_fail'); return; }
      fileActions(file, items[id].name);
    };
  });
}
function exportPDF(id, a, z, label) {
  const b = items[id], c = b.currency, ds = dirsOf(b), list = sorted(modeEntries(b));
  const nfc = new Intl.NumberFormat(NL, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const m = x => nfc.format(x), mc = x => (x < 0 ? '-' : '') + c + ' ' + nfc.format(Math.abs(x));
  let open = 0; list.forEach(e => { if (e.date < a && counts(e)) open += e.dir === 'in' ? e.amt : -e.amt; });
  const f = list.filter(e => e.date >= a && e.date <= z), s = sums(f);
  let head, rows, cs, bal = open;
  const st = e => e.status === 'pending' ? ' (' + t('st_pending') + ')' : e.status === 'rejected' ? ' (' + t('st_rejected') + ')' : '';
  const base = e => [fmtDate(e.date), (e.note || '') + st(e), e.cat || '', pmName(e.pm)];
  if (b.mode === 'mixed') {
    head = [t('date'), t('remark'), t('category'), t('pay_mode'), t('cash_in'), t('cash_out'), t('balance')];
    rows = [[fmtDate(a === '0000-01-01' ? (f[0] || {}).date || today() : a), t('opening_balance'), '', '', '', '', m(open)]].concat(f.map(e => { if (counts(e)) bal += e.dir === 'in' ? e.amt : -e.amt; return base(e).concat([e.dir === 'in' ? m(e.amt) : '', e.dir === 'out' ? m(e.amt) : '', m(bal)]); }));
    cs = { 4: { halign: 'right' }, 5: { halign: 'right' }, 6: { halign: 'right' } };
  } else if (b.mode === 'ie') {
    head = [t('date'), t('remark'), t('category'), t('pay_mode'), t('income'), t('expense')];
    rows = f.map(e => base(e).concat([e.dir === 'in' ? m(e.amt) : '', e.dir === 'out' ? m(e.amt) : '']));
    cs = { 4: { halign: 'right' }, 5: { halign: 'right' } };
  } else {
    head = [t('date'), t('remark'), t('category'), t('pay_mode'), t('amount')];
    rows = f.map(e => base(e).concat([m(e.amt)]));
    cs = { 4: { halign: 'right' } };
  }
  const summary = b.mode === 'mixed' ? [[t('opening_balance'), mc(open), open < 0 ? 'neg' : ''], [t('total_in'), mc(s.i)], [t('total_out'), mc(s.o)], [t('closing_balance'), mc(open + s.n), open + s.n < 0 ? 'neg' : '']]
    : b.mode === 'ie' ? [[t('income'), mc(s.i)], [t('expenses'), mc(s.o)], [t('profit_loss'), mc(s.n), s.n < 0 ? 'neg' : '']]
      : b.mode === 'in' ? [[t('total_collected'), mc(s.i)], [t('entries'), String(f.length)]] : [[t('total_spent'), mc(s.o)], [t('entries'), String(f.length)]];
  if (!rows.length) rows = [[t('no_entries_period'), '', '', ''].concat(head.slice(4).map(() => ''))];
  const catDir = ds.includes('out') ? 'out' : 'in';
  const blob = window.makeStatement({
    title: b.name, subtitle: t('pdf_sub', { p: label, c: c }), app: C.APP_NAME, statementLabel: t('pdf_statement'),
    summary, head, rows, colStyles: cs,
    cats: group(f.filter(e => e.dir === catDir), e => e.cat).map(([k, v]) => [k, m(v)]), catsTitle: t('out_by_cat', { x: dirLabel(b, catDir) }), amountLabel: t('amount') + ' (' + c + ')',
    footer: t('pdf_footer', { a: C.APP_NAME, d: fmtDate(today()) }), pageLabel: t('page')
  });
  return { blob, name: safeName(b.name) + ' statement ' + today() + '.pdf' };
}

/* ---------- carry forward: start a new book with the closing balance ---------- */
function nextName(n) {
  const m = n.match(/^(.*?)(\d{4})(\D*)$/);
  if (m && +m[2] > 1990 && +m[2] < 2200) return m[1] + (+m[2] + 1) + m[3];
  const d = new Date();
  return n + ' ' + (d.getFullYear() + (d.getMonth() >= 10 ? 1 : 0));
}
function carryForm(id) {
  if (blocked('books')) return;
  const b = items[id], own = isOwnerB(b), mixed = b.mode === 'mixed';
  const vs = b.vehicles ? all('vehicle', id) : [], rs = all('rem', id), rcs = all('recur', id);
  const cloudOK = b.cloud && cloudOn && me && (C.SYNC_FOR_ALL || C.IS_PREMIUM);
  const d0 = new Date(), start0 = d0.getMonth() === 11 && d0.getDate() >= 15 ? (d0.getFullYear() + 1) + '-01-01' : today();
  const balTo = dt => { let x = 0; all('entry', id).forEach(e => { if (e.date < dt && counts(e)) x += e.dir === 'in' ? e.amt : -e.amt; }); return x; };
  const sw = (k, label, note, on) => `<label class="sw"><span>${esc(label)}${note ? `<small>${esc(note)}</small>` : ''}</span><input type="checkbox" role="switch" id="${k}"${on ? ' checked' : ''}></label>`;
  openSheet(`<form id="cfF" novalidate><h2>${esc(t('carry_forward'))}</h2><p class="note">${esc(t(mixed ? 'cf_intro' : 'cf_intro_plain', { b: b.name }))}</p>
<label class="f">${esc(t('cf_new_name'))}<input id="cfName" value="${esc(nextName(b.name))}" data-focus></label>
<label class="f">${esc(t('cf_start'))}<input type="date" id="cfDate" value="${start0}"></label>
${mixed ? `<div class="alert" id="cfBal"></div>` : ''}<p class="note" id="cfLeft"></p>
${vs.length ? sw('cfVeh', t('cf_copy_veh'), t('cf_copy_veh_note'), true) : ''}
${rcs.length && own ? sw('cfRec', t('cf_move_rec'), t('cf_move_rec_note'), true) : ''}
${own ? sw('cfArch', t('cf_archive'), t('cf_archive_note'), true) : ''}
${cloudOK ? sw('cfCloud', t('keep_cloud'), shared(b) ? t('cf_members_note') : '', true) : ''}
<p class="err" id="cfErr"></p><div class="acts"><button type="button" data-close>${esc(t('cancel'))}</button><button class="primary">${esc(t('cf_create'))}</button></div></form>`, s => {
    const upd = () => {
      const dt = val(s, 'cfDate') || today(), bal = balTo(dt), later = all('entry', id).filter(e => e.date >= dt).length;
      const bx = s.querySelector('#cfBal');
      if (bx) bx.innerHTML = `<span>${esc(t('cf_bal'))}: <b class="${bal < 0 ? 'out' : 'in'}">${money(bal, b.currency)}</b></span>`;
      s.querySelector('#cfLeft').textContent = later ? t('cf_later', { n: later }) : '';
    };
    s.querySelector('#cfDate').oninput = upd; upd();
    s.querySelector('#cfF').onsubmit = ev => {
      ev.preventDefault();
      const name = val(s, 'cfName'), dt = val(s, 'cfDate') || today();
      if (!name) { s.querySelector('#cfErr').textContent = t('err_name'); return; }
      const ck = k => { const el = s.querySelector('#' + k); return !!(el && el.checked); };
      const copyV = ck('cfVeh'), moveR = ck('cfRec'), arch = ck('cfArch'), toCloud = ck('cfCloud'), bal = mixed ? balTo(dt) : 0;
      const nb = { id: uid(), kind: 'book', name, currency: b.currency, mode: b.mode, vehicles: !!b.vehicles, tpl: b.tpl, archived: false, created: Date.now(),
        cats: JSON.parse(JSON.stringify(b.cats || { in: [], out: [] })), budget: b.budget || 0, catBudgets: Object.assign({}, b.catBudgets || {}) };
      if (b.approval && toCloud) nb.approval = Object.assign({}, b.approval);
      const strip = o => { ['by', 'byName', 'upd', 'status', 'ts'].forEach(k => delete o[k]); return o; };
      const kids = [];
      if (mixed && Math.abs(bal) > 0.004) kids.push({ id: uid(), kind: 'entry', book: nb.id, dir: bal < 0 ? 'out' : 'in', amt: Math.round(Math.abs(bal) * 100) / 100, date: dt, time: '', cat: t('cf_cat'), pm: '', note: t('cf_entry_note', { b: b.name }), bf: true, ts: Date.now() });
      if (copyV) {
        const map = {};
        vs.forEach(v => { const nv = strip(Object.assign({}, v, { id: uid(), book: nb.id })); nv.odo = vehOdo(v); nv.start = nv.odo; map[v.id] = nv.id; kids.push(nv); });
        rs.forEach(r => { if (map[r.veh]) kids.push(strip(Object.assign({}, r, { id: uid(), book: nb.id, veh: map[r.veh] }))); });
      }
      if (moveR) rcs.forEach(r => kids.push(strip(Object.assign({}, r, { id: uid(), book: nb.id }))));
      closeSheet(); reveal('');
      save([nb, ...kids]); // on this phone first, then to the cloud, so nothing is lost if the connection drops
      if (toCloud) moveToCloud([nb.id], t('cf_log', { b: b.name }));
      if (moveR) remove(rcs.map(r => r.id), t('cf_log_old', { b: name }));
      if (arch) put(Object.assign({}, b, { archived: true }), t('cf_log_old', { b: name }));
      openBook(nb.id);
      toast(t('cf_done', { b: name }));
    };
  });
}

/* ---------- statement ready: preview, save, share ---------- */
function canShareFile(file) {
  try { return !!(navigator.share && navigator.canShare && navigator.canShare({ files: [new File([file.blob], file.name, { type: file.blob.type })] })); } catch (e) { return false; }
}
function fileActions(file, title) {
  const sh = canShareFile(file);
  openSheet(`<h2>${esc(t('pdf_ready'))}</h2><p class="note">${esc(file.name)}</p><div class="acts col">
<button class="primary" id="faPv">${esc(t('preview'))}</button>
<button id="faSv">${esc(t('save_downloads'))}</button>
${sh ? `<button id="faSh">${esc(t('share_apps'))}</button>` : ''}
<button data-close>${esc(t('close'))}</button></div>${sh ? '' : `<p class="note">${esc(t('share_unsupported'))}</p>`}`, s => {
    s.querySelector('#faPv').onclick = () => previewPDF(file, title);
    s.querySelector('#faSv').onclick = () => saveFile(file);
    if (sh) s.querySelector('#faSh').onclick = () => shareFile(file, title);
  });
}
function saveFile(file) { download(file.name, file.blob); toast(t('saved_downloads')); }
async function shareFile(file, title) {
  try { await navigator.share({ files: [new File([file.blob], file.name, { type: file.blob.type })], title }); }
  catch (e) { if (!e || e.name !== 'AbortError') toast(t('share_fail')); }
}
function previewPDF(file, title) {
  const sh = canShareFile(file);
  openSheet(`<div class="pvbar"><button type="button" id="pvBk" aria-label="${esc(t('back'))}">←</button><b>${esc(t('preview'))}</b><button type="button" id="pvSv">${esc(t('save'))}</button>${sh ? `<button type="button" class="primary" id="pvSh">${esc(t('share'))}</button>` : ''}</div><div id="pvPages"><p class="note">${esc(t('please_wait'))}</p></div>`, async s => {
    s.classList.add('pv');
    s.querySelector('#pvBk').onclick = () => fileActions(file, title);
    s.querySelector('#pvSv').onclick = () => saveFile(file);
    if (sh) s.querySelector('#pvSh').onclick = () => shareFile(file, title);
    const box = s.querySelector('#pvPages');
    try {
      await loadScript('vendor/pdfview.js');
      const lib = window.pdfjsLib; lib.GlobalWorkerOptions.workerSrc = 'vendor/pdfview.worker.js';
      const pdf = await lib.getDocument({ data: new Uint8Array(await file.blob.arrayBuffer()), isEvalSupported: false }).promise;
      if (!box.isConnected) return;
      box.innerHTML = `<p class="note pvtip">${esc(t('tap_zoom'))}</p>`;
      const dpr = Math.min(window.devicePixelRatio || 1, 2), cw = Math.max(box.clientWidth, 280);
      for (let i = 1; i <= pdf.numPages; i++) {
        const pg = await pdf.getPage(i), vp0 = pg.getViewport({ scale: 1 }), vp = pg.getViewport({ scale: cw * dpr * 2 / vp0.width });
        const cv = document.createElement('canvas'); cv.width = Math.floor(vp.width); cv.height = Math.floor(vp.height);
        if (!box.isConnected) return;
        cv.onclick = () => box.classList.toggle('zoom');
        box.appendChild(cv);
        await pg.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise;
      }
    } catch (e) { if (box.isConnected) box.innerHTML = `<p class="note">${esc(t('preview_fail'))}</p>`; }
  });
}

/* ---------- Phase 3: delete account ---------- */
function deleteAccountForm() {
  const word = t('delete_word');
  const mine = () => { const l = all('book').filter(b => b.cloud); return [l.filter(isOwnerB), l.filter(b => !isOwnerB(b))]; };
  const [owned, others] = mine(), pw = Cloud.hasPassword();
  openSheet(`<form id="daf" novalidate><h2>${esc(t('delete_account'))}</h2><p>${esc(t('delete_account_text', { o: owned.length, s: others.length }))}</p><label class="f">${esc(t('type_word', { w: word }))}<input id="daW" autocomplete="off" data-focus></label>${pw ? `<label class="f">${esc(t('your_password'))}<input id="daP" type="password" autocomplete="current-password"></label>` : ''}<p class="note">${esc(t(pw ? 'del_fresh_pw' : 'del_fresh_google'))}</p><p class="err" id="daErr"></p><div class="acts"><button type="button" data-close>${esc(t('cancel'))}</button><button class="primary" style="background:#c9302c;border-color:#c9302c">${esc(t('delete_account'))}</button></div></form>`, s => {
    s.querySelector('#daf').onsubmit = async ev => {
      ev.preventDefault();
      const err = m => { s.querySelector('#daErr').textContent = m; };
      if (val(s, 'daW').toUpperCase() !== word.toUpperCase()) return err(t('type_word', { w: word }));
      if (!navigator.onLine) return err(t('need_online'));
      const btn = s.querySelector('#daf .primary'); if (btn.disabled) return;
      if (pw && !s.querySelector('#daP').value) return err(t('your_password'));
      btn.disabled = true; err(t('please_wait'));
      // a fresh sign-in comes first: without it Firebase would refuse the last step, after the books had gone
      try { await Cloud.fresh(pw ? s.querySelector('#daP').value : null); }
      catch (e) { btn.disabled = false; err(/user-mismatch/.test((e && e.code) || '') ? t('err_other_account') : cloudErr(e)); return; }
      const [o, x] = mine();
      try { await Cloud.deleteAccount([...new Set([...o.map(b => b.id), ...moving])], x.map(b => b.id), t('log_left')); location.reload(); }
      catch (e) { btn.disabled = false; err(t('del_stop') + ' ' + cloudErr(e)); }
    };
  });
}

/* ---------- account, sharing, activity ---------- */
function cloudErr(e) {
  const c = (e && e.code) || '';
  if (IS_IOS && /popup|web-storage-unsupported|operation-not-supported/.test(c)) return t('err_ios_google');
  if (/popup-closed|cancelled-popup/.test(c)) return t('err_cancelled');
  if (/invalid-credential|wrong-password|user-not-found|invalid-login/.test(c)) return t('err_login');
  if (/email-already-in-use/.test(c)) return t('err_email_used');
  if (/weak-password/.test(c)) return t('err_weak');
  if (/invalid-email/.test(c)) return t('err_email');
  if (/unauthorized-domain/.test(c)) return t('err_domain');
  if (/network|unavailable/.test(c)) return t('err_network');
  if (/permission-denied/.test(c)) return t('err_denied');
  if (/too-many-requests/.test(c)) return t('err_many');
  return t('err_generic') + (c ? ' (' + c + ')' : '');
}
const syncAllowed = () => {
  if (C.SYNC_FOR_ALL || isPremium()) return true;
  premiumSheet();
  return false;
};
function signInSheet() {
  if (!cloudOn) { toast(t('cloud_not_set')); return; }
  openSheet(`<h2>${esc(t('sign_in'))}</h2><p class="note">${esc(t('signin_why'))}</p><div class="acts col"><button class="primary" id="gIn">${esc(t('signin_google'))}</button><button id="eIn">${esc(t('signin_email'))}</button><button data-close>${esc(t('cancel'))}</button></div>`, s => {
    s.querySelector('#gIn').onclick = async () => { closeSheet(); try { await Cloud.google(); } catch (e) { toast(cloudErr(e)); } };
    s.querySelector('#eIn').onclick = () => emailForm('in');
  });
}
function emailForm(mode) {
  const up = mode === 'up';
  openSheet(`<form id="af" novalidate><h2>${esc(t(up ? 'create_account' : 'signin_email'))}</h2>
${up ? `<label class="f">${esc(t('your_name'))}<input id="aN" autocomplete="name" data-focus></label>` : ''}
<label class="f">${esc(t('email'))}<input id="aE" type="email" autocomplete="email" ${up ? '' : 'data-focus'}></label>
<label class="f">${esc(t('password'))}<input id="aP" type="password" autocomplete="${up ? 'new-password' : 'current-password'}"></label>
<p class="err" id="aErr"></p><div class="acts"><button type="button" data-close>${esc(t('cancel'))}</button><button class="primary">${esc(t(up ? 'create_account' : 'sign_in'))}</button></div>
<div class="acts col"><button type="button" class="link" id="aSw">${esc(t(up ? 'have_account' : 'no_account'))}</button>${up ? '' : `<button type="button" class="link" id="aRs">${esc(t('forgot_password'))}</button>`}</div></form>`, s => {
    const err = m => { s.querySelector('#aErr').textContent = m; };
    s.querySelector('#aSw').onclick = () => emailForm(up ? 'in' : 'up');
    const rs = s.querySelector('#aRs');
    if (rs) rs.onclick = async () => { const em = val(s, 'aE'); if (!em) return err(t('err_email')); try { await Cloud.reset(em); err(''); toast(t('reset_sent')); } catch (e) { err(cloudErr(e)); } };
    s.querySelector('#af').onsubmit = async ev => {
      ev.preventDefault();
      const em = val(s, 'aE'), pw = s.querySelector('#aP').value;
      if (up && !val(s, 'aN')) return err(t('err_name'));
      if (!em) return err(t('err_email'));
      if (pw.length < 6) return err(t('err_weak'));
      err(t('please_wait'));
      try { if (up) await Cloud.emailUp(val(s, 'aN'), em, pw); else await Cloud.emailIn(em, pw); closeSheet(); toast(t('signed_in')); }
      catch (e) { err(cloudErr(e)); }
    };
  });
}
function signOutAsk() {
  ask(t('sign_out_q'), t('sign_out'), async () => {
    // signing out clears this phone's copy of cloud books, so everything must have reached the cloud first
    toast(t('please_wait'));
    if (!await Cloud.allSent(navigator.onLine ? 10000 : 1500)) { $('#toast').hidden = true; openSheet(`<h2>${esc(t('sign_out_wait_h'))}</h2><p>${esc(t('sign_out_wait'))}</p><div class="acts"><button class="primary" data-close>${esc(t('ok'))}</button></div>`); return; }
    try { await Cloud.signOut(); } catch (e) { } location.reload(); });
}
const moving = new Set(), movingNow = new Set();
const bookKids = id => Object.values(items).filter(x => x.book === id);
// Moves one phone-only book. It stays a phone book until the cloud has all of it; if this stops part-way, doing it again carries on.
async function moveOne(id, logText) {
  let live = true, tm, no;
  const stop = new Promise((_, rej) => { no = rej; }), beat = () => { clearTimeout(tm); tm = setTimeout(() => { live = false; no({ code: 'unavailable' }); }, 30000); };
  const step = p => { beat(); return Promise.race([p, stop]); };
  stop.catch(() => { });
  try {
    const there = await step(Cloud.startMove(items[id])); if (!there) throw { code: 'aborted' };
    const sent = new Map();
    for (let first = true; ; first = false) { // goes round again if something was added or changed meanwhile
      const kids = bookKids(id), now = new Set(kids.map(k => k.id)), todo = kids.filter(k => sent.get(k.id) !== (k.upd || 0)), rc = [];
      const gone = (first ? there : [...sent.keys()]).filter(x => !now.has(x));
      if (!first && !todo.length && !gone.length) break;
      for (const k of todo) if (k.hasReceipt) { const d = await DB.getFile(k.id).catch(() => null); if (okImg(d)) rc.push({ id: k.id, data: d }); }
      todo.forEach(k => sent.set(k.id, k.upd || 0)); gone.forEach(x => sent.delete(x));
      await step(Cloud.moveItems(id, todo, rc, gone, () => { if (live) beat(); return live; }));
    }
    await step(Cloud.finishMove(id, logText));
    const kids = bookKids(id).map(k => k.id);
    if (items[id]) Object.assign(items[id], { cloud: true, role: 'owner', owner: me.uid, members: Object.assign({ [me.uid]: 'owner' }, items[id].members || {}), memberUids: items[id].memberUids || [me.uid], names: items[id].names || { [me.uid]: me.name } });
    await DB.delMany([id, ...kids]);
    kids.forEach(k => DB.delFile(k).catch(() => { }));
  } finally { clearTimeout(tm); live = false; }
}
// A book that is in the cloud while this phone still holds its own copy: a move by an older version stopped part-way.
// Whatever the cloud is missing is sent up, and the phone's copy goes only after that.
async function leftover(id, owner) {
  if (movingNow.has(id) || !me || owner !== me.uid) return; movingNow.add(id);
  const mine = bookKids(id);
  try {
    const there = new Set(await Cloud.serverIds(id)), miss = mine.filter(k => !there.has(k.id)), rc = [];
    for (const k of mine) if (k.hasReceipt) { const d = await DB.getFile(k.id).catch(() => null); if (okImg(d)) rc.push({ id: k.id, data: d }); }
    if (miss.length || rc.length) await Cloud.moveItems(id, miss, rc, [], () => true);
    await DB.delMany([id, ...mine.map(k => k.id)]);
    rc.forEach(r => DB.delFile(r.id).catch(() => { }));
    if (miss.length) toast(t('moved', { n: 1 }));
  } catch (e) { /* offline or refused: the copy stays, and this runs again next time */ }
  finally { movingNow.delete(id); }
}
async function moveToCloud(ids, logText) {
  if (!me) { signInSheet(); return; }
  if (!navigator.onLine) { toast(t('need_online')); return; }
  if (!syncAllowed()) return;
  let moved = 0;
  for (const id of ids) {
    const b = items[id]; if (!b || b.cloud || movingNow.has(id)) continue;
    toast(t('moving', { b: b.name }));
    movingNow.add(id);
    try { await moveOne(id, logText || t('log_moved')); moved++; }
    catch (e) { movingNow.delete(id); relist(); $('#toast').hidden = true; openSheet(`<h2>${esc(t('move_stop_h'))}</h2><p>${esc(t('move_stop', { b: b.name }))}</p><p class="note">${esc(cloudErr(e))}</p><div class="acts"><button class="primary" data-close>${esc(t('ok'))}</button></div>`); break; }
    movingNow.delete(id);
  }
  relist();
  if (moved) toast(t('moved', { n: moved }));
}
function leaveBook(id) {
  const b = items[id];
  ask(t('leave_q', { b: b.name }), t('leave_book'), () => {
    if (!navigator.onLine) { toast(t('need_online')); return; }
    Cloud.removeMember(id, me.uid, t('log_left')).then(() => { purgeBook(id); render(); toast(t('left_book')); }).catch(e => toast(cloudErr(e)));
  });
}
function membersSheet(id) {
  const b = items[id]; if (!b) return;
  const own = isOwnerB(b), mem = b.members || {}, names = b.names || {};
  const ids = Object.keys(mem).sort((x, y) => (mem[x] === 'owner' ? -1 : 0) - (mem[y] === 'owner' ? -1 : 0));
  const rows = ids.map(u => `<div class="row"><span>${esc(names[u] || t('member'))}${me && u === me.uid ? ' (' + esc(t('you')) + ')' : ''}<small>${esc(t('role_' + mem[u] + '_s'))}</small></span>${own && mem[u] !== 'owner' ? `<select data-role="${esc(u)}" aria-label="${esc(t('role'))}">${opt('editor', t('role_editor_s'), mem[u])}${opt('viewer', t('role_viewer_s'), mem[u])}</select><button class="dots danger" data-rm="${esc(u)}" aria-label="${esc(t('remove'))}">✕</button>` : ''}</div>`).join('');
  openSheet(`<h2>${esc(t('members'))}</h2><p class="note">${esc(t('roles_explain'))}</p>${rows}${own ? `<div class="tools"><button class="primary" id="invE">${esc(t('invite_editor'))}</button><button id="invV">${esc(t('invite_viewer'))}</button></div>` : `<div class="tools"><button class="danger" id="lv">${esc(t('leave_book'))}</button></div>`}<div class="acts"><button data-close>${esc(t('close'))}</button></div>`, s => {
    s.querySelectorAll('[data-role]').forEach(x => x.onchange = () => { const u = x.dataset.role; Cloud.setRole(id, u, x.value, t('log_role', { n: names[u] || t('member'), r: t('role_' + x.value + '_s') })); toast(t('saved')); });
    s.querySelectorAll('[data-rm]').forEach(x => x.onclick = () => { const u = x.dataset.rm; ask(t('remove_member_q', { n: names[u] || t('member') }), t('remove'), () => { Cloud.removeMember(id, u, t('log_removed', { n: names[u] || t('member') })).catch(e => toast(cloudErr(e))); toast(t('member_removed')); }); });
    const inv = async role => {
      if (!navigator.onLine) { toast(t('need_online')); return; }
      if (!syncAllowed()) return;
      try { const code = await Cloud.createInvite(id, b.name, role); inviteSheet(b, role, code); } catch (e) { toast(cloudErr(e)); }
    };
    const ie = s.querySelector('#invE'); if (ie) ie.onclick = () => inv('editor');
    const iv = s.querySelector('#invV'); if (iv) iv.onclick = () => inv('viewer');
    const lv = s.querySelector('#lv'); if (lv) lv.onclick = () => leaveBook(id);
  });
}
function inviteSheet(b, role, code) {
  const link = location.origin + location.pathname + '#join-' + code;
  const msg = t('invite_msg', { b: b.name, r: t('role_' + role + '_s'), l: link });
  openSheet(`<h2>${esc(t('invite_ready'))}</h2><p>${esc(t('invite_explain', { r: t('role_' + role + '_s') }))}</p><input readonly id="iL" value="${esc(link)}" style="font-size:14px"><div class="tools"><button class="primary" id="iC">${esc(t('copy_link'))}</button>${navigator.share ? `<button id="iS">${esc(t('share'))}</button>` : ''}<a class="btnlink" href="https://wa.me/?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">WhatsApp</a></div><p class="note">${esc(t('invite_expiry'))}</p><div class="acts"><button data-close>${esc(t('done'))}</button></div>`, s => {
    s.querySelector('#iC').onclick = async () => { try { await navigator.clipboard.writeText(link); toast(t('copied')); } catch (e) { s.querySelector('#iL').select(); } };
    const sh = s.querySelector('#iS'); if (sh) sh.onclick = () => navigator.share({ title: C.APP_NAME, text: msg }).catch(() => { });
  });
}
function activitySheet(id) {
  const b = items[id];
  openSheet(`<h2>${esc(t('activity'))}</h2><p class="note">${esc(b.name)}</p><div id="aList"><p class="note">${esc(t('loading'))}</p></div><div class="acts"><button data-close>${esc(t('close'))}</button></div>`, async s => {
    try {
      const l = await Cloud.getLog(id), el = s.querySelector('#aList'); if (!el) return;
      el.innerHTML = l.length ? l.map(x => `<div class="row"><span>${esc(x.text)}<small>${esc(whoIs(b, x.uid, x.name))} · ${esc(ago(x.at))}</small></span></div>`).join('') : `<p class="note">${esc(t('no_activity'))}</p>`;
    } catch (e) { const el = s.querySelector('#aList'); if (el) el.innerHTML = `<p class="err">${esc(cloudErr(e))}</p>`; }
  });
}
/* Unlock links: https://cashfolio.nduapps.com/#unlock-CODE opens the app and applies the code */
let unlockCode = null;
function checkUnlock() {
  const m = location.hash.match(/^#unlock-([A-Za-z0-9_\-]+\.[A-Za-z0-9_\-]+)$/);
  if (m) { unlockCode = m[1]; try { localStorage.setItem('cf_unlock', unlockCode); } catch (e) { } history.replaceState(history.state, '', location.pathname + location.search); }
  else if (!unlockCode) { try { unlockCode = localStorage.getItem('cf_unlock'); } catch (e) { } }
}
/* Share to CashFolio: Android's Share menu opens the app with ?title=…&text=… (see share_target in manifest.webmanifest) */
let shareText = '';
let doAct = '';
function checkShare() {
  const q = new URLSearchParams(location.search), a = q.get('title'), b = q.get('text'), u = q.get('url'), dq = q.get('do');
  // app icon shortcuts: ?do=in, ?do=out, ?do=paste
  if (dq && ['in', 'out', 'paste'].includes(dq)) { doAct = dq; history.replaceState(history.state, '', location.pathname + (q.get('app') ? '?app=' + encodeURIComponent(q.get('app')) : '') + location.hash); }
  if (a == null && b == null && u == null) return;
  shareText = [a, b, u].filter(x => x && x.trim()).join('\n');
  history.replaceState(history.state, '', location.pathname + (q.get('app') ? '?app=' + encodeURIComponent(q.get('app')) : '') + location.hash);
}
function clearUnlock() { unlockCode = null; try { localStorage.removeItem('cf_unlock'); } catch (e) { } }
const iosBrowser = () => /iPhone|iPad|iPod/.test(navigator.userAgent) && !navigator.standalone;
async function handleUnlock(authKnown) {
  if (!unlockCode) return;
  const code = unlockCode;
  if (S.android) { clearUnlock(); return; }
  const d = await verifyCode(code);
  if (!d) { clearUnlock(); toast(t(C.PREMIUM_PUBLIC_KEY ? 'code_bad' : 'code_not_ready')); return; }
  if (d.u < today()) { clearUnlock(); toast(t('code_expired')); return; }
  if (d.e && !(me && me.email && me.email.toLowerCase() === d.e.toLowerCase())) {
    if (!authKnown) return; // wait until we know who is signed in
    premiumSheet(code, t('code_email', { e: d.e })); return; // stays pending, so it applies after they sign in
  }
  S.premium = { u: d.u, e: d.e || '', p: d.p || '' }; saveS(); clearUnlock(); relist();
  if (iosBrowser()) {
    openSheet(`<h2>${esc(t('premium_active'))}</h2><p class="note">${esc(t('premium_on', { d: fmtDate(d.u) }))}</p><p>${esc(t('unlock_ios'))}</p>
<textarea readonly rows="3" style="min-height:80px;font-size:13px;width:100%">${esc(code)}</textarea>
<div class="acts"><button type="button" data-close>${esc(t('close'))}</button><button class="primary" id="uCp">${esc(t('copy_code'))}</button></div>`, s => {
      s.querySelector('#uCp').onclick = () => { try { navigator.clipboard.writeText(code).then(() => { s.querySelector('#uCp').textContent = '✓ ' + t('copy_code'); }); } catch (e) { } };
    });
  } else toast(t('premium_on', { d: fmtDate(d.u) }));
}
function checkJoin() {
  const m = location.hash.match(/^#join-([a-z0-9]{8,40})$/);
  if (m) { joinCode = m[1]; try { localStorage.setItem('cf_join', joinCode); } catch (e) { } history.replaceState(history.state, '', location.pathname + location.search); }
  else if (!joinCode) { try { joinCode = localStorage.getItem('cf_join'); } catch (e) { } }
}
async function handleJoin() {
  if (!joinCode) return;
  if (!cloudOn) { if (!window.FIREBASE_CONFIG) { toast(t('cloud_not_set')); joinCode = null; try { localStorage.removeItem('cf_join'); } catch (e) { } } return; }
  if (!me) {
    openSheet(`<h2>${esc(t('join_title'))}</h2><p>${esc(t('join_signin'))}</p><div class="acts"><button data-close>${esc(t('later'))}</button><button class="primary" id="jS">${esc(t('sign_in'))}</button></div>`, s => { s.querySelector('#jS').onclick = () => signInSheet(); });
    return;
  }
  const code = joinCode; joinCode = null; try { localStorage.removeItem('cf_join'); } catch (e) { }
  let inv;
  try { inv = await Cloud.getInvite(code); } catch (e) { toast(cloudErr(e)); return; }
  if (!inv) { toast(t('join_bad')); return; }
  if (inv.expired) { toast(t('join_expired')); return; }
  if (items[inv.book]) { openBook(inv.book); return; }
  if (inv.used) { toast(t('join_used')); return; }
  openSheet(`<h2>${esc(t('join_title'))}</h2><p>${esc(t('join_q', { n: inv.byName || t('member'), b: inv.bookName, r: t('role_' + inv.role + '_s') }))}</p><div class="acts"><button data-close>${esc(t('cancel'))}</button><button class="primary" id="jY">${esc(t('join'))}</button></div>`, s => {
    s.querySelector('#jY').onclick = async () => {
      closeSheet();
      try { await Cloud.joinBook(inv); reveal(''); render(); Cloud.logJoin(inv.book, t('log_joined', { r: t('role_' + inv.role + '_s') })); toast(t('joined', { b: inv.bookName })); }
      catch (e) { toast(cloudErr(e)); }
    };
  });
}
function purgeBook(id) { for (const x of Object.values(items)) if (x.id === id || x.book === id) delete items[x.id]; if (cur === id) cur = null; }
let splashDone = false;
// the opening screen stays until real figures are ready, so "No books yet" never flashes for synced users
function hideSplash() { if (splashDone) return; splashDone = true; const sp = document.getElementById('splash'); if (!sp) return; sp.classList.add('gone'); setTimeout(() => sp.remove(), 300); }
function onCloud(type, d) {
  if (type === 'auth') {
    const was = me; me = d;
    if (!!d !== !!S.cloudUser) { S.cloudUser = !!d; saveS(); }
    if (!d) hideSplash();
    if (!d && was) { for (const x of Object.values(items)) { const bk = x.kind === 'book' ? x : items[x.book]; if (bk && bk.cloud) delete items[x.id]; } }
    relist(); if (d) handleJoin(); handleUnlock(true);
  } else if (type === 'books') {
    // a book still on its way to the cloud: this phone keeps showing its own full copy, other phones wait for the whole book
    moving.clear();
    d = d.filter(b => { if (!b.moving) return true; moving.add(b.id); return !(items[b.id] && !items[b.id].cloud) && Date.now() - (b.upd || 0) > 864e5; });
    const ids = new Set(d.map(b => b.id));
    for (const x of all('book')) if (x.cloud && !ids.has(x.id)) purgeBook(x.id);
    d.forEach(b => { const was = items[b.id]; if (was && !was.cloud && !movingNow.has(b.id)) leftover(b.id, b.owner); items[b.id] = tidy(Object.assign({}, b, { kind: 'book' })); Object.assign(items[b.id], { cloud: true, role: (b.members || {})[me && me.uid] || 'viewer' }); });
    if (!cur && view === 'settings') relist(); else soon();
    if (!splashDone) { if (!d.length) hideSplash(); else setTimeout(hideSplash, 350); }
  } else if (type === 'items') {
    if (items[d.book] && !items[d.book].cloud) return;
    d.up.forEach(o => { const x = items[o.id]; if (!['entry', 'vehicle', 'rem', 'recur'].includes(o.kind) || (x && x.book !== d.book)) return; items[o.id] = tidy(o); }); d.rm.forEach(id => { delete items[id]; });
    soon(); recurSoon();
  } else if (type === 'bookRemoved') { purgeBook(d); soon(); }
  else if (type === 'sync') { syncPending = d.pending; status(); }
  else if (type === 'error') toast(cloudErr(d));
}
function loadCloud() {
  const c = window.FIREBASE_CONFIG;
  if (!c || !c.apiKey) return;
  const sc = document.createElement('script');
  sc.src = 'cloud.bundle.js';
  sc.onload = () => { if (window.Cloud) { cloudOn = true; Cloud.on(onCloud); } else { cloudFail = true; hideSplash(); handleUnlock(true); } relist(); };
  sc.onerror = () => { cloudFail = true; hideSplash(); relist(); handleUnlock(true); };
  document.body.appendChild(sc);
}
function accountHtml() {
  const h = `<div class="sec" data-k="account"><h3>${esc(t('s_account'))}</h3>`;
  if (!window.FIREBASE_CONFIG || !window.FIREBASE_CONFIG.apiKey) return h + `<p class="note">${esc(t('cloud_not_set'))}</p></div>`;
  if (!cloudOn) return h + `<p class="note">${esc(t(cloudFail ? 'cloud_failed' : 'cloud_loading'))}</p></div>`;
  if (!me) return h + `<p class="note">${esc(t('signin_why'))}</p><div class="tools"><button class="primary" id="gIn">${esc(t('signin_google'))}</button><button id="eIn">${esc(t('signin_email'))}</button></div></div>`;
  const loc = all('book').filter(b => !b.cloud);
  return h + `<div class="row"><span>${esc(me.name)}<small>${esc(me.email)}</small></span><button id="sOut">${esc(t('sign_out'))}</button></div>
<div class="row"><span>${esc(t('sync'))}<small>${esc(!navigator.onLine ? t('st_cloud_off') : syncPending ? t('st_syncing') : t('sync_ok'))}</small></span></div>
<div class="row"><span class="danger">${esc(t('delete_account'))}<small>${esc(t('delete_account_note'))}</small></span><button id="delAcc" class="danger">${esc(t('delete'))}</button></div>
${loc.length ? `<div class="row"><span>${esc(t('move_all'))}<small>${esc(t('move_all_note', { n: loc.length }))}</small></span><button id="mvAll" class="primary">${esc(t('move'))}</button></div>` : ''}</div>`;
}

function vehForm(v) {
  if (!v && blocked('vehicles')) return;
  v = v || {};
  openSheet(`<form id="vf" novalidate><h2>${esc(t(v.id ? 'edit_vehicle' : 'add_vehicle'))}</h2>
<label class="f">${esc(t('vehicle_name'))}<input id="vName" value="${esc(v.name || '')}" placeholder="${esc(t('vehicle_name_ph'))}" data-focus></label>
<label class="f">${esc(t('plate'))}<input id="vPlate" value="${esc(v.plate || '')}" placeholder="${esc(t('optional'))}"></label>
<div class="f">${esc(t('odo_unit'))}<div class="chips seg" id="vUnit"><button type="button" data-u="km" class="${uOf(v) === 'km' ? 'on' : ''}">${esc(t('u_km'))}</button><button type="button" data-u="mi" class="${uOf(v) === 'mi' ? 'on' : ''}">${esc(t('u_mi'))}</button></div></div>
<label class="f"><span id="vOdoL">${esc(t('odo_now'))} (${dU(uOf(v))})</span><input id="vOdo" inputmode="numeric" value="${v.odo ? Math.round(distOut(v.odo, uOf(v))) : ''}" placeholder="${esc(t('optional'))}"></label>
<p class="err" id="vErr"></p><div class="acts">${v.id ? `<button type="button" class="danger" id="vDel">${esc(t('remove'))}</button>` : ''}<button type="button" data-close>${esc(t('cancel'))}</button><button class="primary">${esc(t('save'))}</button></div></form>`, s => {
    let unit = uOf(v);
    s.querySelector('#vUnit').onclick = ev => {
      const c = ev.target.closest('[data-u]'); if (!c || c.dataset.u === unit) return;
      const inp = s.querySelector('#vOdo'), x = num(inp.value);
      if (x) inp.value = Math.round(distOut(distIn(x, unit), c.dataset.u));
      unit = c.dataset.u;
      s.querySelectorAll('#vUnit button').forEach(b => b.classList.toggle('on', b === c));
      s.querySelector('#vOdoL').textContent = t('odo_now') + ' (' + dU(unit) + ')';
    };
    if (v.id) s.querySelector('#vDel').onclick = () => { const rs = all('rem', v.book).filter(r => r.veh === v.id); ask(t('remove_vehicle_q', { v: v.name, n: rs.length }), t('remove'), () => remove([v.id, ...rs.map(r => r.id)], t('log_vehicle_removed', { v: v.name }))); };
    s.querySelector('#vf').onsubmit = ev => {
      ev.preventDefault();
      const n = val(s, 'vName'); if (!n) { s.querySelector('#vErr').textContent = t('err_name'); return; }
      const o = distIn(num(val(s, 'vOdo')), unit) || 0, plate = val(s, 'vPlate');
      closeSheet(); put(Object.assign({}, v, { id: v.id || uid(), kind: 'vehicle', book: v.book || cur, name: n, plate, unit, odo: o, start: v.id ? (v.start || o) : o, sd: v.sd || (v.id ? '' : today()) }, v.id && o && Math.abs(o - (+v.odo || 0)) > 0.5 ? { reads: (v.reads || []).concat({ d: today(), o }).slice(-300) } : {}), t('log_vehicle', { v: n }));
    };
  });
}
function odoForm(v) {
  openSheet(`<form id="of" novalidate><h2>${esc(t('update_odo'))}</h2><p>${esc(t('odo_last', { v: v.name, n: showDist(vehOdo(v), uOf(v)) }))}</p><label class="f">${esc(t('new_reading'))} (${dU(uOf(v))})<input id="oOdo" inputmode="numeric" data-focus></label><p class="err" id="oErr"></p><div class="acts"><button type="button" data-close>${esc(t('cancel'))}</button><button class="primary">${esc(t('save'))}</button></div></form>`, s => {
    s.querySelector('#of').onsubmit = ev => {
      ev.preventDefault();
      const o = distIn(num(val(s, 'oOdo')), uOf(v));
      if (!(o > 0)) { s.querySelector('#oErr').textContent = t('err_reading'); return; }
      if (o < vehOdo(v) - 0.5) { s.querySelector('#oErr').textContent = t('err_lower'); return; }
      closeSheet(); put(Object.assign({}, v, { odo: o, reads: (v.reads || []).concat({ d: today(), o }).slice(-300) }), t('log_odo', { v: v.name, n: showDist(o, uOf(v)) })); toast(t('odo_updated'));
    };
  });
}
function remForm(r) {
  const b = items[cur], vs = all('vehicle', b.id);
  if (!r && blocked('reminders')) return;
  r = r || { veh: vs[0] && vs[0].id, cat: '' };
  const pre = arr('presets');
  let u = uOf(items[r.veh]);
  const kmV = x => x ? Math.round(distOut(x, u)) : '';
  openSheet(`<form id="rf" novalidate><h2>${esc(t(r.id ? 'edit_reminder' : 'new_reminder'))}</h2>
${r.id ? '' : `<div class="chips" id="rPre">${pre.map((p, i) => `<button type="button" data-p="${i}">${esc(p[0])}</button>`).join('')}</div>`}
<label class="f">${esc(t('what_due'))}<input id="rTitle" value="${esc(r.title || '')}" placeholder="${esc(pre[0][0])}"></label>
<div class="g2"><label class="f">${esc(t('vehicle'))}<select id="rVeh">${vs.map(v => `<option value="${esc(v.id)}"${v.id === r.veh ? ' selected' : ''}>${esc(v.name)}</option>`).join('')}</select></label><label class="f">${esc(t('cost_cat'))}<input id="rCat" list="rcL" value="${esc(r.cat || '')}"></label></div><datalist id="rcL">${(arr('vcats').out || []).map(c => `<option value="${esc(c)}">`).join('')}</datalist>
<div class="g2"><label class="f">${esc(t('due_date'))}<input type="date" id="rDate" value="${esc(r.dueDate || '')}"></label><label class="f"><span class="rU" data-k="due_at">${esc(t('due_at'))} (${dU(u)})</span><input id="rKm" inputmode="numeric" value="${kmV(r.dueKm)}"></label></div>
<div class="g2"><label class="f"><span class="rU" data-k="repeat_dist">${esc(t('repeat_dist'))} (${dU(u)})</span><input id="rEk" inputmode="numeric" value="${kmV(r.everyKm)}"></label><label class="f">${esc(t('repeat_months'))}<input id="rEm" inputmode="numeric" value="${r.everyMonths || ''}"></label></div>
<p class="err" id="rErr"></p><div class="acts">${r.id ? `<button type="button" class="danger" id="rDel">${esc(t('delete'))}</button>` : ''}<button type="button" data-close>${esc(t('cancel'))}</button><button class="primary">${esc(t('save'))}</button></div></form>`, s => {
    const pc = s.querySelector('#rPre');
    s.querySelector('#rVeh').onchange = () => {
      const nu = uOf(items[val(s, 'rVeh')]); if (nu === u) return;
      ['rKm', 'rEk'].forEach(id => { const inp = s.querySelector('#' + id), x = num(inp.value); if (x) inp.value = Math.round(distOut(distIn(x, u), nu)); });
      u = nu; s.querySelectorAll('.rU').forEach(el => { el.textContent = t(el.dataset.k) + ' (' + dU(u) + ')'; });
    };
    if (pc) pc.onclick = ev => {
      const c = ev.target.closest('[data-p]'); if (!c) return;
      const p = pre[+c.dataset.p], v = items[val(s, 'rVeh')];
      s.querySelector('#rTitle').value = p[0]; s.querySelector('#rCat').value = p[1];
      s.querySelector('#rEk').value = p[2] ? kmV(p[2]) : ''; s.querySelector('#rEm').value = p[3] || '';
      s.querySelector('#rKm').value = p[2] && v ? kmV(vehOdo(v) + p[2]) : '';
      s.querySelector('#rDate').value = p[3] ? addMonths(today(), p[3]) : '';
      pc.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === c));
    };
    if (r.id) s.querySelector('#rDel').onclick = () => { closeSheet(); remove([r.id], t('log_rem_deleted', { x: r.title })); toast(t('rem_deleted')); };
    s.querySelector('#rf').onsubmit = ev => {
      ev.preventDefault();
      const ti = val(s, 'rTitle'), d = val(s, 'rDate'), k = distIn(num(val(s, 'rKm')), u);
      if (!ti) { s.querySelector('#rErr').textContent = t('err_what'); return; }
      if (!d && !k) { s.querySelector('#rErr').textContent = t('err_due'); return; }
      // read every field before the form closes (closing empties it)
      const rec = Object.assign({}, r, { id: r.id || uid(), kind: 'rem', book: b.id, veh: val(s, 'rVeh'), title: ti, cat: val(s, 'rCat'), dueDate: d, dueKm: k || null, everyKm: distIn(num(val(s, 'rEk')), u) || null, everyMonths: num(val(s, 'rEm')) || null });
      closeSheet();
      put(rec, t('log_rem', { x: ti }));
    };
  });
}
function doneRem(r) {
  const v = items[r.veh], o = Object.assign({}, r);
  let again = false;
  if (r.everyKm && v) { o.dueKm = vehOdo(v) + r.everyKm; again = true; }
  if (r.everyMonths) { o.dueDate = addMonths(today(), r.everyMonths); again = true; }
  if (again) put(o, t('log_rem_done', { x: r.title })); else remove([r.id], t('log_rem_done', { x: r.title }));
  toast(t(again ? 'rem_next' : 'rem_done'), t('log_cost'), () => entryForm('out', null, { cat: r.cat || '', veh: r.veh, note: r.title, odo: v ? vehOdo(v) : null, svc: /servic|oil|entretien|vidange/i.test(r.title + ' ' + (r.cat || '')) }));
}

/* ---------- PIN ---------- */
async function hashPin(pin, salt) {
  const d = new TextEncoder().encode(salt + ':' + pin);
  if (window.crypto && crypto.subtle) { const h = await crypto.subtle.digest('SHA-256', d); return [...new Uint8Array(h)].map(x => x.toString(16).padStart(2, '0')).join(''); }
  let h = 0; for (const c of d) h = (h * 31 + c) | 0; return 'x' + h;
}
function pinForm(change) {
  openSheet(`<form id="pf" novalidate><h2>${esc(t(change ? 'change_pin' : 'set_pin'))}</h2>
${change ? `<label class="f">${esc(t('current_pin'))}<input type="password" inputmode="numeric" id="p0" maxlength="8" data-focus></label>` : ''}
<label class="f">${esc(t('new_pin'))}<input type="password" inputmode="numeric" id="p1" maxlength="8" ${change ? '' : 'data-focus'}></label>
<label class="f">${esc(t('confirm_pin'))}<input type="password" inputmode="numeric" id="p2" maxlength="8"></label>
<p class="note">${esc(t('pin_warn'))}</p><p class="err" id="pErr"></p><div class="acts"><button type="button" data-close>${esc(t('cancel'))}</button><button class="primary">${esc(t('save'))}</button></div></form>`, s => {
    s.querySelector('#pf').onsubmit = async ev => {
      ev.preventDefault();
      const err = m => { s.querySelector('#pErr').textContent = m; };
      if (change && await hashPin(val(s, 'p0'), S.salt) !== S.pin) return err(t('wrong_pin'));
      const p1 = val(s, 'p1');
      if (!/^\d{4,8}$/.test(p1)) return err(t('err_pin_len'));
      if (p1 !== val(s, 'p2')) return err(t('err_pin_match'));
      S.salt = uid(); S.pin = await hashPin(p1, S.salt); saveS();
      closeSheet(); relist(); toast(t('pin_saved'));
    };
  });
}
function pinOffForm() {
  openSheet(`<form id="pf" novalidate><h2>${esc(t('turn_off_pin'))}</h2><label class="f">${esc(t('current_pin'))}<input type="password" inputmode="numeric" id="p0" maxlength="8" data-focus></label><p class="err" id="pErr"></p><div class="acts"><button type="button" data-close>${esc(t('cancel'))}</button><button class="primary">${esc(t('turn_off'))}</button></div></form>`, s => {
    s.querySelector('#pf').onsubmit = async ev => {
      ev.preventDefault();
      if (await hashPin(val(s, 'p0'), S.salt) !== S.pin) { s.querySelector('#pErr').textContent = t('wrong_pin'); return; }
      S.pin = null; S.salt = null; saveS(); closeSheet(); relist(); toast(t('pin_removed'));
    };
  });
}
function lock() { if (!S.pin) return; $('#lock').hidden = false; $('#lockPin').value = ''; $('#lockErr').textContent = ''; setTimeout(() => $('#lockPin').focus(), 60); }
$('#lockF').onsubmit = async ev => {
  ev.preventDefault();
  if (await hashPin($('#lockPin').value.trim(), S.salt) === S.pin) { $('#lock').hidden = true; if (!S.onboarded) showIntro(0); else if (doAct) { const d = doAct; doAct = ''; setTimeout(() => d === 'paste' ? pasteAlertHome() : quickAdd(d), 200); } }
  else { $('#lockErr').textContent = t('wrong_pin'); $('#lockPin').value = ''; }
};
$('#forgot').onclick = () => { $('#lock').hidden = true; eraseForm(true); };
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { hiddenAt = Date.now(); return; }
  recurSoon();
  if (S.pin && hiddenAt && Date.now() - hiddenAt > 60000) lock();
});

/* ---------- export, backup, restore, erase ---------- */
function download(name, text, type) {
  const blob = text instanceof Blob ? text : new Blob([text], { type }), a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
}
const safeName = s => String(s).replace(/[^\p{L}\p{N} ._-]+/gu, '').trim() || 'CashFolio';
function exportCSV(id) {
  const b = items[id], vn = {}; all('vehicle', id).forEach(v => vn[v.id] = v.name);
  const q = x => '"' + String(x ?? '').replace(/"/g, '""') + '"';
  const rows = [[t('date'), t('time'), t('entry_type'), t('amount'), t('currency'), t('category'), t('pay_mode'), t('remark')].concat(b.vehicles ? [t('vehicle'), t('odometer'), t('dist_unit'), t('fuel_qty') + ' (' + vU() + ')'] : []).concat(b.mode === 'mixed' ? [t('balance')] : []).concat(b.cloud ? [t('status'), t('added_by')] : [])];
  const hasPp = all('entry', id).some(e => e.pp); if (hasPp) rows[0].push(t('pp_person'));
  let bal = 0;
  for (const e of sorted(all('entry', id))) {
    if (counts(e)) bal += e.dir === 'in' ? e.amt : -e.amt;
    rows.push([e.date, e.time, dirLabel(b, e.dir), e.amt, b.currency, e.cat, pmName(e.pm), e.note].concat(b.vehicles ? [vn[e.veh] || '', e.odo ? Math.round(distOut(e.odo, uOf(items[e.veh]))) : '', e.odo ? dU(uOf(items[e.veh])) : '', e.qty ? +volOut(e.qty).toFixed(2) : ''] : []).concat(b.mode === 'mixed' ? [bal] : []).concat(b.cloud ? [e.status ? t('st_' + e.status) : '', e.byName || ''] : []).concat(hasPp ? [e.pp || ''] : []));
  }
  download(safeName(b.name) + ' ' + today() + '.csv', '\ufeff' + rows.map(r => r.map(q).join(',')).join('\r\n'), 'text/csv');
}
/* ---------- import from Excel (.xlsx) or CSV ---------- */
// CSV text to rows; works out the separator (comma, semicolon or tab) from the first line
function parseCSV(text) {
  text = String(text).replace(/^\ufeff/, '');
  const first = text.split(/\r?\n/, 1)[0] || '', cnt = c => first.split(c).length;
  const sep = [',', ';', '\t'].sort((a, b) => cnt(b) - cnt(a))[0];
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) { if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += ch; }
    else if (ch === '"') q = true;
    else if (ch === sep) { row.push(cell); cell = ''; }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += ch;
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  return rows;
}
// Reads the first sheet of an .xlsx file with no extra library: unzip, then read the sheet XML
async function readXlsx(buf) {
  const u8 = new Uint8Array(buf), dv = new DataView(buf);
  let e = -1;
  for (let i = u8.length - 22; i >= Math.max(0, u8.length - 66000); i--) if (dv.getUint32(i, true) === 0x06054b50) { e = i; break; }
  if (e < 0) throw new Error('zip');
  const n = dv.getUint16(e + 10, true); let p = dv.getUint32(e + 16, true);
  const files = {}, dec = new TextDecoder();
  for (let k = 0; k < n; k++) {
    if (dv.getUint32(p, true) !== 0x02014b50) break;
    const meth = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true), nl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), off = dv.getUint32(p + 42, true);
    files[dec.decode(u8.subarray(p + 46, p + 46 + nl))] = { meth, csize, off };
    p += 46 + nl + xl + cl;
  }
  const get = async name => {
    const f = files[name]; if (!f) return null;
    const start = f.off + 30 + dv.getUint16(f.off + 26, true) + dv.getUint16(f.off + 28, true), raw = u8.subarray(start, start + f.csize);
    if (f.meth === 0) return dec.decode(raw);
    if (typeof DecompressionStream === 'undefined') throw new Error('old');
    const s = new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    return await new Response(s).text();
  };
  const xml = s => new DOMParser().parseFromString(s, 'application/xml'), tags = (d, tg) => Array.from(d.getElementsByTagNameNS('*', tg));
  let sheet = 'xl/worksheets/sheet1.xml';
  try {
    const wb = xml(await get('xl/workbook.xml')), rels = xml(await get('xl/_rels/workbook.xml.rels'));
    const s1 = tags(wb, 'sheet')[0], rid = s1 && (s1.getAttribute('r:id') || s1.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id'));
    const rel = tags(rels, 'Relationship').find(r => r.getAttribute('Id') === rid);
    if (rel) { const tg = rel.getAttribute('Target').replace(/^\//, ''); sheet = tg.startsWith('xl/') ? tg : 'xl/' + tg; }
  } catch (x) { }
  const ssT = await get('xl/sharedStrings.xml'), ss = ssT ? tags(xml(ssT), 'si').map(si => tags(si, 't').map(t0 => t0.textContent).join('')) : [];
  const shT = await get(sheet); if (!shT) throw new Error('sheet');
  const colN = r => { let c = 0; for (const ch of r.replace(/\d+$/, '')) c = c * 26 + ch.charCodeAt(0) - 64; return c - 1; };
  const rows = [];
  tags(xml(shT), 'row').forEach(rw => {
    const row = [];
    tags(rw, 'c').forEach((c, ci) => {
      const ty = c.getAttribute('t'), v = tags(c, 'v')[0], r = c.getAttribute('r');
      let val = '';
      if (ty === 's') val = ss[+(v ? v.textContent : 0)] || '';
      else if (ty === 'inlineStr') val = tags(c, 't').map(t0 => t0.textContent).join('');
      else if (v) val = ty === 'str' || ty === 'b' || ty === 'e' ? v.textContent : (isNaN(+v.textContent) ? v.textContent : +v.textContent);
      row[r ? colN(r) : ci] = val;
    });
    for (let i = 0; i < row.length; i++) if (row[i] === undefined) row[i] = '';
    rows.push(row);
  });
  return rows;
}
// "₦1,234.50", "(500)", "-2 000,75" and 1234.5 all become numbers
function impNum(v) {
  if (typeof v === 'number') return v;
  let s = String(v || '').trim(); if (!s) return NaN;
  const neg = /^\(.*\)$/.test(s) || /^-|-$|\bdr\b/i.test(s);
  s = s.replace(/[^\d.,]/g, '');
  if (!s) return NaN;
  const lc = s.lastIndexOf(','), ld = s.lastIndexOf('.');
  if (lc > -1 && ld > -1) s = lc > ld ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
  else if (lc > -1) s = /,\d{1,2}$/.test(s) && (s.match(/,/g) || []).length === 1 ? s.replace(',', '.') : s.replace(/,/g, '');
  const n = parseFloat(s);
  return isNaN(n) ? NaN : (neg ? -n : n);
}
// Excel day numbers, 2026-12-24, 24/12/2026, 24-Dec-2026, "Dec 24, 2026" → 2026-12-24
function impDate(v, dayFirst) {
  const p2 = n => String(n).padStart(2, '0'), ok = (y, m, d) => y > 1900 && y < 2200 && m >= 1 && m <= 12 && d >= 1 && d <= 31 ? `${y}-${p2(m)}-${p2(d)}` : '';
  if (typeof v === 'number') { if (v < 20000 || v > 80000) return ''; const d = new Date(Math.round((v - 25569) * 864e5)); return ok(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()); }
  const s = String(v || '').trim(); if (!s) return '';
  if (/^\d{5}(\.\d+)?$/.test(s)) return impDate(+s, dayFirst);
  const MON = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
  let m = s.match(/^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})/); if (m) return ok(+m[1], +m[2], +m[3]);
  m = s.match(/^(\d{1,2})[-\/. ]([A-Za-z]{3})[A-Za-z]*\.?[-\/. ,]+(\d{2,4})/); if (m && MON[m[2].toLowerCase()]) { let y = +m[3]; if (y < 100) y += 2000; return ok(y, MON[m[2].toLowerCase()], +m[1]); }
  m = s.match(/^([A-Za-z]{3})[A-Za-z]*\.?\s+(\d{1,2}),?\s+(\d{4})/); if (m && MON[m[1].toLowerCase()]) return ok(+m[3], MON[m[1].toLowerCase()], +m[2]);
  m = s.match(/^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{2,4})/);
  if (m) { let y = +m[3]; if (y < 100) y += 2000; const a = +m[1], b = +m[2]; return a > 12 ? ok(y, b, a) : b > 12 ? ok(y, a, b) : dayFirst ? ok(y, b, a) : ok(y, a, b); }
  return '';
}
function impTime(v) {
  if (typeof v === 'number' && v >= 0 && v < 1) { const mn = Math.round(v * 1440); return String(Math.floor(mn / 60) % 24).padStart(2, '0') + ':' + String(mn % 60).padStart(2, '0'); }
  const m = String(v || '').match(/\b([01]?\d|2[0-3]):([0-5]\d)(?::[0-5]\d)?\s*(am|pm)?/i);
  if (!m) return '';
  let h = +m[1]; const ap = (m[3] || '').toLowerCase(); if (ap === 'pm' && h < 12) h += 12; if (ap === 'am' && h === 12) h = 0;
  return String(h).padStart(2, '0') + ':' + m[2];
}
const IMP_MAX = 2000;
function importForm(id) {
  const b = items[id];
  if (!premiumGate()) return;
  openSheet(`<h2>${esc(t('imp_title'))}</h2><p class="note">${esc(t('imp_note'))}</p>
<input type="file" id="iF" accept=".xlsx,.csv,.tsv,.txt,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" hidden>
<div class="acts col"><button class="primary" id="iP">${esc(t('imp_pick'))}</button></div><p class="err" id="iE"></p><div id="iM"></div>
<div class="acts"><button data-close>${esc(t('cancel'))}</button></div>`, s => {
    const fi = s.querySelector('#iF'), errEl = s.querySelector('#iE');
    s.querySelector('#iP').onclick = () => fi.click();
    fi.onchange = async () => {
      const f = fi.files[0]; fi.value = ''; if (!f) return;
      errEl.textContent = '';
      let rows;
      try {
        if (/\.xls$/i.test(f.name)) throw new Error('xls');
        const buf = await f.arrayBuffer(), u = new Uint8Array(buf, 0, 4);
        rows = u[0] === 0x50 && u[1] === 0x4b ? await readXlsx(buf) : (u[0] === 0xd0 && u[1] === 0xcf ? (() => { throw new Error('xls'); })() : parseCSV(new TextDecoder().decode(buf)));
      } catch (x) { errEl.textContent = t(x.message === 'xls' || x.message === 'old' ? 'imp_xls' : 'imp_bad'); return; }
      rows = rows.filter(r => r.some(c => String(c).trim() !== ''));
      if (rows.length < 1) { errEl.textContent = t('imp_bad'); return; }
      mapStep(rows, f.name);
    };
    function mapStep(rows, fname) {
      const width = Math.max(...rows.slice(0, 50).map(r => r.length));
      const looksHead = rows[0].some(c => typeof c === 'string' && c.trim() && isNaN(impNum(c)) && !impDate(c, true));
      const H = i => String((rows[0] || [])[i] ?? '').trim();
      const want = {
        date: [/date|dt\b|value date|trans.*date|posted|day/i, t('date')], time: [/^time$|hour/i, t('time')],
        amt: [/^amount$|^amt$|value|^sum$|naira|ngn|total/i, t('amount')], typ: [/type|in.?out|dr.?cr|direction|kind/i, t('entry_type')],
        in: [/credit|deposit|(money|cash).?in$|income|inflow|^in$|^cr$/i, t('cash_in')], out: [/debit|withdraw|(money|cash).?out$|expense|spent|outflow|^out$|^dr$/i, t('cash_out')],
        cat: [/categor|head|class|group/i, t('category')], pm: [/^mode$|pay.*(mode|method)|mode of pay|method|channel/i, t('pay_mode')],
        note: [/remark|desc|narration|detail|note|memo|particular|purpose|item|reference/i, t('remark')]
      };
      const guess = {}, used = new Set();
      if (looksHead) for (const k of ['date', 'time', 'in', 'out', 'typ', 'cat', 'pm', 'note', 'amt']) {
        const [re, loc] = want[k];
        for (let i = 0; i < width; i++) { if (used.has(i)) continue; const h = H(i); if (h && (h.toLowerCase() === String(loc).toLowerCase() || re.test(h))) { guess[k] = i; used.add(i); break; } }
      }
      if (guess.in != null && guess.out == null && guess.amt == null) { guess.amt = guess.in; delete guess.in; }
      if (guess.out != null && guess.in == null && guess.amt == null) { guess.amt = guess.out; delete guess.out; }
      if (guess.in != null && guess.out != null) delete guess.amt;
      // day-first unless the dates show otherwise
      let df = true; const dc = guess.date;
      if (dc != null) for (const r of rows.slice(looksHead ? 1 : 0, 200)) { const m = String(r[dc] ?? '').match(/^(\d{1,2})[-\/.](\d{1,2})[-\/.]\d{2,4}/); if (m && +m[2] > 12 && +m[1] <= 12) { df = false; break; } if (m && +m[1] > 12) break; }
      const colOpts = sel => `<option value="">${esc(t('imp_none'))}</option>` + Array.from({ length: width }, (_, i) => `<option value="${i}"${sel === i ? ' selected' : ''}>${esc(looksHead && H(i) ? H(i) : t('imp_col', { n: i + 1 }))}</option>`).join('');
      const dirs = dirsOf(b), both = dirs.length > 1;
      const fld = (k, label) => `<label class="f"><span>${esc(label)}</span><select data-m="${k}">${colOpts(guess[k])}</select></label>`;
      s.querySelector('#iM').innerHTML = `<p class="note"><b>${esc(fname)}</b> · ${esc(t('imp_rows', { n: rows.length - (looksHead ? 1 : 0) }))}</p>
<label class="sw"><span>${esc(t('imp_head'))}</span><input type="checkbox" role="switch" id="iH"${looksHead ? ' checked' : ''}></label>
${fld('date', t('date') + ' *')}${fld('amt', t('amount'))}${both ? fld('in', t('imp_in')) + fld('out', t('imp_out')) + fld('typ', t('imp_type')) : ''}
${fld('cat', t('category'))}${fld('note', t('remark'))}${fld('pm', t('pay_mode'))}${fld('time', t('time'))}
${both ? `<label class="f"><span>${esc(t('imp_pos'))}</span><select id="iPos"><option value="in">${esc(dirLabel(b, 'in'))}</option><option value="out">${esc(dirLabel(b, 'out'))}</option></select></label>` : ''}
<label class="f"><span>${esc(t('imp_dmy'))}</span><select id="iD"><option value="1"${df ? ' selected' : ''}>31/12/2026</option><option value="0"${df ? '' : ' selected'}>12/31/2026</option></select></label>
<div id="iR" class="note"></div><div class="acts col"><button class="primary" id="iGo" disabled></button></div>`;
      if (both) s.querySelector('#iPos').value = 'out';
      const go = s.querySelector('#iGo'), rep = s.querySelector('#iR');
      let ready = [], fill = [];
      const build = () => {
        const m = {}; s.querySelectorAll('[data-m]').forEach(el => { if (el.value !== '') m[el.dataset.m] = +el.value; });
        const head = s.querySelector('#iH').checked, dayF = s.querySelector('#iD').value === '1', posEl = s.querySelector('#iPos'), posDir = posEl ? posEl.value : dirs[0];
        ready = []; fill = [];
        if (m.date == null || (m.amt == null && m.in == null && m.out == null)) { rep.textContent = t('imp_need'); go.disabled = true; go.textContent = t('imp_go', { n: 0 }); return; }
        // entries that were in the book before this import; each one can answer for one row of the file, so rows that look alike are all kept
        const have = {}, rk = (d, r, a, n) => [d, r, Math.round(a * 100), String(n || '').trim().toLowerCase()].join('|'), list = [];
        all('entry', id).forEach(e => { const k = rk(e.date, e.dir, e.amt, e.note); (have[k] = have[k] || []).push(e); });
        const took = (x, i) => { const l = have[x.key], e = l.splice(i, 1)[0]; x.old = true; dup++; if (x.pm && !e.pm && canModify(b, e)) fill.push([e.id, x.pm]); };
        const outRe = new RegExp('^(?:out|debit|dr|d|expense|exp|withdrawal|payment|spent|-|' + [t('cash_out'), t('expense')].map(x => String(x).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')', 'i');
        let skip = 0, dup = 0, extra = 0;
        rows.slice(head ? 1 : 0).forEach(r => {
          const date = impDate(r[m.date], dayF);
          let dir = null, amt = NaN;
          if (m.in != null || m.out != null) {
            const vi = m.in != null ? impNum(r[m.in]) : NaN, vo = m.out != null ? impNum(r[m.out]) : NaN;
            if (vi > 0) { dir = 'in'; amt = vi; } else if (vo > 0) { dir = 'out'; amt = vo; } else if (vo < 0) { dir = 'out'; amt = -vo; }
          }
          if (dir == null && m.amt != null) {
            const v = impNum(r[m.amt]);
            if (v) {
              amt = Math.abs(v);
              if (m.typ != null && String(r[m.typ] ?? '').trim()) dir = outRe.test(String(r[m.typ]).trim()) ? 'out' : 'in';
              else dir = v < 0 ? 'out' : posDir;
            }
          }
          if (!date || !(amt > 0) || !dir || !dirs.includes(dir)) { skip++; return; }
          amt = Math.round(amt * 100) / 100;
          const note = m.note != null ? String(r[m.note] ?? '').trim().slice(0, 200) : '';
          let cat = m.cat != null ? String(r[m.cat] ?? '').trim().slice(0, 60) : '';
          if (!cat && note) cat = guessCat(note, catsOf(b, dir), b.id, dir);
          list.push({ key: rk(date, dir, amt, note), dir, amt, date, time: m.time != null ? impTime(r[m.time]) : '', note, cat, pm: m.pm != null ? String(r[m.pm] ?? '').trim().slice(0, 40) : '' });
        });
        // the same time first, then any time
        for (const same of [true, false]) list.forEach(x => { if (x.old || !have[x.key]) return; const i = have[x.key].findIndex(e => !same || (e.time || '') === x.time); if (i >= 0) took(x, i); });
        list.forEach(x => { if (x.old) return; if (ready.length >= IMP_MAX) extra++; else ready.push(x); });
        const si = ready.filter(x => x.dir === 'in').reduce((a, x) => a + x.amt, 0), so = ready.filter(x => x.dir === 'out').reduce((a, x) => a + x.amt, 0);
        const lines = [t('imp_ready', { n: ready.length })];
        if (ready.length) lines.push((dirs.includes('in') ? dirLabel(b, 'in') + ': ' + money(si, b.currency) : '') + (dirs.length > 1 ? ' · ' : '') + (dirs.includes('out') ? dirLabel(b, 'out') + ': ' + money(so, b.currency) : ''));
        if (ready.length) { const hl = headline(b, modeEntries(b).concat(ready)); lines.push(t('imp_after', { l: t(hl.k), x: money(hl.v, b.currency) })); }
        if (fill.length) lines.push(t('imp_fill', { n: fill.length }));
        if (skip) lines.push(t('imp_skip', { n: skip }));
        if (dup) lines.push(t('imp_dup', { n: dup }));
        if (extra) lines.push(t('imp_max', { n: IMP_MAX }));
        rep.innerHTML = lines.map(l => `<div>${esc(l)}</div>`).join('') + (ready.length ? `<ul class="list ipv">${ready.slice(0, 4).map(x => `<li class="ent"><div class="note">${esc(x.note || x.cat || t('no_remark'))}</div><div class="amt ${x.dir}">${x.dir === 'in' ? '+' : '−'}${money(x.amt, b.currency)}</div><div class="meta">${esc(fmtDate(x.date))}${x.cat ? ' · ' + esc(x.cat) : ''}</div></li>`).join('')}</ul>` : '');
        go.disabled = !ready.length && !fill.length; go.textContent = ready.length || !fill.length ? t('imp_go', { n: ready.length }) : t('save');
      };
      s.querySelector('#iM').onchange = build;
      build();
      go.onclick = () => {
        build(); // the book may have changed since the preview
        if (!ready.length && !fill.length) return;
        const base = Date.now(), recs = ready.map((x, i) => {
          const rec = { id: uid() + i.toString(36), kind: 'entry', book: id, dir: x.dir, amt: x.amt, date: x.date, time: x.time, note: x.note, cat: x.cat, pm: x.pm, ts: base + i, imp: 1 };
          if (b.cloud) rec.status = '';
          return rec;
        });
        closeSheet();
        const fills = fill.filter(([k]) => items[k]).map(([k, pm]) => Object.assign({}, items[k], { pm })), list = recs.concat(fills), said = recs.length ? t('imp_done', { n: recs.length }) : t('imp_fill', { n: fills.length });
        if (!b.cloud) save(list); else for (let i = 0; i < list.length; i += 400) save(list.slice(i, i + 400), i ? '' : said);
        const ids = recs.map(r => r.id);
        toast(said, t('undo'), () => {
          const back = fills.filter(e => items[e.id] && items[e.id].pm === e.pm).map(e => Object.assign({}, items[e.id], { pm: '' })); for (let i = 0; i < back.length; i += 400) save(back.slice(i, i + 400), '');
          for (let i = 0; i < ids.length; i += 400) remove(ids.slice(i, i + 400), i ? '' : t('imp_undone', { n: ids.length })); });
      };
    }
  });
}
// Receipt photos are kept apart from the records, so they are added to the file one by one (in pieces, to spare the phone's memory).
// Photos of cloud books stay in the owner's account and are not downloaded here.
async function backup() {
  const s = Object.assign({}, S); delete s.pin; delete s.salt;
  const list = Object.values(items).filter(x => x.kind !== 'book' || !x.cloud || isOwnerB(x));
  const parts = [JSON.stringify({ app: 'cashlog', v: 2, exported: new Date().toISOString(), settings: s, items: list }).slice(0, -1), ',"receipts":{'];
  let n = 0, inCloud = false;
  for (const e of list) {
    if (e.kind !== 'entry' || !e.hasReceipt || !items[e.book]) continue;
    if (items[e.book].cloud) { inCloud = inCloud || isOwnerB(items[e.book]); continue; }
    const d = await DB.getFile(e.id).catch(() => null);
    if (okImg(d)) parts.push((n++ ? ',' : '') + JSON.stringify(e.id) + ':"' + d + '"');
  }
  parts.push('}}');
  download(safeName(C.APP_NAME) + ' backup ' + today() + '.json', new Blob(parts, { type: 'application/json' }));
  S.lastBackup = Date.now(); saveS(); render(); relist(); toast(t('backup_done') + (inCloud ? ' ' + t('backup_cloud_photos') : ''));
}
async function restore(ev) {
  const f = ev.target.files[0]; ev.target.value = ''; if (!f) return;
  try {
    const d = JSON.parse(await f.text());
    const src = Array.isArray(d.items) ? d.items : Object.values(d.items || {});
    const list = src.filter(x => x && x.id && x.kind && !items[x.id]).map(x => { const o = Object.assign({}, x); ['cloud', 'role', 'members', 'memberUids', 'owner', 'names', 'joinCode', 'approval', 'moving', 'invEpoch'].forEach(k => delete o[k]); return tidy(o); });
    const pics = d.receipts && typeof d.receipts === 'object' ? d.receipts : {};
    if (list.length) { try { await DB.putMany(list); } catch (e) { storageFail(); return; } }
    list.forEach(o => items[o.id] = o);
    // photos: for the records just added, and for records already here whose photo is missing (never over an existing photo)
    let got = 0, miss = 0, full = false;
    const fresh = new Set(list.map(o => o.id));
    for (const x of src) {
      const e = x && items[x.id]; if (!e || e.kind !== 'entry' || !e.hasReceipt || (items[e.book] || {}).cloud) continue;
      if (okImg(await DB.getFile(e.id).catch(() => null))) continue;
      const p = Object.prototype.hasOwnProperty.call(pics, e.id) ? pics[e.id] : null;
      if (okImg(p)) { try { await DB.putFile(e.id, p); got++; } catch (x) { miss++; full = true; } } else if (fresh.has(e.id)) miss++;
    }
    if (!list.length && !got && !full) { toast(t('restore_none')); return; }
    relist(); toast([list.length ? t('restore_done', { n: list.length }) : '', got ? t('photos_restored', { n: got }) : '', miss ? t('photos_missing', { n: miss }) : '', full ? t('phone_full') : ''].filter(Boolean).join('. '));
  } catch (e) { toast(t('restore_bad')); }
}
function eraseForm(forgot) {
  const word = t('erase_word');
  openSheet(`<form id="xf" novalidate><h2>${esc(t(forgot ? 'forgot_pin' : 'erase_all'))}</h2><p>${esc(t(forgot ? 'forgot_text' : 'erase_text'))}</p><label class="f">${esc(t('type_word', { w: word }))}<input id="xW" autocomplete="off" data-focus></label><p class="err" id="xErr"></p><div class="acts"><button type="button" id="xNo">${esc(t('cancel'))}</button><button class="primary" style="background:#c9302c;border-color:#c9302c">${esc(t('erase'))}</button></div></form>`, s => {
    s.querySelector('#xNo').onclick = () => { closeSheet(); if (forgot) lock(); };
    s.querySelector('#xf').onsubmit = async ev => {
      ev.preventDefault();
      if (val(s, 'xW').toUpperCase() !== word.toUpperCase()) { s.querySelector('#xErr').textContent = t('type_word', { w: word }); return; }
      try { await DB.clear(); await DB.clearFiles(); await DB.clearMeta(); } catch (e) { }
      location.reload();
    };
  });
}

/* ---------- sample book ---------- */
function sample() {
  if (blocked('books')) return;
  const bid = uid(), vid = uid(), L0 = [], now = Date.now(), tp = arr('tpl').personal;
  L0.push({ id: bid, kind: 'book', name: t('sample_name'), currency: S.currency, mode: 'mixed', vehicles: true, tpl: 'personal', archived: false, created: now, cats: { in: tp.in.slice(), out: tp.out.slice() } });
  L0.push({ id: vid, kind: 'vehicle', book: bid, name: 'Toyota Corolla 2012', plate: 'ABJ 123 XY', odo: 84200, start: 84200 });
  const sx = arr('sample');
  sx.forEach((r, i) => L0.push({ id: uid() + i, kind: 'entry', book: bid, dir: r[1], amt: r[2], cat: r[3], note: r[4], date: addDays(r[0]), time: pad(8 + i % 10) + ':' + pad(i * 7 % 60), veh: r[5] || r[6] ? vid : '', odo: r[5] || null, qty: r[6] || null, svc: !!r[8], pm: payModes()[Math.min(r[7], 1)] || '', ts: now + i }));
  const pr = arr('presets');
  L0.push({ id: uid() + 'a', kind: 'rem', book: bid, veh: vid, title: pr[0][0], cat: pr[0][1], dueKm: 89980, everyKm: 5000 });
  L0.push({ id: uid() + 'b', kind: 'rem', book: bid, veh: vid, title: pr[1][0], cat: pr[1][1], dueDate: addDays(20), everyMonths: 12 });
  L0.push({ id: uid() + 'c', kind: 'rem', book: bid, veh: vid, title: pr[2][0], cat: pr[2][1], dueDate: addDays(-3), everyMonths: 12 });
  save(L0); openBook(bid);
}

/* ---------- intro ---------- */
function showIntro(i) {
  const sl = arr('intro_slides');
  if (i >= sl.length) { $('#onb').hidden = true; if (!S.onboarded) { S.onboarded = true; saveS(); } return; }
  $('#onbBox').innerHTML = `<div class="logo">+−</div><h2>${esc(sl[i][0])}</h2><p>${esc(sl[i][1])}</p><div class="dotsrow">${sl.map((_, j) => `<i class="${j === i ? 'on' : ''}"></i>`).join('')}</div><button class="primary" id="onN">${esc(t(i === sl.length - 1 ? 'get_started' : 'next'))}</button>${i < sl.length - 1 ? `<button class="link" id="onS">${esc(t('skip'))}</button>` : ''}`;
  $('#onb').hidden = false;
  $('#onN').onclick = () => showIntro(i + 1);
  const sk = $('#onS'); if (sk) sk.onclick = () => showIntro(sl.length);
}

/* ---------- navigation ---------- */
function openBook(id) {
  if (S.lastBook !== id) { S.lastBook = id; saveS(); }
  cur = id; sub = 'entries'; flt = Object.assign({}, F0); limit = 200; showAll = false;
  $('#fQ').value = ''; $('#pEntries').classList.remove('srch');
  push({ book: id });
  render(); scrollTo(0, 0);
}
function goHome() { cur = null; render(); scrollTo(0, 0); }
addEventListener('popstate', () => {
  if (pendingBack) { flushPushes(); return; }
  if (sheetOpen) { closeSheet(true); return; }
  if (cur) goHome();
});

/* ---------- theme, language, install ---------- */
function applyTheme() { const r = document.documentElement; if (S.theme === 'system') delete r.dataset.theme; else r.dataset.theme = S.theme; }
function applyI18n() {
  const li = LANG_LIST.find(l => l.code === S.lang) || LANG_LIST[0];
  document.documentElement.lang = locale(); document.documentElement.dir = li.dir || 'ltr';
  document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll('[data-i18n-ph]').forEach(el => { el.placeholder = t(el.dataset.i18nPh); });
  document.querySelectorAll('[data-i18n-aria]').forEach(el => { el.setAttribute('aria-label', t(el.dataset.i18nAria)); });
}
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; relist(); });
addEventListener('appinstalled', () => { installEvt = null; relist(); toast(t('installed')); });
async function doInstall() { if (!installEvt) return; installEvt.prompt(); try { await installEvt.userChoice; } catch (e) { } installEvt = null; relist(); }

/* ---------- events ---------- */
$('#back').onclick = () => history.back();
$('#hBk').onclick = totalsSheet;
$('#hOther').onclick = ev => { if (ev.target.closest('#hSkip')) totalsSheet(); };
$('#bmenu').onclick = () => { if (cur) bookMenu(cur, true); };
$('#bPdf').onclick = () => { if (cur) pdfForm(cur); };
$('#bShare').onclick = () => { if (cur) shareBook(cur); };
$('#fBtn').onclick = filterSheet;
$('#bnav').onclick = ev => { const b = ev.target.closest('[data-v]'); if (b && b.dataset.v === 'books' && view === 'books' && !$('#bkQ').hidden) return homeSearch(false); if (b && b.dataset.v !== view) { view = b.dataset.v; render(); scrollTo(0, 0); } };
$('#addBook').onclick = () => bookForm();
$('#demo').onclick = sample;
$('#bkSort').onchange = ev => { S.bookSort = ev.target.value; saveS(); render(); };
// the search icon opens the search box, and turns into a cross that closes it
const srchIcon = $('#bkSrch').innerHTML, crossIcon = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M5 5 19 19M19 5 5 19" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';
function homeSearch(on) {
  const q = $('#bkQ'); q.hidden = !on; q.value = ''; bkQ = '';
  $('#bkSrch').innerHTML = on ? crossIcon : srchIcon; $('#bkSrch').setAttribute('aria-label', t(on ? 'close' : 'search_books'));
  render(); scrollTo(0, 0); if (on) q.focus();
}
$('#bkSrch').onclick = () => homeSearch($('#bkQ').hidden);
$('#bkQ').oninput = ev => { bkQ = ev.target.value; render(); scrollTo(0, 0); };
$('#vBooks').onclick = ev => {
  const pr = ev.target.closest('[data-per]');
  if (pr) { S.homePer = pr.dataset.per; saveS(); quick(renderBooks); return; }
  if (ev.target.closest('#qIn')) return quickAdd('in');
  if (ev.target.closest('#qOut')) return quickAdd('out');
  if (ev.target.closest('#qPaste')) return pasteAlertHome();
  if (ev.target.closest('#hLoan')) return loansHome();
  // recent transactions: folded or open, remembered on this phone; opening brings the list into view above the bottom bar
  if (ev.target.closest('#recT')) { S.recOpen = !S.recOpen; saveS(); render(); $('#recT').focus({ preventScroll: true }); if (S.recOpen) [...document.querySelectorAll('#hRecent .ent')].pop().scrollIntoView({ block: 'nearest' }); return; }
  if (ev.target.closest('#grpT')) { S.grpHide = !S.grpHide; saveS(); render(); $('#grpT').focus({ preventScroll: true }); return; }
  if (ev.target.closest('#othT')) { S.othHide = !S.othHide; saveS(); render(); $('#othT').focus({ preventScroll: true }); return; }
  const re = ev.target.closest('[data-re]');
  if (re) { const e = items[re.dataset.re]; if (e && items[e.book]) { openBook(e.book); entryView(e); } return; }
  const o = ev.target.closest('[data-open]'), m = ev.target.closest('[data-menu]');
  const gm = ev.target.closest('[data-gmenu]'), gt = ev.target.closest('[data-gtog]');
  if (gm) groupMenu(grpNames()[+gm.dataset.gmenu]);
  else if (gt) { const g = grpNames()[+gt.dataset.gtog], was = (S.grpOpen || []).includes(g), l = (S.grpOpen || []).filter(x => x !== g); if (!was) l.push(g); S.grpOpen = l; saveS(); render(); }
  else if (o) openBook(o.dataset.open);
  else if (m) bookMenu(m.dataset.menu);
  else if (ev.target.id === 'archT') { showArch = !showArch; render(); }
  else if (ev.target.id === 'nudgeBk') backup();
  else if (ev.target.id === 'instBtn2') doInstall();
  else if (ev.target.id === 'iosOk') { S.iosHintOff = true; saveS(); render(); }
};
$('#vBooks').onkeydown = ev => { const gt = ev.target.closest('[data-gtog],#recT,#grpT,#othT'); if (gt && ev.target === gt && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); gt.click(); return; } const o = ev.target.closest('[data-open]'); if (o && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); openBook(o.dataset.open); } };
$('#btabs').onclick = ev => { const b = ev.target.closest('[data-s]'); if (b) { sub = b.dataset.s; render(); } };
const fQTop = () => { if (document.activeElement === $('#fQ')) $('#fQ').scrollIntoView({ block: 'start' }); };
$('#fQ').onfocus = () => { $('#pEntries').classList.add('srch'); fQTop(); setTimeout(fQTop, 350); };
$('#fQ').onblur = () => { if (!flt.q) $('#pEntries').classList.remove('srch'); };
$('#fQ').oninput = ev => { flt.q = ev.target.value; limit = 200; render(); fQTop(); };
$('#ents').onclick = ev => {
  const e = ev.target.closest('[data-e]');
  if (e) return entryView(items[e.dataset.e]);
  const id = ev.target.id;
  if (id === 'revBtn') { flt.st = flt.st === 'pending' ? '' : 'pending'; render(); return; }
  if (id === 'more') { limit += 200; render(); }
  else if (id === 'clr') { flt = Object.assign({}, F0); $('#fQ').value = ''; render(); }
  else if (id === 'togAll') { showAll = !showAll; flt.dir = ''; render(); }
};
$('#ents').onkeydown = ev => { const e = ev.target.closest('[data-e]'); if (e && ev.key === 'Enter') e.click(); };
addEventListener('hashchange', () => { checkJoin(); handleJoin(); checkUnlock(); handleUnlock(cloudFail || !window.FIREBASE_CONFIG || me !== null); });
$('#bSumT').onclick = () => { S.sumOpen = !S.sumOpen; saveS(); render(); };
$('#fab').onclick = ev => { const b = ev.target.closest('[data-dir]'); if (b) entryForm(b.dataset.dir); };
$('#pVehicles').onclick = ev => {
  const b = ev.target.closest('[data-act]'); if (!b) return;
  const it = items[b.dataset.id];
  ({ fleetCsv: () => fleetCSV(items[cur]), addVeh: () => vehForm(), editVeh: () => vehForm(Object.assign({}, it)), odo: () => odoForm(it), fuel: () => entryForm('out', null, { cat: (arr('vcats').out || [])[0] || '', veh: it.id }), addRem: () => remForm(), editRem: () => remForm(Object.assign({}, it)), done: () => doneRem(it) })[b.dataset.act]();
};
$('#rBook').onchange = ev => { rptBook = ev.target.value; render(); };
$('#rPer').onchange = ev => { rptPer = ev.target.value; render(); };
$('#rBody').onclick = ev => {
  if (ev.target.id === 'rPdf' && rptBook) return rptBook.startsWith('g:') ? grpPdfForm(rptBook.slice(2)) : pdfForm(rptBook);
  const o = ev.target.closest('[data-open]'); if (o) openBook(o.dataset.open);
};
$('#scrim').onclick = ev => { if (ev.target.id === 'scrim' || ev.target.closest('[data-close]')) closeSheet(); };
document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && sheetOpen) closeSheet(); });
addEventListener('online', () => { status(); if (view === 'settings' && !cur) relist(); }); addEventListener('offline', () => { status(); if (view === 'settings' && !cur) relist(); });
setInterval(() => { if (!cur && view === 'books') quick(renderBooks); }, 60000);

/* ---------- service worker (offline + updates) ---------- */
// A new version shows a bar that stays until Reload is tapped. The app also checks for updates
// whenever it comes back to the screen, so installed apps don't wait days to notice one.
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  let wantReload = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (wantReload) location.reload(); });
  addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').then(reg => {
      const offer = w => {
        const bar = $('#updBar'); if (!bar) return;
        bar.querySelector('span').textContent = t('update_ready'); bar.querySelector('button').textContent = t('reload');
        bar.hidden = false;
        $('#updGo').onclick = () => { wantReload = true; bar.hidden = true; w.postMessage('skip'); setTimeout(() => location.reload(), 3000); };
      };
      if (reg.waiting && navigator.serviceWorker.controller) offer(reg.waiting);
      reg.addEventListener('updatefound', () => {
        const nw = reg.installing;
        if (nw) nw.addEventListener('statechange', () => { if (nw.state === 'installed' && navigator.serviceWorker.controller) offer(nw); });
      });
      const check = () => { if (navigator.onLine) reg.update().catch(() => { }); };
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check(); });
      setInterval(check, 30 * 60 * 1000);
    }).catch(() => { });
  });
}

/* ---------- one-off: books still on the old Personal categories get the new standard list ---------- */
const OLD_CATS = [
  ['personal', 'Salary|Business|Gift|Refund|Other', 'Food|Transport|Bills|Rent|Giving|Family|Health|Education|Shopping|Airtime and data|Other'],
  ['group', 'Offering|Tithe|Dues|Donation|Pledge|Fundraising|Other', 'Welfare|Transport|Refreshments|Venue|Equipment|Printing|Outreach|Other']
];
function migrateCats() {
  const up = [];
  bookList().forEach(b => {
    if (!b.cats || !isOwnerB(b)) return;
    const hit = OLD_CATS.find(([, i, o]) => (b.cats.in || []).join('|') === i && (b.cats.out || []).join('|') === o), p = hit && (EN.tpl || {})[hit[0]];
    if (p) up.push(Object.assign({}, b, { cats: { in: p.in.slice(), out: p.out.slice() } }));
  });
  if (up.length) { save(up); if (cur) render(); }
}

// a brand-new user gets their own language, currency and units straight away; they can change them in Settings
function firstRunDefaults() {
  const r = detectRegion();
  S.region = r;
  S.lang = detectLang();
  if (r && R.CUR[r]) S.currency = R.CUR[r];
  if (R.MILES.includes(r)) { S.dist = 'mi'; S.vol = r === 'GB' ? 'L' : 'galUS'; S.econ = r === 'GB' ? 'mpgUK' : 'mpgUS'; }
  saveS();
}

/* ---------- start ---------- */
(async function start() {
  try {
    const s = await DB.getMeta('settings');
    if (s) S = Object.assign({}, DEF, s);
    (await DB.all()).forEach(o => { items[o.id] = o; });
    if (!s) firstRunDefaults();
    else if (S.region === undefined) { S.region = detectRegion(); saveS(); }
  } catch (e) { storageOK = false; }
  if (S.lang !== 'en') await loadLang(S.lang);
  L = LANGS[S.lang] || EN;
  if (QS.get('app') === 'android' || document.referrer.indexOf('android-app://') === 0) {
    if (!S.android) { S.android = true; saveS(); }
    history.replaceState(history.state, '', location.pathname + location.hash);
  }
  checkJoin(); checkUnlock(); checkShare();
  applyTheme(); applyI18n(); migrateCats(); render();
  if (S.cloudUser && !S.pin && window.FIREBASE_CONFIG && window.FIREBASE_CONFIG.apiKey) setTimeout(hideSplash, 3000); else hideSplash();
  loadCloud();
  setTimeout(migrateCats, 6000);
  setTimeout(runRecurring, 800);
  if (!storageOK) toast(t('storage_fail'));
  if (S.pin) lock();
  else if (!S.onboarded) showIntro(0);
  if (joinCode && !window.FIREBASE_CONFIG) handleJoin();
  if (unlockCode) setTimeout(() => handleUnlock(!window.FIREBASE_CONFIG || cloudFail), 400);
  if (shareText) setTimeout(() => { const x = shareText; shareText = ''; pasteAlertHome(x); }, 500);
  else if (doAct && !S.pin) setTimeout(() => { const d = doAct; doAct = ''; if (d === 'paste') pasteAlertHome(); else quickAdd(d); }, 500);
})();
})();
