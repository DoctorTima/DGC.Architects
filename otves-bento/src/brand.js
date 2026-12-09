/* ================= 1. Настройки бренда бригады (white-label) ================= */
VIEWS.brand = function (root) {
  var b = S.brand;
  root.innerHTML =
    '<div class="scr-h"><div><h1>Бренд бригады</h1><p>Название, знак и цвет задаются один раз. Сразу меняются сайт, эскизный проект, акт, страница клиента и весь кабинет. Платформа «Отвес» остаётся под капотом.</p></div></div>' +
    '<div class="cols-13">' +
    '<form class="card" id="bf" autocomplete="off" onsubmit="return false">' +
    '<h2>Настройки</h2>' +
    '<div class="row" style="margin-bottom:12px">' + PRESETS.map(function (p, i) { return '<button type="button" class="chip" data-pre="' + i + '" aria-pressed="' + (p.name === b.name) + '">' + esc(p.name) + '</button>'; }).join('') + '</div>' +
    '<label class="f"><span>Название бригады / компании</span><input class="in" name="name" value="' + esc(b.name) + '" maxlength="40"></label>' +
    '<div class="cols" style="gap:10px"><label class="f"><span>Префикс номера проекта</span><input class="in mono" name="prefix" value="' + esc(b.prefix) + '" maxlength="3"></label>' +
    '<label class="f"><span>Телефон (демо)</span><input class="in" name="phone" value="' + esc(b.phone) + '"></label></div>' +
    '<label class="f"><span>Регион работы</span><input class="in" name="city" value="' + esc(b.city) + '"></label>' +
    '<label class="f"><span>Одна строка о бригаде</span><input class="in" name="tagline" value="' + esc(b.tagline) + '" maxlength="80"></label>' +
    '<div class="f"><span class="small muted">Цвет бренда</span><div class="row" style="margin-top:6px">' + SWATCHES.map(function (c) { return '<button type="button" class="sw" data-c="' + c + '" aria-label="Цвет ' + c + '" aria-pressed="' + (c.toLowerCase() === b.color.toLowerCase()) + '" style="--c:' + c + '"></button>'; }).join('') + '<label class="sw sw-pick" title="Свой цвет"><input type="color" name="color" value="' + esc(b.color) + '" aria-label="Свой цвет"></label></div></div>' +
    '<div class="f"><span class="small muted">Шрифт заголовков</span><div class="row" style="margin-top:6px">' + FONTS.map(function (f) { return '<button type="button" class="chip" data-font="' + f[0] + '" aria-pressed="' + (b.font === f[0]) + '" style="font-family:' + f[0] + '">' + f[1] + '</button>'; }).join('') + '</div></div>' +
    '<div class="f"><span class="small muted">Знак</span><div class="row" style="margin-top:6px">' + [['house', 'Дом'], ['circle', 'Круг'], ['shield', 'Щит'], ['square', 'Квадрат']].map(function (s) { return '<button type="button" class="chip" data-shape="' + s[0] + '" aria-pressed="' + (!b.logoUpload && b.shape === s[0]) + '">' + s[1] + '</button>'; }).join('') +
    '<label class="chip" style="cursor:pointer">Загрузить свой<input type="file" accept="image/svg+xml,image/png,image/jpeg" id="logoF" hidden></label></div></div>' +
    '<label class="chk"><input type="checkbox" name="powered"' + (b.powered ? ' checked' : '') + '> Показывать в подвале сайта «Работает на Отвес»</label>' +
    '<p class="note" style="margin-top:10px">Всё хранится только в памяти страницы. После перезагрузки вернётся демо-бригада.</p>' +
    '</form>' +
    '<div class="stack" id="bprev"></div></div>';
  var f = $('#bf', root);
  var upd = function () { applyBrand(); paintPrev(); $$('[data-pre]', root).forEach(function (x) { x.setAttribute('aria-pressed', PRESETS[+x.dataset.pre].name === S.brand.name); }); };
  f.addEventListener('input', function (e) {
    var t = e.target; if (!t.name) return;
    if (t.name === 'prefix') { t.value = t.value.toUpperCase().replace(/[^A-ZА-ЯЁ0-9]/g, '').slice(0, 3); S.brand.prefix = t.value || 'ПР'; }
    else if (t.name === 'powered') S.brand.powered = t.checked;
    else S.brand[t.name] = t.value;
    if (t.name === 'color') $$('.sw[data-c]', root).forEach(function (x) { x.setAttribute('aria-pressed', 'false'); });
    upd();
  });
  on(root, '[data-pre]', 'click', function (e, t) { var p = PRESETS[+t.dataset.pre]; Object.assign(S.brand, clone(p), { logoUpload: null }); go('brand', true); applyBrand(); toast('Бренд «' + esc(p.name) + '»: всё перекрашено и переименовано, номера проектов теперь ' + esc(p.prefix) + '-27-…'); });
  on(root, '[data-c]', 'click', function (e, t) { S.brand.color = t.dataset.c; f.color.value = t.dataset.c; $$('.sw[data-c]', root).forEach(function (x) { x.setAttribute('aria-pressed', x === t); }); upd(); });
  on(root, '[data-font]', 'click', function (e, t) { S.brand.font = t.dataset.font; $$('[data-font]', root).forEach(function (x) { x.setAttribute('aria-pressed', x === t); }); upd(); });
  on(root, '[data-shape]', 'click', function (e, t) { S.brand.shape = t.dataset.shape; S.brand.logoUpload = null; $$('[data-shape]', root).forEach(function (x) { x.setAttribute('aria-pressed', x === t); }); upd(); });
  $('#logoF', root).addEventListener('change', function (e) {
    var file = e.target.files[0]; if (!file) return; if (file.size > 600000) { toast('Логотип больше 600 КБ. Возьмите файл поменьше.'); return; }
    var fr = new FileReader(); fr.onload = function () { S.brand.logoUpload = fr.result; $$('[data-shape]', root).forEach(function (x) { x.setAttribute('aria-pressed', 'false'); }); upd(); }; fr.readAsDataURL(file);
  });
  function paintPrev() {
    var b = S.brand, p = P(14), m = modelOf(p.snap), lg = logoSVG(b, 44), pv = $('#bprev', root);
    pv.innerHTML =
      '<div class="card"><div class="row sb"><h2 style="margin:0">Где меняется бренд</h2><span class="mk real">работает в прототипе</span></div><p class="muted small" style="margin-top:4px">Нажмите на карточку, чтобы открыть экран целиком.</p></div>' +
      '<div class="bp-grid">' +
      /* сайт */
      '<button class="bp" data-go="site"><span class="bp-h">Сайт бригады</span><div class="bp-site"><div class="bs-top"><span class="lgx">' + lg + '</span><b>' + esc(b.name) + '</b><span class="bs-nav">Проекты · Подбор · Участок</span></div><div class="bs-hero"><div><div class="bs-t">' + esc(b.tagline) + '</div><span class="bs-cta">Подобрать дом</span></div><div class="bs-plan">' + planSvg(CATBY.lipa.m, { mini: true, furn: true }) + '</div></div></div></button>' +
      /* ЭП */
      '<button class="bp" data-go="arch"><span class="bp-h">Эскизный проект, штамп листа</span>' + stampSvg(p) + '</button>' +
      /* акт */
      '<button class="bp" data-go="siteplan"><span class="bp-h">Акт определения пятна застройки</span><div class="bp-act"><div class="ba-h"><span class="lgx">' + lg + '</span><div><b>Акт определения пятна застройки</b><small>№ ' + esc(code(P(12))) + '-А1 · ' + ru(TODAY) + '</small></div></div><div class="ba-l"></div><div class="ba-l s"></div><div class="ba-l"></div><div class="ba-f"><span>' + esc(b.name.toUpperCase()) + '</span><span>лист 1</span></div></div></button>' +
      /* клиент */
      '<button class="bp" data-go="client"><span class="bp-h">Страница клиента</span><div class="bp-cli"><div class="bc-top"><span class="lgx">' + lg + '</span><b>' + esc(b.name) + '</b></div><div class="bc-c"><small class="mono">' + esc(code(p)) + '</small><b>Эскизный проект · версия 3</b><span class="bc-btn">Согласовать</span><span class="bc-btn gh">Есть замечания</span></div></div></button>' +
      '</div>' +
      '<div class="card"><h2>Знак и цвета</h2><div class="row" style="gap:14px;align-items:center"><span style="width:84px;height:84px;display:block;border-radius:16px;overflow:hidden;border:1px solid var(--line)">' + logoSVG(b, 84) + '</span><div class="row">' + [['Основной', b.color], ['Светлый', mix(b.color, '#fff', .88)], ['Тёмный', mix(b.color, '#000', .28)]].map(function (c) { return '<span class="cs"><i style="background:' + c[1] + '"></i>' + c[0] + '<br><span class="mono small">' + c[1].toUpperCase() + '</span></span>'; }).join('') + '</div></div>' +
      '<p class="small muted" style="margin-top:10px">Номера проектов: <b class="mono">' + esc(b.prefix) + '-27-014</b> · файлы: <span class="mono">' + esc(fileName(p, 'ЭП', 3, '2026-11-26')) + '</span></p></div>';
  }
  on(root, '[data-go]', 'click', function (e, t) { go(t.dataset.go); });
  paintPrev();
};
/* превью штампа ЭП — те же поля, что рисует движок эскизного проекта в рамке каждого листа */
function stampSvg(p) {
  var b = S.brand, m = modelOf(p.snap), nm = b.name.toUpperCase();
  return '<svg viewBox="0 0 185 55" class="bp-stamp" role="img" aria-label="Штамп листа ЭП" font-family="Arial, sans-serif"><rect x=".3" y=".3" width="184.4" height="54.4" fill="#fff" stroke="#000" stroke-width=".6"/>' +
    [10, 25, 40].map(function (y) { return '<line x1="65.5" y1="' + y + '" x2="185" y2="' + y + '" stroke="#000" stroke-width=".5"/>'; }).join('') +
    '<line x1="65.5" y1="0" x2="65.5" y2="55" stroke="#000" stroke-width=".5"/><line x1="135" y1="25" x2="135" y2="55" stroke="#000" stroke-width=".5"/>' +
    '<text x="2" y="9" font-size="3">Выполнил:</text><text x="2" y="15" font-size="3.4" font-weight="700">' + esc(b.name.slice(0, 22)) + '</text><text x="2" y="23" font-size="2.6" fill="#444">Архитектор · подпись</text>' +
    '<text x="125" y="7" font-size="4" text-anchor="middle">' + esc(catTitle(CATBY[p.cat])) + ' · ' + fx(m.areas.total, 1) + ' м²</text>' +
    '<text x="125" y="19" font-size="2.6" text-anchor="middle" fill="#444">Код ' + esc(code(p)) + ' · ' + ru(TODAY) + '</text>' +
    '<text x="100" y="35" font-size="3.4" text-anchor="middle">Индивидуальный дом</text><text x="100" y="48" font-size="3.2" text-anchor="middle">План с мебелью</text>' +
    '<text x="142" y="29" font-size="2.4" text-anchor="middle">Стадия</text><text x="142" y="37" font-size="3.4" text-anchor="middle">ЭП</text>' +
    '<image href="data:image/svg+xml;charset=utf-8,' + encodeURIComponent(logoSVG(b, 64)) + '" x="136" y="40.6" width="14" height="14"/>' +
    '<text x="151" y="49" font-size="' + (nm.length > 12 ? 2.9 : 3.7) + '">' + esc(nm.length > 16 ? nm.slice(0, 15) + '…' : nm) + '</text><text x="153" y="53.4" font-size="2">' + esc(b.phone) + '</text></svg>';
}
