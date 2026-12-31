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
  var hd = $('.hd'), last = 0, up = 0; if (!TG) jobs.push(function () { var y = scrollY; if (H.classList.contains('mo')) return; up = y < last ? up + last - y : 0; if (y < 300) hd.classList.remove('fx'); else if (y > last + 2) hd.classList.remove('fx'); else if (up > 24 && y > innerHeight * .9) hd.classList.add('fx'); last = y; });

  // ---------- фон страницы: цвет раздела, который стоит посередине экрана. Его же берёт строка состояния айфона
  var body = D.body, meta = $('meta[name=theme-color]'), PAPER = body.dataset.tone || '#E6DFD2', page = { bg: '', dk: body.classList.contains('nt') }, heroTop = null, inHero = false, tone = function () { var c = inHero && heroTop ? heroTop : page.bg; meta.content = c; H.style.backgroundColor = c; };
  var paint = function (bg, dk) { if (page.bg === bg && page.dk === dk) return; page = { bg: bg, dk: dk }; body.style.setProperty('--bg', bg); body.classList.toggle('nt', dk); tone(); };
  var zones = $$('[data-bg]').filter(function (z) { return !z.parentNode.closest('[data-bg]'); });
  if (IO) { var live = []; var zo = new IntersectionObserver(function (es) { es.forEach(function (e) { live = live.filter(function (z) { return z !== e.target; }); if (e.isIntersecting) live.push(e.target); }); var z = live[live.length - 1]; if (z) paint(z.dataset.bg, 'dk' in z.dataset); else paint(PAPER, false); }, { rootMargin: '-52% 0px -47% 0px' }); zones.forEach(function (z) { zo.observe(z); });
    // имя поднимается один раз, когда картинка вошла в экран
    if (!STILL) { H.classList.add('js'); var ro = new IntersectionObserver(function (es) { es.forEach(function (e) { if (!e.isIntersecting) return; ro.unobserve(e.target); (e.target.ok || Promise.resolve()).then(function () { e.target.classList.add('in'); }); }); }, { threshold: .34 }), lo = new IntersectionObserver(function (es) { es.forEach(function (e) { if (!e.isIntersecting) return; var p = e.target; lo.unobserve(p); p.ok = Promise.race([Promise.all($$('.im>img', p).map(function (m) { m.loading = 'eager'; return m.decode ? m.decode().catch(function () {}) : 0; })), new Promise(function (r) { setTimeout(r, 6000); })]).then(function () { p.classList.add('rd'); }); }); }, { rootMargin: '120% 0px 120% 0px' }); $$('.pic').forEach(function (p) { lo.observe(p); ro.observe(p); }); } }

  // ---------- первый экран: девять полос логотипа. На компьютере раскрытый проект стоит между полосами остальных, на телефоне новый открывается полосами поверх прежнего
  var hero = $('.hero');
  if (hero) (function () { var A = $$('.sl', hero), N = $$('.hn span', hero), z = -1, tm = 0, vis = true, busy = 0, DUR = 6400, port = null, G = [2, 1, 2, 2, 2, 2, 1, 6], hov = 0;
    var WB = B.map(function (b) { return b[1] - b[0]; }), sum = function (a) { return a.reduce(function (q, v) { return q + v; }, 0); };
    var poly = function (open) { var c = B.map(function (b) { return (b[0] + b[1]) / 1.56; }), e = [0]; for (var i = 0; i < 8; i++) e.push((B[i][1] + B[i + 1][0]) / 1.56); e.push(100); return 'polygon(' + B.map(function (b, i) { var l = open ? e[i] - .1 : c[i], r = open ? e[i + 1] + .1 : c[i]; return l + '% 0,' + l + '% 100%,' + r + '% 100%,' + r + '% 0'; }).join(',') + ')'; };
    hero.style.setProperty('--pc', poly(false)); hero.style.setProperty('--po', poly(true));
    var need = function (i, all) { var a = A[i]; if (!a.dataset.got) { a.dataset.got = 1; $$('.bx>picture', a).forEach(src); } if (all && !a.dataset.gf) { a.dataset.gf = 1; $$('.fr picture', a).forEach(src); } if (!all) return; if (a.rd) return a.rd; a.rd = Promise.all($$('img', a).map(function (m) { return m.decode && m.src ? m.decode().catch(function () {}) : 0; })); return a.rd; };
    function src(p) { var so = $('source', p), im = $('img', p); if (!so.dataset.srcset) return; so.srcset = so.dataset.srcset; im.srcset = im.dataset.srcset; im.src = im.dataset.src; so.removeAttribute('data-srcset'); }
    var lay = function () { var W = hero.clientWidth, h = hero.clientHeight, p = matchMedia('(max-width:860px) and (orientation:portrait)').matches; if (p !== port) { port = p; hero.classList.toggle('ph0', p); hero.classList.toggle('dk0', !p); A.forEach(function (a) { a.rd = null; a.style.clipPath = a.style.webkitClipPath = ''; }); }
      var u = p ? 0 : z < 0 ? W / 78 : Math.max(2.2, W * .0026), zone = p ? W : W - (78 - WB[Math.max(z, 0)]) * u, x = 0;
      A.forEach(function (a, i) { var d = a.dataset, ar = p ? 1080 / 1964 : +d.ar, zw = p ? W : W * .82, bw = Math.max(zw, h * ar), bh = bw / ar, y = p ? +d.yp : +d.y, top = p ? 0 : -cl(y * bh - h * .37, 0, bh - h), w = p ? W : i === z ? zone : WB[i] * u, box = $('.bx', a), hm = $('.hm', a), bl;
        if (i === z || p) bl = x + (w - bw) / 2; else bl = x + w / 2 - cl(+d.f * bw, 0, bw); box.style.width = bw + 'px'; box.style.height = bh + 'px'; box.style.transform = 'translate3d(' + bl.toFixed(1) + 'px,' + top.toFixed(1) + 'px,0)';
        hm.style.bottom = ((1 - y) * 100) + '%'; var hn = ((p ? d.hp : d.hd) || (p ? '.86,.5' : '.64,.5')).split(','), nb = $('b', hm); nb.style.setProperty('--fs', Math.min(+hn[0] * zw / +d.w, p ? W * .15 : h * .15) + 'px'); nb.style.left = ((+hn[1] - .5) * zw).toFixed(1) + 'px'; nb.style.right = (-(+hn[1] - .5) * zw).toFixed(1) + 'px';
        if (!p) { a.style.clipPath = a.style.webkitClipPath = 'inset(0 ' + Math.max(0, W - x - w).toFixed(1) + 'px 0 ' + x.toFixed(1) + 'px)'; x += w + (G[i] || 0) * u; } });
      hero.classList.add('rdy'); };
    var tint = function () { var a = A[Math.max(z, 0)], lt = !port || 'kp' in a.dataset; heroTop = a.dataset.p; hero.style.backgroundColor = a.dataset.c; hero.classList.toggle('pale', lt); hd.style.setProperty('--hc', lt ? '#fff' : '#1B1B19'); tone(); };
    var plan = function () { clearTimeout(tm); if (STILL || !vis || D.hidden || hov) return; tm = setTimeout(function () { go(z + 1); }, DUR); };
    var go = function (i) { i = (i + A.length) % A.length; if (i === z) return; var k = ++busy; clearTimeout(tm); need(i, 1).then(function () { if (k !== busy) return; var o = z; z = i; A.forEach(function (a, n) { a.classList.toggle('was', n === o); a.classList.toggle('on', n === z); a.tabIndex = n === z ? 0 : -1; }); N.forEach(function (n, q) { n.classList.toggle('on', q === z); }); lay(); tint(); plan(); setTimeout(function () { need((z + 1) % A.length, 1); }, 1400); }); };
    var x0 = null, y0 = 0, sw = false; hero.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; sw = false; }, { passive: true }); hero.addEventListener('touchend', function (e) { if (x0 === null) return; var t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0; x0 = null; if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.3) { sw = true; go(z + (dx < 0 ? 1 : -1)); setTimeout(function () { sw = false; }, 400); } }, { passive: true });
    A.forEach(function (a, i) { a.addEventListener('click', function (e) { if (sw || i !== z) { e.preventDefault(); if (!sw) go(i); } }); a.addEventListener('mouseenter', function () { if (port || matchMedia('(hover:none)').matches || i === z) return; clearTimeout(hov); hov = setTimeout(function () { hov = 0; go(i); }, 140); }); a.addEventListener('mouseleave', function () { clearTimeout(hov); hov = 0; }); });
    var rs = 0; addEventListener('resize', function () { cancelAnimationFrame(rs); rs = requestAnimationFrame(function () { lay(); tint(); if (!port) A.forEach(function (a, i) { need(i); }); need(Math.max(z, 0), 1); }); }); D.addEventListener('visibilitychange', plan);
    if (IO) { new IntersectionObserver(function (e) { var v = e[0].intersectionRatio > .45; if (v !== vis) { vis = v; plan(); } }, { threshold: [0, .45, .5] }).observe(hero); new IntersectionObserver(function (e) { inHero = e[0].isIntersecting; tone(); }, { rootMargin: '0px 0px -96% 0px' }).observe(hero); }
    // начало: полосы стоят как в логотипе, затем раскрывается первый проект
    A[0].classList.remove('on'); lay(); tint(); if (!port) A.forEach(function (a, i) { need(i); }); void hero.offsetWidth; setTimeout(function () { go(0); }, STILL ? 0 : port ? 250 : 1100); })();

  // ---------- все проекты: показать дома, интерьеры или общественные
  $$('.fi').forEach(function (f) { var b = $$('button', f), g = f.nextElementSibling, c = $$('.cd', g); b.forEach(function (x) { x.addEventListener('click', function () { if (x.getAttribute('aria-pressed') === 'true') return; b.forEach(function (y) { y.setAttribute('aria-pressed', y === x); }); g.classList.add('sw0'); setTimeout(function () { c.forEach(function (y) { y.hidden = x.dataset.f !== 'all' && y.dataset.k !== x.dataset.f; }); g.classList.remove('sw0'); }, STILL ? 0 : 340); }); }); });

  // ---------- планировки: этажи и дома
  $$('.pls').forEach(function (p) { var b = $$('.sg button', p), x = $$('.px', p); b.forEach(function (y, i) { y.addEventListener('click', function () { b.forEach(function (q, k) { q.setAttribute('aria-pressed', k === i); x[k].classList.toggle('on', k === i); }); }); }); });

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
    var show = function (n) { cur = n; out.textContent = fmt(n) + T.post; };
    var upd = function (soft) { var int = t === 'int', rate = int ? 3000 : (v + 1) * 1000, sum = int ? (m < 100 ? 100000 + m * 2000 : m * 3000) : Math.max(m, 80) * rate, x = (m - 20) / 4.8; $('.ru .cut', calc).style.clipPath = 'inset(0 ' + (100 - x).toFixed(2) + '% 0 0)'; $('.ru u', calc).style.left = x.toFixed(2) + '%'; $('.cf>p', calc).textContent = (int ? (m < 100 ? T.small : T.line.replace('{m}', m).replace('{r}', fmt(rate))) + ' ' + T.int : (m < 80 ? T.mini : T.line.replace('{m}', m).replace('{r}', fmt(rate))) + ' ' + T.dom[v] + ' ' + T.fix); $('.sum small', calc).textContent = int ? T.fr : ''; $('.sum', calc).classList.toggle('nf', !int);
      ty.forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.t === t); }); if (stp) stp.classList.toggle('on', t === 'dom'); bs.forEach(function (b, i) { b.classList.toggle('in', i <= v); b.setAttribute('aria-pressed', i === v); });
      var txt = T.msg.replace('{w}', t === 'int' ? T.wi : T.wd.replace('{s}', T.st[v])).replace('{m}', m).replace('{s}', fmt(sum) + NB + '₽'); $$('[data-tg]', calc).forEach(function (a) { a.href = 'https://t.me/DGCArchitects?text=' + encodeURIComponent(txt); }); $$('[data-ml]', calc).forEach(function (a) { a.href = 'mailto:dgc.architects.official@gmail.com?subject=' + encodeURIComponent(T.sub) + '&body=' + encodeURIComponent(txt); });
      cancelAnimationFrame(raf); if (!soft || STILL) return show(sum); var a = cur, s = performance.now(), f = function (q) { var k = Math.min(1, (q - s) / 520); show(a + (sum - a) * ease(k)); if (k < 1) raf = requestAnimationFrame(f); }; raf = requestAnimationFrame(f); };
    r.addEventListener('input', function () { m = +r.value; upd(); }); ty.forEach(function (b) { b.addEventListener('click', function () { t = b.dataset.t; upd(1); }); }); bs.forEach(function (b, i) { b.addEventListener('click', function () { v = i; upd(1); }); }); upd(); })();

  // ---------- бюро
  $$('.bu').forEach(function (s) { var p = $$('.tm button', s), n = $$('.tn button', s), q = $('blockquote', s), go = function (i) { [p, n].forEach(function (l) { l.forEach(function (b, j) { b.setAttribute('aria-pressed', j === i); }); }); q.textContent = p[i].dataset.q; }; [p, n].forEach(function (l) { l.forEach(function (b, i) { b.addEventListener('click', function () { go(i); }); b.addEventListener('mouseenter', function () { if (!matchMedia('(hover:none)').matches) go(i); }); }); }); });

  // ---------- галерея: лента, которую тянут; крупный просмотр
  var drag = function (el) { var x0 = 0, s0 = 0, on = 0; el.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse' || e.button) return; on = 1; x0 = e.clientX; s0 = el.scrollLeft; }); addEventListener('pointermove', function (e) { if (!on) return; var d = e.clientX - x0; if (Math.abs(d) > 6) el.classList.add('dg'); if (el.classList.contains('dg')) el.scrollLeft = s0 - d; }); addEventListener('pointerup', function () { if (!on) return; on = 0; setTimeout(function () { el.classList.remove('dg'); }, 30); }); };
  $$('.dk').forEach(drag);

  // ---------- крупно: родная прокрутка с остановками, поэтому листается плавно
  var lb = $('.lb'), sh = $$('[data-big]');
  if (lb && sh.length) (function () { var lt = $('.lt', lb), cap = $('p span', lb), cnt = $('p small', lb), k = 0, back = null, z = 1, tx = 0, ty = 0, tap = 0, sl = [], set = [];
    var im = function () { return sl[k] && sl[k].firstChild; }, put = function () { var e = im(); if (!e) return; var mx = Math.max(0, (e.offsetWidth * z - innerWidth) / 2), my = Math.max(0, (e.offsetHeight * z - innerHeight) / 2); tx = cl(tx, -mx, mx); ty = cl(ty, -my, my); e.style.transform = z > 1 ? 'translate3d(' + tx + 'px,' + ty + 'px,0) scale(' + z + ')' : ''; lb.classList.toggle('zm', z > 1); }, reset = function () { z = 1; tx = ty = 0; put(); };
    var load = function (i) { var d = sl[i]; if (!d) return; var e = d.firstChild; if (!e.src) e.src = set[i].dataset.big; };
    var mark = function (i) { if (i !== k && z > 1) reset(); k = i; load(i); load(i + 1); load(i - 1); cap.textContent = set[i].dataset.cap || ''; cnt.textContent = set.length > 1 ? (i + 1) + ' ' + lb.dataset.of + ' ' + set.length : ''; };
    var open = function (b) { back = b; var g = b.closest('.gy,.dk,.pls,.exs,section'); set = $$('[data-big]', g).filter(function (x) { return x.offsetParent !== null && !x.closest('details:not([open])'); }); lt.innerHTML = ''; sl = set.map(function (x) { var d = D.createElement('div'), e = D.createElement('img'); e.alt = ($('img', x) || {}).alt || ''; e.decoding = 'async'; d.appendChild(e); lt.appendChild(d); return d; }); lb.hidden = false; H.style.overflow = 'hidden'; z = 1; tx = ty = 0; lb.classList.remove('zm'); var i = Math.max(0, set.indexOf(b)); lt.style.scrollBehavior = 'auto'; lt.scrollLeft = i * lt.clientWidth; k = i; mark(i); $('.x', lb).focus({ preventScroll: true }); };
    var close = function () { reset(); lb.hidden = true; lt.innerHTML = ''; H.style.overflow = ''; if (back) back.focus({ preventScroll: true }); }, step = function (d) { if (z > 1) reset(); lt.scrollTo({ left: cl(k + d, 0, sl.length - 1) * lt.clientWidth, behavior: STILL ? 'auto' : 'smooth' }); };
    sh.forEach(function (b) { b.addEventListener('click', function () { if (b.closest('.dg')) return; open(b); }); });
    lt.addEventListener('scroll', function () { var i = Math.round(lt.scrollLeft / lt.clientWidth); if (i !== k && sl[i]) mark(i); }, { passive: true });
    addEventListener('resize', function () { if (!lb.hidden) { lt.scrollLeft = k * lt.clientWidth; put(); } });
    $('.x', lb).onclick = close; $('.pv0', lb).onclick = function () { step(-1); }; $('.nx', lb).onclick = function () { step(1); };
    D.addEventListener('keydown', function (e) { if (lb.hidden) return; if (e.key === 'Escape') close(); if (e.key === 'ArrowLeft') step(-1); if (e.key === 'ArrowRight') step(1); if (e.key === 'Tab') { e.preventDefault(); $('.x', lb).focus(); } });
    var zoom = function (x, y) { if (z > 1) { z = 1; tx = ty = 0; } else { z = 2.6; tx = (innerWidth / 2 - x) * 1.6; ty = (innerHeight / 2 - y) * 1.6; } put(); };
    lt.addEventListener('dblclick', function (e) { if (Date.now() - tap > 600) zoom(e.clientX, e.clientY); });
    // щипок, двойное касание и перенос увеличенного кадра
    var d0 = 0, z0 = 1, p0 = null, mv = 0; lt.addEventListener('touchstart', function (e) { var t = e.touches; mv = 0; if (t.length === 2) { d0 = Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY); z0 = z; p0 = null; } else p0 = [t[0].clientX, t[0].clientY]; }, { passive: true });
    lt.addEventListener('touchmove', function (e) { var t = e.touches, i = im(); if (!i) return; if (t.length === 2 && d0) { i.classList.add('mv'); z = cl(z0 * Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY) / d0, 1, 5); put(); e.preventDefault(); return; } if (p0) { var dx = t[0].clientX - p0[0], dy = t[0].clientY - p0[1]; mv += Math.abs(dx) + Math.abs(dy); if (z > 1) { i.classList.add('mv'); tx += dx; ty += dy; put(); e.preventDefault(); } p0 = [t[0].clientX, t[0].clientY]; } }, { passive: false });
    lt.addEventListener('touchend', function (e) { var i = im(); if (i) i.classList.remove('mv'); d0 = 0; if (z < 1.06 && z > 1) reset(); if (!e.touches.length && mv < 8 && p0) { var n = Date.now(); if (n - tap < 320) { zoom(p0[0], p0[1]); e.preventDefault(); } tap = n; } p0 = e.touches.length ? [e.touches[0].clientX, e.touches[0].clientY] : null; }, { passive: false }); })();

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
