/* ================= 3. Воронка и карточка проекта (9 блоков) ================= */
VIEWS.funnel = function (root) {
  var cur = P(S.sel.proj) || S.projects[0];
  root.innerHTML = '<div class="scr-h"><div><h1>Проекты</h1><p>Одна карточка на весь путь дома. Номер проекта стоит в карточке, в имени каждого файла и в заявках поставщикам и в ссылке клиента.</p></div><div class="sp"></div><span class="mk real">Работает в прототипе</span></div>' +
    '<div class="kan" id="kan">' + STAGES.map(function (st, i) { var ps = S.projects.filter(function (p) { return p.stage === i; }); return '<section class="kcol"><h3><span>' + (i + 1) + '. ' + st + '</span><span class="tag">' + ps.length + '</span></h3>' + ps.map(function (p) { return '<button class="kc' + (p === cur ? ' on' : '') + '" data-p="' + p.num + '"><span class="mono small">' + esc(code(p)) + '</span><b>' + esc(p.client.name) + '</b><span class="small muted">' + esc(catTitle(CATBY[p.cat])) + '</span><span class="tag ' + statusTone(p) + '">' + esc(p.status) + '</span></button>'; }).join('') + '</section>'; }).join('') + '</div>' +
    '<div id="card" style="margin-top:16px"></div>';
  on(root, '[data-p]', 'click', function (e, t) { S.sel.proj = +t.dataset.p; $$('.kc', root).forEach(function (x) { x.classList.toggle('on', x === t); }); paintCard(); $('#card', root).scrollIntoView({ behavior: 'smooth', block: 'start' }); });
  function paintCard() { var p = P(S.sel.proj) || S.projects[0], o = $('#card', root), n = o.cloneNode(false); o.parentNode.replaceChild(n, o); n.innerHTML = cardHtml(p); bindCard(n, p, function () { rerender(); }); }
  paintCard();
};
function statusTone(p) { return /замечан|проверк|Новая/.test(p.status) ? 'warn' : /Гарант|Согласов|Подписан/.test(p.status) ? 'ok' : 'b'; }
function cardHtml(p) {
  var c = CATBY[p.cat], m = modelOf(p.snap), e = estimate(m, p.fin, p.full), d = lastDoc(p, 'ЭП');
  var blk = function (n, t, owner, body) { return '<section class="blk b' + n + '"><div class="blk-h"><span class="bn">' + n + '</span><b>' + t + '</b><span class="small muted">' + owner + '</span></div>' + body + '</section>'; };
  var docs = p.docs.map(function (x) { return '<li><span class="mono small">' + esc(fileName(p, x.kind, x.v, x.date)) + '</span><span class="tag ' + (/Соглас|Подпис|Выдан/.test(x.status) ? 'ok' : /замеч/.test(x.status) ? 'warn' : /Заменена/.test(x.status) ? '' : 'b') + '">' + esc(x.status) + '</span><span class="small muted">' + esc(x.changed) + '</span></li>'; }).join('') || '<li class="muted small">Пока нет документов</li>';
  var paid = p.money.paid || 0, sch = p.money.schedule || [];
  var b = p.build ? p.build.map(function (s) { return '<span class="tag ' + (s.status === 'accepted' ? 'ok' : s.status === 'done' ? 'b' : s.status === 'work' ? 'warn' : '') + '">' + s.name + '</span>'; }).join(' ') : '<span class="muted small">Стройка начнётся после подписанного договора и согласованного проекта</span>';
  var sup = p.supply ? p.supply.reqs.map(function (r) { return '<li>' + esc(r.name) + ' <span class="tag ' + (r.st === 'Подтверждено' ? 'ok' : 'b') + '">' + r.st + '</span></li>'; }).join('') : '';
  return '<article class="pcard pcard-b"><div class="tile ptop"><div class="row sb" style="gap:10px"><div><span class="mono" style="font-size:20px;font-weight:700">' + esc(code(p)) + '</span> <span class="tag ' + statusTone(p) + '">' + esc(p.status) + '</span><h2 style="margin:6px 0 0;font-size:22px">' + esc(p.client.name) + ' · ' + esc(catTitle(c)) + '</h2></div><div class="row"><button class="btn sm" data-act="client">Страница клиента</button><button class="btn gh sm" data-act="arch">В конструктор</button><button class="btn gh sm" data-act="next">Следующий этап →</button></div></div>' +
    '<div style="margin:14px 0 0">' + railHtml(p.stage) + '</div></div>' +
    '<div class="blks">' +
    blk(1, 'Клиент', 'менеджер', '<p>' + esc(p.client.name) + '</p><p class="small muted">' + esc(p.client.phone) + ' · уведомления: ' + esc(p.client.channel) + '</p><p class="small"><span class="tag ok">согласие на ПД отдельным документом</span></p>') +
    blk(2, 'Источник', 'автоматически', '<p>' + esc(p.source.tag) + '</p><p class="small muted">' + esc(p.source.at) + '</p>') +
    blk(3, 'Участок', 'менеджер', '<p>' + esc(p.parcel.addr) + '</p><p class="small muted">' + p.parcel.W + ' × ' + p.parcel.D + ' м' + (p.parcel.cad ? ' · КН ' + esc(p.parcel.cad) : '') + (p.parcel.fit ? ' · ' + esc(p.parcel.fit) : '') + '</p>' + (lastDoc(p, 'Акт-пятна') ? '<p class="small"><span class="tag ok">акт пятна застройки v' + lastDoc(p, 'Акт-пятна').v + '</span></p>' : '<p class="small muted">Акт пятна появится после выезда прораба</p>')) +
    blk(4, 'Дом и конфигурация', 'менеджер с клиентом', '<div class="row" style="gap:10px;align-items:flex-start;flex-wrap:nowrap"><div class="plan" style="width:120px;flex:none">' + planSvg(m, { mini: true }) + '</div><div><p>' + esc(catTitle(c)) + ' · ' + fx(m.areas.total, 1) + ' м²</p><p class="small muted">' + fx(m.W, 1) + ' × ' + fx(m.D, 1) + ' м · ' + (m.terrace ? 'терраса ' + fx(m.terrace.area, 1) + ' м²' : 'без террасы') + ' · отделка «' + esc(p.fin.name || 'своя') + '»' + (m.geom.pano ? ' · панорамные окна' : '') + '</p><p class="small muted">Модель дома одна, данные вводятся один раз</p></div></div>') +
    blk(5, 'Документы и версии', 'архитектор, конструктор, менеджер', '<ul class="docs">' + docs + '</ul>') +
    blk(6, 'Деньги', 'сметчик, руководство', '<table class="t"><tr><td>Цена</td><td class="n">' + rub(p.money.price) + '</td></tr><tr><td>Себестоимость <span class="tag">не видит клиент</span></td><td class="n">' + rub(p.money.cost) + '</td></tr><tr><td>Маржа <span class="tag">не видит клиент</span></td><td class="n">' + fx((1 - p.money.cost / p.money.price) * 100, 1) + ' %</td></tr><tr><td>Получено</td><td class="n">' + rub(paid) + '</td></tr></table>' + (sch.length ? '<p class="small muted" style="margin-top:6px">' + sch.map(function (s) { return s[0] + ' ' + Math.round(s[1] * 100) + '% до ' + ru(s[2]) + (s[3] ? ' ✓' : ''); }).join(' · ') + '</p>' : '') + '<p class="small muted"><span class="mk hyp">Демо-цифры</span> смету считает формула по модели</p>') +
    blk(7, 'Снабжение', 'снабженец', sup ? '<ul class="docs">' + sup + '</ul>' : '<p class="small muted">' + (p.stage >= 3 ? 'Ведомость из модели готова, откройте «Снабжение»' : 'Ведомость появится на стадии «Проект»') + '</p>') +
    blk(8, 'Стройка', 'прораб', '<div class="row" style="gap:4px">' + b + '</div>' + (p.warranty ? '<p class="small" style="margin-top:6px">Гарантия до ' + ru(p.warranty.until) + ' · заявок: ' + p.warranty.claims.length + '</p>' : '')) +
    blk(9, 'Общение', 'все', '<p class="small">' + (p.remark ? 'Замечание клиента к v' + p.remark.v + ': «' + esc(p.remark.text) + '»' : 'Канал: ' + esc(p.client.channel) + ', переписка и согласования здесь') + '</p><p class="small muted">Клиент нажимает кнопки на своей странице, ответ сразу приходит в карточку</p>') +
    '</div>' +
    '<section class="tile b-hist"><div class="t-h"><span class="t-i">' + ico('clock', 18) + '</span><span class="t-l">История</span></div><ul class="hist">' + p.hist.slice().reverse().map(function (h) { return '<li><time>' + esc(h[0]) + '</time><span><span class="who">' + esc(h[1]) + '.</span> ' + esc(h[2]) + '</span></li>'; }).join('') + '</ul></section></article>';
}
function bindCard(box, p, repaint) {
  on(box, '[data-act]', 'click', function (e, t) {
    var a = t.dataset.act;
    if (a === 'client') { S.sel.cli = p.num; go('client'); }
    if (a === 'arch') { S.sel.arch = p.num; go('arch'); }
    if (a === 'next') {
      var need = gate(p); if (need) { toast('Нельзя перейти дальше: ' + esc(need)); return; }
      if (p.stage >= 5) { toast('Это последний этап.'); return; }
      p.stage++; p.status = STAGES[p.stage]; addHist(p, 'Менеджер', 'Проект переведён на этап «' + STAGES[p.stage] + '»'); repaint && repaint();
    }
  });
}
/* правило передачи: следующий этап — только когда в карточке есть обязательный результат предыдущего */
function gate(p) {
  var ep = lastDoc(p, 'ЭП'), dog = lastDoc(p, 'Договор');
  if (p.stage === 0 && !p.client.phone) return 'нет контакта клиента';
  if (p.stage === 1 && !(ep && ep.status === 'Согласовано')) return 'нужен согласованный клиентом эскизный проект';
  if (p.stage === 2 && !(dog && dog.status === 'Подписан')) return 'нужен подписанный договор';
  if (p.stage === 3 && !(p.kr && p.kr.status === 'Принято')) return 'нужна проверка конструктива (КР) и согласованный проект';
  if (p.stage === 4 && p.build && p.build.some(function (s) { return s.status !== 'accepted'; })) return 'не все этапы стройки приняты клиентом';
  return '';
}

/* ================= 4. Менеджер: задачи на сегодня, КП и договор по шаблону из модели ================= */
VIEWS.manager = function (root) {
  var tasks = managerTasks();
  root.innerHTML = '<div class="scr-h"><div><h1>Менеджер</h1><p>Утром один экран: задачи создаёт сама карточка, когда проект переходит на новую стадию. КП и договор заполняются из модели дома.</p></div></div>' +
    '<div class="cols-13"><div class="card"><h2>Задачи на сегодня</h2><ul class="tasks">' + tasks.map(function (t, i) { return '<li><label class="chk"><input type="checkbox" data-t="' + i + '"><span><b>' + esc(t[0]) + '</b><br><span class="small muted">' + esc(t[1]) + '</span></span></label>' + (t[2] ? '<button class="btn gh sm" data-open="' + t[2] + '">Открыть</button>' : '') + '</li>'; }).join('') + '</ul></div>' +
    '<div class="card"><div class="row sb"><h2 style="margin:0">КП и договор по шаблону</h2>' + '<div style="width:min(100%,380px)">' + projSelect('mgP', S.sel.mgr || 15) + '</div></div><div class="row" style="margin:10px 0"><button class="chip" data-doc="kp" aria-pressed="true">Коммерческое предложение</button><button class="chip" data-doc="dog" aria-pressed="false">Договор подряда</button><label class="chk" style="margin:0 0 0 auto"><input type="checkbox" id="mgFull" checked> под ключ</label></div><div id="mgDoc"></div></div></div>';
  var kind = 'kp';
  function paint() { var p = P(+$('#mgP', root).value); S.sel.mgr = p.num; p.full = $('#mgFull', root).checked; $('#mgDoc', root).innerHTML = kind === 'kp' ? kpHtml(p) : dogHtml(p); }
  $('#mgP', root).addEventListener('change', paint); $('#mgFull', root).addEventListener('change', paint);
  on(root, '[data-doc]', 'click', function (e, t) { kind = t.dataset.doc; $$('[data-doc]', root).forEach(function (x) { x.setAttribute('aria-pressed', x === t); }); paint(); });
  on(root, '[data-open]', 'click', function (e, t) { var a = t.dataset.open.split(':'); S.sel[a[0] === 'funnel' ? 'proj' : a[0] === 'arch' ? 'arch' : a[0] === 'client' ? 'cli' : a[0] === 'kr' ? 'kr' : 'proj'] = +a[1]; go(a[0]); });
  on(root, '[data-t]', 'change', function (e, t) { t.closest('li').style.opacity = t.checked ? .45 : 1; });
  on(root, '[data-mgdl]', 'click', function () { var p = P(+$('#mgP', root).value), h = $('#mgDoc .docpaper', root).outerHTML; download(code(p) + '_' + (kind === 'kp' ? 'КП' : 'Договор') + '_v1_' + TODAY + '.html', '<!DOCTYPE html><html lang="ru"><meta charset="utf-8"><title>' + code(p) + '</title><body style="font-family:Arial,sans-serif;max-width:820px;margin:24px auto">' + h + '</body></html>', 'text/html;charset=utf-8'); });
  on(root, '[data-mgsend]', 'click', function () { var p = P(+$('#mgP', root).value); p.docs.push({ kind: kind === 'kp' ? 'КП' : 'Договор', v: 1, date: TODAY, status: kind === 'kp' ? 'Отправлено клиенту' : 'На подписи', changed: kind === 'kp' ? 'Смета по модели, ' + (p.full ? 'под ключ' : 'коробка') : 'Проект договора по шаблону', by: 'Менеджер', signed: true }); addHist(p, 'Менеджер', (kind === 'kp' ? 'КП' : 'Договор') + ' по шаблону добавлен в документы'); notify(p, (kind === 'kp' ? 'Коммерческое предложение' : 'Проект договора') + '. Посмотреть', true); });
  paint();
};
function managerTasks() {
  var T = [];
  S.projects.forEach(function (p) {
    if (p.stage === 0) T.push(['Позвонить: ' + p.client.name, code(p) + ' · заявка ' + p.source.tag + ' · ' + p.source.at + ', позвонить в течение 15 минут', 'funnel:' + p.num]);
    if (p.remark && p.status === 'ЭП: есть замечания') T.push(['Замечания к ЭП: ' + p.client.name, code(p) + ' · «' + p.remark.text + '», задача у архитектора, держите клиента в курсе', 'arch:' + p.num]);
    var ep = lastDoc(p, 'ЭП'); if (p.stage === 1 && ep && ep.status === 'Отправлено клиенту') T.push(['Напомнить про ЭП v' + ep.v + ': ' + p.client.name, code(p) + ' · отправлен ' + ru(ep.date) + ', ответа нет', 'client:' + p.num]);
    if (p.stage === 1 && ep && ep.status === 'Согласовано') T.push(['Подготовить КП и договор: ' + p.client.name, code(p) + ' · ЭП согласован, шаблон заполнится из модели', null]);
    if (p.kr && p.kr.status !== 'Принято') T.push(['Проверка конструктива: ' + p.client.name, code(p) + ' · у конструктора с ' + ru(p.kr.since), 'kr:' + p.num]);
    (p.money.schedule || []).forEach(function (s) { if (!s[3] && s[2] <= '2026-12-31') T.push(['Счёт клиенту: ' + s[0], code(p) + ' · ' + p.client.name + ' · срок ' + ru(s[2]), 'funnel:' + p.num]); });
    if (p.warranty) p.warranty.claims.forEach(function (c) { if (c.status !== 'Закрыта') T.push(['Гарантия: ' + c.text, code(p) + ' · ' + p.client.name + ' · срок ' + ru(c.due), 'funnel:' + p.num]); });
  });
  return T;
}
function docHead(p, title) { var b = S.brand; return '<div class="dh"><span class="lgx">' + logoSVG(b, 46) + '</span><div><b>' + esc(b.name) + '</b><br><span class="small muted">' + esc(b.city) + ' · ' + esc(b.phone) + '</span></div><div style="margin-left:auto;text-align:right"><b>' + title + '</b><br><span class="mono small">' + esc(code(p)) + ' · ' + ru(TODAY) + '</span></div></div>'; }
function kpHtml(p) {
  var m = modelOf(p.snap), c = CATBY[p.cat], e = estimate(m, p.fin, p.full);
  return '<div class="docpaper">' + docHead(p, 'Коммерческое предложение') +
    '<p style="margin:12px 0 4px">Для: <b>' + esc(p.client.name) + '</b> · участок: ' + esc(p.parcel.addr) + '</p><h3 style="font-size:20px;margin:8px 0">' + esc(catTitle(c)) + ', ' + fx(m.areas.total, 1) + ' м², ' + (p.full ? 'под ключ' : 'коробка (тёплый контур)') + '</h3>' +
    '<div class="cols" style="gap:12px"><div class="plan">' + planSvg(m, { mini: true, furn: true }) + '</div><table class="t"><tr><td>Габариты</td><td class="n">' + fx(m.W, 2) + ' × ' + fx(m.D, 2) + ' м</td></tr><tr><td>Площадь застройки</td><td class="n">' + fx(m.areas.footprint, 1) + ' м²</td></tr><tr><td>Жилая</td><td class="n">' + fx(m.areas.living, 1) + ' м²</td></tr><tr><td>Терраса</td><td class="n">' + (m.terrace ? fx(m.terrace.area, 1) + ' м²' : 'нет') + '</td></tr><tr><td>Кровля</td><td class="n">двускатная, ' + m.roof.pitch + '°</td></tr><tr><td>Отделка</td><td class="n">' + esc(p.fin.name || 'своя') + '</td></tr></table></div>' +
    '<div class="scroll" style="margin-top:10px"><table class="t"><thead><tr><th>Раздел</th><th class="n">Объём</th><th class="n">Сумма</th></tr></thead><tbody>' + e.lines.map(function (l) { return '<tr><td>' + esc(l[0]) + '</td><td class="n">' + esc(l[1]) + '</td><td class="n">' + rub(Math.round(l[2] / 100) * 100) + '</td></tr>'; }).join('') + '<tr><td><b>Итого</b></td><td></td><td class="n"><b>' + rub(Math.round(e.total / 1000) * 1000) + '</b></td></tr></tbody></table></div>' +
    '<p class="small muted" style="margin-top:8px">Объёмы берутся из модели дома, цены из прайса бригады. Смету считает формула, ИИ в расчёте не участвует. Срок строительства 5-7 месяцев. <span class="mk hyp">демо-прайс</span></p></div>' +
    '<div class="row" style="margin-top:10px"><button class="btn" data-mgsend>Отправить клиенту</button><button class="btn gh" data-mgdl>Скачать черновик (.html)</button></div>';
}
function dogHtml(p) {
  var m = modelOf(p.snap), c = CATBY[p.cat], e = estimate(m, p.fin, p.full), ep = lastDoc(p, 'ЭП');
  var sch = p.money.schedule && p.money.schedule.length ? p.money.schedule : [['Аванс', 0.3, '—'], ['После фундамента', 0.25, '—'], ['После кровли', 0.25, '—'], ['Сдача', 0.2, '—']];
  return '<div class="docpaper">' + docHead(p, 'Договор подряда · проект') +
    '<p style="margin:12px 0"><b>1. Предмет.</b> Подрядчик «' + esc(S.brand.name) + '» строит индивидуальный жилой дом «' + esc(catTitle(c)) + '» общей площадью ' + fx(m.areas.total, 1) + ' м² (габариты ' + fx(m.W, 2) + ' × ' + fx(m.D, 2) + ' м) на участке: ' + esc(p.parcel.addr) + '. Комплектация: ' + (p.full ? 'под ключ' : 'коробка') + ', отделка фасада «' + esc(palBy('facade', p.fin.facade).label) + '».</p>' +
    '<p style="margin:0 0 12px"><b>2. Основание.</b> Эскизный проект ' + (ep ? '<span class="mono">' + esc(fileName(p, 'ЭП', ep.v, ep.date)) + '</span>, статус «' + esc(ep.status) + '»' : 'ещё не выпущен') + '. Согласование версии на странице клиента фиксируется с датой и номером версии <span class="mk mock">юридическую силу закрепляет пункт договора, это вопрос к юристу</span>.</p>' +
    '<p style="margin:0 0 6px"><b>3. Цена и график платежей:</b> ' + rub(Math.round(e.total / 1000) * 1000) + '</p><table class="t">' + sch.map(function (s) { return '<tr><td>' + s[0] + '</td><td class="n">' + Math.round(s[1] * 100) + '%</td><td class="n">' + rub(Math.round(e.total * s[1] / 1000) * 1000) + '</td><td class="n">' + (s[2] === '—' ? 'по этапу' : ru(s[2])) + '</td></tr>'; }).join('') + '</table>' +
    '<p style="margin:12px 0 0"><b>4. Приёмка этапов.</b> Этап закрывается фотоотчётом и актом прораба; заказчик принимает этап или возвращает с комментарием на странице проекта.</p>' +
    '<p style="margin:6px 0 0"><b>5. Персональные данные.</b> Согласие на обработку оформляется отдельным документом; данные хранятся на серверах в России (152-ФЗ).</p></div>' +
    '<div class="row" style="margin-top:10px"><button class="btn" data-mgsend>Отправить на подпись</button><button class="btn gh" data-mgdl>Скачать черновик (.html)</button><span class="mk mock">Текст договора: шаблон-заглушка, не юридический документ</span></div>';
}
