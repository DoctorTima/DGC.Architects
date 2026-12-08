import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

// Мальцево · первый этаж. Координаты — метры SketchUp модели гостиной: x вправо, y вверх по плану, z вверх.
const ROOMS = [
  { id: 'hall', title: 'Прихожая и коридор', short: 'Прихожая', text: 'Вход, шкаф с ротангом, банкетка и люстра; коридор к гостиной, лестнице и гостевому санузлу.',
    zones: [[16.6, 7.3, 19.9, 11.3], [13.45, 8.4, 16.6, 10.0], [11.4, 8.4, 13.4, 13.9]], label: [18.2, 9.4] },
  { id: 'living', title: 'Гостиная', short: 'Гостиная', text: 'Диван Ribbl, рельефная стена за ТВ, подвесы над диваном, шторы из льна, радиаторы под окнами.',
    zones: [[6.15, 3.3, 13.4, 8.35]], label: [9.8, 5.6] },
  { id: 'kitchen', title: 'Кухня', short: 'Кухня', text: 'Последний вариант кухни из SketchUp: шпон дуба, акриловая столешница, барная стойка, вытяжка-цилиндр.',
    zones: [[6.15, 8.4, 9.0, 12.95]], label: [7.6, 10.8],
    note: 'В файле 08.12 варочная панель и часть шкафов сдвинуты примерно на 30 см. В 3D — это последнее положение, визуализации кухни считались по предыдущей модели с правками Влада от 08.12.' },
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
    return `<figure style="--ar:${(im.w / im.h).toFixed(4)}"><button class="shot" data-k="${k}" aria-label="Открыть: ${esc(im.cap)}"><img src="${im.thumb}" srcset="${im.thumb} 900w, ${im.src} 2400w" sizes="(max-width:760px) 100vw, 50vw" alt="${esc(im.cap)}" loading="lazy" width="${im.w}" height="${im.h}"></button>`
      + (st ? `<a class="to3d" href="#3d-${st.id}" data-stop="${st.id}">${ICON3D}в 3D · ${pad(st.n)}</a>` : '')
      + `<figcaption>${st ? `<b>${pad(st.n)}</b>` : ''}${esc(im.cap)}</figcaption></figure>`;
  }).join('');
  const n = list.length, word = n === 1 ? 'визуализация' : n < 5 ? 'визуализации' : 'визуализаций';
  return `<section class="band room" id="${r.id}"><div class="in">
    <div class="rhead"><div><h2>${esc(r.title)}</h2><div class="meta">${n} ${word} · точки есть в 3D этажа</div></div><p>${esc(r.text)}</p></div>
    <div class="shots">${figs}</div>
    ${r.note ? `<p class="note">${esc(r.note)}</p>` : ''}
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

// ================= 3D =================
const S = (x, y, z) => new THREE.Vector3(x, z, -y);          // SketchUp → three (y вверх)
const stage = $('#stage'), pinsEl = $('#pins'), hud = $('#hud'), mini = $('#mini'), hintEl = $('#hint'), waitEl = $('#wait');
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, COARSE ? 1.5 : 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NeutralToneMapping;
stage.prepend(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xE4E0D8);
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.55;
const hemi = new THREE.HemisphereLight(0xfffaf3, 0xc9bdac, 1.25); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff5e8, 1.5); sun.position.copy(S(16, -6, 14)); scene.add(sun);
const camera = new THREE.PerspectiveCamera(38, 1, 0.3, 200);
const controls = new OrbitControls(camera, renderer.domElement);
controls.screenSpacePanning = true;
controls.maxPolarAngle = Math.PI * 0.495;

const state = { mode: 'orbit', view: 'iso', ceiling: false, ceilBefore: false, stop: null, atStop: false, ready: false, loading: false, pending: null,
  pos: null, yaw: 0, pitch: 0, fz: 0, anim: null, keys: new Set(), touch: !COARSE };
const ceilNodes = [];

// ---------- сетка проходимости (5 см): R — можно идти, G — стена на высоте 1,15 м ----------
const grid = { w: 0, h: 0, d: null };
{
  const im = new Image();
  im.onload = () => {
    const c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
    const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0);
    grid.w = im.width; grid.h = im.height; grid.d = g.getImageData(0, 0, im.width, im.height).data;
  };
  im.src = 'img/walk.png';
}
function cell(x, y, ch) {
  if (!grid.d) return ch === 0 ? 1 : 0;
  const gx = Math.floor((x - GRID.x0) / GRID.c), gy = Math.floor((GRID.y1 - y) / GRID.c);
  if (gx < 0 || gy < 0 || gx >= grid.w || gy >= grid.h) return 0;
  return grid.d[(gy * grid.w + gx) * 4 + ch] > 127 ? 1 : 0;
}
const walkable = (x, y) => cell(x, y, 0) === 1;
function seeThrough(ax, ay, bx, by) {
  const d = Math.hypot(bx - ax, by - ay), n = Math.ceil(d / 0.05);
  for (let i = 2; i < n - 2; i++) { const t = i / n; if (cell(ax + (bx - ax) * t, ay + (by - ay) * t, 1)) return false; }
  return true;
}

// ---------- точки ----------
for (const s of STOPS) {
  const b = document.createElement('button');
  b.className = 'pin'; b.type = 'button'; b.hidden = true;
  b.innerHTML = `<i></i>${pad(s.n)}<span class="tip">${esc(s.cap)}</span>`;
  b.setAttribute('aria-label', `Точка ${s.n}: ${s.cap}`);
  b.addEventListener('click', (e) => { e.stopPropagation(); goStop(s.id); });
  pinsEl.appendChild(b);
  s.el = b; s.arrow = b.querySelector('i');
  s.floor = S(s.at[0], s.at[1], (s.fz || 0) + 0.02);
}
// лента с кадрами под моделью
$('#strip').innerHTML = ROOMS.map((r) => {
  const ss = STOPS.filter((s) => s.room === r.id); if (!ss.length) return '';
  return `<div class="grp"><span>${esc(r.short)}</span><div class="row">${ss.map((s) => `<button data-stop="${s.id}" aria-label="Встать в точку ${s.n}: ${esc(s.cap)}" aria-current="false"><img src="${s.thumb}" alt="" loading="lazy"><b>${pad(s.n)}</b></button>`).join('')}</div></div>`;
}).join('');
$('#strip').addEventListener('click', (e) => { const b = e.target.closest('button[data-stop]'); if (b) { focusStage(); goStop(b.dataset.stop); } });
// мини-план
{
  const g = $('.dots', mini);
  g.innerHTML = STOPS.map((s) => { const [x, y] = P(...s.at); return `<circle class="dot" cx="${x}" cy="${y}" r="18"/>`; }).join('');
}

// ---------- размер и кадр ----------
let W = 1, H = 1;
function resize() {
  const r = stage.getBoundingClientRect();
  W = Math.max(1, Math.round(r.width)); H = Math.max(1, Math.round(r.height));
  renderer.setSize(W, H, false); camera.aspect = W / H;
  if (state.mode === 'inside') camera.fov = Math.min(camera.fov, insideFov() + 6);
  camera.updateProjectionMatrix(); request();
}
new ResizeObserver(resize).observe(stage);
let raf = 0, lastT = 0;
function request() { if (!raf) raf = requestAnimationFrame(frame); }
function frame(t) {
  raf = 0;
  const dt = Math.min(0.05, lastT ? (t - lastT) / 1000 : 0.016); lastT = t;
  let more = false;
  if (state.anim) { if (state.anim(t)) more = true; else state.anim = null; }
  if (state.mode === 'inside' && state.keys.size && !state.anim) { keyWalk(dt); more = true; }
  if (state.mode === 'inside' && !state.anim) applyLook();
  for (const n of ceilNodes) n.visible = state.ceiling;
  renderer.render(scene, camera);
  placePins(); updateMini();
  if (more) request(); else lastT = 0;
}
controls.addEventListener('change', request);

// ---------- позы камеры ----------
// камера смотрит на этаж под углом el (от горизонта) с азимута az; расстояние и центр подбираются так,
// чтобы контур этажа занял кадр с полями (снизу больше — там кнопки)
function fit(el, az) {
  const e = THREE.MathUtils.degToRad(el), a = THREE.MathUtils.degToRad(az);
  const dir = S(Math.cos(e) * Math.sin(a), -Math.cos(e) * Math.cos(a), Math.sin(e)).normalize();
  const pts = [];
  for (const [x0, y0, x1, y1] of FOOT) for (const x of [x0, x1]) for (const y of [y0, y1]) for (const z of [0, 3.3]) pts.push(S(x, y, z));
  const cam = camera.clone(); cam.fov = 38; cam.updateProjectionMatrix();
  const tgt = S(11, 8.4, 1.2);
  const place = (d) => { cam.position.copy(tgt).addScaledVector(dir, d); cam.lookAt(tgt); cam.updateMatrixWorld(); };
  const ext = () => {
    let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
    for (const p of pts) { const q = p.clone().project(cam); if (q.z >= 1) return null; x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y); }
    return { x0, x1, y0, y1 };
  };
  const mx = 0.9, my = W < 700 ? 0.66 : 0.76;          // половина кадра, занятая моделью
  let d = 40;
  for (let it = 0; it < 4; it++) {
    let lo = 0.5, hi = 200;
    for (let i = 0; i < 30; i++) {
      d = (lo + hi) / 2; place(d); const b = ext();
      if (b && (b.x1 - b.x0) / 2 < mx && (b.y1 - b.y0) / 2 < my) hi = d; else lo = d;
    }
    d = hi; place(d); const b = ext();
    // сдвиг центра: модель в середине по ширине и чуть выше середины по высоте
    const cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2 - 0.1;
    const th = Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2) * d, tw = th * cam.aspect;
    const r = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), u = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
    tgt.addScaledVector(r, cx * tw).addScaledVector(u, cy * th);
  }
  place(d);
  return { pos: cam.position.clone(), tgt: tgt.clone(), fov: 38 };
}
const orbitPose = (v) => (v === 'top' ? fit(89.6, 0) : fit(50, 22));
function insideFov() {
  const need = 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(76) / 2) / Math.max(0.3, camera.aspect)) * 180 / Math.PI;
  return Math.min(92, Math.max(56, need));
}
function lookDir(yaw, pitch) {
  const y = THREE.MathUtils.degToRad(yaw), p = THREE.MathUtils.degToRad(pitch);
  return S(-Math.sin(y) * Math.cos(p), Math.cos(y) * Math.cos(p), Math.sin(p)).normalize();
}
function applyLook() {
  camera.position.copy(state.pos);
  camera.lookAt(state.pos.clone().add(lookDir(state.yaw, state.pitch)));
}
const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
// плавный перелёт: позиция, точка взгляда, угол обзора; arc — подъём над полом в середине пути
function fly(to, ms, done) {
  const p0 = camera.position.clone(), d0 = new THREE.Vector3(); camera.getWorldDirection(d0);
  const l0 = p0.clone().add(d0.multiplyScalar(to.lookDist || 6)), f0 = camera.fov;
  if (REDUCED || !ms) { camera.position.copy(to.pos); camera.fov = to.fov; camera.updateProjectionMatrix(); camera.lookAt(to.look); if (done) done(); request(); return; }
  const mid = to.arc ? p0.clone().lerp(to.pos, 0.5).add(new THREE.Vector3(0, to.arc, 0)) : null;
  let st = 0;
  state.anim = (t) => {
    if (!st) st = t;
    const k = Math.min(1, (t - st) / ms), e = ease(k);
    if (mid) {
      const a = p0.clone().multiplyScalar((1 - e) * (1 - e)), b = mid.clone().multiplyScalar(2 * (1 - e) * e), c = to.pos.clone().multiplyScalar(e * e);
      camera.position.copy(a.add(b).add(c));
    } else camera.position.lerpVectors(p0, to.pos, e);
    camera.fov = f0 + (to.fov - f0) * e; camera.updateProjectionMatrix();
    camera.lookAt(new THREE.Vector3().lerpVectors(l0, to.look, e));
    if (k >= 1) { if (done) done(); return false; }
    return true;
  };
  request();
}

// ---------- режимы ----------
function syncUI() {
  stage.dataset.mode = state.mode;
  $$('[data-ceil]', stage).forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.ceil === '1') === state.ceiling)));
  $$('[data-m]', stage).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.m === state.view)));
  $$('#strip button').forEach((b) => b.setAttribute('aria-current', String(state.mode === 'inside' && b.dataset.stop === state.stop)));
  hud.hidden = state.mode !== 'inside'; mini.hidden = state.mode !== 'inside';
  hintEl.style.opacity = 1; clearTimeout(hintT);
  hintEl.textContent = !state.ready ? '' : state.mode === 'inside'
    ? (COARSE ? 'Ведите пальцем — осмотреться, нажмите на пол — пройти' : 'Ведите мышью — осмотреться · щелчок по полу или W A S D — пройти · колесо — приближение')
    : (COARSE && !state.touch ? 'Нажмите «Управлять 3D», чтобы крутить модель' : 'Номер — встать в точку визуализации · двойной щелчок по полу — встать туда');
  const tb = $('[data-act=touch]', stage); tb.hidden = !COARSE; tb.setAttribute('aria-pressed', String(state.touch)); tb.textContent = state.touch ? 'Готово' : 'Управлять 3D';
  stage.classList.toggle('live', state.touch);
  controls.enabled = state.mode === 'orbit' && state.touch;
}
function setCeiling(on) { state.ceiling = on; syncUI(); request(); }
function goOrbit(view, instant) {
  const wasInside = state.mode === 'inside';
  state.mode = 'orbit'; state.view = view || state.view; state.stop = null; state.keys.clear();
  if (wasInside) state.ceiling = state.ceilBefore;
  camera.near = 0.3;
  const p = orbitPose(state.view);
  controls.target.copy(p.tgt);
  fly({ pos: p.pos, look: p.tgt, fov: p.fov, lookDist: 8 }, instant ? 0 : (wasInside ? 1200 : 750), () => { controls.target.copy(p.tgt); controls.update(); });
  writeHash(); syncUI();
}
function goStop(id, instant) {
  const s = stopById.get(id); if (!s || !state.ready) { state.pending = id; ensureLoad(); return; }
  const fromOrbit = state.mode !== 'inside';
  if (fromOrbit) state.ceilBefore = state.ceiling;
  state.mode = 'inside'; state.stop = id; state.atStop = true; state.ceiling = true; state.keys.clear();
  if (COARSE && !state.touch) state.touch = true;
  camera.near = 0.03;
  state.fz = s.fz || 0;
  const pos = S(s.at[0], s.at[1], state.fz + EYE);
  const yaw = s.yaw, pitch = 0;
  const look = pos.clone().add(lookDir(yaw, pitch).multiplyScalar(4));
  const dist = fromOrbit ? 0 : camera.position.distanceTo(pos);
  state.anim = null;
  fly({ pos, look, fov: insideFov(), arc: fromOrbit ? 1.0 : 0, lookDist: fromOrbit ? 8 : 4 },
    instant ? 0 : (fromOrbit ? 1500 : Math.min(1600, 500 + dist * 180)),
    () => { state.pos = pos.clone(); state.yaw = yaw; state.pitch = pitch; request(); });
  $('.hud-n', hud).textContent = `${pad(s.n)} / ${pad(STOPS.length)}`;
  $('.hud-room', hud).textContent = roomTitle[s.room];
  $('.hud-cap', hud).textContent = s.cap.replace(/^[^·]*·\s*/, '');
  const im = $('.hud-img img', hud); im.src = s.thumb; im.alt = s.cap;
  const sb = $(`#strip button[data-stop="${id}"]`);
  if (sb) { const strip = $('#strip'); strip.scrollTo({ left: Math.max(0, sb.offsetLeft - strip.clientWidth / 2 + sb.offsetWidth / 2), behavior: REDUCED ? 'auto' : 'smooth' }); }
  writeHash(); syncUI();
}
function stepStop(d) {
  const i = state.stop ? stopById.get(state.stop).n - 1 : -1;
  goStop(STOPS[(i + d + STOPS.length) % STOPS.length].id);
}
function writeHash() {
  if (!state.ready) return;
  try { history.replaceState(null, '', state.mode === 'inside' ? '#3d-' + state.stop : '#floor'); } catch (e) { /* без адреса */ }
}

// ---------- точки на экране ----------
const v = new THREE.Vector3(), v2 = new THREE.Vector3();
function placePins() {
  const inside = state.mode === 'inside' && state.pos;
  const ex = inside ? state.pos.x : 0, ey = inside ? -state.pos.z : 0;
  for (const s of STOPS) {
    let show = state.ready && !(state.anim && state.mode === 'inside');
    if (show && inside) show = !(s.id === state.stop && state.atStop) && Math.hypot(s.at[0] - ex, s.at[1] - ey) < 12 && seeThrough(ex, ey, s.at[0], s.at[1]);
    if (show) {
      v.copy(s.floor).project(camera);
      if (v.z > 1 || v.z < -1) show = false;
      else {
        const x = (v.x + 1) * W / 2, y = (1 - v.y) * H / 2;
        if (x < 14 || y < 14 || x > W - 14 || y > H - 14) show = false;
        else {
          s.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
          // стрелка — направление кадра
          v2.copy(s.floor).add(lookDir(s.yaw, 0).multiplyScalar(0.8)).project(camera);
          const ax = (v2.x + 1) * W / 2 - x, ay = (1 - v2.y) * H / 2 - y;
          const ang = Math.atan2(ay, ax) * 180 / Math.PI;
          s.arrow.style.transform = `rotate(${(ang + 90).toFixed(1)}deg) translateY(${inside ? -30 : -24}px)`;
          s.arrow.hidden = Math.hypot(ax, ay) < 4;
        }
      }
    }
    s.el.hidden = !show;
  }
}
function updateMini() {
  if (state.mode !== 'inside' || mini.hidden) return;
  const x = camera.position.x, y = -camera.position.z;
  const [px, py] = P(x, y);
  const me = $('.me', mini); me.setAttribute('cx', px); me.setAttribute('cy', py);
  camera.getWorldDirection(v);
  const ang = Math.atan2(v.z, v.x);           // в плане: x вправо, y вниз = z three
  const half = Math.min(1.2, THREE.MathUtils.degToRad(camera.fov) * camera.aspect / 2), r = 230;
  const a1 = ang - half, a2 = ang + half;
  $('.cone', mini).setAttribute('d', `M${px} ${py} L${px + r * Math.cos(a1)} ${py + r * Math.sin(a1)} A${r} ${r} 0 0 1 ${px + r * Math.cos(a2)} ${py + r * Math.sin(a2)} Z`);
}

// ---------- осмотр и ходьба ----------
let drag = null, hintT = 0;
stage.addEventListener('pointerdown', () => { clearTimeout(hintT); hintT = setTimeout(() => { hintEl.style.opacity = 0; }, 2500); });
renderer.domElement.addEventListener('pointerdown', (e) => {
  if (!state.ready) return;
  drag = { x: e.clientX, y: e.clientY, t: performance.now(), yaw: state.yaw, pitch: state.pitch, moved: false, id: e.pointerId, pts: 1 };
  if (state.mode === 'inside' && state.touch) { renderer.domElement.setPointerCapture(e.pointerId); stage.classList.add('drag'); }
});
renderer.domElement.addEventListener('pointermove', (e) => {
  if (!drag || drag.id !== e.pointerId) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  if (Math.hypot(dx, dy) > 6) drag.moved = true;
  if (state.mode === 'inside' && state.touch && !state.anim && state.pos) {
    const k = camera.fov / H;                   // градусов на пиксель
    state.yaw = drag.yaw + dx * k * 1.05;
    state.pitch = Math.max(-60, Math.min(60, drag.pitch + dy * k * 1.05));
    request();
  }
});
const endDrag = (e) => {
  if (!drag || drag.id !== e.pointerId) return;
  const d = drag; drag = null; stage.classList.remove('drag');
  if (!d.moved && performance.now() - d.t < 450 && state.mode === 'inside' && state.touch) walkToScreen(e.clientX, e.clientY);
};
renderer.domElement.addEventListener('pointerup', endDrag);
renderer.domElement.addEventListener('pointercancel', () => { drag = null; stage.classList.remove('drag'); });
renderer.domElement.addEventListener('dblclick', (e) => {
  if (state.mode !== 'orbit' || !state.ready) return;
  const hit = floorHit(e.clientX, e.clientY, 0); if (!hit) return;
  const x = hit.x, y = -hit.z;
  if (!walkable(x, y)) return;
  // ближайшая точка визуализации рядом — встаём в неё, иначе в место щелчка
  let best = null, bd = 0.9;
  for (const s of STOPS) { const d = Math.hypot(s.at[0] - x, s.at[1] - y); if (d < bd) { bd = d; best = s; } }
  if (best) { goStop(best.id); return; }
  camera.getWorldDirection(v);
  enterAt(x, y, Math.atan2(-v.x, -v.z) * 180 / Math.PI);
});
function enterAt(x, y, yaw) {
  state.ceilBefore = state.ceiling; state.mode = 'inside'; state.stop = null; state.atStop = false; state.ceiling = true; camera.near = 0.03; state.fz = 0;
  const pos = S(x, y, EYE);
  fly({ pos, look: pos.clone().add(lookDir(yaw, 0).multiplyScalar(4)), fov: insideFov(), arc: 1.0, lookDist: 8 }, 1400, () => { state.pos = pos.clone(); state.yaw = yaw; state.pitch = 0; request(); });
  $('.hud-n', hud).textContent = '—'; $('.hud-room', hud).textContent = 'Свободная точка'; $('.hud-cap', hud).textContent = 'выберите номер, чтобы встать в кадр';
  $('.hud-img img', hud).removeAttribute('src');
  syncUI();
}
function floorHit(cx, cy, z) {
  const r = renderer.domElement.getBoundingClientRect();
  const ndc = new THREE.Vector2(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
  const rc = new THREE.Raycaster(); rc.setFromCamera(ndc, camera);
  const p = new THREE.Vector3();
  return rc.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -z), p) ? p : null;
}
function walkToScreen(cx, cy) {
  if (!state.pos) return;
  const hit = floorHit(cx, cy, state.fz); if (!hit) return;
  const ax = state.pos.x, ay = -state.pos.z, bx = hit.x, by = -hit.z;
  const d = Math.hypot(bx - ax, by - ay); if (d > 14 || d < 0.15) return;
  // идём по прямой, пока пол свободен; не доходим 35 см до препятствия
  const n = Math.ceil(d / 0.05); let ok = 0, seen = walkable(ax, ay);
  for (let i = 1; i <= n; i++) {
    const t = i / n, w = walkable(ax + (bx - ax) * t, ay + (by - ay) * t);
    if (w) { seen = true; ok = t; } else if (seen) break;
  }
  if (ok < 1) ok = Math.max(0, ok - 0.3 / d);            // не упираемся в стену или мебель
  const tx = ax + (bx - ax) * ok, ty = ay + (by - ay) * ok;
  if (Math.hypot(tx - ax, ty - ay) < 0.12) return;
  const from = state.pos.clone(), to = S(tx, ty, state.fz + EYE), ms = Math.max(350, Math.hypot(tx - ax, ty - ay) / 2.2 * 1000);
  let st = 0; state.atStop = false;
  state.anim = (t) => {
    if (!st) st = t;
    const k = Math.min(1, (t - st) / ms), e = 1 - Math.pow(1 - k, 2.2);
    state.pos.lerpVectors(from, to, e); applyLook();
    return k < 1;
  };
  request();
}
function keyWalk(dt) {
  if (!state.pos) return;
  const K = state.keys; let f = 0, s = 0, turn = 0;
  if (K.has('w') || K.has('arrowup')) f += 1;
  if (K.has('s') || K.has('arrowdown')) f -= 1;
  if (K.has('d')) s += 1; if (K.has('a')) s -= 1;
  if (K.has('arrowright')) turn += 1; if (K.has('arrowleft')) turn -= 1;
  state.yaw += turn * 70 * dt;   // градусов в секунду
  if (!f && !s) return;
  const y = THREE.MathUtils.degToRad(state.yaw), speed = (K.has('shift') ? 2.6 : 1.5) * dt;
  const fx = -Math.sin(y), fy = Math.cos(y), rx = Math.cos(y), ry = Math.sin(y);
  const len = Math.hypot(f, s) || 1;
  const dx = (fx * f + rx * s) / len * speed, dy = (fy * f + ry * s) / len * speed;
  const x = state.pos.x, yy = -state.pos.z;
  const free = !walkable(x, yy);          // стоим вне сетки (у мебели) — разрешаем выйти
  let nx = x + dx, ny = yy + dy;
  if (!free && !walkable(nx, ny)) {
    if (walkable(x + dx, yy)) ny = yy; else if (walkable(x, yy + dy)) nx = x; else return;
  }
  state.pos.x = nx; state.pos.z = -ny;
  state.atStop = false;
}
const KEYS = new Set(['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'shift']);
let stageInView = false;
new IntersectionObserver((es) => { stageInView = es.some((e) => e.intersectionRatio > 0.5); }, { threshold: [0, 0.5, 1] }).observe(stage);
document.addEventListener('keydown', (e) => {
  if (lightbox.isOpen() || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
  const k = e.key.toLowerCase();
  if (state.mode === 'inside' && stageInView) {
    if (KEYS.has(k)) { state.keys.add(k); e.preventDefault(); request(); return; }
    if (k === 'escape') { goOrbit(); return; }
    if (k === 'pagedown' || k === ']') { stepStop(1); e.preventDefault(); }
    if (k === 'pageup' || k === '[') { stepStop(-1); e.preventDefault(); }
  }
});
document.addEventListener('keyup', (e) => { state.keys.delete(e.key.toLowerCase()); });
window.addEventListener('blur', () => state.keys.clear());
renderer.domElement.addEventListener('wheel', (e) => {
  if (state.mode !== 'inside') return;
  e.preventDefault();
  camera.fov = Math.min(insideFov() + 6, Math.max(28, camera.fov + e.deltaY * 0.03)); camera.updateProjectionMatrix(); request();
}, { passive: false });

// ---------- кнопки ----------
function focusStage() {
  const r = stage.getBoundingClientRect();
  if (r.top < 0 || r.bottom > innerHeight) stage.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth', block: 'center' });
}
stage.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.ceil) setCeiling(b.dataset.ceil === '1');
  if (b.dataset.m) goOrbit(b.dataset.m);
  const act = b.dataset.act;
  if (act === 'reset') goOrbit(state.view);
  if (act === 'exit') goOrbit();
  if (act === 'prev') stepStop(-1);
  if (act === 'next') stepStop(1);
  if (act === 'open' && state.stop) lightbox.open(stopById.get(state.stop).k);
  if (act === 'touch') { state.touch = !state.touch; syncUI(); }
  if (act === 'full') {
    const on = !(document.fullscreenElement === stage || stage.classList.contains('fs'));
    const req = on ? stage.requestFullscreen?.() : (document.fullscreenElement ? document.exitFullscreen?.() : null);
    Promise.resolve(req).catch(() => {}).finally(() => {
      if (on && document.fullscreenElement !== stage) stage.classList.add('fs'); else if (!on) stage.classList.remove('fs');
      if (on && COARSE) state.touch = true;
      b.textContent = on ? 'Свернуть' : 'Во весь экран'; syncUI(); setTimeout(resize, 60);
    });
  }
});
document.addEventListener('fullscreenchange', () => {
  if (!document.fullscreenElement) { stage.classList.remove('fs'); $('[data-act=full]', stage).textContent = 'Во весь экран'; }
  setTimeout(resize, 60);
});
document.addEventListener('click', (e) => {
  const a = e.target.closest('a.to3d'); if (!a) return;
  e.preventDefault();
  stage.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth', block: innerHeight > 700 ? 'center' : 'start' });
  goStop(a.dataset.stop);
});

// ---------- загрузка ----------
function progress(f) { $('.bar i', waitEl).style.width = (100 * Math.min(1, f)).toFixed(1) + '%'; }
async function ensureLoad() {
  if (state.loading) return; state.loading = true;
  const loader = new GLTFLoader();
  let plain = false;
  try { await MeshoptDecoder.ready; loader.setMeshoptDecoder(MeshoptDecoder); } catch (e) { plain = true; }
  const total = MODELS.reduce((s, m) => s + m.bytes, 0), got = new Map();
  const upd = () => progress([...got.values()].reduce((a, b) => a + b, 0) / total);
  try {
    await Promise.all(MODELS.map(async (m) => {
      const url = plain && m.plain ? m.plain : m.url;
      const g = await loader.loadAsync(url, (e) => { got.set(m.id, e.loaded * (plain ? m.bytes / (m.plainBytes || m.bytes) : 1)); upd(); });
      g.scene.traverse((o) => {
        if (o.isMesh) { (Array.isArray(o.material) ? o.material : [o.material]).forEach((mt) => { mt.side = THREE.DoubleSide; }); }
        if (/_CEIL$/i.test(o.name)) ceilNodes.push(o);
      });
      scene.add(g.scene); got.set(m.id, m.bytes); upd(); request();
    }));
  } catch (e) {
    waitEl.hidden = false; waitEl.firstChild.textContent = 'Не удалось загрузить 3D. Обновите страницу.'; console.error(e); return;
  }
  waitEl.hidden = true; state.ready = true;
  const h = /^#3d-(v\d+)$/.exec(location.hash);
  const first = state.pending || (h && h[1]);
  goOrbit('iso', true);
  if (first) setTimeout(() => goStop(first), 250);
}
resize(); syncUI();
{
  const p = orbitPose('iso'); camera.position.copy(p.pos); controls.target.copy(p.tgt); controls.update();
}
new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) ensureLoad(); }, { rootMargin: '1400px 0px' }).observe(stage);
if (/^#3d-v\d+$/.test(location.hash)) { $('#floor').scrollIntoView({ block: 'start' }); ensureLoad(); }
addEventListener('hashchange', () => {
  const m = /^#3d-(v\d+)$/.exec(location.hash);
  if (m && m[1] !== state.stop) { stage.scrollIntoView({ block: innerHeight > 700 ? 'center' : 'start' }); goStop(m[1]); }
});
