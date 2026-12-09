/* Отвес · движок — DXF (AutoCAD R2000, мм) из модели дома: стены, проёмы, помещения, мебель, наружные зоны, габариты.
   Работает в браузере (window.OTDXF) и в Node (module.exports). Ось Y в DXF вверх: y_dxf = −y модели. */
(function (root) {
  'use strict';
  var LAYERS = [['OT_СТЕНЫ_НАРУЖ', 7], ['OT_СТЕНЫ_ВНУТР', 8], ['OT_ОКНА', 4], ['OT_ДВЕРИ', 3], ['OT_ПРОЁМЫ', 6], ['OT_ПОМЕЩЕНИЯ', 9], ['OT_ПОДПИСИ', 7], ['OT_МЕБЕЛЬ', 30], ['OT_НАРУЖ_ЗОНЫ', 32], ['OT_РАЗМЕРЫ', 1], ['OT_ИНФО', 7]];
  function build(m) {
    var out = [], h = 0x100;
    var P = function (code, val) { out.push(String(code)); out.push(String(val)); };
    var H = function () { return (h++).toString(16).toUpperCase(); };
    var mm = function (v) { return Math.round(v * 1000 * 10) / 10; };
    var X = function (x) { return mm(x); }, Y = function (y) { return mm(-y); };
    // HEADER
    P(0, 'SECTION'); P(2, 'HEADER'); P(9, '$ACADVER'); P(1, 'AC1015'); P(9, '$DWGCODEPAGE'); P(3, 'ANSI_1251'); P(9, '$INSUNITS'); P(70, 4); P(9, '$MEASUREMENT'); P(70, 1); P(9, '$HANDSEED'); P(5, 'FFFFF'); P(0, 'ENDSEC');
    // TABLES (минимум: LTYPE, LAYER, STYLE)
    P(0, 'SECTION'); P(2, 'TABLES');
    P(0, 'TABLE'); P(2, 'LTYPE'); P(5, H()); P(100, 'AcDbSymbolTable'); P(70, 1);
    P(0, 'LTYPE'); P(5, H()); P(100, 'AcDbSymbolTableRecord'); P(100, 'AcDbLinetypeTableRecord'); P(2, 'CONTINUOUS'); P(70, 0); P(3, 'Solid line'); P(72, 65); P(73, 0); P(40, 0.0);
    P(0, 'ENDTAB');
    P(0, 'TABLE'); P(2, 'LAYER'); P(5, H()); P(100, 'AcDbSymbolTable'); P(70, LAYERS.length + 1);
    [['0', 7]].concat(LAYERS).forEach(function (L) { P(0, 'LAYER'); P(5, H()); P(100, 'AcDbSymbolTableRecord'); P(100, 'AcDbLayerTableRecord'); P(2, L[0]); P(70, 0); P(62, L[1]); P(6, 'CONTINUOUS'); });
    P(0, 'ENDTAB');
    P(0, 'TABLE'); P(2, 'STYLE'); P(5, H()); P(100, 'AcDbSymbolTable'); P(70, 1);
    P(0, 'STYLE'); P(5, H()); P(100, 'AcDbSymbolTableRecord'); P(100, 'AcDbTextStyleTableRecord'); P(2, 'OT'); P(70, 0); P(40, 0.0); P(41, 1.0); P(50, 0.0); P(71, 0); P(42, 250); P(3, 'arial.ttf'); P(4, '');
    P(0, 'ENDTAB');
    P(0, 'ENDSEC');
    // ENTITIES
    P(0, 'SECTION'); P(2, 'ENTITIES');
    var ent = function (type, layer) { P(0, type); P(5, H()); P(100, 'AcDbEntity'); P(8, layer); };
    var pline = function (pts, layer, closed) { ent('LWPOLYLINE', layer); P(100, 'AcDbPolyline'); P(90, pts.length); P(70, closed ? 1 : 0); pts.forEach(function (p) { P(10, X(p[0])); P(20, Y(p[1])); }); };
    var line = function (a, b, layer) { ent('LINE', layer); P(100, 'AcDbLine'); P(10, X(a[0])); P(20, Y(a[1])); P(30, 0); P(11, X(b[0])); P(21, Y(b[1])); P(31, 0); };
    var rect = function (x0, y0, x1, y1, layer) { pline([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], layer, true); };
    var text = function (x, y, s, hgt, layer, rot) { ent('TEXT', layer); P(100, 'AcDbText'); P(10, X(x)); P(20, Y(y)); P(30, 0); P(40, mm(hgt)); P(1, s); P(50, rot || 0); P(7, 'OT'); P(72, 1); P(11, X(x)); P(21, Y(y)); P(31, 0); P(100, 'AcDbText'); P(73, 2); };
    var arc = function (cx, cy, r, a0, a1, layer) { ent('ARC', layer); P(100, 'AcDbCircle'); P(10, X(cx)); P(20, Y(cy)); P(30, 0); P(40, mm(r)); P(100, 'AcDbArc'); P(50, a0); P(51, a1); };
    var W = {}; (m.walls || []).forEach(function (w) { W[w.id] = w; });
    (m.walls || []).forEach(function (w) { rect(w.x0, w.y0, w.x1, w.y1, w.ext ? 'OT_СТЕНЫ_НАРУЖ' : 'OT_СТЕНЫ_ВНУТР'); });
    (m.openings || []).forEach(function (o) {
      var w = W[o.wall]; if (!w) return;
      var ax = w.axis === 'x', a0 = o.at - o.w / 2, a1 = o.at + o.w / 2, c0 = ax ? w.y0 : w.x0, c1 = ax ? w.y1 : w.x1, cm = (c0 + c1) / 2;
      var pt = function (a, c) { return ax ? [a, c] : [c, a]; };
      if (o.kind === 'win') {
        line(pt(a0, c0), pt(a0, c1), 'OT_ОКНА'); line(pt(a1, c0), pt(a1, c1), 'OT_ОКНА');
        line(pt(a0, cm - 0.03), pt(a1, cm - 0.03), 'OT_ОКНА'); line(pt(a0, cm + 0.03), pt(a1, cm + 0.03), 'OT_ОКНА');
        var c = pt(o.at, c1 + 0.35); text(c[0], c[1], Math.round(o.w * 100) + '/' + Math.round(((o.head || 2.3) - (o.sill || 0)) * 100) + (o.sill != null ? ' h=' + Math.round(o.sill * 100) : ''), 0.12, 'OT_ОКНА', ax ? 0 : 90);
      } else if (o.kind === 'door' || o.kind === 'extdoor') {
        line(pt(a0, c0), pt(a0, c1), 'OT_ДВЕРИ'); line(pt(a1, c0), pt(a1, c1), 'OT_ДВЕРИ');
        var hg = o.hinge != null ? o.hinge : a0, far = Math.abs(hg - a0) < Math.abs(hg - a1) ? a1 : a0, dir = o.inDir || 1, face = dir > 0 ? c1 : c0, r = Math.abs(far - hg);
        var H0 = pt(hg, face), L1 = pt(hg, face + dir * r); line(H0, L1, 'OT_ДВЕРИ');
        var ang = function (p) { return Math.atan2(-(p[1] - H0[1]), p[0] - H0[0]) * 180 / Math.PI; }, A0 = ang(pt(far, face)), A1 = ang(L1);
        var s0 = ((A0 % 360) + 360) % 360, s1 = ((A1 % 360) + 360) % 360, d = ((s1 - s0) + 360) % 360;
        if (d <= 180) arc(H0[0], H0[1], r, s0, s1, 'OT_ДВЕРИ'); else arc(H0[0], H0[1], r, s1, s0, 'OT_ДВЕРИ');
      } else {
        line(pt(a0, c0), pt(a0, c1), 'OT_ПРОЁМЫ'); line(pt(a1, c0), pt(a1, c1), 'OT_ПРОЁМЫ');
      }
    });
    (m.rooms || []).forEach(function (r) {
      rect(r.x0, r.y0, r.x1, r.y1, 'OT_ПОМЕЩЕНИЯ');
      if (!r.partOf) { var cx = (r.x0 + r.x1) / 2, cy = (r.y0 + r.y1) / 2, ar = (m.rooms || []).filter(function (q) { return q.id === r.id || q.partOf === r.id; }).reduce(function (s, q) { return s + (q.x1 - q.x0) * (q.y1 - q.y0); }, 0);
        text(cx, cy - 0.12, r.name || r.type, 0.2, 'OT_ПОДПИСИ'); text(cx, cy + 0.22, ar.toFixed(2).replace('.', ',') + ' м2', 0.18, 'OT_ПОДПИСИ'); }
    });
    (m.furniture || []).forEach(function (f) {
      var cx = (f.x0 + f.x1) / 2, cy = (f.y0 + f.y1) / 2, hw = (f.x1 - f.x0) / 2, hh = (f.y1 - f.y0) / 2, a = (f.ang || 0) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
      var pts = [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]].map(function (p) { return [cx + p[0] * c - p[1] * s, cy + p[0] * s + p[1] * c]; });
      pline(pts, 'OT_МЕБЕЛЬ', true);
    });
    (m.outdoor || []).forEach(function (o) { if (o.x0 == null) return; rect(o.x0, o.y0, o.x1, o.y1, 'OT_НАРУЖ_ЗОНЫ'); text((o.x0 + o.x1) / 2, (o.y0 + o.y1) / 2, (o.name || o.kind) + ' ' + ((o.x1 - o.x0) * (o.y1 - o.y0)).toFixed(1).replace('.', ',') + ' м2', 0.2, 'OT_НАРУЖ_ЗОНЫ'); });
    // габариты
    var dy = -1.2, dx = -1.2;
    line([0, dy], [m.W, dy], 'OT_РАЗМЕРЫ'); line([0, dy - 0.15], [0, dy + 0.15], 'OT_РАЗМЕРЫ'); line([m.W, dy - 0.15], [m.W, dy + 0.15], 'OT_РАЗМЕРЫ'); text(m.W / 2, dy - 0.2, String(Math.round(m.W * 1000)), 0.22, 'OT_РАЗМЕРЫ');
    line([dx, 0], [dx, m.D], 'OT_РАЗМЕРЫ'); line([dx - 0.15, 0], [dx + 0.15, 0], 'OT_РАЗМЕРЫ'); line([dx - 0.15, m.D], [dx + 0.15, m.D], 'OT_РАЗМЕРЫ'); text(dx - 0.25, m.D / 2, String(Math.round(m.D * 1000)), 0.22, 'OT_РАЗМЕРЫ', 90);
    text(0, m.D + 1.6, (m.name || m.id) + ' — ' + (m.publisher || '') + '. Модель из конструктора, эскизная стадия', 0.2, 'OT_ИНФО');
    P(0, 'ENDSEC');
    // OBJECTS (пустой словарь — требуется R2000)
    P(0, 'SECTION'); P(2, 'OBJECTS'); P(0, 'DICTIONARY'); P(5, H()); P(100, 'AcDbDictionary'); P(0, 'ENDSEC');
    P(0, 'EOF');
    // не-ASCII → \\U+XXXX (AutoCAD читает при любой кодовой странице)
    return out.join('\r\n').replace(/[^\x00-\x7F]/g, function (c) { return '\\U+' + ('0000' + c.charCodeAt(0).toString(16).toUpperCase()).slice(-4); });
  }
  var api = { build: build, LAYERS: LAYERS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.OTDXF = api;
})(this);
