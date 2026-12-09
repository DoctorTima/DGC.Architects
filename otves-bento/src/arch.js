/* ================= 5. Архитектор: описание словами → варианты → правки → 3D → эскизный проект → «Выпустить версию» ================= */
var VARS = [
  { key: 'А', strategy: 'end', shape: 'line', title: 'Спальни в одном крыле' },
  { key: 'Б', strategy: 'split', shape: 'line', title: 'Спальни разнесены' },
  { key: 'В', strategy: 'end', shape: 'line', deep: true, title: 'Компактный объём' },
  { key: 'Г', strategy: 'end', shape: 'L', title: 'Г-образный дом' },
  { key: 'Д', strategy: 'end', shape: 'U', title: 'П-образный дом' }
];
var QUICK = ['Увеличить гостиную', 'Котельную ближе к входу', 'Увеличить спальню 2 на 50 см', 'Терраса под общей кровлей', 'Добавить постирочную', 'Отзеркалить план'];
function archInit(p) {
  var A = S.arch;
  if (A && A.num === p.num) return A;
  var q0 = clone(p.snap.q);
  A = S.arch = { num: p.num, text: p.brief || 'Один этаж, около ' + Math.round(q0.area || 120) + ' м², ' + (q0.beds || 2) + ' спальни' + (q0.terrace ? ', терраса' : '') + (q0.office ? ', кабинет' : ''), parsed: null, q: q0, step: 'work', hist: [{ label: 'Версия в карточке (v' + ((lastDoc(p, 'ЭП') || {}).v || 0) + ')', snap: clone(p.snap) }], hi: 0, res: null, msg: '', busy: false, changed: [] };
  return A;
}
function archSnap() { var A = S.arch; return A.hist[A.hi].snap; }
VIEWS.arch = function (root) {
  var p = P(S.sel.arch) || P(14), A = archInit(p);
  if (A.step === '3d') A.step = 'work';
  var steps = [['brief', '1. Описание'], ['var', '2. Варианты'], ['work', '3. План и 3D'], ['ep', '4. Эскизный проект'], ['base', 'База проектов']];
  root.innerHTML = '<div class="scr-h"><div><h1>Архитектор</h1><p>Свой архитектор бригады. Дом вводится один раз: план, 3D, проверки, эскизный проект, смета и ведомость берут данные из одной модели.</p></div><div class="sp"></div><span class="mk real">Работает в прототипе</span></div>' +
    '<div class="card" style="margin-bottom:14px"><div class="cols" style="gap:12px;align-items:center"><div>' + projSelect('arP', p.num, function (x) { return x.stage <= 3; }) + '</div><div class="small">' + (p.remark ? '<span class="tag warn">замечание клиента к v' + p.remark.v + '</span> «' + esc(p.remark.text) + '», ' + esc(p.remark.at) : '<span class="muted">Замечаний клиента нет. Последняя версия ЭП: ' + (lastDoc(p, 'ЭП') ? 'v' + lastDoc(p, 'ЭП').v + ', ' + esc(lastDoc(p, 'ЭП').status) : 'ещё не выпускалась') + '</span>') + '</div></div></div>' +
    '<div class="row tabs" role="tablist">' + steps.map(function (s) { return '<button class="chip" role="tab" data-st="' + s[0] + '" aria-pressed="' + (A.step === s[0]) + '">' + s[1] + '</button>'; }).join('') + '</div><div id="arBody" style="margin-top:12px"></div>';
  $('#arP', root).addEventListener('change', function (e) { S.sel.arch = +e.target.value; S.arch = null; rerender(); });
  on(root, '[data-st]', 'click', function (e, t) { close3d('arch'); A.step = t.dataset.st; $$('[data-st]', root).forEach(function (x) { x.setAttribute('aria-pressed', x === t); }); paint(); });
  var body = $('#arBody', root);
  function fresh() { var nb = body.cloneNode(false); body.parentNode.replaceChild(nb, body); body = nb; }
  function paint() { ({ brief: pBrief, 'var': pVar, work: pWork, ep: pEp, base: pBase })[A.step](); }

  function pBrief() {
    fresh();
    body.innerHTML = '<div class="cols"><div class="card"><h2>Опишите дом словами</h2><textarea class="in" id="arT" rows="5">' + esc(A.text) + '</textarea><div class="row" style="margin-top:10px"><button class="btn" data-parse>Разобрать пожелания</button><button class="btn gh" data-ex>Пример</button></div><p class="small muted" style="margin-top:8px">Разбор работает по правилам. В продукте его уточняет ИИ-модель (GigaChat / YandexGPT); в прототипе ИИ выключен, текст никуда не отправляется.</p></div><div class="card" id="arPr"></div></div>';
    var pr = function () {
      var r = A.parsed; if (!r) { $('#arPr', body).innerHTML = '<div class="empty">Нажмите «Разобрать пожелания»</div>'; return; }
      var LBL = { floors: 'Этажей', area: 'Площадь, м²', beds: 'Спален', kids: 'Детей', master: 'Мастер-спальня', office: 'Кабинет', laundry: 'Постирочная', baths: 'Санузлов', dressing: 'Гардеробная', storage: 'Кладовая', terrace: 'Терраса', terraceSide: 'Выход на террасу', terraceCovered: 'Навес', lkScale: 'Кухня-гостиная', budget: 'Бюджет, млн ₽', shape: 'Форма', roof: 'Кровля', pano: 'Панорамные окна', ceil: 'Потолок, м', facadeKind: 'Фасад', terBig: 'Большая терраса', narrow: 'Узкий участок', roofTone: 'Тон кровли', frames: 'Окна' };
      var rows = Object.keys(r.fields).map(function (k) { var f = r.fields[k]; return '<tr><td data-l="Параметр">' + (LBL[k] || k) + '</td><td data-l="Значение">' + esc(typeof f.v === 'boolean' ? (f.v ? 'да' : 'нет') : f.v) + '</td><td data-l="Тип"><span class="tag ' + (f.req ? 'b' : '') + '">' + (f.req ? 'обязательно' : 'пожелание') + '</span></td><td data-l="Откуда" class="small muted">«' + esc(f.frag) + '»</td></tr>'; }).join('');
      $('#arPr', body).innerHTML = '<h2>Что поняли из описания</h2><div class="scroll"><table class="t stack-t"><thead><tr><th>Параметр</th><th>Значение</th><th>Тип</th><th>Откуда</th></tr></thead><tbody>' + rows + '</tbody></table></div>' + (r.unknown.length ? '<p class="small" style="margin-top:8px">Не понял: ' + r.unknown.map(function (u) { return '«' + esc(u) + '»'; }).join(', ') + '</p>' : '') + (r.notes.length ? '<p class="small muted">' + r.notes.map(function (n) { return esc(n.text); }).join(' · ') + '</p>' : '') + '<button class="btn" data-tovar style="margin-top:12px">Показать 5 вариантов</button>';
    };
    pr();
    on(body, '[data-ex]', 'click', function () { $('#arT', body).value = 'Один этаж, около 130 м², семья с двумя детьми, три спальни, мастер-спальня со своим санузлом, кухня-гостиная с выходом на террасу'; });
    on(body, '[data-parse]', 'click', function () {
      A.text = $('#arT', body).value; var r = window.OTBrief.parse(A.text), q = {}; Object.keys(r.fields).forEach(function (k) { q[k] = r.fields[k].v; });
      ['pano', 'ceil', 'facadeKind', 'roofTone', 'frames', 'terBig', 'narrow', 'roof', 'shape', 'floors', 'budget'].forEach(function (k) { if (k in q) { if (k === 'pano') A.gPano = true; delete q[k]; } });
      A.parsed = r; A.q = q; pr();
    });
    on(body, '[data-tovar]', 'click', function () { A.step = 'var'; rerender(); });
  }
  function pVar() {
    fresh();
    var q = A.q;
    body.innerHTML = '<div class="vgrid">' + VARS.map(function (v) {
      var m = modelOf({ q: q, geom: A.gPano ? { pano: true } : {}, strategy: v.strategy, shape: v.shape, deep: !!v.deep, ed: {} }), ch = window.OTRules.check(m, resolveQ(q), {}), er = ch.filter(function (c) { return c.lvl === 'error'; }).length, wr = ch.filter(function (c) { return c.lvl === 'warn'; }).length;
      return '<article class="card"><div class="row sb"><b>Вариант ' + v.key + '</b><span class="tag">' + fx(m.areas.total, 1) + ' м²</span></div><p class="small muted">' + v.title + ' · ' + fx(m.W, 1) + ' × ' + fx(m.D, 1) + ' м</p><div class="plan" style="margin:8px 0">' + planSvg(m, { mini: true, furn: true }) + '</div><p class="small">' + (er ? '<span class="tag err">' + er + ' ошибок</span> ' : '<span class="tag ok">без ошибок</span> ') + (wr ? '<span class="tag warn">' + wr + ' замечаний</span>' : '') + '</p><button class="btn sm" style="margin-top:8px" data-take="' + v.key + '">Взять в работу</button></article>';
    }).join('') + '</div><p class="small muted" style="margin-top:8px">Пять вариантов строит генератор из одних и тех же пожеланий: три прямоугольных, Г- и П-образный. Пока только одноэтажные дома, второй этаж в планах.</p>';
    on(body, '[data-take]', 'click', function (e, t) { var v = VARS.filter(function (x) { return x.key === t.dataset.take; })[0]; A.hist = A.hist.slice(0, A.hi + 1); A.hist.push({ label: 'Взят вариант ' + v.key + ' · ' + v.title, snap: { q: clone(A.q), geom: A.gPano ? { pano: true } : {}, strategy: v.strategy, shape: v.shape, deep: !!v.deep, ed: { ops: {}, add: [] } } }); A.hi = A.hist.length - 1; A.changed.push('новая планировка: вариант ' + v.key); A.res = null; A.step = 'work'; rerender(); });
  }
  var afterEdit = function () { pWork(); };
  function pWork() {
    fresh();
    var sn = archSnap(), m0 = modelOf(sn), quick = (p.remark ? [p.remark.text] : []).concat(QUICK), view = A.view || 'both', roofOn = false, api = null, k3 = '', dim3 = null;
    var VIEWS3 = [['plan', 'План'], ['both', 'План + 3D'], ['3d', '3D']];
    body.innerHTML = '<section class="card ed" data-view="' + view + '">' +
      '<header class="ed-bar"><div class="ed-ttl"><b>' + esc(catTitle(CATBY[p.cat])) + '</b><span class="muted" id="edStat"></span></div>' +
      '<div class="seg" role="group" aria-label="Что показывать">' + VIEWS3.map(function (v) { return '<button type="button" data-vw="' + v[0] + '" aria-pressed="' + (view === v[0]) + '">' + v[1] + '</button>'; }).join('') + '</div>' +
      '<div class="row ed-tools"><button class="btn gh sm ic-only" data-undo aria-label="Отменить" title="Отменить">' + ico('undo', 18) + '</button><button class="btn gh sm ic-only" data-redo aria-label="Вернуть" title="Вернуть">' + ico('redo', 18) + '</button><button class="btn gh sm" data-dxf>' + ico('download', 18) + 'DXF</button></div></header>' +
      '<div class="ed-panes"><div class="ed-canvas" id="edPlan"></div><div class="ed-side"><div class="insp" id="edInsp" aria-live="polite"></div>' +
      '<div class="ed-3d"><div class="v3d" id="ar3d"></div><div class="ed-3dbar"><button type="button" class="chip" data-roof aria-pressed="false">Крыша</button><span class="hint">Вращайте пальцем, щипок приближает</span></div></div></div></div></section>' +
      '<div class="cols ed-low"><div class="card"><h2>Правки словами</h2><div class="row">' + quick.map(function (x) { return '<button class="chip" data-ed="' + esc(x) + '">' + esc(x) + '</button>'; }).join('') + '</div><div class="row" style="margin-top:10px;flex-wrap:nowrap"><input class="in" id="arE" placeholder="Например: добавить окно в кабинет"><button class="btn" data-run>Применить</button></div>' + (A.msg ? '<p class="small" style="margin-top:8px">' + esc(A.msg) + '</p>' : '') +
      '<h3 style="margin-top:16px">История правок</h3><ol class="hist-l" id="edHist"></ol></div>' +
      '<div class="stack"><div class="card"><h2>Проверка правил</h2><ul class="chk-l" id="edChk"></ul></div><button class="btn lg wide" data-goep>Собрать эскизный проект' + ico('arrow', 18) + '</button></div></div>';
    var cv = $('#edPlan', body), wrap = $('.ed', body), el3 = $('#ar3d', body);
    function need3d() { return view !== 'plan'; }
    function sync3d(m) {
      if (!need3d()) return;
      if (!api) { api = mount3d('arch', el3, m, fin3d(p.fin), roofOn); k3 = ''; dim3 = [m.W, m.D]; }
      var k = JSON.stringify([m.W, m.D, m.rooms.map(function (r) { return [r.id, r.x0, r.y0, r.x1, r.y1, r.type]; }), m.walls.map(function (w) { return [w.id, w.x0, w.y0, w.x1, w.y1]; }), m.openings.map(function (q) { return [q.key, q.at, q.w, q.sill, q.head, q.kind]; }), m.furniture.map(function (f) { return [f.key, f.x0, f.y0, f.x1, f.y1, f.ang || 0]; }), m.terrace, m.porch, m.geom]);
      if (k === k3 || !api) return;
      var refit = !k3 || Math.abs(dim3[0] - m.W) > 1.5 || Math.abs(dim3[1] - m.D) > 1.5; if (k3) api.update(m, fin3d(p.fin), refit); k3 = k; dim3 = [m.W, m.D];
    }
    function side(m) {
      $('#edStat', body).textContent = fx(m.areas.total, 1) + ' м² · ' + fx(m.W, 2) + ' × ' + fx(m.D, 2) + ' м';
      $('[data-undo]', body).disabled = !A.hi; $('[data-redo]', body).disabled = A.hi >= A.hist.length - 1;
      var ch = window.OTRules.check(m, resolveQ(archSnap().q), {}).concat((m.roomErrors || []).map(function (t) { return { lvl: 'warn', text: t }; }));
      ch.sort(function (a, b) { return { error: 0, warn: 1, info: 2, ok: 3 }[a.lvl] - { error: 0, warn: 1, info: 2, ok: 3 }[b.lvl]; });
      $('#edChk', body).innerHTML = ch.map(function (c) { return '<li class="' + c.lvl + '"><span>' + ({ ok: '✓', warn: '!', error: '×', info: 'i' }[c.lvl]) + '</span>' + esc(c.text) + '</li>'; }).join('');
      var from = Math.max(0, A.hist.length - 8);
      $('#edHist', body).innerHTML = (from ? '<li class="muted">… ещё ' + from + '</li>' : '') + A.hist.slice(from).map(function (h, i) { var j = i + from; return '<li' + (j === A.hi ? ' aria-current="step"' : j > A.hi ? ' class="undone"' : '') + '><button type="button" data-hi="' + j + '">' + esc(h.label) + '</button></li>'; }).join('');
    }
    var E = planEditor({
      canvas: cv, insp: $('#edInsp', body), snap: archSnap, prev: prevAreas,
      commit: function (s2, label, gkey) {
        A.hist = A.hist.slice(0, A.hi + 1); var last = A.hist[A.hist.length - 1];
        if (gkey && last && last.gkey === gkey && A.hist.length > 1) A.hist.pop();
        A.hist.push({ label: label, snap: s2, gkey: gkey || null }); if (A.hist.length > 60) A.hist.splice(1, A.hist.length - 60);
        A.hi = A.hist.length - 1; A.res = null; A.msg = ''; A.changed.push(String(label).toLowerCase()); E.draw();
      },
      onModel: function (m, dragging) { if (dragging) return; side(m); sync3d(m); }
    });
    afterEdit = function () { if (body.isConnected) { E.draw(); var mm = $('.ed-low .small', body); if (mm) mm.textContent = A.msg; else if (A.msg) pWork(); } else pWork(); };
    E.draw();
    on(body, '[data-vw]', 'click', function (e, t) {
      view = A.view = t.dataset.vw; wrap.setAttribute('data-view', view); $$('[data-vw]', body).forEach(function (x) { x.setAttribute('aria-pressed', x === t); });
      if (!need3d()) { close3d('arch'); api = null; el3.innerHTML = ''; } else if (!api) E.draw();
    });
    on(body, '[data-roof]', 'click', function (e, t) { roofOn = !roofOn; t.setAttribute('aria-pressed', roofOn); if (api) api.setRoof(roofOn); });
    on(body, '[data-ed]', 'click', function (e, t) { runEdit(t.dataset.ed); });
    on(body, '[data-run]', 'click', function () { runEdit($('#arE', body).value); });
    $('#arE', body).addEventListener('keydown', function (e) { if (e.key === 'Enter') runEdit(e.target.value); });
    function jump(i) { if (i < 0 || i > A.hist.length - 1 || i === A.hi) return; A.hi = i; A.res = null; E.draw(); }
    on(body, '[data-undo]', 'click', function () { jump(A.hi - 1); });
    on(body, '[data-redo]', 'click', function () { jump(A.hi + 1); });
    on(body, '[data-hi]', 'click', function (e, t) { jump(+t.dataset.hi); });
    on(body, '[data-dxf]', 'click', function () { download(code(p) + '_План_v' + nextV(p) + '_' + TODAY + '.dxf', window.OTDXF.build(Object.assign({ name: catTitle(CATBY[p.cat]), publisher: S.brand.name }, modelOf(archSnap()))), 'application/dxf'); });
    on(body, '[data-goep]', 'click', function () { A.step = 'ep'; rerender(); });
    if (window._edKey) document.removeEventListener('keydown', window._edKey);
    window._edKey = function (e) {
      if (!body.isConnected) { document.removeEventListener('keydown', window._edKey); window._edKey = null; return; }
      if (E.key(e)) { e.preventDefault(); return; }
      var mod = e.metaKey || e.ctrlKey, tg = e.target; if (!mod || (tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA'))) return;
      if (e.key.toLowerCase() === 'z') { e.preventDefault(); jump(e.shiftKey ? A.hi + 1 : A.hi - 1); }
    };
    document.addEventListener('keydown', window._edKey);
  }
  function prevAreas() { if (A.hi < 1) return null; var o = {}; modelOf(A.hist[A.hi - 1].snap).rooms.forEach(function (r) { o[r.id] = r.area; }); return o; }
  function runEdit(text) {
    var t = String(text || '').trim(); if (!t) return;
    var sn = archSnap(), m = modelOf(sn), RE = null, rest = t;
    try { RE = window.OTRoomEdit.parse(m, t, { geom: Object.assign({}, GDEF, sn.geom), ed: sn.ed }); rest = RE.rest.join(', '); } catch (e) { RE = null; }
    var has = !!RE && (RE.rooms.length || Object.keys(RE.walls).length || RE.add.length || Object.keys(RE.del).length || Object.keys(RE.geom).length || !!RE.q);
    var r = rest ? window.OTBrief.parseEdit(rest) : { ops: [], unknown: [] };
    if (r.ops.some(function (o) { return o.k === 'pano' && o.v; })) r.ops = r.ops.filter(function (o) { return o.k !== 'winH'; }); /* панорамные окна сами задают высоту в жилых комнатах */
    if (!has && !r.ops.length) { A.msg = ((RE && RE.notes.length) ? RE.notes.join(' · ') + ' ' : 'Не понял правку «' + t + '». ') + 'Примеры: «котельную ближе к входу», «увеличить спальню 2 на 50 см», «добавить окно в кабинет», «увеличить террасу».'; afterEdit(); return; }
    var s = clone(sn), labels = [];
    s.ed = s.ed || { ops: {}, add: [] };
    if (has) { s.ed.ops = Object.assign({}, s.ed.ops || {}, RE.del); s.ed.add = (s.ed.add || []).concat(RE.add); s.ed.walls = Object.assign({}, s.ed.walls || {}, RE.walls); if (RE.rooms.length) s.ed.rooms = (s.ed.rooms || []).concat(RE.rooms); Object.assign(s.geom, RE.geom); if (RE.q) Object.assign(s.q, RE.q); labels = labels.concat(RE.labels); }
    var R = resolveQ(s.q), base0 = window.OTGen.program(resolveQ(sn.q), 1).reduce(function (a, x) { return a + x.base; }, 0);
    r.ops.forEach(function (o) {
      labels.push(o.label);
      if (o.k === 'terScale') { s.q.terrace = true; ['terW', 'terD'].forEach(function (k) { var tr = m.terrace, b0 = s.geom[k] != null ? s.geom[k] : tr ? (k === 'terW' ? (tr.side === 'east' ? tr.y1 - tr.y0 : tr.x1 - tr.x0) : (tr.side === 'east' ? tr.x1 - tr.x0 : tr.y1 - tr.y0)) : (k === 'terW' ? 6 : 3); s.geom[k] = Math.round(Math.min(k === 'terW' ? 12 : 6, Math.max(k === 'terW' ? 2 : 1.5, b0 + o.v * (k === 'terW' ? 1.5 : 0.75))) * 100) / 100; }); return; }
      if (o.k === 'lkScale') { if (o.mul) s.q.lkScale = Math.round(Math.min(1.8, Math.max(0.7, R.lkScale * o.mul)) * 100) / 100; if (o.addM2) s.q.lkAdd = (s.q.lkAdd || 0) + o.addM2; }
      else if (o.k === 'strategy') { if (o.v === 'split') { s.strategy = 'split'; s.shape = 'line'; } else if (o.v === 'deep') { s.deep = true; s.shape = 'line'; } else s.strategy = o.v; }
      else if (o.k === 'shape') { if (o.v === 'deep') { s.deep = true; s.shape = 'line'; } else { s.shape = o.v; s.deep = false; if (o.v !== 'line') s.strategy = 'end'; } }
      else if (o.k === 'terraceSide') { s.q.terrace = true; s.q.terraceSide = o.toggle ? (R.terraceSide === 'east' ? 'north' : 'east') : o.v; }
      else if (GDEF[o.k] !== undefined) { s.geom[o.k] = o.v; if (o.k === 'roof') s.geom.pitch = PITCH[o.v]; }
      else if (o.add) { var bs = o.k === 'baths' ? (R.baths || (R.master ? 2 : 1)) : (R[o.k] || 0); s.q[o.k] = bs + o.add; }
      else s.q[o.k] = o.v;
    });
    if (s.q.area) { var d = Math.round(window.OTGen.program(resolveQ(s.q), 1).reduce(function (a, x) { return a + x.base; }, 0) - base0); if (Math.abs(d) >= 1) s.q.area = Math.max(60, (sn.q.area || 100) + d); }
    var lab = labels.join(', ') || 'Правка';
    A.hist = A.hist.slice(0, A.hi + 1); A.hist.push({ label: lab, snap: s }); A.hi = A.hist.length - 1; A.res = null; A.changed.push(lab.toLowerCase());
    A.msg = 'Сделано: ' + lab + (RE && RE.notes.length ? ' · ' + RE.notes.join(' · ') : '') + (r.unknown.length ? ' · не понял: «' + r.unknown.join('», «') + '»' : '');
    afterEdit();
  }
  function pEp() {
    fresh();
    var v = nextV(p), fn = fileName(p, 'ЭП', v, TODAY), res = A.res, changed = A.changed.length ? uniq(A.changed).join('; ') : (p.remark ? 'по замечаниям: ' + p.remark.text.toLowerCase() : '');
    body.innerHTML = '<div class="cols-31"><div class="card"><div class="row sb"><h2 style="margin:0">Эскизный проект · ' + (res ? res.sheets.length + ' листов А3' : 'не собран') + '</h2><button class="btn gh sm" data-build>' + (res ? 'Пересобрать' : 'Собрать') + '</button></div><p class="small muted" style="margin:4px 0 10px" id="epSt">' + (A.busy ? 'Собираю…' : res ? 'Самопроверка: ' + (function (n) { return n + ' ' + plural(n, 'замечание', 'замечания', 'замечаний'); })(res.checks.filter(function (c) { return c.lvl === 'warn'; }).length) + '. Штамп, логотип и номер берутся из бренда бригады.' : 'Нажмите «Собрать»: снимки фасадов с 3D, разрезы, спецификации, узлы, общие данные с самопроверкой по СП.') + '</p>' +
      (res ? '<div class="sheets">' + res.sheets.map(function (sh, i) { return '<button class="sht" data-sh="' + i + '"><img alt="' + esc(sh.title) + '" loading="lazy" src="' + window.OTSketch.dataUrl(sh, 700) + '"><span>' + sh.label + ' · ' + esc(sh.title) + '</span></button>'; }).join('') + '</div><details class="more" style="margin-top:10px"><summary>Самопроверка проекта</summary><ul class="chk-l">' + res.checks.map(function (c) { return '<li class="' + c.lvl + '"><span>' + ({ ok: '✓', warn: '!', info: 'i' }[c.lvl]) + '</span>' + esc(c.text) + '</li>'; }).join('') + '</ul></details>' : '<div class="empty" style="min-height:220px">Листы появятся здесь</div>') + '</div>' +
      '<div class="stack"><div class="card rel"><h2>Выпустить версию</h2><label class="f"><span>Имя файла ставит система</span><div class="fname mono">' + esc(fn) + '</div></label><label class="f"><span>Что изменилось (одна строка для клиента и коллег)</span><input class="in" id="epCh" value="' + esc(changed) + '" maxlength="140"></label>' +
      '<label class="chk"><input type="checkbox" id="epSign"> Проверил и подписал архитектор</label><button class="btn" data-rel' + (res ? '' : ' disabled') + ' style="width:100%">Выпустить версию v' + v + '</button><p class="small muted" style="margin-top:8px">≈10 секунд: файл получает имя → PDF в хранилище → статус в карточке «ЭП отправлен» → клиенту SMS/MAX «Новая версия ЭП» → его ответ вернётся в карточку.</p></div>' +
      '<div class="card"><button class="btn gh" data-pdf' + (res ? '' : ' disabled') + ' style="width:100%">Скачать PDF (А3, ' + (res ? res.sheets.length : 15) + ' листов)</button><p class="note" style="margin-top:10px">ЭП это эскиз, а не рабочий проект. Самопроверка по СП не заменяет проверку и подпись специалиста.</p></div></div></div>';
    on(body, '[data-build]', 'click', buildEp);
    on(body, '[data-sh]', 'click', function (e, t) { var sh = A.res.sheets[+t.dataset.sh]; modal('<h2 style="margin:0 90px 10px 0">Лист ' + sh.label + ' · ' + esc(sh.title) + '</h2><img alt="" style="width:100%;height:auto;border:1px solid var(--line);border-radius:8px" src="' + window.OTSketch.dataUrl(sh, 2000) + '">'); });
    on(body, '[data-rel]', 'click', function () { release(p, v, $('#epCh', body).value.trim(), $('#epSign', body).checked); });
    on(body, '[data-pdf]', 'click', function (e, t) { t.disabled = true; var st = $('#epSt', body); window.OTSketch.toPdf(Object.assign({}, A.res, { fileName: A.relName || fn }), function (i, n) { st.textContent = 'Собираю PDF: лист ' + i + ' из ' + n; }).then(function (r) { st.textContent = 'PDF готов: ' + r.name + ' · ' + fx(r.size / 1048576, 1) + ' МБ'; return download(r.name, r.blob); }).catch(function (er) { st.textContent = 'PDF не собрался: ' + (er && er.message || er) + ' (jsPDF грузится с CDN)'; }).then(function () { t.disabled = false; }); });
    if (!res && !A.busy) buildEp();
  }
  function buildEp() {
    if (A.busy) return; A.busy = true; var st = $('#epSt', body); if (st) st.textContent = 'Снимаю фасады, кровлю и виды с 3D-модели…';
    var m = modelOf(archSnap()), f = fin3d(p.fin);
    window.OTSketch.takeShots(m, f).then(function (shots) {
      if (st) st.textContent = 'Собираю листы…';
      return window.OTSketch.build(m, f, { title: catTitle(CATBY[p.cat]), address: p.parcel.addr, client: p.client.name, code: code(p) }, shots || { elev: {}, views: {} }).then(function (res) { res.noShots = !shots; A.res = res; });
    }).catch(function (e) { toast('Эскизный проект не собрался: ' + esc(e && e.message || e)); }).then(function () { A.busy = false; if (S.role === 'arch' && A.step === 'ep') pEp(); });
  }
  function release(p, v, changed, signed) {
    if (!A.res) return; if (!signed) { toast('Клиент видит только подписанные версии. Отметьте «Проверил и подписал архитектор».'); return; }
    if (!changed) { toast('Добавьте строку «Что изменилось», чтобы клиент увидел разницу без сравнения PDF.'); return; }
    p.docs.forEach(function (d) { if (d.kind === 'ЭП' && !/Согласовано/.test(d.status) && !/Заменена/.test(d.status)) d.status = 'Заменена версией ' + v; });
    p.snap = clone(archSnap()); var m = modelOf(p.snap), e = estimate(m, p.fin, p.full); p.money.price = Math.round(e.total / 1000) * 1000; p.money.cost = Math.round(p.money.price * (p.costK || PRICE.costK) / 1000) * 1000;
    p.docs.push({ kind: 'ЭП', v: v, date: TODAY, status: 'Отправлено клиенту', changed: changed, by: 'Архитектор', signed: true });
    p.epRes = A.res; A.relName = fileName(p, 'ЭП', v, TODAY); p.remark = null; p.status = 'ЭП отправлен'; if (p.stage < 1) p.stage = 1;
    addHist(p, 'Архитектор', 'Выпущена версия ЭП v' + v + ' (' + A.relName + '): ' + changed);
    A.hist = [{ label: 'Версия в карточке (v' + v + ')', snap: clone(p.snap) }]; A.hi = 0; A.changed = [];
    notify(p, 'Новая версия эскизного проекта v' + v + '. Посмотреть', true);
    toast('Версия выпущена: <span class="mono">' + esc(A.relName) + '</span>. Статус в карточке: «ЭП отправлен».');
    pEp();
  }
  function pBase() {
    fresh();
    var F = S.baseF = S.baseF || { min: 60, max: 200, beds: 0, ter: false, office: false, shape: '' };
    var list = CAT.filter(function (c) { var m = c.m, beds = m.rooms.filter(function (r) { return r.type === 'bed' || r.type === 'master'; }).length; return m.areas.total >= F.min && m.areas.total <= F.max && (!F.beds || beds >= F.beds) && (!F.ter || m.terrace) && (!F.office || c.q.office) && (!F.shape || c.v.shape === F.shape); });
    body.innerHTML = '<div class="card"><h2>База проектов бригады</h2><div class="row"><label class="f" style="margin:0">Площадь от <input class="in" type="number" data-bf="min" value="' + F.min + '" style="width:90px"></label><label class="f" style="margin:0">до <input class="in" type="number" data-bf="max" value="' + F.max + '" style="width:90px"></label><label class="f" style="margin:0">Спален от <input class="in" type="number" data-bf="beds" value="' + F.beds + '" style="width:70px" min="0" max="5"></label><label class="chk"><input type="checkbox" data-bf="ter"' + (F.ter ? ' checked' : '') + '> терраса</label><label class="chk"><input type="checkbox" data-bf="office"' + (F.office ? ' checked' : '') + '> кабинет</label><select class="in" data-bf="shape" style="width:auto"><option value="">любая форма</option><option value="line"' + (F.shape === 'line' ? ' selected' : '') + '>прямоугольный</option><option value="L"' + (F.shape === 'L' ? ' selected' : '') + '>Г-образный</option><option value="U"' + (F.shape === 'U' ? ' selected' : '') + '>П-образный</option></select></div></div>' +
      '<div class="vgrid" style="margin-top:12px">' + (list.map(function (c) { var m = c.m, e = estimate(m, FIN_PRESETS[0], false), e2 = estimate(m, FIN_PRESETS[0], true); return '<article class="card"><div class="row sb"><b>' + esc(catTitle(c)) + '</b><span class="tag">' + fx(m.areas.total, 0) + ' м²</span></div><div class="plan" style="margin:8px 0">' + planSvg(m, { mini: true, furn: true }) + '</div><p class="small">Коробка ' + mln(e.box) + ' · под ключ ' + mln(e2.total) + '</p><div class="row" style="margin-top:8px"><button class="btn sm" data-open="' + c.id + '">Открыть в конструкторе</button><button class="btn gh sm" data-bdxf="' + c.id + '">DXF · zip</button></div></article>'; }).join('') || '<div class="empty">Ничего не нашлось. Ослабьте фильтры.</div>') + '</div><p class="small muted" style="margin-top:8px">В базе только проекты бригады, построенные генератором. Сторонние планировки публикуются только с разрешения авторов.</p>';
    on(body, '[data-bf]', 'change', function (e, t) { var k = t.dataset.bf; F[k] = t.type === 'checkbox' ? t.checked : t.tagName === 'SELECT' ? t.value : +t.value; pBase(); });
    on(body, '[data-open]', 'click', function (e, t) { var c = CATBY[t.dataset.open]; A.hist = A.hist.slice(0, A.hi + 1); A.hist.push({ label: 'Из базы: ' + catTitle(c), snap: clone(c.snap) }); A.hi = A.hist.length - 1; A.changed.push('проект из базы «' + catTitle(c) + '»'); A.res = null; A.step = 'work'; rerender(); });
    on(body, '[data-bdxf]', 'click', function (e, t) { var c = CATBY[t.dataset.bdxf]; download(catTitle(c).replace(/\s+/g, '_') + '_план.dxf', window.OTDXF.build(Object.assign({ name: catTitle(c), publisher: S.brand.name }, c.m)), 'application/dxf'); });
  }
  paint();
};
function nextV(p) { var d = lastDoc(p, 'ЭП'); return d ? d.v + 1 : 1; }
function uniq(a) { return a.filter(function (x, i) { return a.indexOf(x) === i; }); }
