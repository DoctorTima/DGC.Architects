/* ================= 11. Руководитель: воронка, деньги, сроки, проблемные объекты ================= */
VIEWS.boss = function (root) {
  var ps = S.projects, sum = function (f) { return ps.reduce(function (s, p) { return s + f(p); }, 0); };
  var signed = ps.filter(function (p) { return p.stage >= 2; }), pipe = ps.filter(function (p) { return p.stage < 2; });
  var dogSum = sum(function (p) { return signed.indexOf(p) >= 0 ? p.money.price : 0; }), paid = sum(function (p) { return p.money.paid || 0; }), pipeSum = sum(function (p) { return pipe.indexOf(p) >= 0 ? p.money.price : 0; });
  var marg = signed.length ? signed.reduce(function (s, p) { return s + (1 - p.money.cost / p.money.price); }, 0) / signed.length * 100 : 0;
  var probs = problems();
  var src = {}; ps.forEach(function (p) { var k = p.source.tag.split(' · ')[0]; src[k] = (src[k] || 0) + 1; });
  var maxN = Math.max.apply(null, STAGES.map(function (s, i) { return ps.filter(function (p) { return p.stage === i; }).length; }).concat([1]));
  root.innerHTML = '<div class="scr-h"><div><h1>Руководитель</h1><p>Сводка собирается из карточек сама, без отдельных таблиц. ' + probs.length + ' ' + plural(probs.length, 'объект требует', 'объекта требуют', 'объектов требуют') + ' внимания.</p></div><div class="sp"></div><span class="mk hyp">демо-цифры</span></div>' +
    '<div class="bento bento-boss">' +
    '<section class="tile kpi-t"><span class="t-l">проектов в работе</span><b class="t-big num">' + ps.length + '</b><span class="small ' + (probs.length ? 'warn-t' : 'muted') + '">' + probs.length + ' ' + plural(probs.length, 'требует', 'требуют', 'требуют') + ' внимания</span></section>' +
    '<section class="tile kpi-t"><span class="t-l">в подписанных договорах</span><b class="t-big num">' + mln(dogSum) + '</b><span class="small muted">' + signed.length + ' ' + plural(signed.length, 'договор', 'договора', 'договоров') + '</span></section>' +
    '<section class="tile kpi-t"><span class="t-l">получено</span><b class="t-big num">' + mln(paid) + '</b><span class="kbar" aria-label="' + Math.round(paid / Math.max(1, dogSum) * 100) + '% от договоров"><i style="--w:' + Math.min(100, paid / Math.max(1, dogSum) * 100) + '%"></i></span><span class="small muted">' + Math.round(paid / Math.max(1, dogSum) * 100) + ' % от договоров</span></section>' +
    '<section class="tile kpi-t"><span class="t-l">плановая маржа, средняя</span><b class="t-big num">' + fx(marg, 1) + ' %</b><span class="small muted">в переговорах ' + mln(pipeSum) + '</span></section>' +
    '<section class="tile c2 r2"><div class="t-h"><span class="t-i">' + ico('funnel', 18) + '</span><span class="t-l">Воронка</span></div>' + STAGES.map(function (s, i) { var n = ps.filter(function (p) { return p.stage === i; }).length; return '<div class="fr"><span>' + (i + 1) + '. ' + s + '</span><div class="bar"><i style="width:' + (n / maxN * 100) + '%"></i></div><b class="nowrap">' + n + '</b></div>'; }).join('') + '<p class="small muted" style="margin-top:auto;padding-top:8px">В переговорах (заявка, ЭП): ' + mln(pipeSum) + '</p></section>' +
    '<section class="tile c2 r2"><div class="t-h"><span class="t-i">' + ico('alert', 18) + '</span><span class="t-l">Требуют внимания</span>' + (probs.length ? '<em class="t-n">' + probs.length + '</em>' : '') + '</div>' + (probs.length ? '<ul class="prob-l">' + probs.map(function (x) { return '<li><button data-o="' + x[2] + ':' + x[0].num + '"><span class="pdot" aria-hidden="true">!</span><span><b class="mono">' + esc(code(x[0])) + '</b> ' + esc(x[1]) + '</span>' + ico('chev', 18) + '</button></li>'; }).join('') + '</ul>' : '<p class="muted">Всё по графику.</p>') + '</section>' +
    '<section class="tile c4"><div class="t-h"><span class="t-i">' + ico('cal', 18) + '</span><span class="t-l">Сроки и деньги по объектам</span></div><div class="scroll"><table class="t stack-t"><thead><tr><th>Проект</th><th>Этап</th><th class="n">Цена</th><th class="n">Получено</th><th class="n">Маржа</th><th>Прогресс</th></tr></thead><tbody>' + ps.map(function (p) { var pr = p.build ? p.build.filter(function (s) { return s.status === 'accepted'; }).length / p.build.length : p.stage / 5 * 0.4; return '<tr data-o="funnel:' + p.num + '" class="tr-go"><td data-l="Проект"><span class="mono">' + esc(code(p)) + '</span><br><span class="small">' + esc(p.client.name) + '</span></td><td data-l="Этап">' + esc(STAGES[p.stage]) + '</td><td class="n" data-l="Цена">' + mln(p.money.price) + '</td><td class="n" data-l="Получено">' + mln(p.money.paid || 0) + '</td><td class="n" data-l="Маржа">' + fx((1 - p.money.cost / p.money.price) * 100, 1) + '%</td><td data-l="Прогресс" style="min-width:120px"><div class="bar"><i style="width:' + Math.round(pr * 100) + '%"></i></div></td></tr>'; }).join('') + '</tbody></table></div></section>' +
    '<section class="tile c2"><div class="t-h"><span class="t-i">' + ico('site', 18) + '</span><span class="t-l">Откуда заявки</span></div>' + Object.keys(src).map(function (k) { return '<div class="fr"><span>' + esc(k) + '</span><div class="bar"><i style="width:' + (src[k] / ps.length * 100) + '%"></i></div><b>' + src[k] + '</b></div>'; }).join('') + '<p class="small muted" style="margin-top:8px">Метка источника ставится автоматически: интерактив сайта, выставка, канал, рекомендация.</p></section>' +
    '<section class="tile c2"><div class="t-h"><span class="t-i">' + ico('boss', 18) + '</span><span class="t-l">Маржа по объектам</span></div><div class="mbars">' + ps.map(function (p) { var mg = (1 - p.money.cost / p.money.price) * 100; return '<div class="fr"><span class="mono small">' + esc(code(p)) + '</span><div class="bar"><i style="width:' + (mg / 30 * 100) + '%"></i></div><b class="num">' + fx(mg, 1) + ' %</b></div>'; }).join('') + '</div><p class="small muted" style="margin-top:8px">Шкала до 30 %. Себестоимость и маржу клиент не видит.</p></section>' +
    '</div>';
  on(root, '[data-o]', 'click', function (e, t) { jump(t.dataset.o); });
};
function plural(n, a, b, c) { var m = n % 10, h = n % 100; return m === 1 && h !== 11 ? a : m >= 2 && m <= 4 && (h < 10 || h >= 20) ? b : c; }
function problems() {
  var out = [];
  S.projects.forEach(function (p) {
    if (p.remark) out.push([p, 'замечания клиента к ЭП v' + p.remark.v + ' без новой версии с ' + p.remark.at.slice(0, 10).split('-').reverse().join('.'), 'arch']);
    if (p.stage === 0) out.push([p, 'новая заявка, позвонить в течение 15 минут', 'funnel']);
    if (p.kr && p.kr.status !== 'Принято') out.push([p, 'конструктив на проверке с ' + ru(p.kr.since), 'kr']);
    if (p.build) p.build.forEach(function (s) { if (s.status === 'work' && s.photos.length < 2) out.push([p, 'этап «' + s.name + '» в работе, фото ' + s.photos.length + ' из 2 обязательных', 'foreman']); if (s.status === 'done') out.push([p, 'этап «' + s.name + '» ждёт приёмки клиентом', 'client']); });
    if (p.warranty) p.warranty.claims.forEach(function (c) { if (c.status !== 'Закрыта') out.push([p, 'гарантийная заявка «' + c.text + '», срок ' + ru(c.due), 'funnel']); });
  });
  return out;
}

/* ================= 12. ИИ-помощник: демо-ответы с пометкой «пример»; смета — формулой, не ИИ ================= */
VIEWS.ai = function (root) {
  S.ai = S.ai || { model: 'DeepSeek', log: [] };
  var A = S.ai, P14 = P(14), P11 = P(11);
  var PROMPTS = [
    ['Разбери пожелания клиента', 'brief'], ['Найди дома с террасой и тремя спальнями до 140 м²', 'search'], ['Клиент спрашивает: когда закончим кровлю?', 'answer'],
    ['Сводка по фото этапа «Кровля»', 'photo'], ['Черновик поста о сданном доме', 'post'], ['Объясни замечание самопроверки простым языком', 'explain'], ['Сколько будет стоить дом?', 'estimate']
  ];
  var PROV = [
    ['DeepSeek', 'Основная модель. Открытая: по API или на своём сервере в России', 'base'],
    ['Qwen', 'Открытая модель, тоже можно развернуть на своём сервере', 'base'],
    ['Claude', 'Для бригад в странах, где Anthropic работает официально', 'abroad'],
    ['ChatGPT', 'Для бригад в странах, где OpenAI работает официально', 'abroad'],
    ['GigaChat', 'Российская модель, данные остаются в России', 'ru'],
    ['YandexGPT', 'Российская модель, данные остаются в России', 'ru']
  ];
  if (!PROV.some(function (x) { return x[0] === A.model; })) A.model = 'DeepSeek';
  root.innerHTML = '<div class="scr-h"><div><h1>ИИ-помощник</h1><p>ИИ помогает там, где много текста: пожелания клиента, прайсы, ответы по документам, черновики. Смету, статусы и права считают формулы и правила.</p></div><span class="mk mock">Ответы: примеры, модель не подключена</span></div>' +
    '<div class="cols-31"><div class="card"><div class="row sb"><h2 style="margin:0">Чат бригады</h2><span class="tag" id="aiTag">' + esc(A.model) + '</span></div>' +
    '<div class="chat" id="chat"></div><div class="row" style="margin:12px 0">' + PROMPTS.map(function (x) { return '<button class="chip" data-q="' + x[1] + '">' + esc(x[0]) + '</button>'; }).join('') + '</div><div class="row" style="flex-wrap:nowrap"><input class="in" id="aiIn" placeholder="Спросите про проект, дом или поставщика"><button class="btn" data-ask>Спросить</button></div></div>' +
    '<div class="stack"><div class="card"><h2>Модель</h2><div class="prov" id="aiM">' + PROV.map(function (x) { return '<label><input type="radio" name="aim" value="' + x[0] + '"' + (A.model === x[0] ? ' checked' : '') + '><span><b>' + x[0] + '</b><span>' + x[1] + '</span></span></label>'; }).join('') + '</div>' +
    '<p class="small muted" style="margin-top:10px">Модель меняется в настройках, экраны остаются те же. В зарубежную модель не уходят ФИО и телефоны клиентов, а о передаче данных за рубеж платформа уведомляет Роскомнадзор.</p></div>' +
    '<div class="card"><h2>Где ИИ не участвует</h2><ul class="small" style="padding-left:18px;margin:0"><li>Смета и ведомость: формула по модели и прайсу</li><li>Статусы, уведомления, права доступа: правила</li><li>Подпись проекта: архитектор и инженер</li></ul><button class="btn tx sm" style="margin-top:8px" data-go="manager">Смета по модели' + ico('arrow', 16) + '</button></div></div></div>';
  $('#aiM', root).addEventListener('change', function (e) { A.model = e.target.value; $('#aiTag', root).textContent = A.model; });
  on(root, '[data-go]', 'click', function (e, t) { go(t.dataset.go); });
  function paint() { var c = $('#chat', root); c.innerHTML = A.log.length ? A.log.map(function (x) { return x[0] === 'u' ? '<div class="msg u">' + esc(x[1]) + '</div>' : '<div class="msg a"><span class="mk mock">Пример ответа · ' + esc(x[2]) + '</span>' + x[1] + '</div>'; }).join('') : '<div class="empty">Выберите вопрос ниже</div>'; c.scrollTop = c.scrollHeight; }
  function ask(kind, text) {
    var ans = '';
    if (kind === 'brief') { var t = 'Хотим одноэтажный дом около 120 м², двое детей, обязательно кабинет, большая терраса, кухня-гостиная просторная', r = window.OTBrief.parse(t); text = text || 'Разбери: «' + t + '»'; ans = '<p>Параметры для конструктора:</p><ul>' + Object.keys(r.fields).map(function (k) { return '<li>' + k + ': <b>' + esc(String(r.fields[k].v)) + '</b>, из фразы «' + esc(r.fields[k].frag) + '»</li>'; }).join('') + '</ul><p class="small muted">Это разбор по правилам из движка; модель ИИ уточняет неочевидные формулировки.</p>'; }
    else if (kind === 'search') { var hits = CAT.filter(function (c) { var m = c.m; return m.terrace && m.rooms.filter(function (r) { return r.type === 'bed' || r.type === 'master'; }).length >= 3 && m.areas.total <= 140; }); ans = '<p>Нашёл ' + hits.length + ':</p><ul>' + hits.map(function (c) { return '<li><b>' + esc(catTitle(c)) + '</b>: ' + fx(c.m.areas.total, 0) + ' м², терраса ' + fx(c.m.terrace.area, 0) + ' м²</li>'; }).join('') + '</ul><p class="small muted">Фильтр по модели посчитан честно; формулировку запроса разобрал бы ИИ.</p>'; }
    else if (kind === 'answer') { var s = P11.build.filter(function (x) { return x.name === 'Кровля'; })[0]; ans = '<p>Черновик ответа клиенту ' + esc(P11.client.name) + ':</p><blockquote>«Кровля сейчас в работе: мембрана и утеплитель уложены, осталось покрытие и водосток. По графику этапов в договоре <span class="mono">' + esc(fileName(P11, 'Договор', 1, '2026-07-01')) + '</span> срок до 20.12. Фото и акт придут на вашу страницу, как только прораб закроет этап.»</blockquote><p class="small muted">Только по документам проекта, со ссылкой на файл. Сроки подтверждает менеджер перед отправкой.</p>'; }
    else if (kind === 'photo') { ans = '<p>По фото этапа «Кровля», ' + esc(code(P11)) + ':</p><ul><li>видна мембрана с нахлёстом, без провисов</li><li>не видно примыкания у вентвыхода, попросить прораба доснять</li><li>утеплитель уложен вплотную, зазоров на фото нет</li></ul><p class="small muted">Сводка не заменяет осмотр прораба и технадзора.</p>'; }
    else if (kind === 'post') { ans = '<p>Черновик поста для канала бригады в MAX:</p><blockquote>«Сдали дом «' + esc(catTitle(CATBY.kedr)) + '» в пос. Дубки. 167 м², П-образный, терраса во дворике. Фото каждого этапа хозяин смотрел у себя в телефоне. Спасибо Андрею за доверие!»</blockquote><p class="small muted">Перед публикацией нужно согласие клиента на фото и упоминание.</p>'; }
    else if (kind === 'explain') { ans = '<p>Замечание «над окнами мало места: армопояс 250 мм и мауэрлат 150 мм не помещаются» простыми словами:</p><p>Окна стоят слишком высоко. Между их верхом и крышей не остаётся места для бетонного пояса, который связывает стены, и бруса под стропила. Решение: поднять стены на 15-20 см или опустить окна. Решает конструктор.</p>'; }
    else if (kind === 'estimate') { var e = estimate(modelOf(P14.snap), P14.fin, true); ans = '<p>Смету ИИ не считает. Для ' + esc(code(P14)) + ' её считает формула по модели дома и прайсу бригады: <b>' + rub(Math.round(e.total / 1000) * 1000) + '</b> под ключ (' + e.lines.length + ' строк). Расчёт открывается в разделе «Задачи менеджера», вкладка КП.</p>'; }
    else { ans = '<p>В прототипе модель не подключена. В продукте вопрос уйдёт в ' + esc(A.model) + ' через API платформы вместе с документами проекта. Ответ придёт со ссылкой на лист и только по данным этой бригады.</p>'; }
    A.log.push(['u', text]); A.log.push(['a', ans, A.model]); paint();
  }
  on(root, '[data-q]', 'click', function (e, t) { ask(t.dataset.q, t.textContent); });
  on(root, '[data-ask]', 'click', function () { var v = $('#aiIn', root).value.trim(); if (!v) return; $('#aiIn', root).value = ''; var k = /смет|стои|цен/i.test(v) ? 'estimate' : /найд|подбер|терас/i.test(v) ? 'search' : /кровл|когда/i.test(v) ? 'answer' : 'other'; ask(k, v); });
  $('#aiIn', root).addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); $('[data-ask]', root).click(); } });
  if (S.aiQ) { var aq = S.aiQ; S.aiQ = null; ask(aq[0], aq[1]); } else if (!A.log.length) ask('estimate', 'Сколько будет стоить дом Сафроновых?'); else paint();
};
