/* ================= Бенто-версия: главная, рейка разделов, док, быстрые действия ================= */
/* Правило трёх нажатий: с главной любой раздел за 1 нажатие, любое частое действие за 2–3.
   Плитка = один раздел: что сейчас важно (живая деталь) + одно действие. Одна заливная кнопка на экран (фон Ресторф). */
NAV = [
  ['', [['home', 'Главная', 'grid']]],
  ['Продажи', [['site', 'Сайт бригады', 'site'], ['funnel', 'Проекты', 'funnel'], ['manager', 'Задачи менеджера', 'manager']]],
  ['Проект', [['arch', 'Архитектор', 'arch'], ['kr', 'Конструктор', 'kr'], ['supply', 'Снабжение', 'supply']]],
  ['Стройка', [['foreman', 'Прораб', 'foreman'], ['siteplan', 'Привязка на участке', 'siteplan']]],
  ['Клиент', [['client', 'Страница клиента', 'client']]],
  ['Компания', [['boss', 'Руководитель', 'boss'], ['ai', 'ИИ-помощник', 'ai'], ['brand', 'Бренд и настройки', 'brand']]]
];
ROLES = [].concat.apply([], NAV.map(function (g) { return g[1]; }));
var SHORT = { home: 'Главная', site: 'Сайт', funnel: 'Проекты', manager: 'Задачи', arch: 'Архитектор', kr: 'Конструктив', supply: 'Снабжение', foreman: 'Прораб', siteplan: 'Участок', client: 'Клиент', boss: 'Сводка', ai: 'ИИ', brand: 'Бренд' };
var GROUP_OF = {}; NAV.forEach(function (g) { g[1].forEach(function (r) { GROUP_OF[r[0]] = g[0]; }); });
ICO_P.grid = '<path d="M4 5a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v4a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1z"/><path d="M14 5a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v4a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1z"/><path d="M4 15a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v4a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1z"/><path d="M14 15a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v4a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1z"/>';
ICO_P.bolt = '<path d="M13 3l0 7l6 0l-8 11l0 -7l-6 0l8 -11"/>';
ICO_P.dots = '<path d="M4 12a1 1 0 1 0 2 0a1 1 0 1 0 -2 0"/><path d="M11 12a1 1 0 1 0 2 0a1 1 0 1 0 -2 0"/><path d="M18 12a1 1 0 1 0 2 0a1 1 0 1 0 -2 0"/>';
ICO_P.wrench = '<path d="M7 10h3v-3l-3.5 -3.5a6 6 0 0 1 8 8l6 6a2 2 0 0 1 -3 3l-6 -6a6 6 0 0 1 -8 -8l3.5 3.5"/>';

/* ---------- оболочка: рейка (ноутбук и iPad горизонтально), док (iPad вертикально и телефон), шапка ---------- */
function paintNav() {
  var box = $('#roles'); if (!box) return;
  box.innerHTML = NAV.map(function (g, gi) {
    return (gi ? '<span class="rl-sep" aria-hidden="true"></span>' : '') + g[1].map(function (r) {
      var n = navCount(r[0]);
      return '<button class="rl" data-r="' + r[0] + '" aria-current="' + (S.role === r[0] ? 'page' : 'false') + '" aria-label="' + esc(r[1]) + (n ? ', ждёт: ' + n : '') + '" title="' + esc(r[1]) + '"><span class="rl-i">' + ico(r[2], 22) + (n ? '<em>' + n + '</em>' : '') + '</span><span class="rl-t">' + SHORT[r[0]] + '</span></button>';
    }).join('');
  }).join('');
  var dock = $('#dock');
  if (dock) {
    var D = [['home', 'grid'], ['funnel', 'funnel'], ['manager', 'manager'], ['foreman', 'foreman']];
    dock.innerHTML = D.map(function (d) { var n = navCount(d[0]); return '<button class="dk" data-r="' + d[0] + '" aria-current="' + (S.role === d[0] ? 'page' : 'false') + '"><span class="rl-i">' + ico(d[1], 22) + (n ? '<em>' + n + '</em>' : '') + '</span><span>' + SHORT[d[0]] + '</span></button>'; }).join('') +
      '<button class="dk" data-cmd><span class="rl-i">' + ico('bolt', 22) + '</span><span>Быстро</span></button>';
  }
}
function navOpen() {}
function go(role, keepScroll) {
  if (!VIEWS[role]) role = 'home';
  close3d('*'); S.role = role;
  try { if (location.hash !== '#' + role) history.replaceState(null, '', '#' + role); } catch (e) {}
  var old = $('#main'), main = old.cloneNode(false); old.parentNode.replaceChild(main, old);
  main.classList.toggle('is-home', role === 'home');
  VIEWS[role](main);
  paintNav(); paintCrumbs();
  if (!keepScroll) window.scrollTo(0, 0);
}
function paintCrumbs() {
  var c = $('#crumbs'); if (!c) return;
  if (S.role === 'home') { c.innerHTML = '<b class="cr-cur">' + esc(S.brand.name) + '</b><span class="cr-sub">' + esc(S.brand.city) + '</span>'; return; }
  c.innerHTML = '<button class="cr-home" data-r="home">' + ico('grid', 18) + '<span>Главная</span></button><span class="cr-sl" aria-hidden="true">/</span>' + (GROUP_OF[S.role] ? '<span class="cr-g">' + GROUP_OF[S.role] + '</span><span class="cr-sl" aria-hidden="true">/</span>' : '') + '<b class="cr-cur">' + esc(roleTitle(S.role)) + '</b>';
}
function todayRu() { var d = new Date(); var W = ['воскресенье', 'понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота'], M = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря']; return W[d.getDay()] + ', ' + d.getDate() + ' ' + M[d.getMonth()]; }
function applyBrand() {
  var b = S.brand, r = document.documentElement.style, c = b.color;
  r.setProperty('--b', c); r.setProperty('--b-ink', lum(c) > 0.45 ? '#13151B' : '#fff');
  r.setProperty('--b-soft', mix(c, '#fff', .88)); r.setProperty('--b-deep', mix(c, '#000', .28)); r.setProperty('--hf', "'" + b.font + "'");
  window.OT_ACC = c;
  window.OT_BRAND = { name: b.name, phone: b.phone, prefix: b.prefix, logoPng: window.OT_BRAND && window.OT_BRAND._key === b.name + c + b.shape + b.prefix + (b.logoUpload ? b.logoUpload.length : 0) ? window.OT_BRAND.logoPng : null };
  logoPng(b).then(function (png) { window.OT_BRAND.logoPng = png; window.OT_BRAND._key = b.name + c + b.shape + b.prefix + (b.logoUpload ? b.logoUpload.length : 0); });
  var tb = $('#tbBrand'); if (tb) { tb.innerHTML = logoSVG(b, 40); tb.title = b.name + ': бренд и настройки'; }
  var al = $('#abLg'); if (al) al.innerHTML = logoSVG(b, 30);
  paintCrumbs();
}

/* ---------- главная: бенто ---------- */
function tile(cls, icon, label, body, foot, extra) {
  return '<section class="tile ' + cls + '"' + (extra || '') + '><div class="t-h"><span class="t-i">' + ico(icon, 18) + '</span><span class="t-l">' + label + '</span></div>' + body + (foot ? '<div class="t-f">' + foot + '</div>' : '') + '</section>';
}
function segs(stage) { return '<span class="segs" aria-label="этап ' + (stage + 1) + ' из 6">' + STAGES.map(function (s, i) { return '<i class="' + (i < stage ? 'd' : i === stage ? 'c' : '') + '" style="--d:' + i * 60 + 'ms"></i>'; }).join('') + '</span>'; }
VIEWS.home = function (root) {
  var ps = S.projects, tasks = managerTasks(), probs = problems();
  var sum = function (f) { return ps.reduce(function (s, p) { return s + f(p); }, 0); };
  var signed = ps.filter(function (p) { return p.stage >= 2; });
  var dogSum = sum(function (p) { return p.stage >= 2 ? p.money.price : 0; }), paid = sum(function (p) { return p.money.paid || 0; }), pipeSum = sum(function (p) { return p.stage < 2 ? p.money.price : 0; });
  var marg = signed.length ? signed.reduce(function (s, p) { return s + (1 - p.money.cost / p.money.price); }, 0) / signed.length * 100 : 0;
  /* главное дело — первое по срочности */
  if (S.t0 == null || tasks.length > S.t0) S.t0 = tasks.length;
  var top = tasks[0], rest = tasks.slice(1, 4);
  var hour = new Date().getHours(), hi = hour < 12 ? 'Доброе утро' : hour < 18 ? 'Добрый день' : 'Добрый вечер';
  var hero = '<div class="hero-t"><p class="hero-k">' + hi + ' · ' + esc(todayRu().replace(/^./, function (x) { return x.toUpperCase(); })) + '</p><h1>' + tasks.length + ' ' + plural(tasks.length, 'дело', 'дела', 'дел') + ' на сегодня</h1><p class="muted">' + probs.length + ' ' + plural(probs.length, 'объект требует', 'объекта требуют', 'объектов требуют') + ' внимания. Начните с самого срочного.</p></div>' +
    (top ? '<button class="hero-main" data-go="' + (top[2] || 'manager') + '"><span class="hm-l">Сейчас</span><b>' + esc(top[0]) + '</b><span class="small">' + esc(top[1]) + '</span><span class="hm-cta">Открыть ' + ico('arrow', 18) + '</span></button>' : '') +
    '<ul class="hero-list">' + rest.map(function (t) { return '<li><button data-go="' + (t[2] || 'manager') + '"><span>' + esc(t[0]) + '</span>' + ico('chev', 18) + '</button></li>'; }).join('') + '</ul>' +
    '<div class="hero-prog"><span class="kbar" aria-hidden="true"><i style="--w:' + (S.t0 ? (S.t0 - tasks.length) / S.t0 * 100 : 0) + '%"></i></span><span class="small muted">Закрыто сегодня: ' + Math.max(0, S.t0 - tasks.length) + ' из ' + S.t0 + '. Дело уходит само, когда в карточке есть результат.</span></div>';
  /* объекты: 6 строк с полоской этапа */
  var objs = '<ul class="objs">' + ps.map(function (p) { return '<li><button data-go="funnel:' + p.num + '"><span class="o-t"><span class="mono small">' + esc(code(p)) + '</span> <b>' + esc(p.client.name) + '</b></span>' + segs(p.stage) + '<span class="o-s small"><span class="dot ' + statusTone(p) + '"></span>' + esc(p.status) + '</span></button></li>'; }).join('') + '</ul>';
  /* стройка: текущий этап первого объекта на стройке */
  var bp = ps.filter(function (p) { return p.build && p.stage === 4; })[0], build = '';
  if (bp) {
    var si = bp.build.findIndex(function (s) { return s.status !== 'accepted'; }); if (si < 0) si = bp.build.length - 1;
    var st = bp.build[si], nChk = st.checks.filter(Boolean).length;
    build = '<div class="bld-ph"><img alt="Этап «' + esc(st.name) + '», демо-фото" src="' + (DEMO_IMG[st.name] || 'img/st-roof.webp') + '"><span class="tag warn">в работе</span></div>' +
      '<p class="mono small">' + esc(code(bp)) + '</p><b class="t-big">' + esc(st.name) + '</b>' +
      '<ul class="need"><li class="' + (nChk === st.checks.length ? 'ok' : '') + '">' + ico(nChk === st.checks.length ? 'ok' : 'clock', 16) + 'Чек-лист ' + nChk + ' из ' + st.checks.length + '</li><li class="' + (st.photos.length >= 2 ? 'ok' : '') + '">' + ico(st.photos.length >= 2 ? 'ok' : 'clock', 16) + 'Фото ' + st.photos.length + ' из 2</li><li class="' + (st.act ? 'ok' : '') + '">' + ico(st.act ? 'ok' : 'clock', 16) + (st.act ? 'Акт оформлен' : 'Акт не оформлен') + '</li></ul>';
  }
  /* архитектор: план проекта с замечаниями */
  var ap = ps.filter(function (p) { return p.remark; })[0] || P(S.sel.arch) || ps[0];
  var arch = '<div class="mini-plan">' + planSvg(modelOf(ap.snap), { mini: true }) + '</div><p class="mono small">' + esc(code(ap)) + ' · ' + esc(catTitle(CATBY[ap.cat])) + '</p>' + (ap.remark ? '<p class="small">Клиент просит: «' + esc(ap.remark.text) + '»</p>' : '<p class="small muted">Замечаний нет</p>');
  /* деньги: полоса получено / в договорах и столбики по объектам */
  var maxP = Math.max.apply(null, ps.map(function (p) { return p.money.price; }));
  var money = '<div class="mny"><div><span class="t-big num">' + mln(paid) + '</span><span class="small muted">получено из ' + mln(dogSum) + ' в договорах</span></div><div><span class="t-mid num">' + fx(marg, 1) + ' %</span><span class="small muted">плановая маржа</span></div><div><span class="t-mid num">' + mln(pipeSum) + '</span><span class="small muted">в переговорах</span></div></div>' +
    '<div class="cols-ch" aria-hidden="true">' + ps.slice().reverse().map(function (p, i) { return '<span title="' + esc(code(p)) + '"><i class="pr" style="--h:' + (p.money.price / maxP * 100) + '%;--d:' + i * 70 + 'ms"></i><i class="pd" style="--h:' + ((p.money.paid || 0) / maxP * 100) + '%;--d:' + (i * 70 + 200) + 'ms"></i><em>' + pad3(p.num) + '</em></span>'; }).join('') + '</div><p class="legend small muted"><i class="pr"></i>цена <i class="pd"></i>получено</p>';
  /* клиенты: кто ждёт ответа */
  var waitC = ps.filter(function (p) { var d = lastDoc(p, 'ЭП'); return p.stage === 1 && d && d.status === 'Отправлено клиенту'; });
  var accC = ps.filter(function (p) { return p.build && p.build.some(function (s) { return s.status === 'done'; }); });
  var cli = '<b class="t-big num">' + (waitC.length + accC.length) + '</b><p class="small muted">' + (waitC.length + accC.length ? plural(waitC.length + accC.length, 'клиент ждёт', 'клиента ждут', 'клиентов ждут') + ' ответа' : 'никто не ждёт ответа') + '</p>' + waitC.concat(accC).slice(0, 2).map(function (p) { return '<p class="small"><span class="mono">' + esc(code(p)) + '</span> ' + esc(p.client.name) + '</p>'; }).join('');
  /* заявки: источники */
  var src = {}; ps.forEach(function (p) { var k = p.source.tag.split(' · ')[0]; src[k] = (src[k] || 0) + 1; });
  var newL = ps.filter(function (p) { return p.stage === 0; }).length;
  var leads = '<b class="t-big num">' + newL + '</b><p class="small muted">' + plural(newL, 'новая заявка', 'новые заявки', 'новых заявок') + '</p><div class="srcs">' + Object.keys(src).map(function (k) { return '<span><i style="--w:' + (src[k] / ps.length * 100) + '%"></i><em>' + esc(k) + '</em></span>'; }).join('') + '</div>';
  var krP = ps.filter(function (p) { return p.kr && p.kr.status !== 'Принято'; });
  var kr = '<b class="t-big num">' + krP.length + '</b><p class="small muted">' + (krP.length ? 'на проверке: ' + krP.map(function (p) { return esc(code(p)) + ' с ' + ru(p.kr.since); }).join(', ') : 'всё принято') + '</p>';
  var supP = ps.filter(function (p) { return p.stage >= 3 && p.stage <= 4; });
  var sup = '<b class="t-big num">' + supP.length + '</b><p class="small muted">' + plural(supP.length, 'объект', 'объекта', 'объектов') + ' с ведомостью из модели</p>';
  var spd = ps.filter(function (p) { return lastDoc(p, 'Акт-пятна'); }).length;
  var sp = '<b class="t-big num">' + spd + ' из ' + ps.filter(function (p) { return p.stage >= 2; }).length + '</b><p class="small muted">акты пятна застройки готовы</p>';
  var war = ps.filter(function (p) { return p.warranty; }).reduce(function (a, p) { return a.concat(p.warranty.claims.filter(function (c) { return c.status !== 'Закрыта'; }).map(function (c) { return [p, c]; })); }, []);
  var wr = '<b class="t-big num">' + war.length + '</b><p class="small muted">' + (war.length ? esc(war[0][1].text) + ', срок ' + ru(war[0][1].due) : 'открытых заявок нет') + '</p>';
  var brand = '<div class="bsw-row">' + PRESETS.map(function (b, i) { return '<button class="bsw" data-pre="' + i + '" aria-pressed="' + (b.name === S.brand.name) + '" title="' + esc(b.name) + '"><span class="lg">' + logoSVG(b, 34) + '</span><span class="small">' + esc(b.prefix) + '</span></button>'; }).join('') + '</div><p class="small muted">Нажмите: перекрасится всё, от сайта до ЭП.</p>';
  var ai = '<p class="small muted" style="margin-bottom:8px">Модель: ' + esc((S.ai && S.ai.model) || 'DeepSeek') + '. Ответы в прототипе: примеры.</p><div class="ai-chips">' + [['Разбери пожелания клиента', 'brief'], ['Когда закончим кровлю?', 'answer'], ['Дома с террасой до 140 м²', 'search']].map(function (q) { return '<button class="chip" data-ai="' + q[1] + '">' + esc(q[0]) + '</button>'; }).join('') + '</div>';

  root.innerHTML = '<div class="bento" id="bento">' +
    '<section class="tile t-hero c2 r2">' + hero + '</section>' +
    tile('c2', 'boss', 'Деньги', money, '<button class="lnk" data-go="boss">Сводка руководителя' + ico('chev', 16) + '</button>') +
    (bp ? tile('r2 t-build', 'foreman', 'Стройка сейчас', build, '<button class="btn gh sm" data-go="foreman:' + bp.num + '">' + ico('camera', 18) + 'Открыть этап</button>') : '') +
    tile('r2', 'arch', 'Архитектор', arch, '<button class="btn gh sm" data-go="arch:' + ap.num + '">' + ico('arch', 18) + 'План и 3D</button>') +
    tile('c2 r2', 'funnel', 'Объекты', objs, '<button class="lnk" data-go="funnel">Все проекты' + ico('chev', 16) + '</button>') +
    tile('', 'client', 'Клиенты', cli, '<button class="lnk" data-go="client:' + ((waitC[0] || accC[0] || ps[2]).num) + '">Страница клиента' + ico('chev', 16) + '</button>') +
    tile('', 'site', 'Заявки', leads, '<button class="lnk" data-go="site">Сайт бригады' + ico('chev', 16) + '</button>') +
    tile('c2 t-ai', 'ai', 'ИИ-помощник', ai, '<button class="lnk" data-go="ai">Открыть чат' + ico('chev', 16) + '</button>') +
    tile('', 'kr', 'Конструктив', kr, '<button class="lnk" data-go="kr' + (krP[0] ? ':' + krP[0].num : '') + '">Проверить' + ico('chev', 16) + '</button>') +
    tile('', 'supply', 'Снабжение', sup, '<button class="lnk" data-go="supply">Ведомость и заявки' + ico('chev', 16) + '</button>') +
    tile('', 'siteplan', 'Привязка на участке', sp, '<button class="lnk" data-go="siteplan">Дом на схеме' + ico('chev', 16) + '</button>') +
    tile('', 'shield', 'Гарантия', wr, war.length ? '<button class="lnk" data-go="funnel:' + war[0][0].num + '">Открыть заявку' + ico('chev', 16) + '</button>' : '') +
    tile('', 'brand', 'Бренд бригады', brand, '<button class="lnk" data-go="brand">Настроить' + ico('chev', 16) + '</button>') +
    tile('t-demo', 'play', 'Демо за 10 минут', '<p class="small muted">Сценарий по шагам: бренд, сайт, заявка, ЭП, клиент, стройка, сводка.</p>', '<button class="lnk" data-guide>Начать' + ico('chev', 16) + '</button>') +
    '</div>';
  /* появление плиток по очереди — один раз за сессию */
  var seen = false; try { seen = sessionStorage.getItem('ot-bento-in') === '1'; sessionStorage.setItem('ot-bento-in', '1'); } catch (e) {}
  if (!seen) { var b = $('#bento', root); b.classList.add('intro'); $$('.tile', b).forEach(function (t, i) { t.style.setProperty('--i', i); }); setTimeout(function () { b.classList.remove('intro'); }, 1400); }
  on(root, '[data-go]', 'click', function (e, t) { jump(t.dataset.go); });
  on(root, '[data-pre]', 'click', function (e, t) { var p = PRESETS[+t.dataset.pre]; Object.assign(S.brand, clone(p), { logoUpload: null }); applyBrand(); go('home', true); toast('Бренд «' + esc(p.name) + '»: всё перекрашено, номера проектов теперь ' + esc(p.prefix) + '-27-…'); });
  on(root, '[data-ai]', 'click', function (e, t) { S.aiQ = [t.dataset.ai, t.textContent]; go('ai'); });
  on(root, '[data-guide]', 'click', function () { guide(); });
};
/* переход «раздел:номер проекта» */
var SEL_KEY = { funnel: 'proj', arch: 'arch', kr: 'kr', supply: 'sup', foreman: 'pro', siteplan: 'sp', client: 'cli' };
function jump(s) {
  var a = String(s).split(':'), r = a[0], n = +a[1];
  if (n && SEL_KEY[r]) S.sel[SEL_KEY[r]] = n;
  go(r);
  if (r === 'funnel' && n) setTimeout(function () { var c = $('#card'); if (c) c.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 60);
}

/* ---------- быстрые действия (⌘K): разделы, дела, проекты — за 2 нажатия ---------- */
function cmdItems() {
  var I = [];
  managerTasks().forEach(function (t) { I.push({ g: 'Дела на сегодня', i: 'check', t: t[0], s: t[1], go: t[2] || 'manager' }); });
  var p11 = S.projects.filter(function (p) { return p.build && p.stage === 4; })[0];
  [
    p11 && ['camera', 'Закрыть этап «' + (p11.build.filter(function (x) { return x.status !== 'accepted'; })[0] || { name: 'стройки' }).name + '»', code(p11) + ' · фото, чек-лист, акт · стройка', 'foreman:' + p11.num],
    ['arch', 'Внести правку и выпустить версию ЭП', 'Архитектор: план и 3D на одном экране', 'arch'],
    ['file', 'КП и договор из модели', 'Менеджер: шаблон заполнится сам', 'manager'],
    ['box', 'Ведомость материалов и заявки', 'Снабжение', 'supply'],
    ['map', 'Акт пятна застройки', 'Три размера, и дом на схеме', 'siteplan'],
    ['eye', 'Показать страницу клиента', 'Как её видит клиент', 'client'],
    ['site', 'Открыть сайт бригады', 'Подбор, 3D, примерка на участок', 'site'],
    ['ai', 'Спросить ИИ-помощника', 'Пожелания клиента, прайс, ответы', 'ai'],
    ['brand', 'Сменить бренд и цвет', 'Название, логотип, шрифт', 'brand']
  ].filter(Boolean).forEach(function (x) { I.push({ g: 'Сделать', i: x[0], t: x[1], s: x[2], go: x[3] }); });
  S.projects.forEach(function (p) { I.push({ g: 'Проекты', i: 'home', t: code(p) + ' · ' + p.client.name, s: catTitle(CATBY[p.cat]) + ' · ' + p.status, go: 'funnel:' + p.num }); });
  var ALIAS = { boss: 'сводка деньги воронка', funnel: 'карточка воронка заявки', manager: 'кп договор счёт', foreman: 'этап фото акт', siteplan: 'участок пятно', kr: 'кр конструктив', arch: 'эп эскизный план 3d', client: 'клиент согласовать', brand: 'цвет логотип', supply: 'ведомость материалы поставщик' };
  ROLES.forEach(function (r) { I.push({ g: 'Разделы', i: r[2], t: r[1], s: (GROUP_OF[r[0]] ? GROUP_OF[r[0]] + ' · ' : '') + SHORT[r[0]], k: ALIAS[r[0]] || '', go: r[0] }); });
  return I;
}
function openCmd() {
  if ($('.cmd-w')) return;
  var w = document.createElement('div'); w.className = 'cmd-w';
  w.innerHTML = '<div class="cmd" role="dialog" aria-modal="true" aria-label="Быстрые действия"><div class="cmd-in">' + ico('search', 20) + '<input id="cmdQ" placeholder="Найти раздел, проект или действие" autocomplete="off" aria-label="Поиск"><kbd>Esc</kbd></div><div class="cmd-l" id="cmdL" role="listbox"></div></div>';
  document.body.appendChild(w);
  var items = cmdItems(), q = $('#cmdQ', w), L = $('#cmdL', w), cur = 0, shown = [];
  function paint() {
    var v = q.value.trim().toLowerCase();
    shown = items.filter(function (x) { return !v || (x.t + ' ' + x.s + ' ' + x.g + ' ' + (x.k || '')).toLowerCase().indexOf(v) >= 0; });
    if (!v) { var cnt = {}; shown = shown.filter(function (x) { cnt[x.g] = (cnt[x.g] || 0) + 1; return x.g === 'Разделы' ? cnt[x.g] <= 13 : cnt[x.g] <= 6; }); }
    cur = Math.min(cur, Math.max(0, shown.length - 1));
    var g = '';
    L.innerHTML = shown.length ? shown.map(function (x, i) { var h = x.g !== g ? '<div class="cmd-g">' + x.g + '</div>' : ''; g = x.g; return h + '<button class="cmd-o' + (i === cur ? ' on' : '') + '" role="option" aria-selected="' + (i === cur) + '" data-i="' + i + '">' + ico(x.i, 18) + '<span><b>' + esc(x.t) + '</b><span class="small muted">' + esc(x.s) + '</span></span></button>'; }).join('') : '<p class="muted" style="padding:16px">Ничего не нашлось</p>';
    var o = $('.cmd-o.on', L); if (o) o.scrollIntoView({ block: 'nearest' });
  }
  function close() { w.remove(); }
  function run(i) { var x = shown[i]; if (!x) return; close(); jump(x.go); }
  q.addEventListener('input', function () { cur = 0; paint(); });
  q.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowDown') { e.preventDefault(); cur = Math.min(shown.length - 1, cur + 1); paint(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); cur = Math.max(0, cur - 1); paint(); }
    else if (e.key === 'Enter') { e.preventDefault(); run(cur); }
    else if (e.key === 'Escape') close();
  });
  w.addEventListener('click', function (e) { var o = e.target.closest('.cmd-o'); if (o) run(+o.dataset.i); else if (!e.target.closest('.cmd')) close(); });
  paint(); setTimeout(function () { q.focus(); }, 30);
}
