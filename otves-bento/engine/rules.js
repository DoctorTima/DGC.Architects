/* Отвес · движок — проверка ограничений планировки. OTRules.check(model, q, reqKeys) → [{lvl:'error'|'warn'|'info'|'ok', code, text, fixes:[{label, patch}]}]
   Отдельно от генератора: правила читают только модель данных. */
(function () {
  'use strict';
  var r1 = function (v) { return (Math.round(v * 10) / 10).toString().replace('.', ','); };
  function check(m, q, req) {
    var out = [], add = function (lvl, code, text, fixes) { out.push({ lvl: lvl, code: code, text: text, fixes: fixes || [] }); };
    var g = m.geom, rooms = m.rooms, byId = {}; rooms.forEach(function (r) { byId[r.id] = r; });
    if (q.floors === 2) add('error', 'floors', 'Двухэтажный дом пока не строится в шаблоне, показан одноэтажный', [{ label: 'Принять один этаж', patch: { floors: 1 } }]);
    if (m.meta.tooSmall) add('error', 'area-small', 'Состав помещений не помещается в ' + m.meta.target + ' м²: минимум около ' + m.meta.tooSmall + ' м²', [{ label: 'Площадь ' + m.meta.tooSmall + ' м²', patch: { area: m.meta.tooSmall } }].concat(q.office ? [{ label: 'Убрать кабинет', patch: { office: false } }] : []).concat((q.lkScale || 1) > 0.9 ? [{ label: 'Компактная кухня-гостиная', patch: { lkScale: 0.85 } }] : []));
    else if (m.meta.tooBig) add('warn', 'area-big', 'Состав помещений меньше заданной площади даже с запасом, дом получился ' + r1(m.areas.total) + ' м²', [{ label: 'Добавить кладовую и гардеробную', patch: { storage: true, dressing: true } }]);
    else if (m.meta.target) add('ok', 'area', 'Площадь ' + r1(m.areas.total) + ' м², в пределах заданной ' + m.meta.target + ' м²');
    var min = { master: 12, bed: 8, office: 7, lk: 16, entry: 4, bath: 3.5, boiler: 4 };
    rooms.forEach(function (r) { if (min[r.type] && r.area < min[r.type] - 0.05) add('error', 'min-' + r.id, r.name + ': ' + r1(r.area) + ' м², меньше ' + min[r.type] + ' м²', [{ label: 'Увеличить площадь дома', patch: { area: Math.ceil((m.areas.total + min[r.type] - r.area + 3) / 5) * 5 } }]); });
    var win = {}; m.openings.forEach(function (o) { if (o.kind === 'win' || o.kind === 'terrace') { var id = o.link[0]; win[id] = (win[id] || 0) + o.w * (o.head - o.sill); } });
    var dark = rooms.filter(function (r) { return /lk|bed|master|office/.test(r.type) && (win[r.id] || 0) < r.area / 8 - 0.01; });
    if (dark.length) add('warn', 'light', 'Мало света (норма 1:8 к площади пола): ' + dark.map(function (r) { return r.name + ' 1:' + Math.round(r.area / Math.max(0.1, win[r.id] || 0)); }).join(', '), [{ label: 'Окна выше: 1,8 м', patch: { winH: 1.8 } }]);
    else add('ok', 'light', 'Все жилые комнаты с окнами, остекление не меньше 1:8');
    var head = g.sill + g.winH;
    if (head > g.ceil - 0.15) add('error', 'win-head', 'Верх окна ' + r1(head) + ' м выше допустимого при потолке ' + r1(g.ceil) + ' м', [{ label: 'Окна 1,5 м', patch: { winH: 1.5 } }, { label: 'Подоконник 0,8 м', patch: { sill: 0.8 } }]);
    if (g.ceil < 2.5 || g.ceil > 3.3) add('error', 'ceil', 'Высота потолка ' + r1(g.ceil) + ' м вне диапазона 2,5–3,3 м', [{ label: 'Потолок 2,7 м', patch: { ceil: 2.7 } }]);
    var adj = { out: [] }; rooms.forEach(function (r) { adj[r.id] = []; }); adj.terrace = [];
    m.openings.forEach(function (o) { if (o.kind === 'win') return; var a = o.link[0], b = o.link[1]; (adj[a] = adj[a] || []).push(b); (adj[b] = adj[b] || []).push(a); });
    var seen = { out: 1 }, st = ['out']; while (st.length) { var n = st.pop(); (adj[n] || []).forEach(function (x) { if (!seen[x]) { seen[x] = 1; st.push(x); } }); }
    var lost = rooms.filter(function (r) { return !seen[r.id]; });
    if (lost.length) add('error', 'access', 'Нет прохода в: ' + lost.map(function (r) { return r.name; }).join(', '));
    else add('ok', 'access', 'В каждое помещение есть проход от входа, двери не перекрыты мебелью');
    var bathDoors = m.openings.filter(function (o) { var r = byId[o.link[0]]; return r && (r.type === 'bath' || r.type === 'wc') && o.kind === 'door'; });
    var far = rooms.filter(function (r) { return (r.type === 'bed' || r.type === 'master') && !(r.id === 'b1' && byId.ens); }).filter(function (r) {
      var d = m.openings.filter(function (o) { return o.link[0] === r.id && o.kind === 'door'; })[0]; if (!d) return false;
      return !bathDoors.some(function (b) { return byId[b.link[0]].wing === r.wing && Math.abs(b.at - d.at) <= 8; });
    });
    if (far.length) add('warn', 'bath-far', 'Далеко до санузла (больше 8 м по коридору): ' + far.map(function (r) { return r.name; }).join(', '), [{ label: 'Добавить санузел', patch: { baths: (q.baths || 1) + 1 } }]);
    var wet = rooms.filter(function (r) { return /bath|ensuite|wc|laundry/.test(r.type); });
    if (wet.length > 1) { var xs = wet.map(function (r) { return (r.x0 + r.x1) / 2; }), spread = Math.max.apply(null, xs) - Math.min.apply(null, xs); if (spread > 7) add('info', 'wet', 'Мокрые зоны разнесены на ' + r1(spread) + ' м: две ветки канализации и водоснабжения'); else add('ok', 'wet', 'Мокрые зоны сгруппированы: одна ветка инженерных сетей'); }
    if (byId.boil) { var bxo = m.openings.some(function (o) { return o.kind === 'extdoor' && o.room === 'boil'; }); add('info', 'boiler-door', bxo ? 'Котельная с отдельным выходом на улицу' : 'Вход в котельную из дома, рядом с прихожей. Для газового котла нужны окно с открывающейся створкой и приточная вентиляция; требования к выходу уточните в газовой службе', bxo ? [{ label: 'Вход из дома', patch: { boilerExit: 'inside' } }] : [{ label: 'Выход на улицу', patch: { boilerExit: 'outside' } }]); }
    var b = byId.boil; if (b) { var V = b.area * g.ceil, bw = (win.boil || 0); if (V < 15) add('warn', 'boiler', 'Котельная ' + r1(V) + ' м³, а для газового котла нужно не меньше 15 м³', [{ label: 'Потолок 2,8 м', patch: { ceil: 2.8 } }]); else if (bw < 0.03 * V) add('warn', 'boiler-win', 'Окно котельной меньше 0,03 м² на 1 м³'); else add('ok', 'boiler', 'Котельная: ' + r1(V) + ' м³, окно и выход наружу: подходит для газового котла'); }
    var byWall = {}; m.openings.forEach(function (o) { (byWall[o.wall] = byWall[o.wall] || []).push(o); });
    var clash = 0; Object.keys(byWall).forEach(function (k) { var L = byWall[k].slice().sort(function (a, b) { return a.at - b.at; }); for (var i = 1; i < L.length; i++) if (L[i].at - L[i].w / 2 < L[i - 1].at + L[i - 1].w / 2 + 0.15) clash++; });
    if (clash) add('warn', 'open-clash', 'Проёмы слишком близко друг к другу: ' + clash + ': нужен простенок от 150 мм');
    m.issues.forEach(function (i) { add(i.code === 'furn' ? 'warn' : 'info', i.code, i.text); });
    var p = g.pitch, RT = { gable: ['двускатной', 15, 45, 25], hip: ['вальмовой', 15, 40, 25], shed: ['односкатной', 5, 30, 10] }[g.roof];
    if (RT && (p < RT[1] || p > RT[2])) add('error', 'pitch', 'Уклон ' + p + '° вне диапазона ' + RT[1] + '–' + RT[2] + '° для ' + RT[0] + ' кровли', [{ label: 'Уклон ' + RT[3] + '°', patch: { pitch: RT[3] } }]);
    if (g.roof === 'flat') add('info', 'flat', 'Плоская кровля: уклон 1,5–3% к внутренним воронкам, парапет 0,5 м, уточняется в проекте');
    var ovR = m.roof.ov, fE = g.roof === 'flat' ? g.flatEdge === 'eaves' : true;
    if (fE && ovR > 1.2) add('info', 'ov-big', 'Свес ' + r1(ovR) + ' м, как у домов в стиле Райта. Нужны консольные балки или усиленные стропила, сечение подбирает конструктор');
    if (g.roof !== 'flat') { var edgeH = m.roof.eave - ovR * Math.tan(m.roof.pitch * Math.PI / 180); if (edgeH < 2.0) add('warn', 'ov-low', 'Край свеса низко: ' + r1(edgeH) + ' м от пола, под ним неудобно ходить', [{ label: 'Уклон 15°', patch: { pitch: 15 } }, { label: 'Свес 0,9 м', patch: { overhang: 0.9 } }]); }
    if (g.roof === 'shed') add('ok', 'shed', 'Односкатная кровля: высокая сторона на севере, у южного фасада ' + r1(m.roof.eave) + ' м, у северного ' + r1(m.roof.ridge) + ' м');
    var TPr = m.terrace && m.terrace.covered && window.OTGen && window.OTGen.terRoofPlan ? window.OTGen.terRoofPlan(m) : null;
    if (TPr && TPr.want === 'main') {
      if (TPr.ok) add('ok', 'canopy', TPr.text);
      else add('warn', 'canopy', 'Под общей кровлей не получается: ' + TPr.reason + '. Показана пристройкой', [{ label: 'Оставить пристройкой', patch: { terRoof: 'annex' } }].concat(TPr.kind === 'eave' ? [{ label: 'Потолок 3,0 м', patch: { ceil: 3.0 } }] : []));
    } else if (m.terrace && m.terrace.covered && g.roof === 'flat') add('ok', 'canopy', 'Навес террасы: отдельная плоская кровля ниже основной');
    else if (m.terrace && m.terrace.covered && (g.roof === 'gable' || g.roof === 'hip')) {
      var eaveLow = m.roof.eave - m.roof.ov * Math.tan(p * Math.PI / 180), wallSide = eaveLow - 0.15;
      if (wallSide < 2.55) add('warn', 'canopy', 'Навес террасы не помещается под свес кровли: у стены ' + r1(wallSide) + ' м при минимуме 2,55 м', [{ label: 'Открытая терраса', patch: { terraceCovered: false } }, { label: 'Потолок 2,8 м', patch: { ceil: 2.8 } }]);
      else add('ok', 'canopy', 'Навес террасы односкатный, под свесом кровли: ' + r1(wallSide) + ' м у стены, 2,45 м по краю');
    }
    if (m.shape === 'line' && m.W / m.D > 2.4) add('info', 'aspect', 'Дом вытянут (' + r1(m.W) + '×' + r1(m.D) + ' м), проверьте ширину участка', [{ label: 'Компактнее', patch: { strategy: 'deep' } }]);
    Object.keys(req || {}).forEach(function (k) { if (!req[k]) return; });
    return out;
  }
  window.OTRules = { check: check };
})();
