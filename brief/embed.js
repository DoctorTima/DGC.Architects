/* DGC.Architects — опросный лист на странице Тильды.
   В блоке T123: <script src="https://doctortima.github.io/DGC.Architects/brief/embed.js" data-brief="evgeny"></script>
   На той же странице должен стоять обычный блок Тильды с формой: имя и большое текстовое поле, приём данных включён.
   Скрипт прячет форму, показывает анкету и по кнопке «Отправить» отправляет ответы через эту форму:
   они приходят в «Заявки» и во все подключённые к форме сервисы (Telegram, почта).
   Уровень кода: Safari 14. */
(function () {
  'use strict';
  var me = document.currentScript;
  var base = me.src.replace(/embed\.js.*$/, '');
  var name = me.getAttribute('data-brief');
  var d = new Date();
  var v = '?t=' + d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate() + '-' + d.getHours();

  function css(href) {
    var l = document.createElement('link');
    l.rel = 'stylesheet';
    l.href = href;
    document.head.appendChild(l);
  }
  function js(src, next) {
    var s = document.createElement('script');
    s.src = src;
    s.onload = next;
    s.onerror = function () { app.innerHTML = '<div class="wrap nojs"><h1>Опросный лист</h1><p>Не получилось загрузить вопросы. Проверьте интернет и обновите страницу.</p></div>'; };
    document.head.appendChild(s);
  }

  css(base + '../css/fonts.css');
  css(base + 'brief.css' + v);
  // форма остаётся в странице, но её не видно; остальное содержимое Тильды тоже прячем
  var st = document.createElement('style');
  st.textContent = '#allrecords{position:absolute!important;left:-9999px!important;top:0!important;width:640px!important;height:1px!important;overflow:hidden!important;opacity:0!important}' +
    '#app .btn,#app button{box-sizing:border-box}';
  document.head.appendChild(st);

  var app = document.createElement('div');
  app.id = 'app';
  app.innerHTML = '<div class="wrap nojs"><p class="mono">DGC.Architects</p><p>Страница загружается…</p></div>';

  function form() { return document.querySelector('#allrecords form.js-form-proccess'); }

  window.DGC_BRIEF_SEND = function (p, done) {
    var f = form();
    var btn = f && f.querySelector('.t-submit, button[type="submit"]');
    var area = f && f.querySelector('textarea');
    if (!f || !btn || !area) { done(false); return; }
    var finished = false;
    function end(ok) {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      f.removeEventListener('tildaform:aftersuccess', yes);
      f.removeEventListener('tildaform:aftererror', no);
      done(ok);
    }
    function yes() { end(true); }
    function no() { end(false); }
    f.addEventListener('tildaform:aftersuccess', yes);
    f.addEventListener('tildaform:aftererror', no);
    var timer = setTimeout(no, 25000);

    // одна тема — одно поле заявки: так ответы легче читать
    var old = f.querySelectorAll('.dgc-extra');
    for (var i = 0; i < old.length; i++) old[i].parentNode.removeChild(old[i]);
    var who = f.querySelector('input[type="text"]');
    if (who) who.value = p.title.replace(/[^А-Яа-яЁёA-Za-z ]/g, ''); // поле «Имя» в Тильде принимает только буквы
    area.value = p.summary;
    // имена полей только латиницей: поля с русскими именами Тильда молча отбрасывает
    p.sections.forEach(function (s) {
      var h = document.createElement('input');
      h.type = 'hidden';
      h.className = 'dgc-extra';
      h.name = 'Blok_' + parseInt(s.name, 10);
      h.value = s.name.toUpperCase() + '\n\n' + s.text;
      f.appendChild(h);
    });
    btn.click();
  };

  function start() {
    document.body.insertBefore(app, document.body.firstChild);
    js(base + name + '/questions.js' + v, function () { js(base + 'brief.js' + v, function () {}); });
  }
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
