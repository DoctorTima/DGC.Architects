/* Рыжий кот · DGC Interactive. Загрузчик страницы для Тильды: в блоке лежит текст для поиска и строка
   <script src=".../tilda/rk.js" data-p="home"></script>, а сама страница берётся из tilda/<data-p>.txt.
   Правки на сайте = новая сборка и push, код в Тильде менять не нужно. */
(function () {
  var d = document, me = d.currentScript, root = d.documentElement;
  var base = me.src.replace(/rk\.js.*$/, ''), page = me.getAttribute('data-p');
  root.classList.add('rk-js');

  // Масштаб страницы закреплён: без увеличения щипком, двойным нажатием и при нажатии на поле (31.12.2026)
  (function () {
    var vp = d.querySelector('meta[name=viewport]') || d.head.appendChild(d.createElement('meta'));
    vp.name = 'viewport'; vp.content = 'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no';
    var st = d.createElement('style'); st.textContent = 'html,body{touch-action:pan-x pan-y}html{-webkit-text-size-adjust:100%;text-size-adjust:100%}' +
      '.t-tildalabel,#tildacopy{display:none!important}';   // надпись Тильды выключена в тарифе, но один из её серверов ещё отдаёт старую копию двух страниц
    d.head.appendChild(st);
    var no = function (e) { e.preventDefault(); }, hard = { passive: false };
    ['gesturestart', 'gesturechange', 'gestureend'].forEach(function (n) { d.addEventListener(n, no, hard); });   // Safari на айфоне и айпаде
    d.addEventListener('touchmove', function (e) { if (e.touches.length > 1 && e.cancelable) e.preventDefault(); }, hard);
  })();
  var fail = function () { root.classList.remove('rk-js'); };       // не загрузилось — показываем обычный текст
  var timer = setTimeout(fail, 9000);
  fetch(base + page + '.txt', { cache: 'no-cache' }).then(function (r) {
    if (!r.ok) throw new Error(r.status);
    return r.text();
  }).then(function (t) {
    clearTimeout(timer); root.classList.add('rk-js');
    var doc = new DOMParser().parseFromString('<!DOCTYPE html><body>' + t, 'text/html');
    var list = [].slice.call(doc.body.children), hasLd = !!d.querySelector('script[type="application/ld+json"]');
    return list.reduce(function (chain, el) {
      return chain.then(function () {
        if (el.id === 'rk-static') return;
        if (el.tagName !== 'SCRIPT') { d.head.appendChild(d.importNode(el, true)); return; }
        if (el.type === 'application/ld+json' && hasLd && /ProfessionalService/.test(el.textContent) && !/Person"/.test(el.textContent.slice(0, 80))) return;
        return new Promise(function (ok, no) {
          var s = d.createElement('script');
          [].forEach.call(el.attributes, function (a) { s.setAttribute(a.name, a.value); });
          s.async = false;
          if (el.src) { s.onload = ok; s.onerror = no; } else s.textContent = el.textContent;
          (el.type === 'application/ld+json' ? d.head : d.body).appendChild(s);
          if (!el.src) ok();
        });
      });
    }, Promise.resolve());
  }).catch(fail);
})();
