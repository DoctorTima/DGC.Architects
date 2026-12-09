/* Отвес · движок — векторный план из модели OTGen. OTPlan2D.svg(model, {mini, furn, hl:[types], prev:{roomId:area}, sel, interactive}) → строка SVG.
   В интерактивном режиме окна и двери помечены data-op="<key>", наружные стены — data-wall="<id>". */
(function () {
  'use strict';
  var FILL = { lk: '#EDF0EC', master: '#F4F5F2', bed: '#F4F5F2', office: '#F4F5F2', corr: '#ECEDEE', entry: '#E9EBED', bath: '#E2EBEE', ensuite: '#E2EBEE', wc: '#E2EBEE', laundry: '#E2EBEE', boiler: '#ECECEA', storage: '#EDEDEB', dressing: '#EDEDEB' };
  var INK = '#22252B', PAPER = '#FCFCFB', ACC = '#2346D3', FURN = '#878D96', SANS = "Onest, system-ui, sans-serif", MONO = "'JetBrains Mono', ui-monospace, monospace";
  var f = function (v) { return Math.round(v * 1000) / 1000; };
  var esc = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); };
  var R = function (x0, y0, x1, y1, fill, sw, st, ex) { return '<rect x="' + f(Math.min(x0, x1)) + '" y="' + f(Math.min(y0, y1)) + '" width="' + f(Math.abs(x1 - x0)) + '" height="' + f(Math.abs(y1 - y0)) + '" fill="' + (fill || 'none') + '"' + (sw ? ' stroke="' + (st || INK) + '" stroke-width="' + sw + '"' : '') + (ex || '') + '/>'; };
  var L = function (x0, y0, x1, y1, sw, st, da) { return '<line x1="' + f(x0) + '" y1="' + f(y0) + '" x2="' + f(x1) + '" y2="' + f(y1) + '" stroke="' + (st || INK) + '" stroke-width="' + sw + '"' + (da ? ' stroke-dasharray="' + da + '"' : '') + '/>'; };
  var MX = false, MY = false, NA = '', RT = 0, NRM = function (v) { v = ((v % 360) + 360) % 360; if (v > 90 && v <= 270) v -= 180; else if (v > 270) v -= 360; return v; }, CF = function (x, y) { return (MX || MY) ? 'matrix(' + (MX ? -1 : 1) + ' 0 0 ' + (MY ? -1 : 1) + ' ' + f(MX ? 2 * x : 0) + ' ' + f(MY ? 2 * y : 0) + ')' : ''; };
  var T = function (x, y, t, sz, o) { o = o || {}; var dg = !RT ? (o.rot || 0) : o.dim ? NRM(RT + (o.rot || 0)) : (RT % 180 ? 0 : (o.rot || 0)), tf = (CF(x, y) + (RT ? ' rotate(' + (-RT) + ' ' + f(x) + ' ' + f(y) + ')' : '') + (dg ? ' rotate(' + dg + ' ' + f(x) + ' ' + f(y) + ')' : '')).trim(); return '<text x="' + f(x) + '" y="' + f(y) + '" font-size="' + sz + '" font-family="' + (o.mono ? MONO : SANS) + '" text-anchor="' + (o.anchor || 'middle') + '" fill="' + (o.fill || INK) + '"' + (o.w ? ' font-weight="' + o.w + '"' : '') + (tf ? ' transform="' + tf + '"' : '') + ' paint-order="stroke" stroke="' + PAPER + '" stroke-width="' + f(sz * 0.28) + '" pointer-events="none">' + esc(t) + '</text>'; };
  var E = function (cx, cy, rx, ry, sw) { return '<ellipse cx="' + f(cx) + '" cy="' + f(cy) + '" rx="' + f(rx) + '" ry="' + f(ry) + '" fill="' + PAPER + '" stroke="' + FURN + '" stroke-width="' + sw + '"/>'; };
  var PATH = function (pts, fill, sw, st) { return '<path d="M' + pts.map(function (p) { return f(p[0]) + ' ' + f(p[1]); }).join(' L') + ' Z" fill="' + fill + '"' + (sw ? ' stroke="' + (st || INK) + '" stroke-width="' + sw + '"' : '') + '/>'; };
  var a2 = function (v) { return v.toFixed(1).replace('.', ','); };

  function furn(o, sw) {
    var s = '', w = o.x1 - o.x0, h = o.y1 - o.y0, cx = (o.x0 + o.x1) / 2, cy = (o.y0 + o.y1) / 2, box = R(o.x0, o.y0, o.x1, o.y1, PAPER, sw, FURN);
    switch (o.kind) {
      case 'bed':
        s += box; var hx = o.dir > 0 ? o.x0 : o.x1, d = o.dir > 0 ? 1 : -1;
        if (h > 1.2) { s += R(hx + d * 0.08, o.y0 + 0.1, hx + d * 0.45, cy - 0.05, 'none', sw, FURN) + R(hx + d * 0.08, cy + 0.05, hx + d * 0.45, o.y1 - 0.1, 'none', sw, FURN); }
        else s += R(hx + d * 0.08, o.y0 + 0.12, hx + d * 0.42, o.y1 - 0.12, 'none', sw, FURN);
        s += L(hx + d * 0.6, o.y0, hx + d * 0.6, o.y1, sw, FURN); return s;
      case 'sofa': {
        var bk = o.back || (w >= h ? 'y1' : 'x1'), hz = bk[0] === 'y', bt = 0.2, at = 0.16, sf = R(o.x0, o.y0, o.x1, o.y1, PAPER, sw, FURN, ' rx="0.06"');
        if (hz) { var by0 = bk === 'y0' ? o.y0 : o.y1 - bt, by1 = by0 + bt, sy0 = bk === 'y0' ? o.y0 + bt : o.y0, sy1 = bk === 'y0' ? o.y1 : o.y1 - bt; sf += R(o.x0, by0, o.x1, by1, '#E5E6E4', sw, FURN) + R(o.x0, sy0, o.x0 + at, sy1, '#E5E6E4', sw, FURN) + R(o.x1 - at, sy0, o.x1, sy1, '#E5E6E4', sw, FURN); var nn = Math.max(2, Math.round((w - 2 * at) / 0.7)); for (var k2 = 1; k2 < nn; k2++) { var xx2 = o.x0 + at + (w - 2 * at) * k2 / nn; sf += L(xx2, sy0 + 0.04, xx2, sy1 - 0.04, sw * 0.8, FURN); } }
        else { var bx0 = bk === 'x0' ? o.x0 : o.x1 - bt, bx1 = bx0 + bt, sx0 = bk === 'x0' ? o.x0 + bt : o.x0, sx1 = bk === 'x0' ? o.x1 : o.x1 - bt; sf += R(bx0, o.y0, bx1, o.y1, '#E5E6E4', sw, FURN) + R(sx0, o.y0, sx1, o.y0 + at, '#E5E6E4', sw, FURN) + R(sx0, o.y1 - at, sx1, o.y1, '#E5E6E4', sw, FURN); var nm = Math.max(2, Math.round((h - 2 * at) / 0.7)); for (var k3 = 1; k3 < nm; k3++) { var yy3 = o.y0 + at + (h - 2 * at) * k3 / nm; sf += L(sx0 + 0.04, yy3, sx1 - 0.04, yy3, sw * 0.8, FURN); } }
        return sf;
      }
      case 'ctable': return R(o.x0, o.y0, o.x1, o.y1, PAPER, sw, FURN, ' rx="0.08"') + R(o.x0 + 0.06, o.y0 + 0.06, o.x1 - 0.06, o.y1 - 0.06, 'none', sw * 0.6, FURN, ' rx="0.05"');
      case 'table': return R(o.x0, o.y0, o.x1, o.y1, '#ECEEEB', sw * 1.3, FURN, o.shape === 'round' ? ' rx="' + f(w / 2) + '"' : ' rx="0.03"');
      case 'desk': return box + R(o.x0 + 0.05, o.y0 + 0.05, o.x0 + Math.min(0.45, w * 0.35), o.y1 - 0.05, 'none', sw * 0.6, FURN);
      case 'night': return box + E(cx, cy, Math.min(w, h) * 0.22, Math.min(w, h) * 0.22, sw * 0.7);
      case 'kitchen': s += box + L(o.x0, o.y0 + 0.05, o.x1, o.y0 + 0.05, sw, FURN); var hx2 = o.x0 + Math.min(1.0, w * 0.3); [[-0.14, -0.12], [0.14, -0.12], [-0.14, 0.12], [0.14, 0.12]].forEach(function (p) { s += E(hx2 + p[0], cy + p[1], 0.08, 0.08, sw); }); s += R(o.x1 - 1.0, cy - 0.17, o.x1 - 0.45, cy + 0.17, 'none', sw, FURN); return s;
      case 'tall': return box + L(o.x0, o.y0, o.x1, o.y1, sw, FURN);
      case 'wardrobe': case 'rail': s += box; if (w < h) s += L(cx, o.y0 + 0.05, cx, o.y1 - 0.05, sw, FURN); else s += L(o.x0 + 0.05, cy, o.x1 - 0.05, cy, sw, FURN); for (var i = 1; i < 6; i++) { if (w < h) { var yy = o.y0 + h * i / 6; s += L(cx - 0.17, yy - 0.05, cx + 0.17, yy + 0.05, sw * 0.8, FURN); } else { var xx = o.x0 + w * i / 6; s += L(xx - 0.05, cy - 0.17, xx + 0.05, cy + 0.17, sw * 0.8, FURN); } } return s;
      case 'shower': return box + L(o.x0, o.y0, o.x1, o.y1, sw * 0.8, FURN) + L(o.x1, o.y0, o.x0, o.y1, sw * 0.8, FURN);
      case 'wc': return R(o.x0, o.y0, o.x1, o.y1, PAPER, sw, FURN, ' rx="' + f(Math.min(w, h) * 0.45) + '"');
      case 'sink': return box + E(cx, cy, w * 0.32, h * 0.32, sw);
      case 'washer': case 'boiler': return box + E(cx, cy, Math.min(w, h) * 0.32, Math.min(w, h) * 0.32, sw);
      case 'chair': case 'tank': return o.shape === 'round' ? E(cx, cy, w / 2, h / 2, sw) : R(o.x0, o.y0, o.x1, o.y1, PAPER, sw, FURN, ' rx="0.06"');
      default: return box;
    }
  }
  function chain(points, y, horiz, sz) {
    var s = '', a = points[0], b = points[points.length - 1];
    s += horiz ? L(a - 0.25, y, b + 0.25, y, 0.02) : L(y, a - 0.25, y, b + 0.25, 0.02);
    points.forEach(function (p, i) {
      s += horiz ? L(p - 0.09, y + 0.09, p + 0.09, y - 0.09, 0.035) : L(y - 0.09, p + 0.09, y + 0.09, p - 0.09, 0.035);
      if (i) { var q = points[i - 1], v = String(Math.round((p - q) * 1000)); if (p - q < 0.25) return; s += horiz ? T((p + q) / 2, y - 0.12, v, sz, { mono: 1, dim: 1 }) : T(y - 0.12, (p + q) / 2, v, sz, { mono: 1, rot: -90, dim: 1 }); }
    });
    return s;
  }
  function svg(m, o) {
    o = o || {};
    ACC = window.OT_ACC || '#2346D3';
    MX = !!(m.mirror && m.mirror.x); MY = !!(m.mirror && m.mirror.y); RT = ((m.rot || 0) % 360 + 360) % 360;
    var mini = !!o.mini, hl = o.hl || [], prev = o.prev || null, sw = mini ? 0.03 : 0.018, s = '', act = !!o.interactive;
    var H = window.OTGen, outline = m.outline || [[0, 0], [m.W, 0], [m.W, m.D], [0, m.D]], aw = (m.apron && m.apron.w) || 0.8, apr = H ? H.offsetPoly(outline, aw) : outline;
    var xs = apr.map(function (p) { return p[0]; }), ys = apr.map(function (p) { return p[1]; }), tr = m.terrace, pc = m.porch;
    if (tr) { xs.push(tr.x0, tr.x1); ys.push(tr.y0, tr.y1); }
    if (pc) { xs.push(pc.x0, pc.x1); ys.push(pc.y1 + 0.3); }
    var bx0 = Math.min.apply(null, xs), bx1 = Math.max.apply(null, xs), by0 = Math.min.apply(null, ys), by1 = Math.max.apply(null, ys);
    var hx0 = Math.min.apply(null, outline.map(function (p) { return p[0]; })), hx1 = Math.max.apply(null, outline.map(function (p) { return p[0]; })), hy0 = Math.min.apply(null, outline.map(function (p) { return p[1]; })), hy1 = Math.max.apply(null, outline.map(function (p) { return p[1]; }));
    var pl = mini ? 0.25 : 1.75, pt = mini ? 0.25 : 2.3, pr = mini ? 0.25 : 1.5, pb = mini ? 0.25 : 0.6;
    var vb = [bx0 - (MX ? pr : pl), by0 - (MY ? pb : pt), bx1 - bx0 + pl + pr, by1 - by0 + pt + pb], gT = (MX || MY) ? 'matrix(' + (MX ? -1 : 1) + ' 0 0 ' + (MY ? -1 : 1) + ' ' + f(MX ? bx0 + bx1 : 0) + ' ' + f(MY ? by0 + by1 : 0) + ')' : '';
    if (RT) { var rcx = vb[0] + vb[2] / 2, rcy = vb[1] + vb[3] / 2; if (RT % 180) vb = [rcx - vb[3] / 2, rcy - vb[2] / 2, vb[3], vb[2]]; vb = [vb[0] - 0.45, vb[1] - 0.45, vb[2] + 0.9, vb[3] + 0.9]; gT = ('rotate(' + RT + ' ' + f(rcx) + ' ' + f(rcy) + ') ' + gT).trim(); }
    s += PATH(apr, '#E7E8E9', sw * 0.8, '#B8BCC2');
    if (tr) {
      s += R(tr.x0, tr.y0, tr.x1, tr.y1, '#ECEDEB', sw, FURN);
      var horiz = tr.side === 'north'; for (var k = 1; k < 60; k++) { var p = (horiz ? tr.y0 : tr.x0) + k * 0.14; if (p >= (horiz ? tr.y1 : tr.x1)) break; s += horiz ? L(tr.x0, p, tr.x1, p, sw * 0.5, '#C9CDD2') : L(p, tr.y0, p, tr.y1, sw * 0.5, '#C9CDD2'); }
      if (tr.covered) { s += R(tr.x0 + 0.05, tr.y0 + 0.05, tr.x1 - 0.05, tr.y1 - 0.05, 'none', sw, FURN, ' stroke-dasharray="0.25 0.15"'); var posts = horiz ? [[tr.x0 + 0.2, tr.y0 + 0.2], [tr.x1 - 0.2, tr.y0 + 0.2]] : [[tr.x1 - 0.2, tr.y0 + 0.2], [tr.x1 - 0.2, tr.y1 - 0.2]]; posts.forEach(function (q) { s += R(q[0] - 0.08, q[1] - 0.08, q[0] + 0.08, q[1] + 0.08, INK); }); }
      if (!mini) s += T((tr.x0 + tr.x1) / 2, (tr.y0 + tr.y1) / 2 + 0.1, 'Терраса ' + a2(tr.area) + ' м²', 0.28);
      if (act) {
        var tE = tr.side === 'east' || tr.side === 'west', hd = [];
        if (tE) { var ox = tr.side === 'east' ? tr.x1 : tr.x0; hd.push(['out', ox, (tr.y0 + tr.y1) / 2, 'ew']); hd.push(['a0', (tr.x0 + tr.x1) / 2, tr.y0, 'ns'], ['a1', (tr.x0 + tr.x1) / 2, tr.y1, 'ns']); }
        else { var oy = tr.side === 'south' ? tr.y1 : tr.y0; if (!tr.corner) hd.push(['out', (tr.x0 + tr.x1) / 2, oy, 'ns']); hd.push(['a0', tr.x0, (tr.y0 + tr.y1) / 2, 'ew']); if (!tr.corner) hd.push(['a1', tr.x1, (tr.y0 + tr.y1) / 2, 'ew']); }
        hd.forEach(function (hh) { var v = hh[3] === 'ew'; s += '<g data-ter="' + hh[0] + '" style="cursor:' + (v ? 'ew-resize' : 'ns-resize') + '">' + R(hh[1] - (v ? 0.3 : 0.55), hh[2] - (v ? 0.55 : 0.3), hh[1] + (v ? 0.3 : 0.55), hh[2] + (v ? 0.55 : 0.3), 'rgba(0,0,0,0)') + R(hh[1] - (v ? 0.06 : 0.4), hh[2] - (v ? 0.4 : 0.06), hh[1] + (v ? 0.06 : 0.4), hh[2] + (v ? 0.4 : 0.06), PAPER, 0.035, ACC, ' rx="0.05"') + '</g>'; });
      }
    }
    if (pc) { s += R(pc.x0, pc.y0, pc.x1, pc.y1, '#ECEDEB', sw, FURN) + R(pc.x0 + 0.3, pc.y1, pc.x1 - 0.3, pc.y1 + 0.3, '#ECEDEB', sw, FURN); if (pc.type && pc.type !== 'none' && pc.type !== 'visor') s += R(pc.x0 + 0.05, pc.y0 + 0.05, pc.x1 - 0.05, pc.y1 - 0.05, 'none', sw, FURN, ' stroke-dasharray="0.25 0.15"') + R(pc.x0 + 0.05, (pc.y0 + pc.y1) / 2 > (hy0 + hy1) / 2 ? pc.y1 - 0.25 : pc.y0 + 0.09, pc.x0 + 0.21, (pc.y0 + pc.y1) / 2 > (hy0 + hy1) / 2 ? pc.y1 - 0.09 : pc.y0 + 0.25, INK) + R(pc.x1 - 0.21, (pc.y0 + pc.y1) / 2 > (hy0 + hy1) / 2 ? pc.y1 - 0.25 : pc.y0 + 0.09, pc.x1 - 0.05, (pc.y0 + pc.y1) / 2 > (hy0 + hy1) / 2 ? pc.y1 - 0.09 : pc.y0 + 0.25, INK); if (!mini) s += T((pc.x0 + pc.x1) / 2, pc.y1 - 0.45, 'Крыльцо', 0.22, { fill: '#5F6570' }); }
    m.rooms.forEach(function (r) { s += R(r.x0, r.y0, r.x1, r.y1, FILL[r.type] || '#F1F2F1', 0, null, act ? ' data-room="' + r.id + '" style="cursor:pointer"' : ''); });
    var WET = { wc: 1, sink: 1, shower: 1, washer: 1, kitchen: 1, boiler: 1, tank: 1 };
    if (o.sun && o.sun.alt > 1) {
      var ta = RT * Math.PI / 180, ux = o.sun.sx * Math.cos(ta) + o.sun.sy * Math.sin(ta), uy = -o.sun.sx * Math.sin(ta) + o.sun.sy * Math.cos(ta); if (MX) ux = -ux; if (MY) uy = -uy;
      var tg = Math.tan(o.sun.alt * Math.PI / 180), SU = 'su' + (Math.random() * 1e6 | 0), WB = {}; m.walls.forEach(function (w) { WB[w.id] = w; });
      m.openings.forEach(function (op, k) {
        if (op.kind !== 'win' && op.kind !== 'terrace') return; var w = WB[op.wall], rm = m.rooms.filter(function (r) { return r.id === (op.link && op.link[0]); })[0]; if (!w || !w.ext || !rm) return;
        var ax = w.axis === 'x', rc = ax ? (rm.y0 + rm.y1) / 2 : (rm.x0 + rm.x1) / 2, wm = ax ? (w.y0 + w.y1) / 2 : (w.x0 + w.x1) / 2, inLow = rc < wm, nx2 = ax ? 0 : (inLow ? 1 : -1), ny2 = ax ? (inLow ? 1 : -1) : 0;
        if (nx2 * ux + ny2 * uy < 0.05) return;
        var face = ax ? (inLow ? w.y0 : w.y1) : (inLow ? w.x0 : w.x1), a = op.at - op.w / 2, b = op.at + op.w / 2, k1 = (op.sill || 0) / tg, k2 = Math.min((op.head || 2.4) / tg, 14);
        var P1 = ax ? [a, face] : [face, a], P2 = ax ? [b, face] : [face, b], pts = [[P1[0] - ux * k1, P1[1] - uy * k1], [P2[0] - ux * k1, P2[1] - uy * k1], [P2[0] - ux * k2, P2[1] - uy * k2], [P1[0] - ux * k2, P1[1] - uy * k2]];
        var id = SU + k, mid = [(P1[0] + P2[0]) / 2, (P1[1] + P2[1]) / 2], g0 = [mid[0] - ux * k1, mid[1] - uy * k1], g1 = [mid[0] - ux * k2, mid[1] - uy * k2], bl = Math.max(0.12, op.w * 0.09), ww = op.w, gr = Math.min(Math.max(ww * 1.1, 1.2), 3.2), inx = mid[0] + nx2 * 0.02, iny = mid[1] + ny2 * 0.02;
        s += '<defs><clipPath id="c' + id + '"><rect x="' + f(rm.x0) + '" y="' + f(rm.y0) + '" width="' + f(rm.x1 - rm.x0) + '" height="' + f(rm.y1 - rm.y0) + '"/></clipPath>' +
          '<linearGradient id="g' + id + '" gradientUnits="userSpaceOnUse" x1="' + f(g0[0]) + '" y1="' + f(g0[1]) + '" x2="' + f(g1[0]) + '" y2="' + f(g1[1]) + '"><stop offset="0" stop-color="#FFC861" stop-opacity="0.85"/><stop offset="0.6" stop-color="#FFD27A" stop-opacity="0.55"/><stop offset="1" stop-color="#FFE3A6" stop-opacity="0.18"/></linearGradient>' +
          '<radialGradient id="r' + id + '" gradientUnits="userSpaceOnUse" cx="' + f(inx) + '" cy="' + f(iny) + '" r="' + f(gr) + '"><stop offset="0" stop-color="#FFD98A" stop-opacity="0.5"/><stop offset="1" stop-color="#FFE2A0" stop-opacity="0"/></radialGradient>' +
          '<filter id="f' + id + '" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="' + f(bl) + '"/></filter></defs>' +
          '<g clip-path="url(#c' + id + ')" style="pointer-events:none;mix-blend-mode:multiply"><circle cx="' + f(inx) + '" cy="' + f(iny) + '" r="' + f(gr) + '" fill="url(#r' + id + ')"/>' +
          '<path filter="url(#f' + id + ')" d="M' + [P1, P2, pts[2], pts[3]].map(function (q) { return f(q[0]) + ' ' + f(q[1]); }).join(' L') + ' Z" fill="url(#g' + id + ')" opacity="0.28"/>' + '<path filter="url(#f' + id + ')" d="M' + pts.map(function (q) { return f(q[0]) + ' ' + f(q[1]); }).join(' L') + ' Z" fill="url(#g' + id + ')"/></g>';
      });
    }
    if (!mini || o.furn) m.furniture.forEach(function (q) {
      var fs = furn(q, sw * 0.9);
      if (!mini && WET[q.kind]) { var wx = q.kind === 'kitchen' ? q.x1 - 0.72 : (q.x0 + q.x1) / 2, wy = (q.y0 + q.y1) / 2; fs += '<circle cx="' + f(wx) + '" cy="' + f(wy) + '" r="0.07" fill="#3E7CA8" stroke="' + PAPER + '" stroke-width="0.02"/>'; }
      var fcx = (q.x0 + q.x1) / 2, fcy = (q.y0 + q.y1) / 2, rg0 = q.ang ? '<g transform="rotate(' + q.ang + ' ' + f(fcx) + ' ' + f(fcy) + ')">' : '', rg1 = q.ang ? '</g>' : '';
      if (act && q.key) { var fon = o.selF === q.key; fs = '<g data-furn="' + esc(q.key) + '" style="cursor:move">' + rg0 + R(q.x0, q.y0, q.x1, q.y1, 'rgba(0,0,0,0)') + fs + (fon ? R(q.x0 - 0.05, q.y0 - 0.05, q.x1 + 0.05, q.y1 + 0.05, 'none', 0.045, ACC) : '') + rg1 + '</g>'; if (fon && q.shape !== 'round') { var lx = (q.x1 - q.x0) >= (q.y1 - q.y0), hp = lx ? [[q.x0, fcy, 'a'], [q.x1, fcy, 'b']] : [[fcx, q.y0, 'a'], [fcx, q.y1, 'b']]; fs += rg0 + hp.map(function (hh) { return '<g data-fsz="' + esc(q.key) + '" data-end="' + hh[2] + '" style="cursor:' + (lx ? 'ew-resize' : 'ns-resize') + '"><circle cx="' + f(hh[0]) + '" cy="' + f(hh[1]) + '" r="0.32" fill="rgba(0,0,0,0)"/>' + R(hh[0] - 0.09, hh[1] - 0.09, hh[0] + 0.09, hh[1] + 0.09, PAPER, 0.035, ACC) + '</g>'; }).join('') + rg1; } if (fon) { var hy = q.y1 + 0.55; fs += rg0 + '<g data-frot="' + esc(q.key) + '" style="cursor:grab">' + L(fcx, q.y1 + 0.05, fcx, hy - 0.17, 0.03, ACC) + '<circle cx="' + f(fcx) + '" cy="' + f(hy) + '" r="0.45" fill="rgba(0,0,0,0)"/><circle cx="' + f(fcx) + '" cy="' + f(hy) + '" r="0.17" fill="' + PAPER + '" stroke="' + ACC + '" stroke-width="0.04"/><path d="M' + f(fcx - 0.08) + ' ' + f(hy) + ' A0.08 0.08 0 1 1 ' + f(fcx) + ' ' + f(hy + 0.08) + '" fill="none" stroke="' + ACC + '" stroke-width="0.03"/></g>' + rg1; } }
      else fs = rg0 + fs + rg1;
      s += fs;
    });
    m.walls.forEach(function (w) { s += R(w.x0, w.y0, w.x1, w.y1, INK, 0, null, act && w.ext ? ' data-wall="' + w.id + '" style="cursor:copy"' : ''); });
    if (act) m.walls.forEach(function (w) {
      var ax = w.axis === 'x', pd = 0.13, on = o.selW === w.id;
      if (w.ext) {
        var olx = m.outline || [[0, 0], [m.W, 0], [m.W, m.D], [0, m.D]], mx = (w.x0 + w.x1) / 2, my = (w.y0 + w.y1) / 2, IP = window.OTGen && window.OTGen.inPoly;
        if (!IP) return;
        var lowOut = ax ? !IP(olx, mx, w.y0 - 0.05) : !IP(olx, w.x0 - 0.05, my), off = 0.5, hl = Math.min(1.0, (ax ? w.x1 - w.x0 : w.y1 - w.y0) * 0.3), hc = ax ? (lowOut ? w.y0 - off : w.y1 + off) : (lowOut ? w.x0 - off : w.x1 + off);
        if (on || w.moved) s += R(w.x0, w.y0, w.x1, w.y1, on ? ACC : '#B45309');
        var hx0 = ax ? mx - hl / 2 : hc - 0.12, hx1 = ax ? mx + hl / 2 : hc + 0.12, hy0 = ax ? hc - 0.12 : my - hl / 2, hy1 = ax ? hc + 0.12 : my + hl / 2;
        s += '<g data-iwall="' + w.id + '" style="cursor:' + (ax ? 'row-resize' : 'col-resize') + '">' + R(hx0 - 0.15, hy0 - 0.15, hx1 + 0.15, hy1 + 0.15, 'rgba(0,0,0,0)') + R(hx0, hy0, hx1, hy1, on ? ACC : PAPER, 0.03, ACC, ' rx="0.12"') + (ax ? L(mx - hl / 4, hc, mx + hl / 4, hc, 0.03, on ? PAPER : ACC) : L(hc, my - hl / 4, hc, my + hl / 4, 0.03, on ? PAPER : ACC)) + '</g>';
        return;
      }
      if (on || w.moved) s += R(w.x0, w.y0, w.x1, w.y1, on ? ACC : '#B45309');
      s += ax ? R(w.x0, w.y0 - pd, w.x1, w.y1 + pd, 'rgba(0,0,0,0)', 0, null, ' data-iwall="' + w.id + '" style="cursor:row-resize"') : R(w.x0 - pd, w.y0, w.x1 + pd, w.y1, 'rgba(0,0,0,0)', 0, null, ' data-iwall="' + w.id + '" style="cursor:col-resize"');
    });
    var wb = {}; m.walls.forEach(function (w) { wb[w.id] = w; });
    m.openings.forEach(function (op) {
      var w = wb[op.wall]; if (!w) return;
      var ax = w.axis === 'x', a = op.at - op.w / 2, b = op.at + op.w / 2, t0 = ax ? w.y0 : w.x0, t1 = ax ? w.y1 : w.x1, tm = (t0 + t1) / 2, g = '';
      var sel = o.sel && o.sel === op.key, col = sel ? ACC : (op.edited || op.added ? '#B45309' : INK);
      g += ax ? R(a, t0 - 0.005, b, t1 + 0.005, PAPER) : R(t0 - 0.005, a, t1 + 0.005, b, PAPER);
      var line = function (u0, v0, u1, v1, wd) { return ax ? L(u0, v0, u1, v1, wd, col) : L(v0, u0, v1, u1, wd, col); };
      g += line(a, t0, a, t1, sw) + line(b, t0, b, t1, sw);
      if (op.kind === 'win' || op.kind === 'terrace') {
        g += line(a, t0, b, t0, sw * 0.8) + line(a, t1, b, t1, sw * 0.8) + line(a, tm - 0.03, b, tm - 0.03, sw * 1.2) + line(a, tm + 0.03, b, tm + 0.03, sw * 1.2);
      } else if (op.kind === 'door' || op.kind === 'extdoor') {
        var face = op.inDir < 0 ? t0 : t1, other = 2 * op.at - op.hinge, lw = Math.abs(other - op.hinge), end = face + op.inDir * lw;
        g += line(op.hinge, face, op.hinge, end, mini ? sw : sw * 2);
        var sweep = ((other > op.hinge) === (op.inDir > 0)) ? 0 : 1; if (!ax) sweep = 1 - sweep;
        var P1 = ax ? [op.hinge, end] : [end, op.hinge], P2 = ax ? [other, face] : [face, other];
        g += '<path d="M' + f(P1[0]) + ' ' + f(P1[1]) + ' A' + f(lw) + ' ' + f(lw) + ' 0 0 ' + sweep + ' ' + f(P2[0]) + ' ' + f(P2[1]) + '" fill="none" stroke="' + col + '" stroke-width="' + f(sw * 0.7) + '"/>';
      }
      if (sel) g += ax ? R(a - 0.06, t0 - 0.12, b + 0.06, t1 + 0.12, 'none', 0.05, ACC) : R(t0 - 0.12, a - 0.06, t1 + 0.12, b + 0.06, 'none', 0.05, ACC);
      if (act && op.kind !== 'open') g += ax ? R(a, t0 - 0.25, b, t1 + 0.25, 'rgba(0,0,0,0)') : R(t0 - 0.25, a, t1 + 0.25, b, 'rgba(0,0,0,0)');
      s += act && op.kind !== 'open' ? '<g data-op="' + esc(op.key) + '" style="cursor:grab">' + g + '</g>' : g;
    });
    m.rooms.forEach(function (r) {
      if (hl.indexOf(r.type) >= 0) s += R(r.x0 + 0.06, r.y0 + 0.06, r.x1 - 0.06, r.y1 - 0.06, 'none', mini ? 0.12 : 0.07, ACC);
      if (mini) return;
      var w = r.x1 - r.x0, h = r.y1 - r.y0, cx = (r.x0 + r.x1) / 2, cy = (r.y0 + r.y1) / 2, small = w < 1.9 || h < 1.5, sz = small ? 0.21 : 0.3;
      var SHORT = { ensuite: 'С/у', bath: 'Санузел', wc: 'Гост. с/у', laundry: 'Постир.', dressing: 'Гардер.', storage: 'Кладов.', boiler: 'Котельн.' }, name = r.type === 'corr' ? 'Коридор' : (w < 2.1 && SHORT[r.type] ? SHORT[r.type] : r.name), rot = w < 1.25 && h > w ? -90 : 0;
      if (r.type === 'corr') { s += T(cx, cy + 0.08, name + ' · ' + a2(r.area), 0.22, { fill: '#5F6570' }); return; }
      var th = RT * Math.PI / 180, dX = (MX ? -1 : 1) * Math.round(Math.sin(th)), dY = (MY ? -1 : 1) * Math.round(Math.cos(th));
      s += T(cx - 0.05 * dX, cy - 0.05 * dY, name, sz, { w: 600, rot: rot });
      if (!rot) {
        var d = prev && prev[r.id] != null ? r.area - prev[r.id] : null, dt = d != null && Math.abs(d) >= 0.1 ? (d > 0 ? ' +' : ' −') + a2(Math.abs(d)) : (prev && prev[r.id] == null ? ' новое' : '');
        s += T(cx + sz * 1.15 * dX, cy + sz * 1.15 * dY, a2(r.area) + ' м²' + dt, sz * 0.88, { mono: 1, fill: dt ? ACC : '#3E434B' });
      }
    });
    if (act && o.selR) m.rooms.forEach(function (r) { if (r.id === o.selR) s += R(r.x0 + 0.04, r.y0 + 0.04, r.x1 - 0.04, r.y1 - 0.04, 'none', 0.06, ACC, ' stroke-dasharray="0.3 0.15" pointer-events="none"'); });
    if (!mini) {
      var top = by0 - 0.65, top2 = by0 - 1.3, left = bx0 - 0.65, left2 = bx0 - 1.3;
      if (m.shape === 'line' || !m.shape) {
        var N = m.rooms.filter(function (r) { return r.band === 'N' || r.band === 'F'; }).sort(function (a, b) { return a.x0 - b.x0; }), pts = [hx0];
        for (var i = 1; i < N.length; i++) pts.push((N[i - 1].x1 + N[i].x0) / 2); pts.push(hx1);
        s += chain(pts, top, true, 0.24);
      } else {
        var xp = outline.map(function (p) { return p[0]; }).filter(function (v, i, arr) { return arr.indexOf(v) === i; }).sort(function (a, b) { return a - b; });
        s += chain(xp, top, true, 0.24);
      }
      s += chain([hx0, hx1], top2, true, 0.26);
      var B = m.bands, yl = ((m.shape === 'line' || !m.shape) ? [hy0, (B.yN1 + B.yC0) / 2, (B.yC1 + B.yS0) / 2, hy1] : [hy0, 0, (B.yN1 + B.yC0) / 2, (B.yC1 + B.yS0) / 2, hy1]).filter(function (v, i, a) { return v >= hy0 - 0.01 && v <= hy1 + 0.01 && a.indexOf(v) === i; }).sort(function (a, b) { return a - b; });
      s += chain(yl, left, false, 0.24) + chain([hy0, hy1], left2, false, 0.26);
      s += L(hx0, by0 - 0.3, hx0, top2 - 0.12, 0.012, '#6F7682') + L(hx1, by0 - 0.3, hx1, top2 - 0.12, 0.012, '#6F7682') + L(bx0 - 0.3, hy0, left2 - 0.12, hy0, 0.012, '#6F7682') + L(bx0 - 0.3, hy1, left2 - 0.12, hy1, 0.012, '#6F7682');
      NA = '';
      var nx = vb[0] + vb[2] - 0.8, ny = vb[1] + 1.0, NO = ((o.north || 0) % 360 + 360) % 360, sN = Math.sin(NO * Math.PI / 180), cN = Math.cos(NO * Math.PI / 180);
      NA += '<g data-north="1" data-cx="' + f(nx) + '" data-cy="' + f(ny) + '" style="cursor:grab"><circle cx="' + f(nx) + '" cy="' + f(ny) + '" r="0.66" fill="rgba(0,0,0,0)"/><circle cx="' + f(nx) + '" cy="' + f(ny) + '" r="0.42" fill="' + PAPER + '" stroke="#8F959E" stroke-width="0.025"/>' + '<g transform="rotate(' + NO + ' ' + f(nx) + ' ' + f(ny) + ')"><path d="M' + f(nx) + ' ' + f(ny - 0.36) + ' L' + f(nx + 0.12) + ' ' + f(ny) + ' L' + f(nx - 0.12) + ' ' + f(ny) + ' Z" fill="' + INK + '"/><path d="M' + f(nx) + ' ' + f(ny + 0.36) + ' L' + f(nx + 0.12) + ' ' + f(ny) + ' L' + f(nx - 0.12) + ' ' + f(ny) + ' Z" fill="#C3C7CC"/></g>' + '<text x="' + f(nx + 0.62 * sN) + '" y="' + f(ny - 0.62 * cN + 0.09) + '" font-size="0.24" font-family="' + SANS + '" text-anchor="middle" font-weight="700" fill="' + INK + '">С</text>';
      if (o.sun && o.sun.alt > 0) { var sa = (NO + o.sun.az) * Math.PI / 180; NA += '<circle cx="' + f(nx + 0.42 * Math.sin(sa)) + '" cy="' + f(ny - 0.42 * Math.cos(sa)) + '" r="0.11" fill="#F2B233" stroke="' + INK + '" stroke-width="0.015"/>'; }
      NA += '</g>';
    }
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + vb.map(f).join(' ') + '" width="100%" style="display:block;background:' + PAPER + (act ? ';touch-action:none;user-select:none' : '') + '" role="img" aria-label="План, ' + a2(m.areas.total) + ' м²"><g data-mg="1"' + (gT ? ' transform="' + gT + '"' : '') + '>' + s + '</g>' + (typeof NA === 'string' ? NA : '') + '</svg>';
  }
  window.OTPlan2D = { svg: svg };
})();
