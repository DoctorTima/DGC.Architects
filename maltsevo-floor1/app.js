// Мальцево · первый этаж. Координаты — метры SketchUp модели гостиной: x вправо, y вверх по плану, z вверх.
const ROOMS = [
  { id: 'hall', title: 'Прихожая и коридор', short: 'Прихожая', text: 'Вход, шкаф с ротангом, банкетка и люстра; коридор к гостиной, лестнице и гостевому санузлу.',
    zones: [[16.6, 7.3, 19.9, 11.3], [13.45, 8.4, 16.6, 10.0], [11.4, 8.4, 13.4, 13.9]], label: [18.2, 9.4] },
  { id: 'living', title: 'Гостиная', short: 'Гостиная', text: 'Диван Ribbl, рельефная стена за ТВ, подвесы над диваном, шторы из льна, радиаторы под окнами.',
    zones: [[6.15, 3.3, 13.4, 8.35]], label: [9.8, 5.6] },
  { id: 'kitchen', title: 'Кухня', short: 'Кухня', text: 'Последний вариант кухни из SketchUp: шпон дуба, акриловая столешница, барная стойка, вытяжка-цилиндр.',
    zones: [[6.15, 8.4, 9.0, 12.95]], label: [7.6, 10.8] },
  { id: 'bath', title: 'Гостевой санузел', short: 'Санузел', text: 'Травертин, медная сантехника, тумба из шпона дуба, душ за стеклом, инсталляция.',
    zones: [[13.5, 10.1, 16.6, 12.6]], label: [15.0, 11.35] },
  { id: 'terrace', title: 'Терраса', short: 'Терраса', text: 'Печь-мазанка с грилем и дровницей, стол на восемь мест, кресла, ставни, пол KERAMA MARAZZI.',
    zones: [[1.9, 4.45, 6.1, 12.2]], label: [3.9, 8.3] },
  { id: 'pantry', title: 'Кладовая при кухне', short: 'Кладовая', text: 'Холодильник Samsung, стеллажи из шпона дуба, пол из травертина. Вход из кухни.',
    zones: [[9.15, 11.45, 11.3, 13.85]], label: [10.2, 12.65] },
  { id: 'laundry', title: 'Прачечная', short: 'Прачечная', text: 'Две стиральные машины Samsung, пенал и столешница, пол и ниша из травертина.',
    zones: [[9.15, 8.45, 11.25, 11.3]], label: [10.2, 9.9] },
];
// контур этажа для кадрирования: терраса, гостиная, северный блок, прихожая
const FOOT = [[1.85, 4.38, 6.14, 12.27], [5.73, 2.88, 13.88, 8.55], [5.73, 8.2, 16.82, 13.9], [16.6, 7.19, 20.13, 11.28]];
const PLAN = { x0: 1.4, y1: 14.4, ppm: 110 };
const GRID = { x0: 1.5, y1: 14.5, c: 0.05 };
const EYE = 1.55;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = (n) => String(n).padStart(2, '0');
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const COARSE = matchMedia('(pointer:coarse)').matches;
const P = (x, y) => [(x - PLAN.x0) * PLAN.ppm, (PLAN.y1 - y) * PLAN.ppm];

(async function main() {
// ---------- данные ----------
const [renders, STOPS, MODELS] = await Promise.all(['renders.json', 'stops.json', 'models.json'].map((u) => fetch(u).then((r) => r.json())));
const ALL = [];                       // все кадры по порядку (для просмотра во весь экран)
const kOf = new Map();                // `${room}:${img}` → индекс в ALL
for (const r of ROOMS) (renders[r.id] || []).forEach((im, i) => { kOf.set(r.id + ':' + i, ALL.push({ ...im, room: r.title }) - 1); });
STOPS.forEach((s, i) => { s.n = i + 1; s.k = kOf.get(s.room + ':' + s.img); s.thumb = ALL[s.k].thumb; });
const stopOf = new Map(STOPS.map((s) => [s.room + ':' + s.img, s]));
const stopById = new Map(STOPS.map((s) => [s.id, s]));
const roomTitle = Object.fromEntries(ROOMS.map((r) => [r.id, r.title]));

// ---------- помещения ----------
const ICON3D = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="M8 1.5 14 5v6l-6 3.5L2 11V5z"/><path d="M2 5l6 3.5L14 5M8 8.5V14.5"/></svg>';
$('#rooms').innerHTML = ROOMS.map((r) => {
  const list = renders[r.id] || [];
  const figs = list.map((im, i) => {
    const k = kOf.get(r.id + ':' + i), st = stopOf.get(r.id + ':' + i);
    const ar = im.w / im.h;
    return `<figure style="--ar:${ar.toFixed(4)};flex:${(ar * 100).toFixed(1)} 1 ${Math.round(ar * 250)}px"><button class="shot" data-k="${k}" aria-label="Открыть: ${esc(im.cap)}"><img src="${im.thumb}" srcset="${im.thumb} 900w, ${im.src} 2400w" sizes="(max-width:760px) 100vw, 50vw" alt="${esc(im.cap)}" loading="lazy" width="${im.w}" height="${im.h}"></button>`
      + (st ? `<a class="to3d" href="#3d-${st.id}" data-stop="${st.id}">${ICON3D}в 3D · ${pad(st.n)}</a>` : '')
      + `<figcaption>${st ? `<b>${pad(st.n)}</b>` : ''}${esc(im.cap)}</figcaption></figure>`;
  }).join('');
  const n = list.length, word = n === 1 ? 'визуализация' : n < 5 ? 'визуализации' : 'визуализаций';
  return `<section class="band room" id="${r.id}"><div class="in">
    <div class="rhead"><div><h2>${esc(r.title)}</h2><div class="meta">${n} ${word} · точки есть в 3D этажа</div></div><p>${esc(r.text)}</p></div>
    <div class="shots">${figs}</div>
  </div></section>`;
}).join('');
$('#rooms').appendChild($('#floor'));
if (location.hash.length > 1) { const t = document.getElementById(location.hash.slice(1)) || (/^#3d-/.test(location.hash) ? $('#floor') : null); if (t) t.scrollIntoView({ block: 'start' }); }
$('#floorMeta').textContent = `${STOPS.length} точек визуализаций · без второго этажа и гостевой спальни`;

// ---------- просмотр во весь экран ----------
const lightbox = (() => {
  const lb = $('#lb'), img = $('img', lb);
  let k = 0, x0 = null;
  const show = (i) => { k = (i + ALL.length) % ALL.length; const a = ALL[k]; img.src = a.src; img.alt = a.cap; $('#lbCap').textContent = a.cap; $('#lbNum').textContent = `${k + 1} / ${ALL.length}`; };
  const open = (i) => {
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    show(i); lb.classList.add('on'); $('.x', lb).focus(); document.body.style.overflow = 'hidden';
  };
  const close = () => { lb.classList.remove('on'); document.body.style.overflow = ''; };
  document.addEventListener('click', (e) => { const b = e.target.closest('.shots .shot'); if (b) open(+b.dataset.k); });
  $('.pv', lb).onclick = () => show(k - 1); $('.nx', lb).onclick = () => show(k + 1); $('.x', lb).onclick = close;
  lb.addEventListener('click', (e) => { if (e.target === lb || e.target.tagName === 'FIGURE') close(); });
  document.addEventListener('keydown', (e) => { if (!lb.classList.contains('on')) return; if (e.key === 'Escape') close(); if (e.key === 'ArrowLeft') show(k - 1); if (e.key === 'ArrowRight') show(k + 1); });
  lb.addEventListener('pointerdown', (e) => { x0 = e.clientX; });
  lb.addEventListener('pointerup', (e) => { if (x0 !== null && Math.abs(e.clientX - x0) > 60) show(k + (e.clientX < x0 ? 1 : -1)); x0 = null; });
  return { open, isOpen: () => lb.classList.contains('on') };
})();

// ---------- подсветка раздела в шапке ----------
{
  const links = $$('.nav a'), secs = $$('section.room');
  let t = 0;
  const upd = () => {
    t = 0; const y = innerHeight * 0.45; let cur = null;
    for (const s of secs) { const r = s.getBoundingClientRect(); if (r.top <= y && r.bottom > y) cur = s.id; }
    links.forEach((a) => a.classList.toggle('on', a.hash === '#' + cur));
  };
  addEventListener('scroll', () => { if (!t) t = requestAnimationFrame(upd); }, { passive: true });
  upd();
}


// ---------- 3D: отдельный модуль; если не запустится, страница с визуализациями работает ----------
const ctx = { ROOMS, STOPS, MODELS, ALL, roomTitle, stopById, lightbox, P, FOOT, GRID, EYE, pad, esc, $, $$, REDUCED, COARSE };
import('./viewer.js?v=20261208d').then((m) => m.init(ctx)).catch((e) => {
  console.error(e);
  const w = document.getElementById('wait');
  if (w) { w.hidden = false; w.firstChild.textContent = 'На этом устройстве 3D не запустилась. Визуализации — выше на странице.'; }
});
})().catch((e) => { console.error(e); });
