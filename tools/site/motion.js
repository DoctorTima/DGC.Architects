/* DGC motion: плавное движение во встроенном браузере Telegram на iPhone.
   Там не проигрываются анимации transform и opacity, которые Safari отдаёт системе: элемент стоит в начале и прыгает в конец.
   Скрипт замечает такие переходы до первого кадра и рисует их сам, кадр за кадром. CSS сайта менять не нужно.
   Подключать первым. На остальных устройствах ничего не делает; для проверки добавьте к адресу ?raf */
(function () {
  var D = document, N = navigator, ios = /iPhone|iPad|iPod/.test(N.userAgent) || (N.platform === 'MacIntel' && N.maxTouchPoints > 1), test = /[?&]raf\b/.test(location.search);
  if (!(ios || test) || !D.getAnimations || !window.MutationObserver) return;
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var P = ['transform', 'opacity'], T = [], raf = 0, mo, cs = function (e) { return getComputedStyle(e); };

  // ---------- кривая скорости: cubic-bezier, как в CSS
  var KEY = { ease: [.25, .1, .25, 1], linear: [0, 0, 1, 1], 'ease-in': [.42, 0, 1, 1], 'ease-out': [0, 0, .58, 1], 'ease-in-out': [.42, 0, .58, 1] };
  var curve = function (s) { var m = /cubic-bezier\(([^)]+)\)/.exec(s || ''), c = m ? m[1].split(',').map(Number) : KEY[(s || '').trim()] || KEY.ease;
    var f = function (a, b, t) { var u = 1 - t; return 3 * u * u * t * a + 3 * u * t * t * b + t * t * t; };
    return function (x) { if (x <= 0) return 0; if (x >= 1) return 1; var lo = 0, hi = 1, t = x, i = 0; for (; i < 22; i++) { if (f(c[0], c[2], t) < x) lo = t; else hi = t; t = (lo + hi) / 2; } return f(c[1], c[3], t); }; };
  // список через запятую, запятые внутри скобок не считаются
  var split = function (s) { var r = [], d = 0, w = '', i = 0; for (; i < s.length; i++) { if (s[i] === '(') d++; if (s[i] === ')') d--; if (s[i] === ',' && !d) { r.push(w.trim()); w = ''; } else w += s[i]; } r.push(w.trim()); return r; };
  var ms = function (s) { return /ms$/.test(s) ? parseFloat(s) : parseFloat(s) * 1000; };
  var timing = function (e, p) { var c = cs(e), L = split(c.transitionProperty), k = Math.max(L.lastIndexOf(p), L.lastIndexOf('all')), at = function (v) { var l = split(v); return l[k % l.length]; }; return k < 0 ? null : { d: ms(at(c.transitionDuration)), w: ms(at(c.transitionDelay)), e: curve(at(c.transitionTimingFunction)) }; };

  // ---------- значения: матрица раскладывается на сдвиг, масштаб и поворот
  var read = function (v, p) { if (p === 'opacity') return [parseFloat(v)]; var m = v && v !== 'none' ? new DOMMatrixReadOnly(v) : new DOMMatrixReadOnly(), det = m.a * m.d - m.b * m.c, sx = Math.sqrt(m.a * m.a + m.b * m.b), sy = Math.sqrt(m.c * m.c + m.d * m.d); if (det < 0) sy = -sy; return [m.e, m.f, sx, sy, sx ? Math.atan2(m.b, m.a) : 0]; };
  var write = function (v, p) { return p === 'opacity' ? String(+v[0].toFixed(4)) : 'translate3d(' + v[0].toFixed(2) + 'px,' + v[1].toFixed(2) + 'px,0)' + (v[4] ? ' rotate(' + v[4].toFixed(4) + 'rad)' : '') + (v[2] !== 1 || v[3] !== 1 ? ' scale(' + v[2].toFixed(4) + ',' + v[3].toFixed(4) + ')' : ''); };
  var same = function (a, b) { for (var i = 0; i < a.length; i++) if (Math.abs(a[i] - b[i]) > (i < 2 && a.length > 1 ? .4 : .004)) return false; return true; };

  var find = function (e, p) { for (var i = 0; i < T.length; i++) if (T[i].el === e && T[i].p === p) return T[i]; };
  // пока рисует скрипт, системный переход для этого свойства выключен, остальные (цвет и другие) работают
  var hush = function (e) { var L = split(cs(e).transitionProperty), on = P.filter(function (p) { return find(e, p); }); if (!on.length) return; L = L.map(function (x) { return on.indexOf(x) >= 0 || x === 'all' ? 'dgc-off' : x; }); e.style.setProperty('transition-property', L.join(',')); };
  var put = function (t) { t.el.style.setProperty(t.p, write(t.v, t.p)); t.last = t.el.style.getPropertyValue(t.p); };
  var free = function (t) { var e = t.el; T.splice(T.indexOf(t), 1); if (t.own) e.style.setProperty(t.p, t.own); else e.style.removeProperty(t.p); if (!P.some(function (p) { return find(e, p); })) { void cs(e).opacity; e.style.transitionProperty = t.tp; e.style.willChange = t.wc; } else hush(e); };

  var step = function (now) { raf = 0; var i, t, x, k, done = []; for (i = 0; i < T.length; i++) { t = T[i]; if (t.stop) { t.t0 += now - (t.at || now); t.at = now; continue; } t.at = now; x = now - t.t0 - t.w; if (x < 0) continue; if (!t.el.isConnected) { done.push(t); continue; } if (t.loop) x = x % t.d; k = t.d > 0 ? Math.min(1, x / t.d) : 1; k = t.e(k); t.v = t.a.map(function (a, j) { return a + (t.b[j] - a) * k; }); put(t); if (!t.loop && now - t.t0 - t.w >= t.d) done.push(t); }
    done.forEach(function (t) { free(t); try { t.el.dispatchEvent(new TransitionEvent('transitionend', { propertyName: t.p, bubbles: true, elapsedTime: t.d / 1000 })); } catch (e) {} });
    mo.takeRecords(); if (T.some(function (t) { return !t.stop; })) raf = requestAnimationFrame(step); };

  var scan = function () {
    // 1. то, что уже движется: сменилась ли цель
    T.slice().forEach(function (t) { var e = t.el, s = e.style; if (t.loop) { t.stop = cs(e).animationPlayState === 'paused'; if (!split(cs(e).animationName).some(function (n) { return n === t.loop; })) free(t); return; }
      if (s.getPropertyValue(t.p) !== t.last) t.own = s.getPropertyValue(t.p);
      s.transitionProperty = 'none'; if (t.own) s.setProperty(t.p, t.own); else s.removeProperty(t.p); var to = read(cs(e)[t.p], t.p);
      if (!same(to, t.b)) { s.transitionProperty = t.tp; var m = timing(e, t.p); t.a = t.v.slice(); t.b = to; t.t0 = performance.now(); t.d = m ? m.d : 0; t.w = m ? m.w : 0; if (m) t.e = m.e; }
      s.transitionProperty = 'none'; put(t); hush(e); });
    // 2. новые переходы и анимации, которые система ещё не начала рисовать
    var L = D.getAnimations().filter(function (a) { return !a.dgc && a.effect && a.effect.target && a.playState !== 'finished' && (a.transitionProperty ? P.indexOf(a.transitionProperty) >= 0 : !!a.animationName); }), Q = [];
    L.forEach(function (a) { a.dgc = 1; var ef = a.effect, e = ef.target, ps = ef.pseudoElement;
      if (a.transitionProperty) { var p = a.transitionProperty; if (ps) { a.finish(); return; } var m = timing(e, p); if (m && m.d + m.w > 0) Q.push({ n: a, el: e, p: p, a: read(cs(e)[p], p), d: m.d, w: m.w, e: m.e }); return; }
      if (ps) return; var g = ef.getTiming(), d = +g.duration, k = ef.getKeyframes(), ez = cs(e).animationTimingFunction; if (!(d > 0) || k.length > 2) return; var ps0 = a.playState === 'paused', back = /reverse/.test(g.direction), use = P.filter(function (p) { return k.some(function (f) { return f[p] !== undefined; }); }), A = {}, Z = {}; a.pause(); a.currentTime = g.delay; use.forEach(function (p) { A[p] = read(cs(e)[p], p); }); a.currentTime = g.delay + d * .99999; use.forEach(function (p) { Z[p] = read(cs(e)[p], p); });
      use.forEach(function (p) { Q.push({ n: a, el: e, p: p, a: A[p], b: Z[p], d: d, w: g.delay, e: curve(split(ez)[0]), loop: g.iterations === Infinity ? a.animationName : 0, stop: ps0 }); }); });
    Q.forEach(function (q) { q.n.cancel(); }); Q.forEach(function (q) { if (!q.b) q.b = read(cs(q.el)[q.p], q.p); });
    var now = performance.now(); Q.forEach(function (q) { if (same(q.a, q.b)) return; var o = find(q.el, q.p), s = q.el.style, ot = T.filter(function (t) { return t.el === q.el; })[0]; if (o) T.splice(T.indexOf(o), 1); q.own = o ? o.own : s.getPropertyValue(q.p); q.tp = ot ? ot.tp : s.transitionProperty; q.wc = ot ? ot.wc : s.willChange; q.t0 = now; q.v = q.a.slice(); T.push(q); s.transitionProperty = 'none'; put(q); s.willChange = 'transform,opacity'; hush(q.el); });
    mo.takeRecords(); if (!raf && T.length) raf = requestAnimationFrame(step); };

  mo = new MutationObserver(function (r) { if (r.every(function (x) { return x.target.dgcSkip; })) return; scan(); });
  mo.observe(D.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'style', 'hidden', 'open', 'aria-pressed', 'aria-expanded', 'aria-selected', 'data-mode', 'data-state'] });
  D.documentElement.classList.add('dgc-raf'); window.DGC_MOTION = { list: T, scan: scan };
})();
