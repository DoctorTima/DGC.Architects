/* Отвес · движок · Схема привязки, версия 3 — геометрия, модель данных, отрисовка SVG. Без сетевых запросов.
   Файлы проекта совместимы с версией 2 (schemaVersion 1). */
(function () {
  'use strict';
  var INK = '#292822', ACC = '#2346D3', ERR = '#B3261E', FOREST = '#3E6B48', WATER = '#4E6E7A';
  /* Цвета сетей и объектов — по привычным для генпланов: вода — синий, канализация — коричневый,
     электричество — красный, плиты — серый бетон, бытовка (временное здание) — охра. Приглушённые, без заливок «в глаз». */
  var PW = { s: '#2D6A9F', f: '#EDF3F9' }, PS = { s: '#7A5534', f: '#F5EFE8' }, PE = { s: '#BE2D3C', f: '#FBEDEE' };
  var SLABC = { f: '#DEDDD8', s: '#7D7A72' }, CABIN = { f: '#F1E2BE', s: '#8F7130' }, ROADF = '#E6E5E1';
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var uid = function (p) { return p + Math.random().toString(36).slice(2, 9); };
  var fmt = function (v, d) { d = d == null ? 2 : d; return Number.isFinite(v) ? v.toFixed(d).replace('.', ',').replace('-', '−') : '—'; };
  function num(v) {
    if (typeof v === 'number') return Number.isFinite(v) ? v : NaN;
    var s = String(v == null ? '' : v).trim().replace(/\s/g, '').replace(',', '.').replace('−', '-');
    if (!/^-?(\d+\.?\d*|\.\d+)$/.test(s)) return NaN;
    return parseFloat(s);
  }
  var sub = function (a, b) { return { x: a.x - b.x, y: a.y - b.y }; };
  var dot = function (a, b) { return a.x * b.x + a.y * b.y; };
  var cross = function (a, b) { return a.x * b.y - a.y * b.x; };
  var len = function (a) { return Math.hypot(a.x, a.y); };
  var today = function () { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };

  /* ---------- Каталог объектов ---------- */
  var OBJ = {
    entry: { g: 'Доступ техники', n: 'Въезд', k: 'line', arrow: 1, L: 6 },
    gate: { g: 'Доступ техники', n: 'Ворота', k: 'line', L: 4, gate: 1 },
    slabs: { g: 'Доступ техники', n: 'Площадка из дорожных плит', k: 'slabs' },
    temproad: { g: 'Доступ техники', n: 'Временный проезд', k: 'rect', w: 4, h: 12 },
    well: { g: 'Вода', n: 'Скважина', k: 'pt' },
    kolodec: { g: 'Вода', n: 'Колодец', k: 'pt' },
    waterpt: { g: 'Вода', n: 'Подключение водопровода', k: 'pt' },
    septic: { g: 'Канализация', n: 'Септик', k: 'pt' },
    overflow: { g: 'Канализация', n: 'Переливной колодец', k: 'pt' },
    sewerpt: { g: 'Канализация', n: 'Подключение канализации', k: 'pt' },
    pole: { g: 'Электричество', n: 'Столб ЛЭП', k: 'pt' },
    panel: { g: 'Электричество', n: 'Электрощит', k: 'pt' },
    powerpt: { g: 'Электричество', n: 'Точка подключения', k: 'pt' },
    powerline: { g: 'Электричество', n: 'Трасса кабеля', k: 'line', L: 10 },
    ditch: { g: 'Рельеф и вода', n: 'Канава', k: 'line', L: 20, ditch: 1 },
    flow: { g: 'Рельеф и вода', n: 'Направление стока', k: 'line', arrow: 1, L: 5 },
    pond: { g: 'Рельеф и вода', n: 'Пруд / водоём', k: 'ellipse', w: 8, h: 5 },
    slope: { g: 'Рельеф и вода', n: 'Уклон', k: 'line', arrow: 1, L: 6 },
    bench: { g: 'Рельеф и вода', n: 'Высотная отметка', k: 'pt' },
    tree: { g: 'Растительность', n: 'Дерево', k: 'circle', d: 5 },
    trees: { g: 'Растительность', n: 'Группа деревьев', k: 'ellipse', w: 10, h: 6 },
    shrub: { g: 'Растительность', n: 'Кусты', k: 'ellipse', w: 3, h: 2 },
    cabin: { g: 'Существующие объекты', n: 'Бытовка', k: 'rect', w: 6, h: 2.4 },
    bath: { g: 'Существующие объекты', n: 'Баня', k: 'rect', w: 6, h: 4 },
    exhouse: { g: 'Существующие объекты', n: 'Существующий дом', k: 'rect', w: 10, h: 8 },
    neighbor: { g: 'Существующие объекты', n: 'Соседнее строение', k: 'rect', w: 8, h: 6 },
    fence: { g: 'Существующие объекты', n: 'Забор', k: 'line', L: 10, fence: 1 },
    road: { g: 'Существующие объекты', n: 'Дорога', k: 'rect', w: 30, h: 6 },
    soil: { g: 'Существующие объекты', n: 'Складирование грунта', k: 'ellipse', w: 6, h: 4 },
    terrace: { g: 'Существующие объекты', n: 'Терраса / крыльцо', k: 'rect', w: 6, h: 3 },
    point: { g: 'Универсальные', n: 'Точка', k: 'pt' },
    line: { g: 'Универсальные', n: 'Линия', k: 'line', L: 6 },
    zone: { g: 'Универсальные', n: 'Зона', k: 'rect', w: 5, h: 5 },
    arrow: { g: 'Универсальные', n: 'Стрелка', k: 'line', arrow: 1, L: 4 },
    label: { g: 'Универсальные', n: 'Подпись', k: 'text' }
  };
  var GROUPS = ['Доступ техники', 'Вода', 'Канализация', 'Электричество', 'Рельеф и вода', 'Растительность', 'Существующие объекты', 'Универсальные'];
  var STATUS = { exists: 'существует', planned: 'планируется', unknown: 'неизвестно' };
  var LETS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  var SLAB = { L: 3, W: 1.75, name: 'дорожная плита 2П30.18' };
  function lt(i) { return i < LETS.length ? LETS[i] : LETS[i % LETS.length] + Math.floor(i / LETS.length); }

  function newObj(type, x, y, x2, y2) {
    var c = OBJ[type], o = { id: uid('o'), type: type, name: c.n, status: type === 'slabs' ? 'planned' : 'exists', comment: '', x: x, y: y, rot: 0 };
    if (c.k === 'line') { o.x2 = x2 != null ? x2 : x + c.L; o.y2 = y2 != null ? y2 : y; }
    if (c.k === 'rect' || c.k === 'ellipse') { o.w = c.w; o.h = c.h; }
    if (c.k === 'circle') o.d = c.d;
    if (c.k === 'slabs') { o.rows = 2; o.cols = 2; o.sw = SLAB.L; o.sh = SLAB.W; o.gap = 0; }
    if (c.k === 'text') o.name = 'Подпись';
    return o;
  }
  function slabSize(o) { return { w: o.cols * o.sw + (o.cols - 1) * o.gap, h: o.rows * o.sh + (o.rows - 1) * o.gap }; }

  /* ---------- Документ ---------- */
  function blankDoc() {
    var t = new Date().toISOString();
    return {
      schemaVersion: 1, projectId: uid('p'), revision: 0, createdAt: t, updatedAt: t, demo: false,
      meta: { actNo: '', actDate: today(), customer: '', address: '', cadastral: '', contractNo: '', contractDate: '', projectName: '', slopeMm: '', slopeDir: '', benchType: '', benchDesc: '', benchMark: '', engineer: '', notes: '', elevMode: 'mm', tofH: '', trayH: '', pipeH: '' },
      util: { sewer: { s: '', c: '' }, water: { s: '', c: '', hatch: '', pipe: '' }, power: { s: '', c: '' }, drain: { s: '', c: '' } },
      parcel: { verts: [], closed: false, source: '', approx: true, labels: {} },
      building: null, anchors: [], objects: [], underlay: null, review: null, print: { split: false }
    };
  }
  function rectParcel(d, W, D) {
    d.parcel = { verts: [{ id: 'p1', x: 0, y: 0 }, { id: 'p2', x: W, y: 0 }, { id: 'p3', x: W, y: D }, { id: 'p4', x: 0, y: D }], closed: true, source: 'rect', approx: false, labels: {} };
  }
  function newBuilding(shape, x, y) {
    return { shape: shape, w: shape === 'L' ? 20 : 20, l: shape === 'L' ? 12 : 10, cutW: 8, cutL: 5, corner: 'tr', x: x, y: y, angle: 0, ref: 'walls', refNote: '', name: shape === 'L' ? 'Демонстрационный Г-образный дом' : 'Демонстрационный дом 20 × 10 м' };
  }
  function demoDoc(shape) {
    var d = blankDoc(); d.demo = true;
    rectParcel(d, 30, 40);
    d.parcel.labels = { 'p1>p2': 'дорога', 'p4>p1': 'соседний участок', 'p3>p4': 'соседний участок' };
    d.meta = { actNo: 'ДЕМО-001', actDate: today(), customer: 'Иванов И. И. (вымышленный)', address: 'Демонстрационный адрес, участок 1', cadastral: '', contractNo: 'ДЕМО-12', contractDate: '', projectName: shape === 'L' ? 'Демонстрационный Г-образный дом' : 'Демонстрационный дом 20 × 10 м', slopeMm: '140', slopeDir: 'стрелка «Уклон» на схеме', benchType: '', benchDesc: '', benchMark: '', engineer: 'Петров П. П. (вымышленный)', notes: 'Демонстрационный пример. Расположение объектов не является проектным решением.', elevMode: 'mm', tofH: '300' };
    d.meta.slopeMm = ''; d.meta.slopeDir = '';
    d.util = { sewer: { s: 'planned', c: 'септик на участке' }, water: { s: 'yes', c: 'скважина', hatch: '', pipe: '' }, power: { s: 'yes', c: 'столб у дороги' }, drain: { s: 'yes', c: 'придорожная канава' } };
    if (shape === 'L') {
      d.building = newBuilding('L', 15, 16); d.building.elev = { l1: 1415, l2: 1550, l3: 1470, l4: 1390, l5: 1365, l6: 1315 };
      d.anchors = [
        { id: 'a1', kind: 'perp', v: 'l1', seg: { a: 'p1', b: 'p2' }, primary: true, lo: { x: 0, y: 0 }, obs: null },
        { id: 'a2', kind: 'perp', v: 'l2', seg: { a: 'p1', b: 'p2' }, primary: true, lo: { x: 0, y: 0 }, obs: null },
        { id: 'a3', kind: 'perp', v: 'l2', seg: { a: 'p2', b: 'p3' }, primary: true, lo: { x: 0, y: 0.8 }, obs: null }
      ];
    } else {
      d.building = newBuilding('rect', 15, 15); d.building.elev = { r1: 1415, r2: 1550, r3: 1390, r4: 1315 };
      d.anchors = [
        { id: 'a1', kind: 'perp', v: 'r1', seg: { a: 'p1', b: 'p2' }, primary: true, lo: { x: 0, y: 0 }, obs: null },
        { id: 'a2', kind: 'perp', v: 'r2', seg: { a: 'p1', b: 'p2' }, primary: true, lo: { x: 0, y: 0 }, obs: null },
        { id: 'a3', kind: 'perp', v: 'r2', seg: { a: 'p2', b: 'p3' }, primary: true, lo: { x: 0, y: 0.8 }, obs: null }
      ];
    }
    var o = function (t, x, y, ex) { var r = newObj(t, x, y); for (var k in ex) r[k] = ex[k]; return r; };
    d.objects = [
      o('road', 15, -4.5, { w: 44, h: 6 }),
      o('ditch', -6, -1, { x2: 36, y2: -1, name: 'Канава придорожная' }),
      o('entry', 27.5, -3, { x2: 27.5, y2: 1.2 }),
      o('slabs', 27.5, 4.6, { rows: 3, cols: 2, sw: 2, sh: 1.75 }),
      o('well', 9, 27),
      o('septic', 3, 5, { status: 'planned' }),
      o('pole', 29, -0.3),
      o('tree', 23, 33, { d: 5 })
    ];
    return d;
  }

  /* ---------- Геометрия ---------- */
  function polyArea(p) { var s = 0; for (var i = 0; i < p.length; i++) { var a = p[i], b = p[(i + 1) % p.length]; s += a.x * b.y - b.x * a.y; } return s / 2; }
  function segs(parcel) {
    var v = parcel.verts, n = v.length, out = [], m = parcel.closed ? n : n - 1;
    for (var i = 0; i < m; i++) { var a = v[i], b = v[(i + 1) % n]; out.push({ i: i, n: i + 1, a: a, b: b, key: a.id + '>' + b.id, len: len(sub(b, a)), label: (parcel.labels || {})[a.id + '>' + b.id] || '' }); }
    return out;
  }
  function findSeg(parcel, ref) { if (!ref) return null; var s = segs(parcel); for (var i = 0; i < s.length; i++) if (s[i].a.id === ref.a && s[i].b.id === ref.b) return s[i]; return null; }
  function properX(p1, p2, p3, p4) {
    var d1 = cross(sub(p4, p3), sub(p1, p3)), d2 = cross(sub(p4, p3), sub(p2, p3)), d3 = cross(sub(p2, p1), sub(p3, p1)), d4 = cross(sub(p2, p1), sub(p4, p1));
    return ((d1 > 1e-9 && d2 < -1e-9) || (d1 < -1e-9 && d2 > 1e-9)) && ((d3 > 1e-9 && d4 < -1e-9) || (d3 < -1e-9 && d4 > 1e-9));
  }
  function selfX(pts) {
    var n = pts.length, r = [];
    for (var i = 0; i < n; i++) for (var j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue;
      var a = pts[i], b = pts[(i + 1) % n], c = pts[j], d = pts[(j + 1) % n];
      if (properX(a, b, c, d)) { var t = cross(sub(c, a), sub(d, c)) / cross(sub(b, a), sub(d, c)); r.push({ x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) }); }
    }
    return r;
  }
  function inPoly(p, pts) { var c = false; for (var i = 0, j = pts.length - 1; i < pts.length; j = i++) { var a = pts[i], b = pts[j]; if ((a.y > p.y) !== (b.y > p.y) && p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y) + a.x) c = !c; } return c; }
  function perp(P, A, B) {
    var d = sub(B, A), L2 = dot(d, d); if (L2 < 1e-9) return null;
    var t = dot(sub(P, A), d) / L2, F = { x: A.x + t * d.x, y: A.y + t * d.y };
    return { t: t, F: F, dist: len(sub(P, F)), outside: t < -1e-6 || t > 1 + 1e-6 };
  }
  function houseLocal(b) {
    var W = b.w, L = b.l, p, pre = b.shape === 'L' ? 'l' : 'r';
    if (b.shape === 'L') {
      var cw = Math.min(b.cutW, W - 0.5), cl = Math.min(b.cutL, L - 0.5);
      p = {
        tr: [[0, 0], [W, 0], [W, L - cl], [W - cw, L - cl], [W - cw, L], [0, L]],
        tl: [[0, 0], [W, 0], [W, L], [cw, L], [cw, L - cl], [0, L - cl]],
        br: [[0, 0], [W - cw, 0], [W - cw, cl], [W, cl], [W, L], [0, L]],
        bl: [[cw, 0], [W, 0], [W, L], [0, L], [0, cl], [cw, cl]]
      }[b.corner] || [];
    } else if (b.shape === 'poly') return polyLocal(b);
    else p = [[0, 0], [W, 0], [W, L], [0, L]];
    return p.map(function (q, i) { return { id: pre + (i + 1), x: q[0] - W / 2, y: q[1] - L / 2 }; });
  }
  function polyRaw(b) {
    var p = { x: 0, y: 0 }, pts = [p], h = (b.h0 || 0) * Math.PI / 180, ws = b.walls || [];
    for (var i = 0; i < ws.length; i++) { p = { x: p.x + Math.cos(h) * ws[i].len, y: p.y + Math.sin(h) * ws[i].len }; pts.push(p); h -= ws[i].turn * Math.PI / 180; }
    return pts;
  }
  function polyLocal(b) {
    var pts = polyRaw(b);
    if (pts.length > 3 && len(sub(pts[pts.length - 1], pts[0])) < 0.03) pts.pop();
    var x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    pts.forEach(function (q) { x0 = Math.min(x0, q.x); y0 = Math.min(y0, q.y); x1 = Math.max(x1, q.x); y1 = Math.max(y1, q.y); });
    var cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    return pts.map(function (q, i) { return { id: 'w' + (i + 1), x: q.x - cx, y: q.y - cy }; });
  }
  function angN(d) { while (d > 180) d -= 360; while (d <= -180) d += 360; return d; }
  function polyClosure(b) {
    var pts = polyRaw(b), n = pts.length, e = sub(pts[0], pts[n - 1]), L = len(e), ws = b.walls || [];
    var ortho = ws.slice(0, -1).every(function (w) { var r = Math.abs(w.turn) % 90; return r < 0.5 || r > 89.5; });
    if (L < 0.03) return { len: 0, ok90: true, ortho: ortho };
    var ae = Math.atan2(e.y, e.x) * 180 / Math.PI, la = sub(pts[n - 1], pts[n - 2]), fa = sub(pts[1], pts[0]);
    var ok = function (d) { var r = Math.abs(angN(d)) % 90; return r < 0.5 || r > 89.5; };
    return { len: L, ok90: ok(ae - Math.atan2(la.y, la.x) * 180 / Math.PI) && ok(Math.atan2(fa.y, fa.x) * 180 / Math.PI - ae), ortho: ortho };
  }
  function wallsFromPts(pts) {
    if (polyArea(pts) > 0) pts = [pts[0]].concat(pts.slice(1).reverse());
    var s = 0; pts.forEach(function (q, i) { var b = pts[s]; if (q.y > b.y + 1e-6 || (Math.abs(q.y - b.y) <= 1e-6 && q.x < b.x)) s = i; });
    pts = pts.slice(s).concat(pts.slice(0, s));
    var n = pts.length, ws = [], ang = function (a, b) { return Math.atan2(b.y - a.y, b.x - a.x); };
    for (var i = 0; i < n - 1; i++) {
      var d = angN((ang(pts[i + 1], pts[(i + 2) % n]) - ang(pts[i], pts[i + 1])) * 180 / Math.PI);
      ws.push({ len: Math.round(len(sub(pts[i + 1], pts[i])) * 1000) / 1000, turn: Math.round(-d * 10) / 10 });
    }
    return { h0: Math.round(ang(pts[0], pts[1]) * 1800 / Math.PI) / 10, walls: ws };
  }
  function tplPts(kind, W, L, a, c) {
    var p = {
      rect: [[0, 0], [W, 0], [W, L], [0, L]],
      L: [[0, 0], [W, 0], [W, L - c], [W - a, L - c], [W - a, L], [0, L]],
      T: [[0, 0], [W, 0], [W, L - c], [(W + a) / 2, L - c], [(W + a) / 2, L], [(W - a) / 2, L], [(W - a) / 2, L - c], [0, L - c]],
      U: [[0, 0], [W, 0], [W, L], [(W + a) / 2, L], [(W + a) / 2, L - c], [(W - a) / 2, L - c], [(W - a) / 2, L], [0, L]],
      bump: [[0, 0], [W, 0], [W, L], [(W + a) / 2, L], [(W + a) / 2, L + c], [(W - a) / 2, L + c], [(W - a) / 2, L], [0, L]]
    }[kind];
    return p.map(function (q) { return { x: q[0], y: -q[1] }; });
  }
  function houseDims(b) {
    var l = houseLocal(b), x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    l.forEach(function (q) { x0 = Math.min(x0, q.x); y0 = Math.min(y0, q.y); x1 = Math.max(x1, q.x); y1 = Math.max(y1, q.y); });
    return { w: x1 - x0, l: y1 - y0 };
  }
  function objAnchors(o) {
    var c = OBJ[o.type]; if (!c || c.k === 'text') return [];
    if (c.k === 'line') return [{ id: 'e1', x: o.x, y: o.y, n: 'начало' }, { id: 'e2', x: o.x2, y: o.y2, n: 'конец' }];
    var r = [{ id: 'c0', x: o.x, y: o.y, n: 'центр' }];
    if (c.k === 'rect' || c.k === 'slabs') objPts(o).forEach(function (p, i) { r.push({ id: 'c' + (i + 1), x: p.x, y: p.y, n: 'угол ' + (i + 1) }); });
    return r;
  }
  function houseWorld(b) {
    if (!b) return [];
    var a = b.angle * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
    return houseLocal(b).map(function (p) { return { id: p.id, x: b.x + p.x * c - p.y * s, y: b.y + p.x * s + p.y * c }; });
  }
  function letterOf(b, id) { var l = houseLocal(b); for (var i = 0; i < l.length; i++) if (l[i].id === id) return lt(i); return '?'; }
  function anchorInfo(doc, an) {
    var V = null, i;
    if (an.src) {
      var ob = null; for (i = 0; i < doc.objects.length; i++) if (doc.objects[i].id === an.src) ob = doc.objects[i];
      if (!ob) return { lost: true, why: 'постройка удалена' };
      var oa = objAnchors(ob); for (i = 0; i < oa.length; i++) if (oa[i].id === an.v) V = oa[i];
      if (!V) return { lost: true, why: 'точка постройки не найдена' };
    } else {
      var hv = houseWorld(doc.building);
      for (i = 0; i < hv.length; i++) if (hv[i].id === an.v) V = hv[i];
      if (!V) return { lost: true, why: 'угол дома удалён или контур изменён' };
    }
    if (an.kind === 'p2p') {
      var T = null; for (i = 0; i < doc.parcel.verts.length; i++) if (doc.parcel.verts[i].id === an.t) T = doc.parcel.verts[i];
      if (!T) return { lost: true, why: 'вершина участка удалена' };
      return { V: V, F: T, dist: len(sub(V, T)), outside: false };
    }
    var s = findSeg(doc.parcel, an.seg);
    if (!s) return { lost: true, why: 'сторона участка удалена или изменена' };
    var r = perp(V, s.a, s.b); if (!r) return { lost: true, why: 'сторона нулевой длины' };
    return { V: V, F: r.F, dist: r.dist, outside: r.outside, t: r.t, seg: s };
  }
  function tiePoints(doc) {
    var tie = {}, n = 0;
    if (!doc.building) return tie;
    doc.anchors.forEach(function (an) { if (an.src || !an.primary) return; var inf = anchorInfo(doc, an); if (inf.lost) return; if (!tie[an.v]) tie[an.v] = ++n; });
    return tie;
  }
  function inwardNormal(parcel, s) {
    var d = sub(s.b, s.a), L = len(d), u = { x: d.x / L, y: d.y / L };
    var ccw = polyArea(parcel.verts) > 0;
    return { u: u, n: ccw ? { x: -u.y, y: u.x } : { x: u.y, y: -u.x } };
  }
  function placeByTwo(doc, V, r1, d1, r2, d2) {
    if (!doc.parcel.closed) return { err: 'Сначала замкните границу участка.' };
    var s1 = findSeg(doc.parcel, r1), s2 = findSeg(doc.parcel, r2);
    if (!s1 || !s2) return { err: 'Выберите две стороны участка.' };
    if (s1.key === s2.key) return { err: 'Нужны две разные стороны.' };
    if (!(d1 >= 0) || !(d2 >= 0)) return { err: 'Введите оба отступа в метрах.' };
    var A = inwardNormal(doc.parcel, s1), B = inwardNormal(doc.parcel, s2);
    if (Math.abs(cross(A.u, B.u)) < Math.sin(10 * Math.PI / 180)) return { err: 'Выбранные стороны почти параллельны, положение по ним неустойчиво. Выберите смежные стороны.' };
    var c1 = d1 + dot(A.n, s1.a), c2 = d2 + dot(B.n, s2.a), det = A.n.x * B.n.y - A.n.y * B.n.x;
    var X = { x: (c1 * B.n.y - A.n.y * c2) / det, y: (A.n.x * c2 - c1 * B.n.x) / det };
    if (!V) return { err: 'Выберите точку.' };
    return { dx: X.x - V.x, dy: X.y - V.y };
  }
  /* ---------- Положение дома по размерам привязки ----------
     Неизвестные — центр дома x, y и поворот. Каждый размер «угол → сторона» — одно уравнение:
     расстояние по перпендикуляру = введённому числу. Три размера (два к одной стороне от разных углов
     и один ко второй стороне) задают дом полностью, в том числе поворот: A→4 = 4,00 и B→4 = 3,80 —
     дом встаёт под углом к стороне 4. Решаем методом Ньютона с минимальным изменением положения. */
  function anchorCon(doc, an, t) {
    var b = doc.building, L = houseLocal(b), loc = null, i;
    for (i = 0; i < L.length; i++) if (L[i].id === an.v) loc = L[i];
    if (!loc || an.src) return null;
    var a = b.angle * Math.PI / 180, V = { x: b.x + loc.x * Math.cos(a) - loc.y * Math.sin(a), y: b.y + loc.x * Math.sin(a) + loc.y * Math.cos(a) };
    if (an.kind === 'p2p') {
      var T = null; for (i = 0; i < doc.parcel.verts.length; i++) if (doc.parcel.verts[i].id === an.t) T = doc.parcel.verts[i];
      return T ? { an: an, kind: 'p2p', lv: loc, T: T, t: t } : null;
    }
    var s = findSeg(doc.parcel, an.seg); if (!s || s.len < 1e-6) return null;
    var u = { x: (s.b.x - s.a.x) / s.len, y: (s.b.y - s.a.y) / s.len }, n = { x: -u.y, y: u.x }, f = dot(n, sub(V, s.a));
    var sg = f > 1e-9 ? 1 : f < -1e-9 ? -1 : (dot(n, inwardNormal(doc.parcel, s).n) >= 0 ? 1 : -1);
    return { an: an, kind: 'perp', lv: loc, n: n, p0: s.a, t: sg * t, seg: s };
  }
  function conEval(c, q) {
    var cs = Math.cos(q.a), sn = Math.sin(q.a), rx = c.lv.x * cs - c.lv.y * sn, ry = c.lv.x * sn + c.lv.y * cs, P = { x: q.x + rx, y: q.y + ry }, dPa = { x: -ry, y: rx };
    if (c.kind === 'p2p') { var d = sub(P, c.T), L = len(d) || 1e-9, u = { x: d.x / L, y: d.y / L }; return { f: L - c.t, j: [u.x, u.y, dot(u, dPa)] }; }
    return { f: dot(c.n, sub(P, c.p0)) - c.t, j: [c.n.x, c.n.y, dot(c.n, dPa)] };
  }
  function gauss(A, r) {
    var n = r.length, M = A.map(function (row, i) { return row.slice().concat([r[i]]); }), i, j, k;
    for (i = 0; i < n; i++) {
      var p = i; for (j = i + 1; j < n; j++) if (Math.abs(M[j][i]) > Math.abs(M[p][i])) p = j;
      if (Math.abs(M[p][i]) < 1e-9) return null;
      var tmp = M[i]; M[i] = M[p]; M[p] = tmp;
      for (j = i + 1; j < n; j++) { var f = M[j][i] / M[i][i]; for (k = i; k <= n; k++) M[j][k] -= f * M[i][k]; }
    }
    var x = new Array(n);
    for (i = n - 1; i >= 0; i--) { var s = M[i][n]; for (k = i + 1; k < n; k++) s -= M[i][k] * x[k]; x[i] = s / M[i][i]; }
    return x;
  }
  function houseLc(b) { var d = houseDims(b); return Math.max(1, Math.hypot(d.w, d.l) / 2); }
  /* шаг с минимальным (взвешенным) изменением: поворот весит как сдвиг угла дома */
  function solveCons(cs, q0, rot, Lc) {
    var q = { x: q0.x, y: q0.y, a: q0.a }, wi = [1, 1, rot ? 1 / (Lc * Lc) : 0];
    for (var it = 0; it < 80; it++) {
      var ev = cs.map(function (c) { return conEval(c, q); }), mx = 0;
      ev.forEach(function (e) { mx = Math.max(mx, Math.abs(e.f)); });
      if (mx < 1e-7) return q;
      var A = ev.map(function (ei) { return ev.map(function (ej) { return ei.j[0] * wi[0] * ej.j[0] + ei.j[1] * wi[1] * ej.j[1] + ei.j[2] * wi[2] * ej.j[2]; }); });
      var lam = gauss(A, ev.map(function (e) { return -e.f; })); if (!lam) return null;
      var dq = [0, 1, 2].map(function (k) { var s = 0; ev.forEach(function (e, i) { s += e.j[k] * lam[i]; }); return wi[k] * s; });
      var stp = Math.max(Math.abs(dq[2]) / 0.35, 1);
      q.x += dq[0] / stp; q.y += dq[1] / stp; q.a += dq[2] / stp;
    }
    return null;
  }
  function conDet(cs, Lc) { /* насколько уверенно три размера задают дом (0 — никак) */
    if (cs.length !== 3) return 0;
    var q = { x: 0, y: 0, a: 0 }, J = cs.map(function (c) { var j = conEval(c, q).j; return [j[0], j[1], j[2] / Lc]; });
    return Math.abs(J[0][0] * (J[1][1] * J[2][2] - J[1][2] * J[2][1]) - J[0][1] * (J[1][0] * J[2][2] - J[1][2] * J[2][0]) + J[0][2] * (J[1][0] * J[2][1] - J[1][1] * J[2][0]));
  }
  function samePlace(a, b) { return a.v === b.v && a.kind === b.kind && (a.kind === 'p2p' ? a.t === b.t : a.seg && b.seg && a.seg.a === b.seg.a && a.seg.b === b.seg.b); }
  /* размер вписан вручную и с тех пор не менялся (дом не двигали рукой) */
  function anchorSet(doc, an) { if (!Number.isFinite(an.set)) return false; var inf = anchorInfo(doc, an); return !inf.lost && Math.abs(inf.dist - an.set) < 0.0015; }
  /* Какие размеры держать, когда меняется размер `an`: до двух других вписанных вручную размеров дома.
     Предпочтение — размеру от другого угла к той же стороне (он задаёт поворот), затем самой устойчивой паре.
     Размеры «по схеме» (после перетаскивания) не держим — они подстраиваются. */
  function poseKeep(doc, an) {
    var b = doc.building; if (!b || an.src) return [];
    var self = anchorCon(doc, an, 0); if (!self) return [];
    var Lc = houseLc(b), cand = [];
    doc.anchors.forEach(function (o) {
      if (o === an || o.src || !o.primary || samePlace(o, an) || cand.some(function (c) { return samePlace(c, o); })) return;
      if (!anchorSet(doc, o)) return;
      cand.push(o);
    });
    var partner = function (o) { return an.kind === 'perp' && o.kind === 'perp' && o.v !== an.v && o.seg.a === an.seg.a && o.seg.b === an.seg.b; };
    if (cand.length <= 1) return cand;
    var best = null;
    for (var i = 0; i < cand.length; i++) for (var j = i + 1; j < cand.length; j++) {
      var cs = [self, anchorCon(doc, cand[i], 0), anchorCon(doc, cand[j], 0)];
      if (!cs[1] || !cs[2]) continue;
      var sc = conDet(cs, Lc) * (partner(cand[i]) || partner(cand[j]) ? 1.25 : 1) - (i + j) * 1e-6;
      if (!best || sc > best.sc) best = { sc: sc, k: [cand[i], cand[j]] };
    }
    if (best && best.sc > 0.02) return best.k;
    /* устойчивой тройки нет — держим один размер, лучше к той же стороне */
    return [cand.filter(partner)[0] || cand[0]];
  }
  /* Новое положение дома: размер `an` = t, размеры keep не меняются. mode 'move' — только сдвиг. */
  function solvePose(doc, an, t, mode) {
    var b = doc.building; if (!b) return { err: 'Нет дома.' };
    var keep = mode === 'move' ? [] : poseKeep(doc, an), self = anchorCon(doc, an, t);
    if (!self) return { err: 'Размер не найден.' };
    var cs = [self].concat(keep.map(function (o) { return anchorCon(doc, o, anchorInfo(doc, o).dist); })).filter(Boolean);
    var q0 = { x: b.x, y: b.y, a: b.angle * Math.PI / 180 }, Lc = houseLc(b), q = null, rot = false;
    if (cs.length <= 2) q = solveCons(cs, q0, false, Lc); /* хватает сдвига — не поворачиваем */
    if (!q) { rot = true; q = solveCons(cs, q0, true, Lc); }
    if (!q) return { err: 'Такие размеры не сходятся: дом нельзя поставить так, чтобы все они выполнялись. Проверьте числа.', keep: keep };
    var ang = q.a * 180 / Math.PI; while (ang > 180) ang -= 360; while (ang <= -180) ang += 360;
    var dAng = ang - b.angle; while (dAng > 180) dAng -= 360; while (dAng <= -180) dAng += 360;
    if (Math.abs(dAng) > 60) return { err: 'С такими размерами дом развернётся на ' + fmt(Math.abs(dAng), 0) + '°: похоже на опечатку. Проверьте число.', keep: keep };
    return { x: Math.round(q.x * 1e5) / 1e5, y: Math.round(q.y * 1e5) / 1e5, angle: Math.round(ang * 1e4) / 1e4, dAng: dAng, rot: rot && Math.abs(dAng) > 1e-4, keep: keep };
  }
  /* Угол между домом и стороной участка (0 — дом параллелен стороне) */
  function skewTo(doc, s) {
    var hv = houseWorld(doc.building), best = null;
    hv.forEach(function (a, i) { var b = hv[(i + 1) % hv.length], L = len(sub(b, a)); if (!best || L > best.L) best = { L: L, a: Math.atan2(b.y - a.y, b.x - a.x) }; });
    if (!best) return 0;
    var d = (best.a - Math.atan2(s.b.y - s.a.y, s.b.x - s.a.x)) * 180 / Math.PI;
    d = ((d % 90) + 90) % 90; if (d > 45) d -= 90;
    return d;
  }
  function houseOutside(doc) {
    if (!doc.building || !doc.parcel.closed || doc.parcel.verts.length < 3) return false;
    var hv = houseWorld(doc.building), pv = doc.parcel.verts, i, j;
    for (i = 0; i < hv.length; i++) if (!inPoly(hv[i], pv)) return true;
    for (i = 0; i < hv.length; i++) for (j = 0; j < pv.length; j++) if (properX(hv[i], hv[(i + 1) % hv.length], pv[j], pv[(j + 1) % pv.length])) return true;
    return false;
  }
  function objPts(o) {
    var c = OBJ[o.type]; if (!c) return [];
    if (c.k === 'line') return [{ x: o.x, y: o.y }, { x: o.x2, y: o.y2 }];
    var w = 1, h = 1;
    if (c.k === 'rect' || c.k === 'ellipse') { w = o.w; h = o.h; } else if (c.k === 'circle') { w = h = o.d; } else if (c.k === 'slabs') { var z = slabSize(o); w = z.w; h = z.h; }
    var a = (o.rot || 0) * Math.PI / 180, cs = Math.cos(a), sn = Math.sin(a);
    return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(function (q) { var x = q[0] * w / 2, y = q[1] * h / 2; return { x: o.x + x * cs - y * sn, y: o.y + x * sn + y * cs }; });
  }
  function bounds(doc, withUnderlay) {
    var pts = [].concat(doc.parcel.verts, houseWorld(doc.building));
    doc.objects.forEach(function (o) { pts = pts.concat(objPts(o)); });
    if ((withUnderlay || !pts.length) && doc.underlay) { var u = doc.underlay; pts.push({ x: u.x, y: u.y }, { x: u.x + u.iw * u.mpp, y: u.y + u.ih * u.mpp }); }
    if (!pts.length) return { x0: -10, y0: -10, x1: 40, y1: 50 };
    var b = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
    pts.forEach(function (p) { b.x0 = Math.min(b.x0, p.x); b.y0 = Math.min(b.y0, p.y); b.x1 = Math.max(b.x1, p.x); b.y1 = Math.max(b.y1, p.y); });
    if (b.x1 - b.x0 < 5) { b.x0 -= 5; b.x1 += 5; } if (b.y1 - b.y0 < 5) { b.y0 -= 5; b.y1 += 5; }
    return b;
  }
  function fitView(doc, W, H, padPx, withUl) {
    var b = bounds(doc, withUl), k = Math.min((W - 2 * padPx) / (b.x1 - b.x0), (H - 2 * padPx) / (b.y1 - b.y0));
    return { W: W, H: H, k: Math.max(0.5, Math.min(k, 400)), cx: (b.x0 + b.x1) / 2, cy: (b.y0 + b.y1) / 2 };
  }

  /* ---------- Проверки ---------- */
  /* ---------- Рельеф: отметки углов ---------- */
  /* Режимы ввода отметок углов:
     mm  — отсчёт по рейке нивелира/лазера в мм (или сразу перепад от верхнего угла): больше число — ниже точка;
     hmm — отметки в мм: больше — выше (0 у репера, −135 ниже него);
     abs — абсолютные или условные отметки в метрах;
     rod — отсчёт по рейке в см (файлы до 04.12.2026; при открытии переводится в мм). */
  var EMODE = {
    mm: { s: -0.001, unit: 'мм', dec: 0, decIn: 0, rod: true, t: 'отсчёт по рейке, мм (больше — ниже)' },
    hmm: { s: 0.001, unit: 'мм', dec: 0, decIn: 0, rod: false, t: 'отметка, мм (больше — выше)' },
    abs: { s: 1, unit: 'м', dec: 3, decIn: 3, rod: false, t: 'отметка, м' },
    rod: { s: -0.01, unit: 'см', dec: 1, decIn: 1, rod: true, t: 'отсчёт по рейке, см' }
  };
  function elevMode(doc) { var m = doc.meta.elevMode; return EMODE[m] ? m : 'mm'; }
  function relMm(v) { return v === 0 ? '±0' : (v > 0 ? '+' : '−') + Math.abs(v); }
  function elevInfo(doc) {
    var B = doc.building; if (!B) return null;
    var mode = elevMode(doc), M = EMODE[mode], ev = B.elev || {}, hv = houseWorld(B);
    var pts = hv.map(function (v, i) { var raw = ev[v.id]; return { id: v.id, L: lt(i), x: v.x, y: v.y, raw: Number.isFinite(raw) ? raw : null }; });
    pts.forEach(function (p) { p.h = p.raw == null ? null : p.raw * M.s; });
    var got = pts.filter(function (p) { return p.h != null; }), miss = pts.filter(function (p) { return p.h == null; });
    var r = { mode: mode, rod: M.rod, unit: M.unit, dec: M.dec, decIn: M.decIn, modeText: M.t, pts: pts, n: got.length, miss: miss };
    if (got.length < 2) return r;
    var hi = got[0], lo = got[0];
    got.forEach(function (p) { if (p.h > hi.h) hi = p; if (p.h < lo.h) lo = p; });
    var dz = hi.h - lo.h, dist = Math.hypot(lo.x - hi.x, lo.y - hi.y);
    r.hi = hi; r.lo = lo; r.dropMm = Math.round(dz * 1000); r.dist = dist;
    r.pct = dist > 0.01 ? dz / dist * 100 : 0; r.deg = dist > 0.01 ? Math.atan(dz / dist) * 180 / Math.PI : 0;
    var tof = num(doc.meta.tofH);
    pts.forEach(function (p) { if (p.h == null) return; p.below = Math.round((hi.h - p.h) * 1000); p.rel = -p.below; p.plinth = Number.isFinite(tof) ? Math.round(tof + p.below) : null; });
    r.tof = Number.isFinite(tof) ? tof : null;
    return r;
  }
  /* сохранённые раньше отсчёты в сантиметрах → миллиметры */
  function migrateElev(d) {
    if (d.meta.elevMode === 'mm' || d.meta.elevMode === 'hmm' || d.meta.elevMode === 'abs') return d;
    var e = d.building && d.building.elev;
    if (e) Object.keys(e).forEach(function (k) { e[k] = Math.round(e[k] * 10 * 1000) / 1000; });
    d.meta.elevMode = 'mm';
    return d;
  }
  function elevText(e) {
    if (!e || e.n < 2) return '';
    return 'Перепад ' + e.dropMm + ' мм (от ' + e.hi.L + ' к ' + e.lo.L + ', ' + fmt(e.dist, 1) + ' м) · уклон ' + fmt(e.pct, 1) + ' % · ' + fmt(e.deg, 1) + '°';
  }
  function segDist(P, A, B) { var d = sub(B, A), L2 = dot(d, d), t = L2 < 1e-9 ? 0 : Math.max(0, Math.min(1, dot(sub(P, A), d) / L2)); return len(sub(P, { x: A.x + t * d.x, y: A.y + t * d.y })); }
  function polyDist(pa, pb) {
    var m = Infinity, i, j;
    for (i = 0; i < pa.length; i++) for (j = 0; j < pb.length; j++) {
      m = Math.min(m, segDist(pa[i], pb[j], pb[(j + 1) % pb.length]), segDist(pb[j], pa[i], pa[(i + 1) % pa.length]));
    }
    return m;
  }

  var UT = { sewer: 'канализация', water: 'водоснабжение', power: 'электричество', drain: 'канава / водоотведение' };
  function checks(doc) {
    var r = [], P = doc.parcel, add = function (lvl, step, text, sel) { r.push({ lvl: lvl, step: step, text: text, sel: sel || null }); };
    if (P.verts.length < 3 || !P.closed) add('err', 'parcel', 'Нет замкнутой границы участка.');
    else {
      if (selfX(P.verts).length) add('err', 'parcel', 'Граница участка самопересекается, проверьте порядок вершин.');
      segs(P).forEach(function (s) { if (s.len < 0.01) add('err', 'parcel', 'Сторона ' + s.n + ' нулевой длины, удалите лишнюю вершину.'); });
      if (P.approx) add('warn', 'parcel', 'Граница задана схематично, площадь приблизительная.');
    }
    if (!doc.building) add('err', 'house', 'Не задан контур дома.');
    else {
      if (houseOutside(doc)) add('err', 'house', 'Дом пересекает границу участка.');
      if (doc.building.shape === 'poly') {
        var hl = houseLocal(doc.building), cl = polyClosure(doc.building);
        if (hl.length < 3) add('err', 'house', 'Контур дома: нужно минимум три угла.');
        else if (selfX(hl).length) add('err', 'house', 'Контур дома пересекает сам себя, проверьте длины стен и повороты.');
        if (cl.ortho && !cl.ok90) add('warn', 'house', 'Замыкающая стена (' + fmt(cl.len) + ' м) идёт не под прямым углом, проверьте длины стен.');
      }
      var prim = 0, segSet = {}, anyPerp = false;
      doc.anchors.forEach(function (a, i) {
        var inf = anchorInfo(doc, a), nm = 'Привязка ' + (i + 1);
        if (inf.lost) { add(a.src ? 'warn' : 'err', 'anchors', nm + ': ' + inf.why + '. Удалите или пересоздайте её.', { k: 'an', id: a.id }); return; }
        if (a.kind === 'perp' && !a.src) { anyPerp = true; if (a.primary) { prim++; segSet[a.seg.a + '>' + a.seg.b] = 1; } }
        if (inf.outside) add('warn', 'anchors', nm + ' измеряется до продолжения стороны (пунктир). Проверьте, что это намеренно.', { k: 'an', id: a.id });
        if (a.obs && Number.isFinite(a.obs.v) && Math.abs(a.obs.v - inf.dist) > 0.05) add('warn', 'anchors', nm + ': замер ' + fmt(a.obs.v) + ' м, на схеме ' + fmt(inf.dist) + ' м (Δ ' + fmt(a.obs.v - inf.dist) + ').', { k: 'an', id: a.id });
      });
      var E = elevInfo(doc);
      if (E.n > 0 && E.miss.length) add('warn', 'house', 'Нет высотной отметки у углов: ' + E.miss.map(function (p) { return p.L; }).join(', ') + '.', { k: 'house' });
      if (E.n >= 2 && E.dropMm > 500) add('warn', 'house', 'Перепад в пятне застройки ' + E.dropMm + ' мм, больше 0,5 м: согласуйте тип фундамента и вертикальную планировку.', { k: 'house' });
      var hw0 = houseWorld(doc.building);
      if (P.closed && P.verts.length > 2) segs(P).forEach(function (s) {
        var dd = Infinity; for (var q = 0; q < hw0.length; q++) dd = Math.min(dd, segDist(hw0[q], s.a, s.b), segDist(s.a, hw0[q], hw0[(q + 1) % hw0.length]));
        var road = /дорог|улиц|проезд/i.test(s.label || ''), lim = /улиц/i.test(s.label || '') ? 5 : 3;
        if (dd < lim - 0.005 && !houseOutside(doc)) add('warn', 'house', 'До стороны ' + s.n + (s.label ? ' (' + s.label + ')' : '') + ' ' + fmt(dd) + ' м, меньше ' + lim + ' м' + (road ? ' от ' + (lim === 5 ? 'красной линии улицы' : 'проезда') : ' до границы соседнего участка') + ' (СП 53.13330). Отметьте согласование в примечаниях.', { k: 'house' });
      });
      doc.objects.forEach(function (ob) {
        if (ob.type !== 'septic') return;
        var dd = polyDist([{ x: ob.x, y: ob.y }], hw0);
        if (dd < 5) add('warn', 'objects', 'Септик в ' + fmt(dd) + ' м от дома, ориентир не меньше 5 м. Уточните по паспорту септика.', { k: 'obj', id: ob.id });
      });
      var tp = Object.keys(tiePoints(doc)).length;
      if (tp < 3) add('err', 'anchors', 'Точек привязки дома ' + tp + ' из 3: нужен размер от трёх разных углов.');
      if (prim && Object.keys(segSet).length < 2) add('err', 'anchors', 'Все привязки идут к одной стороне: нужна вторая граница участка.');
      if (!anyPerp && !doc.anchors.length) { /* покрыто выше */ }
    }
    var m = doc.meta, miss = [];
    [['actNo', 'номер акта'], ['actDate', 'дата'], ['customer', 'заказчик'], ['address', 'адрес участка'], ['engineer', 'инженер технадзора']].forEach(function (f) { if (!String(m[f[0]] || '').trim()) miss.push(f[1]); });
    if (miss.length) add('warn', 'act', 'Не заполнены поля акта: ' + miss.join(', ') + '.');
    var E2 = doc.building ? elevInfo(doc) : null;
    if (doc.building && (!E2 || E2.n < 2) && !String(m.slopeMm || '').trim()) add('warn', 'house', 'Нет данных о рельефе: введите высотные отметки углов дома (или перепад вручную в акте).', { k: 'house' });
    var un = Object.keys(UT).filter(function (k) { return !doc.util[k].s; });
    if (un.length) add('warn', 'act', 'Не указано состояние: ' + un.map(function (k) { return UT[k]; }).join(', ') + '.');
    var has = function (types) { return doc.objects.some(function (o) { return types.indexOf(o.type) >= 0; }); };
    if (doc.util.water.s === 'no' && has(['well', 'kolodec', 'waterpt'])) add('warn', 'act', 'Водоснабжение отмечено «нет», но на схеме есть скважина/колодец, уточните.');
    if (doc.util.sewer.s === 'no' && has(['septic', 'overflow', 'sewerpt'])) add('warn', 'act', 'Канализация отмечена «нет», но на схеме есть септик, уточните.');
    if (doc.util.power.s === 'no' && has(['pole', 'panel', 'powerpt', 'powerline'])) add('warn', 'act', 'Электричество отмечено «нет», но на схеме есть объекты электроснабжения, уточните.');
    if (doc.util.drain.s === 'no' && has(['ditch'])) add('warn', 'act', 'Канава отмечена «нет», но нарисована на схеме, уточните.');
    return r;
  }

  /* ---------- Отрисовка ---------- */
  function tw(t, fs) { return String(t).length * fs * 0.56 + 10; }
  function rdAng(a) { a = a * 180 / Math.PI; while (a > 90) a -= 180; while (a < -90) a += 180; return a; }
  function txt(x, y, t, o) {
    o = o || {}; var fs = o.fs || 11, ang = o.ang || 0, w = tw(t, fs), h = fs + 6;
    var s = '<g transform="translate(' + x.toFixed(1) + ',' + y.toFixed(1) + ') rotate(' + ang.toFixed(1) + ')"' + (o.hit ? ' data-hit="' + o.hit + '" style="cursor:pointer"' : ' pointer-events="none"') + '>';
    if (o.bg !== false) s += '<rect x="' + (-w / 2) + '" y="' + (-h / 2) + '" width="' + w + '" height="' + h + '" rx="3" fill="' + (o.bgc || '#fff') + '"' + (o.box ? ' stroke="' + o.box + '" stroke-width="1.4"' : '') + '/>';
    s += '<text x="0" y="' + (fs * 0.36).toFixed(1) + '" text-anchor="middle" font-size="' + fs + '" font-weight="' + (o.fw || 500) + '" fill="' + (o.c || INK) + '"' + (o.bg === false ? ' stroke="' + (o.halo || '#FAF9F4') + '" stroke-width="3" paint-order="stroke"' : '') + '>' + esc(t) + '</text></g>';
    return s;
  }
  function tick(x, y, ang) { var a = ang + Math.PI / 4, d = 5; return '<line x1="' + (x - Math.cos(a) * d) + '" y1="' + (y - Math.sin(a) * d) + '" x2="' + (x + Math.cos(a) * d) + '" y2="' + (y + Math.sin(a) * d) + '" stroke="' + INK + '" stroke-width="1.4"/>'; }
  function dash(st) { return st === 'planned' ? ' stroke-dasharray="7 4"' : st === 'unknown' ? ' stroke-dasharray="2 4"' : ''; }
  function stSuf(o) { return o.status === 'planned' ? ' (план.)' : o.status === 'unknown' ? ' (?)' : ''; }

  function renderObj(o, S, k, ui, opt) {
    opt = opt || {};
    var c = OBJ[o.type]; if (!c) return '';
    var sel = ui.sel && ui.sel.k === 'obj' && ui.sel.id === o.id && ui.mode !== 'print';
    var hit = opt.noHit ? '' : ' data-hit="obj:' + o.id + '"', ds = dash(o.status), s = '', p = S(o), name = opt.noName ? '' : o.name + stSuf(o);
    if (c.k === 'pt' || c.k === 'text') {
      var x = p[0], y = p[1];
      if (c.k === 'text') { s += txt(x, y, o.name || 'Подпись', { fs: 13, fw: 600, bg: false, ang: -(o.rot || 0) }); name = ''; }
      else {
        var g = '';
        switch (o.type) {
          case 'well': g = '<circle cx="' + x + '" cy="' + y + '" r="8" fill="' + PW.f + '" stroke="' + PW.s + '" stroke-width="1.8"' + ds + '/><line x1="' + (x - 8) + '" y1="' + y + '" x2="' + (x + 8) + '" y2="' + y + '" stroke="' + PW.s + '" stroke-width="1.4"/><line x1="' + x + '" y1="' + (y - 8) + '" x2="' + x + '" y2="' + (y + 8) + '" stroke="' + PW.s + '" stroke-width="1.4"/>'; break;
          case 'kolodec': g = '<circle cx="' + x + '" cy="' + y + '" r="8" fill="' + PW.f + '" stroke="' + PW.s + '" stroke-width="1.8"' + ds + '/><circle cx="' + x + '" cy="' + y + '" r="4" fill="none" stroke="' + PW.s + '" stroke-width="1.4"/>'; break;
          case 'waterpt': g = '<circle cx="' + x + '" cy="' + y + '" r="8" fill="' + PW.f + '" stroke="' + PW.s + '" stroke-width="1.8"' + ds + '/><text x="' + x + '" y="' + (y + 4) + '" font-size="10" font-weight="700" text-anchor="middle" fill="' + PW.s + '">В</text>'; break;
          case 'septic': g = '<rect x="' + (x - 8) + '" y="' + (y - 8) + '" width="16" height="16" fill="' + PS.f + '" stroke="' + PS.s + '" stroke-width="1.8"' + ds + '/><line x1="' + (x - 8) + '" y1="' + (y + 8) + '" x2="' + (x + 8) + '" y2="' + (y - 8) + '" stroke="' + PS.s + '" stroke-width="1.2"/>'; break;
          case 'overflow': g = '<circle cx="' + x + '" cy="' + y + '" r="8" fill="' + PS.f + '" stroke="' + PS.s + '" stroke-width="1.8"' + ds + '/><text x="' + x + '" y="' + (y + 4) + '" font-size="9" font-weight="700" text-anchor="middle" fill="' + PS.s + '">П</text>'; break;
          case 'sewerpt': g = '<rect x="' + (x - 7) + '" y="' + (y - 7) + '" width="14" height="14" fill="' + PS.f + '" stroke="' + PS.s + '" stroke-width="1.8"' + ds + '/><text x="' + x + '" y="' + (y + 4) + '" font-size="9" font-weight="700" text-anchor="middle" fill="' + PS.s + '">К</text>'; break;
          case 'pole': g = '<circle cx="' + x + '" cy="' + y + '" r="8" fill="' + PE.f + '" stroke="' + PE.s + '" stroke-width="1.4"' + ds + '/><circle cx="' + x + '" cy="' + y + '" r="4" fill="' + PE.s + '"/>'; break;
          case 'panel': g = '<rect x="' + (x - 9) + '" y="' + (y - 6) + '" width="18" height="12" fill="' + PE.f + '" stroke="' + PE.s + '" stroke-width="1.8"' + ds + '/><text x="' + x + '" y="' + (y + 4) + '" font-size="9" font-weight="700" text-anchor="middle" fill="' + PE.s + '">Щ</text>'; break;
          case 'powerpt': g = '<path d="M' + x + ' ' + (y - 9) + 'L' + (x + 9) + ' ' + (y + 7) + 'L' + (x - 9) + ' ' + (y + 7) + 'Z" fill="' + PE.f + '" stroke="' + PE.s + '" stroke-width="1.6"' + ds + '/><text x="' + x + '" y="' + (y + 5) + '" font-size="8" font-weight="700" text-anchor="middle" fill="' + PE.s + '">Э</text>'; break;
          case 'bench': g = '<path d="M' + (x - 8) + ' ' + (y - 7) + 'L' + (x + 8) + ' ' + (y - 7) + 'L' + x + ' ' + (y + 6) + 'Z" fill="#fff" stroke="' + INK + '" stroke-width="1.6"' + ds + '/><path d="M' + (x - 8) + ' ' + (y - 7) + 'L' + x + ' ' + (y - 7) + 'L' + x + ' ' + (y + 6) + 'Z" fill="' + INK + '"/>'; break;
          default: g = '<circle cx="' + x + '" cy="' + y + '" r="4.5" fill="' + INK + '"/>';
        }
        s += g;
      }
      if (sel) s += '<circle cx="' + x + '" cy="' + y + '" r="16" fill="none" stroke="' + ACC + '" stroke-width="2" stroke-dasharray="4 3"/>';
      if (name) s += txt(x + 14, y - 12, name, { fs: 11, bg: false }).replace('text-anchor="middle"', 'text-anchor="start"');
      if (hit) s += '<circle cx="' + x + '" cy="' + y + '" r="22" fill="transparent"' + hit + '/>';
      return s;
    }
    if (c.k === 'line') {
      var a = S({ x: o.x, y: o.y }), b = S({ x: o.x2, y: o.y2 }), ang = Math.atan2(b[1] - a[1], b[0] - a[0]), L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      var ln = function (sw, col, extra) { return '<line x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '" stroke="' + col + '" stroke-width="' + sw + '"' + (extra || '') + '/>'; };
      if (c.fence) { s += ln(1.6, INK, ds); for (var q = 12; q < L - 6; q += 22) { var fx = a[0] + Math.cos(ang) * q, fy = a[1] + Math.sin(ang) * q; s += '<path d="M' + (fx - 4) + ' ' + (fy - 4) + 'L' + (fx + 4) + ' ' + (fy + 4) + 'M' + (fx + 4) + ' ' + (fy - 4) + 'L' + (fx - 4) + ' ' + (fy + 4) + '" stroke="' + INK + '" stroke-width="1.3"/>'; } }
      else if (c.gate) { s += ln(4, INK, ds) + tick(a[0], a[1], ang + Math.PI / 4) + tick(b[0], b[1], ang + Math.PI / 4); if (!opt.noName) name += ' ' + fmt(Math.hypot(o.x2 - o.x, o.y2 - o.y), 1) + ' м'; }
      else if (c.ditch) { s += ln(1.4, WATER, ds); var ox = -Math.sin(ang) * 4, oy = Math.cos(ang) * 4; s += '<line x1="' + (a[0] + ox) + '" y1="' + (a[1] + oy) + '" x2="' + (b[0] + ox) + '" y2="' + (b[1] + oy) + '" stroke="' + WATER + '" stroke-width="1.4"' + ds + '/>'; for (var q2 = 30; q2 < L - 10; q2 += 70) { var mx = a[0] + Math.cos(ang) * q2 + ox / 2, my = a[1] + Math.sin(ang) * q2 + oy / 2; s += '<path d="M' + (mx - Math.cos(ang - 0.5) * 7) + ' ' + (my - Math.sin(ang - 0.5) * 7) + 'L' + mx + ' ' + my + 'L' + (mx - Math.cos(ang + 0.5) * 7) + ' ' + (my - Math.sin(ang + 0.5) * 7) + '" fill="none" stroke="' + WATER + '" stroke-width="1.4"/>'; } }
      else if (o.type === 'powerline') s += ln(1.6, PE.s, ' stroke-dasharray="12 3 2 3"');
      else s += ln(o.type === 'entry' ? 2.4 : 1.6, o.type === 'flow' ? WATER : INK, ds);
      if (c.arrow) { var hx = b[0], hy = b[1], d = 11; s += '<path d="M' + (hx - Math.cos(ang - 0.42) * d) + ' ' + (hy - Math.sin(ang - 0.42) * d) + 'L' + hx + ' ' + hy + 'L' + (hx - Math.cos(ang + 0.42) * d) + ' ' + (hy - Math.sin(ang + 0.42) * d) + 'Z" fill="' + (o.type === 'flow' ? WATER : INK) + '"/>'; }
      if (sel) { s += '<line x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '" stroke="' + ACC + '" stroke-width="7" opacity=".25"/>'; }
      if (name) s += txt((a[0] + b[0]) / 2 - Math.sin(ang) * 12, (a[1] + b[1]) / 2 + Math.cos(ang) * 12 - 2, name, { fs: 11, bg: false, ang: rdAng(ang) });
      if (hit) s += '<line x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '" stroke="transparent" stroke-width="22"' + hit + '/>';
      if (sel) s += '<circle cx="' + a[0] + '" cy="' + a[1] + '" r="7" fill="#fff" stroke="' + ACC + '" stroke-width="2"/><circle cx="' + a[0] + '" cy="' + a[1] + '" r="22" fill="transparent" data-hit="oe:' + o.id + ':1"/><circle cx="' + b[0] + '" cy="' + b[1] + '" r="7" fill="#fff" stroke="' + ACC + '" stroke-width="2"/><circle cx="' + b[0] + '" cy="' + b[1] + '" r="22" fill="transparent" data-hit="oe:' + o.id + ':2"/>';
      return s;
    }
    if (sel && (c.k === 'rect' || c.k === 'ellipse') && name) name += ' · ' + fmt(o.w, 2) + ' × ' + fmt(o.h, 2) + ' м';
    var pts = objPts(o).map(S), poly = pts.map(function (q) { return q[0].toFixed(1) + ',' + q[1].toFixed(1); }).join(' ');
    var rotDeg = -(o.rot || 0), phase = opt.phase || 'all';
    if (c.k === 'circle' || c.k === 'ellipse') {
      var rx = (c.k === 'circle' ? o.d : o.w) / 2 * k, ry = (c.k === 'circle' ? o.d : o.h) / 2 * k, el = function (f, st, sw, ex) { return '<ellipse cx="' + p[0] + '" cy="' + p[1] + '" rx="' + Math.max(rx, 3) + '" ry="' + Math.max(ry, 3) + '" transform="rotate(' + rotDeg + ' ' + p[0] + ' ' + p[1] + ')" fill="' + f + '" stroke="' + st + '" stroke-width="' + sw + '"' + (ex || '') + '/>'; };
      if (o.type === 'tree') s += el('rgba(62,107,72,.10)', FOREST, 1.4, ds || ' stroke-dasharray="5 3"') + '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="3" fill="' + FOREST + '"/>';
      else if (o.type === 'trees') { s += el('rgba(62,107,72,.08)', FOREST, 1.4, ds); [[-.4, 0], [0, .25], [.35, -.15]].forEach(function (q) { s += '<circle cx="' + (p[0] + q[0] * rx) + '" cy="' + (p[1] + q[1] * ry) + '" r="' + Math.max(3, Math.min(rx, ry) * .35) + '" fill="none" stroke="' + FOREST + '" stroke-width="1"/>'; }); }
      else if (o.type === 'shrub') s += el('rgba(62,107,72,.06)', FOREST, 1.4, ds || ' stroke-dasharray="1.5 3" stroke-linecap="round"');
      else if (o.type === 'pond') s += el('url(#patw)', WATER, 1.6, ds);
      else s += el('rgba(41,40,34,.04)', INK, 1.2, ds || ' stroke-dasharray="1.5 3" stroke-linecap="round"');
      if (o.type === 'tree' && !opt.noName) name += ' ⌀' + fmt(o.d, 1) + ' м';
    } else if (c.k === 'slabs') {
      var a2 = (o.rot || 0) * Math.PI / 180, cs = Math.cos(a2), sn = Math.sin(a2), z = slabSize(o);
      for (var r = 0; r < o.rows; r++) for (var cc = 0; cc < o.cols; cc++) {
        var lx = -z.w / 2 + cc * (o.sw + o.gap), ly = -z.h / 2 + r * (o.sh + o.gap);
        var sp = [[lx, ly], [lx + o.sw, ly], [lx + o.sw, ly + o.sh], [lx, ly + o.sh]].map(function (q) { return S({ x: o.x + q[0] * cs - q[1] * sn, y: o.y + q[0] * sn + q[1] * cs }); });
        s += '<polygon points="' + sp.map(function (q) { return q[0].toFixed(1) + ',' + q[1].toFixed(1); }).join(' ') + '" fill="' + SLABC.f + '" stroke="' + SLABC.s + '" stroke-width="1"' + ds + '/>';
      }
      if (!opt.noName) name += ' · ' + (o.rows * o.cols) + ' шт · ' + fmt(z.w, 2) + ' × ' + fmt(z.h, 2) + ' м';
    } else {
      var fill = { road: ROADF, exhouse: 'url(#pat2)', neighbor: 'url(#pat2)', terrace: 'url(#patd)', temproad: 'none', cabin: CABIN.f }[o.type] || '#fff';
      var strk = { cabin: CABIN.s, road: '#8C8A84', temproad: '#8C8A84' }[o.type] || INK;
      s += '<polygon points="' + poly + '" fill="' + fill + '" stroke="' + strk + '" stroke-width="' + (o.type === 'road' ? 1 : 1.5) + '"' + (o.type === 'temproad' ? ' stroke-dasharray="10 5"' : ds) + '/>';
      if (o.type === 'road') { var la = o.w >= o.h, m1 = la ? [(pts[0][0] + pts[3][0]) / 2, (pts[0][1] + pts[3][1]) / 2] : [(pts[0][0] + pts[1][0]) / 2, (pts[0][1] + pts[1][1]) / 2], m2 = la ? [(pts[1][0] + pts[2][0]) / 2, (pts[1][1] + pts[2][1]) / 2] : [(pts[2][0] + pts[3][0]) / 2, (pts[2][1] + pts[3][1]) / 2]; s += '<line x1="' + m1[0] + '" y1="' + m1[1] + '" x2="' + m2[0] + '" y2="' + m2[1] + '" stroke="#fff" stroke-width="2" stroke-dasharray="12 10"/>'; }
    }
    if (phase === 'base') { if (name) s += txt(p[0], p[1], name, { fs: 11, bg: false, halo: o.type === 'road' ? ROADF : '#FAF9F4' }); return s; }
    if (phase === 'top') s = '';
    if (hit) {
      s += '<polygon points="' + poly + '" fill="transparent"' + hit + '/>';
      var bx0 = Math.min.apply(null, pts.map(function (q) { return q[0]; })), bx1 = Math.max.apply(null, pts.map(function (q) { return q[0]; })), by0 = Math.min.apply(null, pts.map(function (q) { return q[1]; })), by1 = Math.max.apply(null, pts.map(function (q) { return q[1]; }));
      if (bx1 - bx0 < 40 || by1 - by0 < 40) { var hw = Math.max(40, bx1 - bx0), hh2 = Math.max(40, by1 - by0); s += '<rect x="' + (p[0] - hw / 2) + '" y="' + (p[1] - hh2 / 2) + '" width="' + hw + '" height="' + hh2 + '" fill="transparent"' + hit + '/>'; }
    }
    if (sel) s += '<polygon points="' + poly + '" fill="rgba(35,70,211,.06)" stroke="' + ACC + '" stroke-width="2" stroke-dasharray="5 3" pointer-events="none"/>';
    if (sel && (c.k === 'rect' || c.k === 'slabs')) objPts(o).forEach(function (q, i) { var sp = S(q); s += '<circle pointer-events="none" cx="' + sp[0] + '" cy="' + sp[1] + '" r="8" fill="#fff" stroke="' + ACC + '" stroke-width="1.5"/><text x="' + sp[0] + '" y="' + (sp[1] + 3.5) + '" text-anchor="middle" font-size="9.5" font-weight="700" fill="' + ACC + '">' + (i + 1) + '</text>'; });
    if (sel && ui.tool === 'select' && (c.k === 'rect' || c.k === 'slabs' || c.k === 'ellipse')) {
      var hh = c.k === 'slabs' ? slabSize(o).h : o.h, ar = (o.rot || 0) * Math.PI / 180, ts = S({ x: o.x - Math.sin(ar) * hh / 2, y: o.y + Math.cos(ar) * hh / 2 }), hp = [ts[0] - Math.sin(ar) * 34, ts[1] - Math.cos(ar) * 34];
      s += txt(hp[0], hp[1] - 24, fmt(o.rot || 0, 1) + '°', { fs: 11, fw: 700, c: '#fff', bgc: ACC });
      if (c.k !== 'slabs') { var cc = S({ x: o.x, y: o.y }), c3 = pts[2], dx3 = c3[0] - cc[0], dy3 = c3[1] - cc[1], dl3 = Math.hypot(dx3, dy3) || 1, rh = [c3[0] + dx3 / dl3 * 20, c3[1] + dy3 / dl3 * 20];
        s += '<line x1="' + c3[0] + '" y1="' + c3[1] + '" x2="' + rh[0] + '" y2="' + rh[1] + '" stroke="' + ACC + '" stroke-width="1.5"/><rect x="' + (rh[0] - 7) + '" y="' + (rh[1] - 7) + '" width="14" height="14" rx="2" fill="#fff" stroke="' + ACC + '" stroke-width="2.2"/><path d="M' + (rh[0] - 3) + ' ' + (rh[1] + 3) + 'L' + (rh[0] + 3) + ' ' + (rh[1] - 3) + 'M' + (rh[0]) + ' ' + (rh[1] - 3) + 'H' + (rh[0] + 3) + 'V' + rh[1] + '" fill="none" stroke="' + ACC + '" stroke-width="1.4"/><circle cx="' + rh[0] + '" cy="' + rh[1] + '" r="22" fill="transparent" data-hit="ores:' + o.id + '" style="cursor:nwse-resize"/>'; }
      s += '<line x1="' + ts[0] + '" y1="' + ts[1] + '" x2="' + hp[0] + '" y2="' + hp[1] + '" stroke="' + ACC + '" stroke-width="1.5"/><circle cx="' + hp[0] + '" cy="' + hp[1] + '" r="9" fill="#fff" stroke="' + ACC + '" stroke-width="2.2"/><path d="M' + (hp[0] - 4) + ' ' + (hp[1] - 1) + 'a4 4 0 1 1 1 3" fill="none" stroke="' + ACC + '" stroke-width="1.6"/><circle cx="' + hp[0] + '" cy="' + hp[1] + '" r="22" fill="transparent" data-hit="orot:' + o.id + '" style="cursor:grab"/>';
    }
    if (phase !== 'top' && name) s += txt(p[0], p[1], name, { fs: 11, bg: false, halo: o.type === 'road' ? ROADF : '#FAF9F4' });
    return s;
  }

  var DEFS = '<defs><pattern id="pat1" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="7" height="7" fill="#fff"/><line x1="0" y1="0" x2="0" y2="7" stroke="#292822" stroke-width="1" opacity=".45"/></pattern><pattern id="pat2" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)"><rect width="6" height="6" fill="#fff"/><line x1="0" y1="0" x2="0" y2="6" stroke="#292822" stroke-width=".8" opacity=".3"/></pattern><pattern id="patd" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill="#fff"/><line x1="0" y1="0" x2="6" y2="0" stroke="#292822" stroke-width=".8" opacity=".4"/></pattern><pattern id="patw" width="16" height="8" patternUnits="userSpaceOnUse"><rect width="16" height="8" fill="#E2EBEE"/><path d="M0 5 Q4 2 8 5 T16 5" fill="none" stroke="#4E6E7A" stroke-width=".8" opacity=".6"/></pattern><pattern id="patp" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="#F1F3F8"/><line x1="0" y1="0" x2="0" y2="6" stroke="#56607A" stroke-width=".9" opacity=".45"/></pattern></defs>';

  function drawScene(doc, V, ui) {
    ACC = window.OT_ACC || '#2346D3';
    var W = V.W, H = V.H, k = V.k, pr = ui.mode === 'print';
    var S = function (p) { return [(p.x - V.cx) * k + W / 2, H / 2 - (p.y - V.cy) * k]; };
    var o = [];
    o.push('<svg xmlns="http://www.w3.org/2000/svg" ' + (pr ? 'width="100%"' : 'width="' + W + '" height="' + H + '"') + ' viewBox="0 0 ' + W + ' ' + H + '" font-family="Onest, Arial, sans-serif" style="display:block">' + DEFS);
    o.push('<rect width="' + W + '" height="' + H + '" fill="' + (pr ? '#fff' : '#FAF9F4') + '"/>');
    if (!pr) {
      var steps = [0.5, 1, 2, 5, 10, 25, 50, 100], st = 100;
      for (var i = 0; i < steps.length; i++) if (steps[i] * k >= 16) { st = steps[i]; break; }
      var x0 = V.cx - W / 2 / k, x1 = V.cx + W / 2 / k, y0 = V.cy - H / 2 / k, y1 = V.cy + H / 2 / k, g = '';
      for (var gx = Math.ceil(x0 / st) * st; gx <= x1; gx += st) { var sx = S({ x: gx, y: 0 })[0], mj = Math.abs(gx / st / 5 - Math.round(gx / st / 5)) < 1e-6; g += '<line x1="' + sx.toFixed(1) + '" y1="0" x2="' + sx.toFixed(1) + '" y2="' + H + '" stroke="#292822" stroke-opacity="' + (mj ? .12 : .05) + '"/>'; }
      for (var gy = Math.ceil(y0 / st) * st; gy <= y1; gy += st) { var sy = S({ x: 0, y: gy })[1], mj2 = Math.abs(gy / st / 5 - Math.round(gy / st / 5)) < 1e-6; g += '<line x1="0" y1="' + sy.toFixed(1) + '" x2="' + W + '" y2="' + sy.toFixed(1) + '" stroke="#292822" stroke-opacity="' + (mj2 ? .12 : .05) + '"/>'; }
      o.push(g);
      if (doc.underlay && doc.underlay.src) {
        var u = doc.underlay, tl = S({ x: u.x, y: u.y + u.ih * u.mpp });
        o.push('<image href="' + esc(u.src) + '" x="' + tl[0] + '" y="' + tl[1] + '" width="' + (u.iw * u.mpp * k) + '" height="' + (u.ih * u.mpp * k) + '" opacity="' + u.op + '" preserveAspectRatio="none"' + (!u.locked && ui.step === 'parcel' && ui.tool === 'select' ? ' data-hit="ul" style="cursor:move"' : ' pointer-events="none"') + '/>');
      }
    }
    var low = [], high = [];
    doc.objects.forEach(function (ob) { var kk = (OBJ[ob.type] || {}).k; (kk === 'pt' || kk === 'line' || kk === 'text' ? high : low).push(ob); });
    low.forEach(function (ob) { o.push(renderObj(ob, S, k, ui, pr ? {} : { phase: 'base' })); });

    /* участок */
    var P = doc.parcel, pv = P.verts, sg = segs(P);
    if (pv.length) {
      var pts = pv.map(S).map(function (q) { return q[0].toFixed(1) + ',' + q[1].toFixed(1); }).join(' ');
      o.push('<' + (P.closed ? 'polygon' : 'polyline') + ' points="' + pts + '" fill="' + (P.closed && !pr ? 'rgba(35,70,211,.035)' : 'none') + '" stroke="' + INK + '" stroke-width="2.2" stroke-dasharray="16 4 3 4" stroke-linejoin="round" pointer-events="none"/>');
      var ccw = polyArea(pv) > 0;
      sg.forEach(function (s) {
        var a = S(s.a), b = S(s.b), ang = Math.atan2(b[1] - a[1], b[0] - a[0]), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
        var nx = -Math.sin(ang), ny = Math.cos(ang); if (!ccw) { nx = -nx; ny = -ny; }
        var isSel = (ui.sel && ui.sel.k === 'seg' && ui.sel.id === s.key) || ui.pickS === s.key;
        var pick = ui.tool === 'anchorS' || ui.tool === 'alignS';
        if (!pr && (isSel || pick)) o.push('<line x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '" stroke="' + ACC + '" stroke-width="' + (isSel ? 4 : 6) + '" opacity="' + (isSel ? 1 : .35) + '" stroke-linecap="round"/>');
        o.push(txt(mx - nx * 13, my - ny * 13, fmt(s.len) + ' м', { fs: 11, bg: false, ang: rdAng(ang) }));
        var lbl = s.n + (s.label ? ' · ' + s.label : '');
        o.push(txt(mx + nx * 15, my + ny * 15, lbl, { fs: 11, fw: 600, bg: !pr, bgc: '#EFEBE2', ang: rdAng(ang), c: '#4A473F' }));
        if (!pr) o.push('<line x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '" stroke="transparent" stroke-width="' + (pick ? 34 : 22) + '" data-hit="seg:' + s.key + '"/>');
      });
      if (P.closed && pv.length > 2) selfX(pv).forEach(function (q) { var p = S(q); o.push('<circle cx="' + p[0] + '" cy="' + p[1] + '" r="11" fill="none" stroke="' + ERR + '" stroke-width="2.4"/><text x="' + (p[0] + 14) + '" y="' + (p[1] - 10) + '" font-size="11" font-weight="700" fill="' + ERR + '">пересечение</text>'); });
      if (!pr && (ui.step === 'parcel' || ui.tool === 'p2pT')) pv.forEach(function (v, i) {
        var p = S(v), vs = ui.sel && ui.sel.k === 'v' && ui.sel.id === v.id, first = i === 0 && !P.closed && ui.tool === 'drawParcel';
        o.push('<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + (first ? 9 : 6) + '" fill="' + (vs ? ACC : '#fff') + '" stroke="' + (first ? ACC : INK) + '" stroke-width="2"/>');
        o.push('<text x="' + (p[0] + 9) + '" y="' + (p[1] - 9) + '" font-size="10" fill="#6B675C" stroke="#FAF9F4" stroke-width="3" paint-order="stroke">V' + (i + 1) + '</text>');
        o.push('<circle cx="' + p[0] + '" cy="' + p[1] + '" r="22" fill="transparent" data-hit="v:' + v.id + '" style="cursor:' + (ui.step === 'parcel' ? 'move' : 'pointer') + '"/>');
      });
    }

    /* дом */
    var B = doc.building;
    if (B) {
      var hv = houseWorld(B), hs = hv.map(S), hp = hs.map(function (q) { return q[0].toFixed(1) + ',' + q[1].toFixed(1); }).join(' ');
      var out = houseOutside(doc), hsel = ui.sel && ui.sel.k === 'house' && !pr;
      o.push('<polygon points="' + hp + '" fill="url(#patp)" stroke="' + (out ? ERR : INK) + '" stroke-width="2.6" stroke-linejoin="miter"' + (out ? ' stroke-dasharray="8 3"' : '') + (pr ? '' : ' data-hit="house" style="cursor:' + (hsel ? 'move' : 'pointer') + '"') + '/>');
      if (hsel) o.push('<polygon points="' + hp + '" fill="rgba(35,70,211,.07)" stroke="' + ACC + '" stroke-width="1.6" pointer-events="none"/>');
      var cpt = S({ x: B.x, y: B.y });
      var nameSvg = txt(cpt[0], cpt[1] - 8, B.name || 'Дом', { fs: 12, fw: 700, bgc: '#fff' }) + txt(cpt[0], cpt[1] + 12, fmt(B.w) + ' × ' + fmt(B.l) + ' м', { fs: 11, bgc: '#fff' });
      if (out) o.push(txt(cpt[0], cpt[1] + 32, 'выходит за границу участка', { fs: 11, fw: 700, c: ERR, bgc: '#fff' }));
      var hccw = polyArea(hv) > 0, edges = B.shape === 'rect' ? [2, 3] : hv.map(function (_, i) { return i; });
      edges.forEach(function (i) {
        var a = hv[i], b = hv[(i + 1) % hv.length], d = sub(b, a), L = len(d); if (L < 0.05) return;
        var nx = d.y / L, ny = -d.x / L; if (!hccw) { nx = -nx; ny = -ny; }
        var off = 20 / k, a2 = S({ x: a.x + nx * off, y: a.y + ny * off }), b2 = S({ x: b.x + nx * off, y: b.y + ny * off }), sa = S(a), sb = S(b), ang = Math.atan2(b2[1] - a2[1], b2[0] - a2[0]);
        o.push('<path d="M' + sa[0] + ' ' + sa[1] + 'L' + a2[0] + ' ' + a2[1] + 'M' + sb[0] + ' ' + sb[1] + 'L' + b2[0] + ' ' + b2[1] + '" stroke="' + INK + '" stroke-width=".7" opacity=".6"/><line x1="' + a2[0] + '" y1="' + a2[1] + '" x2="' + b2[0] + '" y2="' + b2[1] + '" stroke="' + INK + '" stroke-width="1"/>' + tick(a2[0], a2[1], ang) + tick(b2[0], b2[1], ang));
        o.push(txt((a2[0] + b2[0]) / 2, (a2[1] + b2[1]) / 2, fmt(L), { fs: 10.5, ang: rdAng(ang), hit: pr ? '' : 'hd', bgc: pr ? '#fff' : '#FAF9F4' }));
      });
      if (!pr && B.shape === 'poly' && ui.step === 'house' && ui.tool === 'select') hv.forEach(function (a, i) {
        var b = hv[(i + 1) % hv.length], d = sub(b, a), L = len(d); if (L < 0.05) return;
        var nx = d.y / L, ny = -d.x / L; if (!hccw) { nx = -nx; ny = -ny; }
        var ms = S({ x: (a.x + b.x) / 2 - nx * 16 / k, y: (a.y + b.y) / 2 - ny * 16 / k }), sa = S(a), sb = S(b), sw = ui.sel && ui.sel.k === 'wall' && ui.sel.i === i, cl = i >= (B.walls || []).length;
        if (sw) o.push('<line x1="' + sa[0] + '" y1="' + sa[1] + '" x2="' + sb[0] + '" y2="' + sb[1] + '" stroke="' + ACC + '" stroke-width="5" stroke-linecap="round"/>');
        o.push('<circle cx="' + ms[0] + '" cy="' + ms[1] + '" r="10" fill="' + (sw ? ACC : '#fff') + '" stroke="' + (sw ? ACC : INK) + '" stroke-width="1.4"' + (cl ? ' stroke-dasharray="3 2"' : '') + '/><text x="' + ms[0] + '" y="' + (ms[1] + 4) + '" text-anchor="middle" font-size="10.5" font-weight="700" fill="' + (sw ? '#fff' : INK) + '">' + (i + 1) + '</text><circle cx="' + ms[0] + '" cy="' + ms[1] + '" r="18" fill="transparent" data-hit="hw:' + i + '" style="cursor:pointer"/>');
      });
      if (!pr && ui.tool === 'alignH') hv.forEach(function (a, i) {
        var b = hv[(i + 1) % hv.length], sa = S(a), sb = S(b);
        o.push('<line x1="' + sa[0] + '" y1="' + sa[1] + '" x2="' + sb[0] + '" y2="' + sb[1] + '" stroke="' + ACC + '" stroke-width="6" opacity=".35" stroke-linecap="round"/><line x1="' + sa[0] + '" y1="' + sa[1] + '" x2="' + sb[0] + '" y2="' + sb[1] + '" stroke="transparent" stroke-width="24" data-hit="he:' + i + '" style="cursor:pointer"/>');
      });
      var showLet = pr || ui.step === 'anchors' || doc.anchors.length;
      if (showLet) hv.forEach(function (v, i) {
        var p = S(v), dx = p[0] - cpt[0], dy = p[1] - cpt[1], dl = Math.hypot(dx, dy) || 1, lx = p[0] + dx / dl * 15, ly = p[1] + dy / dl * 15;
        var pick = ui.tool === 'anchorV' || ui.tool === 'p2pV' || ui.tool === 'anchorS', picked = !pr && ui.pickV === v.id;
        if (picked) o.push('<circle cx="' + p[0] + '" cy="' + p[1] + '" r="17" fill="rgba(35,70,211,.22)" stroke="' + ACC + '" stroke-width="3"/>');
        else if (pick) o.push('<circle cx="' + p[0] + '" cy="' + p[1] + '" r="12" fill="rgba(35,70,211,.14)" stroke="' + ACC + '" stroke-width="2"/>');
        o.push('<circle cx="' + p[0] + '" cy="' + p[1] + '" r="3" fill="' + INK + '"/><text x="' + lx + '" y="' + (ly + 4) + '" text-anchor="middle" font-size="12.5" font-weight="800" fill="' + (pr ? INK : ACC) + '" stroke="' + (pr ? '#fff' : '#FAF9F4') + '" stroke-width="3" paint-order="stroke">' + lt(i) + '</text>');
        if (pick) o.push('<circle cx="' + p[0] + '" cy="' + p[1] + '" r="26" fill="transparent" data-hit="hv:' + v.id + '" style="cursor:pointer"/>');
      });
      var tie = tiePoints(doc);
      if (showLet) hv.forEach(function (v) {
        var n = tie[v.id]; if (!n) return;
        var p = S(v), dx = p[0] - cpt[0], dy = p[1] - cpt[1], dl = Math.hypot(dx, dy) || 1, bx = p[0] - dx / dl * 15, by = p[1] - dy / dl * 15;
        o.push('<circle cx="' + bx.toFixed(1) + '" cy="' + by.toFixed(1) + '" r="9" fill="' + (pr ? INK : ACC) + '" stroke="#fff" stroke-width="1.6" pointer-events="none"/><text x="' + bx.toFixed(1) + '" y="' + (by + 4).toFixed(1) + '" text-anchor="middle" font-size="11" font-weight="800" fill="#fff" pointer-events="none">' + n + '</text>');
      });
      var E = elevInfo(doc), hbS = hs.reduce(function (m, q) { return [Math.min(m[0], q[0]), Math.min(m[1], q[1]), Math.max(m[2], q[0]), Math.max(m[3], q[1])]; }, [Infinity, Infinity, -Infinity, -Infinity]);
      var tinyH = Math.max(hbS[2] - hbS[0], hbS[3] - hbS[1]) < 140 + 12 * Math.max(0, hs.length - 4); /* мелкий дом: отметки — только на шаге «Уклон» (там схема приближается к дому) */
      if (E && (E.n || (!pr && ui.step === 'slope')) && (pr || ui.step === 'slope' || !tinyH)) {
        var marks = E.pts.map(function (p) {
          var sp = S(p), isHi = E.hi && E.hi.id === p.id && E.n >= 2, zs = ui.sel && ui.sel.k === 'corner' && ui.sel.id === p.id && !pr;
          var t = p.raw == null ? p.L + ': ?' : fmt(p.raw, E.dec), w0 = tw(t, 11), ii = hv.findIndex(function (q) { return q.id === p.id; }), pv0 = hv[(ii - 1 + hv.length) % hv.length], nv0 = hv[(ii + 1) % hv.length];
          var e1 = sub(p, pv0), e2 = sub(nv0, p), l1 = len(e1) || 1, l2 = len(e2) || 1, bx = -e1.x / l1 + e2.x / l2, by = -e1.y / l1 + e2.y / l2, bl = Math.hypot(bx, by) || 1; bx /= bl; by /= bl;
          if (!inPoly({ x: p.x + bx * 0.3, y: p.y + by * 0.3 }, hv)) { bx = -bx; by = -by; }
          var sx = Math.abs(bx) < 0.2 ? 0 : (bx > 0 ? 1 : -1), sy = Math.abs(by) < 0.2 ? 0 : (by > 0 ? -1 : 1);
          var lx = sp[0] + sx * (w0 / 2 + 6), ly = sp[1] + sy * 15, tw2 = isHi ? tw('ТОФ', 10.5) : 0;
          var x0 = Math.min(lx - w0 / 2, isHi ? lx + sx * (w0 / 2 + 3) - (sx < 0 ? tw2 : 0) : lx), x1 = Math.max(lx + w0 / 2, isHi ? lx + sx * (w0 / 2 + 3) + (sx >= 0 ? tw2 : 0) : lx);
          return { p: p, t: t, w0: w0, lx: lx, ly: ly, sx: sx || 1, isHi: isHi, zs: zs, tw2: tw2, box: [x0 - 3, ly - 11, x1 + 3, ly + 11] };
        });
        function hvS0() { return hv.map(function (v) { var q = S(v); return { x: q[0], y: q[1] }; }); }
        var hvS = hv.map(function (v) { var q = S(v); return { x: q[0], y: q[1] }; }), outH = function (qx, qy) { return !inPoly({ x: qx, y: qy }, hvS); };
        var obst = marks.map(function (m) { return m.box; }).concat(hv.map(function (v) { var q = S(v), dx = q[0] - cpt[0], dy = q[1] - cpt[1], dl = Math.hypot(dx, dy) || 1, lx = q[0] + dx / dl * 15, ly = q[1] + dy / dl * 15; return [Math.min(q[0], lx) - 9, Math.min(q[1], ly) - 9, Math.max(q[0], lx) + 9, Math.max(q[1], ly) + 9]; }));
        if (E.n >= 2 && E.dropMm > 0) {
          var A1 = S(E.hi), B1 = S(E.lo), vx = B1[0] - A1[0], vy = B1[1] - A1[1], vl = Math.hypot(vx, vy) || 1, ux = vx / vl, uy = vy / vl, ins = Math.min(48, vl * 0.24);
          var a5 = [A1[0] + ux * ins, A1[1] + uy * ins], b5 = [B1[0] - ux * ins, B1[1] - uy * ins], an5 = Math.atan2(uy, ux), dh = 12;
          o.push('<line x1="' + a5[0] + '" y1="' + a5[1] + '" x2="' + b5[0] + '" y2="' + b5[1] + '" stroke="' + INK + '" stroke-width="1.6" pointer-events="none"/><path d="M' + (b5[0] - Math.cos(an5 - 0.4) * dh) + ' ' + (b5[1] - Math.sin(an5 - 0.4) * dh) + 'L' + b5[0] + ' ' + b5[1] + 'L' + (b5[0] - Math.cos(an5 + 0.4) * dh) + ' ' + (b5[1] - Math.sin(an5 + 0.4) * dh) + 'Z" fill="' + INK + '" pointer-events="none"/>');
          var lab5 = 'Уклон ' + E.dropMm + ' мм · ' + fmt(E.pct, 1) + ' % · ' + fmt(E.deg, 1) + '°', labS = E.dropMm + ' мм · ' + fmt(E.deg, 1) + '°', lw5 = tw(lab5, 11), ra = rdAng(an5) * Math.PI / 180, cs5 = Math.cos(ra), sn5 = Math.sin(ra), best = null;
          [0.5, 0.42, 0.58, 0.34, 0.66, 0.26, 0.74].forEach(function (tt) { [1, -1, 2, -2].forEach(function (sd) {
            if (best && best.hit === 0) return;
            var cx5 = a5[0] + (b5[0] - a5[0]) * tt + Math.sin(ra) * 13 * sd, cy5 = a5[1] + (b5[1] - a5[1]) * tt - Math.cos(ra) * 13 * sd, lw5 = (best && best.hit > 0 && Math.abs(sd) === 2) ? tw(labS, 11) : tw(lab5, 11), hx5 = Math.abs(cs5) * lw5 / 2 + Math.abs(sn5) * 9, hy5 = Math.abs(sn5) * lw5 / 2 + Math.abs(cs5) * 9, hit = 0;
            for (var q5 = -1; q5 <= 1.0001; q5 += 0.125) [-8, 0, 8].forEach(function (dn) { var qx = cx5 + cs5 * q5 * lw5 / 2 - sn5 * dn, qy = cy5 + sn5 * q5 * lw5 / 2 + cs5 * dn; if (outH(qx, qy)) hit++; obst.forEach(function (bb) { if (qx > bb[0] && qx < bb[2] && qy > bb[1] && qy < bb[3]) hit++; }); });
            if (!best || hit < best.hit) best = { hit: hit, x: cx5, y: cy5, s: lw5 < tw(lab5, 11) };
          }); });
          if (best.hit > 0) { var lwS = tw(labS, 11); [0.5, 0.42, 0.58, 0.34, 0.66, 0.26, 0.74, 0.2, 0.8].forEach(function (tt) { [1, -1, 2, -2].forEach(function (sd) { if (best.hit === 0) return; var cx6 = a5[0] + (b5[0] - a5[0]) * tt + Math.sin(ra) * 13 * sd, cy6 = a5[1] + (b5[1] - a5[1]) * tt - Math.cos(ra) * 13 * sd, h6 = 0; for (var q6 = -1; q6 <= 1.0001; q6 += 0.125) [-8, 0, 8].forEach(function (dn) { var qx = cx6 + cs5 * q6 * lwS / 2 - sn5 * dn, qy = cy6 + sn5 * q6 * lwS / 2 + cs5 * dn; if (outH(qx, qy)) h6++; obst.forEach(function (bb) { if (qx > bb[0] && qx < bb[2] && qy > bb[1] && qy < bb[3]) h6++; }); }); if (h6 < best.hit) best = { hit: h6, x: cx6, y: cy6, s: true }; }); }); }
          if (best.hit === 0) o.push(txt(best.x, best.y, best.s ? labS : lab5, { fs: 11, fw: 700, bgc: pr ? '#fff' : '#FAF9F4', ang: rdAng(an5) }));
        }
        marks.forEach(function (m) {
          if (!m.isHi) return;
          var tx0 = m.lx + m.sx * (m.w0 / 2 + m.tw2 / 2 + 3), ty0 = m.ly, bxT = [tx0 - m.tw2 / 2 - 2, ty0 - 10, tx0 + m.tw2 / 2 + 2, ty0 + 10];
          var clash = marks.some(function (n) { if (n === m) return false; var b = n.box; return bxT[0] < b[2] && bxT[2] > b[0] && bxT[1] < b[3] && bxT[3] > b[1]; }) || !inPoly({ x: tx0, y: ty0 }, hvS0());
          if (clash) { var sy0 = m.ly > S(m.p)[1] ? 1 : -1; tx0 = m.lx; ty0 = m.ly + sy0 * 19; }
          m.tx = tx0; m.ty = ty0;
        });
        marks.forEach(function (m) {
          var miss = m.p.raw == null, ask = miss && !pr && ui.step === 'slope';
          o.push(txt(m.lx, m.ly, m.t, { fs: ask ? 12 : 11, fw: 700, c: ask ? ACC : (miss ? ERR : INK), bgc: '#fff', box: m.zs ? ACC : (ask ? ACC : (miss ? ERR : '#9C978B')) }));
          if (!pr && ui.step === 'slope') o.push('<rect x="' + (m.lx - m.w0 / 2 - 12).toFixed(1) + '" y="' + (m.ly - 20).toFixed(1) + '" width="' + (m.w0 + 24).toFixed(1) + '" height="40" fill="transparent" data-hit="hz:' + m.p.id + '" style="cursor:pointer"/>');
          if (m.isHi) o.push(txt(m.tx, m.ty, 'ТОФ', { fs: 10.5, fw: 800, c: '#fff', bgc: ACC }));
        });
      }
      if (!pr && (ui.step === 'house' || ui.step === 'slope') && ui.tool === 'select' && B) hv.forEach(function (v) { var sp = S(v); o.push('<circle cx="' + sp[0] + '" cy="' + sp[1] + '" r="' + (ui.step === 'slope' ? 26 : 16) + '" fill="transparent" data-hit="hz:' + v.id + '" style="cursor:pointer"/>'); });
      if (hsel && ui.tool === 'select') {
        var t0 = hv[2], t1 = hv[3 % hv.length], tm = { x: (t0.x + t1.x) / 2, y: (t0.y + t1.y) / 2 }, a3 = B.angle * Math.PI / 180, rp = S({ x: tm.x - Math.sin(a3) * 40 / k, y: tm.y + Math.cos(a3) * 40 / k }), tms = S(tm);
        o.push('<line x1="' + tms[0] + '" y1="' + tms[1] + '" x2="' + rp[0] + '" y2="' + rp[1] + '" stroke="' + ACC + '" stroke-width="1.5"/><circle cx="' + rp[0] + '" cy="' + rp[1] + '" r="9" fill="#fff" stroke="' + ACC + '" stroke-width="2.2"/><path d="M' + (rp[0] - 4) + ' ' + (rp[1] - 1) + 'a4 4 0 1 1 1 3" fill="none" stroke="' + ACC + '" stroke-width="1.6"/><circle cx="' + rp[0] + '" cy="' + rp[1] + '" r="22" fill="transparent" data-hit="rot" style="cursor:grab"/>');
      }
    }

    /* привязки */
    doc.anchors.forEach(function (an, idx) {
      var inf = anchorInfo(doc, an); if (inf.lost) return;
      var a = S(inf.V), f = S(inf.F), ang = Math.atan2(f[1] - a[1], f[0] - a[0]), sel = ui.sel && ui.sel.k === 'an' && ui.sel.id === an.id && !pr;
      var col = sel ? ACC : INK;
      if (inf.outside && inf.seg) { var e = inf.t < 0 ? S(inf.seg.a) : S(inf.seg.b); o.push('<line x1="' + e[0] + '" y1="' + e[1] + '" x2="' + f[0] + '" y2="' + f[1] + '" stroke="' + INK + '" stroke-width="1" stroke-dasharray="4 3"/>'); }
      o.push('<line x1="' + a[0] + '" y1="' + a[1] + '" x2="' + f[0] + '" y2="' + f[1] + '" stroke="' + col + '" stroke-width="' + (an.primary ? 1.3 : 1) + '"' + (an.kind === 'p2p' ? ' stroke-dasharray="6 2 1 2"' : '') + '/>' + tick(a[0], a[1], ang) + tick(f[0], f[1], ang));
      var mx = (a[0] + f[0]) / 2, my = (a[1] + f[1]) / 2, lx = mx + (an.lo ? an.lo.x : 0) * k, ly = my - (an.lo ? an.lo.y : 0) * k;
      if (Math.hypot(lx - mx, ly - my) > 4) o.push('<line x1="' + mx + '" y1="' + my + '" x2="' + lx + '" y2="' + ly + '" stroke="' + INK + '" stroke-width=".7"/><circle cx="' + mx + '" cy="' + my + '" r="1.8" fill="' + INK + '"/>');
      var mism = an.obs && Number.isFinite(an.obs.v) && Math.abs(an.obs.v - inf.dist) > 0.05;
      var who = an.src ? (idx + 1) + ')' : letterOf(doc.building, an.v), to = an.kind === 'p2p' ? 'V' + (doc.parcel.verts.findIndex(function (q) { return q.id === an.t; }) + 1) : (inf.seg ? inf.seg.n : '?');
      var lab = who + '→' + to + ': ' + fmt(inf.dist) + (mism ? ' ≠ замер ' + fmt(an.obs.v) : ''), lang = Math.abs(lx - mx) + Math.abs(ly - my) > 4 ? 0 : rdAng(ang);
      o.push(txt(lx, ly, lab, { fs: pr ? 11.5 : 12.5, fw: 800, c: col, box: mism ? ACC : (sel ? ACC : (pr ? null : '#C9C3B6')), bgc: '#fff', ang: lang }));
      if (!pr) { var hw5 = tw(lab, 12.5) + 24; o.push('<g transform="translate(' + lx.toFixed(1) + ',' + ly.toFixed(1) + ') rotate(' + lang.toFixed(1) + ')"><rect x="' + (-hw5 / 2).toFixed(1) + '" y="-22" width="' + hw5.toFixed(1) + '" height="44" fill="transparent" data-hit="al:' + an.id + '" style="cursor:pointer"/></g>'); }
      if (!pr) o.push('<line x1="' + a[0] + '" y1="' + a[1] + '" x2="' + f[0] + '" y2="' + f[1] + '" stroke="transparent" stroke-width="18" data-hit="an:' + an.id + '"/>');
    });
    var oNoHit = !pr && ui.step && ui.step !== 'objects'; /* v3: объекты нажимаются только на шаге «Объекты» */
    if (!pr) low.forEach(function (ob) { o.push(renderObj(ob, S, k, ui, { phase: 'top', noHit: oNoHit })); });
    high.forEach(function (ob) { o.push(renderObj(ob, S, k, ui, { noHit: oNoHit })); });

    if (!pr && (ui.tool === 'anchorV' || ui.tool === 'p2pV')) doc.objects.forEach(function (ob) {
      objAnchors(ob).forEach(function (q) { var p = S(q); o.push('<rect x="' + (p[0] - 6) + '" y="' + (p[1] - 6) + '" width="12" height="12" fill="rgba(78,110,122,.25)" stroke="' + WATER + '" stroke-width="1.8"/><rect x="' + (p[0] - 16) + '" y="' + (p[1] - 16) + '" width="32" height="32" fill="transparent" data-hit="op:' + ob.id + ':' + q.id + '" style="cursor:pointer"/>'); });
    });
    if (!pr && ui.tool === 'lineObj2' && ui.p1) { var p1 = S(ui.p1); o.push('<circle cx="' + p1[0] + '" cy="' + p1[1] + '" r="7" fill="' + ACC + '"/>'); }
    if (!pr && ui.calib) ui.calib.forEach(function (c, i) { var p = S(c); o.push('<path d="M' + (p[0] - 10) + ' ' + p[1] + 'H' + (p[0] + 10) + 'M' + p[0] + ' ' + (p[1] - 10) + 'V' + (p[1] + 10) + '" stroke="' + ACC + '" stroke-width="2"/><text x="' + (p[0] + 10) + '" y="' + (p[1] - 8) + '" font-size="11" font-weight="700" fill="' + ACC + '">' + (i + 1) + '</text>'); });
    o.push('</svg>');
    return o.join('');
  }

  /* ---------- Акт: схема для печати ----------
     Подписи не рисуются сразу, а собираются и раскладываются так, чтобы не налезать друг на друга:
     сначала на привычное место, потом в соседние позиции, а если места нет — в стороне с выноской.
     Если дом на листе мелкий (большой участок), буква угла и отметка ставятся в одну рамку («H −1000»). */
  var MEAS = null;
  function measure(t, fs, fw) {
    try { if (!MEAS && typeof document !== 'undefined') MEAS = document.createElement('canvas').getContext('2d'); } catch (e) { MEAS = null; }
    if (MEAS) { MEAS.font = (fw || 500) + ' ' + fs + 'px Onest, Arial, sans-serif'; return MEAS.measureText(String(t)).width; }
    return String(t).length * fs * 0.56;
  }
  function wrap(t, fs, fw, maxW) {
    if (measure(t, fs, fw) <= maxW) return [t];
    var ws = String(t).split(' '), out = [], cur = '';
    ws.forEach(function (w) { var nx = cur ? cur + ' ' + w : w; if (cur && measure(nx, fs, fw) > maxW) { out.push(cur); cur = w; } else cur = nx; });
    if (cur) out.push(cur);
    return out;
  }
  function obb(cx, cy, hw, hh, ang) { var a = (ang || 0) * Math.PI / 180; return { c: { x: cx, y: cy }, hw: hw, hh: hh, u: { x: Math.cos(a), y: Math.sin(a) }, v: { x: -Math.sin(a), y: Math.cos(a) } }; }
  function obbHit(A, B, pad) {
    var ax = [A.u, A.v, B.u, B.v], d = sub(B.c, A.c);
    for (var i = 0; i < 4; i++) {
      var q = ax[i], ra = A.hw * Math.abs(dot(A.u, q)) + A.hh * Math.abs(dot(A.v, q)), rb = B.hw * Math.abs(dot(B.u, q)) + B.hh * Math.abs(dot(B.v, q));
      if (Math.abs(dot(d, q)) >= ra + rb + (pad || 0)) return false;
    }
    return true;
  }
  function obbSeg(A, p, q) {
    var lp = { x: dot(sub(p, A.c), A.u), y: dot(sub(p, A.c), A.v) }, lq = { x: dot(sub(q, A.c), A.u), y: dot(sub(q, A.c), A.v) };
    var t0 = 0, t1 = 1, dx = lq.x - lp.x, dy = lq.y - lp.y, P = [-dx, dx, -dy, dy], Q = [lp.x + A.hw, A.hw - lp.x, lp.y + A.hh, A.hh - lp.y];
    for (var i = 0; i < 4; i++) {
      if (Math.abs(P[i]) < 1e-12) { if (Q[i] < 0) return false; }
      else { var r = Q[i] / P[i]; if (P[i] < 0) { if (r > t1) return false; if (r > t0) t0 = r; } else { if (r < t0) return false; if (r < t1) t1 = r; } }
    }
    return t0 <= t1;
  }
  function obbDist(A, x, y) { var d = sub({ x: x, y: y }, A.c), lx = Math.max(0, Math.abs(dot(d, A.u)) - A.hw), ly = Math.max(0, Math.abs(dot(d, A.v)) - A.hh); return Math.hypot(lx, ly); }
  function obbPts(A) { return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(function (s) { return { x: A.c.x + A.u.x * A.hw * s[0] + A.v.x * A.hh * s[1], y: A.c.y + A.u.y * A.hw * s[0] + A.v.y * A.hh * s[1] }; }); }
  function sbox(pts) { var b = [Infinity, Infinity, -Infinity, -Infinity]; pts.forEach(function (q) { b[0] = Math.min(b[0], q[0]); b[1] = Math.min(b[1], q[1]); b[2] = Math.max(b[2], q[0]); b[3] = Math.max(b[3], q[1]); }); return b; }
  var LEAD = '#77736A';
  function Lab(R) { this.R = R; this.items = []; this.obs = []; this.segs = []; this.placed = []; }
  Lab.prototype.ob = function (x0, y0, x1, y1, own) { this.obs.push({ b: obb((x0 + x1) / 2, (y0 + y1) / 2, Math.abs(x1 - x0) / 2, Math.abs(y1 - y0) / 2, 0), own: own }); };
  Lab.prototype.ln = function (p, q, w, own) { this.segs.push({ p: { x: p[0], y: p[1] }, q: { x: q[0], y: q[1] }, w: w == null ? 1 : w, own: own }); };
  Lab.prototype.add = function (o) { o.i = this.items.length; this.items.push(o); return o; };
  Lab.prototype.cost = function (B, o, lead) {
    var c = 0, R = this.R;
    obbPts(B).forEach(function (p) { if (p.x < R[0] + 1 || p.x > R[2] - 1 || p.y < R[1] + 1 || p.y > R[3] - 1) c += 2500; });
    this.placed.forEach(function (P) {
      if (obbHit(B, P.B, 1.6)) c += 1000;
      if (lead && obbSeg(P.B, lead[0], lead[1])) c += 450;
      if (P.lead && obbSeg(B, P.lead[0], P.lead[1])) c += 450;
      if (lead && P.lead && properX(lead[0], lead[1], P.lead[0], P.lead[1])) c += 500; /* выноски не перекрещиваются */
    });
    this.obs.forEach(function (O) { if (O.own != null && O.own === o.own) return; if (obbHit(B, O.b, 0.6)) c += 360; if (lead && obbSeg(O.b, lead[0], lead[1]) && O.own !== o.own) c += 40; });
    this.segs.forEach(function (S) { if (S.own != null && S.own === o.own) return; if (obbSeg(B, S.p, S.q)) c += 22 * S.w; });
    /* подпись угла без выноски должна быть ближе к своему углу, чем к соседним, — иначе её легко отнести не к тому углу */
    if (o.rivals && !lead) { var dOwn = obbDist(B, o.x, o.y); o.rivals.forEach(function (q) { if (obbDist(B, q[0], q[1]) < dOwn - 0.5) c += 260; }); }
    return c;
  };
  Lab.prototype.place = function () {
    var self = this, out = [];
    this.items.slice().sort(function (a, b) { return (b.prio || 0) - (a.prio || 0) || a.i - b.i; }).forEach(function (o) {
      var lines = [].concat(o.t), fs = o.fs || 10, px = (o.bg || o.box) ? 2.6 : 1, py = (o.bg || o.box) ? 1.4 : 0.6;
      var w = Math.max.apply(null, lines.map(function (s) { return measure(s, fs, o.fw || 500); })) + 2 * px, h = lines.length * fs * 1.16 + 2 * py, best = null;
      var cands = o.cf ? o.cf(w, h) : [{ dx: 0, dy: 0, a: 0, r: 0 }];
      cands.forEach(function (cd) {
        var B = obb(o.x + cd.dx, o.y + cd.dy, w / 2, h / 2, cd.a || 0), c = (cd.r || 0) + self.cost(B, o, null);
        if (!best || c < best.c) best = { c: c, B: B, a: cd.a || 0 };
      });
      if (o.lead && best.c >= 300) {
        var rings = [14, 22, 32, 44, 58, 74, 92, 114, 140, 172, 210];
        for (var ri = 0; ri < rings.length; ri++) {
          var r = rings[ri];
          for (var kk = 0; kk < 24; kk++) {
            var an = kk * Math.PI / 12, ux = Math.cos(an), uy = Math.sin(an), B = obb(o.x + ux * (r + w / 2), o.y + uy * (r + h / 2), w / 2, h / 2, 0);
            var e = { x: Math.max(B.c.x - w / 2, Math.min(B.c.x + w / 2, o.x)), y: Math.max(B.c.y - h / 2, Math.min(B.c.y + h / 2, o.y)) }, L = [{ x: o.x, y: o.y }, e];
            var c = self.cost(B, o, L) + r * 1.4 + 50;
            if (c < best.c) best = { c: c, B: B, a: 0, lead: L };
          }
          if (best.lead && best.c < 300) break;
        }
      }
      self.placed.push({ B: best.B, lead: best.lead, o: o });
      if (best.lead) self.segs.push({ p: best.lead[0], q: best.lead[1], w: 0.6 });
      out.push({ p: o.prio || 0, i: o.i, s: self.svg(o, best, lines, fs) });
    });
    /* рисуем от второстепенных к главным: буквы углов и привязки всегда поверх */
    return out.sort(function (a, b) { return a.p - b.p || a.i - b.i; }).map(function (q) { return q.s; }).join('');
  };
  Lab.prototype.svg = function (o, b, lines, fs) {
    var B = b.B, s = '', halo = !(o.bg || o.box);
    if (b.lead) { var e = b.lead[1]; s += '<line x1="' + o.x.toFixed(1) + '" y1="' + o.y.toFixed(1) + '" x2="' + e.x.toFixed(1) + '" y2="' + e.y.toFixed(1) + '" stroke="' + LEAD + '" stroke-width=".6"/>' + (o.dot === false ? '' : '<circle cx="' + o.x.toFixed(1) + '" cy="' + o.y.toFixed(1) + '" r="1.4" fill="' + LEAD + '"/>'); }
    s += '<g transform="translate(' + B.c.x.toFixed(1) + ',' + B.c.y.toFixed(1) + ') rotate(' + (b.a || 0).toFixed(1) + ')">';
    if (!halo) s += '<rect x="' + (-B.hw).toFixed(1) + '" y="' + (-B.hh).toFixed(1) + '" width="' + (2 * B.hw).toFixed(1) + '" height="' + (2 * B.hh).toFixed(1) + '" rx="1.6" fill="' + (o.bg || '#fff') + '"' + (o.box ? ' stroke="' + o.box + '" stroke-width="' + (o.bw || 0.7) + '"' : '') + '/>';
    lines.forEach(function (ln, i) {
      var y = -B.hh + (halo ? 0.6 : 1.4) + fs * 0.93 + i * fs * 1.16;
      s += '<text x="0" y="' + y.toFixed(1) + '" text-anchor="middle" font-size="' + fs + '" font-weight="' + (o.fw || 500) + '" fill="' + (o.c || INK) + '"' + (halo ? ' stroke="#fff" stroke-width="2.6" stroke-linejoin="round" paint-order="stroke"' : '') + '>' + esc(ln) + '</text>';
    });
    return s + '</g>';
  };
  /* кандидаты для подписи у точки: справа, слева, сверху, снизу и по диагоналям */
  function ptCands(gap) { return function (w, h) { var g = gap || 10; return [[1, -0.6, 0], [1, 0.6, 4], [-1, -0.6, 6], [-1, 0.6, 8], [0, -1, 10], [0, 1, 12], [1, 0, 14], [-1, 0, 16]].map(function (q) { return { dx: q[0] * (g + w / 2), dy: q[1] === 0 ? 0 : q[1] * (Math.abs(q[0]) ? g * 0.6 + h / 2 : g + h / 2), a: 0, r: q[2] }; }); }; }
  /* кандидаты вдоль линии (a→b, экранные координаты): по середине и смещаясь к концам, по обе стороны.
     Смещения — от середины линии: у подписи x, y = середина. */
  function mid(a, b) { return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; }
  function alongCands(a, b, off, ts, rk) {
    var ang = Math.atan2(b[1] - a[1], b[0] - a[0]), ra = rdAng(ang), nx = -Math.sin(ang), ny = Math.cos(ang), L = Math.hypot(b[0] - a[0], b[1] - a[1]), m = mid(a, b);
    return function (w, h) {
      var r = [];
      (ts || [0.5, 0.4, 0.6, 0.3, 0.7]).forEach(function (t, i) {
        (off == null ? [0] : [].concat(off)).forEach(function (o, j) {
          var d = o === 0 ? 0 : (o > 0 ? 1 : -1) * (Math.abs(o) + h / 2), cx = a[0] + (b[0] - a[0]) * t + nx * d, cy = a[1] + (b[1] - a[1]) * t + ny * d;
          r.push({ dx: cx - m[0], dy: cy - m[1], a: ra, r: i * 5 + j * 3 + (w + 6 > L ? (rk == null ? 200 : rk) : 0) });
        });
      });
      return r;
    };
  }
  /* сторона размерной линии стены: наружу; если прямо снаружи стоит другая стена дома (вырез, «карман») — внутрь дома */
  function dimSide(hv, i, off, clear) {
    var n = hv.length, a = hv[i], b = hv[(i + 1) % n], d = sub(b, a), L = len(d); if (L < 1e-6 || n < 5) return 1;
    var nx = d.y / L, ny = -d.x / L; if (polyArea(hv) <= 0) { nx = -nx; ny = -ny; }
    for (var t = 0.25; t <= 0.751; t += 0.25) {
      var p = { x: a.x + d.x * t, y: a.y + d.y * t }, q = { x: p.x + nx * clear, y: p.y + ny * clear };
      for (var j = 0; j < n; j++) { if (j === i) continue; var c = hv[j], e = hv[(j + 1) % n]; if (properX(p, q, c, e) || segDist(q, c, e) < 1e-6) return -1; }
    }
    return 1;
  }

  /* одна схема на весь лист (без отдельного фрагмента): весь участок, подписи — с выносками */
  function printLayout(doc, W, H, pad) {
    var bd = bounds(doc, false), k = Math.min((W - 2 * pad) / Math.max(bd.x1 - bd.x0, 0.5), (H - 2 * pad) / Math.max(bd.y1 - bd.y0, 0.5));
    return { mv: { x: 0, y: 0, w: W, h: H, k: k, cx: (bd.x0 + bd.x1) / 2, cy: (bd.y0 + bd.y1) / 2 } };
  }

  function objLines(ob, fs) {
    var c = OBJ[ob.type], t = (ob.name || c.n) + stSuf(ob);
    if (ob.type === 'tree') t += ' ⌀' + fmt(ob.d, 1) + ' м';
    if (c.gate) t += ' ' + fmt(Math.hypot(ob.x2 - ob.x, ob.y2 - ob.y), 1) + ' м';
    var r = wrap(t, fs, 500, 150);
    if (c.k === 'slabs') { var z = slabSize(ob); r.push((ob.rows * ob.cols) + ' шт · ' + fmt(z.w, 2) + ' × ' + fmt(z.h, 2) + ' м'); }
    return r;
  }

  /* схема акта: геометрия — строкой, подписи — в раскладчик L */
  function planPrint(doc, V, L) {
    var k = V.k, S = function (p) { return [V.x + V.w / 2 + (p.x - V.cx) * k, V.y + V.h / 2 - (p.y - V.cy) * k]; };
    var o = [], ui = { mode: 'print' }, low = [], high = [];
    doc.objects.forEach(function (ob) { var kk = (OBJ[ob.type] || {}).k; (kk === 'pt' || kk === 'line' || kk === 'text' ? high : low).push(ob); });
    low.forEach(function (ob) {
      o.push(renderObj(ob, S, k, ui, { noName: true, noHit: true }));
      var pts = objPts(ob).map(S), bx = sbox(pts), bw = bx[2] - bx[0], bh = bx[3] - bx[1], c = S(ob);
      if (bw < 70 && bh < 70) L.ob(bx[0], bx[1], bx[2], bx[3], ob.id);
      L.add({ t: objLines(ob, 9), fs: 9, fw: 500, x: c[0], y: c[1], lead: true, own: ob.id, prio: 3, cf: function (w, h) {
        var fits = w + 4 < bw && h + 2 < bh;
        return [{ dx: 0, dy: 0, a: 0, r: fits ? 0 : 320 }, { dx: 0, dy: -(bh / 2 + h / 2 + 3), r: 8 }, { dx: 0, dy: bh / 2 + h / 2 + 3, r: 10 }, { dx: bw / 2 + w / 2 + 4, dy: 0, r: 12 }, { dx: -(bw / 2 + w / 2 + 4), dy: 0, r: 14 }];
      } });
    });

    /* участок */
    var P = doc.parcel, pv = P.verts;
    if (pv.length) {
      o.push('<' + (P.closed ? 'polygon' : 'polyline') + ' points="' + pv.map(S).map(function (q) { return q[0].toFixed(1) + ',' + q[1].toFixed(1); }).join(' ') + '" fill="none" stroke="' + INK + '" stroke-width="2" stroke-dasharray="15 4 3 4" stroke-linejoin="round"/>');
      segs(P).forEach(function (s) {
        var a = S(s.a), b = S(s.b), Ls = Math.hypot(b[0] - a[0], b[1] - a[1]); L.ln(a, b, 3, 'side' + s.n);
        var nw = P.closed && pv.length > 2 ? inwardNormal(P, s).n : { x: 0, y: 1 }, nsx = nw.x, nsy = -nw.y; /* внутрь участка, на листе */
        var ang = Math.atan2(b[1] - a[1], b[0] - a[0]), nx = -Math.sin(ang), ny = Math.cos(ang), side = (nx * nsx + ny * nsy) >= 0 ? 1 : -1;
        var lbl = s.n + (s.label ? ' · ' + s.label : '');
        if (Ls < 4) return;
        L.add({ t: fmt(s.len) + ' м', fs: 9.5, fw: 500, x: mid(a, b)[0], y: mid(a, b)[1], own: 'side' + s.n, prio: 4, cf: alongCands(a, b, [side * 6, side * 14, side * 24], [0.5, 0.4, 0.6, 0.3, 0.7, 0.2, 0.8], 0) });
        L.add({ t: lbl, fs: 9.5, fw: 700, c: '#4A473F', x: mid(a, b)[0], y: mid(a, b)[1], own: 'side' + s.n, prio: 5, cf: alongCands(a, b, [-side * 7, -side * 15, -side * 25], [0.5, 0.4, 0.6, 0.3, 0.7, 0.2, 0.8, 0.12, 0.88], 0) });
      });
    }

    /* дом */
    var B = doc.building, hv = B ? houseWorld(B) : [], hs = hv.map(S), E = B ? elevInfo(doc) : null;
    if (B) {
      o.push('<polygon points="' + hs.map(function (q) { return q[0].toFixed(1) + ',' + q[1].toFixed(1); }).join(' ') + '" fill="url(#patp)" stroke="' + INK + '" stroke-width="2.2" stroke-linejoin="miter"/>');
      hs.forEach(function (q, i) { L.ln(q, hs[(i + 1) % hs.length], 2, 'house'); });
      /* мелкий дом на большом участке: буква угла и отметка — в одной рамке («H −1000»), кружки точек привязки меньше */
      var hb = sbox(hs), compact = Math.max(hb[2] - hb[0], hb[3] - hb[1]) < 150 + 12 * Math.max(0, hv.length - 4), joinEl = compact && E && E.n > 0;
      var bis = function (i) { /* наружу от угла, на листе */
        var p = hv[i], a = hv[(i - 1 + hv.length) % hv.length], c = hv[(i + 1) % hv.length], e1 = sub(p, a), e2 = sub(c, p), l1 = len(e1) || 1, l2 = len(e2) || 1;
        var bx = -e1.x / l1 + e2.x / l2, by = -e1.y / l1 + e2.y / l2, bl = Math.hypot(bx, by) || 1; bx /= bl; by /= bl;
        if (inPoly({ x: p.x + bx * 0.05, y: p.y + by * 0.05 }, hv)) { bx = -bx; by = -by; }
        return { x: bx, y: -by };
      };
      {
        /* размеры стен */
        var hccw = polyArea(hv) > 0, edges = B.shape === 'rect' ? [2, 3] : hv.map(function (_, i) { return i; });
        edges.forEach(function (i) {
          var a = hv[i], b = hv[(i + 1) % hv.length], d = sub(b, a), Lw = len(d); if (Lw < 0.05) return;
          var nx = d.y / Lw, ny = -d.x / Lw, ds = dimSide(hv, i, 15 / k, 31 / k); if (!hccw) { nx = -nx; ny = -ny; } nx *= ds; ny *= ds;
          var off = 15 / k, a2 = S({ x: a.x + nx * off, y: a.y + ny * off }), b2 = S({ x: b.x + nx * off, y: b.y + ny * off }), sa = S(a), sb = S(b), ang = Math.atan2(b2[1] - a2[1], b2[0] - a2[0]);
          o.push('<path d="M' + sa[0].toFixed(1) + ' ' + sa[1].toFixed(1) + 'L' + (a2[0] + (a2[0] - sa[0]) * 0.18).toFixed(1) + ' ' + (a2[1] + (a2[1] - sa[1]) * 0.18).toFixed(1) + 'M' + sb[0].toFixed(1) + ' ' + sb[1].toFixed(1) + 'L' + (b2[0] + (b2[0] - sb[0]) * 0.18).toFixed(1) + ' ' + (b2[1] + (b2[1] - sb[1]) * 0.18).toFixed(1) + '" stroke="' + INK + '" stroke-width=".5" opacity=".7"/><line x1="' + a2[0].toFixed(1) + '" y1="' + a2[1].toFixed(1) + '" x2="' + b2[0].toFixed(1) + '" y2="' + b2[1].toFixed(1) + '" stroke="' + INK + '" stroke-width=".8"/>' + tick(a2[0], a2[1], ang).replace('stroke-width="1.4"', 'stroke-width="1"') + tick(b2[0], b2[1], ang).replace('stroke-width="1.4"', 'stroke-width="1"'));
          L.ln(a2, b2, 0.4, 'dim' + i);
          L.add({ t: fmt(Lw), fs: compact ? 8.5 : 9, fw: 500, bg: '#fff', x: mid(a2, b2)[0], y: mid(a2, b2)[1], lead: true, own: 'dim' + i, prio: 6, cf: alongCands(a2, b2, [0], [0.5, 0.36, 0.64, 0.25, 0.75], 60) });
        });
        /* углы, буквы, точки привязки */
        var tie = tiePoints(doc);
        hv.forEach(function (v, i) {
          var q = hs[i], d = bis(i);
          o.push('<circle cx="' + q[0].toFixed(1) + '" cy="' + q[1].toFixed(1) + '" r="2.3" fill="' + INK + '"/>');
          L.ob(q[0] - 3, q[1] - 3, q[0] + 3, q[1] + 3, 'c' + i);
          if (tie[v.id]) {
            var tr = compact ? 5.2 : 7, tq = [q[0] - d.x * (compact ? 9 : 13), q[1] - d.y * (compact ? 9 : 13)];
            o.push('<circle cx="' + tq[0].toFixed(1) + '" cy="' + tq[1].toFixed(1) + '" r="' + tr + '" fill="' + INK + '" stroke="#fff" stroke-width="1"/><text x="' + tq[0].toFixed(1) + '" y="' + (tq[1] + (compact ? 2.5 : 3.3)).toFixed(1) + '" text-anchor="middle" font-size="' + (compact ? 7 : 9) + '" font-weight="800" fill="#fff">' + tie[v.id] + '</text>');
            L.ob(tq[0] - tr - 1, tq[1] - tr - 1, tq[0] + tr + 1, tq[1] + tr + 1, 'tie');
          }
          if (!joinEl) L.add({ t: lt(i), fs: 10.5, fw: 800, x: q[0], y: q[1], own: 'c' + i, prio: 10, rivals: hs.filter(function (_, j) { return j !== i; }), cf: function (w, h) { return [8, 12, 17].map(function (g, j) { return { dx: d.x * (g + w / 2 - 2), dy: d.y * (g + h / 2 - 2), r: j * 6 }; }).concat([{ dx: (d.x >= 0 ? 1 : -1) * (7 + w / 2), dy: 0, r: 20 }, { dx: 0, dy: (d.y >= 0 ? 1 : -1) * (7 + h / 2), r: 22 }]); } });
        });
        /* отметки углов: от ТОФ, мм, в рамке */
        if (E && E.n) {
          E.pts.forEach(function (p, i) {
            var q = hs[i], d = bis(i), isHi = E.n >= 2 && E.hi.id === p.id, miss = p.raw == null;
            var t = miss ? '?' : (E.n >= 2 ? relMm(p.rel) : fmt(p.raw, E.dec)); if (isHi) t = 'ТОФ ' + t;
            if (joinEl) t = lt(i) + '\u00A0\u00A0' + t;
            L.add({ t: t, fs: 8.5, fw: joinEl ? 800 : 700, prio: joinEl ? 9 : 7, rivals: hs.filter(function (_, j) { return j !== i; }), c: isHi ? '#fff' : (miss ? ERR : INK), bg: isHi ? ACC : '#fff', box: isHi ? ACC : (miss ? ERR : '#77736A'), bw: 0.7, x: q[0], y: q[1], lead: true, own: 'c' + i, cf: function (w, h) {
              var sx = d.x >= 0 ? 1 : -1, sy = d.y >= 0 ? 1 : -1, r = [];
              [[sx, sy, 0], [sx, -sy, 30], [-sx, sy, 34], [-sx, -sy, 60]].forEach(function (z) { [6, 12].forEach(function (g, j) { r.push({ dx: z[0] * (g + w / 2), dy: z[1] * (g * 0.7 + h / 2), r: z[2] + j * 8 }); }); });
              return r;
            } });
          });
          if (E.n >= 2 && E.dropMm > 0) {
            var A1 = S(E.hi), B1 = S(E.lo), vx = B1[0] - A1[0], vy = B1[1] - A1[1], vl = Math.hypot(vx, vy) || 1, ux = vx / vl, uy = vy / vl, ins = Math.min(34, vl * 0.2);
            var a5 = [A1[0] + ux * ins, A1[1] + uy * ins], b5 = [B1[0] - ux * ins, B1[1] - uy * ins], an5 = Math.atan2(uy, ux), dh = 7;
            o.push('<line x1="' + a5[0].toFixed(1) + '" y1="' + a5[1].toFixed(1) + '" x2="' + b5[0].toFixed(1) + '" y2="' + b5[1].toFixed(1) + '" stroke="' + ACC + '" stroke-width="1.1"/><path d="M' + (b5[0] - Math.cos(an5 - 0.38) * dh).toFixed(1) + ' ' + (b5[1] - Math.sin(an5 - 0.38) * dh).toFixed(1) + 'L' + b5[0].toFixed(1) + ' ' + b5[1].toFixed(1) + 'L' + (b5[0] - Math.cos(an5 + 0.38) * dh).toFixed(1) + ' ' + (b5[1] - Math.sin(an5 + 0.38) * dh).toFixed(1) + 'Z" fill="' + ACC + '"/>');
            L.ln(a5, b5, 1.4, 'slope');
            var sm = [(a5[0] + b5[0]) / 2, (a5[1] + b5[1]) / 2];
            L.add({ t: 'уклон ' + E.dropMm + ' мм · ' + fmt(E.pct, 1) + ' %', fs: 8, fw: 700, c: ACC, bg: '#fff', x: sm[0], y: sm[1], lead: true, own: 'slope', prio: 6, cf: alongCands(a5, b5, [4, -4], [0.5, 0.4, 0.6], 80) });
          }
        }
      }
    }

    /* привязки */
    doc.anchors.forEach(function (an) {
      var inf = anchorInfo(doc, an); if (inf.lost) return;
      var a = S(inf.V), f = S(inf.F), ang = Math.atan2(f[1] - a[1], f[0] - a[0]);
      if (inf.outside && inf.seg) { var e = inf.t < 0 ? S(inf.seg.a) : S(inf.seg.b); o.push('<line x1="' + e[0].toFixed(1) + '" y1="' + e[1].toFixed(1) + '" x2="' + f[0].toFixed(1) + '" y2="' + f[1].toFixed(1) + '" stroke="' + INK + '" stroke-width=".8" stroke-dasharray="4 3"/>'); }
      o.push('<line x1="' + a[0].toFixed(1) + '" y1="' + a[1].toFixed(1) + '" x2="' + f[0].toFixed(1) + '" y2="' + f[1].toFixed(1) + '" stroke="' + INK + '" stroke-width="' + (an.primary ? 1.1 : 0.8) + '"' + (an.kind === 'p2p' ? ' stroke-dasharray="6 2 1 2"' : '') + '/>' + tick(a[0], a[1], ang).replace('stroke-width="1.4"', 'stroke-width="1.1"') + tick(f[0], f[1], ang).replace('stroke-width="1.4"', 'stroke-width="1.1"'));
      L.ln(a, f, 0.8, 'an' + an.id);
      var who = an.src ? 'объект' : letterOf(doc.building, an.v), to = an.kind === 'p2p' ? 'V' + (doc.parcel.verts.findIndex(function (q) { return q.id === an.t; }) + 1) : (inf.seg ? inf.seg.n : '?');
      var am = mid(a, f), base = alongCands(a, f, [0, 5, -5], [0.5, 0.4, 0.6, 0.3, 0.7], 150);
      L.add({ t: who + '→' + to + ': ' + fmt(inf.dist), fs: 9.5, fw: 800, bg: '#fff', x: am[0], y: am[1], lead: true, own: 'an' + an.id, prio: 8, cf: function (w, h) {
        return base(w, h).concat(ptCands(6)(w, h).map(function (c) { return { dx: c.dx, dy: c.dy, a: 0, r: c.r + 90 }; }));
      } });
    });

    /* точки, линии, подписи */
    high.forEach(function (ob) {
      var c = OBJ[ob.type];
      if (c.k === 'text') { var tp = S(ob); L.add({ t: ob.name || 'Подпись', fs: 10.5, fw: 600, x: tp[0], y: tp[1], lead: true, prio: 7, cf: function () { return [{ dx: 0, dy: 0, r: 0 }]; } }); return; }
      o.push(renderObj(ob, S, k, ui, { noName: true, noHit: true }));
      if (c.k === 'pt') { var p = S(ob); L.ob(p[0] - 9, p[1] - 9, p[0] + 9, p[1] + 9, ob.id); L.add({ t: objLines(ob, 9), fs: 9, fw: 500, x: p[0], y: p[1], lead: true, own: ob.id, prio: 6, cf: ptCands(12) }); return; }
      if (c.k === 'line') {
        var a = S({ x: ob.x, y: ob.y }), b = S({ x: ob.x2, y: ob.y2 }); L.ln(a, b, 2, ob.id);
        var mid2 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], base2 = alongCands(a, b, [6, -6], [0.5, 0.35, 0.65, 0.2, 0.8], 120);
        L.add({ t: objLines(ob, 9), fs: 9, fw: 500, x: mid2[0], y: mid2[1], lead: true, own: ob.id, prio: 4, cf: base2 });
      }
    });
    return o.join('');
  }

  function drawPrint(doc, W, H) {
    ACC = window.OT_ACC || '#2346D3';
    var lay = printLayout(doc, W, H, 26), o = [];
    o.push('<svg xmlns="http://www.w3.org/2000/svg" width="100%" viewBox="0 0 ' + W + ' ' + H + '" font-family="Onest, Arial, sans-serif" style="display:block">' + DEFS + '<rect width="' + W + '" height="' + H + '" fill="#fff"/>');
    var mv = lay.mv, L1 = new Lab([mv.x, mv.y, mv.x + mv.w, mv.y + mv.h]);
    o.push(planPrint(doc, mv, L1));
    o.push(L1.place());
    o.push('</svg>');
    return o.join('');
  }

  function legendSvg(doc) {
    var rows = [], ref = doc.building ? ({ walls: 'наружные стены', foundation: 'фундамент', other: doc.building.refNote || 'другое' }[doc.building.ref]) : '';
    rows.push({ t: 'Граница участка', f: function (y) { return '<line x1="6" y1="' + y + '" x2="46" y2="' + y + '" stroke="' + INK + '" stroke-width="2.2" stroke-dasharray="16 4 3 4"/>'; } });
    if (doc.building) rows.push({ t: 'Контур дома (' + ref + ')', f: function (y) { return '<rect x="10" y="' + (y - 7) + '" width="32" height="14" fill="url(#patp)" stroke="' + INK + '" stroke-width="2"/>'; } });
    var EL = elevInfo(doc);
    if (EL && EL.n >= 2) rows.push({ t: 'Отметка угла от ТОФ, мм (минус — ниже)', f: function (y) { return '<rect x="10" y="' + (y - 8) + '" width="32" height="16" rx="2" fill="#fff" stroke="#77736A" stroke-width=".8"/><text x="26" y="' + (y + 4) + '" text-anchor="middle" font-size="9.5" font-weight="700" fill="' + INK + '">−135</text>'; } });
    else if (EL && EL.n) rows.push({ t: 'Отметка угла — ' + EL.modeText, f: function (y) { return '<rect x="10" y="' + (y - 8) + '" width="32" height="16" rx="2" fill="#fff" stroke="#77736A" stroke-width=".8"/><text x="26" y="' + (y + 4) + '" text-anchor="middle" font-size="9.5" font-weight="700" fill="' + INK + '">' + (EL.unit === 'м' ? '152,300' : '1415') + '</text>'; } });
    if (EL && EL.n >= 2) { rows.push({ t: 'ТОФ — отсчёт верха фундамента (наивысший угол)', f: function (y) { return '<rect x="8" y="' + (y - 8) + '" width="36" height="16" rx="2" fill="' + ACC + '"/><text x="26" y="' + (y + 4) + '" text-anchor="middle" font-size="9" font-weight="800" fill="#fff">ТОФ ±0</text>'; } }); rows.push({ t: 'Уклон ' + EL.dropMm + ' мм · ' + fmt(EL.pct, 1) + ' % · ' + fmt(EL.deg, 1) + '° — от угла ' + EL.hi.L + ' к углу ' + EL.lo.L, f: function (y) { return '<line x1="6" y1="' + y + '" x2="40" y2="' + y + '" stroke="' + ACC + '" stroke-width="1.3"/><path d="M37 ' + (y - 3.5) + 'L46 ' + y + 'L37 ' + (y + 3.5) + 'Z" fill="' + ACC + '"/>'; } }); }
    if (doc.anchors.length) rows.push({ t: 'Точка привязки дома (1, 2, 3)', f: function (y) { return '<circle cx="26" cy="' + y + '" r="8" fill="' + INK + '"/><text x="26" y="' + (y + 4) + '" text-anchor="middle" font-size="10" font-weight="800" fill="#fff">1</text>'; } });
    if (doc.anchors.length) rows.push({ t: 'Размер привязки, м (по перпендикуляру)', f: function (y) { return '<line x1="8" y1="' + y + '" x2="44" y2="' + y + '" stroke="' + INK + '" stroke-width="1.3"/>' + tick(8, y, 0) + tick(44, y, 0); } });
    var seen = {};
    doc.objects.forEach(function (ob) {
      if (seen[ob.type] || !OBJ[ob.type] || ob.type === 'label') return; seen[ob.type] = 1;
      rows.push({ t: OBJ[ob.type].n, f: function (y) {
        var c = OBJ[ob.type], fake = { id: 'lg', type: ob.type, status: 'exists', x: 0, y: 0, rot: 0 }, S = function (p) { return [26 + p.x * 4, y - p.y * 4]; };
        if (c.k === 'line') { fake.x = -4.5; fake.x2 = 4.5; fake.y2 = 0; }
        if (c.k === 'rect' || c.k === 'ellipse') { fake.w = 8; fake.h = 3.6; }
        if (c.k === 'circle') fake.d = 3.6;
        if (c.k === 'slabs') { fake.rows = 1; fake.cols = 3; fake.sw = 1.75; fake.sh = 3; fake.gap = 0; }
        return renderObj(fake, S, 4, { mode: 'print' }, { noName: true, noHit: true });
      } });
      if (ob.type === 'slabs') rows[rows.length - 1].t = 'Дорожные плиты 2П30.18, 3,0 × 1,75 м';
    });
    rows.push({ t: 'существует — сплошная линия', f: function (y) { return '<line x1="6" y1="' + y + '" x2="46" y2="' + y + '" stroke="' + INK + '" stroke-width="1.6"/>'; } });
    rows.push({ t: 'планируется — штрих, «(план.)»', f: function (y) { return '<line x1="6" y1="' + y + '" x2="46" y2="' + y + '" stroke="' + INK + '" stroke-width="1.6" stroke-dasharray="7 4"/>'; } });
    rows.push({ t: 'неизвестно — пунктир, «(?)»', f: function (y) { return '<line x1="6" y1="' + y + '" x2="46" y2="' + y + '" stroke="' + INK + '" stroke-width="1.6" stroke-dasharray="2 4"/>'; } });
    var per = rows.length > 6 ? Math.ceil(rows.length / 2) : rows.length, rh = 21, H = per * rh + 8, s = '<svg xmlns="http://www.w3.org/2000/svg" width="100%" viewBox="0 0 680 ' + H + '" font-family="Onest, Arial, sans-serif" style="display:block">' + DEFS;
    rows.forEach(function (r, i) { var col = i < per ? 0 : 1, y = 14 + (i % per) * rh; s += '<g transform="translate(' + (col * 340) + ',0)">' + r.f(y) + '<text x="58" y="' + (y + 4) + '" font-size="11" fill="' + INK + '">' + esc(r.t) + '</text></g>'; });
    return s + '</svg>';
  }

  /* ---------- Импорт: строгая проверка ---------- */
  function sanitize(raw) {
    if (!raw || typeof raw !== 'object') throw new Error('Это не файл проекта схемы.');
    if (raw.schemaVersion !== 1) throw new Error('Неподдерживаемая версия файла.');
    var d = blankDoc(), bad = function (m) { throw new Error('Файл повреждён: ' + m + '.'); };
    var str = function (v, mx) { return typeof v === 'string' ? v.slice(0, mx || 300) : ''; };
    var fin = function (v, lo, hi, nm) { if (typeof v !== 'number' || !Number.isFinite(v) || v < lo || v > hi) bad(nm); return v; };
    var id = function (v) { if (typeof v !== 'string' || !/^[\w-]{1,40}$/.test(v)) bad('идентификатор'); return v; };
    d.projectId = typeof raw.projectId === 'string' ? raw.projectId.slice(0, 40) : d.projectId;
    d.revision = Number.isFinite(raw.revision) ? Math.max(0, Math.floor(raw.revision)) : 0;
    d.createdAt = str(raw.createdAt, 40) || d.createdAt; d.updatedAt = str(raw.updatedAt, 40) || d.updatedAt; d.demo = raw.demo === true;
    var m = raw.meta || {}; Object.keys(d.meta).forEach(function (k) { d.meta[k] = str(m[k], k === 'notes' ? 2000 : 300); });
    var u = raw.util || {}; Object.keys(d.util).forEach(function (k) { var s = u[k] || {}; Object.keys(d.util[k]).forEach(function (f) { d.util[k][f] = str(s[f], 300); }); if (['', 'yes', 'planned', 'no'].indexOf(d.util[k].s) < 0) d.util[k].s = ''; });
    var p = raw.parcel || {}; if (!Array.isArray(p.verts) || p.verts.length > 500) bad('граница участка');
    d.parcel.verts = p.verts.map(function (v) { return { id: id(v.id), x: fin(v.x, -1e5, 1e5, 'координата'), y: fin(v.y, -1e5, 1e5, 'координата') }; });
    d.parcel.closed = p.closed === true && d.parcel.verts.length >= 3; d.parcel.approx = p.approx !== false; d.parcel.source = str(p.source, 10);
    if (p.labels && typeof p.labels === 'object') Object.keys(p.labels).slice(0, 500).forEach(function (k) { if (/^[\w-]{1,40}>[\w-]{1,40}$/.test(k)) d.parcel.labels[k] = str(p.labels[k], 80); });
    var b = raw.building;
    if (b) {
      if (['rect', 'L', 'poly'].indexOf(b.shape) < 0) bad('тип контура');
      d.building = { shape: b.shape, w: fin(b.w, 1, 300, 'ширина дома'), l: fin(b.l, 1, 300, 'длина дома'), cutW: fin(b.cutW == null ? 0 : b.cutW, 0, 300, 'вырез'), cutL: fin(b.cutL == null ? 0 : b.cutL, 0, 300, 'вырез'), corner: ['tr', 'tl', 'br', 'bl'].indexOf(b.corner) >= 0 ? b.corner : 'tr', x: fin(b.x, -1e5, 1e5, 'положение'), y: fin(b.y, -1e5, 1e5, 'положение'), angle: fin(b.angle, -720, 720, 'угол'), ref: ['walls', 'foundation', 'other'].indexOf(b.ref) >= 0 ? b.ref : 'walls', refNote: str(b.refNote, 120), name: str(b.name, 120) };
      if (b.shape === 'poly') {
        if (!Array.isArray(b.walls) || b.walls.length < 2 || b.walls.length > 80) bad('стены дома');
        d.building.walls = b.walls.map(function (w) { return { len: fin(w.len, 0.05, 300, 'длина стены'), turn: fin(w.turn, -180, 180, 'поворот стены') }; });
        d.building.h0 = fin(b.h0 || 0, -360, 360, 'направление');
      }
      d.building.elev = {};
      if (b.elev && typeof b.elev === 'object') Object.keys(b.elev).slice(0, 100).forEach(function (k) { if (/^[\w-]{1,40}$/.test(k) && typeof b.elev[k] === 'number' && Number.isFinite(b.elev[k]) && Math.abs(b.elev[k]) < 1e5) d.building.elev[k] = b.elev[k]; });
    }
    if (!Array.isArray(raw.anchors || []) || (raw.anchors || []).length > 200) bad('привязки');
    d.anchors = (raw.anchors || []).map(function (a) {
      if (['perp', 'p2p'].indexOf(a.kind) < 0) bad('тип привязки');
      var r = { id: id(a.id), kind: a.kind, v: id(a.v), primary: a.primary !== false, lo: { x: 0, y: 0 }, obs: null };
      if (a.kind === 'perp') r.seg = { a: id(a.seg && a.seg.a), b: id(a.seg && a.seg.b) }; else { r.t = id(a.t); r.primary = false; }
      if (a.src != null) { r.src = id(a.src); r.primary = false; }
      if (a.lo) r.lo = { x: fin(a.lo.x, -1e4, 1e4, 'подпись'), y: fin(a.lo.y, -1e4, 1e4, 'подпись') };
      if (a.obs) r.obs = { v: fin(a.obs.v, 0, 1e4, 'замер'), date: str(a.obs.date, 40), src: str(a.obs.src, 120) };
      if (typeof a.set === 'number' && Number.isFinite(a.set) && a.set >= 0 && a.set < 1e4) r.set = a.set;
      return r;
    });
    if (!Array.isArray(raw.objects || []) || (raw.objects || []).length > 1000) bad('объекты');
    d.objects = (raw.objects || []).map(function (ob) {
      if (!OBJ[ob.type]) bad('тип объекта');
      var r = newObj(ob.type, fin(ob.x, -1e5, 1e5, 'положение'), fin(ob.y, -1e5, 1e5, 'положение')); r.id = id(ob.id);
      r.name = str(ob.name, 120); r.comment = str(ob.comment, 500); r.status = STATUS[ob.status] ? ob.status : 'exists'; r.rot = fin(ob.rot || 0, -720, 720, 'поворот');
      ['x2', 'y2'].forEach(function (k) { if (k in r) r[k] = fin(ob[k], -1e5, 1e5, 'линия'); });
      ['w', 'h', 'd', 'sw', 'sh'].forEach(function (k) { if (k in r) r[k] = fin(ob[k], 0.05, 1000, 'размер'); });
      ['rows', 'cols'].forEach(function (k) { if (k in r) r[k] = Math.round(fin(ob[k], 1, 40, 'раскладка')); });
      if ('gap' in r) r.gap = fin(ob.gap, 0, 5, 'зазор');
      return r;
    });
    var ul = raw.underlay;
    if (ul) {
      if (typeof ul.src !== 'string' || !/^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(ul.src) || ul.src.length > 12e6) bad('подложка');
      d.underlay = { src: ul.src, iw: fin(ul.iw, 1, 10000, 'подложка'), ih: fin(ul.ih, 1, 10000, 'подложка'), mpp: fin(ul.mpp, 1e-5, 100, 'масштаб подложки'), x: fin(ul.x, -1e5, 1e5, 'подложка'), y: fin(ul.y, -1e5, 1e5, 'подложка'), op: fin(ul.op, 0, 1, 'прозрачность'), locked: ul.locked === true, calibrated: ul.calibrated === true };
    }
    if (raw.review && typeof raw.review === 'object') d.review = { by: str(raw.review.by, 120), at: str(raw.review.at, 40), rev: Number.isFinite(raw.review.rev) ? raw.review.rev : -1 };
    d.print = { split: !!(raw.print && raw.print.split) };
    return migrateElev(d);
  }

  window.SPCore = { version: 3, SLAB: SLAB, drawPrint: drawPrint, solvePose: solvePose, poseKeep: poseKeep, anchorSet: anchorSet, skewTo: skewTo, elevMode: elevMode, EMODE: EMODE, relMm: relMm, migrateElev: migrateElev, tiePoints: tiePoints, inwardNormal: inwardNormal, segDist: segDist, perpInfo: perp, lt: lt, polyClosure: polyClosure, wallsFromPts: wallsFromPts, tplPts: tplPts, houseDims: houseDims, objAnchors: objAnchors, objPts: objPts, OBJ: OBJ, GROUPS: GROUPS, STATUS: STATUS, UT: UT, LET: LETS, esc: esc, fmt: fmt, num: num, uid: uid, today: today, blankDoc: blankDoc, demoDoc: demoDoc, rectParcel: rectParcel, newBuilding: newBuilding, newObj: newObj, slabSize: slabSize, polyArea: polyArea, segs: segs, findSeg: findSeg, selfX: selfX, inPoly: inPoly, perp: perp, houseLocal: houseLocal, houseWorld: houseWorld, letterOf: letterOf, anchorInfo: anchorInfo, placeByTwo: placeByTwo, houseOutside: houseOutside, bounds: bounds, fitView: fitView, checks: checks, elevInfo: elevInfo, elevText: elevText, drawScene: drawScene, legendSvg: legendSvg, sanitize: sanitize };
})();
