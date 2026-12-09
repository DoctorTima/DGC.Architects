/* Отвес · движок — генератор геометрии одноэтажного дома. Одна модель данных для плана, проверок и 3D.
   Единицы — метры; x → восток, y → юг (вниз на плане).
   Типологии: линейная с коридором (end / split / deep), Г-образная (крыло гостиной), П-образная (крыло гостиной + мастер-крыло).
   OTGen.generate(q, g, variant) → model; variant — { key, strategy:'end'|'split', deep, shape:'line'|'L'|'U' }
   OTGen.applyEdits(model, ed) — ручные правки окон и дверей поверх сгенерированной модели. */
(function () {
  'use strict';
  var P = 0.12;
  var DEFAULTS = { ceil: 2.7, wallT: 0.4, winH: 1.5, sill: 0.9, roof: 'gable', pitch: 25, overhang: 0.5, apron: 0.8, wing: 3.2 };
  var FLEX = { lk: 1, master: 1, bed: 1, office: 1, entry: 1, dressing: 1, storage: 1 };
  var CAP = { master: 20, bed: 15.5, office: 12, entry: 9, dressing: 6, storage: 5, lk: 62 };
  var WET = { bath: 1, ensuite: 1, wc: 1, laundry: 1 };
  var r2 = function (v) { return Math.round(v * 100) / 100; };
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };

  function program(q, k) {
    var R = [], beds = Math.max(1, Math.min(5, q.beds | 0 || 1)), kids = q.kids, master = !!q.master;
    var add = function (o) { var kk = o.type === 'lk' && (q.lkScale || 1) > 1 ? Math.max(k, 1) : k; o.target = FLEX[o.type] ? Math.max(o.min, Math.min(CAP[o.type] || 99, o.base * kk)) : o.base; R.push(o); return o; };
    add({ id: 'lk', type: 'lk', name: 'Кухня-гостиная', base: (22 + 4.5 * beds) * (q.lkScale || 1) + (q.lkAdd || 0), min: 16, minW: 4.2 });
    for (var i = 0; i < beds; i++) {
      if (i === 0) add(master ? { id: 'b1', type: 'master', name: 'Мастер-спальня', base: 14.5, min: 12, minW: 3.2 } : { id: 'b1', type: 'bed', name: 'Спальня 1', base: 13, min: 10, minW: 3.0, dbl: true });
      else add({ id: 'b' + (i + 1), type: 'bed', name: kids != null && kids >= i ? 'Детская ' + (kids > 1 ? i : '') : 'Спальня ' + (i + 1), base: 11.5, min: 8, minW: 2.8, kid: kids != null && kids >= i, dbl: !(kids != null && kids >= i) });
    }
    R.forEach(function (r) { r.name = r.name.trim(); });
    if (master) add({ id: 'ens', type: 'ensuite', name: 'Санузел при спальне', base: 4.5, min: 3, minW: 1.6 });
    if (q.office) add({ id: 'off', type: 'office', name: 'Кабинет', base: 9, min: 7, minW: 2.4 });
    add({ id: 'bath', type: 'bath', name: 'Санузел', base: 5, min: 3.6, minW: 1.7 });
    var extra = (q.baths || (master ? 2 : 1)) - (master ? 2 : 1);
    if (extra > 0) add({ id: 'wc', type: 'wc', name: 'Гостевой санузел', base: 2.6, min: 1.8, minW: 1.1 });
    if (q.laundry) add({ id: 'lau', type: 'laundry', name: 'Постирочная', base: 4.2, min: 3, minW: 1.5 });
    add({ id: 'boil', type: 'boiler', name: 'Котельная', base: 5.6, min: 4.2, minW: 2.2 });
    add({ id: 'ent', type: 'entry', name: 'Прихожая', base: 6.5, min: 4, minW: 1.9 });
    if (q.dressing) add({ id: 'drs', type: 'dressing', name: 'Гардеробная', base: 4, min: 2.5, minW: 1.5 });
    if (q.storage) add({ id: 'sto', type: 'storage', name: 'Кладовая', base: 3, min: 1.8, minW: 1.2 });
    return R;
  }
  function pick(prog, ids) { return ids.map(function (id) { return prog.filter(function (r) { return r.id === id; })[0]; }).filter(Boolean); }

  function assign(prog, strategy, shape, bIn) {
    var SB = bIn ? ['ent', 'boil', 'bath', 'wc'] : ['ent', 'bath', 'wc', 'boil'], SL = bIn ? ['ent', 'boil', 'bath', 'wc', 'lau', 'drs', 'sto'] : ['ent', 'bath', 'wc', 'lau', 'drs', 'sto', 'boil'];
    var beds = prog.filter(function (r) { return r.type === 'bed' || r.type === 'master'; }), kidsAndOthers = beds.filter(function (r) { return r.id !== 'b1'; }).map(function (r) { return r.id; });
    var has = function (id) { return prog.some(function (r) { return r.id === id; }); };
    if (strategy === 'split') {
      return [
        { side: 'W', N: pick(prog, ['b1', 'ens']), S: (function () { var s = pick(prog, ['drs', 'off', 'lau', 'sto']); if (!has('drs')) s.unshift({ id: 'drs', type: 'dressing', name: 'Гардеробная', base: 4, min: 2.5, minW: 1.5, target: 4, auto: true }); return s; })() },
        { side: 'E', N: pick(prog, kidsAndOthers), S: pick(prog, SB) }
      ];
    }
    var N = (has('off') ? ['off'] : []).concat(kidsAndOthers, shape === 'U' ? ['b1'] : ['b1', 'ens']);
    return [{ side: 'W', N: pick(prog, N), S: pick(prog, SL) }];
  }

  function polyArea(pts) { var s = 0; for (var i = 0; i < pts.length; i++) { var a = pts[i], b = pts[(i + 1) % pts.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; }
  function offsetPoly(pts, d) {
    var sg = polyArea(pts) > 0 ? 1 : -1, n = pts.length, out = [];
    var nrm = function (a, b) { var dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1; return [sg * dy / L, -sg * dx / L]; };
    for (var i = 0; i < n; i++) { var p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], n1 = nrm(p0, p1), n2 = nrm(p1, p2); out.push([r2(p1[0] + d * (n1[0] + n2[0])), r2(p1[1] + d * (n1[1] + n2[1]))]); }
    return out;
  }
  function inPoly(pts, x, y) { var c = false; for (var i = 0, j = pts.length - 1; i < pts.length; j = i++) { var a = pts[i], b = pts[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }

  function layout(q, g, variant, k) {
    var deep = !!variant.deep, strategy = variant.strategy === 'split' ? 'split' : 'end';
    var shape = strategy === 'split' ? 'line' : (variant.shape === 'L' || variant.shape === 'U' ? variant.shape : 'line');
    var small = !!(q.area && q.area <= 85 && !deep);
    var t = g.wallT, a = deep ? 4.5 : small ? 3.5 : 3.9, b = deep ? 3.9 : small ? 3.0 : 3.3, c = small ? 1.1 : deep ? 1.3 : 1.2;
    var E = shape === 'line' ? 0 : clamp(g.wing || 3.2, 2.6, 6);
    var D = r2(2 * t + a + b + c + 2 * P), Di = D - 2 * t;
    var yN0 = t, yN1 = t + a, yC0 = yN1 + P, yC1 = yC0 + c, yS0 = yC1 + P, yS1 = D - t;
    var prog = program(q, k), lk = prog.filter(function (r) { return r.type === 'lk'; })[0], issues = [], autoN = 0;
    if (small) lk.minW = 3.8;
    var hasId = function (id) { return prog.some(function (r) { return r.id === id; }); };
    if ((strategy === 'split' || shape === 'U') && !hasId('ens')) {
      var e0 = { id: 'ens', type: 'ensuite', name: 'Санузел при спальне', base: 4, min: 3, minW: 1.6, target: 4 };
      prog.splice(prog.indexOf(prog.filter(function (r) { return r.id === 'b1'; })[0]) + 1, 0, e0);
      issues.push({ code: 'split-ens', text: shape === 'U' ? 'Спальня 1 вынесена в отдельное крыло: у неё свой санузел' : 'Спальня 1 отделена от остальных, в этом варианте у неё свой санузел' });
    }
    var ensP = prog.filter(function (r) { return r.id === 'ens'; })[0];
    var wings = assign(prog, strategy, shape, g.boilerExit !== 'outside');
    var depth = function (bd) { return bd === 'N' ? a : b; };
    var len = function (wg, bd) { return wg[bd].reduce(function (s, r) { return s + r.w; }, 0) + P * Math.max(0, wg[bd].length - 1); };
    var isUW = function (r) { return shape === 'U' && r.id === 'b1'; };
    wings.forEach(function (wg) { ['N', 'S'].forEach(function (bd) { wg[bd].forEach(function (r) { r.w = Math.max(r.minW, r.target / depth(bd)); }); }); });
    if (shape === 'U') { var b1p = wings[0].N.filter(isUW)[0]; if (b1p) b1p.w = Math.max(3.6, (b1p.target + (ensP ? ensP.target : 0)) / (a + E)); }
    if (strategy === 'end') {
      var wg0 = wings[0];
      ['off'].concat(wg0.N.filter(function (r) { return r.kid || (r.type === 'bed' && r.id !== 'b1'); }).map(function (r) { return r.id; }).slice(-1)).forEach(function (id) {
        if (len(wg0, 'N') - len(wg0, 'S') < 3) return;
        var i = wg0.N.findIndex(function (r) { return r.id === id; }); if (i < 0) return;
        var r = wg0.N.splice(i, 1)[0]; r.w = Math.max(r.minW, r.target / b); var si = 1; if (wg0.S[1] && wg0.S[1].type === 'boiler') { si = 2; while (wg0.S[si] && (wg0.S[si].type === 'bath' || wg0.S[si].type === 'wc')) si++; } wg0.S.splice(si, 0, r);
      });
    }
    wings.forEach(function (wg) {
      var L = Math.max(len(wg, 'N'), len(wg, 'S'));
      ['N', 'S'].forEach(function (bd) {
        var d = L - len(wg, bd); if (d < 0.005) return;
        var fl = wg[bd].filter(function (r) { return FLEX[r.type] && !isUW(r); }), rem = d;
        if (fl.length) {
          var tot = fl.reduce(function (s, r) { return s + r.w; }, 0);
          fl.forEach(function (r) { var room = CAP[r.type] ? Math.max(0, CAP[r.type] * 1.1 / depth(bd) - r.w) : 9; var ad = Math.max(0, Math.min(1.6, d * r.w / tot, room)); r.w += ad; rem -= ad; });
        }
        if (rem >= 1.35) {
          var au = { id: 'auto' + (++autoN), type: bd === 'S' ? 'storage' : 'dressing', name: bd === 'S' ? 'Кладовая' : 'Гардеробная', w: rem - P, auto: true, target: 0, min: 0, minW: 1 };
          if (shape === 'U' && bd === 'N') wg.N.splice(wg.N.length - 1, 0, au); else wg[bd].push(au);
          rem = 0;
        }
        if (rem > 0.001) { var all = wg[bd].filter(function (r) { return !WET[r.type] && r.type !== 'boiler'; }); if (!all.length) all = wg[bd]; all.forEach(function (r) { r.w += rem / all.length; }); }
      });
      wg.L = Math.max(len(wg, 'N'), len(wg, 'S'));
    });
    var wL = Math.max(lk.minW, lk.target / (Di + E));
    var rooms = [], walls = [], ops = [], x = t, oid = 0;
    var wall = function (id, x0, y0, x1, y1, ext) { var w = { id: id, x0: r2(x0), y0: r2(y0), x1: r2(x1), y1: r2(y1), ext: !!ext }; w.axis = (x1 - x0) >= (y1 - y0) ? 'x' : 'y'; walls.push(w); return w; };
    var op = function (o) { o.id = 'o' + (++oid); ops.push(o); return o; };
    var room = function (r, x0, y0, x1, y1, extra) { var o = Object.assign({ id: r.id, type: r.type, name: r.name, auto: !!r.auto, kid: !!r.kid, dbl: !!r.dbl }, extra || {}); o.x0 = r2(x0); o.y0 = r2(y0); o.x1 = r2(x1); o.y1 = r2(y1); o.area = r2((x1 - x0) * (y1 - y0)); rooms.push(o); return o; };
    var byId = function (id) { return rooms.filter(function (r) { return r.id === id; })[0]; };
    var setY0 = function (r, y0) { r.y0 = r2(y0); r.area = r2((r.x1 - r.x0) * (r.y1 - r.y0)); };
    var lkRoom = null, lkWalls = {};
    function placeWing(wg, wi) {
      var xs = x, xe = x + wg.L, corrId = 'corr' + wi;
      ['N', 'S'].forEach(function (bd) {
        var y0 = bd === 'N' ? yN0 : yS0, y1 = bd === 'N' ? yN1 : yS1, prev = null, cur = wg.side === 'W' ? xe : xs;
        wg[bd].forEach(function (r, i) {
          var rx0, rx1;
          if (wg.side === 'W') { rx1 = cur; rx0 = cur - r.w; cur = rx0 - P; } else { rx0 = cur; rx1 = cur + r.w; cur = rx1 + P; }
          if (i === wg[bd].length - 1) { if (wg.side === 'W') rx0 = xs; else rx1 = xe; }
          var R = room(r, rx0, y0, rx1, y1, { band: bd, wing: wi, side: wg.side, corr: corrId, order: i, last: i === wg[bd].length - 1 });
          if (prev) { var px = wg.side === 'W' ? R.x1 : R.x0 - P; R.pw = wall('p_' + prev.id + '_' + R.id, px, y0, px + P, y1); }
          prev = R;
        });
      });
      room({ id: corrId, type: 'corr', name: 'Коридор' }, xs, yC0, xe, yC1, { band: 'C', wing: wi, side: wg.side });
      wg.cN = wall('cN' + wi, xs, yN1, xe, yC0); wg.cS = wall('cS' + wi, xs, yC1, xe, yS0); wg.xs = xs; wg.xe = xe; wg.corrId = corrId;
      x = xe;
    }
    function placeLK(wingBefore) {
      if (wingBefore) { lkWalls.W = wall('lkW', x, t, x + P, D - t); x += P; }
      lkRoom = room(lk, x, t, x + wL, D - t, { band: 'F' }); x += wL;
    }
    if (strategy === 'split') { placeWing(wings[0], 0); placeLK(true); lkWalls.E = wall('lkE', x, t, x + P, D - t); x += P; placeWing(wings[1], 1); }
    else { placeWing(wings[0], 0); placeLK(true); }
    var W = r2(x + t), L0 = lkRoom.x0, L1 = lkRoom.x1, bx = 0, ens = null, B1 = byId('b1');
    if (shape === 'U' && B1) {
      bx = r2(B1.x1 + t);
      var ensD = r2(Math.max(1.7, (ensP ? ensP.target : 4) / (B1.x1 - B1.x0)));
      ens = room(ensP || { id: 'ens', type: 'ensuite', name: 'Санузел при спальне' }, B1.x0, -E + t, B1.x1, -E + t + ensD, { band: 'UN', wing: 0, side: 'W' });
      wall('p_ens', B1.x0, ens.y1, B1.x1, ens.y1 + P);
      setY0(B1, ens.y1 + P); B1.uw = true;
      wall('wUe', B1.x1, -E, B1.x1 + t, t, true); wall('wUn', 0, -E, B1.x1 + t, -E + t, true);
    }
    if (shape !== 'line') { setY0(lkRoom, -E + t); wall('wLw', L0 - t, -E, L0, t, true); wall('wLn', L0 - t, -E, W, -E + t, true); }
    var xN0 = shape === 'U' ? bx : 0, xN1 = shape === 'line' ? W : r2(L0 - t), yTop = shape === 'line' ? 0 : -E;
    var eN = wall('eN', xN0, 0, xN1, t, true), eS = wall('eS', 0, D - t, W, D, true), eW = wall('eW', 0, shape === 'U' ? -E : 0, t, D, true), eE = wall('eE', W - t, yTop, W, D, true);
    var wallBy = function (id) { return walls.filter(function (w) { return w.id === id; })[0]; };
    var sill = g.sill, head = r2(g.sill + g.winH), doorH = 2.1;
    var winFor = function (r, wl, at, w, s, h) { op({ kind: 'win', wall: wl.id, at: r2(at), w: r2(w), sill: r2(s), head: r2(s + h), link: [r.id, 'out'] }); };
    var mainWin = function (r) { var A = (r.x1 - r.x0) * (r.y1 - r.y0), w = Math.min(r.x1 - r.x0 - 0.6, Math.max(1.2, Math.ceil(A / 8 / g.winH * 10) / 10 + 0.2)); return r2(w); };
    wings.forEach(function (wg, wi) {
      var lkWall = wg.side === 'W' ? lkWalls.W : lkWalls.E, farWall = wg.side === 'W' ? eW : eE;
      rooms.filter(function (r) { return r.wing === wi && (r.band === 'N' || r.band === 'S'); }).forEach(function (r) {
        var cw = r.band === 'N' ? wg.cN : wg.cS, ew = r.band === 'N' ? eN : eS, inDir = r.band === 'N' ? -1 : 1, cx = (r.x0 + r.x1) / 2;
        var dw = WET[r.type] || r.type === 'storage' || r.type === 'dressing' ? 0.7 : 0.8;
        var lkX = wg.side === 'W' ? r.x1 : r.x0, sgn = wg.side === 'W' ? -1 : 1;
        if (r.type === 'ensuite') {
          var pw = walls.filter(function (w) { return w.id === 'p_b1_ens'; })[0];
          if (pw) op({ kind: 'door', wall: pw.id, at: r2(yN1 - 0.1 - dw / 2), w: dw, sill: 0, head: doorH, room: r.id, hinge: r2(yN1 - 0.1), inDir: sgn, link: ['b1', r.id] });
        } else if (r.type === 'entry') {
          op({ kind: 'extdoor', wall: ew.id, at: r2(cx), w: 1.0, sill: 0, head: 2.2, room: r.id, hinge: r2(cx - sgn * 0.5), inDir: -inDir, link: [r.id, 'out'] });
          op({ kind: 'open', wall: cw.id, at: r2(cx), w: r2(Math.min(1.4, r.x1 - r.x0 - 0.4)), sill: 0, head: doorH, link: [r.id, wg.corrId] });
          if (r.order === 0 && lkWall) op({ kind: 'open', wall: lkWall.id, at: r2((yS0 + yS1) / 2), w: 1.0, sill: 0, head: doorH, link: [r.id, 'lk'] });
        } else {
          var at = lkX + sgn * (0.1 + dw / 2);
          op({ kind: 'door', wall: cw.id, at: r2(at), w: dw, sill: 0, head: doorH, room: r.id, hinge: r2(lkX + sgn * 0.1), inDir: inDir, link: [r.id, wg.corrId] });
        }
        if (r.uw) {
          winFor(r, eW, (r.y0 + r.y1) / 2, Math.min(r.y1 - r.y0 - 0.8, mainWin(r)), sill, g.winH);
          var cl = t - r.y0; if (cl >= 1.2) winFor(r, wallBy('wUe'), (r.y0 + t) / 2, Math.min(1.4, cl - 0.4), sill, g.winH);
        } else if (r.type === 'bed' || r.type === 'master' || r.type === 'office') {
          winFor(r, ew, cx, mainWin(r), sill, g.winH);
          if (r.last) winFor(r, farWall, (r.y0 + r.y1) / 2, 1.2, sill, g.winH);
        } else if (WET[r.type]) winFor(r, ew, cx, r.type === 'wc' ? 0.6 : 0.8, sill, g.winH);
        else if (r.type === 'boiler') {
          var far = wg.side === 'W' ? r.x0 : r.x1;
          if (g.boilerExit === 'outside') op({ kind: 'extdoor', wall: ew.id, at: r2(far - sgn * 0.6), w: 0.9, sill: 0, head: 2.1, room: r.id, hinge: r2(far - sgn * 0.15), inDir: -inDir, link: [r.id, 'out'] });
          var bwW = Math.max(0.6, Math.ceil(0.03 * r.area * g.ceil / g.winH * 10) / 10); winFor(r, ew, lkX + sgn * (0.15 + bwW / 2), bwW, sill, g.winH);
        }
      });
      if (lkWall) op({ kind: 'open', wall: lkWall.id, at: r2((yC0 + yC1) / 2), w: c, sill: 0, head: doorH, link: [wg.corrId, 'lk'] });
      var cTouch = wg.side === 'W' ? wg.xs <= t + 0.01 : wg.xe >= W - t - 0.01;
      if (cTouch) op({ kind: 'win', wall: farWall.id, at: r2((yC0 + yC1) / 2), w: r2(Math.min(0.9, c - 0.3)), sill: r2(sill), head: r2(head), link: [wg.corrId, 'out'] });
    });
    if (ens) {
      var ecx = r2((ens.x0 + ens.x1) / 2 + 0.25); op({ kind: 'door', wall: 'p_ens', at: ecx, w: 0.7, sill: 0, head: doorH, room: 'ens', hinge: r2(ecx + 0.35), inDir: -1, link: ['b1', 'ens'] });
      winFor(ens, wallBy('wUn'), (ens.x0 + ens.x1) / 2, 0.8, sill, g.winH);
    }
    var Lw = L1 - L0, atEast = strategy !== 'split', lkA = lkRoom.area;
    var tSide = shape !== 'line' ? 'corner' : (q.terraceSide === 'east' && atEast ? 'east' : 'north');
    if (q.terrace && q.terraceSide === 'east' && !atEast) issues.push({ code: 'terrace-side', text: 'В варианте с гостиной в центре торец занят спальнями, поэтому выход на террасу сделан в сад (север)' });
    if (q.terrace && shape !== 'line') issues.push({ code: 'terrace-corner', text: 'Терраса во внутреннем углу ' + (shape === 'L' ? 'Г-образного' : 'П-образного') + ' дома, защищена от ветра' });
    var lkWinArea = 0, lw = function (wl, at, w, s, h, kind) { op({ kind: kind || 'win', wall: wl.id, at: r2(at), w: r2(w), sill: r2(s), head: r2(s + h), link: ['lk', kind === 'terrace' ? 'terrace' : 'out'] }); lkWinArea += w * h; };
    var cxL = (L0 + L1) / 2, northW = shape === 'line' ? eN : wallBy('wLn');
    if (shape !== 'line') {
      if (q.terrace) { var dwT = r2(Math.min(2.4, E - 0.5)); lw(wallBy('wLw'), (-E + t + t) / 2, dwT, 0, head, 'terrace'); }
      else lw(wallBy('wLw'), (-E + t + t) / 2, Math.min(1.6, E - 0.8), sill, g.winH);
      if (Lw >= 5) { lw(northW, L0 + Lw * 0.3, 1.5, sill, g.winH); lw(northW, L0 + Lw * 0.72, 1.5, sill, g.winH); } else lw(northW, cxL, 1.8, sill, g.winH);
      var spanE = D - t - (-E + t), needE = lkA / 8 - lkWinArea - 1.4, nE = Math.max(1, Math.min(Math.floor(spanE / 2.4), Math.ceil(needE / (1.5 * g.winH))));
      for (var ie = 0; ie < nE; ie++) lw(eE, -E + t + spanE * (ie + 0.5) / nE, 1.5, sill, g.winH);
    } else {
      if (q.terrace && tSide === 'north') { lw(eN, cxL, 2.4, 0, head, 'terrace'); if (Lw >= 6.6) { lw(eN, L0 + 0.9, 1.4, sill, g.winH); lw(eN, L1 - 0.9, 1.4, sill, g.winH); } }
      else { var need = (Lw * Di) / 8 - 1.4 - (atEast ? 2 * 1.4 * g.winH : 0), n = Math.max(1, Math.min(Math.floor((Lw + 0.6) / 2.2), Math.ceil(need / (1.6 * g.winH)))); for (var i = 0; i < n; i++) lw(eN, L0 + Lw * (i + 0.5) / n, 1.6, sill, g.winH); }
      if (atEast) {
        if (q.terrace && tSide === 'east') { lw(eE, D / 2, 2.4, 0, head, 'terrace'); lw(eE, t + 1.0, 1.2, sill, g.winH); }
        else { lw(eE, D * 0.3, 1.4, sill, g.winH); lw(eE, D * 0.7, 1.4, sill, g.winH); }
      }
    }
    var kl = Math.min(Lw - 1.2, 3.6), kx1 = atEast ? L1 - 0.1 : cxL + kl / 2, kx0 = kx1 - kl;
    lw(eS, (kx0 + kx1) / 2, 1.4, sill, g.winH);
    var terrace = null;
    if (q.terrace) {
      if (tSide === 'corner') { var tx1 = r2(L0 - t), tx0 = r2(Math.max(xN0 + 0.3, tx1 - 4.4)); terrace = { side: 'north', corner: true, x0: tx0, y0: r2(-E), x1: tx1, y1: 0 }; }
      else terrace = tSide === 'east' ? { side: 'east', x0: W, y0: r2(Math.max(0, D / 2 - 3)), x1: r2(W + 3.0), y1: r2(Math.min(D, D / 2 + 3)) } : { side: 'north', x0: r2(L0 - 0.3), y0: -2.8, x1: r2(L1 + 0.3), y1: 0 };
      terrace.covered = q.terraceCovered !== false; terrace.area = r2((terrace.x1 - terrace.x0) * (terrace.y1 - terrace.y0));
    }
    var entD = ops.filter(function (o) { return o.kind === 'extdoor' && o.room === 'ent'; })[0], porch = null;
    if (entD) porch = { x0: r2(entD.at - entD.w / 2 - 0.6), x1: r2(entD.at + entD.w / 2 + 0.6), y0: D, y1: r2(D + 1.5), door: entD.at };
    var outline = shape === 'line' ? [[0, 0], [W, 0], [W, D], [0, D]]
      : shape === 'L' ? [[0, 0], [r2(L0 - t), 0], [r2(L0 - t), -E], [W, -E], [W, D], [0, D]]
      : [[0, -E], [bx, -E], [bx, 0], [r2(L0 - t), 0], [r2(L0 - t), -E], [W, -E], [W, D], [0, D]];
    var furniture = furnish(rooms, walls, ops, { t: t, D: D, W: W, kx0: kx0, kx1: kx1, beds: prog.filter(function (r) { return r.type === 'bed' || r.type === 'master'; }).length }, issues);
    var total = r2(rooms.reduce(function (s, r) { return s + r.area; }, 0));
    var eave = r2(g.ceil + 0.3), tan = Math.tan(g.pitch * Math.PI / 180), vols;
    if (shape === 'line') vols = [{ x0: 0, y0: 0, x1: W, y1: D, axis: W >= D ? 'x' : 'y', ends: ['free', 'free'] }];
    else {
      vols = [{ x0: shape === 'U' ? bx : 0, y0: 0, x1: r2(L0 - t), y1: D, axis: 'x', ends: [shape === 'U' ? 'joined' : 'free', 'joined'] }, { x0: r2(L0 - t), y0: r2(-E), x1: W, y1: D, axis: 'y', ends: ['free', 'free'] }];
      if (shape === 'U') vols.push({ x0: 0, y0: r2(-E), x1: bx, y1: D, axis: 'y', ends: ['free', 'free'] });
    }
    var ridge = g.roof === 'flat' ? eave + 0.45 : g.roof === 'shed' ? eave + (D - yTop) * tan : Math.max.apply(null, vols.map(function (v) { return eave + (v.axis === 'x' ? v.y1 - v.y0 : v.x1 - v.x0) / 2 * tan; }));
    var roof = { type: g.roof, pitch: g.pitch, ov: g.overhang, eave: eave, ridge: r2(ridge), axis: vols[0].axis, vols: vols };
    var cnt = {}; ops.forEach(function (o) { var kk = o.kind + ':' + o.link[0] + ':' + o.wall; cnt[kk] = (cnt[kk] || 0) + 1; o.key = kk + ':' + cnt[kk]; });
    return {
      W: W, D: D, t: t, P: P, E: E, fctx: { t: t, D: D, W: W, kx0: kx0, kx1: kx1 }, shape: shape, bands: { a: a, b: b, c: c, yN1: yN1, yC0: yC0, yC1: yC1, yS0: yS0 }, rooms: rooms, walls: walls, openings: ops, furniture: furniture, terrace: terrace, porch: porch, outline: outline, apron: { w: g.apron }, roof: roof, geom: g,
      lkWinArea: r2(lkWinArea), areas: { total: total, living: r2(rooms.filter(function (r) { return /lk|bed|master|office/.test(r.type); }).reduce(function (s, r) { return s + r.area; }, 0)), footprint: r2(Math.abs(polyArea(outline))), terrace: terrace ? terrace.area : 0 },
      issues: issues, meta: { kind: 'generated', typology: shape === 'line' ? 'linear-corridor' : shape === 'L' ? 'L-wing' : 'U-courtyard', strategy: strategy, shape: shape, deep: deep, small: small, k: r2(k), key: variant.key }
    };
  }

  /* ---------- мебель с реальными габаритами и проверкой размещения ---------- */
  function furnish(rooms, walls, ops, ctx, issues) {
    var out = [], wallBy = {}; walls.forEach(function (w) { wallBy[w.id] = w; });
    function zones(r) {
      var Z = [];
      ops.forEach(function (o) {
        if (o.link.indexOf(r.id) < 0 || o.kind === 'win') return;
        var w = wallBy[o.wall], cy = (r.y0 + r.y1) / 2, cx = (r.x0 + r.x1) / 2, d = (o.kind === 'door' || o.kind === 'extdoor') && o.room === r.id ? o.w : 0.6;
        if (o.kind === 'door' && o.link[0] === r.id && o.room !== r.id) d = 0.6;
        if (w.axis === 'x') { var face = cy < w.y0 ? w.y0 : w.y1, s = cy < w.y0 ? -1 : 1; Z.push([o.at - o.w / 2, Math.min(face, face + s * d), o.at + o.w / 2, Math.max(face, face + s * d)]); }
        else { var fx = cx < w.x0 ? w.x0 : w.x1, sx = cx < w.x0 ? -1 : 1; Z.push([Math.min(fx, fx + sx * d), o.at - o.w / 2, Math.max(fx, fx + sx * d), o.at + o.w / 2]); }
      });
      return Z;
    }
    var ov = function (a, b) { return Math.min(a[2], b[2]) - Math.max(a[0], b[0]) > 0.02 && Math.min(a[3], b[3]) - Math.max(a[1], b[1]) > 0.02; };
    rooms.forEach(function (r) {
      if (r.type === 'corr') return;
      var Z = zones(r), placed = [], rw = r.x1 - r.x0, rd = r.y1 - r.y0;
      var farX, dirIn, winY, yd, north = r.band === 'N' || r.band === 'UN';
      if (r.band === 'F') { farX = r.x0; dirIn = 1; winY = r.y0; yd = 1; }
      else { farX = r.side === 'W' ? r.x0 : r.x1; dirIn = r.side === 'W' ? 1 : -1; winY = north ? r.y0 : r.y1; yd = north ? 1 : -1; }
      var put = function (kind, u0, u1, v0, v1, h, label, shape) {
        var xa = farX + dirIn * u0, xb = farX + dirIn * u1, ya = winY + yd * v0, yb = winY + yd * v1;
        var R = [Math.min(xa, xb), Math.min(ya, yb), Math.max(xa, xb), Math.max(ya, yb)];
        var inside = R[0] >= r.x0 - 0.01 && R[2] <= r.x1 + 0.01 && R[1] >= r.y0 - 0.01 && R[3] <= r.y1 + 0.01;
        if (!inside || Z.some(function (z) { return ov(R, z); }) || placed.some(function (p) { return ov(R, p); })) { if (label) issues.push({ code: 'furn', room: r.id, text: 'Не помещается: ' + label + ', ' + r.name }); return false; }
        placed.push(R); out.push({ room: r.id, kind: kind, shape: shape || 'box', x0: r2(R[0]), y0: r2(R[1]), x1: r2(R[2]), y1: r2(R[3]), h: h, dir: dirIn }); return true;
      };
      var putXY = function (kind, x0, y0, x1, y1, h, label, shape) { var R = [x0, y0, x1, y1]; if (Z.some(function (z) { return ov(R, z); }) || placed.some(function (p) { return ov(R, p); })) { if (label) issues.push({ code: 'furn', room: r.id, text: 'Не помещается: ' + label + ', ' + r.name }); return false; } placed.push(R); out.push({ room: r.id, kind: kind, shape: shape || 'box', x0: r2(x0), y0: r2(y0), x1: r2(x1), y1: r2(y1), h: h }); return true; };
      if (r.type === 'master' || (r.type === 'bed' && r.dbl)) {
        var bw = r.type === 'master' ? 1.8 : 1.6, v0 = rd / 2 - bw / 2;
        put('bed', 0, 2.05, v0, v0 + bw, 0.5, 'кровать ' + (bw * 100) + '×200');
        put('night', 0, 0.42, v0 - 0.5, v0 - 0.05, 0.5); put('night', 0, 0.42, v0 + bw + 0.05, v0 + bw + 0.5, 0.5);
        if (rw >= 3.4) put('wardrobe', rw - 0.6, rw, 0.05, Math.min(rd - 1.0, 2.4), 2.2, 'шкаф');
        else if (r.type === 'master') issues.push({ code: 'furn', room: r.id, text: 'Шкаф не помещается вдоль стены: ' + r.name + ' (нужна ширина 3,4 м)' });
      } else if (r.type === 'bed') {
        put('bed', 0, 0.92, 0.05, 2.05, 0.45, 'кровать 90×200');
        if (rw >= 2.6) { put('desk', 1.15, Math.min(rw - 0.15, 2.35), 0, 0.6, 0.75, 'письменный стол'); put('chair', 1.5, 1.95, 0.75, 1.2, 0.8, null, 'round'); }
        if (rw >= 2.5) put('wardrobe', rw - 0.6, rw, rd - 1.0 - 1.4, rd - 1.0, 2.2, 'шкаф');
      } else if (r.type === 'office') {
        put('desk', rw / 2 - 0.8, rw / 2 + 0.8, 0, 0.7, 0.75, 'рабочий стол 160×70'); put('chair', rw / 2 - 0.25, rw / 2 + 0.25, 0.85, 1.35, 0.8, null, 'round');
        put('shelf', 0, 0.4, 1.1, Math.min(rd - 0.3, 2.9), 2.0, 'стеллаж');
      } else if (r.type === 'lk') {
        var yb = r.y1, ya = r.y0, cx = (r.x0 + r.x1) / 2;
        putXY('kitchen', ctx.kx0, yb - 0.6, ctx.kx1 - 0.6, yb, 0.9, 'кухня ' + Math.round((ctx.kx1 - ctx.kx0) * 100) / 100 + ' м');
        putXY('tall', ctx.kx1 - 0.6, yb - 0.6, ctx.kx1, yb, 2.1);
        var tw = ctx.beds >= 3 ? 1.8 : 1.4, td = 0.9, ty1 = yb - 0.6 - 1.4, ty0 = ty1 - td;
        if (putXY('table', cx - tw / 2, ty0, cx + tw / 2, ty1, 0.75, 'обеденный стол на ' + (tw >= 1.8 ? 6 : 4))) {
          var nC = tw >= 1.8 ? 3 : 2; for (var i = 0; i < nC; i++) { var u = cx - tw / 2 + tw * (i + 0.5) / nC; putXY('chair', u - 0.22, ty0 - 0.5, u + 0.22, ty0 - 0.06, 0.8); putXY('chair', u - 0.22, ty1 + 0.06, u + 0.22, ty1 + 0.5, 0.8); }
        }
        var sw = rw >= 4.6 ? 2.4 : 2.0;
        putXY('sofa', cx - sw / 2, ya + 2.0, cx + sw / 2, ya + 2.95, 0.8, 'диван ' + (sw * 100));
        putXY('ctable', cx - 0.5, ya + 1.15, cx + 0.5, ya + 1.7, 0.4);
      } else if (r.type === 'bath' || r.type === 'ensuite') {
        put('shower', 0, 0.9, 0, 0.9, 0.05, 'душ 90×90'); put('wc', 0, 0.65, 1.1, 1.5, 0.4, 'унитаз', 'wc');
        if (rd >= 2.6) put('sink', 0, 0.45, 1.75, 2.35, 0.85, 'раковина', 'sink'); else put('sink', 1.0, 1.6, 0, 0.45, 0.85, 'раковина', 'sink');
      } else if (r.type === 'wc') {
        put('wc', 0, 0.65, rd / 2 - 0.2, rd / 2 + 0.2, 0.4, 'унитаз', 'wc'); put('sink', 0, 0.35, 0.1, 0.5, 0.85, null, 'sink');
      } else if (r.type === 'laundry') {
        put('washer', 0.05, 0.65, 0, 0.6, 0.85, 'стиральная машина'); if (rw >= 1.4) put('washer', 0.7, 1.3, 0, 0.6, 0.85, 'сушильная машина');
        put('sink', 0, 0.45, 0.9, 1.4, 0.85, null, 'sink');
      } else if (r.type === 'boiler') {
        put('boiler', 0, 0.35, 1.05, 1.5, 0.8, 'котёл'); put('tank', 0.05, 0.65, 1.7, 2.3, 1.5, 'бойлер', 'round'); put('panel', 0, 0.15, 2.5, 3.0, 0.6);
      } else if (r.type === 'entry') {
        put('wardrobe', 0, 0.6, 1.1, Math.max(1.6, rd - 0.7), 2.2, 'шкаф в прихожей');
      } else if (r.type === 'storage') { put('shelf', 0, 0.4, 0.1, Math.max(0.6, rd - 0.9), 2.0); }
      else if (r.type === 'dressing') { put('rail', 0, 0.6, 0.1, rd - 0.9, 2.0, 'гардероб'); if (rw >= 1.9) put('rail', rw - 0.6, rw, 0.1, rd - 1.0, 2.0); }
    });
    return out;
  }

  function generate(q, g, variant) {
    g = Object.assign({}, DEFAULTS, g || {});
    var T = q.area, run = function (k) { return layout(q, g, variant, k); }, m;
    if (!T) { m = run(1); m.meta.target = null; return m; }
    var lo = 0.55, hi = 2.2, mLo = run(lo), mHi = run(hi);
    if (mLo.areas.total > T * 1.04) { mLo.meta.target = T; mLo.meta.tooSmall = Math.ceil(mLo.areas.total / 5) * 5; return mLo; }
    if (mHi.areas.total < T * 0.96) { mHi.meta.target = T; mHi.meta.tooBig = true; return mHi; }
    for (var i = 0; i < 16; i++) { var mid = (lo + hi) / 2; m = run(mid); if (m.areas.total < T) lo = mid; else hi = mid; }
    m = run((lo + hi) / 2); m.meta.target = T; return m;
  }

  /* ---------- ручные правки проёмов ---------- */
  function spanOf(m, o) {
    var w = m.walls.filter(function (x) { return x.id === o.wall; })[0]; if (!w) return null;
    var r = m.rooms.filter(function (x) { return x.id === o.link[0]; })[0], ax = w.axis === 'x';
    var a0 = ax ? w.x0 : w.y0, a1 = ax ? w.x1 : w.y1;
    if (r) { a0 = Math.max(a0, ax ? r.x0 : r.y0); a1 = Math.min(a1, ax ? r.x1 : r.y1); }
    return [a0, a1];
  }
  function clampAt(at, w, sp) { var lo = sp[0] + w / 2 + 0.1, hi = sp[1] - w / 2 - 0.1; return r2(lo > hi ? (sp[0] + sp[1]) / 2 : clamp(at, lo, hi)); }
  function roomAt(m, wallId, at) {
    var w = m.walls.filter(function (x) { return x.id === wallId; })[0]; if (!w) return null;
    return m.rooms.filter(function (r) {
      if (w.axis === 'x') return at > r.x0 + 0.3 && at < r.x1 - 0.3 && (Math.abs(r.y0 - w.y1) < 0.2 || Math.abs(r.y1 - w.y0) < 0.2);
      return at > r.y0 + 0.3 && at < r.y1 - 0.3 && (Math.abs(r.x0 - w.x1) < 0.2 || Math.abs(r.x1 - w.x0) < 0.2);
    })[0] || null;
  }
  function applyEdits(m, ed) {
    if (!ed || (!Object.keys(ed.ops || {}).length && !(ed.add || []).length)) return m;
    var out = Object.assign({}, m), ops = [];
    m.openings.forEach(function (o) {
      var e = ed.ops && ed.ops[o.key]; if (!e) { ops.push(o); return; } if (e.del) return;
      var n = Object.assign({}, o), sp = spanOf(m, o);
      if (e.w != null) n.w = e.w; if (e.sill != null) n.sill = e.sill; if (e.head != null) n.head = e.head;
      if (sp && e.rel != null) n.at = sp[0] + e.rel;
      if (sp) n.at = clampAt(n.at, n.w, sp);
      if (o.hinge != null) n.hinge = r2(n.at + (o.hinge - o.at) * n.w / o.w);
      n.edited = true; ops.push(n);
    });
    (ed.add || []).forEach(function (a) {
      var k = a.kind || 'win', n = { kind: k, wall: a.wall, w: a.w, sill: k === 'win' ? a.sill : 0, head: a.head, link: [a.room, a.room2 || 'out'], room: a.room, key: a.id, id: a.id, added: true }, sp = spanOf(m, n);
      if (!sp || !m.rooms.some(function (r) { return r.id === a.room; })) return;
      var cs = sp;
      if (a.room2) { var s2 = spanOf(m, { wall: a.wall, link: [a.room2] }); if (!s2 || !m.rooms.some(function (r) { return r.id === a.room2; })) return; cs = [Math.max(sp[0], s2[0]), Math.min(sp[1], s2[1])]; if (cs[1] - cs[0] < n.w + 0.2) return; }
      n.at = clampAt(sp[0] + a.rel, n.w, cs);
      if (k !== 'win') { n.inDir = a.inDir || 1; n.hinge = r2(n.at - n.w / 2); }
      ops.push(n);
    });
    out.openings = ops; out.edited = true; return out;
  }

  window.OTGen = { furnish: furnish, polyArea: polyArea, generate: generate, applyEdits: applyEdits, spanOf: spanOf, roomAt: roomAt, offsetPoly: offsetPoly, inPoly: inPoly, DEFAULTS: DEFAULTS, program: program, version: 2 };
})();

/* v3: сдвиг перегородок, перестановка мебели, размеры террасы, панорамные окна */
(function () {
  var G = window.OTGen; if (!G || G._v3) return; G._v3 = 1;
  var r2 = function (v) { return Math.round(v * 100) / 100; }, cl = function (v, a, b) { return Math.min(b, Math.max(a, v)); }, cp = function (o) { return Object.assign({}, o); };
  var gen0 = G.generate, ap0 = G.applyEdits, TOL = 0.07, LIVE = { lk: 1, master: 1, bed: 1, office: 1 };
  function fkeys(m) { var c = {}; m.furniture.forEach(function (f) { var k = f.room + ':' + f.kind; c[k] = (c[k] || 0) + 1; f.key = k + ':' + c[k]; }); }
  function terSize(m, g) {
    var t = m.terrace; if (!t || (g.terW == null && g.terD == null && !g.terOff)) return;
    if (t.side === 'east') { var w = g.terW != null ? cl(g.terW, 2, m.D) : t.y1 - t.y0, d = g.terD != null ? cl(g.terD, 1.5, 6) : t.x1 - t.x0, c = (t.y0 + t.y1) / 2 + (g.terOff || 0); t.y0 = r2(cl(c - w / 2, 0, m.D - w)); t.y1 = r2(t.y0 + w); t.x1 = r2(t.x0 + d); }
    else if (t.corner) { var w1 = g.terW != null ? cl(g.terW, 2, t.x1 - 0.3) : t.x1 - t.x0; t.x0 = r2(t.x1 - w1); }
    else { var w2 = g.terW != null ? cl(g.terW, 2, m.W) : t.x1 - t.x0, d2 = g.terD != null ? cl(g.terD, 1.5, 6) : t.y1 - t.y0, c2 = (t.x0 + t.x1) / 2 + (g.terOff || 0); t.x0 = r2(cl(c2 - w2 / 2, 0, m.W - w2)); t.x1 = r2(t.x0 + w2); t.y0 = r2(t.y1 - d2); }
    t.area = r2((t.x1 - t.x0) * (t.y1 - t.y0));
  }
  function pano(m, g) {
    if (!g.pano) return;
    var cnt = {}; m.openings.forEach(function (o) { if (o.kind === 'win') { var k = o.link[0] + ':' + o.wall; cnt[k] = (cnt[k] || 0) + 1; } });
    m.openings.forEach(function (o) {
      if (o.kind !== 'win') return; var r = m.rooms.filter(function (x) { return x.id === o.link[0]; })[0]; if (!r || !LIVE[r.type]) return;
      o.sill = 0.05; o.head = r2(Math.min((g.ceil || 2.7) - 0.15, 2.6)); o.pano = true;
      var sp = G.spanOf(m, o); if (sp && cnt[o.link[0] + ':' + o.wall] === 1) { o.w = r2(Math.max(o.w, Math.min(sp[1] - sp[0] - 0.6, Math.max(o.w * 1.5, 2.0)))); o.at = r2(cl(o.at, sp[0] + o.w / 2 + 0.25, sp[1] - o.w / 2 - 0.25)); }
    });
  }
  function backs(m) { m.furniture.forEach(function (f) { if (f.kind !== 'sofa' && f.kind !== 'bed') return; var r = m.rooms.filter(function (x) { return x.id === f.room; })[0]; if (!r) return; var w = f.x1 - f.x0, h = f.y1 - f.y0; if (f.kind === 'bed') { f.back = f.dir > 0 ? 'x0' : f.dir < 0 ? 'x1' : (w > h ? (Math.abs(f.x0 - r.x0) < Math.abs(r.x1 - f.x1) ? 'x0' : 'x1') : (Math.abs(f.y0 - r.y0) < Math.abs(r.y1 - f.y1) ? 'y0' : 'y1')); return; } f.back = w >= h ? (Math.abs(f.y0 - r.y0) < Math.abs(r.y1 - f.y1) ? 'y0' : 'y1') : (Math.abs(f.x0 - r.x0) < Math.abs(r.x1 - f.x1) ? 'x0' : 'x1'); }); }
  G.generate = function (q, g, v) { var m = gen0(q, g, v), gg = Object.assign({}, G.DEFAULTS, g || {}); fkeys(m); backs(m); if (m.porch) m.porch.type = gg.porch || 'canopy'; terSize(m, gg); pano(m, gg); return m; };
  var minW = function (r) { return r.type === 'corr' ? 0.95 : r.type === 'lk' ? 3.4 : /wc|storage|boiler|laundry|ensuite|bath|dressing|entry/.test(r.type) ? 1.0 : 2.2; };
  function sides(m, w) {
    var mv = w.axis === 'x' ? 'y' : 'x', al = w.axis === 'x' ? 'x' : 'y', lo = w[mv + '0'], hi = w[mv + '1'], a0 = w[al + '0'], a1 = w[al + '1'];
    var ov = function (o) { return o[al + '0'] < a1 - 0.05 && o[al + '1'] > a0 + 0.05; };
    return { mv: mv, al: al, lo: lo, hi: hi, a0: a0, a1: a1, low: m.rooms.filter(function (r) { return ov(r) && Math.abs(r[mv + '1'] - lo) < TOL; }), high: m.rooms.filter(function (r) { return ov(r) && Math.abs(r[mv + '0'] - hi) < TOL; }) };
  }
  function moveWall(m, id, d) {
    var w = m.walls.filter(function (x) { return x.id === id; })[0]; if (!w || w.ext || !d) return 0;
    var S = sides(m, w), mv = S.mv, al = S.al; if (!S.low.length || !S.high.length) return 0;
    var dmin = -1e9, dmax = 1e9;
    S.low.forEach(function (r) { dmin = Math.max(dmin, minW(r) - (r[mv + '1'] - r[mv + '0'])); });
    S.high.forEach(function (r) { dmax = Math.min(dmax, (r[mv + '1'] - r[mv + '0']) - minW(r)); });
    d = r2(cl(d, dmin, dmax)); if (!d) return 0;
    m.furniture.forEach(function (f) {
      var rl = S.low.filter(function (r) { return r.id === f.room; })[0], rh = S.high.filter(function (r) { return r.id === f.room; })[0];
      if ((rl && Math.abs(f[mv + '1'] - rl[mv + '1']) < 0.1) || (rh && Math.abs(f[mv + '0'] - rh[mv + '0']) < 0.1)) { f[mv + '0'] = r2(f[mv + '0'] + d); f[mv + '1'] = r2(f[mv + '1'] + d); }
    });
    S.low.forEach(function (r) { r[mv + '1'] = r2(r[mv + '1'] + d); }); S.high.forEach(function (r) { r[mv + '0'] = r2(r[mv + '0'] + d); });
    m.walls.forEach(function (o) {
      if (o === w || o.axis === w.axis || o.ext) return;
      if (o[al + '0'] < S.a0 - 0.05 || o[al + '1'] > S.a1 + 0.05) return;
      if (Math.abs(o[mv + '1'] - S.lo) < TOL) o[mv + '1'] = r2(o[mv + '1'] + d);
      if (Math.abs(o[mv + '0'] - S.hi) < TOL) o[mv + '0'] = r2(o[mv + '0'] + d);
    });
    w[mv + '0'] = r2(w[mv + '0'] + d); w[mv + '1'] = r2(w[mv + '1'] + d); w.moved = d;
    return d;
  }
  function furnEd(m, fe) {
    if (!fe) return;
    m.furniture = m.furniture.filter(function (f) {
      var e = fe[f.key]; if (!e) return true; if (e.del) return false;
      if (e.g0 || e.g1) { var la = (f.x1 - f.x0) >= (f.y1 - f.y0) ? 'x' : 'y'; f[la + '0'] = r2(f[la + '0'] - (e.g0 || 0)); f[la + '1'] = r2(f[la + '1'] + (e.g1 || 0)); if (f[la + '1'] - f[la + '0'] < 0.3) f[la + '1'] = r2(f[la + '0'] + 0.3); }
      if ((e.rot || 0) % 2) { var cx = (f.x0 + f.x1) / 2, cy = (f.y0 + f.y1) / 2, hw = (f.y1 - f.y0) / 2, hh = (f.x1 - f.x0) / 2; f.x0 = r2(cx - hw); f.x1 = r2(cx + hw); f.y0 = r2(cy - hh); f.y1 = r2(cy + hh); }
      if (e.dx || e.dy) { f.x0 = r2(f.x0 + (e.dx || 0)); f.x1 = r2(f.x1 + (e.dx || 0)); f.y0 = r2(f.y0 + (e.dy || 0)); f.y1 = r2(f.y1 + (e.dy || 0)); }
      if (e.ang != null) f.ang = ((e.ang % 360) + 360) % 360; f.edited = true; return true;
    });
  }
  function clampF(m) {
    m.furniture.forEach(function (f) {
      var r = m.rooms.filter(function (x) { return x.id === f.room; })[0]; if (!r) return;
      ['x', 'y'].forEach(function (a) { var w = f[a + '1'] - f[a + '0'], lo = r[a + '0'] + 0.02, hi = r[a + '1'] - 0.02; if (w > hi - lo) return; var sh = f[a + '0'] < lo ? lo - f[a + '0'] : f[a + '1'] > hi ? hi - f[a + '1'] : 0; if (sh) { f[a + '0'] = r2(f[a + '0'] + sh); f[a + '1'] = r2(f[a + '1'] + sh); } });
    });
  }
  function reclamp(m) {
    m.openings.forEach(function (o) {
      var sp = G.spanOf(m, o); if (!sp) return; var lo = sp[0] + o.w / 2 + 0.1, hi = sp[1] - o.w / 2 - 0.1; if (o.at >= lo && o.at <= hi) return;
      var na = lo > hi ? (sp[0] + sp[1]) / 2 : cl(o.at, lo, hi); if (o.hinge != null) o.hinge = r2(o.hinge + na - o.at); o.at = r2(na);
    });
  }
  var sumA = function (rs) { return rs.reduce(function (s, r) { return s + r.area; }, 0); };
  G.applyEdits = function (m, ed) {
    var out = ap0(m, ed), hw = ed && ed.walls && Object.keys(ed.walls).length, hf = ed && ((ed.furn && Object.keys(ed.furn).length) || (ed.furnAdd && ed.furnAdd.length));
    if (!hw && !hf) return out;
    out = Object.assign({}, out, { rooms: out.rooms.map(cp), walls: out.walls.map(cp), furniture: out.furniture.map(cp), openings: out.openings.map(cp), areas: Object.assign({}, out.areas) });
    var before = sumA(out.rooms), applied = {};
    Object.keys(ed.walls || {}).forEach(function (id) { applied[id] = moveWall(out, id, ed.walls[id]); });
    out.rooms.forEach(function (r) { r.area = r2((r.x1 - r.x0) * (r.y1 - r.y0)); });
    (ed.furnAdd || []).forEach(function (a) { var src = out.furniture.filter(function (f) { return f.key === a.src; })[0]; if (!src) return; var n = cp(src); n.key = 'dup:' + a.id; n.dup = true; n.x0 = r2(n.x0 + 0.25); n.x1 = r2(n.x1 + 0.25); n.y0 = r2(n.y0 + 0.25); n.y1 = r2(n.y1 + 0.25); out.furniture.push(n); });
    furnEd(out, ed.furn); clampF(out); if (hw) reclamp(out);
    out.areas.total = r2(out.areas.total + sumA(out.rooms) - before);
    out.areas.living = r2(out.rooms.filter(function (r) { return LIVE[r.type]; }).reduce(function (s, r) { return s + r.area; }, 0));
    out.wallShift = applied; out.edited = true; return out;
  };
  G._clampF = clampF;
  G.wallSides = function (m, id) { var w = m.walls.filter(function (x) { return x.id === id; })[0]; return w ? sides(m, w) : null; };
})();

/* v4: наружные стены (оси), перестановка и удаление комнат, смена назначения */
(function () {
  var G = window.OTGen; if (!G || G._v4) return; G._v4 = 1;
  var r2 = function (v) { return Math.round(v * 100) / 100; }, cl = function (v, a, b) { return Math.min(b, Math.max(a, v)); }, cp = function (o) { return Object.assign({}, o); };
  var ap = G.applyEdits, TOL = 0.07, LIVE = { lk: 1, master: 1, bed: 1, office: 1 }, FIXED = { lk: 1, corr: 1, entry: 1 };
  var TYPES = { bed: 'Спальня', office: 'Кабинет', dressing: 'Гардеробная', storage: 'Кладовая', laundry: 'Постирочная', wc: 'Гостевой санузел', bath: 'Санузел', boiler: 'Котельная' };
  var minW = function (r) { return r.type === 'corr' ? 0.95 : r.type === 'lk' ? 3.4 : /wc|storage|boiler|laundry|ensuite|bath|dressing|entry/.test(r.type) ? 1.0 : 2.2; };
  function deep(m) {
    return Object.assign({}, m, { rooms: m.rooms.map(cp), walls: m.walls.map(cp), furniture: m.furniture.map(cp), openings: m.openings.map(function (o) { var c = cp(o); c.link = (o.link || []).slice(); return c; }),
      areas: cp(m.areas), outline: (m.outline || [[0, 0], [m.W, 0], [m.W, m.D], [0, m.D]]).map(function (p) { return p.slice(); }),
      roof: Object.assign({}, m.roof, { vols: (m.roof.vols || [{ x0: 0, y0: 0, x1: m.W, y1: m.D, axis: m.roof.axis }]).map(cp) }), terrace: m.terrace ? cp(m.terrace) : null, porch: m.porch ? cp(m.porch) : null, roomErrors: (m.roomErrors || []).slice() });
  }
  function rekey(m) { var c = {}; m.furniture.forEach(function (f) { var k = f.room + ':' + f.kind; c[k] = (c[k] || 0) + 1; f.key = k + ':' + c[k]; }); }
  function refurnish(m, ids) {
    if (!G.furnish || !m.fctx) return;
    try {
      var beds = m.rooms.filter(function (r) { return r.type === 'bed' || r.type === 'master'; }).length;
      var fr = G.furnish(m.rooms.map(cp), m.walls, m.openings, Object.assign({}, m.fctx, { W: m.W, D: m.D, beds: beds }), []);
      m.furniture = m.furniture.filter(function (f) { return ids.indexOf(f.room) < 0; }).concat(fr.filter(function (f) { return ids.indexOf(f.room) >= 0; }));
    } catch (e) { m.furniture = m.furniture.filter(function (f) { return ids.indexOf(f.room) < 0; }); }
  }
  function moveExt(m, id, d) {
    var w = m.walls.filter(function (x) { return x.id === id; })[0]; if (!w || !w.ext || !d) return 0;
    var ax = w.axis === 'x', mv = ax ? 'y' : 'x', al = ax ? 'x' : 'y', a0 = w[al + '0'], a1 = w[al + '1'], o = m.outline, mid = ax ? (w.x0 + w.x1) / 2 : (w.y0 + w.y1) / 2;
    var lowOut = ax ? !G.inPoly(o, mid, w.y0 - 0.05) : !G.inPoly(o, w.x0 - 0.05, mid);
    var fo = lowOut ? w[mv + '0'] : w[mv + '1'], fi = lowOut ? w[mv + '1'] : w[mv + '0'], E = lowOut ? '0' : '1';
    var inA = function (v) { return v >= a0 - 0.06 && v <= a1 + 0.06; };
    var ov = function (r) { return r[al + '0'] < a1 - 0.05 && r[al + '1'] > a0 + 0.05; };
    var rin = m.rooms.filter(function (r) { return ov(r) && Math.abs(r[mv + E] - fi) < TOL; });
    var dmin = -8, dmax = 8;
    rin.forEach(function (r) { var sz = r[mv + '1'] - r[mv + '0'], lim = sz - minW(r); if (lowOut) dmax = Math.min(dmax, lim); else dmin = Math.max(dmin, -lim); });
    d = r2(cl(d, dmin, dmax)); if (!d) return 0;
    var sh = function (q) { q[mv + '0'] = r2(q[mv + '0'] + d); q[mv + '1'] = r2(q[mv + '1'] + d); };
    m.furniture.forEach(function (f) { var r = rin.filter(function (x) { return x.id === f.room; })[0]; if (r && Math.abs(f[mv + E] - r[mv + E]) < 0.12) sh(f); });
    rin.forEach(function (r) { r[mv + E] = r2(r[mv + E] + d); r.area = r2((r.x1 - r.x0) * (r.y1 - r.y0)); });
    m.walls.forEach(function (p) {
      if (p === w || p.axis === w.axis) return;
      if (!inA((p[al + '0'] + p[al + '1']) / 2)) return;
      var e = p[mv + E]; if (Math.abs(e - fo) < TOL || Math.abs(e - fi) < TOL) p[mv + E] = r2(e + d);
    });
    sh(w); w.moved = r2((w.moved || 0) + d);
    var ci = mv === 'x' ? 0 : 1, ca = mv === 'x' ? 1 : 0;
    m.outline.forEach(function (p) { if (Math.abs(p[ci] - fo) < TOL && inA(p[ca])) p[ci] = r2(p[ci] + d); });
    m.roof.vols.forEach(function (v) { if (!(v[al + '0'] < a1 + 0.06 && v[al + '1'] > a0 - 0.06)) return; ['0', '1'].forEach(function (k) { if (Math.abs(v[mv + k] - fo) < TOL) v[mv + k] = r2(v[mv + k] + d); }); });
    [m.terrace, m.porch].forEach(function (t) { if (!t) return; var touch = lowOut ? Math.abs(t[mv + '1'] - fo) < TOL : Math.abs(t[mv + '0'] - fo) < TOL; if (touch && t[al + '0'] < a1 + 0.06 && t[al + '1'] > a0 - 0.06) { sh(t); if (t.door != null && mv === 'x') t.door = r2(t.door + d); } });
    return d;
  }
  function merge(m, id) {
    var X = m.rooms.filter(function (r) { return r.id === id; })[0]; if (!X) return;
    if (FIXED[X.type]) { m.roomErrors.push('«' + X.name + '» убрать нельзя: она связана со входом и кухней'); return; }
    var near = function (a, b) { return Math.abs(a - b) < 0.06; }, gapOk = function (g) { return g > -0.01 && g < 0.25; }, best = null;
    m.rooms.forEach(function (Y) {
      if (Y === X) return; var c = null;
      if (near(Y.y0, X.y0) && near(Y.y1, X.y1) && (gapOk(Y.x0 - X.x1) || gapOk(X.x0 - Y.x1))) c = 'x';
      else if (near(Y.x0, X.x0) && near(Y.x1, X.x1) && (gapOk(Y.y0 - X.y1) || gapOk(X.y0 - Y.y1))) c = 'y';
      if (!c) return; var sc = (Y.type === 'corr' ? 1 : Y.type === 'entry' ? 0 : 2) + (Y.type === X.type ? 1 : 0);
      if (!best || sc > best.sc) best = { Y: Y, ax: c, sc: sc };
    });
    if (!best) { m.roomErrors.push('«' + X.name + '» не убрать: рядом нет комнаты той же ширины. Сдвиньте перегородки или смените назначение'); return; }
    var Y = best.Y, U = { x0: Math.min(X.x0, Y.x0), y0: Math.min(X.y0, Y.y0), x1: Math.max(X.x1, Y.x1), y1: Math.max(X.y1, Y.y1) };
    var g0 = best.ax === 'x' ? Math.min(X.x1, Y.x1) : Math.min(X.y1, Y.y1), g1 = best.ax === 'x' ? Math.max(X.x0, Y.x0) : Math.max(X.y0, Y.y0);
    var gone = {}, nw = [];
    m.walls.forEach(function (w) {
      if (w.ext) { nw.push(w); return; }
      var ax = best.ax, th0 = w[ax + '0'], th1 = w[ax + '1'];
      if (th0 < g0 - 0.02 || th1 > g1 + 0.02) { nw.push(w); return; }
      var al = ax === 'x' ? 'y' : 'x', lo = U[al + '0'], hi = U[al + '1'];
      if (w[al + '1'] <= lo + 0.02 || w[al + '0'] >= hi - 0.02) { nw.push(w); return; }
      gone[w.id] = { lo: lo, hi: hi, al: al };
      if (w[al + '0'] < lo - 0.05) { var a = cp(w); a.id = w.id + 'a'; a[al + '1'] = lo; nw.push(a); gone[w.id].a = a.id; }
      if (w[al + '1'] > hi + 0.05) { var b = cp(w); b.id = w.id + 'b'; b[al + '0'] = hi; nw.push(b); gone[w.id].b = b.id; }
    });
    m.walls = nw;
    var yDoor = m.openings.some(function (o) { return o.kind === 'door' && o.link.indexOf(Y.id) >= 0 && o.link.indexOf(X.id) < 0; });
    m.openings = m.openings.filter(function (o) {
      var gw = gone[o.wall];
      if (gw) { if (o.at < gw.lo && gw.a) o.wall = gw.a; else if (o.at > gw.hi && gw.b) o.wall = gw.b; else return false; }
      if (o.kind === 'door' && o.link.indexOf(X.id) >= 0 && yDoor) return false;
      o.link = o.link.map(function (l) { return l === X.id ? Y.id : l; });
      return true;
    });
    m.furniture = m.furniture.filter(function (f) { return f.room !== X.id; });
    Y.x0 = r2(U.x0); Y.y0 = r2(U.y0); Y.x1 = r2(U.x1); Y.y1 = r2(U.y1); Y.area = r2((Y.x1 - Y.x0) * (Y.y1 - Y.y0));
    m.rooms = m.rooms.filter(function (r) { return r !== X; });
    m.merged = (m.merged || []).concat([{ from: X.name, into: Y.name }]);
  }
  function swap(m, a, b) {
    var A = m.rooms.filter(function (r) { return r.id === a; })[0], B = m.rooms.filter(function (r) { return r.id === b; })[0];
    if (!A || !B || FIXED[A.type] || FIXED[B.type]) return;
    ['id', 'type', 'name'].forEach(function (k) { var t = A[k]; A[k] = B[k]; B[k] = t; });
    m.openings.forEach(function (o) { o.link = o.link.map(function (l) { return l === a ? b : l === b ? a : l; }); });
    m.furniture = m.furniture.filter(function (f) { return f.room !== a && f.room !== b; });
    refurnish(m, [a, b]);
  }
  function retype(m, id, type) {
    var R = m.rooms.filter(function (r) { return r.id === id; })[0]; if (!R || FIXED[R.type] || !TYPES[type]) return;
    R.type = type;
    if (type === 'bed') { var n = m.rooms.filter(function (r) { return r.type === 'bed' || r.type === 'master'; }).length; R.name = 'Спальня ' + n; } else R.name = TYPES[type];
    m.furniture = m.furniture.filter(function (f) { return f.room !== id; }); refurnish(m, [id]);
  }
  var sumA = function (rs) { return rs.reduce(function (s, r) { return s + r.area; }, 0); };
  G.applyEdits = function (m, ed) {
    var ext = {}, intl = {}, has = false;
    Object.keys((ed && ed.walls) || {}).forEach(function (id) { var w = m.walls.filter(function (x) { return x.id === id; })[0]; if (w && w.ext) { ext[id] = ed.walls[id]; has = true; } else intl[id] = ed.walls[id]; });
    var rl = (ed && ed.rooms) || [];
    var out = ap(m, has ? Object.assign({}, ed, { walls: intl }) : ed);
    if (!has && !rl.length) return out;
    out = deep(out);
    var before = sumA(out.rooms), shift = Object.assign({}, out.wallShift || {});
    Object.keys(ext).forEach(function (id) { shift[id] = moveExt(out, id, ext[id]); }); if (Object.keys(ext).length && G._clampF) G._clampF(out);
    rl.forEach(function (e) { if (e.op === 'merge') merge(out, e.id); else if (e.op === 'swap') swap(out, e.a, e.b); else if (e.op === 'type') retype(out, e.id, e.type); });
    out.rooms.forEach(function (r) { r.area = r2((r.x1 - r.x0) * (r.y1 - r.y0)); });
    if (has) {
      out.furniture.forEach(function (f) { var r = out.rooms.filter(function (x) { return x.id === f.room; })[0]; if (!r) return; ['x', 'y'].forEach(function (a) { var w = f[a + '1'] - f[a + '0'], lo = r[a + '0'] + 0.02, hi = r[a + '1'] - 0.02; if (w > hi - lo) return; var s = f[a + '0'] < lo ? lo - f[a + '0'] : f[a + '1'] > hi ? hi - f[a + '1'] : 0; if (s) { f[a + '0'] = r2(f[a + '0'] + s); f[a + '1'] = r2(f[a + '1'] + s); } }); });
      out.openings.forEach(function (o) { var sp = G.spanOf(out, o); if (!sp) return; var lo = sp[0] + o.w / 2 + 0.1, hi = sp[1] - o.w / 2 - 0.1; if (o.at >= lo && o.at <= hi) return; var na = lo > hi ? (sp[0] + sp[1]) / 2 : cl(o.at, lo, hi); if (o.hinge != null) o.hinge = r2(o.hinge + na - o.at); o.at = r2(na); });
    }
    var xs = out.outline.map(function (p) { return p[0]; }), ys = out.outline.map(function (p) { return p[1]; });
    out.W = r2(Math.max.apply(null, xs)); out.D = r2(Math.max.apply(null, ys)); out.bbox = [Math.min.apply(null, xs), Math.min.apply(null, ys), out.W, out.D];
    if (out.fctx) out.fctx = Object.assign({}, out.fctx, { W: out.W, D: out.D });
    out.areas.total = r2(out.areas.total + sumA(out.rooms) - before);
    out.areas.living = r2(out.rooms.filter(function (r) { return LIVE[r.type]; }).reduce(function (s, r) { return s + r.area; }, 0));
    if (G.polyArea) out.areas.footprint = r2(Math.abs(G.polyArea(out.outline)));
    rekey(out); out.wallShift = shift; out.edited = true;
    return out;
  };
  G.ROOM_TYPES = TYPES; G.FIXED_ROOMS = FIXED;
})();

/* v5: зеркальное отражение — флаг модели, координаты не меняются (правки остаются в исходной системе) */
(function () {
  var G = window.OTGen; if (!G || G._v5) return; G._v5 = 1;
  var gen = G.generate;
  G.generate = function (q, g, v) { var m = gen(q, g, v); m.mirror = { x: !!(g && g.mirX), y: !!(g && g.mirY) }; m.rot = (((g && g.rot) || 0) % 360 + 360) % 360; return m; };
  G.mirrored = function (m) {
    var mx = m.mirror && m.mirror.x, my = m.mirror && m.mirror.y; if (!mx && !my) return m;
    var ol = m.outline || [[0, 0], [m.W, 0], [m.W, m.D], [0, m.D]], Sx = Math.min.apply(null, ol.map(function (p) { return p[0]; })) + Math.max.apply(null, ol.map(function (p) { return p[0]; })), Sy = Math.min.apply(null, ol.map(function (p) { return p[1]; })) + Math.max.apply(null, ol.map(function (p) { return p[1]; }));
    var rc = function (o) { o = Object.assign({}, o); if (mx && o.x0 != null) { var a = Sx - o.x1, b = Sx - o.x0; o.x0 = a; o.x1 = b; } if (my && o.y0 != null) { var c = Sy - o.y1, d = Sy - o.y0; o.y0 = c; o.y1 = d; } return o; };
    var wa = {}; m.walls.forEach(function (w) { wa[w.id] = w.axis; });
    var out = Object.assign({}, m, { rooms: m.rooms.map(rc), walls: m.walls.map(rc), furniture: m.furniture.map(function (f) { var o = rc(f); if (mx && o.dir) o.dir = -o.dir; return o; }),
      outline: ol.map(function (p) { return [mx ? Sx - p[0] : p[0], my ? Sy - p[1] : p[1]]; }),
      openings: m.openings.map(function (o) { o = Object.assign({}, o); var ax = wa[o.wall]; if ((ax === 'x' && mx) || (ax === 'y' && my)) { var S = ax === 'x' ? Sx : Sy; o.at = S - o.at; if (o.hinge != null) o.hinge = S - o.hinge; } if ((ax === 'y' && mx) || (ax === 'x' && my)) o.inDir = -o.inDir; return o; }),
      terrace: m.terrace ? (function () { var t = rc(m.terrace); if (mx && t.side === 'east') t.side = 'west'; if (my && t.side === 'north') t.side = 'south'; return t; })() : null,
      porch: m.porch ? rc(m.porch) : null, roof: Object.assign({}, m.roof, { vols: (m.roof.vols || []).map(rc) }), mirror: { x: false, y: false }, mirroredFrom: { x: !!mx, y: !!my } });
    return out;
  };
})();

(function () {
  var G = window.OTGen; if (!G || G._ter) return; G._ter = 1;
  var g0 = G.generate; G.generate = function (q, g, v) { var m = g0(q, g, v); if (m.terrace) m.terrace.roof = (g && g.terRoof) || 'annex'; return m; };
  G.terRoofPlan = function (m, vols) {
    var tr = m.terrace, R = m.roof; if (!tr || !tr.covered) return null;
    vols = vols || R.vols || [{ x0: 0, y0: 0, x1: m.W, y1: m.D, axis: R.axis, ends: ['free', 'free'] }];
    var best = null;
    vols.forEach(function (v) { [['x', 0, -1], ['x', 1, 1], ['y', 0, -1], ['y', 1, 1]].forEach(function (f) {
      var a = f[0], o = a === 'x' ? 'y' : 'x', fc = v[a + f[1]], tf = f[2] < 0 ? tr[a + '1'] : tr[a + '0']; if (Math.abs(fc - tf) > 0.15) return;
      var ov = Math.min(v[o + '1'], tr[o + '1']) - Math.max(v[o + '0'], tr[o + '0']); if (ov < 0.5) return;
      if (!best || ov > best.ov) best = { v: v, a: a, s: f[1], sg: f[2], ov: ov, fc: fc, outer: f[2] < 0 ? tr[a + '0'] : tr[a + '1'], u0: tr[o + '0'], u1: tr[o + '1'] };
    }); });
    var want = tr.roof || 'annex', slope = want === 'slope'; if (slope) want = 'main'; var P = { want: want, slope: slope, mode: 'annex', face: best, ok: true, kind: null, text: '' };
    if (!best) { P.ok = want !== 'main'; P.reason = 'терраса не примыкает к стене дома'; return P; }
    var v = best.v, along = v.axis === 'x', tn = Math.tan(R.pitch * Math.PI / 180), th = 0.25, dist = Math.abs(best.outer - best.fc) - 0.2;
    if (R.type === 'flat') P.kind = 'flat';
    else if (R.type === 'shed') P.kind = 'shed';
    else if ((best.a === 'y') === along) P.kind = 'eave';
    else P.kind = v.ends && v.ends[best.s] === 'joined' ? 'joined' : 'end';
    if (slope && R.type === 'hip' && P.kind === 'end') P.kind = 'eave';
    if (want !== 'main') return P;
    if (P.kind === 'flat') { P.mode = 'main'; P.text = 'Терраса под общей плоской кровлей, на одном уровне с домом'; return P; }
    if (P.kind === 'shed') { P.ok = false; P.reason = 'у односкатной кровли продолжение ската над террасой пока не строится'; return P; }
    if (P.kind === 'joined') { P.ok = false; P.reason = 'с этой стороны к дому примыкает другое крыло'; return P; }
    if (tr.corner) { P.ok = false; P.reason = 'в углу Г-образного дома общий скат упрётся во второе крыло'; return P; }
    if (P.kind === 'end') { P.mode = 'main'; P.text = 'Терраса под общей кровлей: кровля продлена с торца, фронтон над террасой'; return P; }
    var e = R.eave, ov = R.ov, k = tn, clear = e - dist * tn - th, dB = ov, need = 2.3 + th, kmin = 0.02;
    if (clear < 2.2) {
      P.broken = true; var eL = e - ov * tn;
      if (dist > ov) k = (eL - need) / (dist - ov);
      if (dist <= ov + 0.05 || k < kmin) {
        dB = Math.max(0, Math.min(ov, (e - need - kmin * dist) / (tn - kmin)));
        if (dist - dB < 0.05 || e - dB * tn - need < kmin * (dist - dB) - 1e-6) { P.ok = false; P.reason = 'стена слишком низкая для навеса такой глубины: у края осталось бы ' + (Math.round((e - dist * kmin - th) * 100) / 100).toString().replace('.', ',') + ' м'; return P; }
        k = (e - dB * tn - need) / (dist - dB);
      }
      clear = 2.3;
    }
    P.dB = Math.round(dB * 100) / 100;
    P.mode = 'main'; P.k = Math.min(k, tn); P.clear = Math.round(clear * 100) / 100;
    P.text = 'Терраса под общей кровлей: скат продолжается над террасой' + (P.broken ? ' с переломом' + (P.dB < ov - 0.02 ? ' в ' + String(P.dB).replace('.', ',') + ' м от стены' : ' у края свеса') + ', уклон ' + Math.max(1, Math.round(Math.atan(P.k) * 180 / Math.PI)) + '°' : '') + ', у края ' + String(P.clear).replace('.', ',') + ' м';
    return P;
  };
})();

/* v6: новая мебель из набора, глубина мебели */
(function () {
  var G = window.OTGen; if (!G || G._v6) return; G._v6 = 1;
  var r2 = function (v) { return Math.round(v * 100) / 100; }, ap = G.applyEdits;
  var KIT = { wardrobe: [1.6, 0.6], shelf: [1.2, 0.35], desk: [1.2, 0.6], chair: [0.45, 0.45], night: [0.45, 0.4], ctable: [1.0, 0.6], sofa: [2.0, 0.9], bed: [2.0, 1.6], table: [1.6, 0.9], tall: [0.6, 0.6] };
  G.FURN_KIT = KIT;
  G.applyEdits = function (m, ed) {
    var nw = (ed && ed.furnNew) || [], fe = (ed && ed.furn) || {}, gd = Object.keys(fe).some(function (k) { return fe[k] && fe[k].gd; });
    var out = ap(m, ed); if (!nw.length && !gd) return out;
    out = Object.assign({}, out, { furniture: out.furniture.map(function (f) { return Object.assign({}, f); }) });
    nw.forEach(function (a) {
      var r = out.rooms.filter(function (x) { return x.id === a.room; })[0], sz = KIT[a.kind]; if (!r || !sz) return;
      var cx = (r.x0 + r.x1) / 2, cy = (r.y0 + r.y1) / 2, lw = Math.min(sz[0], r.x1 - r.x0 - 0.1), dp = Math.min(sz[1], r.y1 - r.y0 - 0.1);
      var n = { kind: a.kind, room: a.room, x0: r2(cx - lw / 2), x1: r2(cx + lw / 2), y0: r2(cy - dp / 2), y1: r2(cy + dp / 2), key: 'new:' + a.id, added: true };
      if (a.kind === 'bed') { n.x0 = r2(cx - 1.0); n.x1 = r2(cx + 1.0); n.y0 = r2(cy - 0.8); n.y1 = r2(cy + 0.8); n.dir = 1; }
      if (a.kind === 'sofa') n.back = 'y1';
      out.furniture.push(n);
    });
    out.furniture = out.furniture.filter(function (f) {
      if (f.key.indexOf('new:') !== 0) return true; var e = fe[f.key]; if (!e) return true; if (e.del) return false;
      if (e.g0 || e.g1) { var la = (f.x1 - f.x0) >= (f.y1 - f.y0) ? 'x' : 'y'; f[la + '0'] = r2(f[la + '0'] - (e.g0 || 0)); f[la + '1'] = r2(f[la + '1'] + (e.g1 || 0)); if (f[la + '1'] - f[la + '0'] < 0.3) f[la + '1'] = r2(f[la + '0'] + 0.3); }
      if (e.dx || e.dy) { f.x0 = r2(f.x0 + (e.dx || 0)); f.x1 = r2(f.x1 + (e.dx || 0)); f.y0 = r2(f.y0 + (e.dy || 0)); f.y1 = r2(f.y1 + (e.dy || 0)); }
      if (e.ang != null) f.ang = ((e.ang % 360) + 360) % 360; return true;
    });
    out.furniture.forEach(function (f) {
      var e = fe[f.key]; if (!e || !e.gd) return; var sa = (f.x1 - f.x0) >= (f.y1 - f.y0) ? 'y' : 'x', c = (f[sa + '0'] + f[sa + '1']) / 2, h = Math.max(0.15, (f[sa + '1'] - f[sa + '0']) / 2 + e.gd / 2);
      f[sa + '0'] = r2(c - h); f[sa + '1'] = r2(c + h); f.edited = true;
    });
    if (G._clampF) G._clampF(out); out.edited = true; return out;
  };
})();
