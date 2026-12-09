/* Отвес · движок — правки текстом по текущей модели: комнаты, стены, окна, вид, терраса.
   OTRoomEdit.parse(model, text, { geom, ed }) → { rooms, walls, add, del, geom, labels, notes, rest }.
   rest — фрагменты, которые надо отдать в OTBrief.parseEdit (параметры дома). */
(function () {
  'use strict';
  var r2 = function (v) { return Math.round(v * 100) / 100; };
  var FIX = { lk: 1, corr: 1, entry: 1 };
  var STEMS = [
    ['master', /мастер\S*(?:[\s-]+спальн\S*)?|родительск\S*(?:\s+спальн\S*)?/g],
    ['boiler', /котельн\S*|техпомещ\S*|техническ\S*\s+помещ\S*/g],
    ['office', /кабинет\S*/g], ['dressing', /гардеробн\S*/g], ['storage', /кладов\S*/g], ['laundry', /постирочн\S*/g],
    ['wc', /гостев\S*\s+(?:санузел|санузл\S*|туалет\S*|с\/у)|туалет\S*/g], ['ensuite', /санузел\s+при\s+спальн\S*|свой\s+санузел/g],
    ['bath', /санузел|санузл\S*|ванн\S*/g], ['entry', /прихож\S*|тамбур\S*/g], ['lk', /кухн\S*[\s-]+гостин\S*|гостин\S*|кухн\S*/g]
  ];
  var TYPEWORD = [['bed', /спальн|детск/], ['office', /кабинет/], ['dressing', /гардероб/], ['storage', /кладов/], ['laundry', /постироч/], ['boiler', /котельн/], ['wc', /гостев|туалет/], ['bath', /санузел|санузл|ванн/]];
  var cen = function (r) { return [(r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2]; };
  var dist = function (a, b) { var p = cen(a), q = cen(b); return Math.hypot(p[0] - q[0], p[1] - q[1]); };
  var num = function (s) { return +String(s).replace(',', '.'); };
  var fmt = function (v) { return String(r2(v)).replace('.', ','); };

  function mentions(rooms, c) {
    var out = [], s = c;
    var blank = function (m) { s = s.slice(0, m.index) + ' '.repeat(m[0].length) + s.slice(m.index + m[0].length); };
    var re = /(спальн|детск)\S*\s*(?:№\s*)?(\d)/g, m;
    while ((m = re.exec(c))) {
      var n = m[2], kid = m[1] === 'детск', cand = rooms.filter(function (r) { return (r.type === 'bed' || r.type === 'master') && new RegExp('(^|\\D)' + n + '(\\D|$)').test(r.name); });
      var pick = cand.filter(function (r) { return kid ? /детск/i.test(r.name) : /спальн/i.test(r.name); })[0] || cand[0];
      if (pick) out.push({ pos: m.index, room: pick, text: m[0] }); blank(m);
    }
    STEMS.forEach(function (st) {
      var rx = new RegExp(st[1].source, 'g'), mm;
      while ((mm = rx.exec(s))) {
        var r = rooms.filter(function (x) { return x.type === st[0]; })[0];
        if (r) out.push({ pos: mm.index, room: r, text: mm[0], type: st[0] }); blank(mm);
      }
    });
    var rb = /(спальн|детск)\S*/g, mb;
    while ((mb = rb.exec(s))) {
      var used = out.map(function (o) { return o.room.id; }), kd = mb[1] === 'детск';
      var r3 = rooms.filter(function (x) { return x.type === 'bed' && used.indexOf(x.id) < 0 && (!kd || /детск/i.test(x.name)); })[0] || rooms.filter(function (x) { return x.type === 'bed'; })[0];
      if (r3) out.push({ pos: mb.index, room: r3, text: mb[0], vague: true });
    }
    return out.sort(function (a, b) { return a.pos - b.pos; });
  }
  function extWalls(m, r) {
    return m.walls.filter(function (w) {
      if (!w.ext) return false;
      if (w.axis === 'x') { var y = (w.y0 + w.y1) / 2; return (Math.abs(y - r.y0) < 0.6 || Math.abs(y - r.y1) < 0.6) && Math.min(w.x1, r.x1) - Math.max(w.x0, r.x0) > 0.8; }
      var x = (w.x0 + w.x1) / 2; return (Math.abs(x - r.x0) < 0.6 || Math.abs(x - r.x1) < 0.6) && Math.min(w.y1, r.y1) - Math.max(w.y0, r.y0) > 0.8;
    });
  }

  function parse(m, text, ctx) {
    ctx = ctx || {};
    var g = ctx.geom || {}, out = { rooms: [], walls: {}, add: [], del: {}, geom: {}, labels: [], notes: [], rest: [] };
    var sim = m.rooms.map(function (r) { return { id: r.id, type: r.type, name: r.name, x0: r.x0, y0: r.y0, x1: r.x1, y1: r.y1, area: r.area }; });
    var byId = function (id) { return sim.filter(function (r) { return r.id === id; })[0]; };
    var swap = function (A, B, why) {
      if (A === B) return;
      if (FIX[A.type] || FIX[B.type]) { out.notes.push('«' + (FIX[A.type] ? A.name : B.name) + '» не переставляется: она связана со входом и кухней'); return; }
      out.rooms.push({ op: 'swap', a: A.id, b: B.id });
      out.labels.push(A.name + ' ↔ ' + B.name);
      var an = A.name, bn = B.name, aa = A.area, ba = B.area;
      ['id', 'type', 'name'].forEach(function (k) { var t = A[k]; A[k] = B[k]; B[k] = t; });
      out.notes.push(an + ' теперь на месте «' + bn + '» (' + fmt(ba) + ' м²), ' + bn + ' на месте «' + an + '» (' + fmt(aa) + ' м²)' + (why ? ' · ' + why : ''));
      if (/спальн|детск/i.test(an) && ba < 8) out.notes.push('Внимание: ' + an + ' получилась ' + fmt(ba) + ' м², это меньше 8 м². Сдвиньте перегородку или выберите другое место');
    };
    var movable = function (X) { return sim.filter(function (r) { return r !== X && !FIX[r.type]; }); };
    var MIN = { bed: 8, master: 9, office: 7, boiler: 4, bath: 2.5, ensuite: 2.5, wc: 1.5 }, fits = function (t, r) { return r.area >= (MIN[t] || 0); };
    var nearest = function (X, T, far) { var c0 = movable(X).filter(function (r) { return r !== T; }), c = c0.filter(function (r) { return fits(X.type, r) && fits(r.type, X); }); if (!c.length) c = c0.filter(function (r) { return fits(X.type, r); }); if (!c.length) c = c0; c.sort(function (a, b) { return far ? dist(b, T) - dist(a, T) : dist(a, T) - dist(b, T); }); return c[0]; };
    var typeRoom = function (t) { return sim.filter(function (r) { return r.type === t; })[0]; };
    var bedsCentre = function (X) { var bs = sim.filter(function (r) { return (r.type === 'bed' || r.type === 'master') && r !== X; }); if (!bs.length) return null; var x0 = 0, y0 = 0; bs.forEach(function (b) { var p = cen(b); x0 += p[0]; y0 += p[1]; }); return { x0: x0 / bs.length, x1: x0 / bs.length, y0: y0 / bs.length, y1: y0 / bs.length }; };

    String(text).toLowerCase().replace(/ё/g, 'е').split(/[;\n]|,(?!\d)|\.(?!\d)|\s+а\s+также\s+|\s+потом\s+/).map(function (c) { return c.trim(); }).filter(Boolean).forEach(function (c) {
      var M = mentions(sim, c), mm, done = false;
      var TNM = { master: 'мастер-спальни', boiler: 'котельной', office: 'кабинета', dressing: 'гардеробной', storage: 'кладовой', laundry: 'постирочной', wc: 'гостевого санузла', bath: 'санузла' };
      var missing = STEMS.filter(function (st) { return TNM[st[0]] && new RegExp(st[1].source).test(c) && !sim.some(function (r) { return r.type === st[0]; }); }).map(function (st) { return st[0]; });
      var A = M[0] && byId(M[0].room.id), B = M[1] && byId(M[1].room.id);
      // вид
      if (/(отзеркал|зеркальн|отрази)/.test(c)) { var k = /вертик|сверху вниз/.test(c) ? 'mirY' : 'mirX'; out.geom[k] = !g[k]; out.labels.push((g[k] ? 'Отражение снято' : 'План отражён') + (k === 'mirY' ? ' по вертикали' : ' по горизонтали')); return; }
      if ((mm = c.match(/поверн\S*\s+(?:план|дом)\S*(?:\s+на)?\s*(\d{2,3})?/))) { var d0 = mm[1] ? +mm[1] : 90, dir = /против|влево|налево/.test(c) ? -1 : 1; out.geom.rot = (((g.rot || 0) + dir * d0) % 360 + 360) % 360; out.labels.push('План повёрнут на ' + d0 + '°'); return; }
      if ((mm = c.match(/север\S*\s+(?:на\s+)?(\d{1,3})\s*°?/)) || /север\S*\s+(?:справа|слева|сверху|снизу|вверху|внизу)/.test(c)) { var nv = mm ? +mm[1] : /справа/.test(c) ? 90 : /слева/.test(c) ? 270 : /снизу|внизу/.test(c) ? 180 : 0; out.geom.north = nv % 360; out.labels.push('Север ' + out.geom.north + '°'); return; }
      // терраса
      if (/террас/.test(c) && /(общ\S*\s+кровл|под\s+(?:общ|основн|одн)\S*\s+(?:кровл|крыш)|продолж\S*\s+(?:скат|кровл|крыш)|скат\S*\s+на\s+террас|под\s+крыш\S*\s+дома)/.test(c)) { out.geom.terRoof = 'main'; out.q = out.q || {}; out.q.terrace = true; out.q.terraceCovered = true; out.labels.push('Терраса под общей кровлей'); return; }
      if (/террас/.test(c) && /(пристро|отдельн\S*\s+(?:кровл|крыш|навес))/.test(c)) { out.geom.terRoof = 'annex'; out.q = out.q || {}; out.q.terrace = true; out.q.terraceCovered = true; out.labels.push('Терраса пристройкой'); return; }
      if ((mm = c.match(/террас\S*\s+(\d+(?:[.,]\d+)?)\s*(?:на|x|х|×)\s*(\d+(?:[.,]\d+)?)/))) { out.geom.terW = num(mm[1]); out.geom.terD = num(mm[2]); out.q = out.q || {}; out.q.terrace = true; out.labels.push('Терраса ' + fmt(out.geom.terW) + ' × ' + fmt(out.geom.terD) + ' м'); return; }
      if (/открыт\S*\s+террас|без\s+навес|убр\S*\s+навес/.test(c)) { out.q = out.q || {}; out.q.terraceCovered = false; out.labels.push('Открытая терраса'); return; }
      if (/навес\S*\s+над\s+террас|террас\S*\s+с\s+навес|крыт\S*\s+террас/.test(c)) { out.q = out.q || {}; out.q.terrace = true; out.q.terraceCovered = true; out.labels.push('Терраса с навесом'); return; }
      // окна
      if (A && /окн/.test(c) && /(добав|ещ|нужн|сдела|постав)/.test(c)) {
        var R = m.rooms.filter(function (r) { return r.id === M[0].room.id; })[0], ws = R ? extWalls(m, R) : [];
        if (!ws.length) { out.notes.push('У «' + M[0].room.name + '» нет наружной стены, окно не поставить'); return; }
        var has = function (w) { return m.openings.some(function (o) { return o.wall === w.id && o.link && o.link[0] === R.id; }); };
        ws.sort(function (a, b) { return (has(a) ? 1 : 0) - (has(b) ? 1 : 0); });
        var w = ws[0], sp = window.OTGen.spanOf(m, { wall: w.id, link: [R.id, 'out'] }) || [w.axis === 'x' ? w.x0 : w.y0, w.axis === 'x' ? w.x1 : w.y1], pano = /панорам|в\s+пол/.test(c), ww = pano ? 2.0 : 1.2;
        var free = (sp[1] - sp[0]) / 2, busy = m.openings.filter(function (o) { return o.wall === w.id; });
        if (busy.length) { var best = null; for (var t = sp[0] + ww / 2 + 0.2; t <= sp[1] - ww / 2 - 0.2; t += 0.05) { var gap = Math.min.apply(null, busy.map(function (o) { return Math.abs(o.at - t) - o.w / 2 - ww / 2; })); if (!best || gap > best[1]) best = [t, gap]; } if (!best || best[1] < 0.25) { out.notes.push('На стенах «' + R.name + '» нет места для ещё одного окна. Можно расширить существующее: выберите его на плане или напишите «панорамные окна»'); return; } free = best[0] - sp[0]; }
        var gg = Object.assign({ sill: 0.9, winH: 1.5, ceil: 2.7 }, g), sill = pano ? 0.05 : gg.sill;
        out.add.push({ id: 'add' + Date.now().toString(36) + out.add.length, wall: w.id, room: R.id, rel: r2(free), w: ww, sill: sill, head: r2(pano ? Math.min(gg.ceil - 0.15, 2.6) : gg.sill + gg.winH) });
        out.labels.push((pano ? 'Панорамное окно' : 'Окно') + ': ' + R.name.toLowerCase()); return;
      }
      if (A && /окн/.test(c) && /(убр|удал|без|заложи)/.test(c)) {
        var ow = m.openings.filter(function (o) { return o.kind === 'win' && o.link && o.link[0] === M[0].room.id; });
        if (!ow.length) { out.notes.push('В «' + M[0].room.name + '» нет окон'); return; }
        var o1 = ow.sort(function (a, b) { return a.w - b.w; })[0]; out.del[o1.key] = { del: true }; out.labels.push('Убрано окно: ' + M[0].room.name);
        if (ow.length === 1) out.notes.push('В «' + M[0].room.name + '» не осталось окон, проверка это покажет'); return;
      }
      // назначение
      var tw = c.match(/(?:сдела\S*|переде\S*|превра\S*)\s+(.+?)\s+(?:в\s+)?(\S+)$/) || c.match(/вместо\s+(\S+(?:\s+\d)?)\s+(\S+)/);
      if (A && tw) {
        var tgt = TYPEWORD.filter(function (x) { return x[1].test(tw[2]); })[0];
        if (tgt && tgt[0] !== A.type) {
          if (FIX[A.type]) { out.notes.push('«' + A.name + '» не меняет назначение'); return; }
          var TN = { bed: 'спальня', office: 'кабинет', dressing: 'гардеробная', storage: 'кладовая', laundry: 'постирочная', boiler: 'котельная', wc: 'гостевой санузел', bath: 'санузел' }; out.rooms.push({ op: 'type', id: A.id, type: tgt[0] }); out.labels.push(A.name + ' → ' + TN[tgt[0]]); A.type = tgt[0]; return;
        }
      }
      // перестановка
      var swapW = /(помен|переставь|переставит|обмен)/.test(c), moveW = /(перенес|перемест|передвин|сдвин|постав|перевед|ближе|подальше|дальше|рядом)/.test(c);
      if (A && B && (swapW || /на\s+место/.test(c))) { swap(A, B); return; }
      if (missing.length && (swapW || moveW || /на\s+место|рядом|ближе|вместо/.test(c) || /(убр|удал|без\s)/.test(c))) { out.notes.push('В доме нет ' + missing.map(function (k) { return TNM[k]; }).join(' и ') + ': ' + (/(убр|удал|без\s)/.test(c) ? 'убирать нечего' : 'некуда переставить') + '. Сначала добавьте её, например, «добавить ' + ({ office: 'кабинет', dressing: 'гардеробную', storage: 'кладовую', laundry: 'постирочную', bath: 'санузел', wc: 'санузел' }[missing[0]] || 'комнату') + '», или назовите другую комнату'); return; }
      if (A && (moveW || swapW)) {
        var T = null, why = '';
        if (/(к|у|возле|около|рядом\s+с)\s+(?:входу|входа|входной|прихож)/.test(c) || /ближе\s+к\s+вход/.test(c)) { T = nearest(A, typeRoom('entry')); why = 'ближе ко входу'; }
        else if (/(подальше|дальше)\s+от\s+вход/.test(c)) { T = nearest(A, typeRoom('entry'), true); why = 'дальше от входа'; }
        else if (/(к|у|возле|рядом\s+с|ближе\s+к)\s+(?:кухн|гостин)/.test(c)) { T = nearest(A, typeRoom('lk')); why = 'ближе к кухне-гостиной'; }
        else if (/(подальше|дальше)\s+от\s+(?:кухн|гостин)|в\s+тих/.test(c)) { T = nearest(A, typeRoom('lk'), true); why = 'дальше от кухни-гостиной'; }
        else if (/(к|рядом\s+с|ближе\s+к)\s+(?:спальн|детск)/.test(c) && !B) { var bc = bedsCentre(A); if (bc) { T = nearest(A, bc); why = 'ближе к спальням'; } }
        else if (/(подальше|дальше)\s+от\s+(?:спал|детск)/.test(c) && !B) { var bc2 = bedsCentre(A); if (bc2) { T = nearest(A, bc2, true); why = 'дальше от спален'; } }
        else if (B && /(подальше|дальше)\s+от/.test(c)) { T = nearest(A, B, true); why = 'дальше от «' + B.name + '»'; }
        else if (B && /(к|рядом|возле|около|ближе)/.test(c)) { T = nearest(A, B); why = 'рядом с «' + B.name + '»'; }
        else if (/(друг\S*\s+(?:крыл|сторон|конец|торец)|напротив)/.test(c)) { T = nearest(A, A, true); why = 'в другую часть дома'; }
        if (T && /ближе|к |у |возле|около|рядом/.test(why + ' ') && !/дальше|друг/.test(why)) { var ref = /вход/.test(why) ? typeRoom('entry') : /кухн/.test(why) ? typeRoom('lk') : /спальн/.test(why) ? bedsCentre(A) : B; if (ref && dist(A, ref) <= dist(T, ref) + 0.3) { out.notes.push('«' + A.name + '» и так ' + why); return; } }
        if (T && T.id !== A.id) { swap(A, T, why); return; }
        if (M.length >= 2 && !T) { swap(A, B); return; }
        out.notes.push('Куда перенести «' + A.name + '»? Напишите, например: «к входу», «рядом с кухней», «на место кабинета» или «в другое крыло»'); return;
      }
      // размер комнаты — сдвиг стен
      var grow = /(увелич|расшир|больше|побольше)/.test(c), shrink = /(уменьш|сузи|меньше|поменьше)/.test(c);
      if (A && (grow || shrink) && A.type !== 'lk') {
        mm = c.match(/на\s+(\d+(?:[.,]\d+)?)\s*(см|м)/); var dd = mm ? num(mm[1]) * (mm[2] === 'см' ? 0.01 : 1) : 0.5, sg = grow ? 1 : -1;
        var Rm = m.rooms.filter(function (r) { return r.id === A.id; })[0], cand = [];
        m.walls.forEach(function (w) {
          if (w.ext || !window.OTGen.wallSides) return; var S = window.OTGen.wallSides(m, w.id); if (!S) return;
          var lowIn = S.low.some(function (r) { return r.id === Rm.id; }), hiIn = S.high.some(function (r) { return r.id === Rm.id; }); if (!lowIn && !hiIn) return;
          var other = lowIn ? S.high : S.low; if (!other.length || other.some(function (r) { return r.type === 'lk' || r.type === 'entry'; })) return;
          var slack = Math.min.apply(null, other.map(function (r) { var sz = r[S.mv + '1'] - r[S.mv + '0'], mn = r.type === 'corr' ? 0.95 : r.type === 'bed' || r.type === 'master' || r.type === 'office' ? 2.6 : 1.1; return sz - mn; }));
          cand.push({ w: w, sign: lowIn ? 1 : -1, slack: grow ? slack : 9, names: other.map(function (r) { return r.name; }).join(', ') });
        });
        cand.sort(function (a, b) { return b.slack - a.slack; });
        var C0 = cand[0];
        if (!C0 || (grow && C0.slack < 0.1)) { out.notes.push('«' + A.name + '» не расширить за счёт соседей: они уже минимальные. Можно сдвинуть наружную стену на плане'); return; }
        var real = grow ? Math.min(dd, r2(C0.slack)) : dd, prev = (ctx.ed && ctx.ed.walls && ctx.ed.walls[C0.w.id]) || 0;
        out.walls[C0.w.id] = r2((out.walls[C0.w.id] != null ? out.walls[C0.w.id] : prev) + C0.sign * sg * real);
        out.labels.push(A.name + (grow ? ' больше' : ' меньше') + ' на ' + Math.round(real * 100) + ' см');
        out.notes.push(A.name + (grow ? ': перегородка сдвинута за счёт «' : ': освободили место для «') + C0.names + '»' + (grow && real < dd ? ': больше не позволяют соседние комнаты' : ''));
        return;
      }
      // удалить комнату
      if (A && /(убр|удал|без\s)/.test(c) && /^(dressing|storage|wc|bed|master|boiler)$/.test(A.type) && !/окн/.test(c)) {
        out.rooms.push({ op: 'merge', id: A.id }); out.labels.push('Убрана комната: ' + A.name); return;
      }
      out.rest.push(c);
    });
    return out;
  }
  window.OTRoomEdit = { parse: parse };
})();
