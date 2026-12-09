/* Отвес · движок — эскизный проект из модели конструктора дома: титул, план, разрезы, фасады, спецификации, кровля, узлы, общие данные.
   Геометрия — из той же модели, что план и 3D конструктора (OTGen); фасады, кровля и виды — снимки с 3D этой модели.
   API: OTSketch.build(model, finish, {title,address,client}, shots) → Promise<{sheets,checks,code}>; OTSketch.open() — окно в конструкторе.
   Штамп, логотип и префикс номера берутся из бренда бригады (window.OT_BRAND). */
(function () {
  'use strict';
  var FONT = 'Arial, Helvetica, sans-serif';

  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function f(v) { return String(Math.round(v * 100) / 100); }
  function thou(v) { v = Math.round(v); return (v < 0 ? '−' : '') + String(Math.abs(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); }
  function a2(v) { return v.toFixed(2).replace('.', ','); }
  function a1(v) { return v.toFixed(1).replace('.', ','); }
  function lvl(m) { var r = Math.round(m * 1000) / 1000; if (Math.abs(r) < 0.0005) return '±0.000'; return (r > 0 ? '+' : '−') + Math.abs(r).toFixed(3); }
  function L(x1, y1, x2, y2, w, c, da) { return '<line x1="' + f(x1) + '" y1="' + f(y1) + '" x2="' + f(x2) + '" y2="' + f(y2) + '" stroke="' + (c || '#000') + '" stroke-width="' + (w || 0.18) + '"' + (da ? ' stroke-dasharray="' + da + '"' : '') + '/>'; }
  function R(x, y, w, h, fill, sw, stroke, extra) { return '<rect x="' + f(Math.min(x, x + w)) + '" y="' + f(Math.min(y, y + h)) + '" width="' + f(Math.abs(w)) + '" height="' + f(Math.abs(h)) + '" fill="' + (fill || 'none') + '"' + (sw ? ' stroke="' + (stroke || '#000') + '" stroke-width="' + sw + '"' : '') + (extra || '') + '/>'; }
  function C(x, y, r, fill, sw, stroke) { return '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(r) + '" fill="' + (fill || 'none') + '"' + (sw ? ' stroke="' + (stroke || '#000') + '" stroke-width="' + sw + '"' : '') + '/>'; }
  function Pth(d, fill, sw, stroke, extra) { return '<path d="' + d + '" fill="' + (fill || 'none') + '"' + (sw ? ' stroke="' + (stroke || '#000') + '" stroke-width="' + sw + '"' : '') + (extra || '') + '/>'; }
  function poly(pts) { return 'M' + pts.map(function (p) { return f(p[0]) + ' ' + f(p[1]); }).join(' L') + ' Z'; }
  function Tx(x, y, t, sz, anc, wt, fill, rot) {
    return '<text x="' + f(x) + '" y="' + f(y) + '" font-size="' + (sz || 2.5) + '"' + (anc ? ' text-anchor="' + anc + '"' : '') + (wt ? ' font-weight="' + wt + '"' : '') + ' fill="' + (fill || '#000') + '"' + (rot ? ' transform="rotate(' + rot + ' ' + f(x) + ' ' + f(y) + ')"' : '') + '>' + esc(t) + '</text>';
  }
  function wrap(s, n) {
    var out = [], line = '';
    String(s).split(' ').forEach(function (w) { if ((line + ' ' + w).trim().length > n && line) { out.push(line); line = w; } else line = (line + ' ' + w).trim(); });
    if (line) out.push(line); return out;
  }
  function hash(s) { var h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0; return h.toString(36).toUpperCase().slice(-5); }
  function rArea(r) { return (r[2] - r[0]) * (r[3] - r[1]) / 1e6; }
  function overlap(a, b) { return Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1])); }
  function touches(a, b, tol) { return a[0] <= b[2] + tol && b[0] <= a[2] + tol && a[1] <= b[3] + tol && b[1] <= a[3] + tol; }

  var DEFS = '<defs>' +
    '<pattern id="hb" patternUnits="userSpaceOnUse" width="1" height="1" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="1" stroke="#000" stroke-width="0.09"/></pattern>' +
    '<pattern id="hbr" patternUnits="userSpaceOnUse" width="0.6" height="0.6" patternTransform="rotate(-45)"><line x1="0" y1="0" x2="0" y2="0.6" stroke="#000" stroke-width="0.08"/></pattern>' +
    '<pattern id="hcon" patternUnits="userSpaceOnUse" width="1.8" height="1.8"><circle cx="0.45" cy="0.5" r="0.14" fill="#000"/><circle cx="1.35" cy="1.3" r="0.1" fill="#000"/><path d="M1.2 0.2 l0.3 0.35 l-0.4 0.05z" fill="none" stroke="#000" stroke-width="0.06"/></pattern>' +
    '<pattern id="hins" patternUnits="userSpaceOnUse" width="2" height="1.2"><path d="M0 0.6 Q0.5 0 1 0.6 T2 0.6" fill="none" stroke="#000" stroke-width="0.08"/></pattern>' +
    '<pattern id="heps" patternUnits="userSpaceOnUse" width="0.9" height="0.9" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="0.9" stroke="#000" stroke-width="0.07"/><line x1="0.45" y1="0" x2="0.45" y2="0.9" stroke="#000" stroke-width="0.04"/></pattern>' +
    '<pattern id="hsand" patternUnits="userSpaceOnUse" width="1.4" height="1.4"><circle cx="0.3" cy="0.3" r="0.07" fill="#000"/><circle cx="1" cy="0.9" r="0.07" fill="#000"/></pattern>' +
    '<pattern id="hgrav" patternUnits="userSpaceOnUse" width="2.2" height="2.2"><circle cx="0.6" cy="0.6" r="0.35" fill="none" stroke="#000" stroke-width="0.07"/><circle cx="1.7" cy="1.6" r="0.28" fill="none" stroke="#000" stroke-width="0.07"/></pattern>' +
    '<pattern id="hwood" patternUnits="userSpaceOnUse" width="3" height="0.7"><path d="M0 0.35 Q0.75 0.1 1.5 0.35 T3 0.35" fill="none" stroke="#000" stroke-width="0.06"/></pattern>' +
    '<pattern id="hdeck" patternUnits="userSpaceOnUse" width="1.5" height="1.5"><line x1="0" y1="0" x2="1.5" y2="0" stroke="#9a9184" stroke-width="0.08"/></pattern>' +
    '</defs>';
  function frame(M, no, total, title, scale, logo) {
    var T = 0.45, s = R(20, 5, 395, 287, 'none', 0.7), x0 = 230, y0 = 237;
    s += R(x0, y0, 185, 55, '#fff', 0.6);
    var cx = [10.3, 20.2, 30.1, 44.8, 55, 65.5];
    for (var i = 1; i < 11; i++) s += L(x0, y0 + i * 5, x0 + 65.5, y0 + i * 5, T);
    cx.forEach(function (c, k) { s += L(x0 + c, y0, x0 + c, y0 + (k === 1 || k === 3 || k === 4 || k === 5 ? 55 : 25), T); });
    var hd = ['Изм.', 'Колуч.', 'Лист', '№Док.', 'Подп.', 'Дата'], px = 0;
    hd.forEach(function (h, k) { s += Tx(x0 + (px + cx[k]) / 2, y0 + 23.6, h, 1.9, 'middle'); px = cx[k]; });
    s += Tx(x0 + 0.6, y0 + 33.7, 'Выполнил:', 2.1) + Tx(x0 + 21, y0 + 33.7, BR().name.slice(0, 20), 2.1);
    var xr = x0 + 65.5;
    s += L(xr, y0 + 10, x0 + 185, y0 + 10, 0.6) + L(xr, y0 + 25, x0 + 185, y0 + 25, 0.6) + L(xr, y0 + 40, x0 + 185, y0 + 40, 0.6) + L(x0 + 135, y0 + 25, x0 + 135, y0 + 55, 0.6);
    s += Tx(x0 + 125, y0 + 6.8, (M.title.length > 34 ? M.title.slice(0, 33) + '…' : M.title) + ' · ' + a1(M.total) + ' м²', 4.2, 'middle');
    s += Tx(x0 + 125, y0 + 18.6, 'Код ' + M.code + ' · ' + M.date + (M.cfg.address ? ' · ' + M.cfg.address : ''), 2.3, 'middle', null, '#444');
    s += L(x0 + 150, y0 + 25, x0 + 150, y0 + 40, T) + L(x0 + 165, y0 + 25, x0 + 165, y0 + 40, T) + L(x0 + 135, y0 + 30, x0 + 185, y0 + 30, T);
    s += Tx(x0 + 142.5, y0 + 28.8, 'Стадия', 2.4, 'middle') + Tx(x0 + 157.5, y0 + 28.8, 'Лист', 2.4, 'middle') + Tx(x0 + 175, y0 + 28.8, 'Листов', 2.4, 'middle');
    s += Tx(x0 + 142.5, y0 + 36.6, 'ЭП', 3.4, 'middle') + Tx(x0 + 157.5, y0 + 36.3, String(no).padStart(2, '0'), 2.8, 'middle') + Tx(x0 + 175, y0 + 36.3, String(total), 2.8, 'middle');
    s += Tx(x0 + 100.25, y0 + 34, 'Индивидуальный дом', 3.4, 'middle');
    var tl = wrap(title, 30), ty0 = y0 + 48.6 - (tl.length - 1) * 2 - (scale ? 1.6 : 0);
    tl.forEach(function (t, k) { s += Tx(x0 + 100.25, ty0 + k * 4, t, 3.4, 'middle'); });
    if (scale) s += Tx(x0 + 100.25, ty0 + tl.length * 4, scale, 2.3, 'middle', null, '#444');
    if (logo) s += '<image href="' + logo + '" x="' + (x0 + 135.6) + '" y="' + (y0 + 40.6) + '" width="14" height="14" preserveAspectRatio="xMidYMid meet"/>';
    var bn = BR().name.toUpperCase(); s += Tx(x0 + 150.5, y0 + 49.2, bn.length > 16 ? bn.slice(0, 15) + '…' : bn, bn.length > 12 ? 2.9 : 3.7) + Tx(x0 + 153, y0 + 53.4, BR().phone, 2);
    return s;
  }
  function roomTable(x, y, rows, total) {
    var c = [12, 56, 24], W = 92, hh = 12, rh = 7.5, T = 0.45, s = '';
    var vl = function (yy, h, w) { return L(x + c[0], yy, x + c[0], yy + h, w) + L(x + c[0] + c[1], yy, x + c[0] + c[1], yy + h, w); };
    s += R(x, y, W, hh, '#fff', T) + vl(y, hh, T) + Tx(x + c[0] / 2, y + 7.6, '№', 3.6, 'middle') + Tx(x + c[0] + c[1] / 2, y + 7.6, 'Наименование', 3.6, 'middle') + Tx(x + W - c[2] / 2, y + 7.6, 'Площадь', 3.6, 'middle');
    rows.forEach(function (r, i) { var yy = y + hh + i * rh; s += R(x, yy, W, rh, 'none', T) + vl(yy, rh, T) + Tx(x + c[0] / 2, yy + 5.2, String(i + 1), 3, 'middle') + Tx(x + c[0] + 1.5, yy + 5.2, r[0], 3) + Tx(x + W - 2, yy + 5.2, r[1].toFixed(2), 3, 'end'); });
    var yt = y + hh + rows.length * rh;
    s += R(x, yt, W, 6, 'none', 0.2) + vl(yt, 6, 0.2) + Tx(x + W - 2, yt + 4.3, total.toFixed(2) + ' м²', 3, 'end');
    return s;
  }
  function gtable(x, y, cols, head, rows, fs) {
    fs = fs || 2.5;
    var T = 0.4, s = '', W = cols.reduce(function (a, b) { return a + b; }, 0), hh = 9;
    var vl = function (yy, h) { var o = '', cx = x; cols.forEach(function (c, i) { if (i) o += L(cx, yy, cx, yy + h, T); cx += c; }); return o; };
    s += R(x, y, W, hh, '#fff', T) + vl(y, hh);
    var cx = x; head.forEach(function (t, i) { s += Tx(cx + cols[i] / 2, y + 6, t, fs + 0.5, 'middle'); cx += cols[i]; });
    var yy = y + hh;
    rows.forEach(function (r) {
      var parts = r.map(function (v, i) { return wrap(v, Math.max(3, Math.floor((cols[i] - 3) / (fs * 0.55)))); });
      var n = Math.max.apply(null, parts.map(function (p) { return p.length; })), h = Math.max(6.5, n * fs * 1.3 + 2.8);
      s += R(x, yy, W, h, 'none', T) + vl(yy, h);
      var cx2 = x; parts.forEach(function (p, i) { p.forEach(function (q, k) { s += Tx(cx2 + 1.5, yy + 1.4 + fs + k * fs * 1.3, q, fs); }); cx2 += cols[i]; });
      yy += h;
    });
    return { s: s, bot: yy };
  }
  function stack(x, y, w, lines, fs) {
    fs = fs || 3.1;
    var lh = fs * 1.5, n = Math.max(8, Math.floor(w / (fs * 0.56))), out = '', yy = y, first = null;
    lines.forEach(function (ln) { wrap(ln, n).forEach(function (p) { yy += lh; out += Tx(x + 0.6, yy - lh * 0.3, p, fs); }); out += L(x, yy, x + w, yy, 0.2); if (first == null) first = yy; });
    out += L(x, first, x, yy, 0.2);
    return { s: out, bot: yy, h: yy - y };
  }
  function stackBottom(x, yBot, w, lines, fs) { var t = stack(x, 0, w, lines, fs); return stack(x, yBot - t.h, w, lines, fs); }
  function leader(list, x, tx0, ty0) { return Pth('M' + f(x) + ' ' + f(list.bot) + ' L' + f(tx0) + ' ' + f(list.bot) + ' L' + f(tx0) + ' ' + f(ty0), 'none', 0.2) + C(tx0, ty0, 0.5, '#000'); }

  /* ---------- размерные цепочки, оси, отметки ---------- */
  function chainH(pts, y, yObj, tx) {
    var s = '', x0 = tx(pts[0]), x1 = tx(pts[pts.length - 1]);
    s += L(x0 - 2, y, x1 + 2, y, 0.13);
    pts.forEach(function (p, i) {
      var x = tx(p);
      if (yObj != null) s += L(x, yObj, x, y + (yObj > y ? -1.5 : 1.5), 0.1);
      s += L(x - 0.9, y + 0.9, x + 0.9, y - 0.9, 0.35);
      if (i) { var xa = tx(pts[i - 1]), mid = (xa + x) / 2, val = thou(p - pts[i - 1]), small = (x - xa) < val.length * 1.25; s += Tx(mid, y - (small && i % 2 ? 3.4 : 0.8), val, 2.1, 'middle'); }
    });
    return s;
  }
  function chainV(pts, x, xObj, ty) {
    var s = '', y0 = ty(pts[0]), y1 = ty(pts[pts.length - 1]);
    s += L(x, y0 - 2, x, y1 + 2, 0.13);
    pts.forEach(function (p, i) {
      var y = ty(p);
      if (xObj != null) s += L(xObj, y, x + (xObj > x ? -1.5 : 1.5), y, 0.1);
      s += L(x - 0.9, y + 0.9, x + 0.9, y - 0.9, 0.35);
      if (i) { var ya = ty(pts[i - 1]), mid = (ya + y) / 2, val = thou(p - pts[i - 1]); s += Tx(x - 0.8, mid, val, 2.1, 'middle', null, null, -90); }
    });
    return s;
  }
  function bubble(x, y, t) { return C(x, y, 3.6, '#fff', 0.3) + Tx(x, y + 1.25, t, 3.4, 'middle'); }
  function levelMark(x, y, xFrom, text, left) {
    var s = '';
    if (xFrom != null) s += L(xFrom, y, x, y, 0.1);
    s += Pth('M' + f(x - 1.3) + ' ' + f(y - 2.2) + ' L' + f(x) + ' ' + f(y) + ' L' + f(x + 1.3) + ' ' + f(y - 2.2), 'none', 0.18);
    s += L(x, y - 2.2, x + (left ? -12 : 12), y - 2.2, 0.18) + L(x, y, x, y - 2.2, 0.18);
    s += Tx(x + (left ? -11.5 : 0.6), y - 2.8, text, 2.4);
    return s;
  }
  function callout(ax, ay, bx, by, wd, lines, title) {
    var s = '', h = 3.6, yy = by;
    if (title) { s += Tx(bx, yy - 1, title, 2.4, null, 700); }
    var ex = ax < bx ? bx : bx + wd;
    s += L(ax, ay, ex, by, 0.13) + C(ax, ay, 0.45, '#000');
    lines.forEach(function (ln) {
      wrap(ln, Math.floor(wd / 1.12)).forEach(function (part, k) { yy += h; s += Tx(bx + (k ? 2 : 0), yy - 0.9, part, 2.1); if (k) {} });
      s += L(bx, yy, bx + wd, yy, 0.1);
    });
    return s;
  }
  function soil(x0, x1, y) { var s = L(x0, y, x1, y, 0.35); for (var x = x0 + 1; x < x1; x += 2.2) s += L(x, y + 0.2, x - 1.4, y + 1.6, 0.13); return s; }
  function fmark(x, y, xFrom, text) { return L(xFrom, y, x + 4, y, 0.18) + Pth('M' + f(x - 1.8) + ' ' + f(y - 3) + ' L' + f(x) + ' ' + f(y) + ' L' + f(x + 1.8) + ' ' + f(y - 3), 'none', 0.22) + L(x, y, x, y - 5, 0.22) + L(x, y - 5, x + 19, y - 5, 0.22) + Tx(x + 0.8, y - 5.8, text, 3.9); }
  function nodesSheet(M) {
    var s = '', cfg = M.cfg, coreT = M.core.t, tO = M.tOut;
    var box = function (x, y, w, h, title, sub) { return R(x, y, w, h, 'none', 0.25) + Tx(x + 2, y - 2.5, title, 3, null, 700) + Tx(x + w - 2, y - 2.5, sub, 2.2, 'end', null, '#444'); };
    var mk = function (x, y, n) { return C(x, y, 1.7, '#fff', 0.2) + Tx(x, y + 0.7, String(n), 1.9, 'middle', 700); };
    var list = function (x, y, items) { var out = '', yy = y; items.forEach(function (t, i) { var p = wrap(t, 58); out += mk(x + 2, yy - 0.7, i + 1); p.forEach(function (q, k) { out += Tx(x + 5.5, yy + k * 3, q, 2); }); yy += p.length * 3 + 1.6; }); return out; };
    var core = M.ext.filter(function (l) { return l.core; })[0].n;
    /* узел 1 */
    var bx = 24, by = 22, sc = 1 / 20;
    s += box(bx, by, 124, 205, 'Узел 1. Цоколь и отмостка', 'М 1:20');
    var X0 = bx + 12 + (tO + 1000) * sc, Y0 = by + 12 + 800 * sc;
    var px = function (mm) { return X0 + mm * sc; }, py = function (mm) { return Y0 - mm * sc; };
    var gnd = M.ground * 1000, right = coreT + 10 + 560;
    var at = cfg.apronType.id, apL = { concrete: [['Бетон B15 с сеткой 100 мм', 100, 'hcon'], ['Щебень 150 мм', 150, 'hgrav']], paver: [['Тротуарная плитка 60 мм', 60, 'hbr'], ['ЦПС 30 мм', 30, 'hsand'], ['Песок 100 мм', 100, 'hsand'], ['Щебень 150 мм', 150, 'hgrav']], stone: [['Натуральный камень 40 мм на ЦПС', 40, 'hbr'], ['Бетон 80 мм', 80, 'hcon'], ['Щебень 150 мм', 150, 'hgrav']], gravel: [['Гравий 100 мм', 100, 'hgrav'], ['Геотекстиль', 3, null], ['Песок 100 мм', 100, 'hsand']] }[at] || [];
    s += R(px(-tO - 200), py(-370), (tO + right + 200) * sc, 300 * sc, 'url(#hsand)', 0.13);
    s += R(px(-tO), py(-320), (tO + right) * sc, 50 * sc, 'url(#heps)', 0.2);
    s += R(px(-tO), py(-70), (tO + right) * sc, 250 * sc, 'url(#hcon)', 0.35);
    var yA = gnd + 20, xA0 = -tO - 900;
    apL.forEach(function (l) { s += R(px(xA0), py(yA), 900 * sc, Math.max(l[1], 6) * sc, l[2] ? 'url(#' + l[2] + ')' : '#fff', 0.18); yA -= l[1]; });
    s += soil(px(-tO - 1000), px(xA0), py(gnd));
    s += R(px(0), py(800), coreT * sc, 870 * sc, 'url(#hb)', 0.35) + R(px(coreT), py(800), 10 * sc, 800 * sc, '#fff', 0.15);
    var xL = -tO; M.ext.forEach(function (l) { if (!l.core && xL < 0) s += R(px(xL), py(800), l.t * sc, 870 * sc, l.h ? 'url(#' + l.h + ')' : '#fff', 0.18); xL += l.t; });
    s += L(px(0), py(-67), px(coreT), py(-67), 0.6);
    s += R(px(coreT + 10), py(-20), 560 * sc, 50 * sc, '#ece9e3', 0.15) + R(px(coreT + 10), py(0), 560 * sc, 20 * sc, '#d6d0c5', 0.15);
    s += L(px(right), py(800), px(right), py(-600), 0.13, '#000', '2 1');
    s += levelMark(px(coreT + 260), py(0), null, '±0.000') + levelMark(px(-tO - 700), py(gnd), null, lvl(M.ground), false);
    var p1 = [[px(coreT / 2), py(450)], [px(-tO / 2), py(300)], [px(coreT / 2), py(-67)], [px(coreT + 300), py(-30)], [px(250), py(-200)], [px(250), py(-345)], [px(250), py(-520)], [px(-tO - 450), py(gnd - 60)], [px(-tO / 2 - 4), py(-120)]];
    p1.forEach(function (p, i) { s += mk(p[0], p[1], i + 1); });
    s += list(bx + 3, by + 108, [core, M.ext[0].n, 'Отсечная гидроизоляция — 2 слоя наплавляемого материала', 'Пол: чистовое покрытие 20 мм, выравнивающая стяжка 50 мм', 'Монолитная ж/б плита 250 мм, бетон М350', 'ЭППС 50 мм под плитой', 'Песчаная подготовка 300 мм (по геологии)', 'Отмостка шириной 900 мм, уклон 2% от дома: ' + apL.map(function (l) { return l[0]; }).join(', ') + '. Цвет «' + cfg.apronColor.label + '»', 'Цоколь: защитно-декоративная штукатурка «' + cfg.plinth.label + '»']);
    /* узел 2 */
    if (M.flat) {
      var fx = 154, fy = 22, fs = 1 / 20;
      s += box(fx, fy, 124, 205, 'Узел 2. Парапет плоской кровли', 'М 1:20');
      var PX = fx + 50, PY = fy + 95, fpx = function (mm) { return PX + mm * fs; }, fpy = function (mm) { return PY - mm * fs; };
      s += R(fpx(0), fpy(900), coreT * fs, 1500 * fs, 'url(#hb)', 0.35) + R(fpx(-tO), fpy(900), tO * fs, 1500 * fs, '#fff', 0.18);
      s += R(fpx(coreT), fpy(0), 1300 * fs, 200 * fs, 'url(#hcon)', 0.35) + R(fpx(coreT), fpy(151), 1300 * fs, 150 * fs, 'url(#hins)', 0.2) + R(fpx(coreT), fpy(211), 1300 * fs, 60 * fs, 'url(#hins)', 0.15);
      s += L(fpx(coreT), fpy(213), fpx(coreT + 1300), fpy(213), 0.45) + L(fpx(coreT), fpy(213), fpx(coreT), fpy(700), 0.45);
      s += R(fpx(-tO - 40), fpy(940), (coreT + tO + 80) * fs, 40 * fs, '#555', 0.2);
      var p2f = [[fpx(coreT / 2), fpy(500)], [fpx(coreT + 600), fpy(100)], [fpx(coreT + 600), fpy(170)], [fpx(coreT + 600), fpy(240)], [fpx(coreT + 30), fpy(600)], [fpx(coreT / 2), fpy(925)]];
      p2f.forEach(function (p, i) { s += mk(p[0], p[1], i + 1); });
      s += list(fx + 3, fy + 108, [core, 'Монолитная ж/б плита 200 мм (по расчёту)', 'Теплоизоляция PIR 150 мм', 'Разуклонка PIR 30–90 мм', M.roofL[0][0] + ' с заведением на парапет 300 мм', 'Парапетный отлив из оцинкованной стали в цвет кровли']);
    } else {
    var cx = 154, cy = 22;
    s += box(cx, cy, 124, 205, 'Узел 2. Карниз', 'М 1:20');
    var X2 = cx + 12 + 1100 * sc, Y2 = cy + 12 + 2250 * sc;
    var qx = function (mm) { return X2 + mm * sc; }, qy = function (mm) { return Y2 - mm * sc; };
    var tg = Math.tan(M.alpha * Math.PI / 180), ca = Math.cos(M.alpha * Math.PI / 180), ov = Math.max(600, -M.eN);
    s += R(qx(0), qy(900), coreT * sc, 400 * sc, 'url(#hb)', 0.35) + L(qx(-tO - 40), qy(500), qx(coreT + 50), qy(500), 0.13, '#000', '1.5 0.8');
    s += R(qx(0), qy(1150), coreT * sc, 250 * sc, 'url(#hcon)', 0.35) + R(qx(115), qy(1300), 150 * sc, 150 * sc, 'url(#hwood)', 0.3);
    var xL2 = -tO; M.ext.forEach(function (l) { if (!l.core && xL2 < 0) s += R(qx(xL2), qy(1150), l.t * sc, 650 * sc, l.h ? 'url(#' + l.h + ')' : '#fff', 0.18); xL2 += l.t; });
    s += R(qx(coreT), qy(1150), 10 * sc, 650 * sc, '#fff', 0.15);
    var bX = 190, bY = 1300, ue = (-ov - bX) / ca, ui = (coreT + 600 - bX) / ca, ux = (-tO - bX) / ca, uw = (coreT + 10 - bX) / ca;
    var U = function (mm) { return mm * sc; };
    var g = '<g transform="translate(' + f(qx(bX)) + ' ' + f(qy(bY)) + ') rotate(' + f(-M.alpha) + ')">';
    g += R(U(ue), -U(200), U(ui - ue), U(200), 'url(#hins)', 0.3) + R(U(ue), -U(200), U(ux - ue), U(200), 'url(#hwood)', 0.3);
    var yv = 200;
    M.roofL.slice(0, M.roofL.length - 5).reverse().forEach(function (l) { var t = Math.max(l[1], 5); g += R(U(ue), -U(yv + t), U(ui - ue), U(t), /Контробрешётка|Обрешётка|Фанера|ОСП/.test(l[0]) ? 'url(#hwood)' : /кровля|черепица/i.test(l[0]) ? '#3a3a3a' : '#fff', 0.18); yv += t; });
    g += R(U(uw), 0, U(ui - uw), U(50), 'url(#hins)', 0.15) + R(U(uw), U(51), U(ui - uw), U(20), 'url(#hwood)', 0.15) + R(U(uw), U(71), U(ui - uw), U(10), '#fff', 0.15);
    g += '</g>';
    s += g;
    var yAt = function (x, v) { return bY + (x - bX) * tg + v / ca; };
    var linY = yAt(-ov, 0);
    s += R(qx(-ov), qy(linY), (ov - tO) * sc, 22 * sc, cfg.lining.color, 0.25);
    s += Pth('M' + f(qx(-ov - 10)) + ' ' + f(qy(yAt(-ov, yv) - 40)) + ' a' + f(70 * sc) + ' ' + f(70 * sc) + ' 0 0 0 ' + f(-140 * sc) + ' 0', 'none', 0.4);
    var sgx = -ov + 350, sgy = yAt(sgx, yv) + 70;
    s += L(qx(sgx), qy(sgy - 70), qx(sgx), qy(sgy), 0.3) + C(qx(sgx), qy(sgy), 1, '#fff', 0.3) + C(qx(sgx + 120), qy(sgy + 120 * tg), 1, '#fff', 0.3);
    s += L(qx(coreT + 600), qy(1300), qx(coreT + 600), qy(2250), 0.13, '#000', '2 1');
    var p2 = [[qx(200), qy(yAt(200, yv - 5))], [qx(330), qy(yAt(330, 215))], [qx(450), qy(yAt(450, 100))], [qx(190), qy(1225)], [qx(190), qy(1025)], [qx(-ov / 2), qy(linY - 30)], [qx(-ov - 80), qy(yAt(-ov, yv) - 90)], [qx(sgx), qy(sgy + 60)], [qx(190), qy(700)], [qx(coreT + 400), qy(yAt(coreT + 400, 0) - 60)]];
    p2.forEach(function (p, i) { s += mk(p[0], p[1], i + 1); });
    s += list(cx + 3, cy + 108, [M.roofL[0][0], 'Контробрешётка 50 мм, мембрана DELTA', 'Стропила 50×200 мм с утеплителем 200 мм', 'Мауэрлат 150×150 мм, антисептированный', M.core.belt, 'Подшивка свесов «' + cfg.lining.label + '» с вентиляционным зазором', 'Водосточная система в цвет кровли «' + cfg.roof.label + '»', 'Снегозадержатель трубчатый в цвет кровли', core, 'Утеплитель 50 мм поперёк стропил, пароизоляция Альфа Барьер 4.0, обрешётка 20 мм, отделка']);
    }
    /* узел 3 */
    var nx = 284, ny = 22, s3 = 1 / 5;
    s += box(nx, ny, 126, 205, 'Узел 3. Примыкание окна', 'М 1:5, план');
    var X3 = nx + 58, Y3 = ny + 14 + (coreT + 10) * s3;
    var wx = function (mm) { return X3 + mm * s3; }, wy = function (mm) { return Y3 - mm * s3; };
    s += R(wx(0), wy(coreT), 300 * s3, coreT * s3, 'url(#hb)', 0.35) + R(wx(0), wy(coreT + 10), 300 * s3, 10 * s3, '#fff', 0.18);
        s += R(wx(0), wy(0), 300 * s3, tO * s3, M.fk === 'plaster' ? '#fff' : 'url(#hbr)', 0.18);
    var fy0 = Math.round(coreT * 0.62), fy1 = fy0 - 70;
    s += R(wx(-20), wy(fy0), 20 * s3, 70 * s3, '#f1d39b', 0.15);
    s += R(wx(-20), wy(fy0 + 3), 20 * s3, 3 * s3, '#222') + R(wx(-20), wy(fy1), 20 * s3, 3 * s3, '#777');
    s += R(wx(-85), wy(fy0 + 10), 65 * s3, 80 * s3, cfg.frames.color, 0.35);
    s += R(wx(-260), wy(fy0 - 8), 175 * s3, 44 * s3, '#f4f8fa', 0.15);
    [-12, -26, -40].forEach(function (o) { s += L(wx(-260), wy(fy0 + o), wx(-85), wy(fy0 + o), 0.12); });
    s += R(wx(-10), wy(coreT + 10), 10 * s3, (coreT + 10 - fy0 - 10) * s3, '#eee', 0.15);
    s += R(wx(-10), wy(fy1 - 10), 10 * s3, (fy1 - 10 + tO) * s3, '#eee', 0.15);
    s += Tx(wx(-150), wy(coreT + 25), 'помещение', 2, 'middle', null, '#666') + Tx(wx(-150), wy(-tO) + 5, 'улица', 2, 'middle', null, '#666');
    var p3 = [[wx(-52), wy(fy0 - 30)], [wx(-190), wy(fy0 - 18)], [wx(-10), wy(fy0 - 35)], [wx(-10), wy(fy0 + 2)], [wx(-10), wy(fy1 - 1)], [wx(-5), wy(coreT - 30)], [wx(-5), wy(fy1 - 40)], [wx(170), wy(coreT / 2)]];
    p3.forEach(function (p, i) { s += mk(p[0], p[1], i + 1); });
    s += list(nx + 3, ny + 108, ['ПВХ-профиль REHAU Intelio 80, цвет «' + cfg.frames.label + '»', 'Энергосберегающий стеклопакет', 'Монтажный шов по ГОСТ 30971-2012 — центральный слой: монтажная пена', 'Внутренний слой — пароизоляционная лента', 'Наружный слой — ПСУЛ', 'Внутренний откос — штукатурка', 'Наружный откос — ' + (M.fk === 'plaster' ? 'фасадная штукатурка' : 'в материале облицовки'), core]);
    s += Tx(nx + 3, ny + 196, 'Узлы принципиальные, для эскизной стадии.', 2.1, null, null, '#444') + Tx(nx + 3, ny + 199.5, 'Сечения и крепёж — по расчёту в рабочем проекте.', 2.1, null, null, '#444');
    return s;
  }
  function winSketch(x, y, w, h, scheme, color) {
    var s = R(x, y, w, h, color, 0.35) + R(x + 1.1, y + 1.1, w - 2.2, h - 2.2, '#fff', 0.2);
    var xi = x + 1.1, yi = y + 1.1, wi = w - 2.2, hi = h - 2.2, ln = function (ax, ay, bx, by) { return L(ax, ay, bx, by, 0.15); };
    var sash = function (a, b, hingeLeft) { var hx = hingeLeft ? a : b, ox = hingeLeft ? b : a; return ln(ox, yi, hx, yi + hi / 2) + ln(hx, yi + hi / 2, ox, yi + hi) + ln(a, yi + hi, (a + b) / 2, yi) + ln((a + b) / 2, yi, b, yi + hi); };
    if (scheme === 'win2' || scheme === 'door2') { var m = xi + wi / 2; s += R(m - 0.6, yi, 1.2, hi, color, 0) + sash(xi, m - 0.6, true) + sash(m + 0.6, xi + wi, false); }
    else if (scheme === 'win1') s += sash(xi, xi + wi, false);
    else if (scheme === 'win3') { var t1 = xi + wi / 3, t2 = xi + 2 * wi / 3; s += R(t1 - 0.6, yi, 1.2, hi, color, 0) + R(t2 - 0.6, yi, 1.2, hi, color, 0) + sash(xi, t1 - 0.6, true) + sash(t2 + 0.6, xi + wi, false); }
    else if (scheme === 'tilt') s += ln(xi, yi + hi, xi + wi / 2, yi) + ln(xi + wi / 2, yi, xi + wi, yi + hi);
    else if (scheme === 'roof') s += ln(xi + wi / 2, yi, xi + wi, yi + hi / 2) + ln(xi + wi, yi + hi / 2, xi + wi / 2, yi + hi) + ln(xi + wi / 2, yi + hi, xi, yi + hi / 2) + ln(xi, yi + hi / 2, xi + wi / 2, yi);
    else if (scheme === 'door') s += ln(xi + wi, yi, xi, yi + hi / 2) + ln(xi, yi + hi / 2, xi + wi, yi + hi);
    return s;
  }
  function sym2d(cx, cy, w, roof) {
    if (roof) return R(cx - 3, cy - 4, 6, 8, 'none', 0.25) + Pth('M' + f(cx) + ' ' + f(cy - 3.2) + ' L' + f(cx + 2.2) + ' ' + f(cy) + ' L' + f(cx) + ' ' + f(cy + 3.2) + ' L' + f(cx - 2.2) + ' ' + f(cy) + ' Z', 'none', 0.2);
    var x0 = cx - w / 2;
    return L(x0, cy - 2.2, x0 + w, cy - 2.2, 0.25) + L(x0, cy + 2.2, x0 + w, cy + 2.2, 0.25) + L(x0, cy - 0.5, x0 + w, cy - 0.5, 0.15) + L(x0, cy + 0.5, x0 + w, cy + 0.5, 0.15) + L(x0, cy - 2.2, x0, cy + 2.2, 0.25) + L(x0 + w, cy - 2.2, x0 + w, cy + 2.2, 0.25);
  }
  function catalog(title, cx, y, lw, cw, marks, rows) {
    var tw = lw + cw * marks.length, x = cx - tw / 2, T = 0.4, s = R(x, y, tw, 13, '#fff', T) + Tx(cx, y + 8.3, title, 3.6, 'middle', 700), yy = y + 13;
    rows.forEach(function (r) {
      var h = r[1]; s += R(x, yy, tw, h, 'none', T) + L(x + lw, yy, x + lw, yy + h, T);
      var lab = wrap(r[0], Math.floor(lw / 1.7)); lab.forEach(function (p, k) { s += Tx(x + 1.5, yy + h / 2 + 1.1 - (lab.length - 1) * 1.7 + k * 3.4, p, 3, null, 700); });
      marks.forEach(function (mk, i) {
        var c0 = x + lw + i * cw; if (i) s += L(c0, yy, c0, yy + h, T);
        var v = r[2](mk, c0, yy, cw, h);
        if (typeof v === 'string') { var pp = wrap(v, Math.floor(cw / 1.45)); pp.forEach(function (p, k) { s += Tx(c0 + cw - 1.5, yy + h / 2 + 1 - (pp.length - 1) * 1.5 + k * 3, p, 2.7, 'end'); }); }
        else if (v && v.svg) s += v.svg;
      });
      yy += h;
    });
    return s;
  }
  /* бренд бригады: имя, телефон, префикс номера и логотип (PNG data URL) задаёт приложение — window.OT_BRAND */
  function BR() { var b = window.OT_BRAND || {}; return { name: b.name || 'Строительная компания', phone: b.phone || '', prefix: b.prefix || 'ПР', logo: b.logoPng || null }; }
  function getLogo() { return Promise.resolve(BR().logo); }
  /* ===================== общий генератор по модели конструктора (OTGen) ===================== */
  var PLINTH = 0.3, GSOP = 4551, R_WALL = 0.00035 * GSOP + 1.4, R_ROOF = 0.0005 * GSOP + 2.2;
  var MIN_SLOPE = { 'standing-seam': 12, 'metal-tile': 14, 'shingle': 12 };
  var COVER_ID = { seam: 'standing-seam', metal: 'metal-tile', shingle: 'shingle' };
  var COVER_LABEL = { 'standing-seam': 'Фальц · Grand Line', 'metal-tile': 'Металлочерепица · Grand Line', 'shingle': 'Гибкая черепица · ТЕХНОНИКОЛЬ Shinglas' };
  /* подписи отделок — та же палитра, что в конструкторе (MATS), цвет → название */
  var MATS = {
    door: [['graphite', 'Графит', '#3A3B3D'], ['anthracite', 'Антрацит RAL 7016', '#383E42'], ['black', 'Чёрная', '#1F1F20'], ['oak', 'Под дерево — золотой дуб', '#9C6A3C'], ['walnut', 'Орех', '#5C3D29'], ['white', 'Белая', '#EDEBE6']],
    flatCover: [['membrane', 'ПВХ-мембрана · LOGICROOF', '#4B4C4E'], ['bitumen', 'Наплавляемая · ТЕХНОНИКОЛЬ', '#2E2F31'], ['gravel', 'Балласт · гравий', '#9A968E'], ['green', 'Зелёная кровля', '#5E6B45']],
    facade: [['ivory', 'Молочный', '#E8E3D8'], ['white', 'Белый', '#F1EEE7'], ['sand', 'Песочный', '#D4C4AF'], ['taupe', 'Тауп', '#B8ADA0'], ['grey', 'Серый', '#939592'], ['dark', 'Графит', '#515553'], ['terracotta', 'Терракота', '#A5664C'], ['bordeaux', 'Бордо', '#6E3A36'], ['olive', 'Оливковый', '#7C7B63'], ['slate', 'Графитово-синий', '#4E5862'], ['b-napoli', 'ЛСР Неаполь · белый', '#E6E2DA'], ['b-montblanc', 'Богандинский Монблан 02/1 · светло-бежевый', '#D8C7A8'], ['b-praga', 'ЛСР Прага · светло-коричневый флэш', '#A9785A'], ['b-munich', 'ЛСР Мюнхен · коричневый', '#6F4535'], ['b-porto', 'ЛСР Порту · тёмно-красный винтаж', '#7B3A2D'], ['b-graphite', 'ЛСР · графитовый гладкий', '#4B4B4C'], ['b-reykjavik', 'ЛСР Рейкьявик · чёрный ангоб', '#2F2E2D'], ['s-limestone', 'Известняк · светлый', '#D9D2C3'], ['s-sandstone', 'Песчаник · бежевый', '#C2A882'], ['s-travertine', 'Травертин · тёплый', '#B89A78'], ['s-slate', 'Сланец · серый', '#6E6D69'], ['s-quartzite', 'Кварцит · графит', '#45443F']],
    roof: [['graphite', 'Графит · RAL 7024', '#474A51'], ['anthracite', 'Антрацит · RAL 7016', '#383E42'], ['brown', 'Шоколад · RAL 8017', '#45322E'], ['black', 'Чёрный · RAL 9005', '#1F1F20'], ['greybrown', 'Серо-коричневый · RAL 8019', '#403A3A'], ['terracotta', 'Терракота · RAL 8004', '#8F4E35'], ['wine', 'Красное вино · RAL 3005', '#5E2129'], ['oxred', 'Оксидно-красный · RAL 3009', '#642424'], ['moss', 'Зелёный мох · RAL 6005', '#2F4538'], ['grey', 'Серый · RAL 7004', '#8E918B'], ['sh-platina', 'Кантри · платина антрацит', '#3B3C3F'], ['sh-grey', 'Кантри · серый базальт', '#5E6062'], ['sh-brown', 'Кантри · коричневый базальт', '#4D3A2F'], ['sh-bronze', 'Кантри · бронза базальт', '#6A4A30'], ['sh-shungit', 'Самба · шунгит', '#2A2A2B'], ['sh-red', 'Финская Соната · красный', '#7B3428'], ['sh-green', 'Финская Соната · зелёный', '#3A5140']],
    frames: [['anthracite', 'Антрацит · RAL 7016', '#34383B'], ['white', 'Белый', '#E9E5DC'], ['bronze', 'Золотой дуб · Renolit 2178001', '#9C6A3C'], ['walnut', 'Орех · Renolit 2052090', '#5C3D29'], ['moredub', 'Морёный дуб · Renolit 2052089', '#4A3527']],
    lining: [['wood', 'Дерево', '#B08458'], ['white', 'Тёплый белый', '#E9E5DC'], ['graphite', 'Графит', '#3B3E41']],
    plinth: [['grey', 'Серый', '#8E8A83'], ['graphite', 'Графит', '#4D4B48'], ['sand', 'Песочный', '#B7AA94'], ['brown', 'Коричневый', '#6E5A4A']],
    deck: [['larch', 'Лиственница', '#A87A4E'], ['wpc-brown', 'ДПК · коричневый', '#6B4A35'], ['wpc-grey', 'ДПК · серый', '#7A766E'], ['thermo', 'Термоясень', '#6E4A30'], ['wpc-graphite', 'ДПК · графит', '#46433F'], ['wpc-black', 'ДПК · чёрный', '#2B2926'], ['tile', 'Керамогранит · серый', '#9D978C'], ['tile-sand', 'Керамогранит · бежевый', '#C6B69C'], ['tile-light', 'Керамогранит · светлый камень', '#C9C5BC'], ['tile-dark', 'Керамогранит · антрацит', '#4A4845'], ['tile-black', 'Керамогранит · чёрный', '#2C2B2A'], ['concrete', 'Бетон', '#A6A29A']],
    apronType: [['concrete', 'Бетон'], ['paver', 'Тротуарная плитка'], ['stone', 'Натуральный камень'], ['gravel', 'Гравий']],
    apronColor: [['grey', 'Серый', '#9A968E'], ['graphite', 'Графит', '#5A5853'], ['sand', 'Песочный', '#C4B49A'], ['brown', 'Коричневый', '#7D6350']]
  };
  function byColor(g, color, dflt) { var c = String(color || '').toUpperCase(), o = (MATS[g] || []).filter(function (x) { return x[2] && x[2].toUpperCase() === c; })[0]; return o ? o[1] : dflt; }
  function byId(g, id, dflt) { var o = (MATS[g] || []).filter(function (x) { return x[0] === id; })[0]; return o ? o[1] : dflt; }
  var LETTERS = 'АБВГДЕЖИКЛМНПРСТУФШЭЮЯ'.split('');
  var SHORT = { ensuite: 'С/у', bath: 'Санузел', wc: 'Гост. с/у', laundry: 'Постир.', dressing: 'Гардер.', storage: 'Кладов.', boiler: 'Котельн.', entry: 'Прихожая', corr: 'Коридор' };

  function inPoly(pts, x, y) { var c = false; for (var i = 0, j = pts.length - 1; i < pts.length; j = i++) { var a = pts[i], b = pts[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
  function polyArea(pts) { var s = 0; for (var i = 0; i < pts.length; i++) { var a = pts[i], b = pts[(i + 1) % pts.length]; s += a[0] * b[1] - b[0] * a[1]; } return Math.abs(s / 2); }
  function offPoly(pts, d) { if (window.OTGen && window.OTGen.offsetPoly) return window.OTGen.offsetPoly(pts, d); return pts; }
  function bboxOf(pts) { var xs = pts.map(function (p) { return p[0]; }), ys = pts.map(function (p) { return p[1]; }); return { x0: Math.min.apply(null, xs), y0: Math.min.apply(null, ys), x1: Math.max.apply(null, xs), y1: Math.max.apply(null, ys) }; }
  function uniqSorted(a, tol) { a = a.slice().sort(function (p, q) { return p - q; }); var o = []; a.forEach(function (v) { if (!o.length || v - o[o.length - 1] > tol) o.push(v); }); return o; }
  function r3(v) { return Math.round(v * 1000) / 1000; }
  function mm(v) { return Math.round(v * 1000); }

  /* те же объёмы кровли, что строит 3D (normVols в house3d) */
  function normVols(vols) {
    vols = (vols || []).map(function (v) { return Object.assign({}, v, { ends: ['free', 'free'], lower: false }); });
    if (vols.length < 2) return vols;
    var near = function (a, b) { return Math.abs(a - b) < 0.06; };
    vols.filter(function (v) { return v.axis === 'x'; }).forEach(function (A) {
      [0, 1].forEach(function (side) {
        var ux = side ? A.x1 : A.x0;
        var B = vols.filter(function (v) { return v !== A && !v.dead && v.axis === 'y' && near(side ? v.x0 : v.x1, ux) && v.y0 <= A.y0 + 0.06 && v.y1 >= A.y1 - 0.06; })[0];
        if (!B) return;
        var sA = A.y1 - A.y0, sB = B.x1 - B.x0;
        if (sA <= sB + 0.01) { A.ends[side] = 'joined'; A.lower = true; return; }
        if (side) A.x1 = B.x1; else A.x0 = B.x0;
        var topP = A.y0 - B.y0 > 0.06, botP = B.y1 - A.y1 > 0.06;
        if (topP && !botP) { B.y1 = A.y0; B.ends[1] = 'joined'; B.lower = true; }
        else if (botP && !topP) { B.y0 = A.y1; B.ends[0] = 'joined'; B.lower = true; }
        else if (!topP && !botP) B.dead = true;
        else { vols.push(Object.assign({}, B, { y0: A.y1, ends: ['joined', B.ends[1]], lower: true })); B.y1 = A.y0; B.ends = [B.ends[0], 'joined']; B.lower = true; }
      });
    });
    return vols.filter(function (v) { return !v.dead; });
  }
  /* отметка верха кровли (над ±0.000) в точке плана; null — над точкой кровли нет */
  function roofTopFn(M) {
    var R = M.R, tn = Math.tan(M.alpha * Math.PI / 180), ov = R.ov, e = R.eave;
    if (R.type === 'flat') { var po = offPoly(M.outline, Math.max(0.02, M.flatOv)); return function (x, y) { return inPoly(po, x, y) ? e : null; }; }
    if (R.type === 'shed') {
      var poS = offPoly(M.outline, ov), ys = M.outline.map(function (p) { return p[1]; }), yA = M.shedDown < 0 ? Math.max.apply(null, ys) : Math.min.apply(null, ys);
      return function (x, y) { return inPoly(poS, x, y) ? e + (M.shedDown < 0 ? (yA - y) : (y - yA)) * tn : null; };
    }
    var hip = R.type === 'hip';
    var fns = M.vols.map(function (v) {
      var along = v.axis === 'x', U0 = along ? v.x0 : v.y0, U1 = along ? v.x1 : v.y1, V0 = along ? v.y0 : v.x0, V1 = along ? v.y1 : v.x1, Lv = V1 - V0, eL = e - ov * tn;
      var endU = function (side) {
        var u = side ? U1 : U0, sg = side ? 1 : -1, kind = v.ends[side];
        if (kind === 'joined') return { eave: u + sg * Lv / 2, hip: false };
        if (hip) return { eave: u + sg * ov, hip: true };
        return { eave: u + sg * ov, hip: false };
      };
      var A = endU(0), B = endU(1);
      return function (x, y) {
        var u = along ? x : y, w = along ? y : x;
        if (w < V0 - ov - 1e-6 || w > V1 + ov + 1e-6 || u < A.eave - 1e-6 || u > B.eave + 1e-6) return null;
        var h = eL + Math.min(w - (V0 - ov), (V1 + ov) - w) * tn;
        if (A.hip) h = Math.min(h, eL + (u - A.eave) * tn);
        if (B.hip) h = Math.min(h, eL + (B.eave - u) * tn);
        return h;
      };
    });
    return function (x, y) { var best = null; fns.forEach(function (fn) { var h = fn(x, y); if (h != null && (best == null || h > best)) best = h; }); return best; };
  }

  /* ---------- расчётная модель эскиза ---------- */
  function compute(m0, fin, o) {
    o = o || {};
    var mir = window.OTGen && window.OTGen.mirrored ? window.OTGen.mirrored(m0) : m0, m = mir;
    var R = m.roof || { type: 'gable', pitch: 25, ov: 0.5, eave: 3, ridge: 5 }, g = m.geom || {};
    fin = fin || {};
    var fac = fin.facade && typeof fin.facade === 'object' ? fin.facade : { color: fin.facade || '#E8E3D8', kind: 'plaster' };
    var fk = fac.kind === 'brick' ? 'brick' : fac.kind === 'stone' ? 'stone' : 'plaster';
    var rcRaw = fin.roofCover || 'seam', rc = COVER_ID[rcRaw] || rcRaw;
    var deck = fin.deck && typeof fin.deck === 'object' ? fin.deck : { color: fin.deck };
    var apron = fin.apron && typeof fin.apron === 'object' ? fin.apron : { type: 'concrete', color: '#9A968E' };
    var flatC = fin.flatCover && typeof fin.flatCover === 'object' ? fin.flatCover : { id: 'membrane' };
    var cfg = {
      facade: { label: byColor('facade', fac.color, 'цвет ' + fac.color), color: fac.color, kind: fk },
      roof: { label: byColor('roof', fin.roofColor, 'цвет ' + (fin.roofColor || '')), color: fin.roofColor },
      frames: { label: byColor('frames', fin.frames, 'Антрацит · RAL 7016'), color: fin.frames || '#34383B' },
      lining: { label: fin.lining && fin.lining === fin.roofColor ? 'В цвет кровли' : byColor('lining', fin.lining, 'Дерево'), color: fin.lining || '#B08458' },
      plinth: { label: byColor('plinth', fin.plinth, 'Серый') },
      deck: { label: byColor('deck', deck.color, 'Лиственница') },
      door: { label: byColor('door', fin.door, 'Графит') },
      apronType: { id: apron.type || 'concrete', label: byId('apronType', apron.type, 'Бетон') },
      apronColor: { label: byColor('apronColor', apron.color, 'Серый') },
      roofCover: { id: rc, label: COVER_LABEL[rc] || 'Фальц · Grand Line' },
      flatCover: { id: flatC.id, label: byId('flatCover', flatC.id, 'ПВХ-мембрана · LOGICROOF') },
      address: (o.address || '').trim(), client: (o.client || '').trim()
    };
    /* стена: общая толщина из конструктора, слои — по отделке фасада */
    var tW = mm(m.t || g.wallT || 0.4), ext = [], outT;
    if (fk === 'brick') { ext.push({ n: 'Облицовочный кирпич «' + cfg.facade.label + '» 120 мм, гибкие базальтопластиковые связи', t: 120, h: 'hbr' }, { n: 'Воздушный зазор 20 мм', t: 20, h: null }); outT = 140; }
    else if (fk === 'stone') { ext.push({ n: 'Облицовочный камень «' + cfg.facade.label + '» 30 мм на клеевом составе', t: 30, h: 'hbr' }, { n: 'Штукатурный слой по армирующей сетке 10 мм', t: 10, h: null }); outT = 40; }
    else { ext.push({ n: 'Фасадная штукатурная система 10 мм (базовый слой с сеткой, декоративный слой), цвет «' + cfg.facade.label + '»', t: 10, h: null }); outT = 10; }
    var coreT = Math.max(150, tW - outT - 10), core;
    if (coreT >= 370 && coreT <= 395) core = { name: 'Керамический блок Porotherm 38 Thermo', t: coreT, lambda: 0.119, belt: 'Монолитный армопояс 250 мм', kind: 'ceramic' };
    else core = { name: 'Газобетонный блок D400', t: coreT, lambda: 0.117, belt: 'Армопояс в U-блоке 250 мм', kind: 'aerated' };
    ext.push({ n: core.name + ' ' + coreT + ' мм', t: coreT, h: 'hb', core: 1 });
    ext.push({ n: 'Гипсовая штукатурка 10 мм', t: 10, h: null, key: 'plasterIn' });
    var flat = R.type === 'flat', roofL;
    if (flat) roofL = [[cfg.flatCover.id === 'bitumen' ? 'Наплавляемая кровля ТЕХНОНИКОЛЬ в 2 слоя' : cfg.flatCover.id === 'green' ? 'Зелёная кровля: субстрат, дренажный слой, мембрана' : cfg.flatCover.id === 'gravel' ? 'Гравийный балласт 50 мм по ПВХ-мембране' : 'ПВХ-мембрана LOGICROOF 1,5 мм', 12], ['Разуклонка — клиновидная теплоизоляция PIR 30–90 мм', 60], ['Теплоизоляция PIR 150 мм', 150], ['Пароизоляция', 1], ['Монолитная ж/б плита 200 мм (по расчёту)', 200]];
    else {
      roofL = [];
      if (rc === 'shingle') roofL.push(['Гибкая черепица ТЕХНОНИКОЛЬ Shinglas, «' + cfg.roof.label + '»', 5], ['Подкладочный ковёр ТЕХНОНИКОЛЬ', 2], ['ОСП-3 12 мм', 12], ['Разреженная обрешётка 25×100 мм', 25]);
      else if (rc === 'metal-tile') roofL.push(['Металлочерепица Grand Line 0,5 мм Satin, «' + cfg.roof.label + '»', 25], ['Обрешётка 25×100 мм с шагом волны', 25]);
      else roofL.push(['Кликфальц Grand Line 0,5 мм, «' + cfg.roof.label + '»', 20], ['Обрешётка 25×100 мм с зазором 20 мм', 25]);
      roofL.push(['Контробрешётка 50×50 мм (вентзазор)', 50], ['Супердиффузионная мембрана DELTA', 1], ['Стропила 50×200 мм, утеплитель UMATEX Termo 200 мм', 200], ['Утеплитель UMATEX Termo 50 мм поперёк стропил', 50], ['Пароизоляция ТехноНИКОЛЬ Альфа Барьер 4.0 фольгированная', 1], ['Обрешётка 20 мм', 20], ['Внутренняя отделка 12,5 мм', 12.5, 'finishCeil']);
    }
    var ceilL = [['Звукоизоляция — минераловатные плиты 100 мм между балками', 0], ['Балки перекрытия 50×200 мм, шаг 600 мм (по расчёту)', 200], ['Обрешётка 25×50 мм', 25], ['Подшивка ГКЛ 12,5 мм, отделка', 12.5, 'finishCeil']];
    var floorL = [['Чистовое покрытие пола 20 мм', 20, 'finishFloor'], ['Выравнивающая армированная стяжка 50 мм', 50, 'screed'], ['Монолитная ж/б плита 250 мм, бетон М350', 250], ['Гидроизоляция — плёнка ПЭ 200 мкм', 0], ['ЭППС 50 мм', 50], ['Песчаная подготовка 300 мм (по геологии)', 300]];
    var TR = roofL.reduce(function (s, l) { return s + l[1]; }, 0) / 1000;
    var alpha = R.type === 'shed' ? Math.min(R.pitch, 15) : flat ? 0 : R.pitch, cosA = Math.cos(alpha * Math.PI / 180);
    var outline = m.outline || [[0, 0], [m.W, 0], [m.W, m.D], [0, m.D]], ob = bboxOf(outline);
    var rooms = m.rooms.map(function (r) { return Object.assign({}, r, { area: r.area != null ? r.area : (r.x1 - r.x0) * (r.y1 - r.y0) }); });
    var total = rooms.reduce(function (s, r) { return s + r.area; }, 0);
    var living = rooms.filter(function (r) { return /^(lk|bed|master|office)$/.test(r.type); }).reduce(function (s, r) { return s + r.area; }, 0);
    var porch = m.porch, terr = m.terrace;
    var porchA = porch ? (porch.x1 - porch.x0) * (porch.y1 - porch.y0) : 0, tA = terr ? (terr.area || (terr.x1 - terr.x0) * (terr.y1 - terr.y0)) : 0;
    /* оси: по наружным стенам и по излому контура */
    var xsA = [], ysA = [];
    m.walls.forEach(function (w) { if (!w.ext && Math.min(w.x1 - w.x0, w.y1 - w.y0) < 0.19) return; if (w.axis === 'y') xsA.push((w.x0 + w.x1) / 2); else ysA.push((w.y0 + w.y1) / 2); });
    var axX = uniqSorted(xsA, 0.3).map(function (v, i) { return { n: String(i + 1), v: r3(v) }; });
    var ysU = uniqSorted(ysA, 0.3), axY = ysU.map(function (v, i) { return { n: LETTERS[ysU.length - 1 - i] || '?', v: r3(v) }; });
    /* окна и двери с марками */
    var wallBy = {}; m.walls.forEach(function (w) { wallBy[w.id] = w; });
    var roomBy = {}; rooms.forEach(function (r) { roomBy[r.id] = r; });
    var win = [], dr = [];
    m.openings.forEach(function (op) {
      var w = wallBy[op.wall]; if (!w) return;
      var it = Object.assign({}, op, { wallObj: w, ext: !!w.ext, h: r3((op.head || 2.1) - (op.sill || 0)) });
      if (op.kind === 'win' || op.kind === 'terrace') win.push(it); else if (op.kind === 'door' || op.kind === 'extdoor') dr.push(it);
    });
    var wtypes = {}, wkeys = [];
    win.forEach(function (it) {
      var bal = it.kind === 'terrace' || (it.sill || 0) < 0.3, k = (bal ? 'B' : 'W') + mm(it.w) + 'x' + mm(it.h) + '@' + mm(it.sill || 0);
      if (!wtypes[k]) { wtypes[k] = { key: k, w: mm(it.w), h: mm(it.h), sill: mm(it.sill || 0), head: mm(it.head || 2.4), bal: bal, items: [] }; wkeys.push(k); }
      wtypes[k].items.push(it);
    });
    var wlist = wkeys.map(function (k) { return wtypes[k]; }).sort(function (a, b) { return (b.bal - a.bal) || (b.w * b.h - a.w * a.h); });
    wlist.forEach(function (t, i) {
      t.m = 'ОК-' + (i + 1);
      t.name = t.bal ? (t.w >= 1400 ? 'Балконная дверь двустворчатая' : 'Балконная дверь одностворчатая') : t.sill >= 1500 ? 'Окно-фрамуга откидное' : t.w <= 1000 ? 'Окно одностворчатое' : t.w <= 2000 ? 'Окно двустворчатое' : 'Окно трёхстворчатое';
      t.scheme = t.bal ? (t.w >= 1400 ? 'door2' : 'door') : t.sill >= 1500 ? 'tilt' : t.w <= 1000 ? 'win1' : t.w <= 2000 ? 'win2' : 'win3';
      t.items.forEach(function (it) { it.m = t.m; });
    });
    var dtypes = {}, dkeys = [];
    dr.forEach(function (it) {
      var rid = it.link && it.link[0], ext = it.kind === 'extdoor', boil = ext && roomBy[rid] && roomBy[rid].type === 'boiler';
      var k = (ext ? (boil ? 'E2' : 'E1') : 'I') + mm(it.w) + 'x' + mm(it.head || 2.1);
      if (!dtypes[k]) { dtypes[k] = { key: k, w: mm(it.w), h: mm(it.head || 2.1), ext: ext, boil: boil, items: [] }; dkeys.push(k); }
      dtypes[k].items.push(it);
    });
    var dlist = dkeys.map(function (k) { return dtypes[k]; }).sort(function (a, b) { return (b.ext - a.ext) || (a.boil - b.boil) || (b.w - a.w); });
    var ne = 0, ni = 0;
    dlist.forEach(function (t) { t.m = t.ext ? 'ДН-' + (++ne) : 'ДВ-' + (++ni); t.name = t.ext ? (t.boil ? 'Дверь наружная в котельную, утеплённая' : 'Дверь входная утеплённая') : 'Дверь межкомнатная'; t.items.forEach(function (it) { it.m = t.m; }); });
    var payload = JSON.stringify([mm(m.W), mm(m.D), m.shape, rooms.map(function (r) { return [r.id, mm(r.x0), mm(r.y0), mm(r.x1), mm(r.y1)]; }), m.openings.map(function (q) { return [q.wall, mm(q.at), mm(q.w), mm(q.sill || 0), mm(q.head || 0)]; }), R, g.ceil, fin]);
    var M = {
      m: m, m0: m0, R: R, g: g, cfg: cfg, fk: fk, rc: flat ? 'flat' : rc, flat: flat, ext: ext, tExt: tW, tOut: outT, core: core, d: 0,
      roofL: roofL, ceilL: ceilL, floorL: floorL, TR: TR, CEIL: g.ceil || 2.7, alpha: alpha, cosA: cosA, ground: -PLINTH, floorY: PLINTH,
      eave: R.eave, ridge: R.ridge, eN: -(R.ov || 0) * 1000, flatOv: flat ? (g.flatEdge === 'overhang' ? R.ov || 0.5 : 0.02) : 0,
      outline: outline, ob: ob, rooms: rooms, total: total, living: living, porch: porch, porchA: porchA, terr: terr, tA: tA, hasT: !!terr, covered: !!(terr && terr.covered),
      footprint: m.areas && m.areas.footprint ? m.areas.footprint : polyArea(outline), axX: axX, axY: axY, win: win, dr: dr, wlist: wlist, dlist: dlist,
      wallBy: wallBy, roomBy: roomBy, shedDown: m.mirroredFrom && m.mirroredFrom.y ? -1 : 1,
      code: o.code || (BR().prefix + '-' + hash(payload)), date: new Date().toLocaleDateString('ru-RU'), title: o.title || 'Дом', north: (g.north || 0) - (m.rot || 0),
      excl: {}, mark: function (n) { return n; }, packName: null, pack: null,
      Rw: 1 / 8.7 + 1 / 23 + coreT / 1000 / core.lambda + 0.02 / 0.87,
      Rr: flat ? 1 / 8.7 + 1 / 23 + 0.21 / 0.022 : 1 / 8.7 + 1 / 23 + (0.25 / 0.042) * 0.85
    };
    M.vols = normVols(R.vols && R.vols.length ? R.vols : [{ x0: ob.x0, y0: ob.y0, x1: ob.x1, y1: ob.y1, axis: (ob.x1 - ob.x0) >= (ob.y1 - ob.y0) ? 'x' : 'y' }]);
    M.H = roofTopFn(M);
    M.under = function (x, y) { var h = M.H(x, y); return h == null ? null : h - M.TR / (flat ? 1 : cosA); };
    var top = 0; for (var xi = ob.x0 - 1; xi <= ob.x1 + 1; xi += 0.1) for (var yi = ob.y0 - 1; yi <= ob.y1 + 1; yi += 0.1) { var hh = M.H(xi, yi); if (hh != null && hh > top) top = hh; }
    M.top = flat ? R.eave + (g.flatEdge === 'overhang' ? 0 : 0.45) : Math.max(top, R.eave);
    M.heightTotal = M.top + PLINTH;
    var all = outline.slice(); if (terr) all.push([terr.x0, terr.y0], [terr.x1, terr.y1]); if (porch) all.push([porch.x0, porch.y0], [porch.x1, porch.y1]);
    offPoly(outline, flat ? M.flatOv : R.ov || 0).forEach(function (p) { all.push(p); });
    M.bb = bboxOf(all);
    return M;
  }

  /* ---------- самопроверка ---------- */
  function check(M) {
    var out = [], ok = function (t) { out.push({ lvl: 'ok', text: t }); }, warn = function (t) { out.push({ lvl: 'warn', text: t }); }, info = function (t) { out.push({ lvl: 'info', text: t }); };
    var m = M.m, rooms = M.rooms;
    var ov = 0; rooms.forEach(function (a, i) { rooms.forEach(function (b, j) { if (j <= i) return; ov += Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0)); }); });
    if (ov < 0.05) ok('Помещения не пересекаются, сумма площадей ' + a2(M.total) + ' м² совпадает с экспликацией'); else warn('Найдено пересечение помещений, проверьте планировку');
    var noEntry = rooms.filter(function (r) { return !m.openings.some(function (o) { return o.kind !== 'win' && o.link && o.link.indexOf(r.id) >= 0; }); });
    if (!noEntry.length) ok('В каждое помещение есть вход: ' + M.dr.length + ' дверей и ' + m.openings.filter(function (o) { return o.kind === 'open'; }).length + ' открытых проёмов'); else warn('Нет входа в помещения: ' + noEntry.map(function (r) { return r.name; }).join(', '));
    var dark = [];
    rooms.filter(function (r) { return /^(lk|bed|master|office)$/.test(r.type); }).forEach(function (r) {
      var wa = 0; M.win.forEach(function (w) { if (w.link && w.link[0] === r.id) wa += w.w * w.h; });
      if (wa / r.area < 1 / 8) dark.push(r.name + ' (1:' + Math.round(r.area / Math.max(wa, 0.01)) + ')');
    });
    if (!dark.length) ok('Все жилые комнаты и кухня-гостиная с окнами; световые проёмы не меньше 1:8 площади пола (СП 55.13330, п. 9.18)'); else warn('Мало света: ' + dark.join(', ') + ', а по СП 55.13330 нужно не меньше 1:8');
    var beds = rooms.filter(function (r) { return r.type === 'bed' || r.type === 'master'; }), small = beds.filter(function (r) { return r.area < (r.dbl || r.type === 'master' ? 10 : 8); });
    if (beds.length && !small.length) ok('Спальни не меньше 8 м² на одного и 10 м² на двоих (СП 55.13330, п. 6.1): ' + beds.map(function (r) { return r.name + ' — ' + a1(r.area); }).join(', ')); else if (small.length) warn('Спальни меньше нормы СП 55.13330 (8 м² на одного, 10 м² на двоих): ' + small.map(function (r) { return r.name + ' ' + a1(r.area); }).join(', '));
    var lk = rooms.filter(function (r) { return r.type === 'lk'; })[0];
    if (lk) { if (lk.area >= 22) ok('Кухня-гостиная ' + a1(lk.area) + ' м²: общая комната (≥ 16 м²) и кухонная зона (≥ 6 м²) помещаются (СП 55.13330, п. 6.1)'); else warn('Кухня-гостиная ' + a1(lk.area) + ' м², это меньше 22 м² (16 м² общая комната + 6 м² кухонная зона по СП 55.13330)'); }
    if (M.CEIL >= 2.5) ok('Высота потолка ' + a2(M.CEIL) + ' м ≥ 2,5 м (СП 55.13330, п. 6.2; для подрайонов IА, IБ, IГ, IД и IIА нужно 2,7 м)'); else warn('Высота потолка ' + a2(M.CEIL) + ' м меньше 2,5 м (СП 55.13330, п. 6.2)');
    if (M.flat) info('Плоская кровля: уклон разуклонкой 1,5–3% к воронкам, водосток — по проекту'); else {
      var minS = MIN_SLOPE[M.rc] || 12;
      if (M.alpha >= minS) ok('Уклон кровли ' + a1(M.alpha) + '° ≥ ' + minS + '°: допустим для «' + M.cfg.roofCover.label + '» (сверить с инструкцией производителя)'); else warn('Уклон кровли ' + a1(M.alpha) + '° меньше минимального ' + minS + '° для «' + M.cfg.roofCover.label + '»');
    }
    if (M.Rw >= R_WALL) ok('Теплозащита стен: R ≈ ' + a2(M.Rw) + ' ≥ ' + a2(R_WALL) + ' м²·°С/Вт (Московская обл., ГСОП ' + GSOP + ', СП 50.13330)'); else warn('Теплозащита стен R ≈ ' + a2(M.Rw) + ' ниже нормы ' + a2(R_WALL) + ' м²·°С/Вт: при наружной стене ' + M.tExt + ' мм кладка всего ' + M.core.t + ' мм: нужно утепление или стена толще');
    if (M.Rr >= R_ROOF) ok('Теплозащита кровли: R ≈ ' + a2(M.Rr) + ' ≥ ' + a2(R_ROOF) + ' м²·°С/Вт'); else warn('Теплозащита кровли ниже нормы: увеличить утеплитель');
    var boil = rooms.filter(function (r) { return r.type === 'boiler'; })[0];
    if (boil) {
      var vB = boil.area * M.CEIL, gl = 0; M.win.forEach(function (w) { if (w.link && w.link[0] === boil.id) gl += w.w * w.h; });
      var exitOut = M.dr.some(function (d) { return d.kind === 'extdoor' && d.link && d.link[0] === boil.id; });
      if (gl >= 0.03 * vB) ok('Котельная: объём ≈ ' + a1(vB) + ' м³, остекление ' + a2(gl) + ' м² ≥ 0,03 м² на 1 м³ (СП 402.1325800, п. 5.10)'); else warn('Котельная: остекление ' + a2(gl) + ' м² меньше 0,03 м² на 1 м³ объёма (' + a2(0.03 * vB) + ' м², СП 402.1325800, п. 5.10)');
      info('Котельная: дверь открывается наружу из помещения (СП 402, п. 5.11), вентиляция: 3-кратный обмен (п. 5.9)' + (exitOut ? '; есть выход на улицу' : '') + '. Требования газовой службы уточнить по ТУ');
    }
    var span = 0; M.vols.forEach(function (v) { span = Math.max(span, (v.axis === 'x' ? v.y1 - v.y0 : v.x1 - v.x0) - 2 * M.tExt / 1000); });
    var bearing = m.walls.some(function (w) { return !w.ext && Math.min(w.x1 - w.x0, w.y1 - w.y0) >= 0.19; });
    if (span > 6.5 && !bearing) warn('Пролёт между наружными стенами ' + a1(span) + ' м, внутренних несущих стен нет: нужны фермы или несущая стена/прогон по расчёту на стадии РД');
    else info('Пролёт ' + a1(span) + ' м: сечения стропил и балок по расчёту на стадии РД');
    var hdx = M.win.filter(function (w) { return w.ext; }).reduce(function (q, w) { return Math.max(q, w.head || 0); }, 0);
    if (M.flat) {
      var slabB = M.eave - M.TR;
      if (slabB < M.CEIL - 0.01) warn('Плоская кровля: пирог ' + thou(mm(M.TR)) + ' мм не помещается между потолком ' + lvl(M.CEIL) + ' и верхом стен ' + lvl(M.eave) + ': поднять верх стен на ' + thou(mm(M.CEIL - slabB + 0.05)) + ' мм или опустить потолок');
      if (slabB - 0.25 - hdx < 0) warn('Над окнами нет места под перемычку/армопояс 250 мм до низа плиты покрытия. Поднять стены или опустить окна');
    } else {
      var gap = M.eave - M.TR / M.cosA - 0.15 - hdx;
      if (gap < 0.3) warn('Над окнами мало места: от верха окон (' + lvl(hdx) + ') до низа стропил на наружной стене ≈ ' + thou(mm(Math.max(0, gap + 0.15))) + ' мм: армопояс 250 мм и мауэрлат 150 мм не помещаются. Поднять верх стен (в конструкторе он = потолок + 0,3 м) или опустить окна');
    }
    if (M.heightTotal <= 20) ok('Объект ИЖС: 1 надземный этаж, высота ' + a2(M.heightTotal) + ' м от земли (не более 3 этажей и 20 м, ГрК РФ ст. 1)'); else warn('Высота ' + a2(M.heightTotal) + ' м больше 20 м, это уже не ИЖС');
    (m.issues || []).forEach(function (q) { if (q && q.text) (q.code === 'furn' || q.lvl === 'warn' || q.lvl === 'error' ? warn : info)(q.text); });
    info('Материал стен принят по толщине стены из конструктора: ' + M.core.name + ' ' + M.core.t + ' мм');
    info('Климат и нормы — Московская обл. (ГСОП ' + GSOP + '); для другого региона пересчитать');
    info('Фундамент показан условно (монолитная плита): тип и глубину выбрать по инженерной геологии');
    info('Окна приняты по типовой комплектации: ПВХ-профиль REHAU Intelio 80, цвет «' + M.cfg.frames.label + '»');
    return out;
  }

  /* ---------- общие помощники чертежа ---------- */
  function scalePick(wm, hm, availW, availH, list) { for (var i = 0; i < list.length; i++) { var k = 1000 / list[i]; if (wm * k <= availW && hm * k <= availH) return list[i]; } return list[list.length - 1]; }
  function chainPts(pts, pos, horiz, P, objOf, ext) {
    /* pts — координаты плана; pos — положение размерной линии на листе; P — план→лист; objOf(i) — откуда тянуть выносную */
    pts = uniqSorted(pts, 0.005); if (pts.length < 2) return '';
    var s = '', a = P(pts[0]), b = P(pts[pts.length - 1]);
    s += horiz ? L(Math.min(a, b) - 2, pos, Math.max(a, b) + 2, pos, 0.13) : L(pos, Math.min(a, b) - 2, pos, Math.max(a, b) + 2, 0.13);
    pts.forEach(function (p, i) {
      var c = P(p), ob = objOf ? objOf(p) : null;
      if (ob != null) s += horiz ? L(c, ob, c, pos + (ob > pos ? 1.5 : -1.5), 0.1) : L(ob, c, pos + (ob > pos ? 1.5 : -1.5), c, 0.1);
      s += horiz ? L(c - 0.9, pos + 0.9, c + 0.9, pos - 0.9, 0.35) : L(pos - 0.9, c + 0.9, pos + 0.9, c - 0.9, 0.35);
      if (i) {
        var c0 = P(pts[i - 1]), mid = (c0 + c) / 2, val = thou(mm(p - pts[i - 1])), small = Math.abs(c - c0) < val.length * 1.25;
        s += horiz ? Tx(mid, pos - (small && i % 2 ? 3.4 : 0.8), val, 2.1, 'middle') : Tx(pos - (small && i % 2 ? 3.4 : 0.8), mid, val, 2.1, 'middle', null, null, -90);
      }
    });
    return s;
  }
  function northArrow(x, y, ang) { return '<g transform="rotate(' + f(ang || 0) + ' ' + f(x) + ' ' + f(y) + ')">' + C(x, y, 5, '#fff', 0.3) + Pth('M' + f(x) + ' ' + f(y - 4.4) + ' L' + f(x + 1.6) + ' ' + f(y + 2.6) + ' L' + f(x) + ' ' + f(y + 1.4) + ' Z', '#000') + Pth('M' + f(x) + ' ' + f(y - 4.4) + ' L' + f(x - 1.6) + ' ' + f(y + 2.6) + ' L' + f(x) + ' ' + f(y + 1.4) + ' Z', '#fff', 0.2) + Tx(x, y - 6, 'С', 3, 'middle', 700) + '</g>'; }

  function FURN(o, sw, st) {
    var PAPER = '#fff', s = '', w = o.x1 - o.x0, h = o.y1 - o.y0, cx = (o.x0 + o.x1) / 2, cy = (o.y0 + o.y1) / 2;
    var RR = function (x0, y0, x1, y1, fill, ww, ex) { return '<rect x="' + f(Math.min(x0, x1)) + '" y="' + f(Math.min(y0, y1)) + '" width="' + f(Math.abs(x1 - x0)) + '" height="' + f(Math.abs(y1 - y0)) + '" fill="' + (fill || 'none') + '" stroke="' + st + '" stroke-width="' + ww + '"' + (ex || '') + '/>'; };
    var LL = function (x0, y0, x1, y1, ww) { return '<line x1="' + f(x0) + '" y1="' + f(y0) + '" x2="' + f(x1) + '" y2="' + f(y1) + '" stroke="' + st + '" stroke-width="' + ww + '"/>'; };
    var EE = function (x, y, rx, ry, ww) { return '<ellipse cx="' + f(x) + '" cy="' + f(y) + '" rx="' + f(rx) + '" ry="' + f(ry) + '" fill="' + PAPER + '" stroke="' + st + '" stroke-width="' + ww + '"/>'; };
    var box = RR(o.x0, o.y0, o.x1, o.y1, PAPER, sw);
    switch (o.kind) {
      case 'bed': s += box; var hx = o.dir > 0 ? o.x0 : o.x1, d = o.dir > 0 ? 1 : -1;
        if (h > 1.2) s += RR(hx + d * 0.08, o.y0 + 0.1, hx + d * 0.45, cy - 0.05, 'none', sw) + RR(hx + d * 0.08, cy + 0.05, hx + d * 0.45, o.y1 - 0.1, 'none', sw); else s += RR(hx + d * 0.08, o.y0 + 0.12, hx + d * 0.42, o.y1 - 0.12, 'none', sw);
        return s + LL(hx + d * 0.6, o.y0, hx + d * 0.6, o.y1, sw);
      case 'sofa': { var bk = o.back || (w >= h ? 'y1' : 'x1'), hz = bk[0] === 'y', bt = 0.2, at = 0.16; s = RR(o.x0, o.y0, o.x1, o.y1, PAPER, sw, ' rx="0.06"');
        if (hz) { var by0 = bk === 'y0' ? o.y0 : o.y1 - bt; s += RR(o.x0, by0, o.x1, by0 + bt, '#eee', sw) + RR(o.x0, bk === 'y0' ? o.y0 + bt : o.y0, o.x0 + at, bk === 'y0' ? o.y1 : o.y1 - bt, '#eee', sw) + RR(o.x1 - at, bk === 'y0' ? o.y0 + bt : o.y0, o.x1, bk === 'y0' ? o.y1 : o.y1 - bt, '#eee', sw); }
        else { var bx0 = bk === 'x0' ? o.x0 : o.x1 - bt; s += RR(bx0, o.y0, bx0 + bt, o.y1, '#eee', sw) + RR(bk === 'x0' ? o.x0 + bt : o.x0, o.y0, bk === 'x0' ? o.x1 : o.x1 - bt, o.y0 + at, '#eee', sw) + RR(bk === 'x0' ? o.x0 + bt : o.x0, o.y1 - at, bk === 'x0' ? o.x1 : o.x1 - bt, o.y1, '#eee', sw); }
        return s; }
      case 'ctable': return RR(o.x0, o.y0, o.x1, o.y1, PAPER, sw, ' rx="0.08"');
      case 'table': return RR(o.x0, o.y0, o.x1, o.y1, PAPER, sw * 1.3, o.shape === 'round' ? ' rx="' + f(w / 2) + '"' : ' rx="0.03"');
      case 'desk': return box + RR(o.x0 + 0.05, o.y0 + 0.05, o.x0 + Math.min(0.45, w * 0.35), o.y1 - 0.05, 'none', sw * 0.6);
      case 'night': return box + EE(cx, cy, Math.min(w, h) * 0.22, Math.min(w, h) * 0.22, sw * 0.7);
      case 'kitchen': s += box + LL(o.x0, o.y0 + 0.05, o.x1, o.y0 + 0.05, sw); var hx2 = o.x0 + Math.min(1.0, w * 0.3); [[-0.14, -0.12], [0.14, -0.12], [-0.14, 0.12], [0.14, 0.12]].forEach(function (p) { s += EE(hx2 + p[0], cy + p[1], 0.08, 0.08, sw); }); return s + RR(o.x1 - 1.0, cy - 0.17, o.x1 - 0.45, cy + 0.17, 'none', sw);
      case 'tall': return box + LL(o.x0, o.y0, o.x1, o.y1, sw);
      case 'wardrobe': case 'rail': s += box; if (w < h) s += LL(cx, o.y0 + 0.05, cx, o.y1 - 0.05, sw); else s += LL(o.x0 + 0.05, cy, o.x1 - 0.05, cy, sw); return s;
      case 'shower': return box + LL(o.x0, o.y0, o.x1, o.y1, sw * 0.8) + LL(o.x1, o.y0, o.x0, o.y1, sw * 0.8);
      case 'wc': return RR(o.x0, o.y0, o.x1, o.y1, PAPER, sw, ' rx="' + f(Math.min(w, h) * 0.45) + '"');
      case 'sink': return box + EE(cx, cy, w * 0.32, h * 0.32, sw);
      case 'washer': case 'boiler': return box + EE(cx, cy, Math.min(w, h) * 0.32, Math.min(w, h) * 0.32, sw);
      case 'chair': case 'tank': return o.shape === 'round' ? EE(cx, cy, w / 2, h / 2, sw) : RR(o.x0, o.y0, o.x1, o.y1, PAPER, sw, ' rx="0.06"');
      default: return box;
    }
  }

  /* ---------- план (общий для плана этажа и плана кровли) ---------- */
  function planView(M, opt) {
    opt = opt || {};
    var m = M.m, bb = M.bb, scale = opt.scale || scalePick(bb.x1 - bb.x0, bb.y1 - bb.y0, 226, 166, [75, 100, 200]), k = 1000 / scale;
    var cx0 = opt.cx != null ? opt.cx : 176, cy0 = opt.cy != null ? opt.cy : 124;
    var ox = cx0 - (bb.x0 + bb.x1) / 2 * k, oy = cy0 - (bb.y0 + bb.y1) / 2 * k;
    var X = function (x) { return ox + x * k; }, Y = function (y) { return oy + y * k; };
    return { scale: scale, k: k, X: X, Y: Y, ox: ox, oy: oy };
  }
  function outsideDir(M, w) {
    /* сторона наружной стены, обращённая наружу: 'N','S','W','E' */
    var mx = (w.x0 + w.x1) / 2, my = (w.y0 + w.y1) / 2;
    if (w.axis === 'x') return inPoly(M.outline, mx, w.y0 - 0.05) ? 'S' : 'N';
    return inPoly(M.outline, w.x0 - 0.05, my) ? 'E' : 'W';
  }
  function planSheet(M) {
    var V = planView(M), X = V.X, Y = V.Y, k = V.k, m = M.m, s = '', T = M.terr, P = M.porch;
    var poly2 = function (pts) { return poly(pts.map(function (p) { return [X(p[0]), Y(p[1])]; })); };
    /* свес кровли — пунктир */
    if (!M.flat || M.flatOv > 0.1) s += Pth(poly2(offPoly(M.outline, M.flat ? M.flatOv : M.R.ov)), 'none', 0.13, '#666', ' stroke-dasharray="2 1"');
    /* терраса и крыльцо */
    if (T) {
      s += R(X(T.x0), Y(T.y0), (T.x1 - T.x0) * k, (T.y1 - T.y0) * k, 'url(#hdeck)', 0.18, '#555');
      if (T.covered) { s += R(X(T.x0) + 0.6, Y(T.y0) + 0.6, (T.x1 - T.x0) * k - 1.2, (T.y1 - T.y0) * k - 1.2, 'none', 0.18, '#555', ' stroke-dasharray="1.6 0.8"'); [[T.x0 + 0.2, T.y0 + 0.2], [T.x1 - 0.2, T.y0 + 0.2], [T.x0 + 0.2, T.y1 - 0.2], [T.x1 - 0.2, T.y1 - 0.2]].forEach(function (p) { if (inPoly(M.outline, p[0], p[1])) return; s += R(X(p[0]) - 0.75, Y(p[1]) - 0.75, 1.5, 1.5, '#333'); }); }
      s += Tx(X((T.x0 + T.x1) / 2), Y((T.y0 + T.y1) / 2), 'Терраса', 2.3, 'middle') + Tx(X((T.x0 + T.x1) / 2), Y((T.y0 + T.y1) / 2) + 3, a2(M.tA) + ' м²', 2.1, 'middle');
    }
    if (P) { s += R(X(P.x0), Y(P.y0), (P.x1 - P.x0) * k, (P.y1 - P.y0) * k, '#fff', 0.25, '#555'); s += Tx(X((P.x0 + P.x1) / 2), Y((P.y0 + P.y1) / 2) + 0.4, 'Крыльцо', 1.9, 'middle') + Tx(X((P.x0 + P.x1) / 2), Y((P.y0 + P.y1) / 2) + 3, a2(M.porchA) + ' м²', 1.8, 'middle'); }
    /* тело дома, помещения */
    s += Pth(poly2(M.outline), '#fff');
    M.rooms.forEach(function (r) { s += R(X(r.x0), Y(r.y0), (r.x1 - r.x0) * k, (r.y1 - r.y0) * k, '#fff', 0.13, '#999'); });
    /* мебель */
    var g = '<g transform="translate(' + f(V.ox) + ' ' + f(V.oy) + ') scale(' + f(k) + ')">';
    m.furniture.forEach(function (q) { g += FURN(q, 0.13 / k, '#555'); });
    s += g + '</g>';
    /* стены */
    m.walls.forEach(function (w) {
      var thin = !w.ext && Math.min(w.x1 - w.x0, w.y1 - w.y0) < 0.19;
      s += R(X(w.x0), Y(w.y0), (w.x1 - w.x0) * k, (w.y1 - w.y0) * k, thin ? '#c9c9c9' : 'url(#hb)', 0);
    });
    s += Pth(poly2(M.outline), 'none', 0.5) + Pth(poly2(offPoly(M.outline, -M.tExt / 1000)), 'none', 0.3);
    m.walls.forEach(function (w) { if (w.ext) return; s += R(X(w.x0), Y(w.y0), (w.x1 - w.x0) * k, (w.y1 - w.y0) * k, 'none', 0.3); });
    /* проёмы */
    var marks = '';
    m.openings.forEach(function (op) {
      var w = M.wallBy[op.wall]; if (!w) return;
      var ax = w.axis === 'x', a0 = op.at - op.w / 2, a1 = op.at + op.w / 2, c0 = ax ? w.y0 : w.x0, c1 = ax ? w.y1 : w.x1, cm = (c0 + c1) / 2;
      var Pp = function (a, c) { return ax ? [X(a), Y(c)] : [X(c), Y(a)]; };
      var ln = function (pa, pb, wd, col, da) { return L(pa[0], pa[1], pb[0], pb[1], wd, col, da); };
      var A = Pp(a0, c0 - 0.012), B = Pp(a1, c1 + 0.012);
      s += R(Math.min(A[0], B[0]), Math.min(A[1], B[1]), Math.abs(B[0] - A[0]), Math.abs(B[1] - A[1]), '#fff');
      s += ln(Pp(a0, c0), Pp(a0, c1), 0.35) + ln(Pp(a1, c0), Pp(a1, c1), 0.35);
      if (op.kind === 'win' || op.kind === 'terrace') {
        s += ln(Pp(a0, cm - 0.035), Pp(a1, cm - 0.035), 0.18) + ln(Pp(a0, cm + 0.035), Pp(a1, cm + 0.035), 0.18) + ln(Pp(a0, c0), Pp(a1, c0), 0.13) + ln(Pp(a0, c1), Pp(a1, c1), 0.13);
        var it = M.win.filter(function (q) { return q.id === op.id || (q.wall === op.wall && q.at === op.at); })[0];
        if (it && it.m && w.ext) {
          var sd = outsideDir(M, w), off = 2.6, mp = Pp(op.at, sd === 'N' || sd === 'W' ? c0 : c1);
          if (sd === 'N') marks += Tx(mp[0], mp[1] - 1.2, it.m, 1.8, 'middle'); else if (sd === 'S') marks += Tx(mp[0], mp[1] + off, it.m, 1.8, 'middle');
          else if (sd === 'W') marks += Tx(mp[0] - 1.2, mp[1], it.m, 1.8, 'middle', null, null, -90); else marks += Tx(mp[0] + 2.2, mp[1], it.m, 1.8, 'middle', null, null, -90);
        }
      } else if (op.kind === 'door' || op.kind === 'extdoor') {
        var hg = op.hinge != null ? op.hinge : a0, far = Math.abs(hg - a0) < Math.abs(hg - a1) ? a1 : a0, dir = op.inDir || 1, face = dir > 0 ? c1 : c0, r = Math.abs(far - hg);
        var H0 = Pp(hg, face), L1 = Pp(hg, face + dir * r), F0 = Pp(far, face);
        s += ln(H0, L1, 0.35);
        var cr = (F0[0] - H0[0]) * (L1[1] - H0[1]) - (F0[1] - H0[1]) * (L1[0] - H0[0]);
        s += Pth('M' + f(F0[0]) + ' ' + f(F0[1]) + ' A' + f(r * k) + ' ' + f(r * k) + ' 0 0 ' + (cr > 0 ? 1 : 0) + ' ' + f(L1[0]) + ' ' + f(L1[1]), 'none', 0.1);
      }
    });
    s += marks;
    /* подписи помещений */
    M.rooms.forEach(function (r) {
      var w = r.x1 - r.x0, h = r.y1 - r.y0, cx = X((r.x0 + r.x1) / 2), cy = Y((r.y0 + r.y1) / 2), nm = w < 2.1 && SHORT[r.type] ? SHORT[r.type] : r.name, rot = w < 1.25 && h > w ? -90 : 0;
      if (rot) s += Tx(cx - 0.6, cy, nm, 2.0, 'middle', null, null, -90) + Tx(cx + 2.2, cy, a2(r.area), 1.9, 'middle', null, '#444', -90);
      else s += Tx(cx, cy - 0.4, nm, w < 2.2 ? 2.0 : 2.3, 'middle') + Tx(cx, cy + 2.6, a2(r.area) + ' м²', 2.0, 'middle', null, '#444');
    });
    var ax = axesAndDims(M, V, { roomChain: true });
    s += ax.s;
    s += sectionMarks(M, V, ax);
    s += northArrow(296, 26, M.north);
    var rows = M.rooms.map(function (r) { return [r.name, r.area]; });
    if (P) rows.push(['Крыльцо', M.porchA]);
    rows.sort(function (a, b) { return a[0].localeCompare(b[0], 'ru'); });
    s += roomTable(318, 30, rows, M.total + M.porchA);
    s += Tx(318, 30 + 12 + rows.length * 7.5 + 12, 'Площадь помещений — по внутренним граням стен.', 2.1, null, null, '#444');
    if (M.hasT) s += Tx(318, 30 + 12 + rows.length * 7.5 + 15.5, 'Терраса ' + a2(M.tA) + ' м² в площадь не входит.', 2.1, null, null, '#444');
    return { s: s, scale: 'М 1:' + V.scale };
  }
  function axesAndDims(M, V, o) {
    var X = V.X, Y = V.Y, s = '', bb = M.bb, ob = M.ob, m = M.m;
    var top = Y(bb.y0) - 6, bot = Y(bb.y1) + 6, left = X(bb.x0) - 6, right = X(bb.x1) + 6;
    var facing = function (sd) { return m.walls.filter(function (w) { return w.ext && outsideDir(M, w) === sd; }); };
    var openPts = function (sd) {
      var pts = [], obj = {};
      facing(sd).forEach(function (w) {
        var ax = w.axis === 'x', face = sd === 'N' ? w.y0 : sd === 'S' ? w.y1 : sd === 'W' ? w.x0 : w.x1;
        var add = function (v) { pts.push(v); obj[r3(v)] = ax ? Y(face) : X(face); };
        add(ax ? w.x0 : w.y0); add(ax ? w.x1 : w.y1);
        m.openings.forEach(function (op) { if (op.wall === w.id && op.kind !== 'door') { add(op.at - op.w / 2); add(op.at + op.w / 2); } });
      });
      return { pts: pts, obj: function (v) { var key = r3(v), best = null; Object.keys(obj).forEach(function (q) { if (Math.abs(+q - key) < 0.006) best = obj[q]; }); return best; } };
    };
    var none = { pts: [] }, n = o.noOpen ? none : openPts('N'), so = o.noOpen ? none : openPts('S'), w = o.noOpen ? none : openPts('W'), e = o.noOpen ? none : openPts('E');
    if (n.pts.length) s += chainPts(n.pts, top, true, X, n.obj);
    s += chainPts(M.axX.map(function (a) { return a.v; }), top - 6, true, X) + chainPts([ob.x0, ob.x1], top - 12, true, X);
    if (so.pts.length) s += chainPts(so.pts, bot, true, X, so.obj);
    s += chainPts(M.axX.map(function (a) { return a.v; }), bot + 6, true, X);
    M.axX.forEach(function (a) { s += L(X(a.v), bot + 6, X(a.v), bot + 11, 0.1, '#000', '3 1 0.5 1') + bubble(X(a.v), bot + 14.6, a.n); });
    if (w.pts.length) s += chainPts(w.pts, left, false, Y, w.obj);
    s += chainPts(M.axY.map(function (a) { return a.v; }), left - 6, false, Y) + chainPts([ob.y0, ob.y1], left - 12, false, Y);
    M.axY.forEach(function (a) { s += L(left - 12, Y(a.v), left - 18, Y(a.v), 0.1, '#000', '3 1 0.5 1') + bubble(left - 21.6, Y(a.v), a.n); });
    if (e.pts.length) s += chainPts(e.pts, right, false, Y, e.obj);
    return { s: s, top: top, bot: bot, left: left, right: right };
  }
  /* линии разрезов: 1–1 поперёк главного объёма, 2–2 вдоль */
  function sectionCuts(M) {
    var m = M.m, v = M.vols.slice().sort(function (a, b) { return (b.x1 - b.x0) * (b.y1 - b.y0) - (a.x1 - a.x0) * (a.y1 - a.y0); })[0];
    var along = v.axis === 'x';
    var crossDir = along ? 'y' : 'x';   /* 1–1: линия x = c (параметр — y), если конёк вдоль x */
    var lk = M.rooms.filter(function (r) { return r.type === 'lk'; })[0];
    var u0 = along ? v.x0 : v.y0, u1 = along ? v.x1 : v.y1;
    /* «чистая» часть главного объёма — без пересечения с крыльями */
    var cuts0 = [[u0, u1]];
    M.vols.forEach(function (o) { if (o === v) return; var a = along ? o.x0 : o.y0, b = along ? o.x1 : o.y1; cuts0 = cuts0.reduce(function (acc, iv) { if (b <= iv[0] || a >= iv[1]) acc.push(iv); else { if (a > iv[0]) acc.push([iv[0], a]); if (b < iv[1]) acc.push([b, iv[1]]); } return acc; }, []); });
    var pure = cuts0.sort(function (a, b) { return (b[1] - b[0]) - (a[1] - a[0]); })[0] || [u0, u1], p0 = pure[0], p1 = pure[1];
    var c1 = (p0 + p1) / 2, inP = function (x) { return x > p0 + 0.5 && x < p1 - 0.5; };
    var pickRoom = M.rooms.filter(function (r) { return /^(lk|master|bed|office)$/.test(r.type) && inP(along ? (r.x0 + r.x1) / 2 : (r.y0 + r.y1) / 2); }).sort(function (a, b) { return (a.type === 'lk' ? -1 : 0) - (b.type === 'lk' ? -1 : 0) || b.area - a.area; })[0];
    if (pickRoom) {
      c1 = along ? (pickRoom.x0 + pickRoom.x1) / 2 : (pickRoom.y0 + pickRoom.y1) / 2;
      var wn = M.win.filter(function (q) { return q.link && q.link[0] === pickRoom.id && q.wallObj.axis === (along ? 'x' : 'y') && inP(q.at); }).sort(function (a, b) { return b.w - a.w; })[0];
      if (wn) c1 = wn.at;
    }
    var bad = function (c, ax) { return m.walls.some(function (w) { return w.axis === ax && (ax === 'y' ? (c >= w.x0 - 0.08 && c <= w.x1 + 0.08) : (c >= w.y0 - 0.08 && c <= w.y1 + 0.08)); }); };
    var axPerp = along ? 'y' : 'x', guard = 0; while (bad(c1, axPerp) && guard++ < 20) c1 += 0.25;
    var cor = M.rooms.filter(function (r) { return r.type === 'corr' && (along ? (r.x1 - r.x0) > (r.y1 - r.y0) : (r.y1 - r.y0) > (r.x1 - r.x0)); }).sort(function (a, b) { return along ? (b.x1 - b.x0) - (a.x1 - a.x0) : (b.y1 - b.y0) - (a.y1 - a.y0); })[0];
    var v0 = along ? v.y0 : v.x0, v1 = along ? v.y1 : v.x1, c2 = (v0 + v1) / 2;
    if (cor) c2 = along ? (cor.y0 + cor.y1) / 2 : (cor.x0 + cor.x1) / 2;
    var axPar = along ? 'x' : 'y'; guard = 0; while (bad(c2, axPar) && guard++ < 20) c2 += 0.25;
    return { v: v, s11: { dir: crossDir, c: r3(c1) }, s22: { dir: along ? 'x' : 'y', c: r3(c2) } };
  }
  function sectionMarks(M, V, ax) {
    var cuts = sectionCuts(M), X = V.X, Y = V.Y, s = '';
    var arrowP = function (x1, y1, x2, y2) { var dx = x2 - x1, dy = y2 - y1, Ln = Math.sqrt(dx * dx + dy * dy) || 1, ux = dx / Ln, uy = dy / Ln, hx = x2 - ux * 2.2, hy = y2 - uy * 2.2; return L(x1, y1, hx, hy, 0.3) + Pth('M' + f(x2) + ' ' + f(y2) + ' L' + f(hx - uy * 0.8) + ' ' + f(hy + ux * 0.8) + ' L' + f(hx + uy * 0.8) + ' ' + f(hy - ux * 0.8) + ' Z', '#000'); };
    var mk = function (sec, n) {
      var o = '';
      if (sec.dir === 'y') { /* линия x = c, смотрим на восток (вправо): на разрезе север слева, юг справа */
        var x = X(sec.c), ya = ax.top - 17, yb = ax.bot + 21;
        o += L(x, ya, x, ya + 7, 0.9) + arrowP(x, ya, x + 6, ya) + Tx(x + 3, ya - 1.6, n, 3.2, 'middle');
        o += L(x, yb - 7, x, yb, 0.9) + arrowP(x, yb, x + 6, yb) + Tx(x + 3, yb + 4.2, n, 3.2, 'middle');
      } else { /* линия y = c, смотрим на север (вверх) */
        var y = Y(sec.c), xa = ax.left - 32, xb = ax.right + 6;
        o += L(xa, y, xa + 7, y, 0.9) + arrowP(xa, y, xa, y - 6) + Tx(xa - 2.6, y - 3, n, 3.2, 'middle');
        o += L(xb - 7, y, xb, y, 0.9) + arrowP(xb, y, xb, y - 6) + Tx(xb + 2.6, y - 3, n, 3.2, 'middle');
      }
      return o;
    };
    return mk(cuts.s11, '1') + mk(cuts.s22, '2');
  }

  /* ---------- разрезы ---------- */
  function sectionData(M, sec) {
    var m = M.m, dir = sec.dir, c = sec.c;
    var P = function (sv) { return dir === 'x' ? [sv, c] : [c, sv]; };
    var bb = M.bb, sA = dir === 'x' ? bb.x0 - 0.5 : bb.y0 - 0.5, sB = dir === 'x' ? bb.x1 + 0.5 : bb.y1 + 0.5;
    var ins = [], cur = null, st = 0.01;
    for (var sv = sA; sv <= sB + 1e-9; sv += st) { var p = P(sv), inn = inPoly(M.outline, p[0], p[1]); if (inn && !cur) cur = [sv, sv]; if (inn) cur[1] = sv; if (!inn && cur) { ins.push(cur); cur = null; } }
    if (cur) ins.push(cur);
    var walls = m.walls.filter(function (w) { if (w.axis === (dir === 'x' ? 'x' : 'y')) return false; return dir === 'x' ? (w.y0 <= c + 1e-6 && c <= w.y1 + 1e-6) : (w.x0 <= c + 1e-6 && c <= w.x1 + 1e-6); }).map(function (w) {
      var s0 = dir === 'x' ? w.x0 : w.y0, s1 = dir === 'x' ? w.x1 : w.y1;
      var ops = m.openings.filter(function (o) { return o.wall === w.id && Math.abs(o.at - c) <= o.w / 2 + 1e-6; });
      return { w: w, s0: s0, s1: s1, ops: ops, thin: !w.ext && (s1 - s0) < 0.19 };
    });
    var rooms = M.rooms.filter(function (r) { return dir === 'x' ? (r.y0 <= c && c <= r.y1) : (r.x0 <= c && c <= r.x1); }).map(function (r) { return { r: r, s0: dir === 'x' ? r.x0 : r.y0, s1: dir === 'x' ? r.x1 : r.y1 }; });
    var roof = [], seg = null;
    for (var s2 = sA; s2 <= sB + 1e-9; s2 += 0.02) { var q = P(s2), h = M.H(q[0], q[1]); if (h != null) { if (!seg) { seg = []; roof.push(seg); } seg.push([s2, h]); } else seg = null; }
    roof = roof.map(simplify);
    var T = M.terr, terr = null;
    if (T && (dir === 'x' ? (T.y0 <= c && c <= T.y1) : (T.x0 <= c && c <= T.x1))) terr = [dir === 'x' ? T.x0 : T.y0, dir === 'x' ? T.x1 : T.y1];
    return { dir: dir, c: c, P: P, ins: ins, walls: walls, rooms: rooms, roof: roof, terr: terr, sA: sA, sB: sB };
  }
  function simplify(pts) {
    if (pts.length < 3) return pts;
    var out = [pts[0]];
    for (var i = 1; i < pts.length - 1; i++) { var a = out[out.length - 1], b = pts[i], c = pts[i + 1]; var cr = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); if (Math.abs(cr) > 1e-6) out.push(b); }
    out.push(pts[pts.length - 1]); return out;
  }
  function roofAt(sd, sv) { for (var i = 0; i < sd.roof.length; i++) { var g = sd.roof[i]; if (sv < g[0][0] - 1e-6 || sv > g[g.length - 1][0] + 1e-6) continue; for (var j = 1; j < g.length; j++) { if (sv <= g[j][0] + 1e-9) { var a = g[j - 1], b = g[j], t = (sv - a[0]) / ((b[0] - a[0]) || 1); return a[1] + (b[1] - a[1]) * t; } } } return null; }
  function drawSection(M, sd, title, x0p, gy, k) {
    var s = '', sc = 1 / 1000, flat = M.flat, cosA = flat ? 1 : M.cosA;
    var sMin = sd.roof.length ? Math.min(sd.roof[0][0][0], sd.ins[0][0]) : sd.ins[0][0], sMax = sd.roof.length ? Math.max(sd.roof[sd.roof.length - 1][sd.roof[sd.roof.length - 1].length - 1][0], sd.ins[sd.ins.length - 1][1]) : sd.ins[sd.ins.length - 1][1];
    if (sd.terr) { sMin = Math.min(sMin, sd.terr[0]); sMax = Math.max(sMax, sd.terr[1]); }
    var ox = x0p + 26 - sMin * k, X = function (v) { return ox + v * k; }, py = function (h) { return gy - (h - M.ground) * k; };
    var under = function (sv) { var h = roofAt(sd, sv); return h == null ? null : h - M.TR / cosA; };
    var apPat = { concrete: 'hcon', paver: 'hbr', stone: 'hbr', gravel: 'hgrav' }[M.cfg.apronType.id] || 'hcon';
    var quad = function (a, b, loA, loB, hiA, hiB, fill, sw) { return Pth(poly([[X(a), py(loA)], [X(b), py(loB)], [X(b), py(hiB)], [X(a), py(hiA)]]), fill, sw); };
    /* грунт, отмостка */
    sd.ins.forEach(function (iv) {
      [[iv[0], -1], [iv[1], 1]].forEach(function (e) {
        var face = e[0], d = e[1], ea = face + d * 0.9, g = M.ground;
        if (sd.terr && ((d < 0 && sd.terr[1] >= face - 0.05) || (d > 0 && sd.terr[0] <= face + 0.05))) return;
        s += Pth(poly([[X(face), py(g + 0.03)], [X(ea), py(g)], [X(ea), py(g - 0.1)], [X(face), py(g - 0.1)]]), 'url(#' + apPat + ')', 0.25);
        s += soil(Math.min(X(ea), X(ea + d * 0.8)), Math.max(X(ea), X(ea + d * 0.8)), py(g));
      });
      /* пол по грунту */
      s += R(X(iv[0] - 0.3), py(-0.37), (iv[1] - iv[0] + 0.6) * k, 0.3 * k, 'url(#hsand)', 0.13);
      s += R(X(iv[0]), py(-0.32), (iv[1] - iv[0]) * k, 0.05 * k, 'url(#heps)', 0.15) + R(X(iv[0]), py(-0.07), (iv[1] - iv[0]) * k, 0.25 * k, 'url(#hcon)', 0.3);
    });
    sd.rooms.forEach(function (r) { s += R(X(r.s0), py(-0.02), (r.s1 - r.s0) * k, 0.05 * k, '#ece9e3', 0.1) + R(X(r.s0), py(0), (r.s1 - r.s0) * k, 0.02 * k, '#cfc7b8', 0.1); });
    if (sd.terr) { var t0 = sd.terr[0], t1 = sd.terr[1]; s += R(X(t0), py(-0.05), (t1 - t0) * k, 0.05 * k, 'url(#hwood)', 0.2) + R(X(t0), py(-0.1), (t1 - t0) * k, 0.05 * k, '#fff', 0.15); s += soil(X(t0), X(t1), py(M.ground)); s += Tx(X((t0 + t1) / 2), py(0.6), 'терраса', 2.1, 'middle', null, '#555'); }
    /* перекрытие */
    sd.ins.forEach(function (iv) {
      var a = iv[0] + M.tExt / 1000, b = iv[1] - M.tExt / 1000; if (b <= a) return;
      var topL = [], c = M.CEIL, hj = c + 0.2375;
      for (var sv = a; sv <= b + 1e-9; sv += 0.05) { var u = under(sv); topL.push([sv, u == null ? hj : Math.min(hj, u)]); }
      topL = simplify(topL);
      if (!flat) {
        s += Pth(poly(topL.map(function (p) { return [X(p[0]), py(p[1])]; }).concat([[X(b), py(c + 0.0375)], [X(a), py(c + 0.0375)]])), 'url(#hins)', 0.15);
        for (var j = a + 0.15; j < b - 0.06; j += 0.6) { var uj = under(j + 0.025); if (uj == null || uj > c + 0.2375) s += R(X(j), py(c + 0.2375), 0.05 * k, 0.2 * k, 'url(#hwood)', 0.15); }
        s += R(X(a), py(c + 0.0375), (b - a) * k, 0.025 * k, 'url(#hwood)', 0.12);
      }
      s += R(X(a), py(c + 0.0125), (b - a) * k, 0.0125 * k, '#fff', 0.12) + L(X(a), py(c), X(b), py(c), 0.3);
    });
    /* кровля */
    var offs = [], o = 0, ir = -1;
    M.roofL.forEach(function (l, i) { offs.push([o, o + l[1]]); if (/Стропила|плита/.test(l[0])) ir = i; o += l[1]; });
    var kind = function (nm) { return /кровля|черепица|фальц|мембрана LOGIC|Наплавляемая|Гравийный|Зелёная/i.test(nm) ? 'cov' : /мембрана|Пароизоляция|ковёр/i.test(nm) ? 'film' : /^Утеплитель|Теплоизоляция|PIR/i.test(nm) ? 'ins' : /Стропила/.test(nm) ? 'raf' : /плита/.test(nm) ? 'slab' : 'wood'; };
    sd.roof.forEach(function (seg) {
      var band = function (o0, o1, fill, sw) { var top = seg.map(function (p) { return [X(p[0]), py(p[1] - o0 / 1000 / cosA)]; }), bot = seg.slice().reverse().map(function (p) { return [X(p[0]), py(p[1] - o1 / 1000 / cosA)]; }); return Pth(poly(top.concat(bot)), fill, sw); };
      var line = function (om, wd, da) { return Pth('M' + seg.map(function (p) { return f(X(p[0])) + ' ' + f(py(p[1] - om / 1000 / cosA)); }).join(' L'), 'none', wd, '#000', da ? ' stroke-dasharray="' + da + '"' : ''); };
      for (var i = M.roofL.length - 1; i >= 0; i--) {
        var l = M.roofL[i], o0 = offs[i][0], o1 = offs[i][1], kd = kind(l[0]);
        if (kd === 'film') s += line(o0, 0.14, '1.2 0.5');
        else if (kd === 'cov') s += band(o0, Math.max(o1, o0 + 35), '#3a3a3a', 0.15);
        else if (kd === 'raf' || kd === 'ins') s += band(o0, o1, 'url(#hins)', 0.2);
        else if (kd === 'slab') s += band(o0, o1, 'url(#hcon)', 0.3);
        else s += band(o0, o1, '#fff', 0.12);
      }
      s += line(0, 0.35);
    });
    /* стены */
    var layersOf = function (outer, d) { var r = [], p = outer; M.ext.forEach(function (l) { var q = p + d * l.t / 1000; r.push({ a: Math.min(p, q), b: Math.max(p, q), l: l }); p = q; }); return r; };
    var opsDraw = function (w0, w1, ops, cm, ext) {
      var out = '';
      ops.forEach(function (op) {
        var lo = op.sill || 0, hi = op.head || 2.1;
        out += R(X(w0), py(hi), (w1 - w0) * k, (hi - lo) * k, '#fff');
        out += L(X(w0), py(hi), X(w1), py(hi), 0.4) + (lo > 0.01 ? L(X(w0), py(lo), X(w1), py(lo), 0.4) : '');
        if (op.kind === 'win' || op.kind === 'terrace' || op.kind === 'extdoor') out += R(X(cm - 0.035), py(hi), 0.07 * k, (hi - lo) * k, op.kind === 'extdoor' ? '#555' : (M.cfg.frames.color || '#fff'), 0.2) + (op.kind !== 'extdoor' ? L(X(cm), py(hi), X(cm), py(lo), 0.12, '#fff') : '');
      });
      return out;
    };
    sd.walls.forEach(function (wi) {
      var w = wi.w;
      if (!w.ext) {
        var ht = M.CEIL, u = under((wi.s0 + wi.s1) / 2); if (u != null && u < ht) ht = u;
        s += quad(wi.s0, wi.s1, -0.07, -0.07, ht, ht, wi.thin ? '#d6d6d6' : 'url(#hb)', 0.3);
        s += opsDraw(wi.s0, wi.s1, wi.ops, (wi.s0 + wi.s1) / 2, false);
        return;
      }
      /* наружная: где снаружи — по контуру */
      var pa = sd.P(wi.s0 - 0.05), outerLow = !inPoly(M.outline, pa[0], pa[1]), outer = outerLow ? wi.s0 : wi.s1, d = outerLow ? 1 : -1;
      var lays = layersOf(outer, d), cz = null;
      lays.forEach(function (z) {
        var fill = z.l.h ? 'url(#' + z.l.h + ')' : '#fff', ua = under(z.a), ub = under(z.b);
        if (ua == null) ua = M.eave; if (ub == null) ub = M.eave;
        if (z.l.core) { cz = z; var hA = ua - 0.15, hB = ub - 0.15, hdMax = wi.ops.reduce(function (q, op) { return Math.max(q, op.head || 0); }, 0), bA = Math.max(hA - 0.25, hdMax), bB = Math.max(hB - 0.25, hdMax); s += quad(z.a, z.b, -0.07, -0.07, hA, hB, fill, 0.4); if (hA - bA > 0.04 && hB - bB > 0.04) s += quad(z.a, z.b, bA, bB, hA, hB, 'url(#hcon)', 0.25); }
        else if (z.l.key === 'plasterIn') s += quad(z.a, z.b, 0, 0, Math.min(ua, M.CEIL + 0.24) - 0.15, Math.min(ub, M.CEIL + 0.24) - 0.15, fill, 0.15);
        else s += quad(z.a, z.b, -0.07, -0.07, ua - 0.15, ub - 0.15, fill, 0.15);
      });
      if (cz) {
        var cm = (cz.a + cz.b) / 2, w0 = Math.min(outer, outer + d * M.tExt / 1000), w1 = Math.max(outer, outer + d * M.tExt / 1000);
        if (!flat) { var um = under(cm); if (um != null) s += R(X(cm - 0.075), py(um), 0.15 * k, 0.15 * k, 'url(#hwood)', 0.2); }
        s += opsDraw(w0, w1, wi.ops, cm, true);
        /* свес: подшивка и лобовая доска */
        if (!flat && sd.roof.length) {
          var edge = null, stp = 0.02 * d * -1;
          for (var sv = outer; ; sv += stp) { if (roofAt(sd, sv) == null) break; edge = sv; if (Math.abs(sv - outer) > 3) break; }
          if (edge != null && Math.abs(edge - outer) > 0.08) { var ue = under(edge); if (ue != null) s += L(X(outer), py(ue), X(edge), py(ue), 0.35) + L(X(edge), py(ue), X(edge), py(roofAt(sd, edge)), 0.3); }
        }
        if (flat) { var pt = M.eave + 0.45; if (M.g.flatEdge !== 'overhang') s += quad(cz.a, cz.b, M.eave - 0.2, M.eave - 0.2, pt, pt, 'url(#hb)', 0.35) + R(X(Math.min(w0, w1) - 0.03), py(pt + 0.03), (Math.abs(w1 - w0) + 0.06) * k, 0.03 * k, '#555', 0.15); }
      }
    });
    /* подписи помещений */
    sd.rooms.forEach(function (r) { if (r.s1 - r.s0 < 1.3) return; var nm = (r.s1 - r.s0) < 2.3 && SHORT[r.r.type] ? SHORT[r.r.type] : r.r.name; s += Tx(X((r.s0 + r.s1) / 2), py(1.3), nm, 2.2, 'middle'); });
    /* отметки */
    var sR = X(sMax) + 8, topH = 0; sd.roof.forEach(function (g) { g.forEach(function (p) { topH = Math.max(topH, p[1]); }); });
    if (flat) topH = M.g.flatEdge !== 'overhang' ? M.eave + 0.45 : M.eave;
    var marks = [[topH, lvl(topH)], [M.CEIL, lvl(M.CEIL)], [0, lvl(0)], [M.ground, lvl(M.ground)]];
    if (!flat && Math.abs(M.eave - M.CEIL) > 0.12) marks.splice(1, 0, [M.eave, lvl(M.eave)]);
    marks.forEach(function (mk) { s += levelMark(sR, py(mk[0]), X(sMax) + 1, mk[1]); });
    s += chainPts(marks.map(function (mk) { return mk[0]; }).reverse(), X(sMin) - 12, false, function (h) { return py(h); });
    /* оси */
    var axes = (sd.dir === 'x' ? M.axX : M.axY).slice().sort(function (a, b) { return a.v - b.v; });
    var yAx = py(M.ground) + 9;
    s += chainPts(axes.map(function (a) { return a.v; }), yAx, true, X);
    axes.forEach(function (a) { s += L(X(a.v), yAx, X(a.v), yAx + 4, 0.1) + bubble(X(a.v), yAx + 7.6, a.n); });
    var cxT = (X(sMin) + X(sMax)) / 2;
    s += Tx(cxT, yAx + 17, title, 3.6, 'middle', 700) + L(cxT - 13, yAx + 18.2, cxT + 13, yAx + 18.2, 0.3);
    return { s: s, w: (sMax - sMin) * k + 46 };
  }
  function sectionSheets(M) {
    var cuts = sectionCuts(M), k = 10;
    var d1 = sectionData(M, cuts.s11), d2 = sectionData(M, cuts.s22);
    var ext = function (d) { var a = d.ins[0][0], b = d.ins[d.ins.length - 1][1]; d.roof.forEach(function (g) { a = Math.min(a, g[0][0]); b = Math.max(b, g[g.length - 1][0]); }); if (d.terr) { a = Math.min(a, d.terr[0]); b = Math.max(b, d.terr[1]); } return (b - a) * k + 50; };
    var w1 = ext(d1), w2 = ext(d2), gy = 128;
    var legend = function () {
      var col = function (x, n, title, lines) {
        var out = C(x + 2.3, 181.6, 2.3, '#fff', 0.3) + Tx(x + 2.3, 182.5, String(n), 2.5, 'middle', 700) + Tx(x + 6.5, 182.7, title, 2.8, null, 700), yy = 189.5;
        lines.forEach(function (t, i) { wrap((i + 1) + '. ' + t, 50).forEach(function (p, j) { out += Tx(x + (j ? 3.4 : 0), yy, p, 2.15); yy += 3.1; }); yy += 0.7; });
        return out;
      };
      var o = col(24, 1, M.flat ? 'Плоская кровля (сверху вниз)' : 'Кровля (сверху вниз)', M.roofL.map(function (l) { return l[0]; }));
      o += col(88, 2, 'Наружная стена (снаружи внутрь)', M.ext.map(function (l) { return l.n; }));
      o += col(152, 3, 'Пол по грунту (сверху вниз)', M.floorL.map(function (l) { return l[0]; }));
      if (!M.flat) o += col(216, 4, 'Перекрытие (сверху вниз)', M.ceilL.map(function (l) { return l[0]; }));
      var nt = ['1. За отметку ±0.000 принят уровень чистого пола. Размеры — в мм, отметки — в м.', '2. Высоты, уклон кровли ' + a1(M.alpha) + '° и свесы — по модели конструктора (те же, что в 3D).', '3. Составы конструкций — по типовой комплектации исполнителя.', '4. Сечения стропил, балок, армирование плиты и армопояса — по расчёту на стадии РД.', '5. Фундамент показан условно, тип — по инженерной геологии участка.'];
      var yq = 182.7, s2 = Tx(282, yq, 'Примечания', 2.8, null, 700); yq += 5;
      nt.forEach(function (t) { wrap(t, 54).forEach(function (p, j) { s2 += Tx(282 + (j ? 3.4 : 0), yq, p, 2.15); yq += 3.1; }); yq += 0.6; });
      return o + s2;
    };
    if (w1 + w2 <= 392) {
      var a = drawSection(M, d1, 'Разрез 1–1', 20, gy, k), b = drawSection(M, d2, 'Разрез 2–2', 20 + w1, gy, k);
      return [{ title: 'Разрезы 1–1, 2–2', scale: 'М 1:100', body: a.s + b.s + legend() }];
    }
    /* не помещаются рядом — по листу на разрез, масштаб крупнее, если влезает */
    var pick = function (d, gyy) { var top = M.top + 0.6 - M.ground; for (var i = 0; i < 4; i++) { var sc = [50, 75, 100, 200][i], kk = 1000 / sc; if (ext(d) / k * kk <= 380 && top * kk <= gyy - 18) return sc; } return 200; };
    var sc1 = pick(d1, 150), k1 = 1000 / sc1, sc2 = pick(d2, 150), k2 = 1000 / sc2;
    var w1b = ext(d1) / k * k1, w2b = ext(d2) / k * k2;
    var sa = drawSection(M, d1, 'Разрез 1–1', Math.max(20, 210 - w1b / 2), 150, k1), sb = drawSection(M, d2, 'Разрез 2–2', Math.max(20, 210 - w2b / 2), 150, k2);
    return [{ title: 'Разрез 1–1', scale: 'М 1:' + sc1, body: sa.s + legend() }, { title: 'Разрез 2–2', scale: 'М 1:' + sc2, body: sb.s }];
  }

  /* ---------- фасады (снимки с 3D той же модели) ---------- */
  function facadeName(M, side) {
    var nx = M.axX.length, ny = M.axY.length, X0 = M.axX[0] ? M.axX[0].n : '1', X1 = M.axX[nx - 1] ? M.axX[nx - 1].n : '2', Ylo = M.axY[0] ? M.axY[0].n : 'Б', Yhi = M.axY[ny - 1] ? M.axY[ny - 1].n : 'А';
    return side === 'south' ? 'Фасад ' + X0 + '–' + X1 : side === 'north' ? 'Фасад ' + X1 + '–' + X0 : side === 'west' ? 'Фасад ' + Ylo + '–' + Yhi : 'Фасад ' + Yhi + '–' + Ylo;
  }
  function facadeSheet(M, side, shot) {
    if (!shot || !shot.url) return { s: Tx(217.5, 120, 'Снимок фасада не получен: 3D-модель недоступна. Обновите эскизный проект.', 3, 'middle'), scale: '' };
    var ww = Math.abs(shot.r - shot.l), hh = shot.t - shot.b, scale = scalePick(ww, hh, 330, 175, [50, 75, 100, 200]), k = 1000 / scale;
    var W = ww * k, H = hh * k, x0 = 200 - W / 2, y0 = 16 + (190 - H) / 2;
    var s = '<image href="' + shot.url + '" x="' + f(x0) + '" y="' + f(y0) + '" width="' + f(W) + '" height="' + f(H) + '" preserveAspectRatio="none"/>';
    var Xp = function (p) { return x0 + (p - shot.l) / (shot.r - shot.l) * W; }, py = function (h) { return y0 + (shot.t - h) * k; };
    var lx = x0 + W + 4;
    var heads = M.win.filter(function (w) { return w.ext; }).map(function (w) { return w.head || 2.4; }), hd = heads.length ? Math.max.apply(null, heads) : null;
    var marks = [[M.top, lvl(M.top)]];
    if (!M.flat && M.eave < M.top - 0.3) marks.push([M.eave, lvl(M.eave)]);
    if (hd && hd < M.eave - 0.15) marks.push([hd, lvl(hd)]);
    marks.push([0, '±0.000'], [M.ground, lvl(M.ground)]);
    marks.forEach(function (mk) { s += fmark(lx, py(mk[0]), x0 + W - 2, mk[1]); });
    var axes = side === 'north' || side === 'south' ? M.axX : M.axY;
    if (axes.length) { var ends = [axes[0], axes[axes.length - 1]], yb = py(M.ground) + 4; ends.forEach(function (a) { var x = Xp(a.v); s += L(x, py(M.ground), x, yb + 3, 0.1, '#000', '3 1 0.5 1') + bubble(x, yb + 6.6, a.n); }); }
    var info = ['Стены: ' + (M.fk === 'brick' ? 'облицовочный кирпич' : M.fk === 'stone' ? 'облицовочный камень' : 'фасадная штукатурка') + ' «' + M.cfg.facade.label + '»', 'Кровля: ' + (M.flat ? M.cfg.flatCover.label : M.cfg.roofCover.label + ', «' + M.cfg.roof.label + '»'), 'Окна: REHAU Intelio 80, «' + M.cfg.frames.label + '»', 'Входная дверь: «' + M.cfg.door.label + '»', 'Цоколь: штукатурка «' + M.cfg.plinth.label + '»', M.flat ? 'Парапет: оцинкованный отлив в цвет кровли' : 'Подшивка свесов: «' + M.cfg.lining.label + '»'];
    s += stackBottom(24, 226, 120, info, 2.6).s;
    return { s: s, scale: 'М 1:' + scale };
  }

  /* ---------- план кровли: вид сверху с 3D + размеры и уклоны ---------- */
  function roofSheet(M, shot) {
    var V = planView(M, { cx: 165 }), X = V.X, Y = V.Y, k = V.k, s = '';
    if (shot && shot.url) {
      var x0 = X(shot.x0), y0 = Y(shot.y0), w = (shot.x1 - shot.x0) * k, h = (shot.y1 - shot.y0) * k;
      s += '<image href="' + shot.url + '" x="' + f(x0) + '" y="' + f(y0) + '" width="' + f(w) + '" height="' + f(h) + '" preserveAspectRatio="none"/>';
    } else s += Tx(165, 120, 'Снимок кровли не получен: 3D-модель недоступна', 3, 'middle');
    s += Pth(poly(M.outline.map(function (p) { return [X(p[0]), Y(p[1])]; })), 'none', 0.2, '#555', ' stroke-dasharray="2 1"');
    var arrow = function (x0, y0, x1, y1) { var dx = x1 - x0, dy = y1 - y0, Ln = Math.sqrt(dx * dx + dy * dy) || 1, ux = dx / Ln, uy = dy / Ln, hx = x1 - ux * 2.6, hy = y1 - uy * 2.6; return L(x0, y0, hx, hy, 0.3, '#fff') + L(x0, y0, hx, hy, 0.18) + Pth('M' + f(x1) + ' ' + f(y1) + ' L' + f(hx - uy * 1.1) + ' ' + f(hy + ux * 1.1) + ' L' + f(hx + uy * 1.1) + ' ' + f(hy - ux * 1.1) + ' Z', '#000'); };
    var lab = function (x, y, t) { return R(x - 1, y - 3.2, t.length * 1.55 + 2, 4.6, '#fff', 0.15) + Tx(x, y, t, 2.6); };
    if (M.flat) { var c = [(M.ob.x0 + M.ob.x1) / 2, (M.ob.y0 + M.ob.y1) / 2]; s += lab(X(c[0]) - 10, Y(c[1]), 'i = 1,5–3% к воронкам'); }
    else if (M.R.type === 'shed') { var cx2 = (M.ob.x0 + M.ob.x1) / 2, yA = M.shedDown < 0 ? M.ob.y1 : M.ob.y0, yB = M.shedDown < 0 ? M.ob.y0 : M.ob.y1; s += arrow(X(cx2), Y(yB - (yB - yA) * 0.2), X(cx2), Y(yA + (yB - yA) * 0.2)) + lab(X(cx2) + 2, Y((yA + yB) / 2), 'i = ' + a1(M.alpha) + '°'); }
    else M.vols.forEach(function (v) {
      var along = v.axis === 'x', uc = along ? (v.x0 + v.x1) / 2 : (v.y0 + v.y1) / 2, V0 = along ? v.y0 : v.x0, V1 = along ? v.y1 : v.x1, vc = (V0 + V1) / 2;
      var P = function (u, w) { return along ? [X(u), Y(w)] : [X(w), Y(u)]; };
      var Lu = (along ? v.x1 - v.x0 : v.y1 - v.y0), du = Math.min(1.2, Lu / 5);
      [[vc - 0.3, V0 + 0.3, -du], [vc + 0.3, V1 - 0.3, du]].forEach(function (seg) { var a = P(uc + seg[2], seg[0]), b = P(uc + seg[2], seg[1]); s += arrow(a[0], a[1], b[0], b[1]); var mpt = P(uc + seg[2], (seg[0] + seg[1]) / 2); s += lab(mpt[0] + 2, mpt[1] + 1, 'i = ' + a1(M.alpha) + '°'); });
    });
    if (!M.flat && M.R.type !== 'shed') M.vols.forEach(function (v) {
      var along = v.axis === 'x', U0 = along ? v.x0 : v.y0, U1 = along ? v.x1 : v.y1, V0 = along ? v.y0 : v.x0, V1 = along ? v.y1 : v.x1, Lv = V1 - V0, vc = (V0 + V1) / 2, ov = M.R.ov, hip = M.R.type === 'hip';
      var P = function (u, w) { return along ? [X(u), Y(w)] : [X(w), Y(u)]; };
      var end = function (side) { var u = side ? U1 : U0, sg = side ? 1 : -1, kind = v.ends[side]; if (kind === 'joined') return { r: u + sg * Lv / 2, e: null }; if (hip) return { r: u - sg * Lv / 2, e: u + sg * ov }; return { r: u + sg * ov, e: null }; };
      var A = end(0), B = end(1), ra = P(A.r, vc), rb = P(B.r, vc);
      s += L(ra[0], ra[1], rb[0], rb[1], 0.6);
      [[A, 0], [B, 1]].forEach(function (q) { if (q[0].e == null) return; var rp = q[1] ? rb : ra; [V0 - ov, V1 + ov].forEach(function (wv) { var c = P(q[0].e, wv); s += L(rp[0], rp[1], c[0], c[1], 0.45); }); });
    });
    var ax = axesAndDims(M, V, { noOpen: true });
    s += ax.s;
    var ovP = offPoly(M.outline, M.flat ? M.flatOv : M.R.ov), ob2 = bboxOf(ovP);
    s += chainPts([ob2.x0, M.ob.x0, M.ob.x1, ob2.x1], ax.top - 18, true, X);
    var lx = 318, sy = 34, sym = [
      [L(lx, sy + 3, lx + 10, sy + 3, 0.6), M.flat ? 'Парапет' : 'Конёк, рёбра, ендовы — по 3D-модели'],
      [L(lx, sy + 3, lx + 10, sy + 3, 0.2, '#555', '2 1'), 'Наружный контур стен'],
      [arrow(lx, sy + 3, lx + 10, sy + 3), 'Направление уклона']
    ];
    s += Tx(lx, sy - 6, 'Условные обозначения', 3.2, null, 700);
    sym.forEach(function (it, i) { s += '<g transform="translate(0 ' + (i * 8.5) + ')">' + it[0] + Tx(lx + 14, sy + 4.2, it[1], 2.7) + '</g>'; });
    var info = M.flat ? ['Покрытие: ' + M.cfg.flatCover.label, 'Плоская кровля, разуклонка 1,5–3% к внутренним воронкам', 'Верх парапета ' + lvl(M.top), 'Количество воронок и аварийные переливы — по расчёту']
      : ['Покрытие: ' + M.cfg.roofCover.label, 'Цвет: «' + M.cfg.roof.label + '»', 'Тип: ' + ({ gable: 'двускатная', hip: 'вальмовая', shed: 'односкатная' }[M.R.type] || M.R.type) + ', уклон ' + a1(M.alpha) + '°', 'Конёк ' + lvl(M.top) + ', свес ' + thou(mm(M.R.ov)) + ' мм', 'Водосток, снегозадержатели и вентвыходы — в цвет кровли', 'Подшивка свесов: «' + M.cfg.lining.label + '»'];
    s += stack(lx, sy + 32, 92, info, 2.8).s;
    return { s: s, scale: 'М 1:' + V.scale };
  }

  /* ---------- спецификации ---------- */
  function specSheet(M) {
    var fc = M.cfg.frames.color || '#34383B', T = M.wlist;
    var cw = Math.min(33, (386 - 104) / Math.max(1, T.length));
    var rooms = function (t) { var ids = []; t.items.forEach(function (it) { var r = it.link && it.link[0]; if (r && ids.indexOf(r) < 0) ids.push(r); }); return ids.map(function (id) { var r = M.roomBy[id]; return r ? r.name : id; }).join(', '); };
    var by = {}; T.forEach(function (t) { by[t.m] = t; });
    var rows = [
      ['Полный ID элемента', 8, function (mk) { return mk; }],
      ['Наименование окна', 13, function (mk) { return by[mk].name; }],
      ['Количество', 8, function (mk) { return String(by[mk].items.length); }],
      ['Помещение', 15, function (mk) { return rooms(by[mk]); }],
      ['Размер Ш × В, мм', 8, function (mk) { return thou(by[mk].w) + '×' + thou(by[mk].h); }],
      ['Номинальная площадь проёма, м²', 8, function (mk) { return (by[mk].w * by[mk].h / 1e6).toFixed(2); }],
      ['Высота подоконника, мм', 8, function (mk) { return thou(by[mk].sill); }],
      ['Высота перемычки, мм', 8, function (mk) { return thou(by[mk].head); }],
      ['Профиль и цвет', 13, function () { return 'REHAU Intelio 80, «' + M.cfg.frames.label + '»'; }],
      ['2D-символ', 18, function (mk, c0, yy, cwd, h) { return { svg: sym2d(c0 + cwd / 2, yy + h / 2, Math.min(cwd - 6, by[mk].w / 1000 * 11), false) }; }],
      ['Вид со стороны, противоположной стороне открывания', 46, function (mk, c0, yy, cwd, h) { var t = by[mk], kk = Math.min((cwd - 8) / (t.w / 1000), (h - 8) / (t.h / 1000)), ww = t.w / 1000 * kk, hh = t.h / 1000 * kk; return { svg: winSketch(c0 + cwd / 2 - ww / 2, yy + h / 2 - hh / 2, ww, hh, t.scheme, fc) }; }]
    ];
    return catalog('Каталог окон', 217.5, 22, 104, cw, T.map(function (t) { return t.m; }), rows);
  }
  function doorSheet(M) {
    var T = M.dlist, by = {}; T.forEach(function (t) { by[t.m] = t; });
    var cw = Math.min(33, (386 - 104) / Math.max(1, T.length)), dc = M.cfg.door ? '#555' : '#555';
    var rooms = function (t) { var ids = []; t.items.forEach(function (it) { (it.link || []).forEach(function (r) { if (r && r !== 'out' && r.indexOf('corr') !== 0 && ids.indexOf(r) < 0) ids.push(r); }); }); return ids.map(function (id) { var r = M.roomBy[id]; return r ? r.name : id; }).join(', '); };
    var rows = [
      ['Полный ID элемента', 8, function (mk) { return mk; }],
      ['Наименование двери', 13, function (mk) { return by[mk].name; }],
      ['Количество', 8, function (mk) { return String(by[mk].items.length); }],
      ['Помещение', 17, function (mk) { return rooms(by[mk]); }],
      ['Размер Ш × В, мм', 8, function (mk) { return thou(by[mk].w) + '×' + thou(by[mk].h); }],
      ['Открывание', 8, function (mk) { return by[mk].ext ? 'Распашная, наружу' : 'Распашная'; }],
      ['Цвет', 8, function (mk) { return by[mk].ext ? '«' + M.cfg.door.label + '»' : 'по проекту интерьера'; }],
      ['Вид со стороны, противоположной стороне открывания', 52, function (mk, c0, yy, cwd, h) { var t = by[mk], kk = Math.min((cwd - 10) / (t.w / 1000), (h - 8) / (t.h / 1000)), ww = t.w / 1000 * kk, hh = t.h / 1000 * kk; return { svg: winSketch(c0 + cwd / 2 - ww / 2, yy + h / 2 - hh / 2, ww, hh, 'door', dc) }; }]
    ];
    return catalog('Каталог дверей', 217.5, 30, 104, cw, T.map(function (t) { return t.m; }), rows);
  }

  /* ---------- общие данные, титул, визуализация ---------- */
  function generalSheet(M, list, checks) {
    var s = '', cfg = M.cfg;
    s += Tx(24, 14, 'Ведомость листов', 3.4, null, 700);
    var vt = gtable(24, 17, [16, 90, 22], ['Лист', 'Наименование', 'Прим.'], list.map(function (t) { return [t[0], t[1], t[2] || '']; }), 2.5);
    s += vt.s;
    var yT = vt.bot + 10;
    s += Tx(24, yT - 3, 'Технико-экономические показатели', 3.4, null, 700);
    var beds = M.rooms.filter(function (r) { return r.type === 'bed' || r.type === 'master'; }).length, baths = M.rooms.filter(function (r) { return /^(bath|ensuite|wc)$/.test(r.type); }).length;
    var tep = [['Общая площадь помещений', a2(M.total) + ' м²'], ['Жилая площадь (комнаты и кухня-гостиная)', a2(M.living) + ' м²'], ['Площадь застройки (по наружному контуру стен)', a1(M.footprint) + ' м²'], ['Терраса', M.hasT ? a2(M.tA) + ' м², ' + (M.covered ? 'с навесом' : 'открытая') : 'нет'], ['Этажность', '1'], ['Спальни / санузлы', beds + ' / ' + baths], ['Габариты по наружным граням', a2(M.ob.x1 - M.ob.x0) + ' × ' + a2(M.ob.y1 - M.ob.y0) + ' м'], ['Высота от земли до конька', a2(M.heightTotal) + ' м'], ['Потолок', a2(M.CEIL) + ' м'], [M.flat ? 'Кровля' : 'Уклон кровли', M.flat ? 'плоская' : a1(M.alpha) + '°'], ['Наружные стены', M.tExt + ' мм']];
    var tt = gtable(24, yT, [80, 48], ['Показатель', 'Значение'], tep, 2.5);
    s += tt.s;
    var rows = [
      ['Планировка', (M.m.meta && ({ 'linear-corridor': 'Прямоугольный дом с коридором', 'L-wing': 'Г-образный дом', 'U-courtyard': 'П-образный дом' }[M.m.meta.typology])) || 'Одноэтажный дом'],
      ['Стены', M.core.name + ' ' + M.core.t + ' мм (принято по толщине стены)'],
      ['Фасад', (M.fk === 'brick' ? 'Облицовочный кирпич' : M.fk === 'stone' ? 'Облицовочный камень' : 'Фасадная штукатурка') + ' «' + cfg.facade.label + '»'],
      ['Кровля', M.flat ? cfg.flatCover.label + ', плоская' : cfg.roofCover.label + ', «' + cfg.roof.label + '»'],
      ['Водосток, снегозадержатели', M.flat ? 'Внутренние воронки' : 'В цвет кровли'],
      ['Подшивка свесов', M.flat ? '—' : cfg.lining.label],
      ['Окна', 'REHAU Intelio 80, «' + cfg.frames.label + '»'],
      ['Входная дверь', '«' + cfg.door.label + '»'],
      ['Терраса', M.hasT ? (M.covered ? 'С навесом' : 'Открытая') + ', настил «' + cfg.deck.label + '»' : 'Нет'],
      ['Цоколь', cfg.plinth.label],
      ['Отмостка', cfg.apronType.label + ', ' + cfg.apronColor.label.toLowerCase()],
      ['Комплектация', 'Не выбрана, обсудим с менеджером']
    ];
    s += Tx(160, 14, 'Выбранная комплектация', 3.4, null, 700);
    s += gtable(160, 17, [40, 80], ['Раздел', 'Решение'], rows, 2.4).s;
    var kx = 288;
    s += Tx(kx, 14, 'Самопроверка проекта', 3.4, null, 700);
    var yk = 22, col = { ok: '#2f6b45', warn: '#b4532a', info: '#5b6470' }, sym = { ok: '✓', warn: '!', info: 'i' };
    checks.forEach(function (c) {
      var parts = wrap(c.text, 60);
      if (yk + parts.length * 3.2 > 232) return;
      s += C(kx + 2, yk - 0.8, 1.7, col[c.lvl]) + Tx(kx + 2, yk + 0.1, sym[c.lvl], 2.2, 'middle', 700, '#fff');
      parts.forEach(function (p, k) { s += Tx(kx + 5.5, yk + k * 3.2, p, 2.05); });
      yk += parts.length * 3.2 + 2.2;
    });
    var nts = ['Общие указания', '1. Эскизный проект сформирован в конструкторе ' + BR().name + ' по выбранному варианту (код ' + M.code + ', ' + M.date + ').', '2. Документ — эскиз, не рабочая документация. Самопроверка по СП не заменяет проверку и подпись специалиста; конструктивные решения, сечения и узлы — на стадии РД.', '3. За отметку ±0.000 принят уровень чистого пола, цоколь 300 мм. Размеры — в мм, отметки — в м.', '4. Нормы и теплотехника — для Московской области. Отступы от границ и облик — по ПЗЗ участка.'];
    var yn = Math.max(tt.bot + 10, 196);
    nts.forEach(function (t, i) { wrap(t, 96).forEach(function (p, k) { s += Tx(24, yn, p, i ? 2.2 : 2.8, null, i || k ? null : 700); yn += 3.4; }); yn += i ? 1 : 1.6; });
    return s;
  }
  function coverSheet(M, shots, logo) {
    var s = '';
    s += '<clipPath id="cvf"><rect x="20" y="5" width="395" height="287"/></clipPath>';
    if (logo) s += '<g clip-path="url(#cvf)"><image href="' + logo + '" x="40" y="14" width="224" height="224" opacity="0.12" preserveAspectRatio="xMidYMid meet"/></g>';
    s += R(20, 5, 395, 287, 'none', 0.5) + R(23, 8, 389, 281, 'none', 0.15);
    s += Tx(217.5, 40, 'Индивидуальный жилой дом', 17, 'middle');
    var addr = M.cfg.address || M.title + ' · ' + a1(M.total) + ' м² · адрес участка уточняется';
    s += Tx(217.5, 63, addr, addr.length > 52 ? 7.5 : 10, 'middle');
    var img = shots && shots.views && shots.views.iso;
    if (img) s += '<image href="' + img + '" x="112" y="80" width="200" height="150" preserveAspectRatio="xMidYMid slice"/>';
    s += Tx(212, 258, 'Эскизный проект', 12, 'middle');
    if (M.cfg.client) s += Tx(212, 268, 'Заказчик: ' + M.cfg.client, 4, 'middle', null, '#444');
    if (logo) s += '<image href="' + logo + '" x="370" y="250" width="36" height="36" preserveAspectRatio="xMidYMid meet"/>';
    else s += Tx(408, 284, BR().name.toUpperCase(), 5, 'end', 700, '#444');
    return s;
  }
  function visSheet(url) { return url ? '<image href="' + url + '" x="85" y="22" width="266" height="200" preserveAspectRatio="xMidYMid slice"/>' : Tx(217.5, 120, 'Визуализация не получена', 3, 'middle'); }

  /* ---------- сборка листов ---------- */
  function build(m, fin, o, shots) {
    shots = shots || { elev: {}, views: {} };
    return getLogo().then(function (logo) {
      var M = compute(m, fin, o), checks = check(M);
      var defs = [['Титульный лист', null, function () { return coverSheet(M, shots, logo); }, true], ['План с расстановкой мебели', null, function () { return planSheet(M); }]];
      sectionSheets(M).forEach(function (sh) { defs.push([sh.title, sh.scale, function () { return sh.body; }]); });
      var north = M.porch && M.porch.y1 <= M.ob.y0 + 0.3;
      (north ? ['north', 'south', 'west', 'east'] : ['south', 'north', 'west', 'east']).forEach(function (sd) { defs.push([facadeName(M, sd), null, function () { return facadeSheet(M, sd, shots.elev && shots.elev[sd]); }]); });
      defs.push(['Спецификация окон', null, function () { return specSheet(M); }]);
      defs.push(['Визуализация', null, function () { return visSheet(shots.views && shots.views.iso); }]);
      defs.push(['Визуализация', null, function () { return visSheet(shots.views && shots.views.back); }]);
      defs.push(['План кровли', null, function () { return roofSheet(M, shots.top); }]);
      defs.push(['Узлы', 'М 1:20, 1:5', function () { return nodesSheet(M); }]);
      defs.push(['Спецификация дверей', null, function () { return doorSheet(M); }]);
      defs.push(['Общие данные', null, null]);
      var total = defs.length - 1, lab = function (i) { return i ? String(i).padStart(2, '0') : '—'; };
      var list = defs.map(function (d, i) { return [lab(i), d[0], '']; });
      defs[defs.length - 1][2] = function () { return generalSheet(M, list, checks); };
      var sheets = defs.map(function (d, i) {
        var body = d[2](), scale = d[1];
        if (body && typeof body === 'object') { scale = body.scale || scale; body = body.s; }
        if (!d[3]) body += frame(M, i, total, d[0], scale, logo);
        return { no: i, label: i ? lab(i) : 'Т', title: d[0], body: body };
      });
      return { sheets: sheets, checks: checks, code: M.code, total: M.total, M: M };
    });
  }
  function svgFor(sheet, wpx) {
    var w = wpx || 1680, h = Math.round(w * 297 / 420);
    return '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="' + w + '" height="' + h + '" viewBox="0 0 420 297" font-family="' + FONT + '">' + DEFS + '<rect width="420" height="297" fill="#fff"/>' + sheet.body + '</svg>';
  }
  function dataUrl(sheet, wpx) { return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgFor(sheet, wpx)); }

  /* PDF: jsPDF с разрешённых CDN (cdnjs, затем jsDelivr) */
  var jsp = null;
  function loadScript(u) { return new Promise(function (ok, no) { var sc = document.createElement('script'); sc.src = u; sc.onload = ok; sc.onerror = function () { no(new Error('нет ' + u)); }; document.head.appendChild(sc); }); }
  function loadJsPdf() {
    if (window.jspdf && window.jspdf.jsPDF) return Promise.resolve(window.jspdf.jsPDF);
    if (jsp) return jsp;
    var ok = function () { if (window.jspdf && window.jspdf.jsPDF) return window.jspdf.jsPDF; throw new Error('jsPDF'); };
    jsp = loadScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js').then(ok).catch(function () { return loadScript('https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js').then(ok); }).catch(function (e) { jsp = null; throw new Error('Не удалось загрузить модуль PDF'); });
    return jsp;
  }
  function raster(sheet, W) {
    return new Promise(function (res, rej) {
      var H = Math.round(W * 297 / 420), img = new Image();
      img.onload = function () { try { var c = document.createElement('canvas'); c.width = W; c.height = H; var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.drawImage(img, 0, 0, W, H); res(c.toDataURL('image/jpeg', 0.9)); } catch (e) { rej(e); } };
      img.onerror = function () { rej(new Error('Лист ' + sheet.label + ' не отрисовался')); };
      img.src = dataUrl(sheet, W);
    });
  }
  function toPdf(res, onProgress) {
    var small = window.matchMedia && matchMedia('(max-width: 820px), (pointer: coarse)').matches, W = small ? 2000 : 2480;
    return loadJsPdf().then(function (JsPDF) {
      var doc = new JsPDF({ orientation: 'landscape', unit: 'mm', format: 'a3', compress: true }), i = 0;
      var step = function () {
        if (i >= res.sheets.length) return Promise.resolve();
        var sh = res.sheets[i];
        if (onProgress) onProgress(i + 1, res.sheets.length);
        return raster(sh, W).then(function (jpg) { if (i) doc.addPage('a3', 'landscape'); doc.addImage(jpg, 'JPEG', 0, 0, 420, 297, undefined, 'FAST'); i++; return new Promise(function (r) { setTimeout(r, 0); }).then(step); });
      };
      return step().then(function () {
        doc.setProperties({ title: 'Эскизный проект — ' + res.M.title + ' (' + res.code + ')', author: BR().name, subject: 'Эскизный проект' });
        var name = res.fileName || ('Эскизный_проект_' + res.code + '.pdf'), blob = doc.output('blob');
        return { name: name, size: blob.size, blob: blob };
      });
    });
  }

  /* ---------- снимки фасадов и видов: отдельный невидимый 3D той же модели ---------- */
  function takeShots(m, fin) {
    return new Promise(function (res) {
      if (!window.OTHouse3D || !window.OTHouse3D.mount) return res(null);
      var el = document.createElement('div'); el.style.cssText = 'position:fixed;left:-4000px;top:0;width:1200px;height:900px;pointer-events:none;opacity:0';
      document.body.appendChild(el);
      var api = window.OTHouse3D.mount(el), t0 = Date.now(), done = false;
      api._offscreen = true;
      api.update(m, fin, true);
      var end = function (v) { if (done) return; done = true; try { api.dispose(); } catch (e) {} if (el.parentNode) el.parentNode.removeChild(el); res(v); };
      (function poll() {
        if (api.error) return end(null);
        if (api.ready && api._holder && api.shots) { setTimeout(function () { var v = null; try { v = api.shots({ pxPerM: 110 }); } catch (e) { console.warn('[эскиз] снимки 3D', e); } end(v); }, 120); return; }
        if (Date.now() - t0 > 25000) return end(null);
        setTimeout(poll, 120);
      })();
    });
  }
  /* модель и отделка, которые сейчас на экране конструктора */
  function current() {
    var api = window.OTHouse3D && window.OTHouse3D._last;
    var m = (api && api._m) || window.__otPlanModel || null, fin = (api && api._mt) || null;
    if (window.__otPlanModel && api && api._m && window.__otPlanModel !== api._m && window.__otPlanModelT > (api._mT || 0)) m = window.__otPlanModel;
    return { m: m, fin: fin };
  }
  function hookPlan() {
    var P = window.OTPlan2D; if (!P || P._skHook) return !!P;
    var orig = P.svg; P.svg = function (m, o) { if (o && o.interactive && m) { window.__otPlanModel = m; window.__otPlanModelT = Date.now(); } return orig.apply(this, arguments); }; P._skHook = 1; return true;
  }
  function pageTitle() {
    var best = null, bs = 0;
    Array.prototype.slice.call(document.querySelectorAll('h1,h2,h3,div,span')).forEach(function (e) {
      if (e.children.length) return; var t = (e.textContent || '').trim(); if (!/^Вариант\s/.test(t) || t.length > 90) return;
      var fs = parseFloat(getComputedStyle(e).fontSize) || 0; if (fs > bs) { bs = fs; best = t; }
    });
    return best || 'Дом';
  }

  /* ---------- окно эскизного проекта ---------- */
  var UI = { res: null, busy: false };
  function css(el, s) { el.style.cssText = s; return el; }
  function btn(label, primary) { var b = document.createElement('button'); b.type = 'button'; b.textContent = label; css(b, 'min-height:40px;border:1px solid ' + (primary ? '#2346D3' : '#3F3931') + ';background:' + (primary ? '#2346D3' : '#1B1815') + ';color:#fff;border-radius:10px;padding:8px 14px;font:600 14px/1.2 Onest,system-ui,sans-serif;cursor:pointer;white-space:nowrap'); return b; }
  function overlay() {
    var ov = document.getElementById('otSkOv'); if (ov) { ov.style.display = 'flex'; return ov; }
    ov = css(document.createElement('div'), 'position:fixed;inset:0;z-index:2147483000;background:#100E0C;display:flex;flex-direction:column;color:#F5F1EB;font:14px/1.45 Onest,system-ui,sans-serif'); ov.id = 'otSkOv';
    var bar = css(document.createElement('div'), 'display:flex;flex-wrap:wrap;align-items:center;gap:10px;padding:10px 12px;border-bottom:1px solid #292520;background:#1B1815');
    var back = btn('← Конструктор'); back.onclick = function () { ov.style.display = 'none'; };
    var ttl = css(document.createElement('div'), 'font-weight:700;font-size:15px;flex:1 1 220px;min-width:0'); ttl.id = 'otSkTitle'; ttl.textContent = 'Эскизный проект';
    var addr = document.createElement('input'); addr.placeholder = 'Адрес участка'; addr.id = 'otSkAddr';
    var cli = document.createElement('input'); cli.placeholder = 'Заказчик'; cli.id = 'otSkCli';
    [addr, cli].forEach(function (i) { css(i, 'min-height:40px;flex:1 1 180px;min-width:140px;border:1px solid #3F3931;background:#100E0C;color:#F5F1EB;border-radius:10px;padding:0 12px;font:inherit'); try { i.value = localStorage.getItem(i.id) || ''; } catch (e) {} i.onchange = function () { try { localStorage.setItem(i.id, i.value); } catch (e) {} }; });
    var upd = btn('Обновить'); upd.onclick = function () { make(); };
    var pdf = btn('Скачать PDF', true); pdf.id = 'otSkPdf'; pdf.onclick = function () { downloadPdf(); };
    bar.appendChild(back); bar.appendChild(ttl); bar.appendChild(addr); bar.appendChild(cli); bar.appendChild(upd); bar.appendChild(pdf);
    var st = css(document.createElement('div'), 'padding:8px 14px;color:#BFB1A0;font-size:13px;min-height:20px'); st.id = 'otSkStatus';
    var body = css(document.createElement('div'), 'flex:1;overflow:auto;-webkit-overflow-scrolling:touch;padding:8px 12px 40px'); body.id = 'otSkBody';
    ov.appendChild(bar); ov.appendChild(st); ov.appendChild(body); document.body.appendChild(ov);
    return ov;
  }
  function status(t, html) { var s = document.getElementById('otSkStatus'); if (s) { if (html) s.innerHTML = t; else s.textContent = t; } }
  function make() {
    if (UI.busy) return; overlay();
    hookPlan();
    var cur = current();
    if (!cur.m) { status('Сначала выберите вариант в конструкторе и нажмите «Взять в работу»: эскизный проект строится по варианту, открытому в работе.'); return; }
    UI.busy = true;
    var title = pageTitle();
    document.getElementById('otSkTitle').textContent = 'Эскизный проект · ' + title;
    var body = document.getElementById('otSkBody'); body.innerHTML = '';
    status('Снимаю фасады, кровлю и виды с 3D-модели…');
    var o = { title: title, address: (document.getElementById('otSkAddr') || {}).value || '', client: (document.getElementById('otSkCli') || {}).value || '' };
    setTimeout(function () {
      takeShots(cur.m, cur.fin).then(function (shots) {
        status('Собираю листы…');
        return build(cur.m, cur.fin, o, shots || { elev: {}, views: {} }).then(function (res) { UI.res = res; render(res, !shots); });
      }).catch(function (e) { console.error(e); status('Не получилось собрать эскизный проект: ' + (e && e.message || e)); }).then(function () { UI.busy = false; });
    }, 60);
  }
  function render(res, noShots) {
    var body = document.getElementById('otSkBody'); body.innerHTML = '';
    var nW = res.checks.filter(function (c) { return c.lvl === 'warn'; }).length;
    status('Готово: ' + res.sheets.length + ' листов А3, код ' + res.code + '. Самопроверка: ' + (nW ? nW + ' замечаний' : 'замечаний нет') + (noShots ? '. 3D-снимки не получены, фасады и кровля пустые' : '') + '.');
    var ck = document.createElement('details'); css(ck, 'max-width:1100px;margin:0 auto 14px;background:#1B1815;border:1px solid #292520;border-radius:12px;padding:10px 14px');
    var sm = document.createElement('summary'); sm.textContent = 'Самопроверка проекта'; css(sm, 'cursor:pointer;font-weight:700'); ck.appendChild(sm);
    res.checks.forEach(function (c) { var p = css(document.createElement('div'), 'margin:6px 0;color:' + (c.lvl === 'warn' ? '#9DB0F0' : c.lvl === 'ok' ? '#9CC3A4' : '#BFB1A0')); p.textContent = (c.lvl === 'warn' ? '! ' : c.lvl === 'ok' ? '✓ ' : 'i ') + c.text; ck.appendChild(p); });
    body.appendChild(ck);
    res.sheets.forEach(function (sh) {
      var card = css(document.createElement('figure'), 'max-width:1100px;margin:0 auto 16px;background:#1B1815;border:1px solid #292520;border-radius:12px;overflow:hidden');
      var img = new Image(); img.alt = sh.title; img.decoding = 'async'; css(img, 'display:block;width:100%;height:auto;background:#fff;cursor:zoom-in'); img.src = dataUrl(sh, 1400);
      img.onclick = function () { zoom(sh); };
      var cap = css(document.createElement('figcaption'), 'padding:8px 12px;color:#BFB1A0;font-size:13px'); cap.textContent = 'Лист ' + sh.label + ' · ' + sh.title;
      card.appendChild(img); card.appendChild(cap); body.appendChild(card);
    });
  }
  function zoom(sh) {
    var z = css(document.createElement('div'), 'position:fixed;inset:0;z-index:2147483001;background:#0b0a09;overflow:auto;-webkit-overflow-scrolling:touch');
    var bar = css(document.createElement('div'), 'position:sticky;top:0;left:0;display:flex;gap:8px;padding:8px;background:rgba(16,14,12,.9);z-index:1');
    var cl = btn('Закрыть'), big = btn('Крупнее'); cl.onclick = function () { z.remove(); };
    var img = new Image(); css(img, 'display:block;width:100%;height:auto;background:#fff'); img.src = dataUrl(sh, 2600);
    big.onclick = function () { var on = img.style.width === '230%'; img.style.width = on ? '100%' : '230%'; big.textContent = on ? 'Крупнее' : 'По ширине'; };
    bar.appendChild(cl); bar.appendChild(big); z.appendChild(bar); z.appendChild(img); document.body.appendChild(z);
  }
  function downloadPdf() {
    if (!UI.res) { status('Сначала дождитесь, пока соберутся листы.'); return; }
    var b = document.getElementById('otSkPdf'); if (b) b.disabled = true;
    toPdf(UI.res, function (i, n) { status('Собираю PDF: лист ' + i + ' из ' + n); }).then(function (r) {
      status('PDF готов: ' + r.name + ' (' + (r.size / 1048576).toFixed(1).replace('.', ',') + ' МБ). Если скачивание не началось, <a href="' + r.url + '" target="_blank" download="' + esc(r.name) + '" style="color:#9DB0F0">открыть PDF</a>.', true);
    }).catch(function (e) { status('PDF не собрался: ' + (e && e.message || e)); }).then(function () { if (b) b.disabled = false; });
  }
  /* кнопка в конструкторе: рядом с «Отменить» над вариантом в работе */
  function placeButton() {
    hookPlan();
    if (document.getElementById('otSkBtn')) return;
    var undo = Array.prototype.slice.call(document.querySelectorAll('button')).filter(function (e) { return (e.textContent || '').trim() === 'Отменить'; })[0];
    if (!undo || !undo.parentNode) return;
    var b = btn('Эскизный проект', true); b.id = 'otSkBtn'; b.title = 'Эскизный проект по варианту в работе: план, разрезы, фасады, кровля, узлы, спецификации, PDF';
    b.style.marginRight = '8px'; b.onclick = function () { overlay(); make(); };
    undo.parentNode.insertBefore(b, undo);
  }
  /* кнопка на странице не ставится: в прототипе ЭП вызывается из экрана архитектора */

  window.OTSketch = { build: build, compute: compute, check: check, svgFor: svgFor, dataUrl: dataUrl, toPdf: toPdf, takeShots: takeShots, last: function () { return UI.res; }, open: function () { overlay(); make(); } };
})();
