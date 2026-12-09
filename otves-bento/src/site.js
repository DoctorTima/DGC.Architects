/* ================= 2. Сайт бригады: витрина, каталог, подбор, конфигуратор, примерка на участок, квиз, заявка ================= */
var QZ = [
  ['ТОФ', ['Отметка верха фундамента, от неё считают высоты', 'Тип облицовочного фасада', 'Толщина фундаментной плиты', 'Технический осмотр фасада'], 0],
  ['Мауэрлат', ['Брус по верху стены, на который опираются стропила', 'Утеплитель для кровли', 'Металлический профиль окна', 'Вид кирпичной кладки'], 0],
  ['Отмостка', ['Защитная полоса вокруг дома, отводит воду от фундамента', 'Ступень крыльца', 'Слой стяжки пола', 'Отступ от соседнего участка'], 0],
  ['Армопояс', ['Монолитный пояс по верху кладки, связывает стены', 'Сетка для штукатурки', 'Пояс страховки кровельщика', 'Армирование отмостки'], 0],
  ['Пятно застройки', ['Контур дома на участке, вынесенный по размерам', 'Пятно на фасаде после дождя', 'Площадь всех комнат', 'Зона под септик'], 0]
];
VIEWS.site = function (root) {
  var b = S.brand, st = S.site;
  st.house = st.house || 'lipa'; st.fin = st.fin || clone(FIN_PRESETS[0]); st.parcel = st.parcel || { W: 24, D: 36 }; st.pick = st.pick || null; st.qz = st.qz || { i: 0, ok: 0, done: false };
  var c = CATBY[st.house], m = c.m;
  var HOW = [['users', 'Встреча и подбор', 'Подберём дом под семью и участок, покажем цену сразу'], ['arch', 'Эскизный проект', 'План, фасады и 3D. Правки, пока вы не согласуете'], ['file', 'Договор и смета', 'Смета по модели дома, каждая строка понятна'], ['siteplan', 'Привязка на участке', 'Прораб выносит дом по трём размерам, вы получаете акт'], ['camera', 'Стройка с фото', 'Фото и акт каждого этапа на вашей странице'], ['shield', 'Сдача и гарантия', 'Документы в одном месте, заявки по гарантии в два касания']];
  var price0 = estimate(CATBY.olha.m, FIN_PRESETS[0], false).box;
  root.innerHTML =
    '<div class="scr-h"><div><h1>Сайт бригады</h1><p>Сайт под брендом бригады. Клиент выбирает дом, смотрит его в 3D и ставит на свой участок. Заявка приходит в карточку проекта уже с домом и источником.</p></div><span class="mk real">Работает в прототипе</span></div>' +
    '<div class="browser"><div class="br-bar"><i></i><i></i><i></i><span>Демо-сайт бригады, данные вымышленные</span></div><div class="site" id="site">' +
    /* шапка: логотип слева, 5 пунктов, телефон и одно главное действие справа */
    '<header class="s-top"><span class="lgx">' + logoSVG(b, 40) + '</span><b class="s-name">' + esc(b.name) + '</b><nav class="s-nav" aria-label="Разделы сайта"><a href="#s-cat">Проекты</a><a href="#s-pick">Подбор</a><a href="#s-cfg">Отделка</a><a href="#s-lot">Участок</a><a href="#s-how">Как строим</a></nav><a class="s-tel" href="#s-lead">' + ico('phone', 18) + esc(b.phone) + '</a><a class="btn sm" href="#s-lead">Рассчитать стоимость</a></header>' +
    /* первый экран: обещание, одно действие, настоящая картинка дома */
    '<section class="s-hero"><div class="s-hero-t"><h2 class="s-h1">' + esc(b.tagline) + '</h2><p>Свой архитектор, смета по модели дома и фото каждого этапа в вашем телефоне.</p><div class="row"><a class="btn lg" href="#s-pick">Подобрать дом</a><a class="btn gh lg" href="#s-cat">Смотреть проекты</a></div></div>' +
    '<figure class="s-hero-p"><img src="img/hero.webp" alt="Одноэтажный дом «Липа 130» со светлым фасадом и графитовой кровлей" width="1440" height="960"><figcaption>Визуализация из модели: «Липа 130», 130 м²</figcaption></figure></section>' +
    /* доверие: сразу под первым экраном */
    '<section class="s-trust" aria-label="Почему с нами спокойно">' + [['shield', 'Строим сами', 'Без субподряда, одна бригада от фундамента до сдачи'], ['file', 'Понятная смета', 'Считается по модели дома, каждую строку можно проверить'], ['camera', 'Фото каждого этапа', 'Прораб закрывает этап только с фото и актом'], ['client', 'Одна ссылка', 'Проект, этапы, платежи и документы на вашей странице']].map(function (t) { return '<div class="tr-i">' + ico(t[0], 22) + '<div><b>' + t[1] + '</b><span>' + t[2] + '</span></div></div>'; }).join('') + '</section>' +
    /* каталог */
    '<section class="s-sec" id="s-cat"><div class="s-sh"><h3>Проекты одноэтажных домов</h3><p>Цена «коробка» и «под ключ» считается по модели дома и прайсу бригады. Коробка от ' + mln(price0) + '. <span class="mk hyp">Демо-прайс</span></p></div><div class="s-cat">' +
    CAT.map(function (x) { var e = estimate(x.m, FIN_PRESETS[0], false), e2 = estimate(x.m, FIN_PRESETS[0], true); return '<article class="s-card"><button class="plan" data-more="' + x.id + '" aria-label="Открыть план и 3D: ' + esc(catTitle(x)) + '">' + planSvg(x.m, { mini: true, furn: true }) + '</button><div class="s-ci"><div class="row sb"><b class="s-ct">' + esc(catTitle(x)) + '</b><span class="tag">' + fx(x.m.areas.total, 0) + ' м²</span></div><p class="small muted">' + esc(x.best) + '</p><dl class="s-pr"><div><dt>Коробка</dt><dd>' + mln(e.box) + '</dd></div><div><dt>Под ключ</dt><dd>' + mln(e2.total) + '</dd></div></dl><div class="row"><button class="btn gh sm" data-more="' + x.id + '">План и 3D</button><button class="btn tx sm" data-cfg="' + x.id + '">Выбрать отделку' + ico('arrow', 16) + '</button></div></div></article>'; }).join('') + '</div></section>' +
    /* подбор */
    '<section class="s-sec s-alt" id="s-pick"><div class="s-sh"><h3>Подбор дома за 5 вопросов</h3><p>Покажем три дома с разными компромиссами: по цене, площади и ширине участка.</p></div><div id="pickBox"></div></section>' +
    /* конфигуратор */
    '<section class="s-sec" id="s-cfg"><div class="s-sh"><h3>Отделка в 3D</h3><p>Выберите сочетание фасада, кровли и окон. Цена пересчитывается сразу.</p></div>' +
    '<div class="cols-31"><div><div class="row" style="margin-bottom:10px">' + CAT.map(function (x) { return '<button class="chip" data-h="' + x.id + '" aria-pressed="' + (x.id === st.house) + '">' + esc(catTitle(x)) + '</button>'; }).join('') + '</div><div class="v3d" id="cfg3d"></div><p class="small muted" style="margin-top:8px">Поворачивайте дом пальцем или мышью.</p></div>' +
    '<div class="card" id="cfgPanel"></div></div></section>' +
    /* участок */
    '<section class="s-sec s-alt" id="s-lot"><div class="s-sh"><h3>Примерьте дом на свой участок</h3><p>Укажите размеры участка и передвиньте дом. Проверим отступы: 5 м от улицы и 3 м от соседей (СП 53.13330).</p></div><div class="cols-31"><div class="fig lot" id="lot"></div><div class="card" id="lotPanel"></div></div></section>' +
    /* как строим */
    '<section class="s-sec" id="s-how"><div class="s-sh"><h3>Как мы строим</h3><p>Шесть этапов. На каждом вы видите, что сделано и что нужно от вас.</p></div><ol class="s-how">' + HOW.map(function (h, i) { return '<li><span class="sh-n">' + ico(h[0], 20) + '</span><b>' + h[1] + '</b><span>' + h[2] + '</span></li>'; }).join('') + '</ol></section>' +
    /* квиз */
    '<section class="s-sec s-alt" id="s-quiz"><div class="s-sh"><h3>Азбука стройки</h3><p>Пять слов, которые вы услышите от прораба. В конце короткий гайд «Как читать смету».</p></div><div class="card" id="quiz"></div></section>' +
    /* заявка */
    '<section class="s-sec" id="s-lead"><div class="s-lead-w"><div class="s-sh"><h3>Рассчитать стоимость</h3><p>Пришлём смету по выбранному дому и схему на участке. Перезвоним в течение 15 минут в рабочее время.</p></div><form class="card s-lead" id="leadF" onsubmit="return false" autocomplete="off"><div id="leadSum"></div>' +
    '<div class="cols" style="gap:12px"><label class="f"><span>Имя</span><input class="in" name="n" required autocomplete="given-name" placeholder="Как к вам обращаться"></label><label class="f"><span>Телефон</span><input class="in" name="ph" required inputmode="tel" autocomplete="tel" placeholder="+7"></label></div>' +
    '<div class="f"><span class="small muted">Куда прислать расчёт</span><div class="row" style="margin-top:8px">' + ['MAX', 'SMS', 'Telegram'].map(function (x, i) { return '<label class="chip"><input type="radio" name="ch" value="' + x + '"' + (i ? '' : ' checked') + ' style="accent-color:var(--b)"> ' + x + '</label>'; }).join('') + '</div></div>' +
    '<label class="chk"><input type="checkbox" name="pd" required> Согласен на обработку персональных данных. Согласие оформляется отдельным документом по 152-ФЗ.</label>' +
    '<label class="chk"><input type="checkbox" name="ad"> Получать новости бригады (необязательно)</label>' +
    '<div class="row" style="margin-top:6px"><button class="btn lg" id="leadGo">Отправить заявку</button><span class="small muted">В демо заявка никуда не уходит, она появится в воронке проектов.</span></div></form></div></section>' +
    '<footer class="s-foot"><span class="lgx">' + logoSVG(b, 28) + '</span><span>' + esc(b.name) + '<br><small>' + esc(b.city) + ' · ' + esc(b.phone) + '</small></span>' + (b.powered ? '<span class="s-pw">' + otvesMark(14, '#9AA1AE') + ' Работает на Отвесе</span>' : '') + '</footer>' +
    '</div></div>';

  /* ---- каталог: подробнее ---- */
  on(root, '[data-more]', 'click', function (e, t) {
    var x = CATBY[t.dataset.more], mm = x.m, e1 = estimate(mm, st.fin, false);
    modal('<h2 style="margin:0 40px 10px 0">' + esc(catTitle(x)) + ' · ' + fx(mm.areas.total, 1) + ' м²</h2><div class="cols"><div class="plan">' + planSvg(mm, {}) + '</div><div><div class="v3d" id="mo3d"></div><table class="t" style="margin-top:10px"><tr><td>Габариты</td><td class="n">' + fx(mm.W, 2) + ' × ' + fx(mm.D, 2) + ' м</td></tr><tr><td>Спальни</td><td class="n">' + mm.rooms.filter(function (r) { return r.type === 'bed' || r.type === 'master'; }).length + '</td></tr><tr><td>Терраса</td><td class="n">' + (mm.terrace ? fx(mm.terrace.area, 1) + ' м²' : 'нет') + '</td></tr><tr><td>Коробка (формула)</td><td class="n">' + rub(Math.round(e1.box / 1000) * 1000) + '</td></tr></table><div class="row" style="margin-top:10px"><button class="btn" data-x data-cfg2="' + x.id + '">Настроить отделку</button><button class="btn gh" data-x data-lot2="' + x.id + '">Примерить на участок</button></div></div></div>',
      function (box) { mount3d('modal', $('#mo3d', box), mm, fin3d(st.fin)); on(box, '[data-cfg2]', 'click', function (e2, b2) { st.house = b2.dataset.cfg2; st.last = 'каталог → конфигуратор'; rerender(); setTimeout(function () { $('#s-cfg').scrollIntoView(); }, 30); }); on(box, '[data-lot2]', 'click', function (e2, b2) { st.house = b2.dataset.lot2; rerender(); setTimeout(function () { $('#s-lot').scrollIntoView(); }, 30); }); });
  });
  on(root, '[data-cfg]', 'click', function (e, t) { st.house = t.dataset.cfg; st.last = 'каталог → конфигуратор'; rerender(); setTimeout(function () { $('#s-cfg').scrollIntoView(); }, 30); });
  on(root, '[data-h]', 'click', function (e, t) { st.house = t.dataset.h; rerender(); setTimeout(function () { $('#s-cfg').scrollIntoView(); }, 30); });

  /* ---- подбор по вопросам ---- */
  var QS = [
    ['who', 'Кто будет жить в доме', [['pair', 'Пара'], ['kid1', 'Пара с ребёнком'], ['kid2', 'Семья с двумя детьми'], ['kid3', 'Трое детей и больше']]],
    ['area', 'Какая площадь комфортна', [['s', 'до 100 м²'], ['m', '100–140 м²'], ['l', 'больше 140 м²'], ['x', 'пока не знаю']]],
    ['office', 'Нужен кабинет', [['y', 'Да, работаю из дома'], ['n', 'Нет']]],
    ['ter', 'Терраса', [['big', 'Большая, с навесом'], ['any', 'Небольшая'], ['no', 'Не нужна']]],
    ['lot', 'Ширина участка', [['nar', 'Узкий, до 20 м'], ['mid', '20–30 м'], ['wide', 'Шире 30 м']]]
  ];
  st.ans = st.ans || {}; st.qi = st.qi || 0;
  function pickRender() {
    var box = $('#pickBox', root);
    if (st.qi < QS.length) {
      var q = QS[st.qi];
      box.innerHTML = '<div class="card pk"><div class="row sb"><span class="small muted">Вопрос ' + (st.qi + 1) + ' из ' + QS.length + '</span><div class="bar" style="width:140px"><i style="width:' + (st.qi / QS.length * 100) + '%"></i></div></div><h3 style="font-size:22px;margin:10px 0 14px">' + q[1] + '</h3><div class="row">' + q[2].map(function (o) { return '<button class="chip big" data-a="' + o[0] + '" aria-pressed="' + (st.ans[q[0]] === o[0]) + '">' + o[1] + '</button>'; }).join('') + '</div>' + (st.qi ? '<button class="btn gh sm" data-back style="margin-top:14px">Назад</button>' : '') + '</div>';
    } else {
      var res = pickResult(st.ans);
      box.innerHTML = '<div class="cols-3">' + res.map(function (r) { var x = CATBY[r.id]; return '<article class="card"><span class="tag b">' + r.label + '</span><h3 style="margin:8px 0 4px;font-size:18px">' + esc(catTitle(x)) + '</h3><div class="plan" style="margin:8px 0">' + planSvg(x.m, { mini: true, furn: true }) + '</div><p class="small"><b>Почему подходит:</b> ' + esc(r.why) + '</p><p class="small" style="margin-top:4px"><b>Чем пожертвуете:</b> ' + esc(r.cost) + '</p><div class="row" style="margin-top:10px"><button class="btn sm" data-pk="' + r.id + '">Выбрать</button><button class="btn gh sm" data-more="' + r.id + '">План и 3D</button></div></article>'; }).join('') + '</div><button class="btn gh sm" data-restart style="margin-top:12px">Пройти заново</button>';
    }
  }
  on(root, '[data-a]', 'click', function (e, t) { st.ans[QS[st.qi][0]] = t.dataset.a; st.qi++; pickRender(); });
  on(root, '[data-back]', 'click', function () { st.qi = Math.max(0, st.qi - 1); pickRender(); });
  on(root, '[data-restart]', 'click', function () { st.qi = 0; st.ans = {}; pickRender(); });
  on(root, '[data-pk]', 'click', function (e, t) { st.house = t.dataset.pk; st.last = 'подбор дома по вопросам'; st.pick = clone(st.ans); toast('Выбран дом «' + esc(catTitle(CATBY[st.house])) + '». Он уже в форме заявки и на участке.'); rerender(); setTimeout(function () { $('#s-cfg').scrollIntoView(); }, 30); });
  pickRender();

  /* ---- конфигуратор ---- */
  function cfgPanel() {
    var f = st.fin, e1 = estimate(c.m, f, false), e2 = estimate(c.m, f, true), PAL = window.OTFinish.PAL;
    var sw = function (g, ids) { return '<div class="row" style="gap:6px">' + ids.map(function (id) { var o = palBy(g, id); return '<button class="sw sm" data-fg="' + g + '" data-fv="' + id + '" aria-pressed="' + (f[g] === id) + '" title="' + esc(o.label) + '" style="--c:' + o.color + '"></button>'; }).join('') + '</div>'; };
    $('#cfgPanel', root).innerHTML = '<h2>' + esc(catTitle(c)) + '</h2><div class="row" style="margin-bottom:10px">' + FIN_PRESETS.map(function (p) { return '<button class="chip" data-fp="' + p.id + '" aria-pressed="' + (f.id === p.id) + '">' + esc(p.name) + '</button>'; }).join('') + '</div>' +
      '<label class="f"><span>Фасад: ' + esc(palBy('facade', f.facade).label) + '</span>' + sw('facade', ['ivory', 'sand', 'grey', 'dark', 'b-napoli', 'b-praga', 's-sandstone', 's-slate']) + '</label>' +
      '<label class="f"><span>Кровля: ' + esc(palBy('roof', f.roof).label) + '</span>' + sw('roof', ['graphite', 'anthracite', 'brown', 'black', 'moss', 'grey']) + '</label>' +
      '<label class="f"><span>Окна: ' + esc(palBy('frames', f.frames).label) + '</span>' + sw('frames', ['anthracite', 'white', 'bronze', 'walnut']) + '</label>' +
      '<label class="f"><span>Терраса: ' + esc(palBy('deck', f.deck).label) + '</span>' + sw('deck', ['larch', 'thermo', 'wpc-grey', 'wpc-graphite', 'tile-sand']) + '</label>' +
      '<hr class="sep"><div class="row sb"><span>Коробка</span><b class="nowrap">' + rub(Math.round(e1.box / 1000) * 1000) + '</b></div><div class="row sb"><span>Под ключ</span><b class="nowrap">' + rub(Math.round(e2.total / 1000) * 1000) + '</b></div><p class="small muted" style="margin:4px 0 10px">Считает формула по модели и прайсу бригады, не ИИ. <span class="mk hyp">Демо-прайс</span></p>' +
      '<div class="row"><button class="btn" data-save>Рассчитать стоимость</button><button class="btn gh" data-lotgo>Поставить на участок</button></div>';
  }
  on(root, '[data-fp]', 'click', function (e, t) { st.fin = clone(FIN_PRESETS.filter(function (p) { return p.id === t.dataset.fp; })[0]); st.last = 'конфигуратор отделки'; cfgPanel(); if (V3.cfg) V3.cfg.update(c.m, fin3d(st.fin), false); });
  on(root, '[data-fg]', 'click', function (e, t) { st.fin[t.dataset.fg] = t.dataset.fv; st.fin.id = 'own'; st.last = 'конфигуратор отделки'; cfgPanel(); if (V3.cfg) V3.cfg.update(c.m, fin3d(st.fin), false); });
  on(root, '[data-save]', 'click', function () { st.last = 'конфигуратор отделки'; leadSum(); $('#s-lead').scrollIntoView(); });
  on(root, '[data-lotgo]', 'click', function () { $('#s-lot').scrollIntoView(); });
  cfgPanel();
  var io = new IntersectionObserver(function (en) { en.forEach(function (x) { if (x.isIntersecting && !V3.cfg) { mount3d('cfg', $('#cfg3d', root), c.m, fin3d(st.fin)); io.disconnect(); } }); }, { rootMargin: '200px' });
  io.observe($('#cfg3d', root));

  /* ---- примерка на участок (ядро схемы привязки) ---- */
  var C = window.SPCore;
  function lotDoc() {
    var d = C.blankDoc(); C.rectParcel(d, st.parcel.W, st.parcel.D);
    d.parcel.labels = { 'p1>p2': 'улица', 'p2>p3': 'соседний участок', 'p3>p4': 'соседний участок', 'p4>p1': 'соседний участок' };
    var ol = c.m.outline.map(function (q) { return { x: q[0], y: -q[1] }; }), wf = C.wallsFromPts(ol);
    st.pos = st.pos || { x: st.parcel.W / 2, y: Math.min(st.parcel.D / 2, 6 + c.m.D / 2), a: 0 };
    d.building = { shape: 'poly', h0: wf.h0, walls: wf.walls, x: st.pos.x, y: st.pos.y, angle: st.pos.a, ref: 'walls', refNote: '', name: catTitle(c) };
    return d;
  }
  function lotRender() {
    var el = $('#lot', root), W = el.clientWidth || 600, H = el.clientHeight || 420, d = lotDoc();
    var V = C.fitView(d, W, H, 34); st.V = V;
    el.innerHTML = C.drawScene(d, V, { mode: 'edit', step: 'house', tool: 'none', sel: null });
    var ch = C.checks(d).filter(function (x) { return x.step === 'house' && !/отметк|рельеф/i.test(x.text); });
    var out = C.houseOutside(d), okk = !out && !ch.length;
    st.lotOk = okk; st.lotTxt = out ? 'дом выходит за границу участка' : ch.length ? ch.map(function (x) { return x.text.replace(/ \(СП 53\.13330\)\. Отметьте согласование в примечаниях\./, ''); }).join('; ') : 'отступы в норме';
    $('#lotPanel', root).innerHTML = '<h2>Участок</h2><div class="cols" style="gap:10px"><label class="f"><span>Ширина вдоль улицы, м</span><input class="in" type="number" min="12" max="80" step="1" data-pw value="' + st.parcel.W + '"></label><label class="f"><span>Глубина, м</span><input class="in" type="number" min="15" max="120" step="1" data-pd value="' + st.parcel.D + '"></label></div>' +
      '<div class="row" style="margin-bottom:10px"><button class="btn gh sm" data-rot="-90">Повернуть ↺</button><button class="btn gh sm" data-rot="90">Повернуть ↻</button><button class="btn gh sm" data-ctr>По центру</button></div>' +
      '<div class="callout" style="' + (okk ? '' : 'background:#FBEEDC;color:#7A3E00') + '"><b>' + (okk ? 'Подходит.' : 'Проверьте:') + '</b> ' + esc(st.lotTxt) + '</div>' +
      '<p class="small muted" style="margin:8px 0">Перетащите дом пальцем. Сторона 1 выходит на улицу. Точно дом ставит прораб на выезде по трём размерам, акт ляжет в карточку проекта.</p>' +
      '<button class="btn" data-lotlead>Получить схему участка</button>';
  }
  $('#lot', root).addEventListener('pointerdown', function (e) {
    var el = $('#lot', root), r = el.getBoundingClientRect(), V = st.V; if (!V) return;
    var toW = function (cx, cy) { return { x: (cx - r.left - V.W / 2) / V.k + V.cx, y: (V.H / 2 - (cy - r.top)) / V.k + V.cy }; };
    var p0 = toW(e.clientX, e.clientY), s0 = { x: st.pos.x, y: st.pos.y }, d = lotDoc(), hv = C.houseWorld(d.building);
    if (!C.inPoly(p0, hv)) return;
    e.preventDefault(); el.setPointerCapture(e.pointerId);
    var mv = function (ev) { var p = toW(ev.clientX, ev.clientY); st.pos.x = Math.round((s0.x + p.x - p0.x) * 10) / 10; st.pos.y = Math.round((s0.y + p.y - p0.y) * 10) / 10; st.last = 'примерка дома на участке'; lotRender(); };
    var up = function () { el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); };
    el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  });
  on(root, '[data-pw]', 'change', function (e, t) { st.parcel.W = Math.max(12, Math.min(80, +t.value || 20)); st.pos = null; lotRender(); });
  on(root, '[data-pd]', 'change', function (e, t) { st.parcel.D = Math.max(15, Math.min(120, +t.value || 30)); st.pos = null; lotRender(); });
  on(root, '[data-rot]', 'click', function (e, t) { st.pos.a = ((st.pos.a + +t.dataset.rot) % 360 + 360) % 360; lotRender(); });
  on(root, '[data-ctr]', 'click', function () { st.pos = null; lotRender(); });
  on(root, '[data-lotlead]', 'click', function () { st.last = 'примерка дома на участке'; leadSum(); $('#s-lead').scrollIntoView(); });
  var ro = new ResizeObserver(function () { lotRender(); }); ro.observe($('#lot', root));

  /* ---- квиз ---- */
  function qzRender() {
    var q = st.qz, box = $('#quiz', root);
    if (q.done) { box.innerHTML = '<h3 style="font-size:20px">' + q.ok + ' из ' + QZ.length + '</h3><p class="muted" style="margin:6px 0 12px">' + (q.ok >= 4 ? 'Вы говорите с прорабом на одном языке.' : 'Пара слов была новой. Так и должно быть до первой стройки.') + ' Гайд «Как читать смету: 4 шага» пришлём вместе с расчётом.</p><div class="row"><button class="btn" data-qlead>Получить гайд и смету</button><button class="btn gh" data-qre>Ещё раз</button></div>'; return; }
    var it = QZ[q.i];
    box.innerHTML = '<div class="row sb"><span class="small muted">Слово ' + (q.i + 1) + ' из ' + QZ.length + '</span><span class="small muted">верно: ' + q.ok + '</span></div><h3 style="font-size:26px;margin:8px 0 12px;font-family:var(--hf),Onest,sans-serif">' + it[0] + '</h3><div class="qz">' + it[1].map(function (a, i) { return '<button class="chip big" data-qa="' + i + '">' + esc(a) + '</button>'; }).join('') + '</div>';
  }
  on(root, '[data-qa]', 'click', function (e, t) {
    var q = st.qz, it = QZ[q.i], ok = +t.dataset.qa === it[2]; if (ok) q.ok++;
    t.style.background = ok ? '#E3F2EA' : '#FBE7E5'; $$('[data-qa]', root).forEach(function (x) { x.disabled = true; if (+x.dataset.qa === it[2]) x.style.borderColor = 'var(--ok)'; });
    setTimeout(function () { q.i++; if (q.i >= QZ.length) q.done = true; qzRender(); }, 650);
  });
  on(root, '[data-qre]', 'click', function () { st.qz = { i: 0, ok: 0, done: false }; qzRender(); });
  on(root, '[data-qlead]', 'click', function () { st.last = 'квиз «Азбука стройки»'; leadSum(); $('#s-lead').scrollIntoView(); });
  qzRender();

  /* ---- заявка ---- */
  function leadSum() {
    var x = CATBY[st.house], e1 = estimate(x.m, st.fin, false);
    $('#leadSum', root).innerHTML = '<div class="callout" style="margin-bottom:12px"><b>В заявку попадёт:</b> дом «' + esc(catTitle(x)) + '», отделка «' + esc(st.fin.name || 'своя') + '», коробка ≈ ' + mln(e1.box) + '; участок ' + st.parcel.W + ' × ' + st.parcel.D + ' м, ' + esc(st.lotTxt || 'не проверяли') + '. Источник: <b>сайт · ' + esc(st.last || 'главная') + '</b>.</div>';
  }
  leadSum();
  $('#leadGo', root).addEventListener('click', function () {
    var f = $('#leadF', root);
    if (!f.n.value.trim() || f.ph.value.replace(/\D/g, '').length < 10) { toast('Укажите имя и телефон (10+ цифр).'); return; }
    if (!f.pd.checked) { toast('Без согласия на обработку данных заявку принять нельзя (152-ФЗ).'); return; }
    var x = CATBY[st.house], num = S.seq++, ph = f.ph.value.replace(/\D/g, ''), ch = (f.querySelector('[name=ch]:checked') || {}).value || 'SMS';
    var p = mkProject({ num: num, cat: st.house, stage: 0, status: 'Новая заявка', fin: clone(st.fin), client: { name: f.n.value.trim(), phone: '+7 ' + ph.slice(-10, -7) + ' •••-' + ph.slice(-4, -2) + '-' + ph.slice(-2), channel: ch }, source: { tag: 'сайт · ' + (st.last || 'главная'), at: nowT() }, parcel: { addr: 'уточняется', cad: '', W: st.parcel.W, D: st.parcel.D, road: 'улица', fit: st.lotTxt }, hist: [] });
    addHist(p, 'Сайт', 'Заявка: дом «' + catTitle(x) + '», участок ' + st.parcel.W + ' × ' + st.parcel.D + ' м (' + (st.lotTxt || 'не проверяли') + '), источник «' + p.source.tag + '»' + (st.pick ? ', ответы подбора сохранены' : ''));
    addHist(p, 'Система', 'Задача менеджеру: позвонить в течение 15 минут');
    S.projects.unshift(p); f.reset(); f.ch[0].checked = true;
    toast('Заявка <b class="mono">' + esc(code(p)) + '</b> в воронке, с домом, участком и меткой источника.', [['Открыть карточку', function () { S.sel.proj = p.num; go('funnel'); }]]);
  });
};
/* картинка первого экрана: фасад дома из модели (простая параметрическая графика, без фото) */
function heroHouse(m) {
  var W = m.W, ridge = m.roof.ridge, eave = m.roof.eave, s = 26, w = W * s, pad = 70, x0 = pad, gy = (ridge + 0.9) * s + 20, c = S.brand.color, VW = w + pad * 2, VH = gy + 46;
  var wins = m.openings.filter(function (o) { var wl = m.walls.filter(function (x) { return x.id === o.wall; })[0]; return wl && wl.ext && wl.axis === 'x' && wl.y0 > m.D / 2 && (o.kind === 'win' || o.kind === 'extdoor' || o.kind === 'terrace'); });
  var Y = function (h) { return gy - (0.3 + h) * s; };
  var roof = '<path d="M' + (x0 - 0.55 * s) + ' ' + (Y(eave - 0.3) + 4) + ' L' + (x0 + w / 2) + ' ' + Y(ridge - 0.3) + ' L' + (x0 + w + 0.55 * s) + ' ' + (Y(eave - 0.3) + 4) + ' Z" fill="#3D4148"/><path d="M' + (x0 - 0.55 * s) + ' ' + (Y(eave - 0.3) + 4) + ' H' + (x0 + w + 0.55 * s) + '" stroke="#2A2D33" stroke-width="5"/>';
  var body = '<rect x="' + x0 + '" y="' + Y(eave - 0.3) + '" width="' + w + '" height="' + (gy - Y(eave - 0.3)) + '" fill="#ECE7DC"/><rect x="' + x0 + '" y="' + Y(eave - 0.3) + '" width="' + w + '" height="10" fill="#000" opacity=".08"/><rect x="' + x0 + '" y="' + (gy - 0.3 * s) + '" width="' + w + '" height="' + 0.3 * s + '" fill="#8E8A83"/>';
  var ws = wins.map(function (o) { var xx = x0 + (o.at - o.w / 2) * s, top = Y(o.head), hh = (o.head - o.sill) * s, ww = o.w * s; if (o.kind === 'extdoor') return '<rect x="' + (xx - 10) + '" y="' + (top - 16) + '" width="' + (ww + 20) + '" height="8" fill="#3D4148"/><rect x="' + xx + '" y="' + top + '" width="' + ww + '" height="' + hh + '" fill="' + c + '"/><circle cx="' + (xx + ww * 0.8) + '" cy="' + (top + hh * 0.55) + '" r="2.5" fill="#fff"/>'; return '<rect x="' + xx + '" y="' + top + '" width="' + ww + '" height="' + hh + '" fill="#34383B"/><rect x="' + (xx + 3) + '" y="' + (top + 3) + '" width="' + (ww - 6) + '" height="' + (hh - 6) + '" fill="url(#hgl)"/>' + (ww > 40 ? '<rect x="' + (xx + ww / 2 - 1.5) + '" y="' + top + '" width="3" height="' + hh + '" fill="#34383B"/>' : '') + '<rect x="' + (xx - 4) + '" y="' + (top + hh) + '" width="' + (ww + 8) + '" height="4" fill="#B9B4AA"/>'; }).join('');
  var tree = function (x, r) { return '<rect x="' + (x - 3) + '" y="' + (gy - r * 1.6) + '" width="6" height="' + r * 1.6 + '" fill="#6B5A48"/><circle cx="' + x + '" cy="' + (gy - r * 1.8) + '" r="' + r + '" fill="#5C7F5A"/><circle cx="' + (x - r * 0.45) + '" cy="' + (gy - r * 1.45) + '" r="' + r * 0.7 + '" fill="#6E9169"/>'; };
  var door = wins.filter(function (o) { return o.kind === 'extdoor'; })[0], path = door ? '<path d="M' + (x0 + (door.at - 0.7) * s) + ' ' + gy + ' L' + (x0 + (door.at + 0.7) * s) + ' ' + gy + ' L' + (x0 + (door.at + 1.6) * s) + ' ' + (VH) + ' L' + (x0 + (door.at - 1.6) * s) + ' ' + VH + ' Z" fill="#D8D2C6"/>' : '';
  return '<svg viewBox="0 0 ' + VW + ' ' + VH + '" role="img" aria-label="Фасад дома из модели генератора"><defs><linearGradient id="hsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + mix(c, '#fff', .78) + '"/><stop offset="1" stop-color="#fff"/></linearGradient><linearGradient id="hgl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#C9D8E0"/><stop offset="1" stop-color="#7E97A5"/></linearGradient></defs>' +
    '<rect width="' + VW + '" height="' + VH + '" fill="url(#hsky)"/><circle cx="' + (VW - 60) + '" cy="46" r="22" fill="#F3D27A" opacity=".85"/><rect x="0" y="' + gy + '" width="' + VW + '" height="' + (VH - gy) + '" fill="' + mix(c, '#9DB58F', .65) + '"/><ellipse cx="' + (x0 + w / 2) + '" cy="' + (gy + 3) + '" rx="' + (w * 0.56) + '" ry="7" fill="#000" opacity=".12"/>' + path + tree(28, 22) + body + roof + ws + tree(VW - 34, 26) + '</svg>';
}
function pickResult(a) {
  var kids = { pair: 0, kid1: 1, kid2: 2, kid3: 3 }[a.who] || 0, out = [];
  var score = CAT.map(function (x) {
    var mm = x.m, beds = mm.rooms.filter(function (r) { return r.type === 'bed' || r.type === 'master'; }).length, ar = mm.areas.total, sc = 0;
    sc -= Math.abs(beds - (kids + 1)) * 3; if (a.area === 's') sc -= Math.max(0, ar - 100) / 10; if (a.area === 'm') sc -= Math.max(0, Math.abs(ar - 120) - 20) / 8; if (a.area === 'l') sc -= Math.max(0, 140 - ar) / 8;
    if (a.office === 'y' && !x.q.office) sc -= 2; if (a.ter === 'no' && mm.terrace) sc -= 0.5; if (a.ter === 'big' && !mm.terrace) sc -= 2; if (a.lot === 'nar' && mm.W > 16) sc -= 2.5;
    return { x: x, sc: sc, beds: beds, ar: ar };
  }).sort(function (p, q) { return q.sc - p.sc; });
  var top = score[0], cheap = score.slice(1).sort(function (p, q) { return p.ar - q.ar; })[0], roomy = score.slice(1).filter(function (s) { return s !== cheap; }).sort(function (p, q) { return q.ar - p.ar; })[0];
  [[top, 'Лучшее совпадение'], [cheap, 'Экономнее'], [roomy, 'Просторнее']].forEach(function (z) {
    var s = z[0], x = s.x, mm = x.m;
    out.push({ id: x.id, label: z[1], why: s.beds + ' спальни на ' + (kids + 2) + ' чел., ' + fx(s.ar, 0) + ' м²' + (x.q.office ? ', кабинет' : '') + (mm.terrace ? ', терраса ' + fx(mm.terrace.area, 0) + ' м²' : '') + ', ширина дома ' + fx(mm.W, 1) + ' м', cost: z[1] === 'Экономнее' ? 'меньше места для хранения и гостей' : z[1] === 'Просторнее' ? 'дороже и шире, нужен участок от ' + Math.ceil(mm.W + 6) + ' м' : (x.v.shape !== 'line' ? 'сложнее кровля, чуть дороже коробка' : 'коридор вдоль спален, без внутреннего дворика') });
  });
  return out;
}
