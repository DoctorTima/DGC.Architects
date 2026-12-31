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
  $$('.mn nav a').forEach(function (a) { var on = function () { set(L[a.dataset.l] || B); }, off = function () { set(B); }; a.addEventListener('mouseenter', on); a.addEventListener('mouseleave', off); a.addEventListener('focus', on); a.addEventListener('blur', off); });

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
  var body = D.body, meta = $('meta[name=theme-color]'), PAPER = body.dataset.tone || '#e6e1d9', page = { bg: '', dk: body.classList.contains('nt') }, heroTop = null, inHero = false, atTop = true, tone = function () { var c = inHero && heroTop ? heroTop : page.bg; meta.content = c; H.style.backgroundColor = atTop ? c : page.bg; };
  // верхний кадр страницы проекта доходит до края экрана: строка состояния берёт цвет его неба
  var fs = $('.sc.first'), skyTop = function () { if (fs) { heroTop = fs.dataset[(fs.classList.contains('alt') ? !('dk' in fs.dataset) : 'dk' in fs.dataset) ? 't1' : 't0']; tone(); } };
  if (fs) { if (body.classList.contains('nt')) fs.dataset.dk = ''; inHero = true; if (IO) new IntersectionObserver(function (e) { inHero = e[0].isIntersecting; tone(); }, { rootMargin: '0px 0px -88% 0px' }).observe(fs); }
  jobs.push(function () { var a = scrollY < 60; if (a !== atTop) { atTop = a; tone(); } });
  var here = null, lay2 = $$('.bgf i'), li = 0, paint = function (bg, dk) { if (page.bg === bg && page.dk === dk) return; var ch = page.dk !== dk; page = { bg: bg, dk: dk }; li = 1 - li; lay2[li].style.backgroundColor = bg; lay2[li].classList.add('on'); lay2[1 - li].classList.remove('on'); hd.style.setProperty('--bg', bg); if (ch) body.classList.toggle('nt', dk); tone(); };
  $$('.ja').forEach(function (a) { if (IO) new IntersectionObserver(function (e) { a.classList.toggle('run', e[0].isIntersecting); }).observe(a); });
  if (IO) { var top0 = [], tio = new IntersectionObserver(function (es) { es.forEach(function (e) { top0 = top0.filter(function (x) { return x !== e.target; }); if (e.isIntersecting) top0.push(e.target); }); hd.classList.toggle('ov', top0.length > 0); }, { rootMargin: '-4% 0px -95% 0px' }); $$('.hero').forEach(function (x) { tio.observe(x); }); }
  var zones = $$('[data-bg]').filter(function (z) { return !z.parentNode.closest('[data-bg]'); });
  if (IO) { var live = []; var zo = new IntersectionObserver(function (es) { es.forEach(function (e) { live = live.filter(function (z) { return z !== e.target; }); if (e.isIntersecting) live.push(e.target); }); var z = here = live[live.length - 1] || null; if (z) paint(z.dataset.bg, 'dk' in z.dataset); else paint(PAPER, false); }, { rootMargin: '-52% 0px -47% 0px' }); zones.forEach(function (z) { zo.observe(z); });
    // имя поднимается один раз, когда картинка вошла в экран
    if (!STILL) { H.classList.add('js'); var ro = new IntersectionObserver(function (es) { es.forEach(function (e) { if (!e.isIntersecting) return; ro.unobserve(e.target); (e.target.ok || Promise.resolve()).then(function () { e.target.classList.add('in'); }); }); }, { threshold: .34 }), lo = new IntersectionObserver(function (es) { es.forEach(function (e) { if (!e.isIntersecting) return; var p = e.target; lo.unobserve(p); p.ok = Promise.race([Promise.all($$('.im img', p).filter(function (m) { return m.src && !m.dataset.src; }).map(function (m) { m.loading = 'eager'; return m.decode ? m.decode().catch(function () {}) : 0; })), new Promise(function (r) { setTimeout(r, 6000); })]).then(function () { p.classList.add('rd'); }); }); }, { rootMargin: '120% 0px 120% 0px' }); $$('.pic,.pic0').forEach(function (p) { lo.observe(p); ro.observe(p); }); } }

  // ---------- первый экран: девять полос логотипа. На компьютере проект раскрывается под курсором, на телефоне листается сам.
  // Двигаются только готовые слои (transform): правый край, левый край и картинка, поэтому ничего не перерисовывается
  var hero = $('.hero');
  if (hero) (function () { var A = $$('.sl', hero), P = A.map(function (a) { return { a: a, s: $('.si', a), b: $('.bx', a), h: $('.hm', a) }; }), N = $$('.hn span', hero), z = -2, port = null, G = [2, 1, 2, 2, 2, 2, 1, 6], REST = '#3b3a37', W = 1, hh = 1, slow = navigator.connection && navigator.connection.saveData, WB = B.map(function (b) { return b[1] - b[0]; });
    var fine = function () { return matchMedia('(hover:hover) and (pointer:fine)').matches; }, seen = true;
    var src = function (p) { var so = $('source', p), im = $('img', p); if (so.dataset.srcset) { so.srcset = so.dataset.srcset; so.removeAttribute('data-srcset'); im.src = im.dataset.src; im.removeAttribute('data-src'); } return im; };
    var dec = function (m) { return m.decode ? m.decode().catch(function () {}) : Promise.resolve(); };
    // слой перед именем нужен только раскрытой полосе; крупный кадр подменяет малый уже после движения, готовым
    var need = function (i) { var a = A[i]; if (!a.rd) a.rd = Promise.all($$('picture', a).map(function (p) { return dec(src(p)); })); return a.rd; };
    var big = function (i) { var a = A[i], dpr = Math.min(devicePixelRatio || 1, 3); if (a.big || slow || (port ? W * dpr < 620 : W * .82 * dpr < 1500)) return a.big || Promise.resolve(); a.big = Promise.all($$('picture', a).map(function (p) { var so = $('source', p), im = $('img', p), u = port ? so.dataset.hi : im.dataset.hi, t = new Image(); t.src = u; return dec(t).then(function () { return [p, u]; }); })).then(function (L) { L.forEach(function (x) { var so = $('source', x[0]), im = $('img', x[0]); im.decoding = 'sync'; if (port) so.srcset = x[1]; else im.src = x[1]; }); }); return a.big; };
    var size = function () { W = hero.clientWidth; hh = hero.clientHeight; uu = W * .0027; var p = matchMedia('(max-width:860px) and (orientation:portrait)').matches; if (p !== port) { port = p; hero.classList.toggle('ph0', p); A.forEach(function (a) { a.big = null; }); }
      P.forEach(function (q) { var d = q.a.dataset, ar = p ? 1080 / 1964 : +d.ar, zw = p ? W - 70 * uu : W * .82; q.bw = Math.max(zw, hh * ar); q.bh = q.bw / ar; q.y = p ? +d.yp : +d.y; q.f = +(p ? d.fp : d.f); q.top = -cl(q.y * q.bh - hh * (p ? .36 : .34), 0, q.bh - hh); q.b.style.width = q.bw + 'px'; q.b.style.height = q.bh + 'px';
        var hn = ((p ? d.hp : d.hd) || (p ? '.86,.5' : '.7,.5')).split(','), n = $('b', q.h); q.h.style.bottom = ((1 - q.y) * 100) + '%'; n.style.setProperty('--fs', Math.min(+hn[0] * zw / +d.w, p ? W * .23 : hh * .19) + 'px'); n.style.left = ((+hn[1] - .5) * zw).toFixed(1) + 'px'; n.style.right = (-(+hn[1] - .5) * zw).toFixed(1) + 'px'; });
      if (p) { S = null; var cell = 40 / 1310 * hh; PS.forEach(function (e, i) { var s = WB[i] * uu; e.style.width = s.toFixed(2) + 'px'; e.style.backgroundPosition = (-(i * cell + (cell - s) / 2)).toFixed(2) + 'px 0'; P[i].full = null; }); } };
    // телефон: где стоит каждая полоса, когда раскрыт проект k
    var PS = $$('.ps i', hero), S = null, anim = 0, uu = 1, T3 = function (e, l, t) { e.style.transform = 'translate3d(' + l.toFixed(2) + 'px,' + (t || 0).toFixed(1) + 'px,0)'; };
    var geo = function (k) { var x = 0; return WB.map(function (b, i) { var w = i === k ? W - (78 - b) * uu : b * uu, r = { x: x, w: w }; x += w + (G[i] || 0) * uu; return r; }); };
    var draw = function () { S.forEach(function (r, i) { var q = P[i], s = WB[i] * uu, full = i === z || r.w > s + .6; if (full) { var o = cl((r.w - s) / (W - 78 * uu), 0, 1), bl = (r.x + r.w / 2 - q.f * q.bw) * (1 - o) + (r.x + (r.w - q.bw) / 2) * o; T3(q.a, r.x + r.w - W); T3(q.s, W - r.w); T3(q.b, bl - r.x, q.top); } else if (q.full) q.a.classList.remove('was', 'ok'); if (q.full !== full) { q.full = full; PS[i].style.visibility = full ? 'hidden' : ''; } T3(PS[i], r.x); }); };
    var glide = function (k, ms) { cancelAnimationFrame(anim); var B1 = geo(k); if (!S || !ms || STILL) { S = B1; draw(); return; } var A1 = S.map(function (r) { return { x: r.x, w: r.w }; }), t0 = 0, f = function (now) { if (!t0) t0 = now; var t = Math.min(1, (now - t0) / ms), e = t < .5 ? 4 * t * t * t : 1 - Math.pow(2 - 2 * t, 3) / 2; S = B1.map(function (r, i) { return { x: A1[i].x + (r.x - A1[i].x) * e, w: A1[i].w + (r.w - A1[i].w) * e }; }); if (t === 1) S = B1; draw(); if (t < 1) anim = requestAnimationFrame(f); }; anim = requestAnimationFrame(f); };
    if ('MutationObserver' in window) P.forEach(function (q, i) { q.a.dgcSkip = q.s.dgcSkip = q.b.dgcSkip = PS[i].dgcSkip = 1; });
    var lay = function (ms) { if (port) { if (z >= 0) glide(z, ms); return; } var rest = z < 0, u = rest ? W / 78 : port ? 0 : Math.max(2.2, W * .0026), zone = rest ? 0 : W - (78 - WB[z]) * u, x = 0;
      P.forEach(function (q, i) { var s = WB[i] * u, w = i === z ? zone : s, l = z === -2 ? x + s / 2 : x, r = z === -2 ? l : l + w, b = i === z ? x + (w - q.bw) / 2 : Math.min(x, Math.max(x + w - q.bw, x + w / 2 - q.f * q.bw)); T3(q.a, r - W); T3(q.s, l - r + W); T3(q.b, b - l, q.top); x += w + (G[i] || 0) * u; }); };
    var tint = function () { var a = A[z], lt = true; if (port) heroTop = a ? a.dataset.p : REST; else heroTop = REST; hero.classList.toggle('pale', lt); hd.style.setProperty('--hc', lt ? '#fff' : '#1B1B19'); if (port || !heroTop) tone(); };
    var go = function (i) { if (i === z) return; var o = z; z = i; if (port) { A.forEach(function (a, n) { if (n === o) a.classList.add('was'); a.classList.toggle('on', n === z); if (n === z) a.classList.remove('was', 'ok'); }); } else A.forEach(function (a, n) { a.classList.toggle('on', n === z); a.classList.remove('ok', 'was'); }); N.forEach(function (n, q) { n.classList.toggle('on', q === z + 1); }); lay(o < 0 ? 0 : 900); tint(); if (i < 0) return; need(i).then(function () { if (z === i) A[i].classList.add('ok'); }); setTimeout(function () { if (z === i) big(i); }, 950); };

    // курсор: экран поделён на девять равных по логотипу мест, поэтому полоса под курсором не убегает
    var want = -9, wt = 0, slot = function (cx) { var v = cx / W * 78, k = 0, m = 99; B.forEach(function (b, i) { var q = Math.max(b[0] - v, v - b[1], 0); if (q < m) { m = q; k = i; } }); if (z >= 0 && k !== z && v > B[z][0] - 1.6 && v < B[z][1] + 1.6) k = z; return k; }, plan = function (i, t) { if (i === want) return; want = i; clearTimeout(wt); wt = setTimeout(function () { go(i); }, t); };
    hero.addEventListener('pointermove', function (e) { if (e.pointerType !== 'mouse' || (e.target.closest && e.target.closest('.hb a'))) return; plan(slot(e.clientX), z < 0 ? 40 : 80); }, { passive: true });
    hero.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') plan(-1, 260); });
    A.forEach(function (a, i) { a.addEventListener('focus', function () { if (fine() && a.matches(':focus-visible')) { want = i; go(i); } }); a.addEventListener('click', function (e) { if (i !== z || Date.now() - sw < 500) { e.preventDefault(); if (i !== z) { hold(6000); go(i); } } }); });

    // телефон и планшет: сам листает, палец в сторону листает дальше, касание ведёт в проект
    var auto = 0, till = 0, sw = 0, tx = 0, ty = 0, STEP = 2900, hold = function (t) { till = Date.now() + t; }, beat = function () { clearTimeout(auto); if (fine() || STILL || slow) return; auto = setTimeout(function () { if (!seen || D.hidden || H.classList.contains('mo') || Date.now() < till) return beat(); var n = (z + 1) % 9; Promise.race([need(n), new Promise(function (r) { setTimeout(r, 4000); })]).then(function () { if (Date.now() >= till && seen) go(n); setTimeout(function () { need((n + 1) % 9); if (port) big((n + 1) % 9); }, 1000); beat(); }); }, STEP); };
    hero.addEventListener('touchstart', function (e) { tx = e.touches[0].clientX; ty = e.touches[0].clientY; hold(5000); }, { passive: true });
    hero.addEventListener('touchend', function (e) { var t = e.changedTouches[0], dx = t.clientX - tx; if (Math.abs(dx) > 34 && Math.abs(dx) > Math.abs(t.clientY - ty) * 1.2) { sw = Date.now(); hold(4500); go(((z < 0 ? 0 : z) + (dx < 0 ? 1 : -1) + 9) % 9); } }, { passive: true });
    // узкую полосу можно нажать: ловим касание у края экрана
    hero.addEventListener('click', function (e) { if (!port || z < 0 || !S || (e.target.closest && e.target.closest('.hb a'))) return; var x = e.clientX, l = S[z].x, r = l + S[z].w, side = z > 0 && x < Math.max(l + 6, 30) ? -1 : z < 8 && x > Math.min(r - 6, W - 30) ? 1 : 0; if (!side) return; e.preventDefault(); e.stopPropagation(); var best = z, m = 1e4; S.forEach(function (q, i) { if ((i - z) * side <= 0) return; var c = Math.abs(q.x + q.w / 2 - x); if (c < m) { m = c; best = i; } }); sw = 0; hold(6000); go(best); }, true);

    var rs = 0; addEventListener('resize', function () { cancelAnimationFrame(rs); rs = requestAnimationFrame(function () { if (hero.clientWidth === W && hero.clientHeight === hh) return; hero.classList.remove('mv0'); var pp = port; size(); if (pp !== port) { A.forEach(function (a) { a.classList.remove('was'); a.style.transform = ''; src($('.bx>picture', a)); }); if (port && z < 0) go(0); } lay(); tint(); void hero.offsetWidth; hero.classList.add('mv0'); }); });
    if (IO) { new IntersectionObserver(function (e) { seen = e[0].isIntersecting; hero.classList.toggle('hot', seen); if (!seen && fine() && !port && z >= 0) { want = -9; go(-1); } }).observe(hero); new IntersectionObserver(function (e) { inHero = e[0].isIntersecting; tone(); }, { rootMargin: '0px 0px -96% 0px' }).observe(hero); }
    size();
    if (port) { hero.classList.add('rdy', 'hot'); z = -1; A[0].classList.remove('on'); go(0); big(0); addEventListener('load', function () { setTimeout(function () { need(1).then(beat); big(1); var i = 2, nx = function () { if (i < 9 && !slow) need(i++).then(function () { setTimeout(nx, 250); }); }; setTimeout(nx, 2500); }, 500); }); }
    else { // начало: полосы вырастают из тонких линий, как штрихкод
      A[0].classList.remove('on'); var base = A.map(function (a) { return src($('.bx>picture', a)); }); lay(); tint(); Promise.race([Promise.all(base.map(dec)), new Promise(function (r) { setTimeout(r, 1800); })]).then(function () { hero.classList.add('rdy', 'hot'); void hero.offsetWidth; hero.classList.add('mv0'); if (z === -2) { z = -1; lay(); } if (!fine()) need(0).then(function () { setTimeout(function () { if (z < 0) go(0); beat(); }, STILL ? 0 : 1150); }); });
      // остальное догружается по одному, чтобы раскрывалось сразу
      addEventListener('load', function () { if (slow) return; var i = 0, nx = function () { if (i < 9) need(i++).then(function () { setTimeout(nx, 150); }); }; setTimeout(nx, 900); }); } })();

  // ---------- кадр во весь экран: день и ночь. Вместе с картинкой темнеет страница
  $$('.dn').forEach(function (g) { var f = g.closest('.sc,.pq'), zn = g.closest('[data-d]'), bs = $$('button', g), v0 = bs[0].getAttribute('aria-pressed') === 'true' ? 'd' : 'n', cur = v0, rd = null, t = 0;
    var prep = function () { if (!rd) rd = Promise.all($$('.n0 img,img.n0', f).map(function (m) { var so = m.parentNode.tagName === 'PICTURE' ? $('source', m.parentNode) : null; if (so && so.dataset.srcset) so.srcset = so.dataset.srcset; if (m.dataset.srcset) m.srcset = m.dataset.srcset; if (m.dataset.src) { m.src = m.dataset.src; m.removeAttribute('data-src'); } return m.decode ? m.decode().catch(function () {}) : 0; })); return rd; };
    var to = function (v) { if (v === cur) return; cur = v; g.classList.toggle('nn', v === 'n'); bs.forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.v === v); }); prep().then(function () { if (cur !== v) return; clearTimeout(t); f.classList.remove('dn1'); f.classList.toggle('alt', v !== v0); if (v !== v0) t = setTimeout(function () { f.classList.add('dn1'); }, 1200);
      if (zn && zn.dataset.d) { zn.dataset.bg = v === 'n' ? zn.dataset.n : zn.dataset.d; if (v === 'n') zn.setAttribute('data-dk', ''); else zn.removeAttribute('data-dk'); if (here === zn) paint(zn.dataset.bg, v === 'n'); }
      if (f === fs) skyTop(); if (f.classList.contains('st')) { f.classList.toggle('nt2', v === 'n'); var nb = f.nextElementSibling || (f.parentNode.id === 'projects' && f.parentNode.nextElementSibling); if (nb && nb.classList.contains('sc')) nb.style.setProperty('--pv', zn.dataset.bg); } }); };
    g.addEventListener('click', function (e) { var b = e.target.closest('button'); to(b ? b.dataset.v : cur === 'd' ? 'n' : 'd'); });
    if (IO) { var po = new IntersectionObserver(function (e) { if (e[0].isIntersecting) { po.disconnect(); setTimeout(prep, D.readyState === 'complete' ? 500 : 2200); } }, { rootMargin: '40% 0px' }); po.observe(g); } });

  // ---------- все проекты: показать дома, интерьеры или общественные
$$('.fi').forEach(function (f) { var b = $$('button', f), g = f.nextElementSibling, c = $$('.tl', g); b.forEach(function (x) { x.addEventListener('click', function () { if (x.getAttribute('aria-pressed') === 'true') return; b.forEach(function (y) { y.setAttribute('aria-pressed', y === x); }); g.classList.add('sw0'); setTimeout(function () { var n = 0, sh = c.filter(function (y) { y.hidden = x.dataset.f !== 'all' && y.dataset.k !== x.dataset.f; return !y.hidden; }); sh.forEach(function (y, i) { y.classList.toggle('wd', i % 5 === 0 || (i === sh.length - 1 && (i % 5 === 1 || i % 5 === 3))); }); g.classList.remove('sw0'); }, STILL ? 0 : 340); }); }); });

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
    var show = function (n) { cur = n; out.textContent = T.pre + fmt(n * T.k) + T.post; };
    var upd = function (soft) { var int = t === 'int', rate = int ? 3000 : (v + 1) * 1000, sum = int ? (m < 100 ? 100000 + m * 2000 : m * 3000) : Math.max(m, 80) * rate, x = (m - 20) / 4.8; $('.ru .cut', calc).style.clipPath = 'inset(0 ' + (100 - x).toFixed(2) + '% 0 0)'; $('.ru u', calc).style.left = x.toFixed(2) + '%'; $('.cf>p', calc).textContent = (int ? (m < 100 ? T.small : T.line.replace('{m}', m).replace('{r}', T.pre + fmt(rate * T.k) + T.post)) + ' ' + T.int : (m < 80 ? T.mini : T.line.replace('{m}', m).replace('{r}', T.pre + fmt(rate * T.k) + T.post)) + ' ' + T.dom[v] + ' ' + T.fix); $('.wa span', calc).textContent = int ? T.ti : T.td; $('.wa b', calc).textContent = m + T.m2; var ub = $('.ru u b', calc); ub.textContent = m + T.m2; ub.style.transform = 'translateX(' + (-x).toFixed(1) + '%)';
      ty.forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.t === t); }); if (stp) stp.classList.toggle('on', t === 'dom'); bs.forEach(function (b, i) { b.classList.toggle('in', i <= v); b.setAttribute('aria-pressed', i === v); });
      var txt = T.msg.replace('{w}', t === 'int' ? T.wi : T.wd.replace('{s}', T.st[v])).replace('{m}', m).replace('{s}', T.pre + fmt(sum * T.k) + T.post); $$('[data-tg]', calc).forEach(function (a) { a.href = 'https://t.me/DGCArchitects?text=' + encodeURIComponent(txt); }); $$('[data-ml]', calc).forEach(function (a) { a.href = 'mailto:dgc.architects.official@gmail.com?subject=' + encodeURIComponent(T.sub) + '&body=' + encodeURIComponent(txt); });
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
