/* Отвес · движок — 3D-дом, программно построенный из той же модели, что и план (OTGen v2).
   OTHouse3D.mount(el) → { update(model, finish, refit), setRoof(bool), dispose() }.
   finish: { facade:{color,kind}, roof:{color}, cover:'standing-seam'|'metal-tile'|'shingle', frames, lining, deck, plinth, apronColor, apronType }.
   Координаты: x → x, высота → y, y плана → z. */
(function () {
  'use strict';
  var V = '0.160.0', LIB = null;

  /* three.js r160 — с разрешённого CDN (jsDelivr, сборка +esm; запасной путь — unpkg ?module) */
  function libs() {
    var J = 'https://cdn.jsdelivr.net/npm/three@' + V, U = 'https://unpkg.com/three@' + V;
    var get = function (list) { return Promise.all(list.map(function (u) { return import(u); })); };
    if (!LIB) LIB = get([J + '/+esm', J + '/examples/jsm/controls/OrbitControls.js/+esm', J + '/examples/jsm/environments/RoomEnvironment.js/+esm'])
      .catch(function () { return get([U + '/build/three.module.js?module', U + '/examples/jsm/controls/OrbitControls.js?module', U + '/examples/jsm/environments/RoomEnvironment.js?module']); })
      .then(function (a) { return { T: a[0], OC: a[1].OrbitControls, RE: a[2].RoomEnvironment }; }).catch(function (e) { LIB = null; throw e; });
    return LIB;
  }
  var PLINTH = 0.3, FRAME = 0.085, EPS = 0.004;
  var FLOOR = { lk: '#C9A47C', master: '#C9A47C', bed: '#C9A47C', office: '#C9A47C', corr: '#C9A47C', entry: '#CFCBC3', bath: '#DAD8D2', ensuite: '#DAD8D2', wc: '#DAD8D2', laundry: '#DAD8D2', boiler: '#CFCBC3', storage: '#CFCBC3', dressing: '#C9A47C' };
  var FURN = { bed: '#ECE7DD', sofa: '#8E8A84', kitchen: '#E8E3D9', tall: '#E8E3D9', table: '#C8B79A', ctable: '#C8B79A', desk: '#C8B79A', chair: '#6F6A63', wardrobe: '#E2DDD3', rail: '#E2DDD3', shelf: '#C8B79A', night: '#C8B79A', shower: '#D8E2E6', wc: '#F4F4F2', sink: '#F4F4F2', washer: '#F4F4F2', boiler: '#F4F4F2', tank: '#F4F4F2', panel: '#9A958C' };

  /* процедурные текстуры: размер плитки в метрах [w,h] */
  var TEX = {};
  function texCanvas(kind) {
    var c = document.createElement('canvas'), g = c.getContext('2d'), W = 512, H = 512, i, x, y, rnd = Math.random;
    c.width = W; c.height = H; g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H);
    var size = [1, 1];
    if (kind === 'brick') {
      size = [1.04, 0.75]; var bw = W / 4, bh = H / 10;
      g.fillStyle = '#b9b4ad'; g.fillRect(0, 0, W, H);
      for (y = 0; y < 10; y++) for (x = -1; x < 5; x++) { var ox = (y % 2) * bw / 2, s = 228 + (rnd() * 27 | 0); g.fillStyle = 'rgb(' + s + ',' + s + ',' + s + ')'; g.fillRect(x * bw + ox + 3, y * bh + 3, bw - 6, bh - 6); }
    } else if (kind === 'stone') {
      size = [1.2, 1.2]; g.fillStyle = '#a9a49c'; g.fillRect(0, 0, W, H);
      for (y = 0; y < H; y += 0) { var rh = 50 + rnd() * 60; for (x = 0; x < W;) { var rw = 70 + rnd() * 120, s2 = 205 + (rnd() * 45 | 0); g.fillStyle = 'rgb(' + s2 + ',' + s2 + ',' + s2 + ')'; g.fillRect(x + 3, y + 3, Math.min(rw, W - x) - 6, rh - 6); x += rw; } y += rh; if (y > H - 30) break; }
    } else if (kind === 'standing-seam') {
      size = [0.5, 1]; var gr = g.createLinearGradient(0, 0, W, 0); gr.addColorStop(0, '#e6e6e6'); gr.addColorStop(0.5, '#ffffff'); gr.addColorStop(1, '#e9e9e9'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
      g.fillStyle = '#8f8f8f'; g.fillRect(0, 0, 14, H); g.fillStyle = '#ffffff'; g.fillRect(14, 0, 6, H);
    } else if (kind === 'metal-tile') {
      size = [0.37, 0.35];
      for (y = 0; y < H; y++) { var v = y / H, sh = v < 0.12 ? 150 + v / 0.12 * 60 : 255 - (v - 0.12) * 70; g.fillStyle = 'rgb(' + (sh | 0) + ',' + (sh | 0) + ',' + (sh | 0) + ')'; g.fillRect(0, y, W, 1); }
      for (x = 0; x < W; x++) { var u = Math.cos(x / W * Math.PI * 2) * 0.5 + 0.5; g.fillStyle = 'rgba(0,0,0,' + (u * 0.22) + ')'; g.fillRect(x, 0, 1, H); }
    } else if (kind === 'shingle') {
      size = [1, 0.43]; g.fillStyle = '#cfcfcf'; g.fillRect(0, 0, W, H);
      for (y = 0; y < 3; y++) for (x = -1; x < 5; x++) { var ox2 = (y % 2) * W / 8, s3 = 220 + (rnd() * 35 | 0); g.fillStyle = 'rgb(' + s3 + ',' + s3 + ',' + s3 + ')'; g.beginPath(); var bx = x * W / 4 + ox2, by = y * H / 3; g.moveTo(bx + 4, by); g.lineTo(bx + W / 4 - 4, by); g.lineTo(bx + W / 4 - 4, by + H / 3 * 0.7); g.lineTo(bx + W / 8, by + H / 3 - 2); g.lineTo(bx + 4, by + H / 3 * 0.7); g.closePath(); g.fill(); }
    } else if (kind === 'boards') {
      size = [1, 0.145 * 4]; for (y = 0; y < 4; y++) { var s4 = 225 + (rnd() * 30 | 0); g.fillStyle = 'rgb(' + s4 + ',' + s4 + ',' + s4 + ')'; g.fillRect(0, y * H / 4 + 3, W, H / 4 - 6); }
    } else if (kind === 'paver') {
      size = [0.4, 0.4]; g.fillStyle = '#9c9c9c'; g.fillRect(0, 0, W, H); for (y = 0; y < 2; y++) for (x = 0; x < 2; x++) { var s5 = 225 + (rnd() * 30 | 0); g.fillStyle = 'rgb(' + s5 + ',' + s5 + ',' + s5 + ')'; g.fillRect(x * W / 2 + 5, y * H / 2 + 5, W / 2 - 10, H / 2 - 10); }
    } else if (kind === 'gravel') {
      size = [0.6, 0.6]; g.fillStyle = '#d0d0d0'; g.fillRect(0, 0, W, H); for (i = 0; i < 2600; i++) { var s6 = 170 + (rnd() * 85 | 0); g.fillStyle = 'rgb(' + s6 + ',' + s6 + ',' + s6 + ')'; g.beginPath(); g.arc(rnd() * W, rnd() * H, 2 + rnd() * 5, 0, 7); g.fill(); }
    } else {
      size = [1.5, 1.5]; for (i = 0; i < 9000; i++) { var s7 = 236 + (rnd() * 19 | 0); g.fillStyle = 'rgb(' + s7 + ',' + s7 + ',' + s7 + ')'; g.fillRect(rnd() * W, rnd() * H, 2, 2); }
    }
    return { canvas: c, size: size };
  }

  function mount(el) {
    var api = { ready: false, roof: true }, T, renderer, scene, cam, ctl, group, roofGroup, ro, raf = 0, dirty = true, pending = null, cache = {}, alive = true;
    libs().then(function (Lb) {
      if (!alive) return;
      T = Lb.T;
      renderer = new T.WebGLRenderer({ antialias: true, logarithmicDepthBuffer: true, preserveDrawingBuffer: true });
      renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
      renderer.shadowMap.enabled = true; renderer.localClippingEnabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
      renderer.outputColorSpace = T.SRGBColorSpace; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
      renderer.domElement.style.cssText = 'display:block;width:100%;height:100%;touch-action:none;outline:none';
      renderer.domElement.setAttribute('aria-label', '3D-модель дома. Перетаскивайте, чтобы вращать');
      el.appendChild(renderer.domElement);
      scene = new T.Scene(); scene.background = new T.Color('#E8EBEE');
      try { var pm = new T.PMREMGenerator(renderer); scene.environment = pm.fromScene(new Lb.RE(), 0.04).texture; } catch (e) {}
      cam = new T.PerspectiveCamera(34, 1, 0.3, 300);
      ctl = new Lb.OC(cam, renderer.domElement); ctl.enableDamping = true; ctl.maxPolarAngle = Math.PI * 0.495; ctl.minDistance = 4; ctl.maxDistance = 90;
      ctl.addEventListener('change', function () { dirty = true; }); ctl.addEventListener('start', function () { api._touched = true; });
      scene.add(new T.HemisphereLight(0xfffaf2, 0x9a9182, 0.75));
      var sun = new T.DirectionalLight(0xfff4e6, 2.0); sun.position.set(-14, 24, 16); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
      var sc = sun.shadow.camera; sc.left = -24; sc.right = 24; sc.top = 24; sc.bottom = -24; sc.far = 90; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
      scene.add(sun);
      var fill = new T.DirectionalLight(0xfff3e4, 0.8); fill.position.set(16, 12, -16); scene.add(fill);
      var ground = new T.Mesh(new T.CircleGeometry(80, 64), new T.MeshStandardMaterial({ color: '#AEB4A5', roughness: 1 })); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.01; ground.receiveShadow = true; scene.add(ground); api._ground = ground;
      ro = new ResizeObserver(size); ro.observe(el); size();
      api.ready = true; api._sunL = sun; api._sun0 = sun.position.clone(); api._sunI = sun.intensity; if (api._sunV !== undefined) api.setSun(api._sunV);
      if (pending) { build(pending[0], pending[1], true); pending = null; }
      loop();
    }).catch(function (e) { api.error = e; el.innerHTML = '<div style="height:100%;display:flex;align-items:center;justify-content:center;padding:16px;text-align:center;font:14px/1.5 sans-serif;color:#6e675e">3D не загрузилось — нужен интернет (three.js грузится с CDN). План, площади и проверки работают без него.</div>'; if (api.onError) api.onError(e); });
    function size() { var w = el.clientWidth || 1, h = el.clientHeight || 1; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); if (api._bb && !api._touched) fitCam(); dirty = true; }
    /* кадр под размер окна: узкое окно отодвигает камеру; без крыши смотрим сверху, как в кукольный домик */
    function fitCam() {
      var bb = api._bb; if (!bb || !cam) return; var rad = Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z) * 1.25, asp = cam.aspect || 1.5, kf = asp < 1.45 ? Math.min(2.3, Math.pow(1.45 / asp, 0.9)) : 1, top = api.roof === false;
      rad *= kf; if (top) cam.position.set(-rad * 0.38, rad * 0.92, rad * 0.62); else cam.position.set(-rad * 0.75, rad * 0.62, rad * 0.95); ctl.target.set(0, top ? 0.4 : 1.6, 0); ctl.update(); dirty = true;
    }
    function loop() { raf = requestAnimationFrame(loop); if (ctl.update()) dirty = true; if (dirty) { renderer.render(scene, cam); dirty = false; } }
    function tex(kind) {
      if (!TEX[kind]) { var r = texCanvas(kind), t = new T.CanvasTexture(r.canvas); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; TEX[kind] = { t: t, size: r.size }; }
      return TEX[kind];
    }
    function mat(color, o, texKind) {
      var k = color + '|' + (texKind || '') + JSON.stringify(o || {});
      if (!cache[k]) {
        var m = new T.MeshStandardMaterial(Object.assign({ color: color, roughness: 0.85 }, o || {}));
        if (texKind) { var tx = tex(texKind); m.map = tx.t; m.bumpMap = tx.t; m.bumpScale = texKind === 'plaster' ? 0.4 : 1.2; m.userData.tile = tx.size; }
        cache[k] = m;
      }
      return cache[k];
    }
    /* UV в метрах для BoxGeometry: порядок граней +x,-x,+y,-y,+z,-z */
    function boxUV(geo, sx, sy, sz, tile) {
      var uv = geo.attributes.uv, dims = [[sz, sy], [sz, sy], [sx, sz], [sx, sz], [sx, sy], [sx, sy]];
      for (var f = 0; f < 6; f++) for (var i = 0; i < 4; i++) { var k = f * 4 + i; uv.setXY(k, uv.getX(k) * dims[f][0] / tile[0], uv.getY(k) * dims[f][1] / tile[1]); }
      uv.needsUpdate = true;
    }
    function worldUV(geo, c, tile) {
      var p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv;
      for (var i = 0; i < p.count; i++) {
        var x = p.getX(i) + c[0], y = p.getY(i) + c[1], z = p.getZ(i) + c[2], nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i)), u, v;
        if (ny > 0.5) { u = x; v = z; } else if (nx > 0.5) { u = z; v = y; } else { u = x; v = y; }
        uv.setXY(i, u / tile[0], v / tile[1]);
      }
      uv.needsUpdate = true;
    }
    function box(x0, h0, z0, x1, h1, z1, m, parent) {
      if (x1 - x0 < 0.001 || h1 - h0 < 0.001 || z1 - z0 < 0.001) return null;
      var geo = new T.BoxGeometry(x1 - x0, h1 - h0, z1 - z0), mm = Array.isArray(m) ? m : [m];
      var tile = null; mm.forEach(function (q) { if (q && q.userData && q.userData.tile) tile = q.userData.tile; });
      if (tile) worldUV(geo, [(x0 + x1) / 2, (h0 + h1) / 2, (z0 + z1) / 2], tile);
      var me = new T.Mesh(geo, m); me.position.set((x0 + x1) / 2, (h0 + h1) / 2, (z0 + z1) / 2); me.castShadow = true; me.receiveShadow = true; (parent || group).add(me); return me;
    }
    /* грани-многоугольники с UV в метрах: ось u — первое ребро грани */
    function faces(list, m, parent, cast) {
      var pos = [], uvs = [], tile = (m.userData && m.userData.tile) || [1, 1];
      list.forEach(function (f) {
        var p0 = new T.Vector3().fromArray(f[0]), a = new T.Vector3().fromArray(f[1]).sub(p0).normalize(), n = new T.Vector3(), b = new T.Vector3();
        for (var k = 2; k < f.length && n.lengthSq() < 1e-8; k++) n.crossVectors(a, new T.Vector3().fromArray(f[k]).sub(p0));
        n.normalize(); b.crossVectors(n, a).normalize();
        var vert = Math.abs(n.y) < 0.3, th = vert ? new T.Vector3(0, 1, 0).cross(n).normalize() : null;
        var uvOf = vert ? function (p) { var q = new T.Vector3().fromArray(p); return [q.dot(th) / tile[0], q.y / tile[1]]; } : function (p) { var d = new T.Vector3().fromArray(p).sub(p0); return [d.dot(a) / tile[0], d.dot(b) / tile[1]]; };
        for (var i = 1; i < f.length - 1; i++) [f[0], f[i], f[i + 1]].forEach(function (p) { pos.push(p[0], p[1], p[2]); var u = uvOf(p); uvs.push(u[0], u[1]); });
      });
      var geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2)); geo.computeVertexNormals();
      var me = new T.Mesh(geo, m); me.castShadow = cast !== false; me.receiveShadow = true; (parent || group).add(me); return me;
    }
    function ring(outer, inner, h0, h1, m, parent) {
      var sh = new T.Shape(outer.map(function (p) { return new T.Vector2(p[0], -p[1]); }));
      if (inner) sh.holes.push(new T.Path(inner.map(function (p) { return new T.Vector2(p[0], -p[1]); })));
      var geo = new T.ExtrudeGeometry(sh, { depth: h1 - h0, bevelEnabled: false });
      geo.rotateX(-Math.PI / 2); geo.translate(0, h0, 0);
      var tile = (m.userData && m.userData.tile) || null;
      if (tile) { var uv = geo.attributes.uv; for (var i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / tile[0], uv.getY(i) / tile[1]); }
      var me = new T.Mesh(geo, m); me.receiveShadow = true; me.castShadow = true; (parent || group).add(me); return me;
    }
    /* обрезка стен по оси y там, где их перекрывают стены по оси x (убирает мерцание в углах) */
    function trimWalls(walls) {
      var xs = walls.filter(function (w) { return w.axis === 'x'; });
      return walls.map(function (w) {
        if (w.axis === 'x') return w;
        var y0 = w.y0, y1 = w.y1;
        xs.forEach(function (o) {
          if (o.x0 > w.x0 + 0.01 || o.x1 < w.x1 - 0.01) return;
          if (o.y0 <= y0 + 0.01 && o.y1 > y0 + 0.01 && o.y1 < y1) y0 = o.y1;
          if (o.y1 >= y1 - 0.01 && o.y0 < y1 - 0.01 && o.y0 > y0) y1 = o.y0;
        });
        return Object.assign({}, w, { y0: y0, y1: y1, oy0: w.y0, oy1: w.y1 });
      });
    }
    function normVols(vols) {
      vols = vols.map(function (v) { return Object.assign({}, v, { ends: ['free', 'free'], lower: false }); });
      if (vols.length < 2) return vols;
      var near = function (a, b) { return Math.abs(a - b) < 0.06; };
      vols.filter(function (v) { return v.axis === 'x'; }).forEach(function (A) {
        [0, 1].forEach(function (side) {
          var ux = side ? A.x1 : A.x0;
          var B = vols.filter(function (v) { return v !== A && !v.dead && v.axis === 'y' && near(side ? v.x0 : v.x1, ux) && v.y0 <= A.y0 + 0.06 && v.y1 >= A.y1 - 0.06; })[0];
          if (!B) return;
          var sA = A.y1 - A.y0, sB = B.x1 - B.x0;
          if (sA <= sB + 0.01) { A.ends[side] = 'joined'; A.lower = true; return; }
          if (side) A.x1 = B.x1; else A.x0 = B.x0;
          var topP = A.y0 - B.y0 > 0.06, botP = B.y1 - A.y1 > 0.06;
          if (topP && !botP) { B.y1 = A.y0; B.ends[1] = 'joined'; B.lower = true; }
          else if (botP && !topP) { B.y0 = A.y1; B.ends[0] = 'joined'; B.lower = true; }
          else if (!topP && !botP) B.dead = true;
          else { vols.push(Object.assign({}, B, { y0: A.y1, ends: ['joined', B.ends[1]], lower: true })); B.y1 = A.y0; B.ends = [B.ends[0], 'joined']; B.lower = true; }
        });
      });
      return vols.filter(function (v) { return !v.dead; });
    }
    function shedRoof(m, R, F, mt, roofM, lining, facM, outline) {
      var st = Math.tan(Math.min(R.pitch, 15) * Math.PI / 180), e0 = F + R.eave, yMin = Math.min.apply(null, outline.map(function (p) { return p[1]; }));
      var hAt = function (y) { return e0 + (y - yMin) * st; }, th = 0.22, poly = window.OTGen.offsetPoly(outline, R.ov), tile = (roofM.userData && roofM.userData.tile) || [1, 1];
      var mk = function (dz, flip, mm) {
        var geo = new T.ShapeGeometry(new T.Shape(poly.map(function (q) { return new T.Vector2(q[0], q[1]); }))), ps = geo.attributes.position, uv = geo.attributes.uv;
        for (var i = 0; i < ps.count; i++) { var x = ps.getX(i), y = ps.getY(i); ps.setXYZ(i, x, hAt(y) + dz, y); uv.setXY(i, x / tile[0], y / tile[1]); }
        var ix = geo.index; if (flip && ix) for (var k = 0; k < ix.count; k += 3) { var b = ix.getX(k + 1); ix.setX(k + 1, ix.getX(k + 2)); ix.setX(k + 2, b); }
        geo.computeVertexNormals(); var me = new T.Mesh(geo, mm); me.castShadow = me.receiveShadow = true; roofGroup.add(me);
      };
      mk(0, true, roofM); mk(-th, false, lining);
      var ed = [], fl = [];
      for (var i = 0; i < poly.length; i++) { var a = poly[i], b = poly[(i + 1) % poly.length]; ed.push([[a[0], hAt(a[1]), a[1]], [a[0], hAt(a[1]) - th, a[1]], [b[0], hAt(b[1]) - th, b[1]], [b[0], hAt(b[1]), b[1]]]); }
      faces(ed, mat(mt.roofColor, { roughness: 0.55, metalness: 0.2, side: T.DoubleSide }), roofGroup, false);
      for (var j = 0; j < outline.length; j++) { var p = outline[j], q = outline[(j + 1) % outline.length], hp = hAt(p[1]) - th, hq = hAt(q[1]) - th; if (hp - e0 < 0.02 && hq - e0 < 0.02) continue; fl.push([[p[0], e0, p[1]], [q[0], e0, q[1]], [q[0], Math.max(e0, hq), q[1]], [p[0], Math.max(e0, hp), p[1]]]); }
      if (fl.length) faces(fl, facM, roofGroup);
      var gut = mat(mt.roofColor, { roughness: 0.45, metalness: 0.5 }), yl = Math.min.apply(null, poly.map(function (q) { return q[1]; }));
      for (var k2 = 0; k2 < poly.length; k2++) { var a2 = poly[k2], b2 = poly[(k2 + 1) % poly.length]; if (Math.abs(a2[1] - yl) < 0.01 && Math.abs(b2[1] - yl) < 0.01) box(Math.min(a2[0], b2[0]), hAt(yl) - 0.16, yl - 0.1, Math.max(a2[0], b2[0]), hAt(yl) - 0.04, yl + 0.02, gut, roofGroup); }
    }
    function roofVol(v, R, F, mt, roofM, lining, facM, out) {
      var fillL = [];
      var tn = Math.tan(R.pitch * Math.PI / 180), ov = R.ov, e = F + R.eave - (v.lower ? 0.012 : 0), along = v.axis === 'x';
      var U0 = along ? v.x0 : v.y0, U1 = along ? v.x1 : v.y1, V0 = along ? v.y0 : v.x0, V1 = along ? v.y1 : v.x1, Lv = V1 - V0, vc = (V0 + V1) / 2;
      var P = function (u, h, w) { return along ? [u, h, w] : [w, h, u]; };
      var eL = e - ov * tn, Rh = e + Lv / 2 * tn, th = 0.22, top = [], fill = [];
      if (R.type === 'flat') {
        out.flat.push(v); return;
      }
      if (R.type === 'shed') {
        var st = Math.tan(Math.min(R.pitch, 15) * Math.PI / 180), lo = e - ov * st, hi = e + (Lv + ov) * st;
        top.push([P(U0 - ov, lo, V0 - ov), P(U1 + ov, lo, V0 - ov), P(U1 + ov, hi, V1 + ov), P(U0 - ov, hi, V1 + ov)]);
        var hV1 = e + Lv * st;
        fill.push([P(U0, e, V0), P(U0, e, V1), P(U0, hV1, V1)], [P(U1, e, V1), P(U1, e, V0), P(U1, hV1, V1)], [P(U0, e, V1), P(U1, e, V1), P(U1, hV1, V1), P(U0, hV1, V1)]);
      } else {
        var ends = v.ends || ['free', 'free'], hip = R.type === 'hip', ext = Lv / 2;
        var endU = function (side) {
          var u = side ? U1 : U0, sg = side ? 1 : -1, kind = ends[side], ex = (v.extU && v.extU[side]) || 0;
          if (kind === 'joined') return { eave: u + sg * ext, ridge: u + sg * ext, gable: false };
          if (hip) return { eave: u + sg * (ov + ex), ridge: u - sg * (Lv / 2) + sg * ex, gable: false, hip: true };
          if (ex && v.extClosed) fillL.push(side ? [P(u + sg * ex, e, V0), P(u + sg * ex, e, V1), P(u + sg * ex, e + Lv / 2 * tn, vc)] : [P(u + sg * ex, e, V1), P(u + sg * ex, e, V0), P(u + sg * ex, e + Lv / 2 * tn, vc)]);
          return { eave: u + sg * (ov + ex), ridge: u + sg * (ov + ex), gable: true };
        };
        var A = endU(0), B = endU(1);
        top.push([P(A.eave, eL, V0 - ov), P(B.eave, eL, V0 - ov), P(B.ridge, Rh, vc), P(A.ridge, Rh, vc)], [P(B.eave, eL, V1 + ov), P(A.eave, eL, V1 + ov), P(A.ridge, Rh, vc), P(B.ridge, Rh, vc)]);
        if (A.hip) top.push([P(A.eave, eL, V1 + ov), P(A.eave, eL, V0 - ov), P(A.ridge, Rh, vc)]);
        if (B.hip) top.push([P(B.eave, eL, V0 - ov), P(B.eave, eL, V1 + ov), P(B.ridge, Rh, vc)]);
        if (A.gable) fill.push([P(U0, e, V1), P(U0, e, V0), P(U0, e + Lv / 2 * tn, vc)]);
        if (B.gable) fill.push([P(U1, e, V0), P(U1, e, V1), P(U1, e + Lv / 2 * tn, vc)]);
      }
      faces(top, roofM, roofGroup);
      var low = top.map(function (f) { return f.map(function (p) { return [p[0], p[1] - th, p[2]]; }); });
      faces(low.map(function (f) { return f.slice().reverse(); }), lining, roofGroup, false);
      var edges = []; top.forEach(function (f, i) { for (var k = 0; k < f.length; k++) { var a = f[k], b = f[(k + 1) % f.length], la = low[i][k], lb = low[i][(k + 1) % f.length]; edges.push([a, la, lb, b]); } });
      faces(edges, mat(mt.roofColor, { roughness: 0.55, metalness: 0.2, side: T.DoubleSide }), roofGroup, false);
      if (fill.length) faces(fill, facM, roofGroup);
      if (fillL.length) faces(fillL, lining, roofGroup);
      out.eaves.push({ v: v, along: along, e: eL, ov: ov, shed: R.type === 'shed' });
    }
    function build(m, mt, refit) {
      if (group) { scene.remove(api._holder || group); group.traverse(function (o) { if (o.geometry) o.geometry.dispose(); }); }
      group = new T.Group(); roofGroup = new T.Group(); group.add(roofGroup);
      mt = Object.assign({}, mt || {});
      if (mt.facade && typeof mt.facade === 'object') { mt.facadeKind = mt.facade.kind; mt.facade = mt.facade.color; }
      if (mt.roofColor && !mt.roof) mt.roof = mt.roofColor;
      if (mt.roofCover) mt.cover = { seam: 'standing-seam', metal: 'metal-tile', shingle: 'shingle' }[mt.roofCover] || mt.roofCover;
      if (mt.deck && typeof mt.deck === 'object') mt.deck = mt.deck.color;
      if (mt.apron && typeof mt.apron === 'object') { mt.apronType = mt.apron.type; mt.apronColor = mt.apron.color; }
      if (mt.flatCover && typeof mt.flatCover === 'object') { mt.flatId = mt.flatCover.id; mt.flatColor = mt.flatCover.color; }
      var F = PLINTH, g = m.geom, fk = mt.facadeKind === 'brick' ? 'brick' : mt.facadeKind === 'stone' ? 'stone' : 'plaster';
      var fac = mat(mt.facade || '#E8E3D8', { roughness: fk === 'plaster' ? 0.92 : 0.85 }, fk), facD = mat(mt.facade || '#E8E3D8', { roughness: fk === 'plaster' ? 0.92 : 0.85, side: T.DoubleSide }, fk), white = mat('#EFEBE4', { roughness: 0.95 });
      var frame = mat(mt.frames || '#383E42', { roughness: 0.45 }), glass = mat('#8FA6B0', { roughness: 0.04, metalness: 0.6, transparent: true, opacity: 0.45, envMapIntensity: 1.4 });
      var cover = mt.cover || 'standing-seam';
      var roofM = mat(mt.roof || '#474A51', { roughness: cover === 'shingle' ? 0.9 : 0.4, metalness: cover === 'shingle' ? 0 : 0.45, side: T.DoubleSide }, cover);
      var lining = mat(mt.lining || '#B08458', { side: T.DoubleSide }, 'boards'), plinth = mat(mt.plinth || '#8E8A83', {}, 'plaster');
      mt.roofColor = mt.roof || '#474A51';
      var outline = m.outline || [[0, 0], [m.W, 0], [m.W, m.D], [0, m.D]];
      ring(window.OTGen.offsetPoly(outline, 0.04), null, 0, F, plinth);
      if (m.apron && m.apron.w > 0.05) {
        var apM = mat(mt.apronColor || '#9A968E', { roughness: 0.95 }, mt.apronType === 'paver' || mt.apronType === 'stone' ? 'paver' : mt.apronType === 'gravel' ? 'gravel' : 'plaster');
        ring(window.OTGen.offsetPoly(outline, 0.04 + m.apron.w), window.OTGen.offsetPoly(outline, 0.04), 0, 0.05, apM);
      }
      m.rooms.forEach(function (r) { box(r.x0, F, r.y0, r.x1, F + 0.02, r.y1, mat(FLOOR[r.type] || '#CFCBC3', { roughness: 0.7 })); });
      var byWall = {}; m.openings.forEach(function (o) { (byWall[o.wall] = byWall[o.wall] || []).push(o); });
      var inPoly = window.OTGen.inPoly;
      var clipSpec = null;
      var WTOP = Math.max.apply(null, m.openings.filter(function (o) { return o.kind === 'win' && o.sill > 0.3; }).map(function (o) { return o.head; }).concat([0]));
      trimWalls(m.walls).forEach(function (w) {
        var H = w.ext ? m.roof.eave : g.ceil, ax = w.axis === 'x', a0 = ax ? w.x0 : w.y0, a1 = ax ? w.x1 : w.y1, t0 = ax ? w.y0 : w.x0, t1 = ax ? w.y1 : w.x1;
        var mats = white;
        if (w.ext) {
          var mx = (w.x0 + w.x1) / 2, my = (w.y0 + w.y1) / 2, outer;
          if (ax) outer = inPoly(outline, mx, w.y0 - 0.05) ? 4 : 5; else outer = inPoly(outline, w.x0 - 0.05, my) ? 0 : 1;
          mats = [white, white, white, white, white, white]; mats[outer] = fac; mats[2] = fac;
        }
        var seg = function (u0, u1, h0, h1) {
          if (u1 - u0 < 0.005) return; var mm = mats;
          if (w.ext) { mm = mats.slice(); var tm = (t0 + t1) / 2, oA = ax ? !inPoly(outline, u0 - 0.05, tm) : !inPoly(outline, tm, u0 - 0.05), oB = ax ? !inPoly(outline, u1 + 0.05, tm) : !inPoly(outline, tm, u1 + 0.05); if (ax) { if (oA) mm[1] = fac; if (oB) mm[0] = fac; } else { if (oA) mm[5] = fac; if (oB) mm[4] = fac; } }
          if (ax) box(u0, F + h0, t0, u1, F + h1, t1, mm); else box(t0, F + h0, u0, t1, F + h1, u1, mm);
        };
        var ops = (byWall[w.id] || []).filter(function (o) { return o.at + o.w / 2 > a0 && o.at - o.w / 2 < a1; }).sort(function (p, q) { return p.at - q.at; }), cur = a0;
        ops.forEach(function (o) {
          var u0 = Math.max(cur, o.at - o.w / 2), u1 = Math.min(a1, o.at + o.w / 2);
          if (u1 <= u0) return;
          var DT = (m.geom || {}).doorTop || 'panel', eh = o.head; if (o.kind === 'extdoor' && DT !== 'wall' && WTOP > o.head + 0.15 && WTOP < H - 0.05) eh = WTOP;
          seg(cur, u0, 0, H); seg(u0, u1, eh, H); if (o.sill > 0) seg(u0, u1, 0, o.sill);
          if (o.kind === 'win' || o.kind === 'terrace' || o.kind === 'extdoor') {
            var tm = w.ext ? (outer === 4 || outer === 0 ? t1 - 0.14 : t0 + 0.14) : (t0 + t1) / 2, fd = 0.045, s0 = o.sill, s1 = eh;
            var put = function (p0, p1, h0, h1, mm, d) { if (ax) box(p0, F + h0, tm - d, p1, F + h1, tm + d, mm); else box(tm - d, F + h0, p0, tm + d, F + h1, p1, mm); };
            put(u0, u0 + FRAME, s0, s1, frame, fd); put(u1 - FRAME, u1, s0, s1, frame, fd); put(u0 + FRAME, u1 - FRAME, s1 - FRAME, s1, frame, fd); put(u0 + FRAME, u1 - FRAME, s0, s0 + FRAME, frame, fd);
            if (o.kind === 'extdoor') {
              var dmat = mat(mt.door || '#3B3631', { roughness: 0.55 }), dtop = eh > o.head ? o.head : s1 - FRAME, DM = (m.geom || {}).doorModel || 'solid', dwd = u1 - u0 - 2 * FRAME;
              put(u0 + FRAME, u1 - FRAME, s0 + FRAME, dtop, dmat, 0.025);
              if (eh > o.head) { put(u0 + FRAME, u1 - FRAME, o.head, o.head + FRAME, frame, fd); put(u0 + FRAME, u1 - FRAME, o.head + FRAME, eh - FRAME, DT === 'glass' ? glass : dmat, DT === 'glass' ? 0.008 : 0.025); }
              if (DM === 'glass') put(u0 + FRAME + dwd * 0.6, u0 + FRAME + dwd * 0.8, s0 + 0.3, dtop - 0.25, mat('#2C343A', { roughness: 0.08, metalness: 0.35 }), 0.03);
              else if (DM === 'grooves') for (var gq = 1; gq <= 4; gq++) { var gy = s0 + FRAME + (dtop - s0 - FRAME) * gq / 5; put(u0 + FRAME + 0.08, u1 - FRAME - 0.08, gy - 0.009, gy + 0.009, mat('#1C1C1D', { roughness: 0.7 }), 0.03); }
              put(u0 + FRAME + dwd * 0.12, u0 + FRAME + dwd * 0.12 + 0.03, s0 + 0.9, s0 + 1.3, mat('#B9B7B2', { roughness: 0.3, metalness: 0.8 }), 0.05);
            }
            else {
              put(u0 + FRAME, u1 - FRAME, s0 + FRAME, s1 - FRAME, glass, 0.008);
              var nI = o.w <= 1.1 ? 0 : Math.max(2, Math.ceil(o.w / 2.6)) - 1;
              for (var k = 1; k <= nI; k++) { var xi = u0 + (u1 - u0) * k / (nI + 1); put(xi - FRAME * 0.45, xi + FRAME * 0.45, s0 + FRAME, s1 - FRAME, frame, fd * 0.9); }
              if (o.sill > 0.2 && w.ext) { var so = outer === 4 || outer === 0 ? 1 : -1, sy0 = ax ? (so > 0 ? t1 : t0 - 0.06) : 0; if (ax) box(u0 - 0.03, F + s0 - 0.04, so > 0 ? t1 - 0.02 : t0 - 0.06, u1 + 0.03, F + s0, so > 0 ? t1 + 0.06 : t0 + 0.02, frame); else box(so > 0 ? t1 - 0.02 : t0 - 0.06, F + s0 - 0.04, u0 - 0.03, so > 0 ? t1 + 0.06 : t0 + 0.02, F + s0, u1 + 0.03, frame); }
            }
          }
          cur = u1;
        });
        seg(cur, a1, 0, H);
      });
      m.furniture.forEach(function (q) {
        var c = mat(FURN[q.kind] || '#D9D3C8', { roughness: 0.75 }), h = Math.max(0.04, q.h || 0.5);
        if (q.shape === 'round') { var me = new T.Mesh(new T.CylinderGeometry((q.x1 - q.x0) / 2, (q.x1 - q.x0) / 2, h, 20), c); me.position.set((q.x0 + q.x1) / 2, F + 0.02 + h / 2, (q.y0 + q.y1) / 2); me.castShadow = me.receiveShadow = true; group.add(me); }
        else if (q.kind === 'sofa' && q.back) {
          var sg3 = new T.Group(), bk3 = q.back, hz3 = bk3[0] === 'y', bt3 = 0.2, at3 = 0.16, sc3 = (q.x0 + q.x1) / 2, sz3 = (q.y0 + q.y1) / 2, bx3 = function (a0, b0, a1, b1, h0, h1) { box(a0, F + h0, b0, a1, F + h1, b1, c, sg3); };
          bx3(q.x0 + 0.01, q.y0 + 0.01, q.x1 - 0.01, q.y1 - 0.01, 0.02, 0.42);
          if (hz3) { var yb3 = bk3 === 'y0' ? [q.y0, q.y0 + bt3] : [q.y1 - bt3, q.y1]; bx3(q.x0, yb3[0], q.x1, yb3[1], 0.42, 0.8); bx3(q.x0, q.y0, q.x0 + at3, q.y1, 0.42, 0.62); bx3(q.x1 - at3, q.y0, q.x1, q.y1, 0.42, 0.62); }
          else { var xb3 = bk3 === 'x0' ? [q.x0, q.x0 + bt3] : [q.x1 - bt3, q.x1]; bx3(xb3[0], q.y0, xb3[1], q.y1, 0.42, 0.8); bx3(q.x0, q.y0, q.x1, q.y0 + at3, 0.42, 0.62); bx3(q.x0, q.y1 - at3, q.x1, q.y1, 0.42, 0.62); }
          if (q.ang) { sg3.children.forEach(function (ch3) { ch3.position.x -= sc3; ch3.position.z -= sz3; }); sg3.position.set(sc3, 0, sz3); sg3.rotation.y = -q.ang * Math.PI / 180; }
          group.add(sg3);
        }
        else { var fm = box(q.x0 + 0.01, F + 0.02 + EPS, q.y0 + 0.01, q.x1 - 0.01, F + h, q.y1 - 0.01, c); if (fm && q.ang) fm.rotation.y = -q.ang * Math.PI / 180; }
      });
      var R = m.roof, outR = { flat: [], eaves: [], cuts: [] };
      var vols0 = R.vols || [{ x0: 0, y0: 0, x1: m.W, y1: m.D, axis: R.axis, ends: ['free', 'free'] }];
      var VL = R.type === 'flat' || R.type === 'shed' ? vols0 : normVols(vols0), TP = m.terrace && window.OTGen.terRoofPlan ? window.OTGen.terRoofPlan(m, VL) : null;
      if (TP && TP.mode === 'main' && TP.kind === 'eave') { var F0 = TP.face, v0 = F0.v, a0 = F0.a === 'y', U0c = a0 ? v0.x0 : v0.y0, U1c = a0 ? v0.x1 : v0.y1; outR.cuts.push({ v: v0, s: F0.s === 0 ? 0 : 1, u0: Math.max(U0c - R.ov, F0.u0 - 0.25), u1: Math.min(U1c + R.ov, F0.u1 + 0.25) }); }
      if (TP && TP.mode === 'main' && TP.kind === 'end') { var fv = TP.face.v; fv.extU = fv.extU || {}; fv.extU[TP.face.s] = Math.abs(TP.face.outer - TP.face.fc) + 0.1; fv.extClosed = (m.geom || {}).terGable === 'closed'; }
      if (R.type === 'shed') shedRoof(m, R, F, mt, roofM, lining, facD, outline);
      else VL.forEach(function (v) { roofVol(v, R, F, mt, roofM, lining, facD, outR); });
      if (R.type === 'flat') {
        var e = F + R.eave, memb = mat(mt.flatColor || '#4B4C4E', { roughness: 0.95 }, mt.flatId === 'gravel' ? 'gravel' : null);
        var cap = mat(mt.roofColor, { roughness: 0.5, metalness: 0.4 });
        if ((m.geom || {}).flatEdge === 'eaves') {
          var fov = Math.max(0.3, R.ov), po = window.OTGen.offsetPoly(outline, fov);
          ring(po, null, e, e + 0.02, lining, roofGroup); ring(po, null, e + 0.02, e + 0.32, cap, roofGroup); ring(window.OTGen.offsetPoly(outline, fov - 0.04), null, e + 0.32, e + 0.335, memb, roofGroup);
        } else {
          ring(window.OTGen.offsetPoly(outline, 0.1), null, e, e + 0.25, fac, roofGroup);
          ring(window.OTGen.offsetPoly(outline, 0.1), window.OTGen.offsetPoly(outline, -0.15), e + 0.25, e + 0.55, fac, roofGroup);
          ring(window.OTGen.offsetPoly(outline, -0.15), null, e + 0.25, e + 0.27, memb, roofGroup);
          ring(window.OTGen.offsetPoly(outline, 0.13), window.OTGen.offsetPoly(outline, -0.18), e + 0.55, e + 0.58, cap, roofGroup);
        }
      } else {
        var gut = mat(mt.roofColor, { roughness: 0.45, metalness: 0.5 });
        outR.eaves.forEach(function (q) {
          var v = q.v, ov = q.ov, y = q.e - 0.08;
          var lines = q.along ? [[v.x0 - ov, v.y0 - ov - 0.07, v.x1 + ov, v.y0 - ov + 0.03], [v.x0 - ov, v.y1 + ov - 0.03, v.x1 + ov, v.y1 + ov + 0.07]] : [[v.x0 - ov - 0.07, v.y0 - ov, v.x0 - ov + 0.03, v.y1 + ov], [v.x1 + ov - 0.03, v.y0 - ov, v.x1 + ov + 0.07, v.y1 + ov]];
          if (q.shed) lines = lines.slice(0, 1);
          var cut = outR.cuts.filter(function (cc) { return cc.v === v; })[0];
          if (cut) { var cl = lines[cut.s]; lines = lines.filter(function (l, i) { return i !== cut.s; }); var ia = q.along ? 0 : 1, ib = q.along ? 2 : 3; [[cl[ia], cut.u0], [cut.u1, cl[ib]]].forEach(function (pp) { if (pp[1] - pp[0] > 0.1) { var n = cl.slice(); n[ia] = pp[0]; n[ib] = pp[1]; lines.push(n); } }); }
          lines.forEach(function (l) { box(l[0], y - 0.1, l[1], l[2], y, l[3], gut, roofGroup); });
        });
      }
      if (m.terrace) {
        var tr = m.terrace, deck = mat(mt.deck || '#9B6E46', { roughness: 0.85 }, 'boards');
        box(tr.x0, 0, tr.y0, tr.x1, F - 0.03, tr.y1, deck);
        var n0Main = roofGroup.children.length, postM = mat(mt.lining || '#B08458'), FC = TP && TP.face, slab = function (top) { faces(top, roofM, roofGroup); var low = top.map(function (f) { return f.map(function (p) { return [p[0], p[1] - 0.22, p[2]]; }); }); faces(low.map(function (f) { return f.slice().reverse(); }), lining, roofGroup, false); var ed2 = []; top.forEach(function (f, i) { for (var k = 0; k < f.length; k++) ed2.push([f[k], low[i][k], low[i][(k + 1) % f.length], f[(k + 1) % f.length]]); }); faces(ed2, mat(mt.roofColor, { roughness: 0.55, metalness: 0.2, side: T.DoubleSide }), roofGroup, false); };
        var post = function (a, w, h) { var pt = FC.a === 'y' ? [a, w] : [w, a]; box(pt[0] - 0.08, F - 0.03, pt[1] - 0.08, pt[0] + 0.08, h, pt[1] + 0.08, postM); };
        var postsAlong = function (w, hf) {
          var alg = FC.a === 'y' ? 'x' : 'y', spans = [], lo = FC.u0 + 0.2, hi = FC.u1 - 0.2;
          m.openings.forEach(function (o) { var ww = m.walls.filter(function (x) { return x.id === o.wall; })[0]; if (!ww || !ww.ext || ww.axis !== alg) return; var cc = FC.a === 'y' ? (ww.y0 + ww.y1) / 2 : (ww.x0 + ww.x1) / 2; if (Math.abs(cc - FC.fc) > 0.6) return; spans.push([o.at - o.w / 2 - 0.12, o.at + o.w / 2 + 0.12]); });
          var n = Math.max(2, Math.ceil((hi - lo) / 3.6) + 1), ps = [];
          for (var i = 0; i < n; i++) { var a = lo + (hi - lo) * i / (n - 1); spans.forEach(function (sp) { if (a > sp[0] && a < sp[1]) a = (a - sp[0] < sp[1] - a) ? sp[0] : sp[1]; }); ps.push(Math.min(hi, Math.max(lo, a))); }
          ps.sort(function (p, q) { return p - q; }); var out = []; ps.forEach(function (a) { if (!out.length || a - out[out.length - 1] > 0.6) out.push(a); });
          out.forEach(function (a) { post(a, w, hf(a)); });
        };
        if (tr.covered && TP && TP.mode === 'main' && TP.kind === 'eave') {
          var fv2 = FC.v, al2 = FC.a === 'y', tn2 = Math.tan(R.pitch * Math.PI / 180), ovr = TP.dB != null ? TP.dB : R.ov, ovF = R.ov, e2 = F + R.eave, eL2 = e2 - ovr * tn2, sg2 = FC.sg, wS = FC.fc + sg2 * ovr, wO = FC.outer + sg2 * 0.35, hO = eL2 - Math.abs(wO - wS) * TP.k;
          var U0b = al2 ? fv2.x0 : fv2.y0, U1b = al2 ? fv2.x1 : fv2.y1, ua = Math.max(U0b - ovF, FC.u0 - 0.25), ub = Math.min(U1b + ovF, FC.u1 + 0.25);
          if (ovr < ovF - 0.02) clipSpec = { a: FC.a, sg: sg2, wB: wS - sg2 * 0.01, u0: ua, u1: ub, n: n0Main };
          var PP = function (u, h, w) { return FC.a === 'y' ? [u, h, w] : [w, h, u]; };
          slab([[PP(ua, hO, wO), PP(ub, hO, wO), PP(ub, eL2, wS), PP(ua, eL2, wS)]]);
          var gb = PP(ua, 0, wO + sg2 * 0.05), ge = PP(ub, 0, wO - sg2 * 0.05); box(Math.min(gb[0], ge[0]), hO - 0.18, Math.min(gb[2], ge[2]), Math.max(gb[0], ge[0]), hO - 0.08, Math.max(gb[2], ge[2]), mat(mt.roofColor, { roughness: 0.45, metalness: 0.5 }), roofGroup);
          var wP = FC.outer - sg2 * 0.2, dP = Math.abs(wP - FC.fc), hP = dP <= ovr ? e2 - dP * tn2 - 0.25 : eL2 - (dP - ovr) * TP.k - 0.25; postsAlong(wP, function () { return hP; });
        } else if (tr.covered && TP && TP.mode === 'main' && TP.kind === 'end') {
          var e3 = F + R.eave, wP3 = FC.outer - FC.sg * 0.2; postsAlong(wP3, function () { return e3 - 0.2; });
          var bA = FC.a === 'y' ? [FC.u0 - 0.1, wP3 - 0.1, FC.u1 + 0.1, wP3 + 0.1] : [wP3 - 0.1, FC.u0 - 0.1, wP3 + 0.1, FC.u1 + 0.1]; box(bA[0], e3 - 0.22, bA[1], bA[2], e3, bA[3], postM, roofGroup);
        } else if (tr.covered && R.type === 'flat' && TP && TP.want !== 'main' && FC) {
          var ha = F + 2.75, rc = { x0: tr.x0 - 0.1, y0: tr.y0 - 0.1, x1: tr.x1 + 0.1, y1: tr.y1 + 0.1 }; rc[FC.a + (FC.sg < 0 ? '1' : '0')] = FC.fc;
          box(rc.x0, ha, rc.y0, rc.x1, ha + 0.22, rc.y1, [fac, fac, mat(mt.flatColor || '#4B4C4E', { roughness: 0.95 }), lining, fac, fac], roofGroup);
          postsAlong(FC.outer - FC.sg * 0.2, function () { return ha; });
        } else if (tr.covered && R.type === 'flat') {
          var ef = F + R.eave, sl = tr.side === 'east' ? [m.W - 0.02, tr.y0 - 0.1, tr.x1 + 0.1, tr.y1 + 0.1] : [tr.x0 - 0.1, tr.y0 - 0.1, tr.x1 + 0.1, 0.02];
          if (FC) { sl = [tr.x0 - 0.1, tr.y0 - 0.1, tr.x1 + 0.1, tr.y1 + 0.1]; if (FC.a === 'x') { if (FC.sg < 0) sl[2] = FC.fc + 0.1; else sl[0] = FC.fc - 0.1; } else { if (FC.sg < 0) sl[3] = FC.fc + 0.1; else sl[1] = FC.fc - 0.1; } }
          var topM = mat(mt.flatColor || '#4B4C4E', { roughness: 0.95 }, mt.flatId === 'gravel' ? 'gravel' : null), capM = mat(mt.roofColor, { roughness: 0.5, metalness: 0.4 });
          if ((m.geom || {}).flatEdge === 'eaves') { var fo2 = Math.max(0.3, R.ov); box(sl[0] - fo2, ef, sl[1] - fo2, sl[2] + fo2, ef + 0.32, sl[3] + fo2, [capM, capM, topM, lining, capM, capM], roofGroup); }
          else { box(sl[0], ef, sl[1], sl[2], ef + 0.55, sl[3], [fac, fac, topM, lining, fac, fac], roofGroup); box(sl[0] - 0.03, ef + 0.55, sl[1] - 0.03, sl[2] + 0.03, ef + 0.58, sl[3] + 0.03, [capM, capM, capM, capM, capM, capM], roofGroup); }
          if (FC) postsAlong(FC.outer - FC.sg * 0.2, function () { return ef; });
          else { var pf = tr.corner ? [[tr.x0 + 0.2, tr.y0 + 0.2]] : tr.side === 'north' ? [[tr.x0 + 0.2, tr.y0 + 0.2], [tr.x1 - 0.2, tr.y0 + 0.2]] : [[tr.x1 - 0.2, tr.y0 + 0.2], [tr.x1 - 0.2, tr.y1 - 0.2]]; pf.forEach(function (q) { box(q[0] - 0.08, F - 0.03, q[1] - 0.08, q[0] + 0.08, ef, q[1] + 0.08, mat(mt.frames || '#383E42', { roughness: 0.5 })); }); }
        } else if (tr.covered && FC) {
          var eLa = F + R.eave - R.ov * Math.tan(R.pitch * Math.PI / 180), hia = Math.min(eLa - 0.15, F + 2.95), loa = F + 2.45, oo = FC.outer + FC.sg * 0.1, cva = FC.a === 'y' ? [[FC.u0 - 0.1, hia, FC.fc], [FC.u1 + 0.1, hia, FC.fc], [FC.u1 + 0.1, loa, oo], [FC.u0 - 0.1, loa, oo]] : [[FC.fc, hia, FC.u0 - 0.1], [FC.fc, hia, FC.u1 + 0.1], [oo, loa, FC.u1 + 0.1], [oo, loa, FC.u0 - 0.1]];
          postsAlong(FC.outer - FC.sg * 0.2, function () { return loa; });
          faces([cva], roofM, roofGroup); faces([cva.map(function (p) { return [p[0], p[1] - 0.12, p[2]]; }).reverse()], lining, roofGroup, false);
        } else if (tr.covered) {
          var eL = F + R.eave - (R.type === 'flat' ? 0 : R.ov * Math.tan(R.pitch * Math.PI / 180)), hi = Math.min(eL - 0.15, F + 2.95), lo = F + 2.45;
          var posts = tr.corner ? [[tr.x0 + 0.2, tr.y0 + 0.2]] : tr.side === 'north' ? [[tr.x0 + 0.2, tr.y0 + 0.2], [tr.x1 - 0.2, tr.y0 + 0.2]] : [[tr.x1 - 0.2, tr.y0 + 0.2], [tr.x1 - 0.2, tr.y1 - 0.2]];
          posts.forEach(function (p) { box(p[0] - 0.08, F - 0.03, p[1] - 0.08, p[0] + 0.08, lo, p[1] + 0.08, mat(mt.lining || '#B08458')); });
          var cv = tr.side === 'north' ? [[tr.x0 - 0.1, hi, tr.y1], [tr.x1 + 0.1, hi, tr.y1], [tr.x1 + 0.1, lo, tr.y0 - 0.1], [tr.x0 - 0.1, lo, tr.y0 - 0.1]] : [[tr.x0, hi, tr.y0 - 0.1], [tr.x0, hi, tr.y1 + 0.1], [tr.x1 + 0.1, lo, tr.y1 + 0.1], [tr.x1 + 0.1, lo, tr.y0 - 0.1]];
          faces([cv], roofM, roofGroup); faces([cv.map(function (p) { return [p[0], p[1] - 0.12, p[2]]; }).reverse()], lining, roofGroup, false);
        }
      }
      if (m.porch) {
        var pc = m.porch, pd = mat(mt.deck || '#9B6E46', { roughness: 0.85 }, 'boards'), PT = pc.type || 'canopy', dn = (pc.y0 + pc.y1) / 2 > m.D / 2, wy = dn ? pc.y0 : pc.y1, oy = dn ? pc.y1 : pc.y0, sgn = dn ? 1 : -1, mid = (pc.y0 + pc.y1) / 2;
        var yb = function (p, q) { return [Math.min(p, q), Math.max(p, q)]; }, Y1 = yb(wy + sgn * 0.04, mid + sgn * 0.2), Y2 = yb(mid + sgn * 0.2, oy);
        box(pc.x0, 0, Y1[0], pc.x1, F - 0.03, Y1[1], pd); box(pc.x0, 0, Y2[0], pc.x1, (F - 0.03) / 2, Y2[1], pd);
        var rM = mat(mt.roofColor, { roughness: 0.5, metalness: 0.4 }), pM = mat(mt.frames || '#383E42', { roughness: 0.5 }), ch = F + 2.55, yo = oy + sgn * 0.12;
        var posts2 = function (hTop) { [pc.x0 + 0.12, pc.x1 - 0.12].forEach(function (x) { var yy = oy - sgn * 0.12; box(x - 0.06, F - 0.03, yy - 0.06, x + 0.06, hTop, yy + 0.06, pM); }); };
        var pslab = function (top) { faces(top, roofM, roofGroup); var low = top.map(function (f) { return f.map(function (p) { return [p[0], p[1] - 0.2, p[2]]; }); }); faces(low.map(function (f) { return f.slice().reverse(); }), lining, roofGroup, false); var ed2 = []; top.forEach(function (f, i) { for (var k = 0; k < f.length; k++) ed2.push([f[k], low[i][k], low[i][(k + 1) % f.length], f[(k + 1) % f.length]]); }); faces(ed2, mat(mt.roofColor, { roughness: 0.55, metalness: 0.2, side: T.DoubleSide }), roofGroup, false); };
        var quad = function (ua, ub, hA, wA, hB, wB) { var q = [[ua, hB, wB], [ub, hB, wB], [ub, hA, wA], [ua, hA, wA]]; return sgn > 0 ? q.reverse() : q; };
        if (PT === 'roof') {
          var ua = pc.x0 - 0.25, ub = pc.x1 + 0.25, tnp = Math.tan(R.pitch * Math.PI / 180), wOut = yo + sgn * 0.15, wPost = oy - sgn * 0.12;
          if (R.type === 'flat') {
            var efp = F + R.eave, capp = mat(mt.roofColor, { roughness: 0.5, metalness: 0.4 }), topp = mat(mt.flatColor || '#4B4C4E', { roughness: 0.95 }, mt.flatId === 'gravel' ? 'gravel' : null), zz = yb(wy - sgn * 0.02, wOut);
            if ((m.geom || {}).flatEdge === 'eaves') { var fo3 = Math.max(0.3, R.ov); box(ua - fo3 + 0.25, efp, zz[0], ub + fo3 - 0.25, efp + 0.32, zz[1] + (sgn > 0 ? fo3 : 0) - (sgn < 0 ? fo3 : 0), [capp, capp, topp, lining, capp, capp], roofGroup); }
            else { box(ua, efp, zz[0], ub, efp + 0.55, zz[1], [fac, fac, topp, lining, fac, fac], roofGroup); box(ua - 0.03, efp + 0.55, zz[0] - 0.03, ub + 0.03, efp + 0.58, zz[1] + 0.03, capp, roofGroup); }
            posts2(efp);
          } else {
            var cxp = (pc.x0 + pc.x1) / 2, vP = (R.vols || []).filter(function (v) { return cxp >= v.x0 - 0.05 && cxp <= v.x1 + 0.05 && Math.abs((dn ? v.y1 : v.y0) - wy) < 0.25; })[0];
            var eaveSide = R.type === 'shed' ? dn : (R.type === 'hip' || !vP || vP.axis === 'x');
            if (eaveSide) {
              var ovp = R.ov, eTop = F + R.eave, eLp = eTop - ovp * tnp, wSp = wy + sgn * ovp, dist = sgn * (wOut - wSp), kp = tnp;
              if (dist > 0.05) {
                if (eLp - dist * kp - 0.2 < F + 2.3) kp = Math.max(0.02, (eLp - 0.2 - F - 2.3) / dist);
                var hOp = eLp - dist * kp, wS0 = wSp - sgn * 0.05;
                pslab([quad(ua, ub, eLp + 0.05 * tnp - 0.015, wS0, hOp, wOut)]);
              }
              var dP = sgn * (wPost - wy), hPost = dP <= ovp ? eTop - dP * tnp - 0.22 : eLp - (dP - ovp) * kp - 0.22; posts2(hPost);
            } else {
              var hw0 = F + R.eave + 0.35, kq = Math.tan(10 * Math.PI / 180), hOq = hw0 - sgn * (wOut - wy) * kq;
              pslab([quad(ua, ub, hw0, wy, hOq, wOut)]); posts2(hw0 - sgn * (wPost - wy) * kq - 0.22);
            }
          }
        } else if (PT === 'visor') {
          var vy = yb(wy, wy + sgn * 1.0); box(pc.x0 + 0.2, ch, vy[0], pc.x1 - 0.2, ch + 0.06, vy[1], rM); box(pc.x0 + 0.2, ch - 0.015, vy[0], pc.x1 - 0.2, ch, vy[1], lining);
          [pc.x0 + 0.35, pc.x1 - 0.35].forEach(function (x) { var by = yb(wy, wy + sgn * 0.7); box(x - 0.02, ch - 0.35, by[0], x + 0.02, ch, by[1], pM); });
        } else if (PT === 'canopy') {
          var cy = yb(wy, yo); box(pc.x0 - 0.12, ch, cy[0], pc.x1 + 0.12, ch + 0.14, cy[1], [rM, rM, rM, lining, rM, rM]); box(pc.x0 - 0.13, ch + 0.14, cy[0], pc.x1 + 0.13, ch + 0.17, cy[1], rM); posts2(ch);
        } else if (PT === 'gable') {
          var xc = (pc.x0 + pc.x1) / 2, hw = (pc.x1 - pc.x0) / 2 + 0.2, rh = ch + hw * Math.tan(30 * Math.PI / 180), z0 = wy, z1 = yo;
          faces([[[xc - hw, ch, z0], [xc - hw, ch, z1], [xc, rh, z1], [xc, rh, z0]], [[xc + hw, ch, z1], [xc + hw, ch, z0], [xc, rh, z0], [xc, rh, z1]]], mat(mt.roofColor, { roughness: 0.5, metalness: 0.35, side: T.DoubleSide }));
          faces([[[xc - hw + 0.15, ch, z1 - sgn * 0.02], [xc + hw - 0.15, ch, z1 - sgn * 0.02], [xc, rh - 0.1, z1 - sgn * 0.02]]], mat(mt.lining || '#B08458', { side: T.DoubleSide }));
          var by2 = yb(wy, oy); box(pc.x0, ch - 0.14, by2[0], pc.x0 + 0.12, ch, by2[1], pM); box(pc.x1 - 0.12, ch - 0.14, by2[0], pc.x1, ch, by2[1], pM); posts2(ch - 0.14);
        }
      }
      roofGroup.visible = api.roof;
      var bb = new T.Box3().setFromObject(group), cx = (bb.min.x + bb.max.x) / 2, cz = (bb.min.z + bb.max.z) / 2;
      var mx = !!(m.mirror && m.mirror.x), my = !!(m.mirror && m.mirror.y);
      group.scale.set(mx ? -1 : 1, 1, my ? -1 : 1); group.position.set(mx ? cx : -cx, 0, my ? cz : -cz);
      api._holder = new T.Group(); api._holder.add(group); api._holder.rotation.y = -((m.rot || 0) * Math.PI / 180); scene.add(api._holder);
      if (clipSpec) {
        api._holder.updateMatrixWorld(true);
        var cs = clipSpec, nW = cs.a === 'y' ? new T.Vector3(0, 0, -cs.sg) : new T.Vector3(-cs.sg, 0, 0), nU = cs.a === 'y' ? new T.Vector3(1, 0, 0) : new T.Vector3(0, 0, 1);
        var planes = [new T.Plane(nW, cs.sg * cs.wB), new T.Plane(nU.clone().negate(), cs.u0), new T.Plane(nU, -cs.u1)].map(function (pl) { return pl.applyMatrix4(group.matrixWorld); });
        var clm = function (mm) { var c2 = mm.clone(); c2.clippingPlanes = planes; c2.clipIntersection = true; c2.clipShadows = true; return c2; };
        roofGroup.children.slice(0, cs.n).forEach(function (o) { if (!o.material) return; o.material = Array.isArray(o.material) ? o.material.map(clm) : clm(o.material); });
      }
      api._bb = bb; if (refit) { api._touched = false; fitCam(); }
      dirty = true;
    }
    api.update = function (m, mt, refit) { api._m = m; api._mt = mt; if (!api.ready) { pending = [m, mt]; return; } build(m, mt, refit); };
    /* снимки для эскизного проекта: 4 фасада (ортогонально), вид сверху и 2 перспективы.
       Координаты снимков — в системе плана с учётом отражения (как в OTGen.mirrored), высоты — от ±0.000 (чистый пол). */
    api.shots = function (opt) {
      opt = opt || {}; var m = api._m; if (!api._holder || !renderer || !m) return null;
      var ppm = opt.pxPerM || 100, out = { elev: {}, views: {} }, holder = api._holder, rot0 = holder.rotation.y, bg0 = scene.background, gv = api._ground ? api._ground.visible : true, pr0 = renderer.getPixelRatio();
      holder.rotation.y = 0; holder.updateMatrixWorld(true);
      var mx = !!(m.mirror && m.mirror.x), my = !!(m.mirror && m.mirror.y), ol = m.outline || [[0, 0], [m.W, 0], [m.W, m.D], [0, m.D]];
      var xs = ol.map(function (p) { return p[0]; }), ys = ol.map(function (p) { return p[1]; }), Sx = Math.min.apply(null, xs) + Math.max.apply(null, xs), Sy = Math.min.apply(null, ys) + Math.max.apply(null, ys);
      var w0 = group.localToWorld(new T.Vector3(0, 0, 0)), offX = (mx ? Sx : 0) - w0.x, offZ = (my ? Sy : 0) - w0.z;
      var bb = new T.Box3().setFromObject(holder), pad = 0.25, F = PLINTH;
      var shot = function (camera, w, h, mime) { var k = Math.min(1, 2400 / Math.max(w, h)); renderer.setPixelRatio(1); renderer.setSize(Math.max(64, Math.round(w * k)), Math.max(64, Math.round(h * k)), false); renderer.render(scene, camera); return renderer.domElement.toDataURL(mime || 'image/png', 0.9); };
      try {
        scene.background = new T.Color('#ffffff'); if (api._ground) api._ground.visible = false;
        var b = bb.min.y, t = bb.max.y + pad, cy = (b + t) / 2, hh = t - b;
        [['south', 'z', 1], ['north', 'z', -1], ['west', 'x', -1], ['east', 'x', 1]].forEach(function (d) {
          var alongX = d[1] === 'z', a0 = (alongX ? bb.min.x : bb.min.z) - pad, a1 = (alongX ? bb.max.x : bb.max.z) + pad, ww = a1 - a0, c = (a0 + a1) / 2;
          var oc = new T.OrthographicCamera(-ww / 2, ww / 2, hh / 2, -hh / 2, 0.1, 400);
          if (alongX) { var zf = d[2] > 0 ? bb.max.z + 60 : bb.min.z - 60; oc.position.set(c, cy, zf); oc.lookAt(c, cy, d[2] > 0 ? bb.max.z : bb.min.z); }
          else { var xf = d[2] > 0 ? bb.max.x + 60 : bb.min.x - 60; oc.position.set(xf, cy, c); oc.lookAt(d[2] > 0 ? bb.max.x : bb.min.x, cy, c); }
          oc.updateProjectionMatrix();
          var url = shot(oc, ww * ppm, hh * ppm), off = alongX ? offX : offZ, lo = a0 + off, hi = a1 + off;
          var left = (d[0] === 'south' || d[0] === 'west') ? lo : hi, right = (d[0] === 'south' || d[0] === 'west') ? hi : lo;
          out.elev[d[0]] = { url: url, l: left, r: right, t: t - F, b: b - F };
        });
        var tx0 = bb.min.x - pad, tx1 = bb.max.x + pad, tz0 = bb.min.z - pad, tz1 = bb.max.z + pad, tw = tx1 - tx0, th = tz1 - tz0;
        var tc = new T.OrthographicCamera(-tw / 2, tw / 2, th / 2, -th / 2, 0.1, 400); tc.up.set(0, 0, -1); tc.position.set((tx0 + tx1) / 2, bb.max.y + 60, (tz0 + tz1) / 2); tc.lookAt((tx0 + tx1) / 2, 0, (tz0 + tz1) / 2); tc.updateProjectionMatrix();
        out.top = { url: shot(tc, tw * ppm, th * ppm), x0: tx0 + offX, y0: tz0 + offZ, x1: tx1 + offX, y1: tz1 + offZ };
        scene.background = bg0; if (api._ground) api._ground.visible = gv;
        var rad = Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z) * 1.25, pc = new T.PerspectiveCamera(34, 4 / 3, 0.3, 400);
        pc.position.set(-rad * 0.75, rad * 0.55, rad * 0.95); pc.lookAt(0, 1.4, 0); out.views.iso = shot(pc, 1200, 900, 'image/jpeg');
        pc.position.set(rad * 0.8, rad * 0.5, -rad * 0.9); pc.lookAt(0, 1.4, 0); out.views.back = shot(pc, 1200, 900, 'image/jpeg');
      } finally {
        scene.background = bg0; if (api._ground) api._ground.visible = gv; holder.rotation.y = rot0; holder.updateMatrixWorld(true);
        renderer.setPixelRatio(pr0); size(); dirty = true;
      }
      return out;
    };
    /* кадр с заданной камеры (для витрины сайта и демо-фото этапов): позиция в долях размера дома */
    api.snap = function (o) {
      o = o || {}; if (!api._holder || !renderer) return null;
      var bb = new T.Box3().setFromObject(api._holder), rad = Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z) * 1.25, pr0 = renderer.getPixelRatio(), bg0 = scene.background;
      var pc = new T.PerspectiveCamera(o.fov || 30, (o.w || 1600) / (o.h || 900), 0.3, 400), q = o.pos || [-0.62, 0.16, 0.92], tg = o.target || [0, 1.4, 0];
      pc.position.set(rad * q[0], rad * q[1] + 1.2, rad * q[2]); pc.lookAt(tg[0], tg[1], tg[2]);
      var gc0 = api._ground ? api._ground.material.color.getHex() : null;
      try { if (o.bg) scene.background = new T.Color(o.bg); if (o.ground && api._ground) api._ground.material.color.set(o.ground); renderer.setPixelRatio(1); renderer.setSize(o.w || 1600, o.h || 900, false); renderer.render(scene, pc); return renderer.domElement.toDataURL(o.mime || 'image/jpeg', 0.92); }
      finally { scene.background = bg0; if (gc0 !== null) api._ground.material.color.setHex(gc0); renderer.setPixelRatio(pr0); size(); dirty = true; }
    };
    api.setSun = function (v) {
      api._sunV = v; var L = api._sunL; if (!L) return;
      if (!v) { L.position.copy(api._sun0); L.intensity = api._sunI; }
      else { var al = Math.max(v.alt, 1) * Math.PI / 180, R = 40; L.position.set(v.sx * Math.cos(al) * R, Math.sin(al) * R, v.sy * Math.cos(al) * R); L.intensity = v.alt > 0 ? api._sunI * Math.min(1.2, 0.35 + Math.sin(al) * 1.1) : 0.15; }
      dirty = true;
    };
    api.setRoof = function (on) { api.roof = on; if (roofGroup) { roofGroup.visible = on; dirty = true; } if (api._bb && !api._touched) fitCam(); };
    api.dispose = function () { alive = false; cancelAnimationFrame(raf); if (ro) ro.disconnect(); if (renderer) { renderer.dispose(); if (renderer.domElement.parentNode) renderer.domElement.parentNode.removeChild(renderer.domElement); } };
    return api;
  }
  window.OTHouse3D = { mount: mount };
})();
