/* Рыжий кот · DGC Interactive. Загрузчик страницы для Тильды: в блоке лежит текст для поиска и строка
   <script src=".../tilda/rk.js" data-p="home"></script>, а сама страница берётся из tilda/<data-p>.txt.
   Правки на сайте = новая сборка и push, код в Тильде менять не нужно. */
(function () {
  var d = document, me = d.currentScript, root = d.documentElement;
  var base = me.src.replace(/rk\.js.*$/, ''), page = me.getAttribute('data-p');
  root.classList.add('rk-js');
  // Telegram сам ставит на страницу TelegramWebviewProxy (айфон с версии 10.15, Android). Там шапка не закреплена, см. snip_head.css
  if (window.TelegramWebviewProxy || /Telegram/i.test(navigator.userAgent)) root.classList.add('rk-tg');

  // Масштаб страницы закреплён: без увеличения щипком, двойным нажатием и при нажатии на поле (31.12.2026)
  (function () {
    var vp = d.querySelector('meta[name=viewport]') || d.head.appendChild(d.createElement('meta'));
    vp.name = 'viewport'; vp.content = 'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no';
    var st = d.createElement('style'); st.textContent = 'html,body{touch-action:pan-x pan-y;background:#FBF1E1}html{-webkit-text-size-adjust:100%;text-size-adjust:100%}' +
      '.t-tildalabel,#tildacopy{display:none!important}';   // надпись Тильды выключена в тарифе, но один из её серверов ещё отдаёт старую копию двух страниц
    d.head.appendChild(st);
    var no = function (e) { e.preventDefault(); };
    ['gesturestart', 'gesturechange', 'gestureend'].forEach(function (n) { d.addEventListener(n, no, { passive: false }); });   // Safari на айфоне и айпаде
    // touchmove с запретом сюда не ставить: прокрутка начинает ждать скрипт и дёргается во встроенных браузерах
    if (!d.querySelector('meta[name=theme-color]')) { var tc = d.createElement('meta'); tc.name = 'theme-color'; tc.content = '#FBF1E1'; d.head.appendChild(tc); }   // цвет панелей Telegram и браузера
  })();

  // Размеры страницы зависят только от ширины экрана (--rkw, --rkh вместо vw и vh). Telegram на айфоне при прокрутке каждый кадр
  // меняет высоту окна, и с vw страница каждый кадр пересчитывалась целиком — отсюда рывки (31.12.2026).
  (function () {
    var w = 0, h = 0, fit = function () {
      var W = window.innerWidth, H = window.innerHeight, c = root.clientWidth; if (c && Math.abs(W - c) > 40) W = c;
      if (W === w && Math.abs(H - h) < 200) return;
      w = W; h = H; root.style.setProperty('--rkw', W / 100 + 'px'); root.style.setProperty('--rkh', H / 100 + 'px');
    };
    fit(); window.addEventListener('resize', fit);
  })();

  // Плавный переход по ссылкам внутри страницы для старых айфонов (до iOS 15.4 браузер прыгает сразу)
  if (!('scrollBehavior' in root.style) && !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) {
    var glide = 0;
    ['touchstart', 'wheel'].forEach(function (n) { window.addEventListener(n, function () { glide++; }, { passive: true }); });
    d.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#"]'), id = a && a.getAttribute('href').slice(1), el = id && d.getElementById(id);
      if (!el || e.defaultPrevented) return;
      e.preventDefault(); try { history.pushState(null, '', '#' + id); } catch (x) {}
      var my = ++glide, y0 = window.pageYOffset, t0 = 0, y1 = id === 'top' ? 0 : Math.max(0, Math.min(root.scrollHeight - window.innerHeight, y0 + el.getBoundingClientRect().top - (root.classList.contains('rk-tg') ? 16 : 88))), dur = Math.min(800, 320 + Math.abs(y1 - y0) * 0.1);
      requestAnimationFrame(function step(t) {
        if (my !== glide) return; if (!t0) t0 = t;
        var k = Math.min(1, (t - t0) / dur), q = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
        window.scrollTo(0, y0 + (y1 - y0) * q); if (k < 1) requestAnimationFrame(step);
      });
    });
  }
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
  }).then(function () { window.dispatchEvent(new Event('resize')); }).catch(fail);
})();
