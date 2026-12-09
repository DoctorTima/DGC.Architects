/* ================= ядро прототипа: состояние, бренд, демо-данные, модель дома, смета ================= */
var $ = function (s, r) { return (r || document).querySelector(s); };
var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function fx(v, d) { d = d == null ? 1 : d; return (Math.round(v * Math.pow(10, d)) / Math.pow(10, d)).toFixed(d).replace('.', ','); }
function n0(v) { return String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); }
function rub(v) { return n0(v) + ' ₽'; }
function mln(v) { return fx(v / 1e6, 2) + ' млн ₽'; }
function pad3(n) { return String(n).padStart(3, '0'); }
function iso(d) { d = d || new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function ru(isoS) { var p = String(isoS).split('-'); return p[2] + '.' + p[1] + '.' + p[0]; }
function nowT() { var d = new Date(); return iso(d) + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }
function clone(o) { return JSON.parse(JSON.stringify(o)); }
var TODAY = iso();

/* ---------- бренд бригады (white-label) ---------- */
var PRESETS = [
  { name: 'Ковалёв и сыновья', prefix: 'КВ', color: '#1E6B52', font: 'Onest', shape: 'house', phone: '+7 900 000-00-00', city: 'Подмосковье, Калужская обл.', tagline: 'Одноэтажные дома под ключ без субподряда' },
  { name: 'Тёплый контур', prefix: 'ТК', color: '#8C2F4B', font: 'Unbounded', shape: 'circle', phone: '+7 900 000-00-01', city: 'Тверская обл.', tagline: 'Каркасные и газобетонные дома для жизни круглый год.' },
  { name: 'Северный брус', prefix: 'СБ', color: '#2F4A73', font: 'Lora', shape: 'shield', phone: '+7 900 000-00-02', city: 'Ярославская обл.', tagline: 'Дома из бруса и газобетона. Фото каждого этапа у вас в телефоне.' }
];
var FONTS = [['Onest', 'Современный'], ['Unbounded', 'Смелый'], ['Lora', 'Классический']];
var SWATCHES = ['#1E6B52', '#8C2F4B', '#2F4A73', '#B0611A', '#4B3F8F', '#13151B'];

function hex2rgb(h) { h = h.replace('#', ''); if (h.length === 3) h = h.split('').map(function (c) { return c + c; }).join(''); var n = parseInt(h, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
function rgb2hex(a) { return '#' + a.map(function (v) { return Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0'); }).join(''); }
function mix(a, b, t) { var x = hex2rgb(a), y = hex2rgb(b); return rgb2hex([0, 1, 2].map(function (i) { return x[i] + (y[i] - x[i]) * t; })); }
function lum(h) { var c = hex2rgb(h).map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; }
function initials(name) { var w = String(name || '').replace(/[«»"]/g, '').trim().split(/\s+/).filter(function (x) { return x.length > 1 || /[A-ZА-ЯЁ]/.test(x); }); var s = (w[0] || '?')[0] + (w[1] ? w[1][0] : (w[0] && w[0][1]) || ''); return s.toUpperCase(); }

/* логотип-знак бригады: генерируется из имени и цвета (или загруженный файл) */
function logoSVG(br, size) {
  size = size || 64;
  if (br.logoUpload) return '<img src="' + esc(br.logoUpload) + '" alt="' + esc(br.name) + '" style="width:100%;height:100%;object-fit:contain;background:#fff">';
  var c = br.color, ink = lum(c) > 0.45 ? '#13151B' : '#fff', t = esc(br.prefix && br.prefix.length <= 3 ? br.prefix : initials(br.name)), fs = t.length > 2 ? 22 : 27;
  var shape = {
    house: '<path d="M32 5 L59 26 V59 H5 V26 Z" fill="' + c + '"/><path d="M32 5 L59 26" stroke="' + mix(c, '#000', .25) + '" stroke-width="3"/>',
    circle: '<circle cx="32" cy="32" r="28" fill="' + c + '"/><circle cx="32" cy="32" r="23" fill="none" stroke="' + ink + '" stroke-opacity=".35" stroke-width="1.5"/>',
    shield: '<path d="M8 8 H56 V34 C56 48 44 56 32 60 C20 56 8 48 8 34 Z" fill="' + c + '"/>',
    square: '<rect x="5" y="5" width="54" height="54" rx="13" fill="' + c + '"/>'
  }[br.shape || 'house'];
  var ty = br.shape === 'house' ? 47 : br.shape === 'shield' ? 40 : 41;
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="' + size + '" height="' + size + '" role="img" aria-label="' + esc(br.name) + '"><rect width="64" height="64" fill="#fff"/>' + shape + '<text x="32" y="' + ty + '" text-anchor="middle" font-family="' + (br.font || 'Onest') + ', Onest, sans-serif" font-weight="700" font-size="' + fs + '" fill="' + ink + '">' + t + '</text></svg>';
}
/* знак платформы «Отвес»: гирька отвеса на нити — она же перевёрнутый дом */
function otvesMark(sz, col) { col = col || '#2346D3'; return '<svg viewBox="0 0 32 32" width="' + (sz || 24) + '" height="' + (sz || 24) + '" aria-hidden="true"><line x1="16" y1="1" x2="16" y2="10" stroke="' + col + '" stroke-width="2.2" stroke-linecap="round"/><path d="M7 10 H25 V19 L16 30 L7 19 Z" fill="' + col + '"/><path d="M7 19 H25" stroke="#C8A13A" stroke-width="2"/></svg>'; }

var S = {
  brand: Object.assign({ logoUpload: null, powered: true }, PRESETS[0]),
  role: 'brand', projects: [], seq: 17, sel: {}, site: { last: null, cfg: {} }, notes: [], unread: 0
};
function code(p) { return S.brand.prefix + '-27-' + pad3(p.num); }
function fileName(p, kind, v, date) { return code(p) + '_' + kind + '_v' + v + '_' + date + '.pdf'; }

function applyBrand() {
  var b = S.brand, r = document.documentElement.style, c = b.color;
  r.setProperty('--b', c); r.setProperty('--b-ink', lum(c) > 0.45 ? '#13151B' : '#fff');
  r.setProperty('--b-soft', mix(c, '#fff', .88)); r.setProperty('--b-deep', mix(c, '#000', .28)); r.setProperty('--hf', "'" + b.font + "'");
  window.OT_ACC = c;
  window.OT_BRAND = { name: b.name, phone: b.phone, prefix: b.prefix, logoPng: window.OT_BRAND && window.OT_BRAND._key === b.name + c + b.shape + b.prefix + (b.logoUpload ? b.logoUpload.length : 0) ? window.OT_BRAND.logoPng : null };
  logoPng(b).then(function (png) { window.OT_BRAND.logoPng = png; window.OT_BRAND._key = b.name + c + b.shape + b.prefix + (b.logoUpload ? b.logoUpload.length : 0); });
  var tb = $('#tbBrand'); if (tb) tb.innerHTML = '<span class="lg">' + logoSVG(b, 36) + '</span><span style="min-width:0"><b>' + esc(b.name) + '</b><small>' + esc(b.city) + '</small></span>';
  var al = $('#abLg'); if (al) al.innerHTML = logoSVG(b, 28);
}
/* PNG-версия логотипа — для листов ЭП и акта (растровые PDF) */
function logoPng(b) {
  return new Promise(function (res) {
    var src = b.logoUpload ? b.logoUpload : 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(logoSVG(b, 256));
    var im = new Image(); im.onload = function () { try { var c = document.createElement('canvas'); c.width = c.height = 256; var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 256); var k = Math.min(256 / im.width, 256 / im.height) || 1; g.drawImage(im, (256 - im.width * k) / 2, (256 - im.height * k) / 2, im.width * k, im.height * k); res(c.toDataURL('image/png')); } catch (e) { res(null); } };
    im.onerror = function () { res(null); }; im.src = src;
  });
}

/* ---------- каталог бригады: дома строит генератор движка (никаких сторонних планировок) ---------- */
var GDEF = { ceil: 2.7, wallT: 0.4, winH: 1.5, sill: 0.9, roof: 'gable', pitch: 25, overhang: 0.5, apron: 0.8, wing: 3.2, pano: false, mirX: false, mirY: false, rot: 0, terRoof: 'annex', terGable: 'open', doorTop: 'panel', doorModel: 'solid', boilerExit: 'inside', porch: 'canopy', flatEdge: 'parapet' };
var PITCH = { gable: 25, hip: 25, shed: 10, flat: 2 };
var CAT = [
  { id: 'olha', name: 'Ольха', q: { area: 75, beds: 1, office: true }, v: { strategy: 'end', shape: 'line' }, best: 'Пара или один человек; спальня и кабинет' },
  { id: 'klen', name: 'Клён', q: { area: 90, beds: 2, terrace: true }, v: { strategy: 'end', shape: 'line' }, best: 'Пара с ребёнком; две спальни и терраса' },
  { id: 'lipa', name: 'Липа', q: { area: 130, beds: 3, kids: 2, master: true, laundry: true, terrace: true }, v: { strategy: 'end', shape: 'line' }, best: 'Семья с двумя детьми; мастер-спальня со своим санузлом' },
  { id: 'ryabina', name: 'Рябина', q: { area: 135, beds: 3, master: true, office: true, laundry: true, terrace: true }, v: { strategy: 'end', shape: 'L' }, best: 'Семья, работа из дома; Г-образный дом, терраса в углу' },
  { id: 'yasen', name: 'Ясень', q: { area: 150, beds: 4, kids: 3, laundry: true, terrace: true }, v: { strategy: 'split', shape: 'line' }, best: 'Семья с тремя детьми; спальни разнесены' },
  { id: 'kedr', name: 'Кедр', q: { area: 165, beds: 4, master: true, office: true, laundry: true, dressing: true, storage: true, terrace: true }, v: { strategy: 'end', shape: 'U' }, best: 'Большая семья; П-образный дом с двориком' }
];
var CATBY = {}; CAT.forEach(function (c) { CATBY[c.id] = c; });
function resolveQ(q) {
  var beds = q.beds || (q.kids != null ? q.kids + 1 : 2);
  return { floors: 1, area: q.area || null, beds: beds, kids: q.kids, master: !!q.master, office: !!q.office, laundry: !!q.laundry, baths: q.baths, dressing: !!q.dressing, storage: !!q.storage, terrace: !!q.terrace, terraceSide: q.terraceSide || 'east', terraceCovered: q.terraceCovered !== false, lkScale: q.lkScale || 1, lkAdd: q.lkAdd || 0 };
}
var MEMO = new Map();
/* снимок дома: q (пожелания), geom, вариант, правки ed → модель OTGen */
function modelOf(sn) {
  var k = JSON.stringify(sn); if (MEMO.has(k)) return MEMO.get(k);
  var m = window.OTGen.generate(resolveQ(sn.q), Object.assign({}, GDEF, sn.geom || {}), { key: sn.key || 'W', strategy: sn.strategy || 'end', deep: !!sn.deep, shape: sn.shape || 'line' });
  if (sn.ed && window.OTGen.applyEdits) m = window.OTGen.applyEdits(m, sn.ed);
  if (MEMO.size > 120) MEMO.clear(); MEMO.set(k, m); return m;
}
function snapOfCat(c) { return { q: clone(c.q), geom: {}, strategy: c.v.strategy, shape: c.v.shape, deep: !!c.v.deep, ed: { ops: {}, add: [] } }; }
CAT.forEach(function (c) { c.snap = snapOfCat(c); Object.defineProperty(c, 'm', { get: function () { return modelOf(c.snap); } }); });
function catTitle(c) { return c.name + ' ' + Math.round(c.m.areas.total) + (c.v.shape === 'L' ? ' Г' : c.v.shape === 'U' ? ' П' : ''); }
function planSvg(m, o) { return window.OTPlan2D.svg(m, o || {}); }

/* отделка: готовые сочетания (палитра движка) → цвета для 3D и листов ЭП */
var FIN_PRESETS = [
  { id: 'light', name: 'Светлый фасад', facade: 'ivory', roof: 'graphite', frames: 'anthracite', deck: 'larch' },
  { id: 'sand', name: 'Песок и дерево', facade: 'sand', roof: 'brown', frames: 'bronze', deck: 'thermo' },
  { id: 'brick', name: 'Белый кирпич', facade: 'b-napoli', roof: 'anthracite', frames: 'anthracite', deck: 'wpc-graphite' },
  { id: 'dark', name: 'Графит', facade: 'dark', roof: 'black', frames: 'white', deck: 'wpc-grey' },
  { id: 'stone', name: 'Камень', facade: 's-sandstone', roof: 'greybrown', frames: 'walnut', deck: 'larch' },
  { id: 'red', name: 'Клинкер', facade: 'b-praga', roof: 'graphite', frames: 'white', deck: 'tile-sand' }
];
function palBy(g, id) { var P = window.OTFinish.PAL[g]; return P.filter(function (x) { return x.id === id; })[0] || P[0]; }
function fin3d(f) {
  f = f || FIN_PRESETS[0]; var fa = palBy('facade', f.facade), ro = palBy('roof', f.roof), fr = palBy('frames', f.frames), de = palBy('deck', f.deck);
  return { facade: { color: fa.color, kind: fa.kind }, roofCover: 'seam', roofColor: ro.color, frames: fr.color, door: '#3A3B3D', lining: '#B08458', plinth: '#8E8A83', deck: { color: de.color, kind: de.kind }, apron: { type: 'paver', color: '#9A968E' }, flatCover: { id: 'membrane', color: '#4B4C4E' } };
}

/* ---------- смета: формула по модели и прайсу бригады (не ИИ) ---------- */
var PRICE = { found: 7800, wallExt: 6500, wallInt: 2600, roof: 5200, win: 22000, doorExt: 65000, doorInt: 18000, terrace: 16000, terraceOpen: 9000, porch: 30000, eng: 9500, fin: 15000, brick: 2400, stone: 3600, pano: 1.25, costK: 0.79 };
function qty(m) {
  var ol = m.outline || [[0, 0], [m.W, 0], [m.W, m.D], [0, m.D]], per = 0;
  for (var i = 0; i < ol.length; i++) { var a = ol[i], b = ol[(i + 1) % ol.length]; per += Math.hypot(b[0] - a[0], b[1] - a[1]); }
  var wins = m.openings.filter(function (o) { return o.kind === 'win' || o.kind === 'terrace'; }), winA = wins.reduce(function (s, o) { return s + o.w * (o.head - o.sill); }, 0);
  var dExt = m.openings.filter(function (o) { return o.kind === 'extdoor'; }).length, dInt = m.openings.filter(function (o) { return o.kind === 'door'; }).length;
  var intL = m.walls.filter(function (w) { return !w.ext; }).reduce(function (s, w) { return s + Math.max(w.x1 - w.x0, w.y1 - w.y0); }, 0);
  var eave = m.roof.eave, foot = m.areas.footprint, ov = m.roof.ov || 0.5;
  var roofA = m.roof.type === 'flat' ? foot * 1.05 : (foot + per * ov) / Math.cos((m.roof.pitch || 25) * Math.PI / 180);
  var extA = Math.max(0, per * eave - winA - dExt * 2.1);
  return { per: per, wins: wins, winA: winA, dExt: dExt, dInt: dInt, intL: intL, intA: intL * m.geom.ceil, extA: extA, roofA: roofA, foot: foot, area: m.areas.total, ter: m.terrace ? m.terrace.area : 0, terCov: !!(m.terrace && m.terrace.covered), eave: eave };
}
function estimate(m, f, full) {
  var Q = qty(m), fa = palBy('facade', (f || FIN_PRESETS[0]).facade), L = [];
  var fk = fa.kind === 'brick' ? PRICE.brick : fa.kind === 'stone' ? PRICE.stone : 0;
  L.push(['Фундамент: монолитная плита', fx(Q.foot, 1) + ' м²', Q.foot * PRICE.found]);
  L.push(['Наружные стены' + (fk ? ' + облицовка «' + fa.label + '»' : ''), fx(Q.extA, 1) + ' м²', Q.extA * (PRICE.wallExt + fk)]);
  L.push(['Перегородки', fx(Q.intA, 1) + ' м²', Q.intA * PRICE.wallInt]);
  L.push(['Кровля с утеплением', fx(Q.roofA, 1) + ' м²', Q.roofA * PRICE.roof]);
  L.push(['Окна' + (m.geom.pano ? ' (панорамные)' : ''), fx(Q.winA, 1) + ' м², ' + Q.wins.length + ' шт', Q.winA * PRICE.win * (m.geom.pano ? PRICE.pano : 1)]);
  L.push(['Двери: входные и межкомнатные', Q.dExt + ' + ' + Q.dInt + ' шт', Q.dExt * PRICE.doorExt + Q.dInt * PRICE.doorInt]);
  if (Q.ter) L.push(['Терраса' + (Q.terCov ? ' с навесом' : ''), fx(Q.ter, 1) + ' м²', Q.ter * (Q.terCov ? PRICE.terrace : PRICE.terraceOpen)]);
  L.push(['Крыльцо', '1 шт', PRICE.porch]);
  var box = L.reduce(function (s, l) { return s + l[2]; }, 0);
  if (full) { L.push(['Инженерные системы', fx(Q.area, 1) + ' м²', Q.area * PRICE.eng]); L.push(['Внутренняя отделка', fx(Q.area, 1) + ' м²', Q.area * PRICE.fin]); }
  var total = L.reduce(function (s, l) { return s + l[2]; }, 0);
  return { lines: L, box: box, total: total, cost: total * PRICE.costK, Q: Q };
}

/* ---------- демо-сценарий: одна вымышленная бригада, 6 проектов на разных этапах ---------- */
var STAGES = ['Заявка', 'Встреча и ЭП', 'Договор', 'Проект', 'Стройка', 'Сдача и гарантия'];
var BUILD = ['Фундамент', 'Стены', 'Кровля', 'Окна и двери', 'Инженерия', 'Отделка'];
var CHECK = { 'Фундамент': ['Геодезическая разбивка по акту пятна', 'Армирование по схеме, защитный слой', 'Опалубка и уровень', 'Фото армирования до заливки', 'Бетон по накладной, кубики отобраны'], 'Стены': ['Отсечная гидроизоляция', 'Первый ряд по уровню', 'Армирование каждого 4-го ряда', 'Перемычки над проёмами', 'Армопояс'], 'Кровля': ['Мауэрлат закреплён шпильками', 'Шаг стропил по проекту', 'Мембрана с нахлёстом 150 мм', 'Утеплитель без зазоров', 'Покрытие, примыкания, водосток'], 'Окна и двери': ['Монтажный шов по ГОСТ 30971', 'Отливы и откосы', 'Проверка открывания'], 'Инженерия': ['Разводка по схеме', 'Опрессовка', 'Акты скрытых работ'], 'Отделка': ['Стены и потолки', 'Полы', 'Сантехника и свет'] };
function bstages(done, cur) { return BUILD.map(function (n, i) { return { name: n, status: i < done ? 'accepted' : i === done && cur ? 'work' : 'plan', photos: i < done || (i === done && cur) ? [demoPhoto(n, i)] : [], act: i < done ? { date: ['2026-08-12', '2026-09-03', '2026-09-24', '2026-10-08', '2026-10-30', '2026-11-20'][i], by: 'прораб' } : null, checks: CHECK[n].map(function (x, k) { return i < done || (i === done && cur && k < 3); }) }; }); }
function demoPhoto(stage, i) { return { id: 'ph' + Math.random().toString(36).slice(2, 7), demo: true, stage: stage, hue: (i * 47) % 360, t: 'демо-фото' }; }

function mkProject(o) {
  var c = CATBY[o.cat], p = {
    num: o.num, client: o.client, source: o.source, parcel: o.parcel, cat: o.cat, snap: o.snap || clone(c.snap), fin: o.fin || clone(FIN_PRESETS[0]), stage: o.stage, status: o.status,
    docs: o.docs || [], money: o.money || {}, build: o.build || null, comms: o.comms || [], hist: o.hist || [], kr: o.kr || null, supply: o.supply || null, warranty: o.warranty || null, remark: o.remark || null, full: o.full !== false, brief: o.brief || ''
  };
  var e = estimate(modelOf(p.snap), p.fin, p.full); p.money.price = p.money.price || Math.round(e.total / 1000) * 1000; p.costK = o.costK || PRICE.costK; p.money.cost = Math.round(p.money.price * p.costK / 1000) * 1000;
  return p;
}
function seed() {
  S.projects = [
    mkProject({ num: 16, costK: 0.78, cat: 'klen', stage: 0, status: 'Новая заявка', client: { name: 'Ольга Демидова', phone: '+7 9•• •••-12-40', channel: 'MAX' }, source: { tag: 'сайт · примерка дома на участке', at: '2026-12-09 09:41' }, parcel: { addr: 'д. Сосновка, уч. 14 (вымышл.)', cad: '50:00:0000000:0000', W: 20, D: 32, road: 'улица' },
      hist: [['2026-12-09 09:41', 'Сайт', 'Заявка из интерактива «Примерь дом на участок»: дом Клён, участок 20 × 32 м, отступы в норме']] }),
    mkProject({ num: 15, costK: 0.79, cat: 'ryabina', stage: 1, status: 'ЭП отправлен', client: { name: 'Роман Лаптев', phone: '+7 9•• •••-77-03', channel: 'SMS' }, source: { tag: 'выставка · бриф на планшете', at: '2026-11-29 14:05' }, parcel: { addr: 'СНТ «Ручей», уч. 31 (вымышл.)', cad: '', W: 25, D: 40, road: 'проезд' },
      docs: [{ kind: 'ЭП', v: 1, date: '2026-12-05', status: 'Отправлено клиенту', changed: 'Первая версия по брифу с выставки', by: 'Архитектор', signed: true }],
      hist: [['2026-11-29 14:05', 'Менеджер', 'Бриф с выставки внесён в карточку'], ['2026-12-05 11:20', 'Архитектор', 'Выпущена версия ЭП v1'], ['2026-12-05 11:20', 'Система', 'Клиенту ушло SMS: «Новая версия ЭП, посмотреть»']] }),
    mkProject({ num: 14, costK: 0.77, cat: 'lipa', stage: 1, status: 'ЭП: есть замечания', client: { name: 'Анна и Илья Сафроновы', phone: '+7 9•• •••-54-18', channel: 'MAX' }, source: { tag: 'сайт · подбор дома по вопросам', at: '2026-11-12 19:22' }, parcel: { addr: 'п. Лесной, ул. Полевая, 7 (вымышл.)', cad: '', W: 24, D: 36, road: 'улица' },
      brief: 'Один этаж, около 130 м², семья с двумя детьми, три спальни, мастер-спальня со своим санузлом, постирочная, кухня-гостиная с выходом на террасу',
      remark: { v: 3, text: 'Увеличить террасу, панорамные окна в гостиной', at: '2026-11-28 21:10' },
      docs: [{ kind: 'ЭП', v: 1, date: '2026-11-18', status: 'Заменена версией 2', changed: 'Первая версия', by: 'Архитектор', signed: true }, { kind: 'ЭП', v: 2, date: '2026-11-22', status: 'Заменена версией 3', changed: 'Котельная ближе к входу', by: 'Архитектор', signed: true }, { kind: 'ЭП', v: 3, date: '2026-11-26', status: 'Есть замечания', changed: 'Постирочная рядом с санузлом, кухня-гостиная больше', by: 'Архитектор', signed: true }],
      hist: [['2026-11-12 19:22', 'Сайт', 'Заявка из подбора по вопросам: «семья с двумя детьми, около 130 м²»'], ['2026-11-15 12:00', 'Менеджер', 'Встреча в офисе, бриф в карточке'], ['2026-11-26 16:40', 'Архитектор', 'Выпущена версия ЭП v3'], ['2026-11-28 21:10', 'Клиент', 'Есть замечания к v3: «Увеличить террасу, панорамные окна в гостиной»'], ['2026-11-28 21:10', 'Система', 'Замечание стало задачей архитектора на версию 4']] }),
    mkProject({ num: 12, costK: 0.80, cat: 'yasen', stage: 3, status: 'Проект: проверка конструктива', client: { name: 'Ильдар Гарипов', phone: '+7 9•• •••-31-96', channel: 'Telegram' }, source: { tag: 'MAX · канал бригады', at: '2026-10-01 10:15' }, parcel: { addr: 'с. Покровское, уч. 5 (вымышл.)', cad: '40:00:0000000:0000', W: 30, D: 40, road: 'улица' },
      docs: [{ kind: 'ЭП', v: 2, date: '2026-10-20', status: 'Согласовано', changed: 'Спальни разнесены, терраса в сад', by: 'Архитектор', signed: true, approved: '2026-10-22' }, { kind: 'Договор', v: 1, date: '2026-11-10', status: 'Подписан', changed: 'Договор подряда и график платежей', by: 'Менеджер', signed: true }],
      money: { paid: 1450000, schedule: [['Аванс', 0.25, '2026-11-12', true], ['После фундамента', 0.25, '2027-04-20', false], ['После кровли', 0.3, '2027-06-15', false], ['Сдача', 0.2, '2027-08-30', false]] },
      kr: { status: 'На проверке', since: '2026-12-03' },
      hist: [['2026-10-22 18:02', 'Клиент', 'Согласовал ЭП v2'], ['2026-11-10 15:30', 'Менеджер', 'Договор подписан, аванс получен'], ['2026-12-03 10:00', 'Система', 'Задача конструктору: проверка конструктива']] }),
    mkProject({ num: 11, costK: 0.84, cat: 'olha', stage: 4, status: 'Стройка: этап «Кровля»', client: { name: 'Татьяна Мещерякова', phone: '+7 9•• •••-08-62', channel: 'SMS' }, source: { tag: 'рекомендация клиента', at: '2026-06-02 09:00' }, parcel: { addr: 'д. Липки, уч. 22 (вымышл.)', cad: '', W: 18, D: 30, road: 'улица' },
      docs: [{ kind: 'ЭП', v: 2, date: '2026-06-20', status: 'Согласовано', changed: 'Кабинет у входа', by: 'Архитектор', signed: true, approved: '2026-06-21' }, { kind: 'Договор', v: 1, date: '2026-07-01', status: 'Подписан', changed: 'Договор подряда', by: 'Менеджер', signed: true }, { kind: 'Акт-пятна', v: 1, date: '2026-07-28', status: 'Подписан', changed: 'Вынос осей на участке', by: 'Прораб', signed: true }],
      money: { paid: 2960000, schedule: [['Аванс', 0.3, '2026-07-02', true], ['После фундамента', 0.25, '2026-08-15', true], ['После кровли', 0.25, '2026-12-20', false], ['Сдача', 0.2, '2027-03-01', false]] },
      build: bstages(2, true), full: true,
      hist: [['2026-09-03 17:20', 'Прораб', 'Этап «Стены» закрыт: 6 фото, акт'], ['2026-09-04 09:12', 'Клиент', 'Принял этап «Стены»'], ['2026-12-08 18:05', 'Прораб', 'Кровля: мембрана и утеплитель уложены']] }),
    mkProject({ num: 9, costK: 0.81, cat: 'kedr', stage: 5, status: 'Гарантия', client: { name: 'Андрей Орлов', phone: '+7 9•• •••-45-11', channel: 'MAX' }, source: { tag: 'сайт · конфигуратор отделки', at: '2025-11-20 13:40' }, parcel: { addr: 'пос. Дубки, ул. Лесная, 3 (вымышл.)', cad: '', W: 30, D: 45, road: 'улица' },
      docs: [{ kind: 'ЭП', v: 4, date: '2026-01-15', status: 'Согласовано', changed: 'Гардеробная у мастер-спальни', by: 'Архитектор', signed: true, approved: '2026-01-16' }, { kind: 'Договор', v: 1, date: '2026-01-28', status: 'Подписан', changed: 'Договор подряда', by: 'Менеджер', signed: true }, { kind: 'Акт-приёмки', v: 1, date: '2026-10-02', status: 'Подписан', changed: 'Дом сдан', by: 'Прораб', signed: true }, { kind: 'Гарантийный-паспорт', v: 1, date: '2026-10-02', status: 'Выдан', changed: 'Гарантия 5 лет на конструктив', by: 'Менеджер', signed: true }],
      money: { paid: 1, schedule: [['Аванс', 0.3, '2026-02-01', true], ['Фундамент', 0.25, '2026-04-20', true], ['Кровля', 0.25, '2026-07-01', true], ['Сдача', 0.2, '2026-10-02', true]] },
      build: bstages(6, false), warranty: { until: '2031-10-02', claims: [{ at: '2026-12-01', text: 'Подтекает отлив над окном в кабинете', status: 'В работе', due: '2026-12-12' }] },
      hist: [['2026-10-02 15:00', 'Прораб', 'Дом сдан, акт приёмки подписан'], ['2026-12-01 09:30', 'Клиент', 'Гарантийная заявка: «Подтекает отлив над окном в кабинете»']] })
  ];
  /* оплаты и график для остальных */
  S.projects.forEach(function (p) { if (p.money.paid === 1) p.money.paid = p.money.price; });
  /* задача для 014 — замечание клиента */
  S.sel = { proj: 14, arch: 14, kr: 12, sup: 12, pro: 11, sp: 12, cli: 14 };
}
function P(num) { return S.projects.filter(function (p) { return p.num === num; })[0]; }
function lastDoc(p, kind) { var d = p.docs.filter(function (x) { return x.kind === kind; }); return d[d.length - 1] || null; }
function addHist(p, who, text) { p.hist.push([nowT(), who, text]); }

/* ---------- уведомления (в прототипе — только в память; в продукте SMS и MAX, Telegram дополнительно) ---------- */
function notify(p, text, link) {
  var ch = p.client.channel === 'Telegram' ? 'Telegram (доп.)' : p.client.channel;
  S.notes.unshift({ t: nowT(), num: p.num, text: text, ch: ch }); S.unread++;
  addHist(p, 'Система', 'Клиенту ушло ' + ch + ': «' + text + '» (демо, никуда не отправлено)');
  toast('<div class="ch">' + esc(ch) + ' → ' + esc(p.client.name) + ' · демо-уведомление</div><div>' + esc(text) + '</div>', link ? [['Открыть страницу клиента', function () { S.sel.cli = p.num; go('client'); }]] : null);
}
function toast(html, actions) {
  var box = $('#toasts'), el = document.createElement('div'); el.className = 'toast'; el.innerHTML = html;
  if (actions) { var r = document.createElement('div'); r.className = 'row'; actions.forEach(function (a) { var b = document.createElement('button'); b.className = 'btn sm'; b.textContent = a[0]; b.onclick = function () { el.remove(); a[1](); }; r.appendChild(b); }); el.appendChild(r); }
  box.appendChild(el); setTimeout(function () { if (el.parentNode) el.remove(); }, actions ? 9000 : 4500);
}
function modal(html, onMount) {
  var m = document.createElement('div'); m.className = 'modal'; m.innerHTML = '<div class="box" role="dialog" aria-modal="true"><button class="btn gh sm x" data-x>Закрыть</button>' + html + '</div>';
  m.addEventListener('click', function (e) { if (e.target === m || e.target.hasAttribute('data-x')) { close3d('modal'); m.remove(); } });
  document.body.appendChild(m); if (onMount) onMount(m.firstChild); return m;
}

/* ---------- скачивание: через возможность страницы «downloads»; в окне без неё — честное сообщение ---------- */
var DL = null, DLp = null;
function dlNs() {
  if (DL) return Promise.resolve(DL);
  if (!DLp) { try { DLp = (window.claude && window.claude.use) ? window.claude.use('downloads').then(function (d) { DL = d; return d; }, function () { DLp = null; return null; }) : null; } catch (e) { DLp = null; } }
  return DLp || Promise.resolve(null);
}
setTimeout(dlNs, 0);
/* .dxf нет в списке разрешённых расширений — кладём чертёж в .zip (без сжатия) */
var CRC = (function () { var t = [], c, n, k; for (n = 0; n < 256; n++) { c = n; for (k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function zipOne(name, text) {
  var enc = new TextEncoder(), data = enc.encode(text), fn = enc.encode(name), crc = 0xFFFFFFFF, i;
  for (i = 0; i < data.length; i++) crc = CRC[(crc ^ data[i]) & 255] ^ (crc >>> 8);
  crc = (crc ^ 0xFFFFFFFF) >>> 0;
  var d = new Date(), dt = ((d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1)) & 0xFFFF, dd = (((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate()) & 0xFFFF;
  var lh = new DataView(new ArrayBuffer(30)); [[0, 0x04034b50, 4], [4, 20, 2], [6, 0x0800, 2], [8, 0, 2], [10, dt, 2], [12, dd, 2], [14, crc, 4], [18, data.length, 4], [22, data.length, 4], [26, fn.length, 2], [28, 0, 2]].forEach(function (f) { f[2] === 4 ? lh.setUint32(f[0], f[1], true) : lh.setUint16(f[0], f[1], true); });
  var ch = new DataView(new ArrayBuffer(46)); [[0, 0x02014b50, 4], [4, 20, 2], [6, 20, 2], [8, 0x0800, 2], [10, 0, 2], [12, dt, 2], [14, dd, 2], [16, crc, 4], [20, data.length, 4], [24, data.length, 4], [28, fn.length, 2], [30, 0, 2], [32, 0, 2], [34, 0, 2], [36, 0, 2], [38, 0, 4], [42, 0, 4]].forEach(function (f) { f[2] === 4 ? ch.setUint32(f[0], f[1], true) : ch.setUint16(f[0], f[1], true); });
  var off = 30 + fn.length + data.length, cdl = 46 + fn.length;
  var eo = new DataView(new ArrayBuffer(22)); [[0, 0x06054b50, 4], [4, 0, 2], [6, 0, 2], [8, 1, 2], [10, 1, 2], [12, cdl, 4], [16, off, 4], [20, 0, 2]].forEach(function (f) { f[2] === 4 ? eo.setUint32(f[0], f[1], true) : eo.setUint16(f[0], f[1], true); });
  return new Blob([lh.buffer, fn, data, ch.buffer, fn, eo.buffer], { type: 'application/zip' });
}
function download(name, data, type) {
  if (/\.dxf$/i.test(name)) { data = zipOne(name, data); name = name.replace(/\.dxf$/i, '_dxf.zip'); }
  var blob = data instanceof Blob ? data : new Blob([data], { type: type || 'text/plain;charset=utf-8' });
  /* вне claude.ai (например, на GitHub Pages) скачиваем обычной ссылкой */
  if (!(window.claude && window.claude.use)) {
    try { var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.rel = 'noopener'; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 2000); toast('Файл скачан: ' + esc(name)); } catch (e) { toast('Браузер не дал скачать файл.'); }
    return Promise.resolve();
  }
  return dlNs().then(function (d) {
    if (!d || !d.save) { toast('В этом окне скачивание недоступно. Откройте прототип на его странице claude.ai, там появится запрос на сохранение файла.'); return; }
    return d.save({ filename: name, data: blob }).then(function () { toast('Файл сохранён: ' + esc(name)); }, function (e) { var c = e && e.code; toast(c === 'declined' ? 'Сохранение отменено.' : c === 'rate_limited' ? 'Уже открыт запрос на сохранение. Подтвердите его или подождите.' : c === 'host_unavailable' ? 'Это приложение не умеет сохранять файлы. Откройте прототип в браузере.' : 'Скачивание недоступно в этом окне.'); });
  });
}

/* ---------- одно 3D-окно за раз (на iPad экономим память WebGL) ---------- */
var V3 = {};
function mount3d(slot, el, m, f, roof) {
  close3d(slot);
  if (!window.OTHouse3D) { el.innerHTML = '<div class="ld">3D-модуль не загрузился</div>'; return null; }
  el.innerHTML = '<div class="ld">Загружаю 3D…</div>';
  var api = window.OTHouse3D.mount(el); api.update(m, f, true); if (roof === false) api.setRoof(false);
  var t = setInterval(function () { if (api.ready || api.error) { clearInterval(t); var l = el.querySelector('.ld'); if (l && api.ready) l.remove(); } }, 150);
  V3[slot] = api; return api;
}
function close3d(slot) { Object.keys(V3).forEach(function (k) { if (!slot || k === slot || slot === '*') { try { V3[k].dispose(); } catch (e) {} delete V3[k]; } }); }

/* ---------- роутер по ролям ---------- */
/* навигация: группы по этапам работы (закон Миллера), счётчики — что ждёт действия */
var NAV = [
  ['Продажи', [['site', 'Сайт бригады', 'site'], ['funnel', 'Проекты', 'funnel'], ['manager', 'Задачи менеджера', 'manager']]],
  ['Проект', [['arch', 'Архитектор', 'arch'], ['kr', 'Конструктор', 'kr'], ['supply', 'Снабжение', 'supply']]],
  ['Стройка', [['foreman', 'Прораб', 'foreman', 1], ['siteplan', 'Привязка на участке', 'siteplan']]],
  ['Клиент', [['client', 'Страница клиента', 'client', 1]]],
  ['Компания', [['boss', 'Руководитель', 'boss'], ['ai', 'ИИ-помощник', 'ai'], ['brand', 'Бренд и настройки', 'brand']]]
];
var ROLES = [].concat.apply([], NAV.map(function (g) { return g[1]; }));
function roleTitle(id) { var r = ROLES.filter(function (x) { return x[0] === id; })[0]; return r ? r[1] : ''; }
function navCount(id) {
  try {
    if (id === 'manager' && typeof managerTasks === 'function') return managerTasks().length;
    if (id === 'kr') return S.projects.filter(function (p) { return p.kr && p.kr.status !== 'Принято'; }).length;
    if (id === 'boss' && typeof problems === 'function') return problems().length;
    if (id === 'client') return S.projects.filter(function (p) { var d = lastDoc(p, 'ЭП'); return p.stage === 1 && d && d.status === 'Отправлено клиенту'; }).length;
  } catch (e) {}
  return 0;
}
function paintNav() {
  var box = $('#roles'); if (!box) return;
  box.innerHTML = NAV.map(function (g) { return '<div class="ng"><div class="ng-h">' + g[0] + '</div>' + g[1].map(function (r) { var n = navCount(r[0]); return '<button class="nl" data-r="' + r[0] + '" aria-current="' + (S.role === r[0] ? 'page' : 'false') + '">' + ico(r[2], 20) + '<span>' + r[1] + '</span>' + (n ? '<em class="nl-n">' + n + '</em>' : '') + '</button>'; }).join('') + '</div>'; }).join('');
}
function navOpen(v) { var a = $('#app'), b = $('#abMenu'), s = $('#scrim'); if (!a) return; a.classList.toggle('nav-on', !!v); if (b) b.setAttribute('aria-expanded', v ? 'true' : 'false'); if (s) s.hidden = !v; }
var VIEWS = {};
function go(role, keepScroll) {
  if (!VIEWS[role]) role = 'brand';
  close3d('*'); S.role = role;
  try { if (location.hash !== '#' + role) history.replaceState(null, '', '#' + role); } catch (e) {}
  var old = $('#main'), main = old.cloneNode(false); old.parentNode.replaceChild(main, old); VIEWS[role](main);
  paintNav(); navOpen(false);
  var t = $('#abT'); if (t) t.textContent = roleTitle(role);
  if (!keepScroll) window.scrollTo(0, 0);
}
function rerender() { var y = window.scrollY; go(S.role, true); window.scrollTo(0, y); }
function on(root, sel, ev, fn) { root.addEventListener(ev, function (e) { var t = e.target.closest(sel); if (t && root.contains(t)) fn(e, t); }); }
function railHtml(stage) { return '<div class="rail">' + STAGES.map(function (s, i) { return '<div class="st ' + (i < stage ? 'done' : i === stage ? 'cur' : '') + '"><b>' + (i + 1) + '</b>' + esc(s) + '</div>'; }).join('') + '</div>'; }
function projSelect(id, cur, filter) { return '<select class="in" id="' + id + '" aria-label="Проект">' + S.projects.filter(filter || function () { return true; }).map(function (p) { return '<option value="' + p.num + '"' + (p.num === cur ? ' selected' : '') + '>' + esc(code(p) + ' · ' + p.client.name + ' · ' + catTitle(CATBY[p.cat])) + '</option>'; }).join('') + '</select>'; }
