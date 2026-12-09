/* Отвес · движок — разбор пожеланий клиента (текст/голос) в параметры дома и команды правок.
   OTBrief.parse(text) → { fields:{k:{v,src,req,frag}}, unknown:[...], notes:[...] }
   OTBrief.parseEdit(text) → { ops:[{k,v|mul|toggle,label}], unknown:[...] }
   OTBrief.enrichAI(text, fields) → в прототипе ИИ выключен (данные никуда не отправляются), разбор — по правилам. */
(function () {
  'use strict';
  var NUM = { 'один': 1, 'одна': 1, 'одной': 1, 'одного': 1, 'два': 2, 'две': 2, 'двух': 2, 'двумя': 2, 'двое': 2, 'три': 3, 'трёх': 3, 'трех': 3, 'тремя': 3, 'трое': 3, 'четыре': 4, 'четырёх': 4, 'четырех': 4, 'четырьмя': 4, 'четверо': 4, 'пять': 5, 'пяти': 5 };
  var WISH = /(хотел[оиа]?\s*бы|желательно|можно\s+бы|было\s+бы|по\s+возможности|если\s+получится|мечта|неплохо|возможно)/i;
  var MUST = /(обязательно|нужн[аоыа]?|должн[аоы]?|точно|необходим|важно)/i;
  function n(s) { if (s == null) return null; s = String(s).toLowerCase().replace(',', '.'); var v = parseFloat(s); return isNaN(v) ? (NUM[s] != null ? NUM[s] : null) : v; }
  var W = '(\\d+|' + Object.keys(NUM).join('|') + ')';
  function F(v, frag, req) { return { v: v, src: 'text', req: req, frag: frag }; }

  function parse(text) {
    var t = ' ' + String(text || '').toLowerCase().replace(/ё/g, 'е').replace(/\s+/g, ' ') + ' ';
    var clauses = t.split(/[,.;\n]|\s+и\s+(?=[а-я])/).map(function (c) { return c.trim(); }).filter(Boolean);
    var used = clauses.map(function () { return false; }), fields = {}, notes = [];
    var reqOf = function (c) { return !WISH.test(c) || MUST.test(c); };
    var hit = function (re, fn) {
      clauses.forEach(function (c, i) { var m = c.match(re); if (m) { var r = fn(m, c); if (r !== false) used[i] = true; } });
    };
    hit(/(одноэтаж|один\s+этаж|1\s*этаж|без\s+второго\s+этажа)/, function (m, c) { fields.floors = F(1, m[0], reqOf(c)); });
    hit(/(двухэтаж|два\s+этажа|2\s*этажа|мансард|второй\s+этаж)/, function (m, c) { fields.floors = F(2, m[0], reqOf(c)); });
    hit(/(?:от\s*)?(\d{2,3})\s*(?:-|–|до)\s*(\d{2,3})\s*(?:м2|м²|кв|квадрат|метр|м\b)/, function (m, c) { var a = +m[1], b = +m[2]; fields.area = F(Math.round((a + b) / 2), m[0], reqOf(c)); fields.area.range = [a, b]; });
    if (!fields.area) hit(/(около|примерно|порядка|до|не\s+больше|не\s+более|от|не\s+меньше|~)?\s*(\d{2,3}(?:[.,]\d)?)\s*(?:м2|м²|кв\.?\s*м|квадрат\w*|метр\w*|м\b)/, function (m, c) {
      var v = n(m[2]); if (v < 40 || v > 400) return false;
      fields.area = F(Math.round(v), m[0].trim(), reqOf(c) && !/около|примерно|порядка|~/.test(m[1] || ''));
      if (/до|не\s+больше|не\s+более/.test(m[1] || '')) fields.area.range = [Math.round(v * 0.85), v];
      else if (/от|не\s+меньше/.test(m[1] || '')) fields.area.range = [v, Math.round(v * 1.15)];
    });
    hit(new RegExp(W + '\\s*(?:спальн|спален|комнат[ыа]?\\s+для\\s+сна)'), function (m, c) { fields.beds = F(n(m[1]), m[0], true); });
    hit(/(?:с\s+)?(одним|ребенком|двумя\s+детьми|тремя\s+детьми|(\d)\s+(?:детьми|детей|ребенка)|двое\s+детей|трое\s+детей|без\s+детей|вдвоем|пара\b)/, function (m, c) {
      var s = m[0], k = /без\s+детей|вдвоем|пара\b/.test(s) ? 0 : /двумя|двое|2/.test(s) ? 2 : /тремя|трое|3/.test(s) ? 3 : /одним|ребенком|1/.test(s) ? 1 : n(m[2]);
      if (k == null) return false; fields.kids = F(k, s.trim(), true);
    });
    hit(/(кабинет|рабоч\w+\s+(?:место|комнат)|работ\w*\s+из\s+дома|домашн\w+\s+офис)/, function (m, c) { fields.office = F(true, m[0], reqOf(c)); });
    hit(/(постирочн|прачечн|бойлерн\w*\s+и\s+стирк|стиральн)/, function (m, c) { fields.laundry = F(true, m[0], reqOf(c)); });
    hit(/(гардеробн)/, function (m, c) { fields.dressing = F(true, m[0], reqOf(c)); });
    hit(/(кладов|хозблок|хранени)/, function (m, c) { fields.storage = F(true, m[0], reqOf(c)); });
    hit(/(мастер[-\s]?спальн|мастер[-\s]?блок|спальн\w+\s+со?\s+сво\w+\s+санузл|санузл\w*\s+при\s+спальн)/, function (m, c) { fields.master = F(true, m[0], reqOf(c)); });
    hit(new RegExp('(?:' + W + '\\s*санузл|второй\\s+санузел|гостев\\w+\\s+санузел|санузл\\w*\\s+' + W + ')'), function (m, c) { var v = n(m[1] || m[2]) || 2; fields.baths = F(v, m[0], reqOf(c)); });
    hit(/(террас|веранд)/, function (m, c) {
      fields.terrace = F(true, m[0], reqOf(c));
      if (/открыт/.test(c)) fields.terraceCovered = F(false, 'открытая', reqOf(c)); else if (/навес|крыт/.test(c)) fields.terraceCovered = F(true, 'с навесом', reqOf(c));
      if (/в\s+сад|на\s+север|к\s+лесу/.test(c)) fields.terraceSide = F('north', 'в сад', reqOf(c)); else if (/торц|восток/.test(c)) fields.terraceSide = F('east', 'в торце', reqOf(c));
    });
    hit(/(кухн\w*[-\s]?гостин|гостин\w*|кухн\w*[-\s]?столов|кухн)/, function (m, c) {
      if (/(больш|просторн|огромн|широк)/.test(c)) fields.lkScale = F(1.25, m[0] + ': большая', reqOf(c));
      else if (/(небольш|компактн|маленьк)/.test(c)) fields.lkScale = F(0.85, m[0] + ': компактная', reqOf(c));
      if (/выход\w*\s+на\s+террас/.test(c) && !fields.terrace) fields.terrace = F(true, 'выход на террасу', true);
    });
    hit(/(?:бюджет|до|за)\s*(\d+(?:[.,]\d)?)\s*(млн|миллион)/, function (m) { fields.budget = F(n(m[1]), m[0], false); });
    hit(/(гараж|навес\s+для\s+(?:авто|машин)|машиномест)/, function (m) { notes.push({ k: 'garage', text: 'Гараж/навес для авто: пока не строится в шаблоне, передать архитектору' }); });
    hit(/(сауна|баня|хамам)/, function (m) { notes.push({ k: 'sauna', text: 'Сауна: пока не строится в шаблоне, передать архитектору' }); });
    hit(/(камин|печь)/, function () { notes.push({ k: 'fire', text: 'Камин: учесть дымоход при проработке' }); });
    hit(/(семья|дом\b|нужен|хотим|для\s+постоянн|загородн)/, function () { });
    var unknown = clauses.filter(function (c, i) { return !used[i] && c.length > 2; });
    return { fields: fields, unknown: unknown, notes: notes };
  }

  function parseEdit(text) {
    var t = String(text || '').toLowerCase().replace(/ё/g, 'е'), ops = [], unknown = [];
    t.split(/[,.;\n]|\s+и\s+(?=[а-я])/).map(function (c) { return c.trim(); }).filter(Boolean).forEach(function (c) {
      var o = null, m;
      if (/(увелич|больше|расшир)\w*.*(гостин|кухн)|(гостин|кухн)\w*.*(больше|побольше)/.test(c)) { m = c.match(/на\s+(\d+)\s*(%|процент|м)/); o = { k: 'lkScale', mul: m ? (m[2] === 'м' ? null : 1 + m[1] / 100) : 1.2, addM2: m && m[2] === 'м' ? +m[1] : null, label: 'Увеличить кухню-гостиную' + (m ? ' на ' + m[1] + (m[2] === 'м' ? ' м²' : '%') : '') }; }
      else if (/(уменьш|меньше|сократ)\w*.*(гостин|кухн)/.test(c)) o = { k: 'lkScale', mul: 0.85, label: 'Уменьшить кухню-гостиную' };
      else if (/разнес\w*\s+спальн|спальн\w*\s+(?:в\s+разн|разнести|по\s+разные)|отдельн\w+\s+мастер/.test(c)) o = { k: 'strategy', v: 'split', label: 'Разнести спальни по разным крыльям' };
      else if (/(добав|нужн|сдела)\w*.*постироч|постирочн/.test(c) && !/убр/.test(c)) o = { k: 'laundry', v: true, label: 'Добавить постирочную' };
      else if (/убр\w*.*постироч/.test(c)) o = { k: 'laundry', v: false, label: 'Убрать постирочную' };
      else if (/(перенес|поменя|сдвин)\w*.*(выход|террас)/.test(c)) { o = { k: 'terraceSide', toggle: true, label: 'Перенести выход на террасу' }; if (/в\s+сад|север/.test(c)) { o.v = 'north'; delete o.toggle; } else if (/торц|восток/.test(c)) { o.v = 'east'; delete o.toggle; } }
      else if (/убр\w*.*террас|без\s+террас/.test(c)) o = { k: 'terrace', v: false, label: 'Убрать террасу' };
      else if (/(добав|нужн)\w*.*террас/.test(c)) o = { k: 'terrace', v: true, label: 'Добавить террасу' };
      else if (/убр\w*.*кабинет|без\s+кабинет/.test(c)) o = { k: 'office', v: false, label: 'Убрать кабинет' };
      else if (/(добав|нужн)\w*.*кабинет/.test(c)) o = { k: 'office', v: true, label: 'Добавить кабинет' };
      else if (/(добав|нужн|ещ)\w*.*санузел|втор\w+\s+санузел/.test(c)) o = { k: 'baths', add: 1, label: 'Добавить санузел' };
      else if (/(добав|нужн)\w*.*гардероб/.test(c)) o = { k: 'dressing', v: true, label: 'Добавить гардеробную' };
      else if (/(добав|нужн)\w*.*кладов/.test(c)) o = { k: 'storage', v: true, label: 'Добавить кладовую' };
      else if ((m = c.match(new RegExp(W + '\\s*спал'))) || /(добав|ещ)\w*\s+(?:одн\w+\s+)?спальн/.test(c)) o = m ? { k: 'beds', v: n(m[1]), label: 'Спален: ' + n(m[1]) } : { k: 'beds', add: 1, label: 'Добавить спальню' };
      else if ((m = c.match(/(\d{2,3})\s*(?:м2|м²|кв|метр|м\b)/))) o = { k: 'area', v: +m[1], label: 'Площадь ' + m[1] + ' м²' };
      else if ((m = c.match(/потол\w*\s*(\d(?:[.,]\d+)?)/))) o = { k: 'ceil', v: n(m[1]), label: 'Высота потолка ' + m[1] + ' м' };
      else if (/вальм|четырехскат/.test(c)) o = { k: 'roof', v: 'hip', label: 'Вальмовая кровля' };
      else if (/двускат/.test(c)) o = { k: 'roof', v: 'gable', label: 'Двускатная кровля' };
      else if ((m = c.match(/уклон\w*\s*(\d{2})/))) o = { k: 'pitch', v: +m[1], label: 'Уклон кровли ' + m[1] + '°' };
      else if (/(компактн|короче|квадратн)/.test(c)) o = { k: 'strategy', v: 'deep', label: 'Сделать дом компактнее' };
      else if (/(больше\s+окон|окна\s+(?:больше|крупнее)|панорамн)/.test(c)) o = { k: 'winH', v: 1.8, label: 'Окна выше: 1,8 м' };
      if (o) ops.push(o); else unknown.push(c);
    });
    return { ops: ops, unknown: unknown };
  }

  var KEYS = ['floors', 'area', 'beds', 'kids', 'master', 'office', 'laundry', 'baths', 'dressing', 'storage', 'terrace', 'terraceSide', 'terraceCovered', 'lkScale', 'budget'];
  function aiPrompt(text) {
    return 'Ты помогаешь менеджеру строительной компании (одноэтажные загородные дома). Извлеки из текста клиента параметры дома. Ответь ТОЛЬКО JSON без пояснений вида {"fields":{"<ключ>":{"v":<значение>,"req":<true если обязательно, false если пожелание>,"frag":"<цитата из текста>"}},"unknown":["<что не удалось отнести>"]}. Ключи: floors (1|2), area (м², число), beds (число спален), kids (число детей), master (bool, спальня со своим санузлом), office (bool), laundry (bool, постирочная), baths (число санузлов), dressing (bool), storage (bool), terrace (bool), terraceSide ("east" торец | "north" в сад), terraceCovered (bool), lkScale (0.85 компактная | 1 | 1.25 большая кухня-гостиная), budget (млн ₽). Не выдумывай: включай только то, что явно есть в тексте.\nТекст: «' + text + '»';
  }
  function enrichAI(text, base) {
    return Promise.resolve({ fields: base, used: 0, status: 'off' });
    /* боевой путь: серверная функция проекта со сменной моделью (GigaChat / YandexGPT) */
    var ep = window.OT_AI_ENDPOINT, call;
    if (ep) call = fetch(ep, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ task: 'brief', text: text }) }).then(function (r) { if (!r.ok) throw new Error('Сервер ИИ ответил ' + r.status); return r.json(); });
    else if (window.claude && window.claude.complete) call = window.claude.complete(aiPrompt(text)).then(function (s) { var m = String(s).match(/\{[\s\S]*\}/); if (!m) throw new Error('ИИ вернул не JSON'); return JSON.parse(m[0]); });
    else return Promise.resolve({ fields: base, used: 0, status: 'off' });
    return Promise.race([call, new Promise(function (_, rej) { setTimeout(function () { rej(new Error('ИИ не ответил за 20 с')); }, 20000); })]).then(function (res) {
      var f = Object.assign({}, base), used = 0, af = (res && res.fields) || {};
      KEYS.forEach(function (k) {
        var a = af[k]; if (!a || a.v == null || f[k]) return;
        if (k === 'floors' && [1, 2].indexOf(+a.v) < 0) return;
        if (['area', 'beds', 'kids', 'baths', 'budget', 'lkScale', 'floors'].indexOf(k) >= 0 && isNaN(+a.v)) return;
        f[k] = { v: typeof a.v === 'boolean' || typeof a.v === 'string' && isNaN(+a.v) ? a.v : +a.v, src: 'ai', req: a.req !== false, frag: a.frag || '' }; used++;
      });
      return { fields: f, used: used, status: 'ok', unknown: res.unknown || [] };
    }).catch(function (e) { return { fields: base, used: 0, status: 'err', error: e.message }; });
  }

  function hasVoice() { return !!(window.SpeechRecognition || window.webkitSpeechRecognition); }
  function listen(onText, onEnd, onErr) {
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { onErr('unsupported'); return null; }
    var r = new SR(), fin = '';
    r.lang = 'ru-RU'; r.interimResults = true; r.continuous = true;
    r.onresult = function (e) { var inter = ''; for (var i = e.resultIndex; i < e.results.length; i++) { if (e.results[i].isFinal) fin += e.results[i][0].transcript + ' '; else inter += e.results[i][0].transcript; } onText((fin + inter).trim()); };
    r.onerror = function (e) { onErr(e.error || 'error'); };
    r.onend = function () { onEnd(fin.trim()); };
    try { r.start(); } catch (e) { onErr('start'); return null; }
    return r;
  }
  window.OTBrief = { parse: parse, parseEdit: parseEdit, enrichAI: enrichAI, hasVoice: hasVoice, listen: listen, KEYS: KEYS };
})();

/* Форма дома и тип кровли — дополнение разбора */
(function () {
  var B = window.OTBrief; if (!B || B._shape) return; B._shape = 1;
  var SH = [[/(буквой|букв[аоы]й?)\s*[«"']?г\b|г-?образн\S*|угловой дом/, 'L', 'Г-образный дом'], [/(буквой|букв[аоы]й?)\s*[«"']?п\b|п-?образн\S*|с внутренним двор\S*/, 'U', 'П-образный дом'], [/квадратн\S*|компактн\S* (дом|объём|план)/, 'deep', 'Компактный объём']];
  var RF = [[/плоск\S* (кровл|крыш)\S*|плоская|плоскую/, 'flat', 'Плоская кровля'], [/односкатн\S*/, 'shed', 'Односкатная кровля'], [/вальмов\S*|четырёхскатн\S*|четырехскатн\S*/, 'hip', 'Вальмовая кровля'], [/двускатн\S*/, 'gable', 'Двускатная кровля']];
  var p = B.parse; B.parse = function (t) {
    var r = p(t), s = String(t).toLowerCase(), m;
    for (var i = 0; i < SH.length; i++) if ((m = s.match(SH[i][0]))) { r.fields.shape = { v: SH[i][1], req: SH[i][1] !== 'deep', frag: m[0] }; break; }
    for (var j = 0; j < RF.length; j++) if ((m = s.match(RF[j][0]))) { r.fields.roof = { v: RF[j][1], req: false, frag: m[0] }; break; }
    return r;
  };
  var pe = B.parseEdit; B.parseEdit = function (t) {
    var r = pe(t), s = String(t).toLowerCase(), m;
    for (var i = 0; i < SH.length; i++) if ((m = s.match(SH[i][0]))) { r.ops.push({ k: 'shape', v: SH[i][1], label: SH[i][2] }); break; }
    for (var j = 0; j < RF.length; j++) if ((m = s.match(RF[j][0]))) { r.ops = r.ops.filter(function (o) { return o.k !== 'roof'; }); r.ops.push({ k: 'roof', v: RF[j][1], label: RF[j][2] }); break; }
    if (r.ops.length) r.unknown = (r.unknown || []).filter(function (u) { return !SH.concat(RF).some(function (x) { return x[0].test(String(u).toLowerCase()); }); });
    return r;
  };
})();

/* Частые запросы, которые сразу меняют модель: окна, потолки, фасад, кровля, терраса */
(function () {
  var B = window.OTBrief; if (!B || B._smart) return; B._smart = 1;
  var RX = [
    ['pano', /панорамн\S*|окна в пол|французск\S* окн\S*/, true],
    ['ceil', /высок\S* потол\S*/, 3.0],
    ['facadeKind', /кирпич\S*|клинкер\S*/, 'brick'],
    ['facadeKind', /штукатур\S*/, 'plaster'],
    ['facadeKind', /камен\S* фасад\S*|фасад\S* (?:из |под )?камн\S*|облицовк\S* камн\S*/, 'stone'],
    ['roofTone', /(?:темн\S*|черн\S*|графит\S*|антрацит\S*) (?:кровл|крыш)\S*|(?:кровл|крыш)\S* (?:темн|черн|графит|антрацит)\S*/, 'dark'],
    ['frames', /окна под дерево|деревянн\S* окн\S*|окн\S* под дерев\S*/, 'oak'],
    ['frames', /бел\S* окн\S*|окна бел\S*/, 'white'],
    ['frames', /(?:темн|черн)\S* окн\S*|окна (?:антрацит|черн|темн)\S*/, 'anthracite'],
    ['terBig', /(?:больш|просторн|широк)\S* террас\S*/, true],
    ['narrow', /узк\S* участ\S*|узкий дом/, true]
  ];
  var p = B.parse;
  B.parse = function (t) {
    var r = p(t), s = String(t).toLowerCase().replace(/ё/g, 'е'), m;
    RX.forEach(function (x) { if (r.fields[x[0]]) return; if ((m = s.match(x[1]))) r.fields[x[0]] = { v: x[2], req: false, frag: m[0], smart: true }; });
    var mc = s.match(/потол\S*\s*(?:высот\S*\s*)?(?:от\s*)?(\d(?:[.,]\d+)?)\s*м/); if (mc) r.fields.ceil = { v: +mc[1].replace(',', '.'), req: true, frag: mc[0], smart: true };
    if (r.unknown) r.unknown = r.unknown.filter(function (u) { var l = String(u).toLowerCase().replace(/ё/g, 'е'); return !RX.some(function (x) { return x[1].test(l); }) && !/потол|кровл|крыш|образн|буквой/.test(l); });
    return r;
  };
  var pe = B.parseEdit;
  B.parseEdit = function (t) {
    var r = pe(t), s = String(t).toLowerCase().replace(/ё/g, 'е'), m, off = /убра|без |обычн/.test(s);
    if (/панорамн|окна в пол/.test(s)) r.ops.push({ k: 'pano', v: !off, label: off ? 'Обычные окна' : 'Панорамные окна' });
    if ((m = s.match(/(увелич|расшир|больше|уменьш|меньше|сократ)\S*\s+(?:площадь\s+)?террас/))) { var up = /увелич|расшир|больше/.test(m[1]); r.ops = r.ops.filter(function (o) { return o.k !== 'terraceSide' && o.k !== 'terrace'; }); r.ops.push({ k: 'terScale', v: up ? 1 : -1, label: up ? 'Терраса больше' : 'Терраса меньше' }); }
    if (r.ops.length) r.unknown = (r.unknown || []).filter(function (u) { return !/панорам|окна в пол|террас/.test(String(u).toLowerCase()); });
    return r;
  };
})();
