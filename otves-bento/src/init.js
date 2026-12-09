/* ================= запуск ================= */
function startApp() {
  if (!window.OTGen || !window.OTPlan2D || !window.SPCore || !window.OTSketch) { $('#main').innerHTML = '<div class="empty">Не загрузились файлы движка (engine/*.js). Обновите страницу.</div>'; return; }
  seed(); applyBrand();
  $('#tbPlat').innerHTML = otvesMark(20, '#6F7682');
  $('#tbGuide').innerHTML = ico('play', 20);
  $('#tbReset').innerHTML = ico('reset', 20);
  $('#tbCmd').insertAdjacentHTML('afterbegin', ico('search', 18));
  $('#tbCmd').addEventListener('click', openCmd);
  document.addEventListener('click', function (e) { var b = e.target.closest('[data-r]'); if (b && !e.target.closest('main')) go(b.dataset.r); var c = e.target.closest('[data-cmd]'); if (c) openCmd(); });
  document.addEventListener('keydown', function (e) { if ((e.metaKey || e.ctrlKey) && (e.key === 'k' || e.key === 'K' || e.key === 'л' || e.key === 'Л')) { e.preventDefault(); openCmd(); } else if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || '') && !$('.modal,.cmd-w')) { e.preventDefault(); openCmd(); } });
  $('#tbReset').addEventListener('click', function () { S.brand = Object.assign({ logoUpload: null, powered: true }, PRESETS[0]); S.site = { last: null, cfg: {} }; S.arch = null; S.seq = 17; S.notes = []; S.ai = null; S.t0 = null; MEMO.clear(); seed(); applyBrand(); go(S.role); toast('Демо-данные восстановлены.'); });
  $('#tbGuide').addEventListener('click', guide);
  window.addEventListener('hashchange', function () { var h = location.hash.slice(1); if (h && h !== S.role && VIEWS[h]) go(h); });
  go(VIEWS[location.hash.slice(1)] ? location.hash.slice(1) : 'home');
}
function guide() {
  var steps = [
    ['brand', 'Бренд', 'Переключите бригаду или впишите своё название и цвет. Перекрасятся сайт, ЭП, акт, страница клиента и номера проектов.'],
    ['site', 'Сайт бригады', 'Пройдите подбор по вопросам, покрутите дом в 3D, поставьте его на участок и оставьте заявку.'],
    ['funnel', 'Проекты', 'Заявка уже в первой колонке: с домом, участком и меткой источника. Откройте карточку: 9 блоков и история.'],
    ['arch', 'Архитектор', 'Проект 014: клиент просил «увеличить террасу, панорамные окна». Примените правку, соберите ЭП и выпустите версию 4.'],
    ['client', 'Клиент', 'Глазами клиента: версия 4 и строка «что изменилось». Нажмите «Согласовать», проект перейдёт на этап «Договор».'],
    ['manager', 'Менеджер', 'КП и договор заполняются из модели дома. Смету считает формула, а не ИИ.'],
    ['kr', 'Конструктор', 'Пролёты, кровля, стены и замечания самопроверки берутся из модели. Примите конструктив проекта 012.'],
    ['supply', 'Снабжение', 'Ведомость материалов и окон из модели, заявки поставщикам, разбор прайса.'],
    ['foreman', 'Прораб', 'Этап «Кровля»: чек-лист, 2 фото и акт. Без них этап не закрыть.'],
    ['siteplan', 'Привязка', 'Впишите три размера, и дом встанет на схему. Положите акт в документы проекта.'],
    ['boss', 'Руководитель', 'Воронка, деньги, сроки и проблемные объекты собираются из карточек.']
  ];
  modal('<h2 style="margin:0 90px 6px 0">Демо-сценарий на 10 минут</h2><p class="small" style="margin-bottom:6px">Всё под рукой: с главной любой раздел за одно нажатие, а кнопка «Найти или сделать» (⌘K) открывает дела, проекты и действия.</p><p class="muted" style="margin-bottom:14px">Одна вымышленная бригада и 6 проектов на разных этапах. Всё, что вы нажимаете, хранится только в памяти страницы.</p><ol class="guide">' + steps.map(function (s) { return '<li><span><b>' + s[1] + '.</b> ' + s[2] + '</span><button class="btn gh sm" data-x data-g="' + s[0] + '">Открыть</button></li>'; }).join('') + '</ol>', function (box) { on(box, '[data-g]', 'click', function (e, t) { go(t.dataset.g); }); });
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', startApp); else startApp();
