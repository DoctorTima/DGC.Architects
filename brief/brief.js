/* DGC.Architects — опросный лист клиента.
   Данные — window.DGC_BRIEF (questions.js рядом со страницей).
   Ответы хранятся только в браузере клиента (localStorage) и уходят к нам,
   когда он сам нажимает «Отправить»: файл с ответами и картинки через меню «Поделиться»,
   либо скачивание + копирование + печать в PDF.
   Уровень кода: Safari 14 (без ?.  ??  #private  .at()  structuredClone). */
(function () {
  'use strict';

  var B = window.DGC_BRIEF;
  var root = document.getElementById('app');
  if (!B || !root) return;

  var DEFER = B.defer || 'Решите вы';
  var SEND = typeof window.DGC_BRIEF_SEND === 'function' ? window.DGC_BRIEF_SEND : null; // страница Тильды: ответы уходят заявкой
  var KEY = 'dgc-brief:' + B.id + ':v' + (B.version || 1);
  var doc = document;
  var state = { a: {}, view: '', sentAt: 0 };
  var canStore = true;
  var pics = [];          // {file, url, cap}
  var cards = {};         // id -> {el, q}
  var railBtns = {};      // view -> button
  var views = {};         // view -> section element
  var allQs = [];
  var current = '';

  /* ---------- данные ---------- */
  B.sections.forEach(function (s, si) {
    s.view = 's' + (si + 1);
    s.qs.forEach(function (q) {
      if (!q.groups) q.groups = q.opts ? [{ label: '', opts: q.opts, multi: !!q.multi }] : [];
      q.sec = s;
      allQs.push(q);
    });
  });

  try {
    var raw = window.localStorage.getItem(KEY);
    if (raw) {
      var saved = JSON.parse(raw);
      if (saved && typeof saved === 'object') {
        state.a = saved.a || {};
        state.view = saved.view || '';
        state.sentAt = saved.sentAt || 0;
      }
    }
    window.localStorage.setItem(KEY + ':probe', '1');
    window.localStorage.removeItem(KEY + ':probe');
  } catch (e) { canStore = false; }

  function rec(id) {
    var r = state.a[id];
    if (!r) { r = state.a[id] = { g: [], t: '', d: false }; }
    if (!r.g) r.g = [];
    return r;
  }
  function answered(q) {
    var r = state.a[q.id];
    if (!r) return false;
    if (r.d) return true;
    if (r.t && r.t.replace(/\s+/g, '')) return true;
    for (var i = 0; i < r.g.length; i++) { if (r.g[i] && r.g[i].length) return true; }
    return false;
  }

  /* ---------- помощники ---------- */
  function el(tag, cls, text) {
    var n = doc.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function hhmm(d) { return pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function ddmm(d) { return pad(d.getDate()) + '.' + pad(d.getMonth() + 1) + '.' + d.getFullYear(); }
  function isoDay(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function lcFirst(x) { return x.charAt(0).toLowerCase() + x.slice(1); }
  function plural(n, one, few, many) { var m10 = n % 10, m100 = n % 100; if (m10 === 1 && m100 !== 11) return one; if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few; return many; }
  function grow(t) { t.style.height = 'auto'; t.style.height = (t.scrollHeight + 2) + 'px'; }

  var toastEl, toastTimer;
  function toast(msg) {
    if (!toastEl) { toastEl = el('div', 'toast'); toastEl.setAttribute('role', 'status'); doc.body.appendChild(toastEl); }
    toastEl.textContent = msg;
    toastEl.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('on'); }, 2600);
  }

  /* ---------- сохранение ---------- */
  var saveTimer, savedEl;
  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      if (!canStore) return;
      try {
        window.localStorage.setItem(KEY, JSON.stringify({ a: state.a, view: state.view, sentAt: state.sentAt, at: Date.now() }));
        savedEl.innerHTML = '';
        savedEl.appendChild(doc.createTextNode('Сохранено'));
        var t = el('span', 'saved-time', ' · ' + hhmm(new Date()));
        savedEl.appendChild(t);
      } catch (e) {
        canStore = false;
        markNoStore();
      }
    }, 250);
  }
  function markNoStore() {
    savedEl.textContent = 'Не сохраняется';
    savedEl.className = 'saved mono warn';
    savedEl.title = 'Браузер не даёт сохранять ответы. Отправьте их до закрытия страницы.';
  }

  /* ---------- шапка ---------- */
  var head = el('header', 'head');
  var headRow = el('div', 'wrap head-row');
  var logo = el('a', 'logo');
  logo.href = '#start';
  logo.setAttribute('aria-label', 'DGC.Architects, к началу опросного листа');
  logo.appendChild(el('span', 'logo-dgc', 'DGC'));
  logo.appendChild(el('span', 'logo-rest', '.Architects'));
  headRow.appendChild(logo);
  headRow.appendChild(el('span', 'head-title mono', 'Опросный лист · ' + B.object));
  var headRight = el('div', 'head-right');
  savedEl = el('span', 'saved mono', canStore ? 'Сохраняется на этом устройстве' : '');
  var countEl = el('span', 'count mono');
  headRight.appendChild(savedEl);
  headRight.appendChild(countEl);
  headRow.appendChild(headRight);
  head.appendChild(headRow);
  var bar = el('div', 'bar');
  var barFill = el('i');
  bar.appendChild(barFill);
  head.appendChild(bar);
  if (!canStore) markNoStore();

  /* ---------- главы ---------- */
  var rail = el('nav', 'rail');
  rail.setAttribute('aria-label', 'Блоки опросного листа');
  var railRow = el('div', 'wrap rail-row');
  function railBtn(view, num, label, extra) {
    var b = el('button', 'rail-btn mono' + (extra ? ' ' + extra : ''));
    b.type = 'button';
    if (num) b.appendChild(el('b', '', num));
    b.appendChild(doc.createTextNode(label));
    b.addEventListener('click', function () { go(view); });
    railBtns[view] = b;
    railRow.appendChild(b);
    return b;
  }
  railBtn('start', '00', 'Начало');
  B.sections.forEach(function (s) {
    var b = railBtn(s.view, s.n, s.short);
    b.appendChild(el('span', 'rc'));
  });
  railBtn('send', '→', 'Отправить', 'send');
  rail.appendChild(railRow);

  var main = el('main', '');
  main.id = 'main';

  /* ---------- обложка ---------- */
  var urgentQs = allQs.filter(function (q) { return q.urgent; });
  (function cover() {
    var v = el('section', 'view');
    v.setAttribute('aria-label', 'Начало');
    var mq = el('div', 'marquee');
    mq.setAttribute('aria-hidden', 'true');
    var track = el('div', 'marquee-track');
    var words = ['Опросный лист', B.object, 'DGC.Architects', 'Интерьер'];
    for (var k = 0; k < 2; k++) {
      words.forEach(function (w) { track.appendChild(el('span', '', w)); });
    }
    mq.appendChild(track);
    v.appendChild(mq);

    var w = el('div', 'wrap cover');
    w.appendChild(el('p', 'kicker mono', 'DGC.Architects · ' + B.object));
    var h = el('h1');
    h.appendChild(doc.createTextNode(B.title + ' '));
    h.appendChild(el('em', '', '— ' + lcFirst(B.object)));
    w.appendChild(h);
    var dim = el('div', 'dim mono');
    dim.appendChild(el('i'));
    dim.appendChild(el('span', '', allQs.length + ' ' + plural(allQs.length, 'вопрос', 'вопроса', 'вопросов') + (B.time ? ' · ' + B.time : '')));
    dim.appendChild(el('i'));
    w.appendChild(dim);
    var intro = el('div', 'intro');
    B.intro.forEach(function (p) { intro.appendChild(el('p', '', p)); });
    w.appendChild(intro);

    var facts = el('div', 'facts');
    (B.facts || []).forEach(function (f) {
      var d = el('div', 'fact');
      d.appendChild(el('span', 'mono', f[0]));
      d.appendChild(doc.createTextNode(f[1]));
      facts.appendChild(d);
    });
    if (facts.firstChild) w.appendChild(facts);

    var bring = el('div', 'bring');
    bring.appendChild(el('h2', '', 'Что пригодится'));
    var ul = el('ul');
    (B.bring || []).forEach(function (b) { ul.appendChild(el('li', '', b)); });
    bring.appendChild(ul);
    if (ul.firstChild) w.appendChild(bring);

    var act = el('div', 'actions');
    var start = el('button', 'btn primary');
    start.type = 'button';
    start.id = 'start-btn';
    start.appendChild(doc.createTextNode('Начать'));
    start.appendChild(el('span', 'ar', '→'));
    start.addEventListener('click', function () { go(firstOpenView()); });
    var urg = el('button', 'btn btn-urgent');
    urg.type = 'button';
    urg.appendChild(doc.createTextNode('Сначала срочные'));
    urg.appendChild(el('b', '', String(urgentQs.length)));
    urg.addEventListener('click', function () { go('urgent'); });
    act.appendChild(start);
    if (B.urgentStart) act.appendChild(urg);
    w.appendChild(act);
    if (B.urgentStart) w.appendChild(el('p', 'small', 'Срочные — вопросы про сливы, трубы, окна и проводку. Их нужно решить до стройки.'));
    v.appendChild(w);
    views.start = v;
    main.appendChild(v);
  })();

  /* ---------- блоки с вопросами ---------- */
  var urgentNote = el('div', 'urgent-note');
  (function () {
    var p = el('span');
    p.appendChild(doc.createTextNode('Показаны только срочные вопросы: '));
    p.appendChild(el('b', '', urgentQs.length + ' шт.'));
    urgentNote.appendChild(p);
    var all = el('button', '', 'Показать все вопросы');
    all.type = 'button';
    all.addEventListener('click', function () { go('s1'); });
    urgentNote.appendChild(all);
  })();

  B.sections.forEach(function (s, si) {
    var v = el('section', 'view sec');
    v.id = s.view;
    if (s.qs.some(function (q) { return q.urgent; })) v.classList.add('has-urgent');
    var w = el('div', 'wrap');
    w.appendChild(el('p', 'sec-num mono', 'Блок ' + s.n + ' из ' + pad(B.sections.length)));
    w.appendChild(el('h2', '', s.title));
    if (s.lead) w.appendChild(el('p', 'sec-lead', s.lead));
    s.meta = el('p', 'sec-meta mono');
    w.appendChild(s.meta);
    s.qs.forEach(function (q) { w.appendChild(card(q)); });

    var pager = el('div', 'pager');
    var prev = el('button', 'btn quiet');
    prev.type = 'button';
    prev.textContent = '← ' + (si === 0 ? 'Начало' : B.sections[si - 1].short);
    prev.addEventListener('click', function () { go(si === 0 ? 'start' : B.sections[si - 1].view); });
    var next = el('button', 'btn primary');
    next.type = 'button';
    var nextView = si === B.sections.length - 1 ? 'send' : B.sections[si + 1].view;
    next.appendChild(doc.createTextNode(si === B.sections.length - 1 ? 'К отправке' : 'Дальше: ' + B.sections[si + 1].short));
    next.appendChild(el('span', 'ar', '→'));
    next.addEventListener('click', function () { go(nextView); });
    pager.appendChild(prev);
    pager.appendChild(next);
    w.appendChild(pager);
    v.appendChild(w);
    views[s.view] = v;
    main.appendChild(v);
  });

  function card(q) {
    var r = state.a[q.id];
    var a = el('article', 'q' + (q.urgent ? ' is-urgent' : ''));
    a.id = 'q-' + q.id.replace('.', '-');
    var hd = el('div', 'q-head');
    hd.appendChild(el('span', 'q-num mono', q.id));
    if (q.urgent) hd.appendChild(el('span', 'q-flag mono', 'До стройки'));
    var defer = el('button', 'q-defer');
    defer.type = 'button';
    defer.textContent = DEFER;
    defer.setAttribute('aria-pressed', r && r.d ? 'true' : 'false');
    defer.addEventListener('click', function () {
      var x = rec(q.id);
      x.d = !x.d;
      defer.setAttribute('aria-pressed', x.d ? 'true' : 'false');
      changed(q);
    });
    hd.appendChild(defer);
    a.appendChild(hd);
    var qt = el('h3', 'q-text', q.q);
    qt.id = a.id + '-t';
    a.appendChild(qt);
    if (q.hint) a.appendChild(el('p', 'q-hint', q.hint));
    if (q.link) {
      var lp = el('p', 'q-link');
      var la = el('a', '', q.link[0]);
      la.href = q.link[1];
      la.target = '_blank';
      la.rel = 'noopener';
      lp.appendChild(la);
      a.appendChild(lp);
    }

    q.groups.forEach(function (g, gi) {
      var box = el('div', 'g');
      if (g.label) box.appendChild(el('span', 'g-label mono', g.label + (g.multi ? ' · можно несколько' : '')));
      else if (g.multi) box.appendChild(el('span', 'g-label mono', 'Можно несколько'));
      var chips = el('div', 'chips');
      chips.setAttribute('role', 'group');
      chips.setAttribute('aria-labelledby', qt.id);
      var sel = (r && r.g && r.g[gi]) || [];
      g.opts.forEach(function (o) {
        var c = el('button', 'chip', o);
        c.type = 'button';
        c.setAttribute('aria-pressed', sel.indexOf(o) >= 0 ? 'true' : 'false');
        c.addEventListener('click', function () {
          var x = rec(q.id);
          var cur = x.g[gi] || [];
          var i = cur.indexOf(o);
          if (g.multi) {
            if (i >= 0) cur.splice(i, 1); else cur.push(o);
          } else {
            cur = i >= 0 ? [] : [o];
            var sib = chips.children;
            for (var k = 0; k < sib.length; k++) sib[k].setAttribute('aria-pressed', 'false');
          }
          x.g[gi] = cur;
          c.setAttribute('aria-pressed', cur.indexOf(o) >= 0 ? 'true' : 'false');
          changed(q);
        });
        chips.appendChild(c);
      });
      box.appendChild(chips);
      a.appendChild(box);
    });

    var t = el('textarea', 'note');
    t.rows = 1;
    t.setAttribute('aria-labelledby', qt.id);
    t.placeholder = q.ph || (q.groups.length ? 'Комментарий, если нужно' : 'Ваш ответ');
    if (r && r.t) t.value = r.t;
    t.addEventListener('input', function () {
      rec(q.id).t = t.value;
      grow(t);
      changed(q);
    });
    a.appendChild(t);
    cards[q.id] = { el: a, q: q, note: t };
    if (answered(q)) a.classList.add('answered');
    return a;
  }

  /* ---------- отправка ---------- */
  var sendView = el('section', 'view sec');
  sendView.id = 'send';
  var sendWrap = el('div', 'wrap');
  sendWrap.appendChild(el('p', 'sec-num mono', 'Финал'));
  sendWrap.appendChild(el('h2', '', 'Отправка ответов'));
  sendWrap.appendChild(el('p', 'sec-lead', SEND ? 'Нажмите «Отправить», и ответы сразу придут нам. Можно частями: позже допишете и отправите ещё раз.' : 'Приложите картинки, если есть, и отправьте нам ответы одним файлом. Можно частями: позже допишете и отправите ещё раз.'));
  var summary = el('div', 'summary');
  var missing = el('div', 'missing');
  sendWrap.appendChild(summary);
  sendWrap.appendChild(missing);

  var picsBox = el('div', 'pics');
  picsBox.appendChild(el('h3', '', 'Картинки'));
  picsBox.appendChild(el('p', '', (SEND && B.picsTextChat) || B.picsText || 'Интерьеры, которые нравятся и не нравятся. Подпишите под каждой, что в ней главное. Картинки никуда не загружаются: они уйдут вместе с ответами, когда вы нажмёте «Отправить».'));
  var fileBtn = el('label', 'btn file-btn');
  fileBtn.appendChild(doc.createTextNode('Добавить картинки'));
  var fileInput = el('input');
  fileInput.type = 'file';
  fileInput.accept = 'image/*';
  fileInput.multiple = true;
  fileBtn.appendChild(fileInput);
  if (!SEND) picsBox.appendChild(fileBtn);
  var thumbs = el('div', 'thumbs');
  picsBox.appendChild(thumbs);
  sendWrap.appendChild(picsBox);
  fileInput.addEventListener('change', function () {
    var list = fileInput.files;
    for (var i = 0; i < list.length; i++) {
      if (!/^image\//.test(list[i].type) && !/\.(jpe?g|png|heic|heif|webp|gif)$/i.test(list[i].name)) continue;
      addPic(list[i]);
    }
    fileInput.value = '';
  });
  function addPic(f) {
    var p = { file: f, url: URL.createObjectURL(f), cap: '' };
    pics.push(p);
    var t = el('div', 'thumb');
    var im = el('div', 'thumb-img');
    im.style.backgroundImage = 'url("' + p.url + '")';
    im.setAttribute('role', 'img');
    im.setAttribute('aria-label', f.name);
    t.appendChild(im);
    var cap = el('input');
    cap.type = 'text';
    cap.placeholder = 'Что здесь нравится';
    cap.setAttribute('aria-label', 'Подпись к картинке ' + f.name);
    cap.addEventListener('input', function () { p.cap = cap.value; });
    t.appendChild(cap);
    var x = el('button', 'x', '×');
    x.type = 'button';
    x.setAttribute('aria-label', 'Убрать картинку');
    x.addEventListener('click', function () {
      var i = pics.indexOf(p);
      if (i >= 0) pics.splice(i, 1);
      URL.revokeObjectURL(p.url);
      thumbs.removeChild(t);
    });
    t.appendChild(x);
    thumbs.appendChild(t);
  }

  var sendBox = el('div', 'send-box');
  sendBox.appendChild(el('h3', '', 'Отправить'));
  var sentNote = el('p', '');
  sendBox.appendChild(sentNote);
  sendBox.appendChild(el('p', '', SEND ? 'Ответы нужны нам только для вашего проекта. Если отправка не сработает, скачайте файл и пришлите его в Telegram.' : 'На телефоне кнопка «Отправить» откроет меню «Поделиться»: выберите Telegram, WhatsApp или почту и чат с нами. На компьютере файл с ответами скачается — пришлите его нам любым удобным способом.'));
  var act = el('div', 'actions');
  function actBtn(label, cls, fn) {
    var b = el('button', 'btn ' + (cls || ''), label);
    b.type = 'button';
    b.addEventListener('click', fn);
    act.appendChild(b);
    return b;
  }
  var sendBtn = actBtn('Отправить', 'primary', SEND ? sendForm : share);
  actBtn('Скопировать текст', '', function () { copy(buildText()); });
  actBtn('Скачать файл', '', function () { download(makeFile(buildText())); toast('Файл с ответами скачан'); });
  actBtn('Сохранить PDF', 'quiet', printAnswers);
  sendBox.appendChild(act);
  var fallbackBox = el('div', 'fallback');
  fallbackBox.hidden = true;
  sendBox.appendChild(fallbackBox);
  var contacts = el('ul', 'contacts');
  (B.contacts || []).forEach(function (c) {
    var li = el('li');
    li.appendChild(el('span', 'mono', c[0]));
    var a = el('a', '', c[1]);
    a.href = c[2];
    if (/^https?:/.test(c[2])) { a.target = '_blank'; a.rel = 'noopener'; }
    li.appendChild(a);
    contacts.appendChild(li);
  });
  sendBox.appendChild(contacts);
  sendWrap.appendChild(sendBox);

  if (B.next && B.next.length) {
    var nx = el('div', 'next');
    nx.appendChild(el('h2', '', 'Что дальше'));
    var ol = el('ol');
    B.next.forEach(function (n) { ol.appendChild(el('li', '', n)); });
    nx.appendChild(ol);
    sendWrap.appendChild(nx);
  }

  var reset = el('p', 'reset');
  var resetBtn = el('button', '', 'Очистить все ответы');
  resetBtn.type = 'button';
  var resetSure = el('button', 'danger', 'Да, очистить');
  resetSure.type = 'button';
  resetSure.hidden = true;
  resetBtn.addEventListener('click', function () {
    resetSure.hidden = !resetSure.hidden;
    resetBtn.textContent = resetSure.hidden ? 'Очистить все ответы' : 'Отмена';
  });
  resetSure.addEventListener('click', function () {
    state.a = {};
    state.sentAt = 0;
    try { window.localStorage.removeItem(KEY); } catch (e) {}
    window.location.hash = '#start';
    window.location.reload();
  });
  reset.appendChild(resetBtn);
  reset.appendChild(resetSure);
  sendWrap.appendChild(reset);
  sendView.appendChild(sendWrap);
  views.send = sendView;
  main.appendChild(sendView);

  var foot = el('footer', 'foot');
  var fw = el('div', 'wrap mono', 'DGC.Architects · интерьер и архитектура · dgcarh.com');
  foot.appendChild(fw);

  /* ---------- сборка страницы ---------- */
  var printBox = el('div');
  printBox.id = 'print';
  root.innerHTML = '';
  root.appendChild(head);
  root.appendChild(rail);
  root.appendChild(main);
  root.appendChild(foot);
  doc.body.appendChild(printBox);

  /* ---------- счётчики ---------- */
  function changed(q) {
    var c = cards[q.id];
    if (c) c.el.classList.toggle('answered', answered(q));
    counts();
    save();
  }
  function counts() {
    var done = 0, udone = 0;
    allQs.forEach(function (q) { if (answered(q)) { done++; if (q.urgent) udone++; } });
    countEl.textContent = done + ' / ' + allQs.length;
    barFill.style.width = Math.round(done / allQs.length * 100) + '%';
    B.sections.forEach(function (s) {
      var d = 0;
      s.qs.forEach(function (q) { if (answered(q)) d++; });
      s.done = d;
      var rc = railBtns[s.view].querySelector('.rc');
      rc.textContent = d + '/' + s.qs.length;
      railBtns[s.view].classList.toggle('done', d === s.qs.length);
      s.meta.textContent = 'Отвечено ' + d + ' из ' + s.qs.length + (s.qs.some(function (q) { return q.urgent; }) ? ' · срочных ' + s.qs.filter(function (q) { return q.urgent; }).length : '');
    });
    return { done: done, udone: udone };
  }
  function renderSummary() {
    var c = counts();
    summary.innerHTML = '';
    B.sections.forEach(function (s) {
      var row = el('div', 'sum-row' + (s.done === s.qs.length ? ' full' : ''));
      var a = el('a', '', s.n + ' ' + s.title);
      a.href = '#' + s.view;
      row.appendChild(a);
      row.appendChild(el('span', 'mono', s.done + ' из ' + s.qs.length));
      summary.appendChild(row);
    });
    var total = el('div', 'sum-row full');
    total.appendChild(el('b', '', 'Всего'));
    total.appendChild(el('span', 'mono', c.done + ' из ' + allQs.length));
    summary.appendChild(total);

    var miss = urgentQs.filter(function (q) { return !answered(q); });
    missing.innerHTML = '';
    missing.hidden = !miss.length;
    if (miss.length) {
      missing.appendChild(el('p', '', 'Срочные вопросы без ответа: ' + miss.length + ' из ' + urgentQs.length + '. Их лучше решить до стройки.'));
      miss.forEach(function (q) {
        var a = el('a', 'mono', q.id);
        a.href = '#' + q.sec.view + '/' + q.id;
        a.title = q.q;
        missing.appendChild(a);
      });
    }
    sentNote.textContent = state.sentAt ? 'Последняя отправка: ' + ddmm(new Date(state.sentAt)) + ' в ' + hhmm(new Date(state.sentAt)) + '. Можно дополнить ответы и отправить ещё раз.' : '';
    sentNote.hidden = !state.sentAt;
  }

  /* ---------- экспорт ---------- */
  function answerLines(q) {
    var r = state.a[q.id];
    var out = [];
    if (!r) return out;
    q.groups.forEach(function (g, gi) {
      var sel = r.g[gi];
      if (sel && sel.length) out.push((g.label ? g.label + ': ' : '') + sel.join('; '));
    });
    if (r.t && r.t.replace(/\s+/g, '')) out.push(r.t.trim());
    if (r.d) out.push(DEFER);
    return out;
  }
  function buildText() {
    var c = counts();
    var now = new Date();
    var L = [];
    L.push(B.title + ' — ' + lcFirst(B.object));
    L.push('DGC.Architects · заполнено ' + ddmm(now) + ' в ' + hhmm(now) + ' · отвечено ' + c.done + ' из ' + allQs.length);
    L.push('');
    B.sections.forEach(function (s) {
      L.push('==== ' + s.n + '. ' + s.title.toUpperCase() + ' ====');
      L.push('');
      s.qs.forEach(function (q) {
        L.push(q.id + (q.urgent ? ' [до стройки] ' : ' ') + q.q);
        var lines = answerLines(q);
        if (!lines.length) L.push('   — без ответа');
        lines.forEach(function (l) { L.push('   → ' + l.replace(/\n/g, '\n     ')); });
        L.push('');
      });
    });
    if (pics.length) {
      L.push('==== КАРТИНКИ ====');
      pics.forEach(function (p, i) { L.push((i + 1) + '. ' + p.file.name + (p.cap ? ' — ' + p.cap : '')); });
      L.push('');
    }
    return L.join('\n');
  }
  function fileName() { return 'DGC-oprosnyj-list-' + B.id + '-' + isoDay(new Date()) + '.txt'; }
  function makeFile(text) {
    var body = '\ufeff' + text;
    try { return new File([body], fileName(), { type: 'text/plain' }); }
    catch (e) { var b = new Blob([body], { type: 'text/plain' }); b.name = fileName(); return b; }
  }
  function download(file) {
    var url = URL.createObjectURL(file);
    var a = doc.createElement('a');
    a.href = url;
    a.download = file.name || fileName();
    a.rel = 'noopener';
    doc.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(url); if (a.parentNode) a.parentNode.removeChild(a); }, 2000);
  }
  function legacyCopy(text) {
    var t = el('textarea');
    t.value = text;
    t.setAttribute('readonly', '');
    t.style.position = 'fixed';
    t.style.top = '-1000px';
    doc.body.appendChild(t);
    t.select();
    t.setSelectionRange(0, text.length);
    var ok = false;
    try { ok = doc.execCommand('copy'); } catch (e) {}
    doc.body.removeChild(t);
    return ok;
  }
  function copy(text, quiet) {
    function done(ok) { if (!quiet) toast(ok ? 'Ответы скопированы — вставьте их в сообщение нам' : 'Не получилось скопировать. Скачайте файл.'); }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(legacyCopy(text)); });
    } else { done(legacyCopy(text)); }
  }
  function markSent() {
    state.sentAt = Date.now();
    save();
    renderSummary();
    toast('Спасибо! Ответы отправлены');
  }
  function showFallback() {
    fallbackBox.hidden = false;
    fallbackBox.textContent = 'Файл с ответами скачан, текст скопирован. Пришлите файл или вставьте текст в сообщение нам в Telegram или на почту — контакты ниже.' + (pics.length ? ' Картинки приложите к сообщению отдельно.' : '');
  }
  function share() {
    var text = buildText();
    var file = makeFile(text);
    var title = 'Ответы на опросный лист — ' + lcFirst(B.object);
    var files = [file];
    pics.forEach(function (p) { files.push(p.file); });
    var picsDropped = false;
    if (navigator.share && navigator.canShare && typeof File !== 'undefined' && file instanceof File) {
      var ok = false;
      try { ok = navigator.canShare({ files: files }); } catch (e) {}
      if (!ok && files.length > 1) {
        try { ok = navigator.canShare({ files: [file] }); } catch (e2) {}
        if (ok) { files = [file]; picsDropped = true; }
      }
      if (ok) {
        navigator.share({ files: files, title: title }).then(function () {
          markSent();
          if (picsDropped) toast('Ответы отправлены. Картинки пришлите отдельным сообщением');
        }, function (err) {
          if (err && err.name === 'AbortError') return;
          download(file); copy(text, true); showFallback();
        });
        return;
      }
    }
    if (navigator.share) {
      navigator.share({ title: title, text: text }).then(markSent, function (err) {
        if (err && err.name === 'AbortError') return;
        download(file); copy(text, true); showFallback();
      });
      return;
    }
    download(file);
    copy(text, true);
    showFallback();
  }
  function sectionText(s) {
    var L = [];
    s.qs.forEach(function (q) {
      var lines = answerLines(q);
      if (lines.length) L.push(q.id + ' ' + q.q + '\n→ ' + lines.join('\n→ '));
    });
    return L.join('\n\n');
  }
  function sendForm() {
    var c = counts();
    if (!c.done) { toast('Пока нет ни одного ответа'); return; }
    var secs = [];
    B.sections.forEach(function (s) { var t = sectionText(s); if (t) secs.push({ name: s.n + ' ' + s.title, text: t }); });
    sendBtn.disabled = true;
    sendBtn.textContent = 'Отправляем…';
    SEND({
      title: 'Опросный лист, ' + lcFirst(B.object),
      summary: 'Отвечено ' + c.done + ' из ' + allQs.length + ' · ' + ddmm(new Date()) + ' в ' + hhmm(new Date()),
      sections: secs
    }, function (ok) {
      sendBtn.disabled = false;
      sendBtn.textContent = 'Отправить';
      if (ok) {
        markSent();
        fallbackBox.hidden = false;
        fallbackBox.textContent = 'Ответы у нас, спасибо! Если захотите что-то дополнить, допишите и отправьте ещё раз.';
        return;
      }
      download(makeFile(buildText()));
      copy(buildText(), true);
      fallbackBox.hidden = false;
      fallbackBox.textContent = 'Отправить не получилось. Мы скачали файл с ответами и скопировали текст: пришлите что-то одно нам в Telegram. Ответы сохранены, можно попробовать ещё раз.';
    });
  }
  function printAnswers() {
    var c = counts();
    printBox.innerHTML = '';
    printBox.appendChild(el('h1', '', B.title + ' — ' + lcFirst(B.object)));
    var now = new Date();
    printBox.appendChild(el('p', 'p-meta', 'DGC.Architects · ' + ddmm(now) + ' · отвечено ' + c.done + ' из ' + allQs.length));
    B.sections.forEach(function (s) {
      printBox.appendChild(el('h2', '', s.n + '. ' + s.title));
      s.qs.forEach(function (q) {
        var d = el('div', 'p-q');
        var p = el('div');
        p.appendChild(el('b', '', q.id + (q.urgent ? ' · до стройки' : '')));
        p.appendChild(doc.createTextNode(q.q));
        d.appendChild(p);
        var lines = answerLines(q);
        var a = el('div', 'p-a' + (lines.length ? '' : ' none'));
        if (!lines.length) a.textContent = 'без ответа';
        lines.forEach(function (l, i) {
          if (i) a.appendChild(el('br'));
          a.appendChild(doc.createTextNode(l));
        });
        d.appendChild(a);
        printBox.appendChild(d);
      });
    });
    if (pics.length) {
      printBox.appendChild(el('h2', '', 'Картинки'));
      pics.forEach(function (p, i) { printBox.appendChild(el('div', 'p-q', (i + 1) + '. ' + p.file.name + (p.cap ? ' — ' + p.cap : ''))); });
    }
    window.print();
  }

  /* ---------- навигация ---------- */
  function firstOpenView() {
    for (var i = 0; i < B.sections.length; i++) {
      var s = B.sections[i];
      for (var k = 0; k < s.qs.length; k++) { if (!answered(s.qs[k])) return s.view; }
    }
    return 'send';
  }
  function show(view, focusId) {
    if (view !== 'urgent' && !views[view]) view = 'start';
    current = view;
    var urgent = view === 'urgent';
    doc.body.classList.toggle('only-urgent', urgent);
    Object.keys(views).forEach(function (k) {
      var on = urgent ? /^s\d+$/.test(k) && views[k].classList.contains('has-urgent') : k === view;
      views[k].hidden = !on;
    });
    if (urgentNote.parentNode) urgentNote.parentNode.removeChild(urgentNote);
    if (urgent) {
      var first = null;
      Object.keys(views).forEach(function (k) { if (!first && !views[k].hidden) first = views[k]; });
      if (first) first.firstChild.insertBefore(urgentNote, first.firstChild.firstChild);
    }
    Object.keys(railBtns).forEach(function (k) {
      if (k === view) railBtns[k].setAttribute('aria-current', 'step');
      else railBtns[k].removeAttribute('aria-current');
    });
    if (railBtns[view] && railBtns[view].scrollIntoView) {
      var rb = railBtns[view];
      var left = rb.getBoundingClientRect().left - railRow.getBoundingClientRect().left + railRow.scrollLeft;
      if (left < railRow.scrollLeft || left + rb.offsetWidth > railRow.scrollLeft + railRow.clientWidth) railRow.scrollLeft = Math.max(0, left - 20);
    }
    if (view === 'send') renderSummary();
    if (view !== 'urgent') { state.view = view; save(); }
    // высота полей считается только у видимых
    Object.keys(cards).forEach(function (id) {
      var c = cards[id];
      if (c.note.value) grow(c.note);
    });
    if (focusId && cards[focusId]) {
      var t = cards[focusId].el;
      setTimeout(function () { t.scrollIntoView(); }, 30);
    } else {
      window.scrollTo(0, 0);
    }
  }
  function go(view) {
    var h = '#' + view;
    if (window.location.hash === h) show(view);
    else window.location.hash = h;
  }
  function fromHash() {
    var h = (window.location.hash || '').replace(/^#/, '');
    var parts = h.split('/');
    var view = parts[0];
    if (!view) view = state.view && state.view !== 'start' ? state.view : 'start';
    show(view, parts[1]);
  }
  window.addEventListener('hashchange', fromHash);

  counts();
  fromHash();
  window.__dgcBriefReady = true;
})();
