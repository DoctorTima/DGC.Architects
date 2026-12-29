// Мальцево, часть второго этажа: макет. Свет посчитан заранее и лежит в картах, поэтому здесь нет ламп.
import './tone.js';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { Reflector } from 'three/addons/objects/Reflector.js';

const S = (x, y, z) => new THREE.Vector3(x, z, -y);            // план → сцена (y вверх)
const RAD = Math.PI / 180, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ROOMBOX = { a: [[9.37, 2.8, 0], [13.37, 6.93, 3.2]], h: [[9.37, 6.99, 0], [13.37, 13.39, 3.41]], b: [[13.49, 4.41, 0], [16.62, 8.44, 3.2]], w: [[14.11, 8.56, 0], [16.02, 10.16, 3.2]], c: [[13.74, 10.28, 0], [16.62, 12.41, 3.2]] };
const PROBE = { a: [11.6, 5.0, 1.6], h: [11.6, 8.3, 1.6], b: [14.7, 6.6, 1.6], w: [15.0, 9.4, 1.6], c: [15.1, 11.2, 1.6] };
const DOORS = { glassL: { p: [10.47, 6.98], a: 88, c: [10.92, 6.98] }, glassR: { p: [12.27, 6.98], a: -88, c: [11.82, 6.98] }, bed: { p: [13.43, 8.13], a: 88, c: [13.43, 7.7] }, wardL: { p: [14.40, 8.44], a: -88, c: [14.62, 8.46] }, wardR: { p: [15.30, 8.44], a: 88, c: [15.08, 8.46] }, bathL: { p: [14.40, 10.16], a: -88, c: [14.6, 10.19] }, bathR: { p: [15.20, 10.16], a: 88, c: [15.0, 10.19] } };
const FOOT = [[9.2, 2.62, 13.6, 13.6], [13.4, 4.2, 16.8, 12.6]];
const EYE = 1.55;
// высота пола: ступени верхнего марша и площадка
export const floorZ = (x, y) => (x > 11.3 && x < 13.4 && y > 9.92 ? (y > 12.39 ? -1.65 : x < 12.36 ? -1.65 * (y - 9.92) / 2.47 : 0) : 0);

export async function create({ stage, stops, base = '', coarse = false, reduced = false, onFrame, onMode, onProgress, q = {} }) {
  const lite = coarse;
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(q.pr || Math.min(devicePixelRatio || 1, lite ? 1.75 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.CustomToneMapping; renderer.toneMappingExposure = q.exp || 1;
  const scene = new THREE.Scene(); const BG = new THREE.Color(0xE6E3DC), BGIN = new THREE.Color(0x4a3f35); scene.background = BG;
  const camera = new THREE.PerspectiveCamera(34, 1, .3, 120);
  const canvas = renderer.domElement; stage.prepend(canvas);
  const controls = new OrbitControls(camera, canvas); controls.enableDamping = false; controls.screenSpacePanning = true; controls.maxPolarAngle = Math.PI * .495; controls.minDistance = 3; controls.maxDistance = 45;
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); stage.dispatchEvent(new Event('lost')); }); canvas.addEventListener('webglcontextrestored', () => { stage.dispatchEvent(new Event('back')); request(); });

  // ---------- загрузка ----------
  const got = {}, need = { g: 9e6, l: 1.6e6 }; const prog = () => onProgress && onProgress(Math.min(1, ((got.g || 0) + (got.l || 0)) / (need.g + need.l)));
  const L = await fetch(base + 'models/light.json' + (q.v || '')).then((r) => r.json()); need.g = (lite ? L.bytes_m : L.bytes) || need.g;
  const tl = new THREE.TextureLoader(); const LM = {};
  const lm = Promise.all(['l1', 'l2', 'l3'].map((k, i) => tl.loadAsync(base + 'models/' + (lite ? k + '_s' : k) + '.webp' + (q.v || '')).then((t) => { t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.channel = 1; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; LM[k] = t; got.l = (got.l || 0) + need.l / 3; prog(); })));
  const outside = tl.loadAsync(base + 'models/outside.webp').then((t) => { t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; return t; });
  const envs = DEV && q.capture ? null : Promise.all(Object.keys(PROBE).map((k) => tl.loadAsync(base + 'models/env_' + k + '.webp' + (q.v || '')).then((t) => [k, t])));
  await MeshoptDecoder.ready; const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
  const [gltf, , OUT] = await Promise.all([loader.loadAsync(base + (lite ? 'models/floor2_m.glb' : 'models/floor2.glb') + (q.v || ''), (e) => { got.g = e.loaded; prog(); }), lm, outside]);

  // ---------- материалы ----------
  const env = {}; const waiting = [];
  // поправки цвета под визуализации: паркет теплее, плитка в душе без желтизны, ротанг темнее
  const TINT = { parquet: [1, .9, .8], 'M:_4': [1, .955, .885], 'M:_2': [1, .88, .84], 'M:_18': [1, .97, .95], 'M:Земной покров_ дерево_ разное1': [.80, .64, .60], 'M:_7': [1.12, 1.22, 1.22] };
  const ROUGH = { parquet: .42, 'M:_4': .3, 'M:_3': .34, 'M:_18': .34, 'M:_2': .34, oak: .5 };
  // отражения комнаты без её рассеянного света (он уже в карте) и с поправкой на размер комнаты
  const patch = (m, room, src) => { m.onBeforeCompile = (sh) => {
    sh.uniforms.bMin = { value: new THREE.Vector3() }; sh.uniforms.bMax = { value: new THREE.Vector3() }; sh.uniforms.bPos = { value: S(...PROBE[room]) };
    const a = S(...ROOMBOX[room][0]), b = S(...ROOMBOX[room][1]); sh.uniforms.bMin.value.copy(a).min(b); sh.uniforms.bMax.value.copy(a).max(b);
    sh.fragmentShader = sh.fragmentShader.replace('#include <envmap_physical_pars_fragment>', THREE.ShaderChunk.envmap_physical_pars_fragment.replace('reflectVec = inverseTransformDirection( reflectVec, viewMatrix );',
      'reflectVec = inverseTransformDirection( reflectVec, viewMatrix ); { vec3 wp = ( inverse( viewMatrix ) * vec4( - vViewPosition, 1.0 ) ).xyz; vec3 r1 = ( bMax - wp ) / reflectVec, r2 = ( bMin - wp ) / reflectVec; vec3 rm = max( r1, r2 ); float d = min( min( rm.x, rm.y ), rm.z ); reflectVec = normalize( wp + reflectVec * max( d, 0.0 ) - bPos ); }'))
      .replace('#include <color_fragment>', src === 'v' ? '' : '#include <color_fragment>')
      .replace('#include <lights_fragment_maps>', THREE.ShaderChunk.lights_fragment_maps.replace(/iblIrradiance \+= getIBLIrradiance\( geometryNormal \);/, src === 'v' ? `irradiance += vColor.rgb * ${(L.vmax * Math.PI).toFixed(5)};` : ''))
      .replace('void main() {', 'uniform vec3 bMin; uniform vec3 bMax; uniform vec3 bPos;\nvoid main() {');
    sh.fragmentShader = 'uniform vec3 bMin; uniform vec3 bMax; uniform vec3 bPos;\n' + sh.fragmentShader.replace('uniform vec3 bMin; uniform vec3 bMax; uniform vec3 bPos;\nvoid main() {', 'void main() {');
  }; m.customProgramCacheKey = () => 'p' + src; waiting.push([m, room]); return m; };
  const mk = (g) => { const n = g.name.split('|'), kind = n[0], key = n.slice(1, -3).join('|'), li = n[n.length - 3], side = n[n.length - 2] === 'd' ? THREE.DoubleSide : THREE.FrontSide, room = n[n.length - 1] === 'x' ? 'a' : n[n.length - 1];
    const map = g.map; if (map) map.anisotropy = lite ? 4 : 8; const c = g.color.clone().multiply(new THREE.Color(...(TINT[key] || [1, 1, 1]))), at = g.alphaTest ? { alphaTest: .5 } : {};
    const isL = li[0] === 'l', isV = li === 'v' || li === 'e'; const light = isL ? { lightMap: LM[li], lightMapIntensity: L.max[li] * Math.PI } : {};
    if (kind === 'metal') return patch(new THREE.MeshStandardMaterial({ map, color: c, metalness: 1, roughness: /handle_silver|Chrome|Metall1|никель|Nickel/i.test(key) ? .24 : .34, vertexColors: false, side, ...at }), room, 'n');
    if (kind === 'mirror') return patch(new THREE.MeshStandardMaterial({ color: 0xe6e8e8, metalness: 1, roughness: .02, side }), room, 'n');
    if (kind === 'tv') return patch(new THREE.MeshStandardMaterial({ color: 0x14110f, emissive: 0x0c0a09, metalness: 0, roughness: .34, envMapIntensity: .8, side }), room, 'n');
    if (kind === 'glass') return patch(new THREE.MeshStandardMaterial({ color: 0x000000, roughness: .04, metalness: 0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: .05 }), room, 'n');
    if (kind === 'smoked') return patch(new THREE.MeshStandardMaterial({ color: 0x0b0a09, roughness: .05, metalness: 0, transparent: true, opacity: .11, depthWrite: false, side: THREE.DoubleSide }), room, 'n');
    if (kind === 'amber') return patch(new THREE.MeshStandardMaterial({ color: 0x2a1408, emissive: 0x3b1c09, emissiveIntensity: .5, roughness: .08, metalness: 0, transparent: true, opacity: .62, depthWrite: false, side: THREE.DoubleSide }), room, 'n');
    if (kind === 'emit') { const m = new THREE.MeshBasicMaterial({ map, color: c.multiply(new THREE.Color(1, .86, .68)).multiplyScalar(key.includes('абажур') ? 1.5 : 4), side: THREE.DoubleSide }); if (/led$/.test(key)) m.color.setRGB(3, 2.7, 2.2); if (/ledm$/.test(key)) m.color.setRGB(1.5, 1.42, 1.25); return m; }
    if (kind === 'shade') return new THREE.MeshBasicMaterial({ map, color: c.multiply(new THREE.Color(1, .88, .72)).multiplyScalar(/Джут|Кант/.test(key) ? .8 : 2.1), side: THREE.DoubleSide });
    if (key === 'W:outside') return new THREE.MeshBasicMaterial({ map: OUT, color: new THREE.Color().setScalar(L.outside || 1.6), side: THREE.DoubleSide });
    if (ROUGH[key] && li !== 'e') return patch(new THREE.MeshStandardMaterial({ map, color: c, roughness: ROUGH[key], metalness: 0, vertexColors: li === 'v', side, ...light, ...at }), room, isL ? 'l' : 'v');
    const m = new THREE.MeshBasicMaterial({ map, color: c, vertexColors: isV, side, ...light, ...at }); if (li === 'v') m.color.multiplyScalar(L.vmax); return m; };
  const cache = new Map(); const parts = { ceil: [], shaft: [], outside: [], ext: [], main_a: [], main_b: [], main_w: [], main_c: [] }; const doors = {}; const mirrors = [];
  gltf.scene.updateMatrixWorld(true);
  for (const n of [...gltf.scene.children]) { const id = n.name; n.traverse((o) => { if (!o.isMesh) return; const g = o.material; if (!cache.has(g.name)) cache.set(g.name, mk(g)); o.material = cache.get(g.name); o.matrixAutoUpdate = false; if (/^(glass|smoked|amber)/.test(g.name)) o.renderOrder = 3; if (/^mirror/.test(g.name)) mirrors.push(o); });
    if (parts[id]) parts[id].push(n);
    if (id.startsWith('door_')) { const k = id.slice(5), d = DOORS[k], piv = new THREE.Group(); piv.position.copy(S(d.p[0], d.p[1], 0)); n.position.sub(piv.position); n.updateMatrix(); piv.add(n); scene.add(piv); n.traverse((o) => { o.matrixAutoUpdate = o === n; }); doors[k] = { piv, k: 0, to: 0, a: d.a * RAD, c: d.c }; } else scene.add(n); }
  // улица за окнами: осень, как на визуализациях
  { const om = new THREE.MeshBasicMaterial({ map: OUT, color: new THREE.Color().setScalar(L.outside || 1.6) }); const add = (w, h, p, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), om); m.geometry.attributes.uv.array.forEach((v, i, a) => { if (i % 2) a[i] = 1 - v; }); m.position.copy(p); m.rotation.y = ry; scene.add(m); parts.outside.push(m); }; add(5.4, 5.76, S(11.37, 1.1, 1.75), Math.PI); add(4.6, 4.9, S(15.37, 2.5, 1.75), Math.PI); add(4.2, 4.48, S(12.37, 15.2, 1.25), 0); }
  // кусок наружной стены кабинета: в исходной модели у него одна сторона
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 3.76), new THREE.MeshBasicMaterial({ color: new THREE.Color('rgb(240,233,222)').multiplyScalar(.81) })); m.position.copy(S(9.248, 5.3, 1.32)); m.rotation.y = -Math.PI / 2; scene.add(m); parts.ext.push(m); }
  // настоящие зеркала: работают, только когда мы в комнате
  const refl = []; const addMirror = (w, h, p, ry, rooms, parent) => { const r = new Reflector(new THREE.PlaneGeometry(w, h), { textureWidth: lite ? 512 : 1024, textureHeight: Math.round((lite ? 512 : 1024) * h / w), clipBias: .002, multisample: lite ? 0 : 4, shader: { name: 'M', uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null } }, vertexShader: 'uniform mat4 textureMatrix; varying vec4 vUv; void main(){ vUv = textureMatrix * vec4(position,1.); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }', fragmentShader: 'uniform sampler2D tDiffuse; varying vec4 vUv; void main(){ gl_FragColor = vec4( texture2DProj( tDiffuse, vUv ).rgb * vec3(.93,.94,.93), 1. );\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' } }); r.position.copy(p); r.rotation.y = ry; r.visible = false; r.userData.rooms = rooms; (parent || scene).add(r); if (parent) r.position.sub(parent.position); refl.push(r); };
  addMirror(1.59, .94, S(14.645, 12.324, 1.83), 0, 'c');                                       // над тумбой, смотрит в санузел
  addMirror(.45, 2.29, S(14.625, 8.506, 1.150), Math.PI, 'w', doors.wardL && doors.wardL.piv); addMirror(.45, 2.29, S(15.075, 8.506, 1.150), Math.PI, 'w', doors.wardR && doors.wardR.piv);

  // отражения: по одному снимку комнаты
  { const pm = new THREE.PMREMGenerator(renderer);
    if (DEV && q.capture) { parts.ceil.forEach((o) => { o.visible = true; }); q.cubes = {}; for (const k of Object.keys(PROBE)) { const rt = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType, generateMipmaps: false }); const cc = new THREE.CubeCamera(.05, 40, rt); cc.position.copy(S(...PROBE[k])); mirrors.forEach((o) => { o.visible = false; }); cc.update(renderer, scene); mirrors.forEach((o) => { o.visible = true; }); q.cubes[k] = rt.texture; env[k] = pm.fromCubemap(rt.texture).texture; } }
    else for (const [k, t] of await envs) { t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; env[k] = pm.fromEquirectangular(t).texture; t.dispose(); }
    waiting.forEach(([m, r]) => { m.envMap = env[r]; const ek = DEV && q.capture ? 1 : 4; if (m.envMapIntensity === 1) m.envMapIntensity = m.metalness > .5 ? 1.15 : m.roughness > .4 && !m.transparent ? .55 : 1; m.envMapIntensity *= ek; m.needsUpdate = true; }); pm.dispose(); }

  // ---------- сетка проходов ----------
  const grid = { d: null, ...L.grid }; { const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); grid.w = im.width; grid.h = im.height; grid.d = g.getImageData(0, 0, im.width, im.height).data; request(); }; im.src = base + 'models/walk.png' + (q.v || ''); }
  const cell = (x, y, ch) => { if (!grid.d) return ch === 0 ? 1 : 0; const gx = Math.floor((x - grid.x0) / grid.c), gy = Math.floor((grid.y1 - y) / grid.c); if (gx < 0 || gy < 0 || gx >= grid.w || gy >= grid.h) return ch === 1 ? 1 : 0; return grid.d[(gy * grid.w + gx) * 4 + ch] > 127 ? 1 : 0; };
  const walkable = (x, y) => cell(x, y, 0) === 1;
  const seen = (ax, ay, bx, by) => { const n = Math.ceil(Math.hypot(bx - ax, by - ay) / .05); for (let i = 2; i < n - 2; i++) { const t = i / n; if (cell(ax + (bx - ax) * t, ay + (by - ay) * t, 1)) return false; } return true; };
  const roomAt = (x, y) => (x < 13.43 ? (y < 6.96 ? 'a' : 'h') : y < 8.5 ? 'b' : y < 10.22 ? 'w' : 'c');

  // ---------- состояние и кадр ----------
  const st = { mode: 'orbit', ceil: false, stop: null, atStop: false, pos: null, yaw: 0, pitch: 0, anim: null, keys: new Set(), live: !coarse, top: false };
  let W = 1, H = 1, raf = 0, last = 0;
  const size = () => { const r = stage.getBoundingClientRect(); W = Math.max(1, Math.round(r.width)); H = Math.max(1, Math.round(r.height)); renderer.setSize(W, H, false); camera.aspect = W / H; if (st.mode === 'in') camera.fov = Math.min(camera.fov, inFov() + 6); camera.updateProjectionMatrix(); request(); };
  const request = () => { if (!raf) raf = requestAnimationFrame(frame); };
  function frame(t) { raf = 0; const dt = Math.min(.05, last ? (t - last) / 1000 : .016); last = t; let more = false;
    if (st.anim) { if (st.anim(t)) more = true; else st.anim = null; }
    if (st.mode === 'in' && st.keys.size && !st.anim) { keyWalk(dt); more = true; }
    if (st.mode === 'in' && st.pos && !st.fly) look();
    const inside = st.mode === 'in'; const cx = camera.position.x, cy = -camera.position.z, room = inside ? roomAt(cx, cy) : '';
    for (const k in doors) { const d = doors[k]; const near = inside && !st.fly && !st.atStop && Math.hypot(d.c[0] - cx, d.c[1] - cy) < 1.15; d.to = near || (inside && st.pass && st.pass.includes(k)) ? 1 : 0; if (d.k !== d.to) { const s = dt / .55; d.k = d.k < d.to ? Math.min(d.to, d.k + s) : Math.max(d.to, d.k - s); const e = d.k * d.k * (3 - 2 * d.k); d.piv.rotation.y = d.a * e; more = true; } }
    const under = camera.position.y < 3.12; parts.ceil.forEach((o) => { o.visible = st.ceil || (inside && under); }); const wet = room === 'w' || room === 'c'; parts.shaft.forEach((o) => { o.visible = inside && under && !wet && room !== 'b'; }); parts.outside.forEach((o, i) => { o.visible = inside && under && (st.fly || (!wet && (i === 1) === (room === 'b'))); });
    if (inside && !st.fly) { const op = (k) => doors[k] && doors[k].k > .001, z = room === 'h' ? 'a' : room, on = { a: z === 'a' || (z === 'b' && op('bed')), b: z === 'b' || (z === 'a' && op('bed')) || (z === 'w' && (op('wardL') || op('wardR'))), w: z === 'w' || (z === 'b' && (op('wardL') || op('wardR'))) || (z === 'c' && (op('bathL') || op('bathR'))), c: z === 'c' || (z === 'w' && (op('bathL') || op('bathR'))) }; for (const k in on) parts['main_' + k].forEach((o) => { o.visible = on[k]; }); } else for (const k of 'abwc') parts['main_' + k].forEach((o) => { o.visible = true; });
    scene.background = inside && !st.fly ? BGIN : BG; parts.ext.forEach((o) => { o.visible = !inside || st.fly; });
    refl.forEach((r) => { r.visible = inside && r.userData.rooms.includes(room); });
    renderer.render(scene, camera); if (onFrame) onFrame(api); if (more) request(); else last = 0; }
  controls.addEventListener('change', request); new ResizeObserver(size).observe(stage);

  const dirOf = (yaw, pitch) => { const y = yaw * RAD, p = pitch * RAD; return S(-Math.sin(y) * Math.cos(p), Math.cos(y) * Math.cos(p), Math.sin(p)).normalize(); };
  const look = () => { camera.position.copy(st.pos); camera.lookAt(st.pos.clone().add(dirOf(st.yaw, st.pitch))); };
  const inFov = () => clamp(2 * Math.atan(Math.tan(78 * RAD / 2) / Math.max(.3, camera.aspect)) / RAD, 54, 88);
  // макет занимает кадр с полями, снизу место для кнопок
  const fit = (el, az) => { const e = el * RAD, a = az * RAD, dir = S(Math.cos(e) * Math.sin(a), -Math.cos(e) * Math.cos(a), Math.sin(e)).normalize(); const pts = []; for (const [x0, y0, x1, y1] of FOOT) for (const x of [x0, x1]) for (const y of [y0, y1]) for (const z of [-.5, 3.3]) pts.push(S(x, y, z));
    const cam = camera.clone(); cam.fov = 34; cam.updateProjectionMatrix(); const tgt = S(13, 8, 1.2); let d = 20; const place = (k) => { cam.position.copy(tgt).addScaledVector(dir, k); cam.lookAt(tgt); cam.updateMatrixWorld(); };
    const ext = () => { let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const p of pts) { const v = p.clone().project(cam); if (v.z >= 1) return null; x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); } return [x0, x1, y0, y1]; };
    const mx = W < 700 ? .93 : .9, my = W < 700 ? .74 : .86; for (let it = 0; it < 4; it++) { let lo = .5, hi = 120; for (let i = 0; i < 28; i++) { d = (lo + hi) / 2; place(d); const b = ext(); if (b && (b[1] - b[0]) / 2 < mx && (b[3] - b[2]) / 2 < my) hi = d; else lo = d; } d = hi; place(d); const b = ext(), th = Math.tan(17 * RAD) * d, r = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), u = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1); tgt.addScaledVector(r, (b[0] + b[1]) / 2 * th * cam.aspect).addScaledVector(u, ((b[2] + b[3]) / 2 - .07) * th); } place(d); return { pos: cam.position.clone(), look: tgt.clone(), fov: 34 }; };
  const home = () => { const wide = W / H > 1.15; return st.top ? fit(89.5, wide ? -90 : 0) : fit(q.el || (wide ? 52 : 58), q.az !== undefined ? q.az : 24); };
  const ease = (k) => (k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
  const fly = (to, ms) => new Promise((ok) => { const p0 = camera.position.clone(), l0 = p0.clone().add(dirNow().multiplyScalar(to.ld || 6)), f0 = camera.fov; const end = () => { camera.position.copy(to.pos); camera.fov = to.fov; camera.updateProjectionMatrix(); camera.lookAt(to.look); st.fly = false; ok(); request(); }; if (reduced || !ms) return end(); st.fly = true; const mid = to.arc ? p0.clone().lerp(to.pos, .5).add(new THREE.Vector3(0, to.arc, 0)) : null; let s = 0;
    st.anim = (t) => { if (!s) s = t; const k = Math.min(1, (t - s) / ms), e = ease(k); if (mid) camera.position.copy(p0).multiplyScalar((1 - e) * (1 - e)).addScaledVector(mid, 2 * (1 - e) * e).addScaledVector(to.pos, e * e); else camera.position.lerpVectors(p0, to.pos, e); camera.fov = f0 + (to.fov - f0) * e; camera.updateProjectionMatrix(); camera.lookAt(l0.clone().lerp(to.look, e)); if (k >= 1) { end(); return false; } return true; }; request(); });
  const dirNow = () => { const v = new THREE.Vector3(); camera.getWorldDirection(v); return v; };
  const mode = () => { stage.dataset.mode = st.mode; controls.enabled = st.mode === 'orbit' && st.live; canvas.style.touchAction = st.live ? 'none' : 'pan-y'; if (onMode) onMode(st); };

  const orbit = async (instant) => { const was = st.mode === 'in'; st.mode = 'orbit'; st.stop = null; st.atStop = false; st.keys.clear(); camera.near = .3; mode(); const p = home(); controls.target.copy(p.look); await fly({ ...p, ld: 8 }, instant ? 0 : was ? 1200 : 700); controls.target.copy(p.look); controls.update(); };
  const goStop = async (id, instant) => { const s = stops.find((x) => x.id === id); if (!s) return; const from = st.mode !== 'in'; const px = camera.position.x, py = -camera.position.z, eye = (s.fz || 0) + (s.eye || EYE); st.mode = 'in'; st.stop = id; st.atStop = true; st.keys.clear(); camera.near = .03; camera.updateProjectionMatrix(); const pos = S(s.at[0], s.at[1], eye), yaw = s.yaw, pitch = s.pitch || 0, lk = pos.clone().add(dirOf(yaw, pitch).multiplyScalar(4)); mode();
    const same = !from && roomAt(px, py) === roomAt(...s.at) && seen(px, py, ...s.at); const go = async (ms) => fly({ pos, look: lk, fov: s.fov ? Math.min(s.fov, inFov()) : inFov(), arc: from ? .8 : 0, ld: from ? camera.position.distanceTo(controls.target) : 4 }, ms);
    if (from || same || instant || reduced) await go(instant ? 0 : from ? 1500 : 500 + camera.position.distanceTo(pos) * 180); else { stage.classList.add('dip'); await new Promise((r) => setTimeout(r, 240)); await go(0); setTimeout(() => stage.classList.remove('dip'), 60); }
    if (st.stop !== id) return; st.pos = pos.clone(); st.yaw = yaw; st.pitch = pitch; request(); };
  const enter = async (x, y, yaw) => { st.mode = 'in'; st.stop = null; st.atStop = false; camera.near = .03; mode(); const pos = S(x, y, floorZ(x, y) + EYE); await fly({ pos, look: pos.clone().add(dirOf(yaw, 0).multiplyScalar(4)), fov: inFov(), arc: .8, ld: camera.position.distanceTo(controls.target) }, 1400); st.pos = pos; st.yaw = yaw; st.pitch = 0; request(); };

  // ---------- осмотр и ходьба ----------
  let drag = null; const ray = new THREE.Raycaster();
  const floorHit = (cx, cy) => { const r = canvas.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((cx - r.left) / r.width * 2 - 1, 1 - (cy - r.top) / r.height * 2), camera); const p = new THREE.Vector3(); let z = 0, ok = null; for (let i = 0; i < 14; i++) { const h = ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -z), p); if (!h) return ok; ok = [p.x, -p.z]; const nz = floorZ(p.x, -p.z); if (Math.abs(nz - z) < .02) break; z += (nz - z) * .6; } return ok; };
  canvas.addEventListener('pointerdown', (e) => { if (!st.live) return; if (drag) { drag.multi = true; return; } drag = { x: e.clientX, y: e.clientY, t: performance.now(), yaw: st.yaw, pitch: st.pitch, id: e.pointerId, moved: false }; if (st.mode === 'in') { try { canvas.setPointerCapture(e.pointerId); } catch (_) { /* нет захвата */ } stage.classList.add('drag'); } });
  canvas.addEventListener('pointermove', (e) => { if (!drag || drag.id !== e.pointerId) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.hypot(dx, dy) > 6) drag.moved = true; if (st.mode === 'in' && !st.anim && st.pos) { const k = camera.fov / H * 1.05; st.yaw = drag.yaw + dx * k; st.pitch = clamp(drag.pitch + dy * k, -70, 70); request(); } });
  const up = (e) => { if (!drag || drag.id !== e.pointerId) return; const d = drag; drag = null; stage.classList.remove('drag'); if (!d.moved && !d.multi && performance.now() - d.t < 450 && st.mode === 'in') walkTo(e.clientX, e.clientY); };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', () => { drag = null; stage.classList.remove('drag'); });
  canvas.addEventListener('dblclick', (e) => { if (st.mode !== 'orbit' || !st.live) return; const h = floorHit(e.clientX, e.clientY); if (!h || !walkable(...h)) return; let best = null, bd = .55; for (const s of stops) { const d = Math.hypot(s.at[0] - h[0], s.at[1] - h[1]); if (d < bd) { bd = d; best = s; } } if (best) goStop(best.id); else { const v = dirNow(); enter(h[0], h[1], Math.atan2(-v.x, -v.z) / RAD); } });
  const eyeAt = (x, y) => floorZ(x, y) + EYE;
  function walkTo(cx, cy) { if (!st.pos || st.anim) return; const h = floorHit(cx, cy); if (!h) return; const ax = st.pos.x, ay = -st.pos.z, [bx, by] = h, d = Math.hypot(bx - ax, by - ay); if (d > 9 || d < .15) return; const n = Math.ceil(d / .05); let ok = 0, sn = walkable(ax, ay); for (let i = 1; i <= n; i++) { const t = i / n; if (walkable(ax + (bx - ax) * t, ay + (by - ay) * t)) { sn = true; ok = t; } else if (sn) break; } if (ok < 1) ok = Math.max(0, ok - .12 / d); if (ok * d < .12) return;
    const tx = ax + (bx - ax) * ok, ty = ay + (by - ay) * ok, z0 = st.pos.y, ms = Math.max(350, ok * d / 1.9 * 1000); let s = 0; st.atStop = false; st.stop = null; mode();
    st.anim = (t) => { if (!s) s = t; const k = Math.min(1, (t - s) / ms), e = 1 - Math.pow(1 - k, 2); const x = ax + (tx - ax) * e, y = ay + (ty - ay) * e; st.pos.set(x, z0 + (eyeAt(x, y) - z0) * Math.min(1, k * 4), -y); return k < 1; }; request(); }
  function keyWalk(dt) { if (!st.pos) return; const K = st.keys; let f = 0, s = 0, r = 0; if (K.has('w') || K.has('arrowup')) f++; if (K.has('s') || K.has('arrowdown')) f--; if (K.has('d')) s++; if (K.has('a')) s--; if (K.has('arrowright')) r++; if (K.has('arrowleft')) r--; st.yaw -= r * 70 * dt; if (!f && !s) return; const y = st.yaw * RAD, v = (K.has('shift') ? 2.4 : 1.4) * dt / (Math.hypot(f, s) || 1), dx = (-Math.sin(y) * f + Math.cos(y) * s) * v, dy = (Math.cos(y) * f + Math.sin(y) * s) * v; const x = st.pos.x, yy = -st.pos.z; let nx = x + dx, ny = yy + dy; if (walkable(x, yy) && !walkable(nx, ny)) { if (walkable(nx, yy)) ny = yy; else if (walkable(x, ny)) nx = x; else return; } st.pos.set(nx, st.pos.y + (eyeAt(nx, ny) - st.pos.y) * Math.min(1, dt * 9), -ny); if (st.atStop) { st.atStop = false; st.stop = null; mode(); } }
  canvas.addEventListener('wheel', (e) => { if (st.mode !== 'in') return; e.preventDefault(); camera.fov = clamp(camera.fov + e.deltaY * .03, 28, inFov() + 6); camera.updateProjectionMatrix(); request(); }, { passive: false });

  const v3 = new THREE.Vector3();
  const api = { T: DEV ? THREE : null, get room() { return roomAt(camera.position.x, -camera.position.z); }, st, camera, renderer, scene, size, request, orbit, goStop, seen, walkable, doors, refl, parts, W: () => W, H: () => H,
    project: (x, y, z) => { v3.copy(S(x, y, z)).project(camera); return [(v3.x + 1) * W / 2, (1 - v3.y) * H / 2, v3.z < 1 && v3.z > -1]; },
    here: () => [camera.position.x, -camera.position.z, Math.atan2(-dirNow().x, -dirNow().z), camera.fov * RAD * camera.aspect / 2],
    ceil: (on) => { st.ceil = on; request(); }, top: (on) => { st.top = on; return orbit(); }, live: (on) => { st.live = on; mode(); },
    turn: (a) => { if (st.anim) return; const v = camera.position.clone().sub(controls.target).applyAxisAngle(new THREE.Vector3(0, 1, 0), a); fly({ pos: controls.target.clone().add(v), look: controls.target.clone(), fov: camera.fov, ld: v.length() }, 450); }, zoom: (k) => { if (st.anim) return; if (st.mode === 'in') { camera.fov = clamp(camera.fov * k, 28, inFov() + 6); camera.updateProjectionMatrix(); return request(); } const v = camera.position.clone().sub(controls.target); fly({ pos: controls.target.clone().addScaledVector(v, k), look: controls.target.clone(), fov: camera.fov, ld: v.length() }, 300); },
    key: (k, on) => { if (on) { st.keys.add(k); request(); } else st.keys.delete(k); }, blur: () => st.keys.clear() };
  size(); if (renderer.compileAsync) { try { await renderer.compileAsync(scene, camera); } catch (e) { /* соберёт при показе */ } } await orbit(true); return api;
}
