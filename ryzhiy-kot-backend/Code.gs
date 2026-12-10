/**
 * «Рыжий кот» · расписание специалистов и заявки с сайта.
 * Хранилище — Google-таблица «Рыжий кот — расписание и заявки» (создаётся функцией setup).
 * Веб-приложение: GET ?a=slots — свободное время для сайта; POST (JSON в text/plain) — запись и кабинет.
 * Вебхук Тильды: POST application/x-www-form-urlencoded (поля формы) — заявка с сайта на Тильде.
 * DGC Interactive, 2026.
 */

const CFG = {
  siteUrl: 'https://doctortima.github.io/DGC.Architects/ryzhiy-kot/',
  tz: 'Europe/Moscow',
  sheetName: 'Рыжий кот — расписание и заявки',
  cacheKey: 'slots_v1',
  cacheSeconds: 60
};

const SH = { spec: 'Специалисты', slots: 'Окна', book: 'Заявки' };
const HEAD = {
  spec: ['id', 'Имя', 'Активен', 'Мин. длительность, мин', 'Хэш ссылки', 'Ссылка выдана'],
  slots: ['Специалист', 'Дата', 'Время', 'Формат', 'Изменено'],
  book: ['ID', 'Создана', 'Статус', 'Специалист', 'Дата', 'Время', 'Длительность, мин', 'Услуга', 'Формат', 'Цена, ₽', 'Имя', 'Телефон', 'Комментарий', 'Источник', 'Изменено', 'Кто изменил']
};
const ST = { NEW: 'Новая', OK: 'Подтверждена', CANCEL: 'Отменена' };
const ACTIVE = [ST.NEW, ST.OK];
const FORMATS = ['both', 'offline', 'online'];

const SEED = [
  ['korchagina', 'Мария Корчагина', 60],
  ['khokhryakova', 'Юлия Хохрякова', 50],
  ['tuvaykina', 'Ольга Тувайкина', 60],
  ['zyatchenkov', 'Александр Зятченков', 50],
  ['molchanova', 'Елена Молчанова', 50],
  ['novikova', 'Мария Новикова', 60],
  ['rogover', 'Юлия Роговер', 60]
];

/* ───────────── Установка ───────────── */

function setup() {
  const props = PropertiesService.getScriptProperties();
  let ss;
  const id = props.getProperty('SHEET_ID');
  if (id) ss = SpreadsheetApp.openById(id);
  else {
    ss = SpreadsheetApp.create(CFG.sheetName);
    props.setProperty('SHEET_ID', ss.getId());
  }
  ss.setSpreadsheetTimeZone(CFG.tz);
  ensureSheet_(ss, SH.spec, HEAD.spec, [16, 200, 80, 150, 120, 150]);
  ensureSheet_(ss, SH.slots, HEAD.slots, [130, 100, 70, 90, 150]);
  ensureSheet_(ss, SH.book, HEAD.book, [130, 140, 110, 130, 100, 70, 110, 170, 80, 80, 150, 140, 260, 90, 140, 140]);
  const first = ss.getSheets()[0];
  if (first.getName() === 'Лист1' || first.getName() === 'Sheet1') ss.deleteSheet(first);
  const sp = ss.getSheetByName(SH.spec);
  if (sp.getLastRow() < 2) {
    writeRows_(sp, 2, SEED.map(r => [r[0], r[1], 'TRUE', String(r[2])]), 4);
  }
  if (!props.getProperty('NOTIFY_EMAIL')) props.setProperty('NOTIFY_EMAIL', Session.getEffectiveUser().getEmail());
  if (!props.getProperty('HORIZON_DAYS')) props.setProperty('HORIZON_DAYS', '28');
  if (!props.getProperty('MIN_LEAD_MIN')) props.setProperty('MIN_LEAD_MIN', '180');
  let adminToken = null;
  if (!props.getProperty('ADMIN_HASH')) {
    adminToken = newToken_();
    props.setProperty('ADMIN_HASH', sha_(adminToken));
  }
  console.log('Таблица: ' + ss.getUrl());
  if (adminToken) console.log('Ссылка администратора: ' + CFG.siteUrl + 'kabinet.html#k=' + adminToken);
  else console.log('Ссылка администратора уже выдана. Новая — функция newAdminLink.');
  return { sheet: ss.getUrl(), adminLink: adminToken ? CFG.siteUrl + 'kabinet.html#k=' + adminToken : null };
}

/** Выпустить новую ссылку администратора (старая перестаёт работать). Запускать из редактора. */
function newAdminLink() {
  const t = newToken_();
  PropertiesService.getScriptProperties().setProperty('ADMIN_HASH', sha_(t));
  console.log('Новая ссылка администратора: ' + CFG.siteUrl + 'kabinet.html#k=' + t);
  return CFG.siteUrl + 'kabinet.html#k=' + t;
}

function ensureSheet_(ss, name, head, widths) {
  let sh = ss.getSheetByName(name);
  if (!sh) sh = ss.insertSheet(name);
  sh.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold').setBackground('#E3EDC2');
  sh.setFrozenRows(1);
  sh.getRange(1, 1, sh.getMaxRows(), head.length).setNumberFormat('@');
  widths.forEach((w, i) => sh.setColumnWidth(i + 1, w));
  return sh;
}

/* ───────────── Вход в веб-приложение ───────────── */

function doGet(e) {
  _memo = {};
  const a = (e && e.parameter && e.parameter.a) || 'slots';
  try {
    if (a === 'slots') return json_(publicSlots_(false));
    if (a === 'ping') return json_({ ok: true, t: new Date().toISOString() });
    return json_({ ok: false, error: 'unknown' });
  } catch (err) {
    console.error(err);
    return json_({ ok: false, error: 'server' });
  }
}

function doPost(e) {
  _memo = {};
  const pd = e && e.postData;
  const type = pd ? String(pd.type || '') : '';
  const params = (e && e.parameter) || {};
  // Вебхук Тильды: поля формы приходят параметрами, а не JSON
  if (type.indexOf('application/x-www-form-urlencoded') === 0 || type.indexOf('multipart/form-data') === 0) {
    try { return text_(tilda_(params)); } catch (err) { console.error(err); return text_('ok'); }
  }
  let body;
  try { body = JSON.parse((pd && pd.contents) || '{}'); } catch (x) { return json_({ ok: false, error: 'bad_json' }); }
  try {
    return json_(route_(body));
  } catch (err) {
    if (err && err.code) return json_({ ok: false, error: err.code });
    console.error(err);
    return json_({ ok: false, error: 'server' });
  }
}

function route_(b) {
  const a = String(b.a || '');
  if (a === 'book') return book_(b, 'Сайт');
  const me = auth_(b.token);
  switch (a) {
    case 'me': return meInfo_(me);
    case 'week': return week_(me, b);
    case 'saveWeek': return saveWeek_(me, b);
    case 'bookings': return bookingsList_(me, b);
    case 'setStatus': return setStatus_(me, b);
  }
  if (me.role !== 'admin') throw err_('forbidden');
  switch (a) {
    case 'team': return team_();
    case 'newLink': return newLink_(b);
    case 'setActive': return setActive_(b);
    case 'settings': return settingsInfo_();
    case 'saveSettings': return saveSettings_(b);
    case 'tgConnect': return tgConnect_();
    case 'tgCheck': return tgCheck_();
    case 'tgTest': return tgTest_();
    case 'tgForget': return tgForget_();
  }
  throw err_('unknown');
}

/* ───────────── Свободное время для сайта ───────────── */

function publicSlots_(fresh) {
  const cache = CacheService.getScriptCache();
  if (!fresh) {
    const hit = cache.get(CFG.cacheKey);
    if (hit) return JSON.parse(hit);
  }
  const now = mskNow_();
  const set = settings_();
  const until = addDays_(now.date, set.horizon - 1);
  const specs = specs_().filter(s => s.active);
  const byId = {};
  specs.forEach(s => { byId[s.id] = s; });
  const books = bookRows_().filter(r => ACTIVE.indexOf(r.status) >= 0);
  const out = {};
  specs.forEach(s => { out[s.id] = []; });
  slotRows_().forEach(s => {
    const sp = byId[s.sid];
    if (!sp || s.d < now.date || s.d > until) return;
    const m = toMin_(s.t);
    if (s.d === now.date && m < now.min + set.lead) return;
    if (books.some(b => b.sid === s.sid && b.d === s.d && overlaps_(m, sp.dur, toMin_(b.t), b.dur))) return;
    out[s.sid].push({ d: s.d, t: s.t, f: s.f });
  });
  Object.keys(out).forEach(k => out[k].sort((x, y) => (x.d + x.t < y.d + y.t ? -1 : 1)));
  const res = { ok: true, v: 1, now: now, horizonDays: set.horizon, minLeadMinutes: set.lead, specialists: out, generatedAt: new Date().toISOString() };
  cache.put(CFG.cacheKey, JSON.stringify(res), CFG.cacheSeconds);
  return res;
}

function overlaps_(a, aDur, b, bDur) { return a < b + bDur && b < a + aDur; }

/* ───────────── Запись клиента ───────────── */

function book_(b, source) {
  if (b.website) return { ok: true, id: 'RK-0' }; // ловушка для спам-ботов: делаем вид, что всё хорошо
  const sid = String(b.sid || '');
  const d = String(b.d || '');
  const t = String(b.t || '');
  const name = clean_(b.name, 80);
  const phone = clean_(b.phone, 32);
  const comment = clean_(b.comment, 1000);
  const digits = phone.replace(/\D/g, '');
  if (name.length < 2 || digits.length < 10 || digits.length > 15) return { ok: false, error: 'invalid' };
  if (!b.consent) return { ok: false, error: 'consent' };
  const sp = specs_().filter(s => s.active && s.id === sid)[0];
  if (!sp) return { ok: false, error: 'invalid' };
  const format = b.format === 'Онлайн' ? 'Онлайн' : b.format === 'Очно' ? 'Очно' : '';
  const dur = Math.max(30, Math.min(180, parseInt(b.dur, 10) || sp.dur));
  const service = clean_(b.service, 80);
  const price = String(parseInt(b.price, 10) || '');
  const noTime = !d && !t;
  if (!noTime && (!/^\d{4}-\d{2}-\d{2}$/.test(d) || !/^\d{2}:\d{2}$/.test(t))) return { ok: false, error: 'invalid' };

  const cache = CacheService.getScriptCache();
  const rk = 'rl_' + digits;
  const n = parseInt(cache.get(rk) || '0', 10);
  if (n >= 4) return { ok: false, error: 'rate' };

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  let row;
  try {
    _memo = {};
    const free = publicSlots_(true).specialists[sid] || [];
    let note = '';
    if (noTime) {
      if (free.length && source === 'Сайт') return { ok: false, error: 'need_time' };
    } else {
      const slot = free.filter(x => x.d === d && x.t === t)[0];
      if (!slot) {
        if (source === 'Сайт') return { ok: false, error: 'taken' };
        note = '⚠ Это время уже было занято или закрыто. ';
      } else if (format && !formatOk_(slot.f, format)) {
        if (source === 'Сайт') return { ok: false, error: 'format' };
      }
    }
    const id = 'RK-' + Utilities.formatDate(new Date(), CFG.tz, 'yyMMdd') + '-' + Utilities.getUuid().slice(0, 4).toUpperCase();
    const stamp = Utilities.formatDate(new Date(), CFG.tz, 'yyyy-MM-dd HH:mm');
    row = [id, stamp, ST.NEW, sid, d, t, String(dur), service, format, price, name, phone, note + comment, source, stamp, 'клиент'];
    const bsh = sheet_(SH.book);
    writeRows_(bsh, bsh.getLastRow() + 1, [row], HEAD.book.length);
    _memo = {};
    cache.remove(CFG.cacheKey);
    cache.put(rk, String(n + 1), 3600);
  } finally {
    lock.releaseLock();
  }
  const bk = rowToBook_(row);
  try { notify_(bk, sp); } catch (x) { console.error('notify', x); }
  return { ok: true, id: bk.id };
}

function formatOk_(slotF, format) {
  if (slotF === 'both' || !format) return true;
  return (slotF === 'offline' && format === 'Очно') || (slotF === 'online' && format === 'Онлайн');
}

/** Заявка из формы Тильды (вебхук). Тильда сначала шлёт test=test и ждёт ответ ok. */
function tilda_(p) {
  if (p.test) return 'ok';
  const pick = function () { for (let i = 0; i < arguments.length; i++) { const v = p[arguments[i]]; if (v) return String(v); } return ''; };
  const b = {
    sid: pick('specialist_id'), d: pick('requested_date'), t: pick('requested_time'),
    format: pick('format', 'Format'), service: pick('service_name'), dur: pick('duration_min'), price: pick('price_rub'),
    name: pick('name', 'Name'), phone: pick('phone', 'Phone'), comment: pick('comment', 'Comment', 'Textarea'),
    consent: true
  };
  if (!b.sid || !b.phone) return 'ok';
  book_(b, 'Тильда');
  return 'ok';
}

/* ───────────── Кабинет ───────────── */

function auth_(token) {
  token = String(token || '');
  if (token.length < 20) throw err_('auth');
  const h = sha_(token);
  const props = PropertiesService.getScriptProperties();
  if (h === props.getProperty('ADMIN_HASH')) return { role: 'admin', sid: null, label: 'администратор' };
  const sp = specs_().filter(s => s.hash === h)[0];
  if (!sp || !sp.active) throw err_('auth');
  return { role: 'staff', sid: sp.id, label: sp.name };
}

function meInfo_(me) {
  const specs = specs_();
  const own = me.sid ? specs.filter(s => s.id === me.sid)[0] : null;
  return {
    ok: true, role: me.role,
    me: own ? { id: own.id, name: own.name } : null,
    specialists: specs.filter(s => s.active || me.role === 'admin').map(s => ({ id: s.id, name: s.name, dur: s.dur, active: s.active })),
    now: mskNow_(), horizonDays: settings_().horizon
  };
}

function targetSid_(me, sid) {
  if (me.role === 'admin') {
    if (!specs_().some(s => s.id === sid)) throw err_('invalid');
    return sid;
  }
  return me.sid;
}

function week_(me, b) {
  const sid = targetSid_(me, String(b.sid || me.sid || ''));
  const from = String(b.from || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(from)) throw err_('invalid');
  const to = addDays_(from, 6);
  const days = {};
  slotRows_().forEach(s => {
    if (s.sid !== sid || s.d < from || s.d > to) return;
    if (!days[s.d]) days[s.d] = { f: s.f, times: [] };
    days[s.d].times.push(s.t);
    if (s.f !== days[s.d].f) days[s.d].f = 'both';
  });
  Object.keys(days).forEach(k => days[k].times.sort());
  const bookings = bookRows_().filter(r => r.sid === sid && r.d >= from && r.d <= to && ACTIVE.indexOf(r.status) >= 0).map(publicBook_);
  return { ok: true, sid: sid, from: from, days: days, bookings: bookings, now: mskNow_() };
}

function saveWeek_(me, b) {
  const sid = targetSid_(me, String(b.sid || me.sid || ''));
  const from = String(b.from || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(from)) throw err_('invalid');
  const to = addDays_(from, 6);
  const now = mskNow_();
  const input = b.days || {};
  const add = [];
  const stamp = Utilities.formatDate(new Date(), CFG.tz, 'yyyy-MM-dd HH:mm');
  Object.keys(input).forEach(d => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || d < from || d > to) return;
    const day = input[d] || {};
    const f = FORMATS.indexOf(day.f) >= 0 ? day.f : 'both';
    const seen = {};
    (day.times || []).forEach(t => {
      t = String(t);
      if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(t) || seen[t]) return;
      seen[t] = true;
      add.push([sid, d, t, f, stamp]);
    });
  });
  if (add.length > 7 * 30) throw err_('invalid');
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    _memo = {};
    const sh = sheet_(SH.slots);
    const keepFrom = addDays_(now.date, -14);
    const rows = slotRows_().filter(s => !(s.sid === sid && s.d >= from && s.d <= to) && s.d >= keepFrom)
      .map(s => [s.sid, s.d, s.t, s.f, s.stamp]);
    const all = rows.concat(add);
    const last = sh.getLastRow();
    if (last > 1) sh.getRange(2, 1, last - 1, HEAD.slots.length).clearContent();
    writeRows_(sh, 2, all, HEAD.slots.length);
    CacheService.getScriptCache().remove(CFG.cacheKey);
    _memo = {};
  } finally {
    lock.releaseLock();
  }
  return week_(me, { sid: sid, from: from });
}

function bookingsList_(me, b) {
  const now = mskNow_();
  const since = addDays_(now.date, -14);
  const specs = specs_();
  const names = {};
  specs.forEach(s => { names[s.id] = s.name; });
  const list = bookRows_()
    .filter(r => (me.role === 'admin' || r.sid === me.sid) && (r.d >= since || !r.d))
    .map(r => { const x = publicBook_(r); x.specialist = names[r.sid] || r.sid; return x; })
    .sort((x, y) => ((x.d || '9') + x.t < (y.d || '9') + y.t ? -1 : 1));
  return { ok: true, now: now, bookings: list.slice(0, 300) };
}

function setStatus_(me, b) {
  const id = String(b.id || '');
  const status = String(b.status || '');
  if ([ST.NEW, ST.OK, ST.CANCEL].indexOf(status) < 0) throw err_('invalid');
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = sheet_(SH.book);
    const vals = sh.getDataRange().getValues();
    for (let i = 1; i < vals.length; i++) {
      if (String(vals[i][0]) !== id) continue;
      if (me.role !== 'admin' && String(vals[i][3]) !== me.sid) throw err_('forbidden');
      sh.getRange(i + 1, 3).setValue(status);
      sh.getRange(i + 1, 15, 1, 2).setValues([[Utilities.formatDate(new Date(), CFG.tz, 'yyyy-MM-dd HH:mm'), safe_(me.label)]]);
      CacheService.getScriptCache().remove(CFG.cacheKey);
      _memo = {};
      return { ok: true, id: id, status: status };
    }
  } finally {
    lock.releaseLock();
  }
  throw err_('not_found');
}

/* ───────────── Администратор ───────────── */

function team_() {
  const now = mskNow_();
  const weekStart = monday_(now.date);
  const next = addDays_(weekStart, 7);
  const slots = slotRows_();
  const books = bookRows_().filter(r => ACTIVE.indexOf(r.status) >= 0 && r.d >= now.date);
  return {
    ok: true,
    weekStart: weekStart,
    team: specs_().map(s => ({
      id: s.id, name: s.name, active: s.active, dur: s.dur,
      hasLink: !!s.hash, linkIssued: s.issued,
      thisWeek: slots.filter(x => x.sid === s.id && x.d >= weekStart && x.d < next).length,
      nextWeek: slots.filter(x => x.sid === s.id && x.d >= next && x.d < addDays_(next, 7)).length,
      upcoming: books.filter(x => x.sid === s.id).length
    }))
  };
}

function newLink_(b) {
  const sid = String(b.sid || '');
  const sh = sheet_(SH.spec);
  const vals = sh.getDataRange().getValues();
  for (let i = 1; i < vals.length; i++) {
    if (String(vals[i][0]) !== sid) continue;
    const t = newToken_();
    sh.getRange(i + 1, 5, 1, 2).setValues([[sha_(t), Utilities.formatDate(new Date(), CFG.tz, 'yyyy-MM-dd HH:mm')]]);
    _memo = {};
    return { ok: true, sid: sid, link: CFG.siteUrl + 'kabinet.html#k=' + t };
  }
  throw err_('not_found');
}

function setActive_(b) {
  const sid = String(b.sid || '');
  const sh = sheet_(SH.spec);
  const vals = sh.getDataRange().getValues();
  for (let i = 1; i < vals.length; i++) {
    if (String(vals[i][0]) !== sid) continue;
    sh.getRange(i + 1, 3).setNumberFormat('@').setValue(b.active ? 'TRUE' : 'FALSE');
    CacheService.getScriptCache().remove(CFG.cacheKey);
    _memo = {};
    return { ok: true };
  }
  throw err_('not_found');
}

function settingsInfo_() {
  const p = PropertiesService.getScriptProperties();
  const set = settings_();
  let chats = [];
  try { chats = JSON.parse(p.getProperty('TG_CHATS') || '[]'); } catch (x) { chats = []; }
  return {
    ok: true,
    notifyEmail: p.getProperty('NOTIFY_EMAIL') || '',
    horizonDays: set.horizon, minLeadMinutes: set.lead,
    tgBot: p.getProperty('TG_BOT') || '', hasTgToken: !!p.getProperty('TG_TOKEN'),
    tgChats: chats.map(c => c.name),
    sheetUrl: SpreadsheetApp.openById(p.getProperty('SHEET_ID')).getUrl()
  };
}

function saveSettings_(b) {
  const p = PropertiesService.getScriptProperties();
  if (typeof b.notifyEmail === 'string') {
    const list = b.notifyEmail.split(/[,;\s]+/).filter(Boolean);
    if (list.some(x => !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(x))) throw err_('email');
    p.setProperty('NOTIFY_EMAIL', list.join(','));
  }
  if (b.horizonDays) p.setProperty('HORIZON_DAYS', String(Math.max(7, Math.min(90, parseInt(b.horizonDays, 10) || 28))));
  if (b.minLeadMinutes !== undefined && b.minLeadMinutes !== null && b.minLeadMinutes !== '') {
    p.setProperty('MIN_LEAD_MIN', String(Math.max(0, Math.min(2880, parseInt(b.minLeadMinutes, 10) || 0))));
  }
  if (typeof b.tgToken === 'string' && b.tgToken.trim()) {
    const tok = b.tgToken.trim();
    if (!/^\d+:[\w-]{30,}$/.test(tok)) throw err_('tg_token');
    const r = tg_('getMe', {}, tok);
    if (!r || !r.ok) throw err_('tg_token');
    p.setProperty('TG_TOKEN', tok);
    p.setProperty('TG_BOT', r.result.username);
    try { tg_('deleteWebhook', {}); } catch (x) {}
  }
  CacheService.getScriptCache().remove(CFG.cacheKey);
  return settingsInfo_();
}

function tgConnect_() {
  const p = PropertiesService.getScriptProperties();
  if (!p.getProperty('TG_TOKEN')) throw err_('tg_token');
  const code = Utilities.getUuid().replace(/-/g, '').slice(0, 10);
  p.setProperty('TG_CODE', code);
  return { ok: true, link: 'https://t.me/' + p.getProperty('TG_BOT') + '?start=' + code };
}

function tgCheck_() {
  const p = PropertiesService.getScriptProperties();
  const code = p.getProperty('TG_CODE');
  const r = tg_('getUpdates', { offset: parseInt(p.getProperty('TG_OFFSET') || '0', 10), timeout: 0 });
  let chats = [];
  try { chats = JSON.parse(p.getProperty('TG_CHATS') || '[]'); } catch (x) { chats = []; }
  let added = 0;
  if (r && r.ok) {
    r.result.forEach(u => {
      p.setProperty('TG_OFFSET', String(u.update_id + 1));
      const m = u.message;
      if (!m || !m.text || !code || m.text.trim() !== '/start ' + code) return;
      if (chats.some(c => c.id === m.chat.id)) return;
      const who = [m.chat.first_name, m.chat.last_name].filter(Boolean).join(' ') || m.chat.title || ('@' + (m.chat.username || m.chat.id));
      chats.push({ id: m.chat.id, name: who });
      added++;
      tg_('sendMessage', { chat_id: m.chat.id, text: 'Готово! Сюда будут приходить заявки с сайта «Рыжий кот». 🐾' });
    });
  }
  p.setProperty('TG_CHATS', JSON.stringify(chats));
  return { ok: true, added: added, tgChats: chats.map(c => c.name) };
}

function tgForget_() {
  PropertiesService.getScriptProperties().setProperty('TG_CHATS', '[]');
  return settingsInfo_();
}

function tgTest_() {
  const sent = sendTg_('Проверка: уведомления о заявках с сайта «Рыжий кот» работают. 🐾', null);
  return { ok: true, sent: sent };
}

/* ───────────── Уведомления ───────────── */

function notify_(bk, sp) {
  const when = bk.d ? humanDate_(bk.d) + ', ' + bk.t : 'время не выбрано';
  const lines = [
    '🐾 <b>Новая заявка</b> · ' + esc_(bk.id),
    '<b>Специалист:</b> ' + esc_(sp.name),
    '<b>Когда:</b> ' + esc_(when) + (bk.d ? ' (' + bk.dur + ' мин, по Москве)' : ''),
    bk.format ? '<b>Формат:</b> ' + esc_(bk.format) : '',
    bk.service ? '<b>Услуга:</b> ' + esc_(bk.service) + (bk.price ? ', ' + bk.price + ' ₽' : '') : '',
    '<b>Клиент:</b> ' + esc_(bk.name),
    '<b>Телефон:</b> ' + esc_(bk.phone),
    bk.comment ? '<b>Комментарий:</b> ' + esc_(bk.comment) : '',
    '<i>Источник: ' + esc_(bk.source) + '. Подтвердите или отмените в кабинете.</i>'
  ].filter(Boolean);
  sendTg_(lines.join('\n'), { inline_keyboard: [[{ text: 'Открыть кабинет', url: CFG.siteUrl + 'kabinet.html' }]] });
  const to = PropertiesService.getScriptProperties().getProperty('NOTIFY_EMAIL');
  if (to) {
    const html = '<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.5;color:#1F3A2A">' +
      lines.map(l => '<p style="margin:0 0 6px">' + l.replace(/\n/g, '<br>') + '</p>').join('') +
      '<p style="margin:16px 0 0"><a href="' + CFG.siteUrl + 'kabinet.html" style="color:#1F3A2A">Открыть кабинет</a></p></div>';
    MailApp.sendEmail({ to: to, subject: 'Заявка: ' + sp.name + ', ' + when, htmlBody: html, name: 'Рыжий кот · сайт' });
  }
}

function sendTg_(text, markup) {
  const p = PropertiesService.getScriptProperties();
  if (!p.getProperty('TG_TOKEN')) return 0;
  let chats = [];
  try { chats = JSON.parse(p.getProperty('TG_CHATS') || '[]'); } catch (x) { chats = []; }
  let sent = 0;
  chats.forEach(c => {
    const body = { chat_id: c.id, text: text, parse_mode: 'HTML', disable_web_page_preview: true };
    if (markup) body.reply_markup = markup;
    const r = tg_('sendMessage', body);
    if (r && r.ok) sent++;
  });
  return sent;
}

function tg_(method, body, token) {
  token = token || PropertiesService.getScriptProperties().getProperty('TG_TOKEN');
  if (!token) return null;
  const res = UrlFetchApp.fetch('https://api.telegram.org/bot' + token + '/' + method, {
    method: 'post', contentType: 'application/json', payload: JSON.stringify(body || {}), muteHttpExceptions: true
  });
  try { return JSON.parse(res.getContentText()); } catch (x) { return null; }
}

/* ───────────── Данные ───────────── */

let _memo = {};

function sheet_(name) {
  if (!_memo.ss) _memo.ss = SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('SHEET_ID'));
  return _memo.ss.getSheetByName(name);
}

function values_(name) {
  const key = 'v_' + name;
  if (!_memo[key]) {
    const sh = sheet_(name);
    const last = sh.getLastRow();
    _memo[key] = last > 1 ? sh.getRange(2, 1, last - 1, HEAD[name === SH.spec ? 'spec' : name === SH.slots ? 'slots' : 'book'].length).getDisplayValues() : [];
  }
  return _memo[key];
}

function specs_() {
  return values_(SH.spec).filter(r => r[0]).map(r => ({
    id: String(r[0]).trim(), name: String(r[1]), active: ['FALSE', 'ЛОЖЬ', '0', 'НЕТ'].indexOf(String(r[2]).trim().toUpperCase()) < 0,
    dur: parseInt(r[3], 10) || 60, hash: String(r[4] || ''), issued: String(r[5] || '')
  }));
}

function slotRows_() {
  return values_(SH.slots).filter(r => r[0] && r[1] && r[2]).map(r => ({
    sid: String(r[0]), d: String(r[1]), t: normTime_(r[2]), f: FORMATS.indexOf(String(r[3])) >= 0 ? String(r[3]) : 'both', stamp: String(r[4] || '')
  }));
}

function bookRows_() { return values_(SH.book).filter(r => r[0]).map(rowToBook_); }

function rowToBook_(r) {
  return {
    id: String(r[0]), created: String(r[1]), status: String(r[2]), sid: String(r[3]), d: String(r[4]), t: normTime_(r[5]),
    dur: parseInt(r[6], 10) || 60, service: String(r[7]), format: String(r[8]), price: String(r[9]),
    name: unsafe_(r[10]), phone: unsafe_(r[11]), comment: unsafe_(r[12]), source: String(r[13]), changed: String(r[14]), by: String(r[15])
  };
}

function publicBook_(r) {
  return { id: r.id, created: r.created, status: r.status, sid: r.sid, d: r.d, t: r.t, dur: r.dur, service: r.service, format: r.format, price: r.price, name: r.name, phone: r.phone, comment: r.comment, source: r.source };
}

function settings_() {
  const p = PropertiesService.getScriptProperties();
  return { horizon: parseInt(p.getProperty('HORIZON_DAYS') || '28', 10), lead: parseInt(p.getProperty('MIN_LEAD_MIN') || '180', 10) };
}

/** Пишет строки как текст (иначе таблица превратит 2026-12-14 и 10:00 в даты) и добавляет строки, если не хватает. */
function writeRows_(sh, startRow, rows, width) {
  if (!rows.length) return;
  const need = startRow + rows.length - 1;
  if (need > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), need - sh.getMaxRows() + 200);
  const rg = sh.getRange(startRow, 1, rows.length, width);
  rg.setNumberFormat('@');
  rg.setValues(rows.map(r => r.map(safe_)));
}

/* ───────────── Мелочи ───────────── */

function mskNow_() {
  const d = new Date();
  return { date: Utilities.formatDate(d, CFG.tz, 'yyyy-MM-dd'), min: parseInt(Utilities.formatDate(d, CFG.tz, 'H'), 10) * 60 + parseInt(Utilities.formatDate(d, CFG.tz, 'm'), 10) };
}
function utc_(s) { const p = s.split('-').map(Number); return new Date(Date.UTC(p[0], p[1] - 1, p[2])); }
function addDays_(s, n) { const d = utc_(s); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
function monday_(s) { const d = utc_(s); const wd = (d.getUTCDay() + 6) % 7; return addDays_(s, -wd); }
function toMin_(t) { const p = String(t).split(':').map(Number); return p[0] * 60 + (p[1] || 0); }
function normTime_(t) { const m = String(t || '').match(/^(\d{1,2}):(\d{2})/); return m ? ('0' + m[1]).slice(-2) + ':' + m[2] : ''; }
function humanDate_(s) {
  const wd = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];
  const mo = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
  const d = utc_(s);
  return wd[d.getUTCDay()] + ', ' + d.getUTCDate() + ' ' + mo[d.getUTCMonth()];
}
function clean_(v, max) { return String(v || '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, max); }
// Защита от формул в таблице: текст, начинающийся с = + - @, хранится с апострофом
function safe_(v) { v = String(v === undefined || v === null ? '' : v); return /^[=+\-@\t\r]/.test(v) ? "'" + v : v; }
function unsafe_(v) { v = String(v || ''); return v.charAt(0) === "'" ? v.slice(1) : v; }
function esc_(s) { return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
function newToken_() { return (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ''); }
function sha_(s) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8)
    .map(b => ('0' + (b & 255).toString(16)).slice(-2)).join('');
}
function err_(code) { const e = new Error(code); e.code = code; return e; }
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function text_(s) { return ContentService.createTextOutput(s).setMimeType(ContentService.MimeType.TEXT); }
