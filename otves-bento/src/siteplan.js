/* ================= 9. Схема привязки → акт определения пятна застройки → документы проекта ================= */
function spDoc(p) {
  var C = window.SPCore, m = modelOf(p.snap);
  p.sp = p.sp || (function () {
    var d = C.blankDoc(); C.rectParcel(d, p.parcel.W, p.parcel.D);
    d.parcel.labels = { 'p1>p2': p.parcel.road || 'улица', 'p2>p3': 'соседний участок', 'p3>p4': 'соседний участок', 'p4>p1': 'соседний участок' };
    var ol = (m.outline || [[0, 0], [m.W, 0], [m.W, m.D], [0, m.D]]).map(function (q) { return { x: q[0], y: -q[1] }; });
    var lo = 3.5 + m.W / 2, hi = p.parcel.W - 6.5 - m.W / 2, cx = lo <= hi ? (lo + hi) / 2 : p.parcel.W / 2;
    if (m.shape === 'line') { d.building = C.newBuilding('rect', cx, 6 + m.D / 2); d.building.w = m.W; d.building.l = m.D; d.building.elev = { r1: 1415, r2: 1550, r3: 1390, r4: 1315 }; }
    else { var wf = C.wallsFromPts(ol); d.building = { shape: 'poly', h0: wf.h0, walls: wf.walls, x: cx, y: 6 + m.D / 2, angle: 0, ref: 'walls', refNote: '', elev: {} }; }
    d.building.name = catTitle(CATBY[p.cat]) + ' ' + fx(m.W, 2) + ' × ' + fx(m.D, 2) + ' м';
    var v = C.houseLocal(d.building).map(function (q) { return q.id; });
    d.anchors = [
      { id: 'a1', kind: 'perp', v: v[0], seg: { a: 'p1', b: 'p2' }, primary: true, lo: { x: 0, y: 0 }, obs: null },
      { id: 'a2', kind: 'perp', v: v[1], seg: { a: 'p1', b: 'p2' }, primary: true, lo: { x: 0, y: 0 }, obs: null },
      { id: 'a3', kind: 'perp', v: v[2], seg: { a: 'p2', b: 'p3' }, primary: true, lo: { x: 0, y: 0.8 }, obs: null }
    ];
    var W = p.parcel.W, D = p.parcel.D, o = function (t, x, y, ex) { var r = C.newObj(t, x, y); for (var k in ex) r[k] = ex[k]; return r; };
    d.objects = [o('road', W / 2, -4.5, { w: W + 14, h: 6 }), o('entry', W - 3, -3, { x2: W - 3, y2: 1.2 }), o('slabs', W - 3, 4.6, { rows: 3, cols: 2, sw: 2, sh: 1.75 }), o('well', 4, D - 6), o('septic', 3, Math.min(D - 4, 6 + m.D + 6), { status: 'planned' }), o('pole', W - 1, -0.3)];
    d.util = { sewer: { s: 'planned', c: 'септик на участке' }, water: { s: 'yes', c: 'скважина', hatch: '', pipe: '' }, power: { s: 'yes', c: 'столб у дороги' }, drain: { s: 'no', c: '' } };
    d.anchors.forEach(function (a) { a.set = C.anchorInfo(d, a).dist; }); /* стартовые размеры считаем замеренными — решатель их держит */
    d.meta = Object.assign(d.meta, { actNo: '', actDate: TODAY, customer: p.client.name, address: p.parcel.addr, cadastral: p.parcel.cad || '', contractNo: '', projectName: catTitle(CATBY[p.cat]), engineer: 'Прораб бригады (вымышл.)', notes: '', elevMode: 'mm', tofH: '300' });
    return d;
  })();
  p.sp.meta.actNo = code(p) + '-А' + ((lastDoc(p, 'Акт-пятна') || { v: 0 }).v + 1);
  p.sp.meta.customer = p.client.name;
  return p.sp;
}
VIEWS.siteplan = function (root) {
  var C = window.SPCore, p = P(S.sel.sp) || P(12), d = spDoc(p), m = modelOf(p.snap);
  root.innerHTML = '<div class="scr-h"><div><h1>Схема привязки и акт</h1><p>Выезд на участок → три размера от углов дома до границ → решатель ставит дом (может и под углом) → отметки углов → акт определения пятна застройки ложится в документы проекта.</p></div><div class="sp"></div><div style="width:min(100%,380px)">' + projSelect('spSel', p.num, function (x) { return x.stage >= 1; }) + '</div></div>' +
    '<div class="cols-31"><div class="fig" id="spFig" style="min-height:clamp(360px,56vh,600px)"></div><div class="stack"><div class="card" id="spAn"></div><div class="card" id="spEl"></div><div class="card" id="spCk"></div></div></div>' +
    '<div class="card" style="margin-top:16px"><div class="row sb"><h2 style="margin:0">Акт определения пятна застройки</h2><div class="row"><button class="btn" data-put>Положить акт в документы проекта</button><button class="btn gh" data-pdf>Скачать PDF (A4)</button></div></div><p class="small muted" style="margin:4px 0 10px">Шапка, логотип и номер берутся из бренда бригады. Полный редактор привязки (6 шагов: участок многоугольником, контур дома, объекты, подписи без наложений) живёт в отдельном модуле, здесь его ядро.</p><div class="actwrap" id="spAct"></div></div>';
  $('#spSel', root).addEventListener('change', function (e) { S.sel.sp = +e.target.value; rerender(); });
  var fig = $('#spFig', root);
  function scene() { var W = fig.clientWidth || 640, H = fig.clientHeight || 460; fig.innerHTML = C.drawScene(d, C.fitView(d, W, H, 30), { mode: 'edit', step: 'anchors', tool: 'none', sel: null }); }
  function panels() {
    var an = d.anchors.map(function (a, i) { var inf = C.anchorInfo(d, a); return '<li><span class="mono">' + C.letterOf(d.building, a.v) + '→' + (inf.seg ? inf.seg.n : '?') + (inf.seg && inf.seg.label ? ' · ' + esc(inf.seg.label) : '') + '</span><input class="in" type="number" step="0.01" inputmode="decimal" data-an="' + i + '" value="' + (inf.lost ? '' : (Math.round(inf.dist * 100) / 100)) + '" aria-label="Размер привязки ' + (i + 1) + ', м"><span class="small muted">м</span></li>'; }).join('');
    $('#spAn', root).innerHTML = '<h2>Три размера привязки</h2><p class="small muted" style="margin-bottom:8px">Два угла к одной стороне задают поворот, третий ко второй стороне задаёт положение. Впишите замер, и дом встанет сам.</p><ul class="an">' + an + '</ul><div class="row" style="margin-top:8px"><button class="btn gh sm" data-tilt>Пример: дом под углом</button><button class="btn gh sm" data-reset>Сбросить</button></div><p class="small" id="spMsg" style="margin-top:6px"></p>';
    var E = C.elevInfo(d);
    $('#spEl', root).innerHTML = '<h2>Отметки углов</h2><p class="small muted" style="margin-bottom:8px">Отсчёт по рейке, мм (больше значит ниже).</p><div class="el">' + E.pts.map(function (q) { return '<label><span class="mono">' + q.L + '</span><input class="in" type="number" step="1" data-el="' + q.id + '" value="' + (q.raw == null ? '' : q.raw) + '"></label>'; }).join('') + '</div><p class="small" style="margin-top:6px">' + esc(C.elevText(E) || 'Нужно минимум две отметки') + '</p>';
    var ck = C.checks(d).filter(function (c) { return c.step !== 'act' || /поля акта/.test(c.text); });
    $('#spCk', root).innerHTML = '<h2>Проверка</h2><ul class="chk-l">' + (ck.length ? ck.map(function (c) { return '<li class="' + (c.lvl === 'err' ? 'error' : 'warn') + '"><span>' + (c.lvl === 'err' ? '×' : '!') + '</span>' + esc(c.text) + '</li>'; }).join('') : '<li class="ok"><span>✓</span>Ошибок нет: три точки привязки, две границы, дом внутри участка, отступы в норме</li>') + '</ul>';
  }
  function act() { $('#spAct', root).innerHTML = actSvg(p, d); }
  function all() { scene(); panels(); act(); }
  on(root, '[data-an]', 'change', function (e, t) {
    var a = d.anchors[+t.dataset.an], v = parseFloat(String(t.value).replace(',', '.')); if (!(v >= 0)) return;
    var r = C.solvePose(d, a, v); var msg = $('#spMsg', root);
    if (r.err) { if (msg) msg.textContent = r.err; t.value = Math.round(C.anchorInfo(d, a).dist * 100) / 100; return; }
    d.building.x = r.x; d.building.y = r.y; d.building.angle = r.angle; a.set = v; all();
    $('#spMsg', root).textContent = r.rot ? 'Дом повернулся на ' + fx(Math.abs(r.dAng), 2) + '°, так сходятся все размеры' : 'Дом сдвинут, поворот не менялся';
  });
  on(root, '[data-el]', 'change', function (e, t) { var v = parseFloat(t.value); d.building.elev = d.building.elev || {}; if (isFinite(v)) d.building.elev[t.dataset.el] = v; else delete d.building.elev[t.dataset.el]; all(); });
  on(root, '[data-tilt]', 'click', function () { var a = d.anchors[0], i0 = C.anchorInfo(d, a), r = C.solvePose(d, a, Math.round((i0.dist + 0.35) * 100) / 100); if (!r.err) { d.building.x = r.x; d.building.y = r.y; d.building.angle = r.angle; } all(); var msg = $('#spMsg', root); if (msg) msg.textContent = r.err || 'Размер ' + C.letterOf(d.building, a.v) + '→1 изменён на 35 см: решатель повернул дом на ' + fx(Math.abs(r.dAng || 0), 2) + '°'; });
  on(root, '[data-reset]', 'click', function () { p.sp = null; rerender(); });
  on(root, '[data-put]', 'click', function () {
    var v = (lastDoc(p, 'Акт-пятна') || { v: 0 }).v + 1, errs = C.checks(d).filter(function (c) { return c.lvl === 'err'; });
    if (errs.length) { toast('В схеме есть ошибки: ' + esc(errs[0].text)); return; }
    p.docs.push({ kind: 'Акт-пятна', v: v, date: TODAY, status: 'Подписан', changed: 'Дом ' + fx(m.W, 2) + ' × ' + fx(m.D, 2) + ' м вынесен по трём размерам; ' + (C.elevText(C.elevInfo(d)) || 'без отметок'), by: 'Прораб', signed: true, svg: actSvg(p, d) });
    addHist(p, 'Прораб', 'Акт определения пятна застройки v' + v + ' в документах проекта'); notify(p, 'Акт определения пятна застройки. Посмотреть', true);
    toast('Акт <span class="mono">' + esc(fileName(p, 'Акт-пятна', v, TODAY)) + '</span> в документах проекта.'); rerender();
  });
  on(root, '[data-pdf]', 'click', function (e, t) { t.disabled = true; svgToPdf(actSvg(p, d, true), 'a4', fileName(p, 'Акт-пятна', (lastDoc(p, 'Акт-пятна') || { v: 0 }).v || 1, TODAY)).then(function () { t.disabled = false; }); });
  all();
  new ResizeObserver(function () { scene(); }).observe(fig);
};
/* акт — одна SVG-страница A4 (на экране и в PDF одно и то же) */
function actSvg(p, d, forPdf) {
  var C = window.SPCore, b = S.brand, E = C.elevInfo(d), mt = d.meta, W = 794, H = 1123, s = '';
  var T = function (x, y, t, sz, o) { o = o || {}; return '<text x="' + x + '" y="' + y + '" font-size="' + sz + '"' + (o.w ? ' font-weight="' + o.w + '"' : '') + (o.a ? ' text-anchor="' + o.a + '"' : '') + ' fill="' + (o.c || '#1D1C18') + '">' + esc(t) + '</text>'; };
  var lg = window.OT_BRAND && window.OT_BRAND.logoPng ? window.OT_BRAND.logoPng : 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(logoSVG(b, 64));
  s += '<rect width="' + W + '" height="' + H + '" fill="#fff"/><image href="' + lg + '" x="48" y="40" width="58" height="58"/>';
  s += T(122, 62, 'Акт определения пятна застройки', 24, { w: 700 }) + T(122, 86, '№ ' + mt.actNo + ' от ' + ru(mt.actDate) + ' · ' + b.name, 13, { c: '#5E6470' });
  s += '<line x1="48" y1="112" x2="746" y2="112" stroke="' + b.color + '" stroke-width="3"/>';
  var rows = [['Заказчик', mt.customer], ['Адрес участка', mt.address], ['Кадастровый номер', mt.cadastral || 'уточняется'], ['Проект', code(p) + ' · ' + mt.projectName], ['Привязка дома', 'по наружным граням стен, три размера от углов к двум границам'], ['Рельеф', C.elevText(E) || 'нет данных']];
  rows.forEach(function (r, i) { var y = 140 + i * 22; s += T(48, y, r[0], 12.5, { c: '#5E6470' }) + T(220, y, r[1], 12.5) + '<line x1="48" y1="' + (y + 7) + '" x2="746" y2="' + (y + 7) + '" stroke="#E4E0D6"/>'; });
  var plan = C.drawPrint(d, 698, 560).replace('<svg xmlns="http://www.w3.org/2000/svg" width="100%"', '<svg x="48" y="290" width="698" height="560"');
  s += '<rect x="48" y="290" width="698" height="560" fill="none" stroke="#C9C3B6"/>' + plan;
  var ey = 878; s += T(48, ey, 'Отметки углов от ТОФ, мм', 13, { w: 700 });
  (E.pts || []).forEach(function (q, i) { s += T(48 + i * 86, ey + 22, q.L + ': ' + (q.raw == null ? 'нет' : (E.n >= 2 ? C.relMm(q.rel) : q.raw)), 12.5); });
  var U = { sewer: 'Канализация', water: 'Водоснабжение', power: 'Электричество', drain: 'Канава' }, st = { yes: 'есть', no: 'нет', planned: 'планируется', '': 'не указано' };
  s += T(48, ey + 52, 'Сети на участке', 13, { w: 700 }); Object.keys(U).forEach(function (k, i) { s += T(48 + (i % 2) * 350, ey + 74 + Math.floor(i / 2) * 20, U[k] + ': ' + st[d.util[k].s] + (d.util[k].c ? ', ' + d.util[k].c : ''), 11.5); });
  s += T(48, 1022, 'Заказчик ____________________', 12.5) + T(420, 1022, 'Представитель подрядчика ____________________', 12.5);
  s += T(48, 1052, 'Схема по замерам на участке. Отступы по ПЗЗ и СП 53.13330: 3 м до соседей, 5 м до улицы. Это схема для стройки, не межевой план.', 10.5, { c: '#5E6470' });
  s += '<line x1="48" y1="1072" x2="746" y2="1072" stroke="#E4E0D6"/>' + T(48, 1092, b.name.toUpperCase(), 11, { w: 700, c: '#5E6470' }) + T(746, 1092, 'Акт определения пятна застройки · лист 1', 11, { a: 'end', c: '#5E6470' });
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '"' + (forPdf ? ' width="' + W * 2 + '" height="' + H * 2 + '"' : ' width="100%"') + ' font-family="Onest, Arial, sans-serif" role="img" aria-label="Акт определения пятна застройки">' + s + '</svg>';
}
/* SVG-страница → растр → PDF через jsPDF (тот же путь, что у эскизного проекта) */
function svgToPdf(svg, fmt, name) {
  var load = window.jspdf && window.jspdf.jsPDF ? Promise.resolve() : new Promise(function (ok, no) { var sc = document.createElement('script'); sc.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js'; sc.onload = ok; sc.onerror = no; document.head.appendChild(sc); });
  return load.then(function () {
    return new Promise(function (res, rej) {
      var im = new Image(); im.onload = function () { var c = document.createElement('canvas'); c.width = 1588; c.height = 2246; var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height); var doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4' }); doc.addImage(c.toDataURL('image/jpeg', 0.92), 'JPEG', 0, 0, 210, 297); res(doc.output('blob')); };
      im.onerror = function () { rej(new Error('страница не отрисовалась')); }; im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    });
  }).then(function (blob) { return download(name, blob); }).catch(function (e) { toast('PDF не собрался: ' + esc(e && e.message || e) + ' (jsPDF грузится с CDN)'); });
}
