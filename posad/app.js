// POSAD: страница. 3D — отдельный модуль; если он не запустился, визуализации и планы остаются.
const V = '202612261312';
const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches, COARSE = matchMedia('(pointer: coarse)').matches;

// ---------- масштаб страницы выключен: у макета и у крупного кадра свой масштаб
['gesturestart', 'gesturechange'].forEach((k) => document.addEventListener(k, (e) => e.preventDefault(), { passive: false }));
document.addEventListener('touchmove', (e) => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
addEventListener('wheel', (e) => { if (e.ctrlKey) e.preventDefault(); }, { passive: false });

// ---------- обложка и слово на поле
(() => { const big = $('.big span'), edge = $('.edge span'), cover = $('.cover'); let t = 0; if (REDUCED) return;
  const upd = () => { t = 0; const y = scrollY, h = cover.offsetHeight; if (y < h * 1.2) big.style.setProperty('--dy', Math.min(46, y / h * 62).toFixed(2) + '%'); if (edge && edge.offsetParent) { const r = edge.parentNode.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight) edge.style.setProperty('--ey', ((r.top - innerHeight) * .16).toFixed(1) + 'px'); } };
  addEventListener('scroll', () => { if (!t) t = requestAnimationFrame(upd); }, { passive: true }); upd(); })();

// ---------- разделы в шапке
(() => { const L = $$('.bar nav a').map((a) => [a, document.getElementById(a.hash.slice(1))]); let t = 0; const upd = () => { t = 0; let cur = null; for (const q of L) if (q[1] && q[1].getBoundingClientRect().top < innerHeight * .45) cur = q; L.forEach((q) => q[0].classList.toggle('on', q === cur)); };
  addEventListener('scroll', () => { if (!t) t = requestAnimationFrame(upd); }, { passive: true }); })();

// ---------- сравнение двух кадров
$$('.cmp').forEach((c) => { const i = $('input', c); i.addEventListener('input', () => c.style.setProperty('--x', i.value + '%')); });

// ---------- план и список комнат
$$('.pl').forEach((p) => { const on = (k) => $$('[data-k]', p).forEach((e) => e.classList.toggle('on', e.dataset.k === k)); p.addEventListener('pointerover', (e) => { const q = e.target.closest('[data-k]'); on(q ? q.dataset.k : null); }); p.addEventListener('pointerleave', () => on(null)); });

// ---------- просмотр крупно
(() => { const lb = $('#lb'), im = $('img', lb), cap = $('p', lb), L = $$('.sh'); let k = 0, x0 = null, back = null, reset = () => {};
  const pad = (n) => ('0' + n).slice(-2);
  const show = (i) => { reset(); k = (i + L.length) % L.length; const b = L[k], n = +b.dataset.n; im.src = 'img/' + pad(n) + '.webp'; im.alt = $('img', b).alt; cap.textContent = $('h3', b.parentNode).textContent; };
  const close = () => { reset(); lb.hidden = true; document.body.style.overflow = ''; if (back) back.focus(); };
  document.addEventListener('click', (e) => { const b = e.target.closest('.sh'); if (!b) return; back = b; show(L.indexOf(b)); lb.hidden = false; document.body.style.overflow = 'hidden'; $('.x', lb).focus(); });
  $('.x', lb).onclick = close; $('.pv', lb).onclick = () => show(k - 1); $('.nx', lb).onclick = () => show(k + 1);
  document.addEventListener('keydown', (e) => { if (lb.hidden) return; if (e.key === 'Escape') close(); if (e.key === 'ArrowLeft') show(k - 1); if (e.key === 'ArrowRight') show(k + 1); });
  let z = 1, tx = 0, ty = 0, pz = null, tap = 0; const P = new Map(); const set = () => { const mx = innerWidth * (z - 1) / 2, my = innerHeight * (z - 1) / 2; tx = Math.max(-mx, Math.min(mx, tx)); ty = Math.max(-my, Math.min(my, ty)); im.style.transform = z > 1 ? 'translate(' + tx + 'px,' + ty + 'px) scale(' + z + ')' : ''; }; reset = () => { z = 1; tx = ty = 0; P.clear(); pz = null; set(); };
  im.addEventListener('pointerdown', (e) => { P.set(e.pointerId, [e.clientX, e.clientY]); x0 = [e.clientX, e.clientY]; pz = null; e.preventDefault(); });
  im.addEventListener('pointermove', (e) => { const q = P.get(e.pointerId); if (!q) return; const dx = e.clientX - q[0], dy = e.clientY - q[1]; q[0] = e.clientX; q[1] = e.clientY; if (P.size === 2) { const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pz) z = Math.max(1, Math.min(5, z * d / pz)); pz = d; x0 = null; set(); } else if (z > 1) { tx += dx; ty += dy; set(); } });
  const end = (e) => { if (!P.delete(e.pointerId)) return; pz = null; if (e.type !== 'pointerup' || !x0) return; const dx = e.clientX - x0[0], dy = e.clientY - x0[1]; x0 = null; if (z === 1 && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) return show(k + (dx < 0 ? 1 : -1)); if (Math.abs(dx) + Math.abs(dy) < 8) { const t = Date.now(); if (t - tap < 320) { tap = 0; if (z > 1) { z = 1; tx = ty = 0; } else { z = 2.6; tx = (innerWidth / 2 - e.clientX) * 1.6; ty = (innerHeight / 2 - e.clientY) * 1.6; } set(); } else { tap = t; if (e.pointerType === 'mouse' && z === 1) setTimeout(() => { if (tap === t && z === 1) close(); }, 330); } } };
  im.addEventListener('pointerup', end); im.addEventListener('pointercancel', end); })();

// ---------- макет участка
(() => {
  const stage = $('#stage'), canvas = $('#c3'), ld = $('#ld'), bar = $('b', ld), ctl = $('#ctl'), tags = $('#tags'), dims = $('#dims'), vw = $('#vw'), vim = $('img', vw), card = $('#card');
  let api = null, views = [], cur = -1, busy = false, started = false, want = null, layer = 't-obj';
  const env = (() => { let gl2 = false; try { const c = document.createElement('canvas'); gl2 = !!c.getContext('webgl2'); } catch (e) {} const ua = navigator.userAgent; const m = /(?:iPhone|iPad|iPod).*? OS (\d+)_/.exec(ua); const ios = m ? +m[1] : 0; const c = navigator.connection || {}; return { gl2, lite: !gl2 || (ios && ios < 16) || (navigator.deviceMemory && navigator.deviceMemory <= 2) || c.saveData }; })();
  const say = (t, btn) => { ld.hidden = false; ld.innerHTML = ''; const s = document.createElement(btn ? 'button' : 'span'); s.textContent = t; if (btn) s.onclick = btn; ld.appendChild(s); };
  const fail = (e) => { if (e) console.error(e); canvas.hidden = true; stage.classList.remove('live'); ctl.hidden = true; say('Макет на этом устройстве не открылся. Все визуализации ниже.'); };
  const OBJ = [['Дом', '146,7 м²', 181, -146, 5.35, { az: -.62, el: .46, d: 42, t: [180.4, -146.4] }], ['Баня', '57,3 м²', 160.6, -142.7, 5.2, { az: -.55, el: .40, d: 33, t: [160.4, -143.6] }], ['Навес и хозблок', '66,8 м²', 180.5, -128.8, 3.9, { az: 2.62, el: .36, d: 32, t: [181, -129.5] }], ['Пруд', '', 146.5, -152, -.3, { az: -1.05, el: .50, d: 40, t: [148.5, -150.5] }], ['Костёр', '', 169.75, -141.2, .8, { az: -.30, el: .62, d: 23, t: [169.75, -141.4] }], ['Огород', '', 167.2, -160.6, .7, { az: -.45, el: .60, d: 26, t: [167.2, -159.8] }], ['Теплица', '', 160.8, -131.4, 2.5, { az: -.35, el: .42, d: 21, t: [161, -131.4] }], ['Терраса', '', 173.9, -149.2, 1.2, { az: -1.05, el: .30, d: 24, t: [174.6, -148.8] }], ['Въезд', '', 187.6, -124.6, 1.6, { az: 2.78, el: .22, d: COARSE ? 23 : 25, t: [182.4, -126.2] }]];
  const DIM = [['11,35 м', [164.95, -143.9], [175.8, -143.9]], ['8,87 м', [164.95, -146.6], [173.4, -146.6]], ['5,65 м', [183.6, -132.4], [183.6, -138.4]]];
  let topOn = false, near_ = -1; const obj = $('#obj');
  const close_ = (i) => { near_ = near_ === i ? -1 : i; topOn = false; mark('top', 0); if (near_ < 0) api.reset(); else api.look(OBJ[i][5]); chip(); };
  const chip = () => { $$('.hs', tags).forEach((d, k) => d.classList.toggle('on', k === near_)); obj.hidden = near_ < 0; stage.classList.toggle('near', near_ >= 0); if (near_ >= 0) { $('span', obj).textContent = OBJ[near_][0]; $('b', obj).textContent = OBJ[near_][1]; } };
  const mark = (a, on) => { const b = $('[data-a="' + a + '"]', ctl); if (b) b.setAttribute('aria-pressed', on ? 'true' : 'false'); };
  const NS = 'http://www.w3.org/2000/svg';
  const build = () => {
    tags.innerHTML = ''; dims.innerHTML = '';
    if (layer === 't-pin') views.forEach((v, i) => { const b = document.createElement('button'); b.className = 'pin'; const u = document.createElement('u'); u.textContent = v.i; const e = document.createElement('em'); e.textContent = v.t; b.appendChild(u); b.appendChild(e); b.setAttribute('aria-label', v.t); b.onclick = () => go(i); b._p = [v.m[3], v.m[7], v.n === 13 ? 9 : Math.max(v.m[11], .8)]; tags.appendChild(b); });
    if (layer === 't-obj') OBJ.forEach((o, i) => { const d = document.createElement('button'); d.className = 'hs' + (i === near_ ? ' on' : ''); const n = document.createElement('span'); n.textContent = o[0]; if (o[1]) { const b = document.createElement('b'); b.textContent = o[1]; n.appendChild(b); } d.appendChild(n); d.onclick = () => close_(i); d._left = o[0] === 'Баня'; d._p = [o[2], o[3], o[4]]; tags.appendChild(d); });
    if (layer === 't-dim') DIM.forEach((q) => { const l = document.createElementNS(NS, 'line'), a = document.createElementNS(NS, 'circle'), b = document.createElementNS(NS, 'circle'); a.setAttribute('r', 4.5); b.setAttribute('r', 4.5); l._q = [q[1], q[2], a, b]; dims.appendChild(l); dims.appendChild(a); dims.appendChild(b); const d = document.createElement('div'); d.className = 'dm'; d.textContent = q[0]; d._p = [(q[1][0] + q[2][0]) / 2, (q[1][1] + q[2][1]) / 2, .5]; tags.appendChild(d); });
    if (api) api.ask();
  };
  const place = (A) => { if (A.mode !== 'orbit') return; const W = stage.clientWidth, used = [];
    const pts = [...tags.children].map((d) => [d, A.project(d._p[0], d._p[1], d._p[2])]);
    if (layer === 't-obj') for (const [, p] of pts) used.push([p[0] - 7, p[1] - 7, p[0] + 7, p[1] + 7]);
    pts.forEach(([d, p], i) => {
      if (d.className[0] === 'h') { // the label goes to the free side of its point; with no free side only the point stays
        const w = d._w || (d._w = d.firstChild.offsetWidth + 16), h = d._h || (d._h = d.firstChild.offsetHeight / 2 + 1), first = d._l === undefined ? !!d._left : d._l;
        const box = (l, y) => l ? [p[0] - w, p[1] + y - h, p[0] - 10, p[1] + y + h] : [p[0] + 10, p[1] + y - h, p[0] + w, p[1] + y + h];
        const bad = (l, y) => { const q = box(l, y); return q[0] < 4 || q[2] > W - 4 || used.some((u, k) => k !== i && q[0] < u[2] && q[2] > u[0] && q[1] < u[3] && q[3] > u[1]); };
        const y0 = d._y || 0, hit = [[first, y0], [first, 0], [!first, 0], [first, 13], [first, -13], [!first, 13], [!first, -13]].find((q) => !bad(q[0], q[1]));
        const off = !hit && !d.classList.contains('on'), l = hit ? hit[0] : first, y = hit ? hit[1] : 0;
        if (y !== y0) { d._y = y; d.firstChild.style.marginTop = y + 'px'; }
        if (l !== d._l) { d._l = l; d.classList.toggle('l', l); } if (off !== d._o) { d._o = off; d.classList.toggle('nt', off); } if (!off && p[2]) used.push(box(l, y)); }
      d.style.transform = 'translate(' + p[0].toFixed(1) + 'px,' + p[1].toFixed(1) + 'px)'; d.style.visibility = p[2] ? 'visible' : 'hidden'; });
    for (const l of dims.querySelectorAll('line')) { const a = A.project(l._q[0][0], l._q[0][1], .5), b = A.project(l._q[1][0], l._q[1][1], .5); l.setAttribute('x1', a[0]); l.setAttribute('y1', a[1]); l.setAttribute('x2', b[0]); l.setAttribute('y2', b[1]); l._q[2].setAttribute('cx', a[0]); l._q[2].setAttribute('cy', a[1]); l._q[3].setAttribute('cx', b[0]); l._q[3].setAttribute('cy', b[1]); } };
  const start = async (force) => { if (started) return; started = true; if (!env.gl2) return fail(); if (env.lite && !force) { started = false; say('Включить макет', () => { ld.innerHTML = '<span>Макет загружается</span><i><b></b></i>'; start(true); }); return; }
    try {
      canvas.hidden = false; const b = $('b', ld); const slow = setTimeout(() => { if (!api) { const s = $('span', ld); if (s) s.textContent = 'Макет загружается, связь медленная'; } }, 20000);
      const [mod, vs] = await Promise.all([import('./viewer.js?v=' + V), fetch('models/views.json?v=' + V).then((r) => r.json())]); views = vs;
      api = await mod.create({ stage, canvas, lite: env.lite, coarse: COARSE, onProgress: (k) => { if (b) b.style.width = (k * 100).toFixed(0) + '%'; }, onFrame: place }); clearTimeout(slow);
      ld.hidden = true; ctl.hidden = false; ['t-obj', 't-pin', 't-dim'].forEach((q) => mark(q, layer === q)); build(); stage.classList.add('live');
      if (want !== null) { const w = want; want = null; go(w); } else if (!REDUCED) { api.jump({ az: -1.15, el: .5, d: 104 }); api.reset(); }
      let tl = 0; stage.addEventListener('lost', () => { clearInterval(tl); let n = 0; say('Макет обновляется'); tl = setInterval(() => { if (!document.hidden && ++n > 7) { clearInterval(tl); say('Включить макет снова', () => location.reload()); } }, 1000); }); stage.addEventListener('back', () => { clearInterval(tl); ld.hidden = true; });
      window.__posad = api;
    } catch (e) { fail(e); } };
  const showImg = (v) => new Promise((ok) => { const src = 'img/' + ('0' + v.n).slice(-2) + (COARSE && innerWidth < 700 ? '_s' : '') + '.webp'; const r = stage.getBoundingClientRect(), k = (r.width / r.height) / (v.asp[0] / v.asp[1]); vw.classList.toggle('ct', k > 1.5); vim.onload = vim.onerror = () => ok(); vim.src = src; vim.alt = v.t; if (vim.complete) ok(); });
  const go = async (i) => { if (!api) { want = i; start(true); return; } if (busy) return; busy = true; cur = (i + views.length) % views.length; const v = views[cur]; stage.dataset.mode = 'view'; card.hidden = false; $('b', card).textContent = v.i + ' из ' + views.length; $('h3', card).textContent = v.t; $$('#strip button').forEach((b) => b.classList.toggle('on', +b.dataset.view === v.n));
    if (api.state.open > 0) { mark('roof1', true); mark('roof0', false); api.open(false, 700); }
    vw.hidden = false; vw.classList.remove('on'); await new Promise((r) => setTimeout(r, 260)); await Promise.all([api.toView(v), showImg(v)]); vw.classList.add('on'); busy = false; };
  const exit = async () => { if (busy || !api) return; busy = true; vw.classList.remove('on'); await new Promise((r) => setTimeout(r, 420)); vw.hidden = true; card.hidden = true; $$('#strip button').forEach((b) => b.classList.remove('on')); await api.toOrbit(); stage.dataset.mode = 'orbit'; api.ask(); busy = false; };
  const byN = (n) => views.length ? views.findIndex((v) => v.n === n) : -1;
  const full = () => { if (!api) return start(true); const on = document.fullscreenElement === stage || stage.classList.contains('fs'); if (on) { if (document.fullscreenElement) document.exitFullscreen(); stage.classList.remove('fs'); document.body.style.overflow = ''; api.free = false; } else if (stage.requestFullscreen && !COARSE) { stage.requestFullscreen().catch(() => { stage.classList.add('fs'); document.body.style.overflow = 'hidden'; }); api.free = true; } else { stage.classList.add('fs'); document.body.style.overflow = 'hidden'; api.free = true; } const now = stage.classList.contains('fs') || !!document.fullscreenElement; if (COARSE) $('[data-a="full"]', ctl).textContent = now ? 'Свернуть' : 'Во весь экран'; setTimeout(api.size, 60); setTimeout(build, 90); };
  document.addEventListener('fullscreenchange', () => { if (!api) return; api.free = document.fullscreenElement === stage; $('[data-a="full"]', ctl).textContent = api.free ? 'Свернуть' : 'Во весь экран'; api.size(); });
  const act = { day: () => { mark('day', 1); mark('eve', 0); stage.classList.remove('eve'); api.evening(false); }, eve: () => { mark('eve', 1); mark('day', 0); stage.classList.add('eve'); api.evening(true); },
    roof1: () => { mark('roof1', 1); mark('roof0', 0); api.open(false); }, roof0: () => { mark('roof0', 1); mark('roof1', 0); api.open(true); if (!topOn && near_ < 0) api.look({ az: -.32, el: .98, d: COARSE ? 62 : 56, t: [172, -146.2] }); },
    top: () => { topOn = !topOn; near_ = -1; chip(); mark('top', topOn); if (topOn) api.look({ az: 0, el: 1.5707, d: 92, t: [165.5, -146.8] }); else api.reset(); }, in: () => api.zoom(.78), out: () => api.zoom(1.28), home: () => { topOn = false; near_ = -1; chip(); mark('top', 0); api.reset(); }, left: () => api.turn(-.52), right: () => api.turn(.52), full, prev: () => go(cur - 1), next: () => go(cur + 1), exit };
  ['t-obj', 't-pin', 't-dim'].forEach((k) => { act[k] = () => { layer = layer === k ? '' : k; ['t-obj', 't-pin', 't-dim'].forEach((q) => mark(q, layer === q)); build(); if (k === 't-dim' && layer && !topOn) api.look({ az: -.25, el: 1.02, d: 62, t: [172.5, -142.5] }); }; });
  stage.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (b && api) act[b.dataset.a](); });
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-view]'); if (!b) return; e.preventDefault(); const n = +b.dataset.view; stage.scrollIntoView({ block: 'center', behavior: REDUCED ? 'auto' : 'smooth' }); const i = byN(n); if (api) go(i); else { want = null; start(true).then(() => { if (api) go(byN(n)); }); } });
  document.addEventListener('keydown', (e) => { if (stage.dataset.mode !== 'view' || !$('#lb').hidden) return; if (e.key === 'Escape' && !document.fullscreenElement) exit(); if (e.key === 'ArrowRight') go(cur + 1); if (e.key === 'ArrowLeft') go(cur - 1); });
  if ('IntersectionObserver' in window) { const io = new IntersectionObserver((en) => { if (en.some((x) => x.isIntersecting)) { io.disconnect(); start(); } }, { rootMargin: '700px 0px' }); io.observe(stage); } else start();
  const near = () => { if (started) { removeEventListener('scroll', near); return; } const r = stage.getBoundingClientRect(); if (r.top < innerHeight * 1.6 && r.bottom > -400) start(); }; addEventListener('scroll', near, { passive: true });
})();
