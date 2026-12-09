/* ================= Редактор плана: правки руками прямо на плане (окна, двери, перегородки, наружные стены, мебель, комнаты, терраса, север) =================
   planEditor({ canvas, insp, snap(), prev(), commit(snap, label, gkey), onModel(m, dragging) }) → { draw(), clear(), key(e) }
   Правки пишутся в snap.ed и применяются движком OTGen.applyEdits; 3D обновляет вызывающий код через onModel. */
var FKN = { bed: 'Кровать', sofa: 'Диван', kitchen: 'Кухня', tall: 'Шкаф-колонна', table: 'Обеденный стол', ctable: 'Журнальный стол', desk: 'Рабочий стол', chair: 'Стул', wardrobe: 'Шкаф', rail: 'Гардеробная система', shelf: 'Стеллаж', night: 'Тумба', shower: 'Душ', wc: 'Унитаз', sink: 'Раковина', washer: 'Стиральная машина', boiler: 'Котёл', tank: 'Бойлер', panel: 'Электрощит' };
var FKIT = ['wardrobe', 'shelf', 'desk', 'chair', 'night', 'ctable', 'sofa', 'bed', 'table'];
var OPN = { win: 'Окно', terrace: 'Дверь на террасу', door: 'Дверь', extdoor: 'Входная дверь' };
var WETK = { wc: 1, sink: 1, shower: 1, washer: 1, kitchen: 1, boiler: 1, tank: 1 };

function planEditor(o) {
  var G = window.OTGen, r2 = function (v) { return Math.round(v * 100) / 100; }, sn20 = function (v) { return Math.round(v * 20) / 20; };
  var st = { sel: null, rtab: 'furn', drag: null, dragEd: null, dragGeom: null, dragAt: null, dragNorth: null, m: null, shown: '', raf: 0 };
  var HANDLES = '[data-op],[data-wall],[data-iwall],[data-furn],[data-frot],[data-north],[data-ter],[data-fsz]';
  var cv = o.canvas, insp = o.insp;

  function cur() { return o.snap(); }
  function edOf(c) { var e = clone(c.ed || {}); e.ops = e.ops || {}; e.add = e.add || []; e.walls = e.walls || {}; e.furn = e.furn || {}; return e; }
  function model() {
    var c = cur(), cg = st.dragGeom ? Object.assign({}, c, { geom: Object.assign({}, c.geom, st.dragGeom) }) : c, m;
    if (st.dragEd) {
      var e0 = c.ed || {}, fm = {};
      Object.keys(st.dragEd.furn || {}).forEach(function (k) { fm[k] = Object.assign({}, (e0.furn || {})[k] || {}, st.dragEd.furn[k]); });
      m = modelOf(Object.assign({}, cg, { ed: Object.assign({}, e0, { walls: Object.assign({}, e0.walls || {}, st.dragEd.walls || {}), furn: Object.assign({}, e0.furn || {}, fm) }) }));
    } else m = modelOf(cg);
    if (st.dragAt) m = Object.assign({}, m, { openings: m.openings.map(function (q) { return q.key === st.dragAt.key ? Object.assign({}, q, { at: st.dragAt.at, hinge: q.hinge != null ? q.hinge + (st.dragAt.at - q.at) : q.hinge }) : q; }) });
    return m;
  }
  function north() { var c = cur(); return st.dragNorth != null ? st.dragNorth : ((c.geom && c.geom.north) || 0); }

  /* ---------- отрисовка ---------- */
  function draw() {
    var m = model(); st.m = m;
    var s = st.sel, svg = window.OTPlan2D.svg(m, { north: north(), prev: st.drag ? null : o.prev(), sel: s && s.key, selW: s && s.iwall, selF: s && s.furn, selR: s && s.room, interactive: true });
    if (svg !== st.shown) {
      cv.innerHTML = svg; st.shown = svg;
      var el = cv.querySelector('svg'); if (el) { el.style.width = '100%'; el.style.height = '100%'; el.setAttribute('preserveAspectRatio', 'xMidYMid meet'); }
    }
    if (!st.drag) paintInsp(m);
    o.onModel(m, !!st.drag);
  }
  function soon() { if (st.raf) return; st.raf = requestAnimationFrame(function () { st.raf = 0; draw(); }); }

  /* ---------- координаты ---------- */
  function pt(e, gm) {
    var svg = cv.querySelector('svg'); if (!svg) return null; var g = gm ? (svg.querySelector('[data-mg]') || svg) : svg, ctm = g.getScreenCTM(); if (!ctm) return null;
    var p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; var r = p.matrixTransform(ctm.inverse()); return [r.x, r.y];
  }

  /* ---------- история ---------- */
  function editEd(fn, label, gkey) { var c = clone(cur()); c.ed = edOf(c); fn(c.ed); o.commit(c, label, gkey); }
  function editOp(key, patch, label) {
    var m = st.m, q = m.openings.filter(function (x) { return x.key === key; })[0]; if (!q) return;
    var c = clone(cur()); c.ed = edOf(c); var sp = G.spanOf(m, q) || [0, 0];
    if (q.added) {
      var a = c.ed.add.filter(function (x) { return x.id === key; })[0]; if (!a) return;
      if (patch.del) c.ed.add = c.ed.add.filter(function (x) { return x.id !== key; });
      else { if (patch.at != null) a.rel = r2(patch.at - sp[0]); ['w', 'sill', 'head'].forEach(function (k) { if (patch[k] != null) a[k] = patch[k]; }); }
    } else {
      var e = Object.assign({}, c.ed.ops[key] || {}); if (patch.del) e.del = true; if (patch.at != null) e.rel = r2(patch.at - sp[0]);
      ['w', 'sill', 'head'].forEach(function (k) { if (patch[k] != null) e[k] = patch[k]; }); c.ed.ops[key] = e;
    }
    if (patch.del) st.sel = null;
    o.commit(c, label, patch.del ? null : 'op-' + key);
  }
  function sideOf(w, r) { var ax = w.axis === 'x'; return ax ? ((r.y0 + r.y1) / 2 > (w.y0 + w.y1) / 2 ? 1 : -1) : ((r.x0 + r.x1) / 2 > (w.x0 + w.x1) / 2 ? 1 : -1); }
  function addOpening(kind) {
    var s = st.sel, m = st.m; if (!s || !s.wall || !s.room) return;
    var w = m.walls.filter(function (x) { return x.id === s.wall; })[0], r = m.rooms.filter(function (x) { return x.id === s.room; })[0]; if (!w || !r) return;
    var c = clone(cur()); c.ed = edOf(c); var g = Object.assign({}, GDEF, c.geom), id = 'add' + Date.now().toString(36), sp = G.spanOf(m, { wall: s.wall, link: [s.room, 'out'] }) || [0, 0];
    if (kind === 'win') c.ed.add.push({ id: id, wall: s.wall, room: s.room, rel: r2(s.at - sp[0]), w: 1.2, sill: g.sill, head: r2(g.sill + g.winH) });
    else c.ed.add.push({ id: id, kind: 'extdoor', wall: s.wall, room: s.room, rel: r2(s.at - sp[0]), w: 0.9, sill: 0, head: 2.1, inDir: -sideOf(w, r) });
    st.sel = { key: id };
    o.commit(c, (kind === 'win' ? 'Добавлено окно: ' : 'Добавлена дверь на улицу: ') + r.name.toLowerCase());
  }
  function doorPair(m, s) {
    var S = G.wallSides && G.wallSides(m, s.iwall); if (!S || s.at == null) return null;
    var hit = function (r) { return r[S.al + '0'] + 0.5 < s.at && r[S.al + '1'] - 0.5 > s.at; }, lo = S.low.filter(hit)[0], hi = S.high.filter(hit)[0];
    return lo && hi ? { lo: lo, hi: hi } : null;
  }
  function addDoor() {
    var s = st.sel, m = st.m, pr = doorPair(m, s); if (!pr) return;
    var w = m.walls.filter(function (x) { return x.id === s.iwall; })[0], hall = { corr: 1, entry: 1, lk: 1 };
    var into = hall[pr.lo.type] && !hall[pr.hi.type] ? pr.hi : hall[pr.hi.type] && !hall[pr.lo.type] ? pr.lo : (pr.lo.area <= pr.hi.area ? pr.lo : pr.hi), other = into === pr.lo ? pr.hi : pr.lo;
    var c = clone(cur()); c.ed = edOf(c); var id = 'add' + Date.now().toString(36), sp = G.spanOf(m, { wall: s.iwall, link: [into.id] }) || [0, 0];
    c.ed.add.push({ id: id, kind: 'door', wall: s.iwall, room: into.id, room2: other.id, rel: r2(s.at - sp[0]), w: 0.8, sill: 0, head: 2.1, inDir: sideOf(w, into) });
    st.sel = { key: id };
    o.commit(c, 'Добавлена дверь: ' + other.name.toLowerCase() + ' → ' + into.name.toLowerCase());
  }

  /* ---------- указатель ---------- */
  function cap(e) { try { cv.setPointerCapture(e.pointerId); } catch (er) {} e.preventDefault(); }
  function down(e) {
    var m = st.m, t = e.target; if (!m || !t.closest) return;
    var p = pt(e, true); if (!p) return;
    var ed0 = cur().ed || {}, g = t.closest('[data-op]'), wl = t.closest('[data-wall]'), iw = t.closest('[data-iwall]'), fu = t.closest('[data-furn]'), fr = t.closest('[data-frot]'), nz = t.closest('[data-north]'), tz = t.closest('[data-ter]'), fz = t.closest('[data-fsz]');
    if (nz) { st.drag = { type: 'north', c: [+nz.getAttribute('data-cx'), +nz.getAttribute('data-cy')], moved: false }; cap(e); return; }
    if (fr) { var k1 = fr.getAttribute('data-frot'), f1 = m.furniture.filter(function (x) { return x.key === k1; })[0]; if (!f1) return; st.drag = { type: 'frot', key: k1, c: [(f1.x0 + f1.x1) / 2, (f1.y0 + f1.y1) / 2], moved: false }; cap(e); return; }
    if (tz && m.terrace) { st.drag = { type: 'ter', edge: tz.getAttribute('data-ter'), tr: Object.assign({}, m.terrace), off0: (cur().geom && cur().geom.terOff) || 0, moved: false }; cap(e); return; }
    if (fz) {
      var k2 = fz.getAttribute('data-fsz'), f2 = m.furniture.filter(function (x) { return x.key === k2; })[0], fe2 = (ed0.furn || {})[k2] || {}; if (!f2) return;
      var lx = (f2.x1 - f2.x0) >= (f2.y1 - f2.y0), a = (f2.ang || 0) * Math.PI / 180, u = lx ? [Math.cos(a), Math.sin(a)] : [-Math.sin(a), Math.cos(a)];
      st.drag = { type: 'fsz', key: k2, end: fz.getAttribute('data-end'), start: p, u: u, g00: fe2.g0 || 0, g10: fe2.g1 || 0, moved: false }; st.sel = { furn: k2 }; cap(e); return;
    }
    if (!g && iw) {
      var id = iw.getAttribute('data-iwall'), w = m.walls.filter(function (x) { return x.id === id; })[0]; if (!w) return;
      var mv = w.axis === 'x' ? 1 : 0; st.drag = { type: 'wall', id: id, mv: mv, start: p[mv], d0: (ed0.walls || {})[id] || 0, moved: false };
      st.sel = { iwall: id, at: r2(p[1 - mv]) }; cap(e); draw(); return;
    }
    if (!g && fu) {
      var k3 = fu.getAttribute('data-furn'), fe3 = (ed0.furn || {})[k3] || {}, f3 = m.furniture.filter(function (x) { return x.key === k3; })[0], grp = [];
      if (f3 && f3.kind === 'table') m.furniture.forEach(function (x) {
        if (x.kind !== 'chair' || x.room !== f3.room) return; var cx = (x.x0 + x.x1) / 2, cy = (x.y0 + x.y1) / 2;
        if (cx > f3.x0 - 0.75 && cx < f3.x1 + 0.75 && cy > f3.y0 - 0.75 && cy < f3.y1 + 0.75) { var ce = (ed0.furn || {})[x.key] || {}; grp.push({ key: x.key, d0: [ce.dx || 0, ce.dy || 0] }); }
      });
      st.drag = { type: 'furn', key: k3, start: p, d0: [fe3.dx || 0, fe3.dy || 0], grp: grp, moved: false }; st.sel = { furn: k3 }; cap(e); draw(); return;
    }
    if (g) {
      var k4 = g.getAttribute('data-op'), q = m.openings.filter(function (x) { return x.key === k4; })[0]; if (!q) return;
      var w4 = m.walls.filter(function (x) { return x.id === q.wall; })[0]; if (!w4) return;
      st.drag = { type: 'op', key: k4, ax: w4.axis, start: w4.axis === 'x' ? p[0] : p[1], at0: q.at, moved: false }; st.sel = { key: k4 }; cap(e); draw(); return;
    }
    var rm = !wl && t.closest('[data-room]'); if (rm) { st.sel = { room: rm.getAttribute('data-room') }; draw(); return; }
    if (wl) {
      var wid = wl.getAttribute('data-wall'), ww = m.walls.filter(function (x) { return x.id === wid; })[0]; if (!ww) return;
      var at = ww.axis === 'x' ? p[0] : p[1], room = G.roomAt(m, wid, at); st.sel = { wall: wid, at: r2(at), room: room ? room.id : null, roomName: room ? room.name : null }; draw(); return;
    }
    if (st.sel) { st.sel = null; draw(); }
  }
  function move(e) {
    var d = st.drag; if (!d) return;
    if (d.type === 'north') { var sp = pt(e, false); if (!sp) return; var an = Math.atan2(sp[0] - d.c[0], -(sp[1] - d.c[1])) * 180 / Math.PI; an = ((Math.round(an / 15) * 15) % 360 + 360) % 360; d.moved = true; d.val = an; st.dragNorth = an; soon(); return; }
    var p = pt(e, true); if (!p) return;
    if (d.type === 'frot') { var a = Math.atan2(p[1] - d.c[1], p[0] - d.c[0]) * 180 / Math.PI - 90; a = ((Math.round(a / 15) * 15) % 360 + 360) % 360; d.moved = true; d.val = a; var fr = {}; fr[d.key] = { ang: a }; st.dragEd = { furn: fr }; soon(); return; }
    if (d.type === 'ter') {
      var tr = d.tr, E = tr.side === 'east' || tr.side === 'west', Gm = {}, a0 = E ? tr.y0 : tr.x0, a1 = E ? tr.y1 : tr.x1;
      if (d.edge === 'out') Gm.terD = sn20(E ? Math.abs(p[0] - (tr.side === 'east' ? tr.x0 : tr.x1)) : Math.abs(p[1] - (tr.side === 'south' ? tr.y0 : tr.y1)));
      else { if (d.edge === 'a0') a0 = sn20(E ? p[1] : p[0]); else a1 = sn20(E ? p[1] : p[0]); if (a1 - a0 < 2) { if (d.edge === 'a0') a0 = a1 - 2; else a1 = a0 + 2; } Gm.terW = r2(a1 - a0); if (!tr.corner) Gm.terOff = r2(d.off0 + (a0 + a1) / 2 - ((E ? tr.y0 + tr.y1 : tr.x0 + tr.x1) / 2)); }
      d.moved = true; d.val = Gm; st.dragGeom = Gm; soon(); return;
    }
    if (d.type === 'fsz') { var dl = (p[0] - d.start[0]) * d.u[0] + (p[1] - d.start[1]) * d.u[1]; d.moved = true; d.val = d.end === 'a' ? { g0: sn20(d.g00 - dl), g1: d.g10 } : { g0: d.g00, g1: sn20(d.g10 + dl) }; var fz = {}; fz[d.key] = d.val; st.dragEd = { furn: fz }; soon(); return; }
    if (d.type === 'wall') { var dw = p[d.mv] - d.start; if (!d.moved && Math.abs(dw) < 0.04) return; d.moved = true; d.val = r2(sn20(d.d0 + dw)); var wm = {}; wm[d.id] = d.val; st.dragEd = { walls: wm }; soon(); return; }
    if (d.type === 'furn') {
      var dx = p[0] - d.start[0], dy = p[1] - d.start[1]; if (!d.moved && Math.hypot(dx, dy) < 0.04) return; d.moved = true;
      d.val = [r2(sn20(d.d0[0] + dx)), r2(sn20(d.d0[1] + dy))]; var fm = {}; fm[d.key] = { dx: d.val[0], dy: d.val[1] };
      d.grp.forEach(function (gq) { fm[gq.key] = { dx: r2(gq.d0[0] + d.val[0] - d.d0[0]), dy: r2(gq.d0[1] + d.val[1] - d.d0[1]) }; });
      st.dragEd = { furn: fm }; soon(); return;
    }
    if (d.type === 'op') { var dt = (d.ax === 'x' ? p[0] : p[1]) - d.start; if (!d.moved && Math.abs(dt) < 0.04) return; d.moved = true; d.at = sn20(d.at0 + dt); st.dragAt = { key: d.key, at: d.at }; soon(); }
  }
  function up() {
    var d = st.drag; st.drag = null; if (!d) return;
    st.dragEd = null; st.dragGeom = null; st.dragAt = null; st.dragNorth = null;
    if (!d.moved) { draw(); return; }
    if (d.type === 'north') { var c0 = clone(cur()); c0.geom = Object.assign({}, c0.geom, { north: d.val }); o.commit(c0, 'Север ' + d.val + '°', 'north'); return; }
    if (d.type === 'frot') { editEd(function (x) { x.furn[d.key] = Object.assign({}, x.furn[d.key] || {}, { ang: d.val }); }, 'Мебель повёрнута на ' + d.val + '°'); return; }
    if (d.type === 'ter') { var c1 = clone(cur()); c1.geom = Object.assign({}, c1.geom, d.val); o.commit(c1, 'Терраса изменена на плане'); return; }
    if (d.type === 'fsz') { editEd(function (x) { x.furn[d.key] = Object.assign({}, x.furn[d.key] || {}, { g0: d.val.g0, g1: d.val.g1 }); }, 'Размер мебели изменён'); return; }
    if (d.type === 'wall') { editEd(function (x) { x.walls[d.id] = d.val; }, 'Перегородка сдвинута'); return; }
    if (d.type === 'furn') {
      editEd(function (x) {
        x.furn[d.key] = Object.assign({}, x.furn[d.key] || {}, { dx: d.val[0], dy: d.val[1] });
        d.grp.forEach(function (gq) { x.furn[gq.key] = Object.assign({}, x.furn[gq.key] || {}, { dx: r2(gq.d0[0] + d.val[0] - d.d0[0]), dy: r2(gq.d0[1] + d.val[1] - d.d0[1]) }); });
      }, d.grp.length ? 'Стол со стульями передвинут' : 'Мебель передвинута'); return;
    }
    if (d.type === 'op') editOp(d.key, { at: d.at }, 'Проём сдвинут');
  }
  cv.addEventListener('pointerdown', down);
  cv.addEventListener('pointermove', move);
  cv.addEventListener('pointerup', up);
  cv.addEventListener('pointercancel', up);
  cv.addEventListener('touchstart', function (e) { var t = e.target; if (t && t.closest && t.closest(HANDLES) && e.cancelable) e.preventDefault(); }, { passive: false });
  cv.addEventListener('touchmove', function (e) { if (st.drag && e.cancelable) e.preventDefault(); }, { passive: false });

  /* ---------- панель выбранного ---------- */
  var ACTS = {};
  function stp(label, val, dec, inc) {
    var i = Object.keys(ACTS).length; ACTS['d' + i] = dec; ACTS['i' + i] = inc;
    return '<div class="stp"><span>' + label + '</span><button type="button" class="stp-b" data-a="d' + i + '" aria-label="' + label + ': меньше">' + ico('minus', 18) + '</button><output>' + val + '</output><button type="button" class="stp-b" data-a="i' + i + '" aria-label="' + label + ': больше">' + ico('plus', 18) + '</button></div>';
  }
  function btn(label, fn, cls, ic) { var k = 'b' + Object.keys(ACTS).length; ACTS[k] = fn; return '<button type="button" class="btn ' + (cls || 'gh') + ' sm" data-a="' + k + '">' + (ic ? ico(ic, 18) : '') + label + '</button>'; }
  function chipA(label, fn) { var k = 'c' + Object.keys(ACTS).length; ACTS[k] = fn; return '<button type="button" class="chip" data-a="' + k + '">' + esc(label) + '</button>'; }
  function head(ic, title, meta) { return '<div class="insp-h"><span class="insp-ic">' + ico(ic, 20) + '</span><div class="insp-t"><b>' + esc(title) + '</b>' + (meta ? '<small>' + esc(meta) + '</small>' : '') + '</div><button type="button" class="insp-x" data-a="x" aria-label="Снять выбор">' + ico('x', 18) + '</button></div>'; }
  function paintInsp(m) {
    ACTS = { x: function () { st.sel = null; draw(); } };
    var s = st.sel, c = cur(), g = Object.assign({}, GDEF, c.geom || {}), rn = function (id) { return (m.rooms.filter(function (r) { return r.id === id; })[0] || {}).name || ''; }, h = '';
    if (s && s.key) {
      var q = m.openings.filter(function (x) { return x.key === s.key; })[0];
      if (q) {
        var w = m.walls.filter(function (x) { return x.id === q.wall; })[0], ax = !w || w.axis === 'x', ed = function (pa, l) { editOp(q.key, pa, l); }, win = q.kind === 'win' || q.kind === 'terrace';
        h += head(win ? 'win' : 'door', (OPN[q.kind] || 'Проём') + (q.added ? ' · новое' : ''), rn(q.link[0]) + ' · ' + fx(q.w, 2) + ' × ' + fx(q.head - q.sill, 2) + ' м');
        h += '<div class="insp-b"><div class="stps">' + stp('Ширина', fx(q.w, 2) + ' м', function () { ed({ w: Math.max(0.4, r2(q.w - 0.1)) }, 'Ширина проёма'); }, function () { ed({ w: r2(q.w + 0.1) }, 'Ширина проёма'); });
        if (win) h += stp('Высота', fx(q.head - q.sill, 2) + ' м', function () { ed({ head: Math.max(q.sill + 0.4, r2(q.head - 0.1)) }, 'Высота окна'); }, function () { ed({ head: Math.min(g.ceil - 0.1, r2(q.head + 0.1)) }, 'Высота окна'); });
        if (q.kind === 'win') h += stp('Подоконник', fx(q.sill, 2) + ' м', function () { if (q.sill >= 0.1) ed({ sill: r2(q.sill - 0.1), head: r2(q.head - 0.1) }, 'Высота подоконника'); }, function () { if (q.head + 0.1 <= g.ceil - 0.1) ed({ sill: r2(q.sill + 0.1), head: r2(q.head + 0.1) }, 'Высота подоконника'); });
        h += '</div><div class="row insp-acts">' + btn(ax ? 'Левее' : 'Выше', function () { ed({ at: r2(q.at - 0.1) }, 'Проём сдвинут'); }, 'gh', ax ? 'al' : 'au') + btn(ax ? 'Правее' : 'Ниже', function () { ed({ at: r2(q.at + 0.1) }, 'Проём сдвинут'); }, 'gh', ax ? 'ar' : 'ad') + btn('Удалить', function () { ed({ del: true }, (OPN[q.kind] || 'Проём') + ' удалён: ' + rn(q.link[0]).toLowerCase()); }, 'danger', 'trash') + '</div>';
        h += '<p class="insp-hint">Тяните проём вдоль стены. Шаг кнопок 10 см.</p></div>';
      }
    } else if (s && s.iwall) {
      var w2 = m.walls.filter(function (x) { return x.id === s.iwall; })[0];
      if (w2) {
        var S = G.wallSides ? G.wallSides(m, s.iwall) : null, sh = (m.wallShift || {})[s.iwall] || 0, ax2 = w2.axis === 'x', set = (c.ed && c.ed.walls || {})[s.iwall];
        var nm = S ? S.low.concat(S.high).map(function (r) { return r.name; }).filter(function (v, i, a) { return a.indexOf(v) === i; }).join(' / ') : '';
        var mv = function (v) { editEd(function (e) { e.walls[s.iwall] = r2((e.walls[s.iwall] || 0) + v); }, w2.ext ? 'Наружная стена сдвинута' : 'Перегородка сдвинута', 'w-' + s.iwall); };
        h += head('wall', w2.ext ? 'Наружная стена' : 'Перегородка', (nm || '') + (sh ? (nm ? ' · ' : '') + 'сдвиг ' + (sh > 0 ? '+' : '−') + Math.round(Math.abs(sh) * 1000) + ' мм' : ''));
        h += '<div class="insp-b"><div class="row insp-acts">' + btn(ax2 ? 'Выше на 10 см' : 'Левее на 10 см', function () { mv(-0.1); }, 'gh', ax2 ? 'au' : 'al') + btn(ax2 ? 'Ниже на 10 см' : 'Правее на 10 см', function () { mv(0.1); }, 'gh', ax2 ? 'ad' : 'ar');
        if (set) h += btn('Вернуть на место', function () { editEd(function (e) { delete e.walls[s.iwall]; }, w2.ext ? 'Наружная стена на месте' : 'Перегородка на месте'); }, 'tx', 'undo');
        if (!w2.ext && doorPair(m, s)) h += btn('Дверь в этом месте', addDoor, 'gh', 'door');
        h += '</div><p class="insp-hint">' + (w2.ext ? 'Меняются контур дома, кровля, отмостка и 3D. Терраса и крыльцо едут вместе со стеной.' : 'Комнаты, двери и мебель подстроятся. Слишком узкой комнату сделать не даст.') + '</p></div>';
      }
    } else if (s && s.furn) {
      var f = m.furniture.filter(function (x) { return x.key === s.furn; })[0];
      if (f) {
        var fe = ((c.ed && c.ed.furn) || {})[s.furn] || {}, nmf = FKN[f.kind] || 'Предмет', lx = (f.x1 - f.x0) >= (f.y1 - f.y0), L = lx ? f.x1 - f.x0 : f.y1 - f.y0, D = lx ? f.y1 - f.y0 : f.x1 - f.x0;
        var fset = function (patch, label, gk) { editEd(function (e) { e.furn[s.furn] = Object.assign({}, e.furn[s.furn] || {}, typeof patch === 'function' ? patch(e.furn[s.furn] || {}) : patch); }, label, gk); };
        h += head('sofa', nmf + (f.added || f.dup ? ' · новый' : ''), rn(f.room) + ' · ' + fx(L, 2) + ' × ' + fx(D, 2) + ' м' + (f.ang ? ' · ' + f.ang + '°' : ''));
        h += '<div class="insp-b">';
        if (f.shape !== 'round' && !WETK[f.kind]) h += '<div class="stps">' + stp('Длина', fx(L, 2) + ' м', function () { if (L > 0.4) fset(function (x) { return { g1: r2((x.g1 || 0) - 0.1) }; }, 'Длина мебели', 'fl-' + s.furn); }, function () { fset(function (x) { return { g1: r2((x.g1 || 0) + 0.1) }; }, 'Длина мебели', 'fl-' + s.furn); }) +
          stp('Глубина', fx(D, 2) + ' м', function () { if (D > 0.35) fset(function (x) { return { gd: r2((x.gd || 0) - 0.1) }; }, 'Глубина мебели', 'fd-' + s.furn); }, function () { fset(function (x) { return { gd: r2((x.gd || 0) + 0.1) }; }, 'Глубина мебели', 'fd-' + s.furn); }) + '</div>';
        h += '<div class="row insp-acts">' + btn('Повернуть на 90°', function () { fset(function (x) { return { ang: ((x.ang || 0) + 90) % 360 }; }, 'Мебель повёрнута'); }, 'gh', 'rot') +
          btn('Копия', function () { var id = Date.now().toString(36); editEd(function (e) { e.furnAdd = (e.furnAdd || []).concat([{ id: id, src: s.furn }]); }, 'Добавлена копия: ' + nmf.toLowerCase()); st.sel = { furn: 'dup:' + id }; draw(); }, 'gh', 'copy') +
          btn('Убрать', function () { st.sel = null; editEd(function (e) { e.furn[s.furn] = Object.assign({}, e.furn[s.furn] || {}, { del: true }); }, 'Убрано: ' + nmf.toLowerCase()); }, 'danger', 'trash');
        if (fe.dx || fe.dy || fe.ang || fe.g0 || fe.g1 || fe.gd) h += btn('Как было', function () { editEd(function (e) { delete e.furn[s.furn]; }, 'Мебель как была'); }, 'tx', 'undo');
        h += '</div><p class="insp-hint">' + (WETK[f.kind] ? 'Мокрая точка: сюда подводим воду и канализацию. ' : '') + (f.kind === 'table' ? 'Стулья едут вместе со столом. ' : '') + 'Тяните предмет. Квадратные ручки меняют длину, круглая поворачивает с шагом 15°.</p></div>';
      }
    } else if (s && s.room) {
      var r = m.rooms.filter(function (x) { return x.id === s.room; })[0];
      if (r) {
        var FX = G.FIXED_ROOMS || { lk: 1, corr: 1, entry: 1 }, TY = G.ROOM_TYPES || {}, fixed = !!FX[r.type];
        var push = function (op, label, nsel) { editEd(function (e) { e.rooms = (e.rooms || []).concat([op]); }, label); if (nsel !== undefined) { st.sel = nsel; draw(); } };
        h += head('room', r.name, fx(r.area, 1) + ' м² · ' + fx(r.x1 - r.x0, 2) + ' × ' + fx(r.y1 - r.y0, 2) + ' м');
        var tabs = fixed ? [['furn', 'Добавить мебель']] : [['furn', 'Добавить мебель'], ['swap', 'Поменять местами'], ['type', 'Назначение']], tb = tabs.some(function (x) { return x[0] === st.rtab; }) ? st.rtab : 'furn';
        h += '<div class="insp-b">' + (tabs.length > 1 ? '<div class="rtabs" role="group" aria-label="Что сделать с комнатой">' + tabs.map(function (x) { var k = 't' + Object.keys(ACTS).length; ACTS[k] = function () { st.rtab = x[0]; paintInsp(st.m); }; return '<button type="button" class="chip" data-a="' + k + '" aria-pressed="' + (tb === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div>' : '<div class="insp-g"><span>Добавить мебель</span></div>');
        if (tb === 'furn') h += '<div class="insp-g"><div class="row">' + FKIT.map(function (k) { return chipA(FKN[k], function () { var id = Date.now().toString(36); editEd(function (e) { e.furnNew = (e.furnNew || []).concat([{ id: id, room: r.id, kind: k }]); }, 'Добавлено: ' + FKN[k].toLowerCase() + ', ' + r.name.toLowerCase()); st.sel = { furn: 'new:' + id }; draw(); }); }).join('') + '</div></div>';
        if (tb === 'swap') h += '<div class="insp-g"><div class="row">' + m.rooms.filter(function (x) { return x.id !== r.id && !FX[x.type]; }).map(function (x) { return chipA(x.name, function () { push({ op: 'swap', a: r.id, b: x.id }, 'Поменяли местами: ' + r.name.toLowerCase() + ' и ' + x.name.toLowerCase(), { room: x.id }); }); }).join('') + '</div></div>';
        if (tb === 'type') h += '<div class="insp-g"><div class="row">' + Object.keys(TY).filter(function (t) { return t !== r.type; }).map(function (t) { return chipA(TY[t], function () { push({ op: 'type', id: r.id, type: t }, r.name + ': теперь ' + TY[t].toLowerCase()); }); }).join('') + '</div></div>';
        if (!fixed) h += '<div class="row insp-acts">' + btn('Убрать комнату', function () { push({ op: 'merge', id: r.id }, 'Убрана комната: ' + r.name.toLowerCase(), null); }, 'danger', 'trash') + '</div>';
        h += '<p class="insp-hint">' + (fixed ? 'Кухню-гостиную, коридор и прихожую не переставляем: они связаны со входом. Размер меняйте перегородками.' : '«Убрать» объединяет комнату с соседней той же ширины. Мебель расставится заново.') + '</p></div>';
      }
    } else if (s && s.wall) {
      h += head('wall', 'Наружная стена', s.roomName || 'здесь нет комнаты');
      h += '<div class="insp-b"><div class="row insp-acts">' + (s.room ? btn('Окно сюда', function () { addOpening('win'); }, '', 'win') + btn('Дверь на улицу', function () { addOpening('door'); }, 'gh', 'door') : '') + '</div>';
      h += '<p class="insp-hint">' + (s.room ? 'Окно ' + fx(1.2, 1) + ' × ' + fx(g.winH, 1) + ' м встанет в точку нажатия. Двигать наружную стену: ручка снаружи дома.' : 'Нажмите на стену напротив помещения.') + '</p></div>';
    }
    if (!h) h = '<div class="insp-0">' + ico('pointer', 20) + '<div><b>Нажмите на окно, дверь, стену, мебель или комнату</b><small>Тяните, чтобы передвинуть. Ручки меняют размер и поворот.</small></div></div>';
    insp.innerHTML = h;
  }
  insp.addEventListener('click', function (e) { var b = e.target.closest('[data-a]'); if (b && ACTS[b.dataset.a]) ACTS[b.dataset.a](); });

  function key(e) {
    var tg = e.target, typing = tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA' || tg.isContentEditable); if (typing) return false;
    if (e.key === 'Escape' && st.sel) { st.sel = null; draw(); return true; }
    if ((e.key === 'Delete' || e.key === 'Backspace') && st.sel) {
      var s = st.sel;
      if (s.key) { editOp(s.key, { del: true }, 'Проём удалён'); return true; }
      if (s.furn) { var k = s.furn; st.sel = null; editEd(function (x) { x.furn[k] = Object.assign({}, x.furn[k] || {}, { del: true }); }, 'Мебель убрана'); return true; }
    }
    return false;
  }
  return { draw: draw, clear: function () { st.sel = null; }, key: key, sel: function () { return st.sel; } };
}
