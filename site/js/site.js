// DGC.Architects: шапка, первый экран, сцены, галереи. Уровень Safari 14, без библиотек
(function () {
  var D = document, H = D.documentElement, $ = function (s, r) { return (r || D).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || D).querySelectorAll(s)); };
  var STILL = matchMedia('(prefers-reduced-motion: reduce)').matches, TG = H.classList.contains('in-tg'), phone = function () { return innerWidth <= 860; }, IO = 'IntersectionObserver' in window;
  var ease = function (t) { return 1 - Math.pow(1 - t, 3); }, cl = function (v, a, b) { return Math.max(a, Math.min(b, v)); };

  // масштаб страницы выключен: у макета и у крупного кадра свой
  ['gesturestart', 'gesturechange'].forEach(function (k) { D.addEventListener(k, function (e) { e.preventDefault(); }, { passive: false }); });
  D.addEventListener('touchmove', function (e) { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });

  // ---------- знак: девять полос перестраиваются под раздел
  var B = [[0, 4], [6, 18], [19, 26], [28, 31], [33, 39], [41, 43], [45, 53], [54, 65], [71, 78]];
  var run = function (w, g) { var x = 0; return w.map(function (q) { var r = [x, x + q]; x += q + g; return r; }); };
  var L = { p: run([6, 6, 6, 6, 6, 6, 6, 6, 6], 3), s: [[0, 9], [11.5, 20.5], [23, 32], [34.5, 43.5], [46, 55], [57.5, 66.5], [69, 78], [78, 78], [78, 78]], c: run([1.5, 2.5, 3.5, 4.5, 5.5, 6.5, 7.5, 8.5, 9.5], 3.55), j: [[0, 11], [12, 18], [22, 24], [26, 37], [39, 44], [46, 54], [56, 60], [63, 70], [75, 78]], t: [[0, 11], [15, 15], [16.75, 27.75], [31, 31], [33.5, 44.5], [48, 48], [50.25, 61.25], [65, 65], [67, 78]] };
  var bars = $$('.hd .mk i'), set = function (l) { bars.forEach(function (b, i) { b.style.left = (l[i][0] / .78) + '%'; b.style.width = ((l[i][1] - l[i][0]) / .78) + '%'; }); }; set(B);
  $$('.nv a').forEach(function (a) { var on = function () { set(L[a.dataset.l] || B); }, off = function () { set(B); }; a.addEventListener('mouseenter', on); a.addEventListener('mouseleave', off); a.addEventListener('focus', on); a.addEventListener('blur', off); });

  // ---------- меню телефона
  var mb = $('.mb'), mn = $('#mn'), menu = function (o) { H.classList.toggle('mo', o); mb.setAttribute('aria-expanded', o); mb.setAttribute('aria-label', o ? mb.dataset.c : mb.dataset.o); mn.setAttribute('aria-hidden', !o); };
  mb.addEventListener('click', function () { menu(!H.classList.contains('mo')); });
  $$('a', mn).forEach(function (a) { a.addEventListener('click', function () { menu(false); }); });
  D.addEventListener('keydown', function (e) { if (e.key === 'Escape' && H.classList.contains('mo')) { menu(false); mb.focus(); } });

  // ---------- одна очередь прокрутки
  var jobs = [], tick = 0, flow = function () { tick = 0; for (var i = 0; i < jobs.length; i++) jobs[i](); }, ask = function () { if (!tick) tick = requestAnimationFrame(flow); };
  addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask);

  // шапка возвращается, когда листают вверх
  var hd = $('.hd'), last = 0, up = 0; if (!TG) jobs.push(function () { var y = scrollY; if (H.classList.contains('mo')) return; up = y < last ? up + last - y : 0; if (y < 300) hd.classList.remove('fx'); else if (y > last + 2) hd.classList.remove('fx'); else if (up > 24 && y > 640) hd.classList.add('fx'); last = y; });

  // ---------- имя поднимается из-за крыши
  var see = [];
  $$('[data-rise]').forEach(function (b) { var box = b.closest('.pic,.fp'); see.push({ box: box, el: $$('[data-rise]', box) , v: -1 }); });
  see = see.filter(function (s, i) { return see.findIndex(function (q) { return q.box === s.box; }) === i; });
  if (!STILL) jobs.push(function () { var h = innerHeight; see.forEach(function (s) { var r = s.box.getBoundingClientRect(); if (r.bottom < -60 || r.top > h + 60) return; var first = s.box.hasAttribute('data-first'), t = first ? 1 : s.box.classList.contains('fp') ? cl((h - r.top - r.height * .3) / (r.height * .6), 0, 1) : cl((h * .86 - (r.top + r.height * .3)) / (h * .5), 0, 1), v = (1 - ease(t)) * 96; if (Math.abs(v - s.v) < .1) return; s.v = v; s.el.forEach(function (e) { e.style.setProperty('--ny', v.toFixed(2) + '%'); }); }); });

  // ---------- первый экран
  var hero = $('.hero');
  if (hero) (function () {
    var W = [4, 12, 7, 3, 6, 2, 8, 11, 7], G = [2, 1, 2, 2, 2, 2, 1, 6], st = $('.st', hero), A = $$('.rw>a', hero), I = $$('.rw>i', hero), N = $$('.hn b', hero), now = $('.now', hero), at = 0, z = -1, tm = 0, vis = 1, hand = 0, root = hero;
    var lay = function () { var p = phone(), o = z < 0 ? 0 : p ? 58 : 60, m = z < 0 ? 1 : p ? .5 : .55; A.forEach(function (a, i) { a.style.flexGrow = z === i ? o : W[i] * m; a.classList.toggle('on', z === i); }); I.forEach(function (g, i) { g.style.flexGrow = G[i] * (z < 0 ? 1 : .55); }); N.forEach(function (n, i) { n.classList.toggle('on', z === i); });
      var a = A[z]; st.style.setProperty('--sc', a ? a.dataset.c : ''); root.style.setProperty('--hc', a && a.dataset.d ? '#F3F0EA' : ''); hd.style.setProperty('--hc', a && a.dataset.d ? '#F3F0EA' : ''); if (a) now.innerHTML = '<b>' + a.dataset.n + '</b> <span>' + a.dataset.t + '</span>'; };
    var pick = function (i, h) { if (h) { hand = 1; clearTimeout(tm); } if (z === i) return; at = Date.now(); z = i; lay(); };
    lay(); if (STILL) pick(0); else { var step = function () { if (vis && !hand && !D.hidden) pick(z < 0 ? 0 : (z + 1) % 9); if (!hand) tm = setTimeout(step, 4800); }; tm = setTimeout(step, 1100); }
    if (IO) new IntersectionObserver(function (e) { vis = e[0].isIntersecting; }, { threshold: .3 }).observe(st);
    A.forEach(function (a, i) { a.addEventListener('mouseenter', function () { if (!matchMedia('(hover:none)').matches) pick(i, 1); }); a.addEventListener('focus', function () { pick(i, 1); });
      a.addEventListener('click', function (e) { if (z !== i || Date.now() - at < 500) { e.preventDefault(); pick(i, 1); } }); });
    // на телефоне ведут пальцем по домам
    st.addEventListener('touchmove', function (e) { var p = e.touches[0], el = D.elementFromPoint(p.clientX, p.clientY), a = el && el.closest && el.closest('.rw>a'); if (a) pick(A.indexOf(a), 1); }, { passive: true });
    addEventListener('resize', lay);
  })();

  // ---------- что вы получаете: строка разворачивается в картинку
  $$('.gt').forEach(function (g) { var b = $$('.gl>li>button', g), v = $$('.gv>div', g), m = $$('.gm', g), k = 0, an = null;
    var go = function (i, user) { var p = phone(); if (i === k && user && p) { m[i].classList.toggle('on'); b[i].setAttribute('aria-pressed', m[i].classList.contains('on')); return; } if (i === k) return;
      b.forEach(function (x, j) { x.setAttribute('aria-pressed', j === i); }); m.forEach(function (x, j) { x.classList.toggle('on', j === i); });
      v.forEach(function (x, j) { x.classList.toggle('was', j === k); x.classList.toggle('on', j === i); }); var box = v[i].parentNode.getBoundingClientRect(), r = b[i].getBoundingClientRect(), t = cl((r.top - box.top) / box.height * 100, 0, 92), h = cl(100 - (r.bottom - box.top) / box.height * 100, 0, 100 - t - 4);
      if (an) an.cancel(); if (!p && !STILL && v[i].animate) an = v[i].animate([{ clipPath: 'inset(' + t + '% 0 ' + h + '% 0)', transform: 'scale(1.03)' }, { clipPath: 'inset(0% 0 0% 0)', transform: 'none' }], { duration: 850, easing: 'cubic-bezier(.22,.8,.2,1)' }); k = i;
      if (p && user) setTimeout(function () { var y = b[i].getBoundingClientRect().top; if (y < 70 || y > innerHeight * .5) scrollTo({ top: scrollY + y - 76, behavior: STILL ? 'auto' : 'smooth' }); }, 360); };
    b.forEach(function (x, i) { x.addEventListener('click', function () { go(i, 1); }); x.addEventListener('mouseenter', function () { if (!phone() && !matchMedia('(hover:none)').matches) go(i); }); }); });

  // ---------- коллаж
  $$('.kw').forEach(function (w) { var im = $$('.kl img[data-i]', w), b = $$('.kn button', w), on = function (k) { im.forEach(function (x) { x.style.opacity = k < 0 || +x.dataset.i === k ? 1 : .14; }); b.forEach(function (x, i) { x.setAttribute('aria-pressed', i === k); }); }; b.forEach(function (x, i) { x.addEventListener('click', function () { on(x.getAttribute('aria-pressed') === 'true' && matchMedia('(hover:none)').matches ? -1 : i); }); x.addEventListener('mouseenter', function () { on(i); }); }); im.forEach(function (x) { x.addEventListener('mouseenter', function () { on(+x.dataset.i); }); }); w.addEventListener('mouseleave', function () { on(-1); }); });

  // ---------- цена
  var calc = $('#calc');
  if (calc) (function () { var T = JSON.parse($('#calc-t').textContent), t = calc.dataset.t, v = 1, m = +$('.ru input', calc).value, r = $('.ru input', calc), out = $('.sum span', calc), cur = 0, raf = 0, NB = '\u00a0', fmt = function (n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, T.sep); }, bs = $$('.stp button', calc), ty = $$('.sw button', calc), stp = $('.stp', calc);
    var show = function (n) { cur = n; out.textContent = T.pre + fmt(n) + T.post; };
    var upd = function (soft) { var rate = t === 'int' ? 3000 : (v + 1) * 1000, sum = m * rate, x = (m - 20) / 4.8; $('.ru .cut', calc).style.clipPath = 'inset(0 ' + (100 - x).toFixed(2) + '% 0 0)'; $('.ru u', calc).style.left = x.toFixed(2) + '%'; $('.cf>p', calc).textContent = T.line.replace('{m}', m).replace('{r}', fmt(rate)) + ' ' + (t === 'int' ? T.int : T.dom[v]);
      ty.forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.t === t); }); if (stp) stp.classList.toggle('on', t === 'dom'); bs.forEach(function (b, i) { b.classList.toggle('in', i <= v); b.setAttribute('aria-pressed', i === v); });
      var txt = T.msg.replace('{w}', t === 'int' ? T.wi : T.wd.replace('{s}', T.st[v])).replace('{m}', m).replace('{s}', fmt(sum) + NB + '₽'); $$('[data-tg]', calc).forEach(function (a) { a.href = 'https://t.me/DGCArchitects?text=' + encodeURIComponent(txt); }); $$('[data-ml]', calc).forEach(function (a) { a.href = 'mailto:dgc.architects.official@gmail.com?subject=' + encodeURIComponent(T.sub) + '&body=' + encodeURIComponent(txt); });
      cancelAnimationFrame(raf); if (!soft || STILL) return show(sum); var a = cur, s = performance.now(), f = function (q) { var k = Math.min(1, (q - s) / 520); show(a + (sum - a) * ease(k)); if (k < 1) raf = requestAnimationFrame(f); }; raf = requestAnimationFrame(f); };
    r.addEventListener('input', function () { m = +r.value; upd(); }); ty.forEach(function (b) { b.addEventListener('click', function () { t = b.dataset.t; upd(1); }); }); bs.forEach(function (b, i) { b.addEventListener('click', function () { v = i; upd(1); }); }); upd(); })();

  // ---------- бюро
  $$('.bu').forEach(function (s) { var p = $$('.tm button', s), n = $$('.tn button', s), q = $('blockquote', s), go = function (i) { [p, n].forEach(function (l) { l.forEach(function (b, j) { b.setAttribute('aria-pressed', j === i); }); }); q.textContent = p[i].dataset.q; }; [p, n].forEach(function (l) { l.forEach(function (b, i) { b.addEventListener('click', function () { go(i); }); b.addEventListener('mouseenter', function () { if (!matchMedia('(hover:none)').matches) go(i); }); }); }); });

  // ---------- галерея: лента, которую тянут; крупный просмотр
  var drag = function (el) { var x0 = 0, s0 = 0, on = 0; el.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse' || e.button) return; on = 1; x0 = e.clientX; s0 = el.scrollLeft; }); addEventListener('pointermove', function (e) { if (!on) return; var d = e.clientX - x0; if (Math.abs(d) > 6) el.classList.add('dg'); if (el.classList.contains('dg')) el.scrollLeft = s0 - d; }); addEventListener('pointerup', function () { if (!on) return; on = 0; setTimeout(function () { el.classList.remove('dg'); }, 30); }); };
  $$('.gs,.dk').forEach(drag);
  $$('.gy').forEach(function (g) { var s = $('.gs', g), i = $('.gb i', g), b = $$('.gb button', g), f = function () { var m = s.scrollWidth - s.clientWidth; i.style.setProperty('--x', m > 0 ? (s.scrollLeft / m).toFixed(4) : 0); }; s.addEventListener('scroll', f, { passive: true }); b.forEach(function (x, k) { x.addEventListener('click', function () { s.scrollBy({ left: (k ? 1 : -1) * s.clientWidth * .7, behavior: STILL ? 'auto' : 'smooth' }); }); }); });
  var lb = $('.lb'), sh = $$('[data-big]');
  if (lb && sh.length) (function () { var im = $('img', lb), cap = $('p', lb), k = 0, back = null, z = 1, tx = 0, ty = 0, pz = null, tap = 0, x0 = null, P = new Map();
    var put = function () { var mx = innerWidth * (z - 1) / 2, my = innerHeight * (z - 1) / 2; tx = cl(tx, -mx, mx); ty = cl(ty, -my, my); im.style.transform = z > 1 ? 'translate(' + tx + 'px,' + ty + 'px) scale(' + z + ')' : ''; }, reset = function () { z = 1; tx = ty = 0; P.clear(); pz = null; put(); };
    var show = function (i) { reset(); k = (i + sh.length) % sh.length; im.src = sh[k].dataset.big; im.alt = $('img', sh[k]).alt; cap.textContent = sh[k].dataset.cap || ''; };
    var close = function () { reset(); lb.hidden = true; H.style.overflow = ''; if (back) back.focus({ preventScroll: true }); };
    sh.forEach(function (b, i) { b.addEventListener('click', function () { if (b.closest('.dg')) return; back = b; show(i); lb.hidden = false; H.style.overflow = 'hidden'; $('.x', lb).focus(); }); });
    $('.x', lb).onclick = close; $('.pv0', lb).onclick = function () { show(k - 1); }; $('.nx', lb).onclick = function () { show(k + 1); };
    D.addEventListener('keydown', function (e) { if (lb.hidden) return; if (e.key === 'Escape') close(); if (e.key === 'ArrowLeft') show(k - 1); if (e.key === 'ArrowRight') show(k + 1); });
    im.addEventListener('pointerdown', function (e) { P.set(e.pointerId, [e.clientX, e.clientY]); x0 = [e.clientX, e.clientY]; pz = null; e.preventDefault(); });
    im.addEventListener('pointermove', function (e) { var q = P.get(e.pointerId); if (!q) return; var dx = e.clientX - q[0], dy = e.clientY - q[1]; q[0] = e.clientX; q[1] = e.clientY; if (P.size === 2) { var a = Array.from(P.values()), d = Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]); if (pz) z = cl(z * d / pz, 1, 5); pz = d; x0 = null; put(); } else if (z > 1) { tx += dx; ty += dy; put(); } });
    var end = function (e) { if (!P.delete(e.pointerId)) return; pz = null; if (e.type !== 'pointerup' || !x0) return; var dx = e.clientX - x0[0], dy = e.clientY - x0[1]; x0 = null; if (z === 1 && Math.abs(dx) > 46 && Math.abs(dx) > Math.abs(dy)) return show(k + (dx < 0 ? 1 : -1)); if (Math.abs(dx) + Math.abs(dy) < 8) { var t = Date.now(); if (t - tap < 320) { tap = 0; if (z > 1) { z = 1; tx = ty = 0; } else { z = 2.6; tx = (innerWidth / 2 - e.clientX) * 1.6; ty = (innerHeight / 2 - e.clientY) * 1.6; } put(); } else tap = t; } };
    im.addEventListener('pointerup', end); im.addEventListener('pointercancel', end); })();

  // ---------- план: нажали комнату, увидели комнату
  $$('.pl').forEach(function (p) { var R = $$('rect', p), I = $$('.pv img', p), c = $('.pv p', p), F = $$('.fl', p), B2 = $$('.sg button', p), go = function (r) { R.forEach(function (x) { x.classList.toggle('on', x === r); }); I.forEach(function (x) { if (x.dataset.k === r.dataset.k) { if (!x.src) x.src = x.dataset.src; x.classList.add('on'); } else x.classList.remove('on'); }); c.textContent = r.dataset.t; };
    R.forEach(function (r) { r.addEventListener('click', function () { go(r); if (phone()) { var y = $('.pv', p).getBoundingClientRect().top; if (y < 60) scrollTo({ top: scrollY + y - 70, behavior: STILL ? 'auto' : 'smooth' }); } }); r.addEventListener('mouseenter', function () { if (!matchMedia('(hover:none)').matches) go(r); }); r.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(r); } }); });
    B2.forEach(function (b, i) { b.addEventListener('click', function () { B2.forEach(function (x, j) { x.setAttribute('aria-pressed', i === j); F[j].classList.toggle('on', i === j); }); var r = $('rect', F[i]); if (r) go(r); }); }); });

  // ---------- чертёж перетекает в комнату: тянуть картинку или точку
  $$('.mxw').forEach(function (w) { var m = $('.mx', w), l = $$('.mx>div', w), b = $$('.mt button', w), u = $('.mt', w), n = l.length - 1, x = 0, to = 0, raf = 0;
    var draw = function () { l.forEach(function (e, i) { if (i) { var v = cl(x * n - (i - 1), 0, 1); e.style.setProperty('--v', v.toFixed(4)); e.style.visibility = v > 0 ? 'visible' : 'hidden'; } }); u.style.setProperty('--x', x.toFixed(4)); var k = Math.round(x * n); b.forEach(function (e, i) { e.setAttribute('aria-pressed', i === k); }); };
    var go = function (v, ms) { cancelAnimationFrame(raf); to = v; if (STILL || !ms) { x = v; return draw(); } var a = x, s = performance.now(), f = function (q) { var k = Math.min(1, (q - s) / ms); x = a + (v - a) * (k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2); draw(); if (k < 1) raf = requestAnimationFrame(f); }; raf = requestAnimationFrame(f); };
    b.forEach(function (e, i) { e.addEventListener('click', function () { go(i / n, 500 + 700 * Math.abs(i / n - x) * n); }); });
    var p0 = null, x1 = 0; m.addEventListener('pointerdown', function (e) { p0 = e.clientX; x1 = x; cancelAnimationFrame(raf); if (m.setPointerCapture) m.setPointerCapture(e.pointerId); }); m.addEventListener('pointermove', function (e) { if (p0 === null) return; x = cl(x1 + (e.clientX - p0) / m.clientWidth / n * 1.15, 0, 1); draw(); }); var up2 = function () { if (p0 === null) return; p0 = null; var k = x * n, r = Math.round(k); if (Math.abs(k - r) < .22) go(r / n, 420); }; m.addEventListener('pointerup', up2); m.addEventListener('pointercancel', up2);
    draw(); if (IO && !STILL) { var o = new IntersectionObserver(function (e) { if (e[0].isIntersecting) { o.disconnect(); if (x === 0) go(1 / n, 2200); } }, { threshold: .55 }); o.observe(m); } });

  // ---------- макет на столе: iPhone открывает usdz сам, Android идёт в просмотрщик Google
  $$('a[data-ar]').forEach(function (a) { if (/Android/i.test(navigator.userAgent)) { a.removeAttribute('rel'); a.href = 'intent://arvr.google.com/scene-viewer/1.0?file=' + encodeURIComponent(a.dataset.ar) + '&mode=ar_preferred&resizable=true#Intent;scheme=https;package=com.google.android.googlequicksearchbox;action=android.intent.action.VIEW;S.browser_fallback_url=' + encodeURIComponent(location.href.split('#')[0]) + ';end;'; }
    else if (TG && a.dataset.s) { var n = $('.ar .ph1:not(a)'); if (n) n.textContent = a.dataset.s; } });

  flow();
})();
