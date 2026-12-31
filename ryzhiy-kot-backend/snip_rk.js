const RK_EASE = 'cubic-bezier(0.22, 0.61, 0.36, 1)';
function rkReduce() { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } }
// Сколько места сверху занимает закреплённая шапка. В Telegram она не закреплена.
function rkTop() { return document.documentElement.classList.contains('rk-tg') ? 16 : 88; }
// Плавное появление блоков при прокрутке.
// Прячем только то, что ниже первого экрана, — без мигания уже видимого. Начинаем чуть раньше, чем блок войдёт в экран.
// Всё, что уже выше экрана (быстрая прокрутка, переход по ссылке), показываем сразу. Слушателя прокрутки нет: следит только браузер.
// Если наблюдатель не сработал, через 2,5 с показываем всё.
function rkReveal(root) {
  const none = function () {};
  if (!root || rkReduce() || !window.IntersectionObserver || !Element.prototype.animate) return none;
  const vh = window.innerHeight || document.documentElement.clientHeight;
  const pending = new Set(), below = [];
  root.querySelectorAll('[data-reveal]').forEach(function (el) { if (el.getBoundingClientRect().top >= vh) below.push(el); });
  if (!below.length) return none;
  below.forEach(function (el) { el.style.opacity = '0'; pending.add(el); });
  const show = function (el) { pending.delete(el); el.style.opacity = ''; };
  let queue = [], qT = 0, alive = false;
  const flush = function () {
    qT = 0;
    const list = queue; queue = [];
    list.sort(function (a, b) { return (a.t - b.t) || (a.l - b.l); });
    let n = 0;
    list.forEach(function (x) {
      if (!pending.has(x.el)) return;
      show(x.el);
      if (x.b < 0) return;
      try {
        x.el.animate([{ opacity: 0, transform: 'translate3d(0,14px,0)' }, { opacity: 1, transform: 'translate3d(0,0,0)' }],
          { duration: 420, delay: Math.min(n++ * 50, 200), easing: RK_EASE, fill: 'backwards' });
      } catch (e) {}
    });
  };
  const io = new IntersectionObserver(function (entries) {
    alive = true;
    entries.forEach(function (en) {
      if (!en.isIntersecting || !pending.has(en.target)) return;
      const r = en.boundingClientRect;
      io.unobserve(en.target); queue.push({ el: en.target, t: r.top, l: r.left, b: r.bottom });
    });
    if (queue.length && !qT) qT = requestAnimationFrame(flush);
  }, { rootMargin: '100000px 0px 8% 0px' });
  pending.forEach(function (el) { io.observe(el); });
  const safety = setTimeout(function () { if (!alive) { io.disconnect(); Array.from(pending).forEach(show); } }, 2500);
  return function () {
    io.disconnect(); clearTimeout(safety);
    if (qT) cancelAnimationFrame(qT);
    Array.from(pending).forEach(show);
  };
}
// Меню на телефоне. Шапка стоит на месте, список выезжает из-под неё поверх страницы. Состояние — класс на шапке:
// страницу не перерисовываем, поэтому отклик мгновенный. Закрывается по фону, по ссылке, по Esc и при прокрутке.
function rkMenu() {
  let open = false, y0 = 0;
  const onScroll = function () { if (Math.abs(window.pageYOffset - y0) > 48) set(false); };
  const set = function (v, focus) {
    const head = document.querySelector('.rk-head'), btn = head && head.querySelector('.rk-burger');
    if (!head || v === open || (v && !btn)) return;
    open = v; head.classList.toggle('rk-open', v);
    if (btn) { btn.setAttribute('aria-expanded', v ? 'true' : 'false'); btn.setAttribute('aria-label', v ? 'Закрыть меню' : 'Открыть меню'); }
    if (v) { y0 = window.pageYOffset; window.addEventListener('scroll', onScroll, { passive: true }); }
    else { window.removeEventListener('scroll', onScroll); if (focus && btn) btn.focus(); }
  };
  return { toggle: function () { set(!open); }, close: function (focus) { set(false, focus === true); }, isOpen: function () { return open; } };
}
// Плавная смена высоты блока, который раскрывают или сворачивают. Повторное нажатие продолжает с текущей высоты.
// done(free): если содержимое убирает React, высоту отпускаем (free) только после этого, иначе мелькнёт кадр полной высоты.
function rkHeight(el, from, to, done) {
  let a = null;
  const free = function () { if (el._rkH === a) { el._rkH = null; el.style.overflow = ''; } if (a) a.cancel(); };
  const end = function () { if (done && done.length) { done(free); return; } if (done) done(); free(); };
  if (rkReduce() || !el.animate || Math.abs(from - to) < 2) { end(); return; }
  el.style.overflow = 'hidden';
  a = el.animate([{ height: from + 'px' }, { height: to + 'px' }], { duration: Math.round(Math.min(340, 200 + Math.abs(from - to) * 0.35)), easing: RK_EASE, fill: 'forwards' });
  el._rkH = a;
  a.onfinish = function () { if (el._rkH === a) end(); };
}
function rkStop(el) { const h = el.getBoundingClientRect().height, a = el._rkH; el._rkH = null; if (a) a.cancel(); return h; }
