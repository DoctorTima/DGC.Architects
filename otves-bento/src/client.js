/* ================= 10. Страница клиента (телефон): последняя версия, «Согласовать» / «Есть замечания», этапы, фото, акты, гарантия ================= */
VIEWS.client = function (root) {
  var p = P(S.sel.cli) || P(14);
  root.innerHTML = '<div class="scr-h"><div><h1>Страница клиента</h1><p>Одна ссылка на весь проект. Отвечает на три вопроса: какая версия последняя, на каком мы этапе, что нужно от меня.</p></div><div class="sp"></div><span class="mk real">Кнопки клиента меняют карточку</span> <span class="mk mock">Вход по SMS: имитация</span></div>' +
    '<div class="phone-wrap"><div class="phone"><div class="scr" id="cl"></div></div><div class="card side"><h2>Смотреть как клиент</h2><div class="cgrid" style="margin-top:8px">' + S.projects.map(function (x) { return '<button class="qi' + (x === p ? ' on' : '') + '" data-cp="' + x.num + '"><span class="mono small">' + esc(code(x)) + '</span><b>' + esc(x.client.name) + '</b><span class="small muted">' + esc(STAGES[x.stage]) + '</span></button>'; }).join('') + '</div><hr class="sep"><h3>Клиент не видит</h3><ul class="small" style="margin:4px 0 0;padding-left:18px"><li>себестоимость и маржу</li><li>черновики до подписи архитектора</li><li>внутренние комментарии и данные поставщиков</li></ul><p class="small muted" style="margin-top:8px">Новые версии и этапы приходят ссылкой в SMS или MAX (Telegram по желанию). Данные клиента хранятся на серверах в России (152-ФЗ).</p></div></div>';
  on(root, '[data-cp]', 'click', function (e, t) { S.sel.cli = +t.dataset.cp; rerender(); });
  var cl = $('#cl', root);
  function paint() {
    var b = S.brand;
    if (!S.cliIn) { cl.innerHTML = '<div class="m-top"><span class="lgx">' + logoSVG(b, 30) + '</span><b>' + esc(b.name) + '</b></div><div class="m-body" style="padding-top:40px"><h3 style="font-size:22px;font-family:var(--hf),Onest,sans-serif">Ваш дом на одной странице</h3><p class="small muted" style="margin:8px 0 16px">Мы отправили код на ' + esc(p.client.phone) + '</p><input class="in mono" id="smsC" inputmode="numeric" maxlength="4" placeholder="Код из SMS" style="font-size:22px;text-align:center;letter-spacing:.3em"><button class="btn lg wide" data-in style="margin-top:12px">Войти</button><p class="small muted" style="margin-top:8px">Демо: подойдут любые 4 цифры.</p></div>'; return; }
    var m = modelOf(p.snap), ep = lastDoc(p, 'ЭП'), need = needOf(p), docs = p.docs.filter(function (d) { return d.signed && !/Заменена/.test(d.status); });
    var h = '<div class="m-top"><span class="lgx">' + logoSVG(b, 30) + '</span><b>' + esc(b.name) + '</b><button class="btn tx sm" style="margin-left:auto" data-out>Выйти</button></div><div class="m-body">' +
      '<span class="mono small">' + esc(code(p)) + '</span><h3 style="font-size:21px;margin:2px 0;font-family:var(--hf),Onest,sans-serif">Дом «' + esc(catTitle(CATBY[p.cat])) + '»</h3><p class="small muted">' + esc(p.parcel.addr) + ', менеджер Ирина (вымышл.). <a href="#" data-msg>Написать в ' + esc(p.client.channel) + '</a></p>' +
      (need ? '<div class="m-need-c">' + ico('info', 20) + '<div><b>Что нужно от вас</b><span>' + need + '</span></div></div>' : '') +
      '<details class="m-card m-steps-w"' + (p.stage >= 3 ? '' : ' open') + '><summary><h3 style="margin:0">Этапы проекта</h3><span class="small muted">' + (p.stage + 1) + ' из ' + STAGES.length + '</span></summary><ol class="m-steps">' + STAGES.map(function (s, i) { return '<li class="' + (i < p.stage ? 'done' : i === p.stage ? 'cur' : '') + '"><span>' + s + '</span>' + (i === p.stage ? '<em>сейчас</em>' : '') + '</li>'; }).join('') + '</ol></details>';
    if (ep && p.stage <= 2) {
      h += '<section class="m-card"><div class="row sb"><h3 style="margin:0">Эскизный проект, версия ' + ep.v + '</h3><span class="tag ' + (ep.status === 'Согласовано' ? 'ok' : /замеч/.test(ep.status) ? 'warn' : 'b') + '">' + esc(ep.status) + '</span></div><p class="small muted">Выпущена ' + ru(ep.date) + ', подписал архитектор</p><p class="small" style="margin:6px 0"><b>Что изменилось:</b> ' + esc(ep.changed) + '</p>' +
        '<div class="plan" style="margin:8px 0">' + (p.epRes ? '<img alt="Титульный лист ЭП" style="width:100%;display:block" src="' + window.OTSketch.dataUrl(p.epRes.sheets[0], 700) + '">' : planSvg(m, { furn: true })) + '</div>' +
        (p.epRes ? '<div class="m-sh">' + p.epRes.sheets.slice(1, 7).map(function (sh, i) { return '<img alt="' + esc(sh.title) + '" data-shv="' + (i + 1) + '" src="' + window.OTSketch.dataUrl(sh, 360) + '">'; }).join('') + '</div>' : '') +
        '<p class="small mono muted" style="margin:6px 0">' + esc(fileName(p, 'ЭП', ep.v, ep.date)) + '</p>' +
        (ep.status === 'Отправлено клиенту' ? '<div class="m-dec"><button class="btn lg wide" data-ok>' + ico('check', 20) + 'Согласовать</button><button class="btn gh lg wide" data-rem>Есть замечания</button></div><div id="remBox"></div>' : ep.status === 'Согласовано' ? '<p class="small">Вы согласовали ' + ru(ep.approved || ep.date) + '. Изменения только новой версией.</p>' : '<p class="small">Замечания переданы архитектору. Новая версия придёт ссылкой.</p>') + '</section>';
    }
    if (p.build) {
      h += '<section class="m-card"><h3>Стройка</h3>' + p.build.map(function (s, i) {
        var st = { accepted: ['ok', 'принят'], done: ['b', 'ждёт вашего решения'], work: ['warn', 'в работе'], plan: ['', 'по графику'] }[s.status];
        return '<div class="m-bs"><div class="row sb"><span>' + (i + 1) + '. ' + s.name + '</span><span class="tag ' + st[0] + '">' + st[1] + '</span></div>' + (s.photos.length && s.status !== 'plan' ? '<div class="m-ph">' + s.photos.slice(0, 4).map(photoHtml).join('') + '</div>' : '') + (s.act ? '<p class="small muted">Акт от ' + ru(s.act.date) + '</p>' : '') + (s.status === 'done' ? '<div class="m-dec" style="margin-top:8px"><button class="btn wide" data-acc="' + i + '">' + ico('check', 18) + 'Принять этап</button><button class="btn gh wide" data-ret="' + i + '">Вернуть с комментарием</button></div>' : '') + '</div>';
      }).join('') + '</section>';
    }
    if (p.money.schedule && p.money.schedule.length) h += '<section class="m-card"><h3>Платежи</h3><table class="t" style="margin-top:6px">' + p.money.schedule.map(function (s) { return '<tr><td>' + s[0] + '</td><td class="n">' + rub(Math.round(p.money.price * s[1] / 1000) * 1000) + '</td><td class="n">' + (s[3] ? '<span class="tag ok">оплачено</span>' : ru(s[2])) + '</td></tr>'; }).join('') + '</table></section>';
    if (p.warranty) h += '<section class="m-card"><h3>Гарантия до ' + ru(p.warranty.until) + '</h3><p class="small muted">Гарантийный паспорт и инструкции по дому лежат в документах.</p>' + p.warranty.claims.map(function (c) { return '<p class="small" style="margin-top:6px">Заявка ' + ru(c.at) + ': «' + esc(c.text) + '» <span class="tag ' + (c.status === 'Закрыта' ? 'ok' : 'warn') + '">' + esc(c.status) + '</span></p>'; }).join('') + '<textarea class="in" id="wT" rows="2" placeholder="Опишите, что случилось" style="margin-top:8px"></textarea><div class="row" style="margin-top:8px"><label class="btn gh">' + ico('camera', 18) + 'Фото<input type="file" accept="image/*" hidden></label><button class="btn" data-war style="flex:1">Отправить заявку</button></div></section>';
    h += '<section class="m-card"><h3>Документы</h3><ul class="m-docs">' + (docs.map(function (d) { return '<li><span class="mono small">' + esc(fileName(p, d.kind, d.v, d.date)) + '</span><span class="small muted">' + esc(d.status) + '</span></li>'; }).join('') || '<li class="small muted">Документы появятся после встречи</li>') + '</ul></section>';
    if (p.stage === 0) h += '<section class="m-card"><h3>Ваш дом на участке</h3><div class="plan" style="margin:8px 0">' + planSvg(m, { mini: true, furn: true }) + '</div><p class="small">Участок ' + p.parcel.W + ' × ' + p.parcel.D + ' м' + (p.parcel.fit ? ': ' + esc(p.parcel.fit) : '') + '</p><button class="btn lg wide" data-meet style="margin-top:10px">Записаться на встречу</button></section>';
    h += '<p class="small muted" style="padding:10px 2px 24px">' + esc(b.name) + ' · ' + esc(b.phone) + '</p></div>';
    cl.innerHTML = h;
  }
  on(cl, '[data-in]', 'click', function () { var v = ($('#smsC', cl) || {}).value || ''; if (!/^\d{4}$/.test(v)) { toast('Введите 4 цифры кода.'); return; } S.cliIn = true; paint(); });
  on(cl, '[data-out]', 'click', function () { S.cliIn = false; paint(); });
  on(cl, '[data-msg]', 'click', function (e) { e.preventDefault(); toast('Демо: переписка ведётся в карточке проекта, раздел «Общение».'); });
  on(cl, '[data-ok]', 'click', function () {
    var ep = lastDoc(p, 'ЭП'); ep.status = 'Согласовано'; ep.approved = TODAY; p.status = 'ЭП согласован'; p.remark = null;
    addHist(p, 'Клиент', 'Согласовал ЭП v' + ep.v + ' (' + fileName(p, 'ЭП', ep.v, ep.date) + ')'); if (p.stage === 1) { p.stage = 2; p.status = 'Договор'; addHist(p, 'Система', 'Обязательный результат этапа есть, проект перешёл на этап «Договор». Задача менеджеру: КП и договор'); }
    toast('В карточке: «ЭП согласован», дата и номер версии зафиксированы. Версия заморожена, изменения только новой версией.', [['Открыть карточку', function () { S.sel.proj = p.num; go('funnel'); }]]); paint();
  });
  on(cl, '[data-rem]', 'click', function () { $('#remBox', cl).innerHTML = '<textarea class="in" id="remT" rows="3" placeholder="Например: увеличить террасу, окна в гостиной в пол" style="margin-top:10px"></textarea><button class="btn sm" data-rems style="margin-top:6px">Отправить замечания</button>'; });
  on(cl, '[data-rems]', 'click', function () {
    var t = ($('#remT', cl) || {}).value || ''; if (!t.trim()) { toast('Опишите замечание.'); return; }
    var ep = lastDoc(p, 'ЭП'); ep.status = 'Есть замечания'; p.remark = { v: ep.v, text: t.trim(), at: nowT() }; p.status = 'ЭП: есть замечания';
    addHist(p, 'Клиент', 'Есть замечания к v' + ep.v + ': «' + t.trim() + '»'); addHist(p, 'Система', 'Замечание стало задачей архитектора на версию ' + (ep.v + 1)); S.arch = null;
    toast('Замечания ушли в карточку. Задача архитектору на версию ' + (ep.v + 1) + '.', [['Открыть у архитектора', function () { S.sel.arch = p.num; go('arch'); }]]); paint();
  });
  on(cl, '[data-acc]', 'click', function (e, t) { var s = p.build[+t.dataset.acc]; s.status = 'accepted'; addHist(p, 'Клиент', 'Принял этап «' + s.name + '»'); var nx = p.build[+t.dataset.acc + 1]; if (nx) { nx.status = 'work'; p.status = 'Стройка: этап «' + nx.name + '»'; } toast('Этап «' + esc(s.name) + '» принят и отмечен в карточке.'); paint(); });
  on(cl, '[data-ret]', 'click', function (e, t) { var s = p.build[+t.dataset.ret]; s.status = 'work'; s.act = null; addHist(p, 'Клиент', 'Вернул этап «' + s.name + '» с комментарием (демо): «Переделать примыкание у трубы»'); p.status = 'Стройка: «' + s.name + '» возвращён'; toast('Этап возвращён прорабу с комментарием. Акт нужно оформить заново.'); paint(); });
  on(cl, '[data-war]', 'click', function () { var t = ($('#wT', cl) || {}).value || ''; if (!t.trim()) { toast('Опишите, что случилось.'); return; } p.warranty.claims.push({ at: TODAY, text: t.trim(), status: 'Новая', due: iso(new Date(Date.now() + 7 * 864e5)) }); addHist(p, 'Клиент', 'Гарантийная заявка: «' + t.trim() + '»'); toast('Гарантийная заявка в карточке: задача менеджеру и прорабу.'); paint(); });
  on(cl, '[data-meet]', 'click', function () { addHist(p, 'Клиент', 'Записался на встречу (демо)'); toast('Менеджер увидит запись в карточке.'); });
  on(cl, '[data-shv]', 'click', function (e, t) { var sh = p.epRes.sheets[+t.dataset.shv]; modal('<h2 style="margin:0 90px 10px 0">' + esc(sh.title) + '</h2><img alt="" style="width:100%;height:auto" src="' + window.OTSketch.dataUrl(sh, 1800) + '">'); });
  paint();
};
function needOf(p) {
  var ep = lastDoc(p, 'ЭП');
  if (p.stage === 0) return 'выбрать время встречи. Смету и эскиз подготовим к ней.';
  if (ep && ep.status === 'Отправлено клиенту') return 'посмотреть версию ' + ep.v + ' и нажать «Согласовать» или «Есть замечания».';
  if (p.build && p.build.some(function (s) { return s.status === 'done'; })) return 'принять этап «' + p.build.filter(function (s) { return s.status === 'done'; })[0].name + '» или вернуть с комментарием.';
  var due = (p.money.schedule || []).filter(function (s) { return !s[3]; })[0]; if (due && p.stage >= 2 && p.stage < 5) return 'следующий платёж «' + due[0] + '» до ' + ru(due[2]) + '.';
  return '';
}
