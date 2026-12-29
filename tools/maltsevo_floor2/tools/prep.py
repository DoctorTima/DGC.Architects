# all1.blend -> prep.blend : decimate, drop hidden faces, split into baked (lightmap / vertex) and flat parts
import bpy, bmesh, re, math, json, random, time
import numpy as np
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
random.seed(3); t0 = time.time()
bpy.ops.wm.open_mainfile(filepath='/home/claude/f2/m/all1.blend')
S = bpy.context.scene
import sys; sys.path.insert(0, '/home/claude/f2/tools'); import props; props.make()
CEIL = re.compile(r'^(K:Группа#5|M:Группа#130|M:Группа#131|M:Группа#129|D:Группа#307)$')
# ---- recessed lamps -> plain discs
spots = []
disc = bpy.data.materials.new('W:spot_on'); ring = bpy.data.materials.new('W:spot_ring')
for o in list(S.objects):
    if re.match(r'^(K:Группа#309|D:Группа#309|M:Группа#23|M:Группа#194|M:DL043.*)$', o['root']):
        me = o.data; pts = []
        for p in me.polygons:
            m = me.materials[p.material_index] if me.materials else None
            if m and 'Light spot' in m.name: pts.append(p.center[:])
        bpy.data.objects.remove(o, do_unlink=True)
        for p in pts:
            for s in spots:
                if abs(s[0] - p[0]) < .06 and abs(s[1] - p[1]) < .06: break
            else: spots.append([p[0], p[1], p[2]])
# cluster centres are taken from the first polygon; refine by mirror symmetry of radius
print('spots', len(spots), [(round(a, 2), round(b, 2), round(c, 2)) for a, b, c in spots])
json.dump(spots, open('/home/claude/f2/m/spots.json', 'w'))
bm = bmesh.new()
for x, y, z in spots:
    zc = 3.41 if (9.3 < x < 13.4 and y > 6.95) else 3.2
    for r0, r1, mi, dz in ((0, .036, 0, .003), (.036, .046, 1, .004)):
        n = 20; a = [bm.verts.new((x + r1 * math.cos(2 * math.pi * i / n), y + r1 * math.sin(2 * math.pi * i / n), zc - dz)) for i in range(n)]
        if r0 == 0: f = bm.faces.new(a[::-1]); f.material_index = mi
        else:
            b = [bm.verts.new((x + r0 * math.cos(2 * math.pi * i / n), y + r0 * math.sin(2 * math.pi * i / n), zc - dz)) for i in range(n)]
            for i in range(n): f = bm.faces.new((a[i], b[i], b[(i + 1) % n], a[(i + 1) % n])); f.material_index = mi
me = bpy.data.meshes.new('spots'); bm.to_mesh(me); bm.free(); me.materials.append(disc); me.materials.append(ring)
o = bpy.data.objects.new('spots', me); o['root'] = 'W:spots'; S.collection.objects.link(o)
# ---- decimate heavy things
CAP = [(r':Группа#201$', 9000), (r'M:Group#7$', 2600), (r'M:Группа#118$', 8000), (r'M:Группа#102$', 7000), (r'M:Группа#20$', 1200), (r'K:Кресло', 9000), (r'K:Группа#24$', 12000), (r'K:Группа#23$', 9000),
       (r'roman shad', 5200), (r'UT PRO', 700), (r'M:Зеркало', 5000), (r'Balmain', 1200), (r'toothpaste', 400), (r'K:Gruppieren|K:w052', 1500), (r'K:Group#13', 3500), (r'M:Группа#81$', 2200), (r'M:Кровать', 16000),
       (r'M:Люстра', 9000), (r'D:Mantis', 9000), (r'D:Группа#31[01]$', 5000), (r'K:Журнальный', 4000), (r'K:Торшер', 3500), (r'M:Группа#157', 4000), (r'M:Подвес', 4000), (r'M:Лампа', 2500), (r'K:Лампа', 2500), (r'M:Group#11', 1500), (r'M:Группа#133', 5000), (r'radiator|K:Группа#135$', 4200), (r'M:Группа#215', 700), (r'K:curtain', 9999)]
by = {}
for o in S.objects: by.setdefault(o['root'], []).append(o)
def ntri(o):
    a = np.zeros(len(o.data.polygons), int); o.data.polygons.foreach_get('loop_total', a); return int((a - 2).sum())
for r, objs in by.items():
    T = sum(ntri(o) for o in objs); cap = next((c for p, c in CAP if re.search(p, r)), 6000)
    if T <= cap: continue
    k = cap / T
    for o in objs:
        n = ntri(o)
        if n < 60: continue
        md = o.modifiers.new('d', 'DECIMATE'); md.ratio = max(k, 40 / n); md.use_collapse_triangulate = True
bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get()
for o in S.objects:
    if o.modifiers:
        me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg)
        for i, m in enumerate(o.data.materials):
            if i < len(me.materials): me.materials[i] = m
        o.modifiers.clear(); o.data = me
print('decimated', sum(ntri(o) for o in S.objects), round(time.time() - t0))
# ---- one triangle soup with attributes
V = []; F = []; UV = []; MI = []; RT = []; DR = []; N = []; names = []; roots = []; doors = ['']; CN = []
mid = {}
off = 0
for o in S.objects:
    me = o.data; me.calc_loop_triangles(); n = len(me.loop_triangles)
    if not n: continue
    v = np.zeros(len(me.vertices) * 3); me.vertices.foreach_get('co', v); v = v.reshape(-1, 3)
    f = np.zeros(n * 3, int); me.loop_triangles.foreach_get('vertices', f); lp = np.zeros(n * 3, int); me.loop_triangles.foreach_get('loops', lp)
    mi = np.zeros(n, int); me.loop_triangles.foreach_get('material_index', mi)
    if me.uv_layers: u = np.zeros(len(me.loops) * 2); me.uv_layers[0].data.foreach_get('uv', u); u = u.reshape(-1, 2)[lp]
    else: u = np.zeros((n * 3, 2))
    cn = np.zeros(len(me.loops) * 3); me.corner_normals.foreach_get('vector', cn); cn = cn.reshape(-1, 3)[lp]
    for i in range(max(1, len(me.materials))):
        k = me.materials[i].name if i < len(me.materials) and me.materials[i] else '-'
        if k not in mid: mid[k] = len(mid)
    lut = np.array([mid[me.materials[i].name if i < len(me.materials) and me.materials[i] else '-'] for i in range(max(1, len(me.materials)))]); mi = np.clip(mi, 0, len(lut) - 1)
    d = o.get('door', '')
    if d not in doors: doors.append(d)
    roots.append(o['root'])
    V.append(v); F.append(f.reshape(-1, 3) + off); off += len(v); UV.append(u.reshape(-1, 3, 2)); CN.append(cn.reshape(-1, 3, 3)); MI.append(lut[mi]); RT.append(np.full(n, len(roots) - 1)); DR.append(np.full(n, doors.index(d)))
V = np.concatenate(V); F = np.concatenate(F); UV = np.concatenate(UV); MI = np.concatenate(MI); RT = np.concatenate(RT); DR = np.concatenate(DR); CN = np.concatenate(CN)
mats = [k for k, _ in sorted(mid.items(), key=lambda t: t[1])]
P = V[F]; g = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]); A = np.linalg.norm(g, axis=1) / 2; ok = A > 1e-9
F, UV, MI, RT, DR, P, g, A, CN = [x[ok] for x in (F, UV, MI, RT, DR, P, g, A, CN)]
NR = g / np.linalg.norm(g, axis=1)[:, None]
print('tris', len(F), 'mats', len(mats))
see = np.array([bool(re.search(r'glass|Glass|GLASS|咖色|Стекло|curtainnn|[Аа]бажур|Shade|Linen|лён|лепестк|Джут|СВЕТ|_13$|Light|PhysicalMater1', m)) and not re.search('Постельное', m) for m in mats])
opq = ~see[MI]
iscl = np.array([bool(CEIL.match(r)) or r == 'W:spots' for r in roots])[RT]
bvh_all = BVHTree.FromPolygons([Vector(p) for p in V], [tuple(map(int, f)) for f in F[opq]], all_triangles=True)
bvh_open = BVHTree.FromPolygons([Vector(p) for p in V], [tuple(map(int, f)) for f in F[opq & ~iscl]], all_triangles=True)
RM = {'study': (9.42, 13.3, 3.4, 6.6, 0, 3.15), 'win1': (10.2, 12.5, 2.95, 3.25, .8, 2.6), 'hall': (9.45, 13.3, 7.05, 9.7, 0, 3.35), 'stair': (11.42, 13.3, 9.95, 13.2, -1.2, 3.35), 'stair2': (12.4, 13.3, 10.4, 13.2, -2.6, -1.4), 'bed': (13.55, 16.5, 4.5, 8.0, 0, 3.15), 'win2': (14.5, 16.25, 4.08, 4.38, .8, 2.9), 'ward': (14.2, 15.95, 8.62, 9.5, 0, 3.15), 'ward2': (14.2, 15.2, 9.6, 10.1, 0, 3.15), 'bath': (13.8, 16.55, 10.35, 12.2, 0, 3.15), 'shaft': (11.42, 13.3, 10.0, 13.2, -1.6, 0)}
IN = []
for n, (x0, x1, y0, y1, z0, z1) in RM.items():
    for _ in range(26): IN.append((random.uniform(x0, x1), random.uniform(y0, y1), random.uniform(z0 + .25, z1 - .1)))
    IN += [((x0 + x1) / 2, (y0 + y1) / 2, z0 + .05), ((x0 + x1) / 2, (y0 + y1) / 2, z1 - .02)]
IN = np.array(IN); OUT = []
for i in range(90):
    a = random.uniform(0, 2 * math.pi); e = math.radians(random.uniform(-6, 89)); OUT.append((13 + 26 * math.cos(e) * math.cos(a), 8.3 + 26 * math.cos(e) * math.sin(a), 26 * math.sin(e)))
OUT = np.array(OUT)
def vis(bvh, i, views, k, nr):
    p = P[i]; c = p.mean(0); sm = [c] + [c * .25 + p[j] * .75 for j in range(3)]
    if A[i] > .05: sm += [w[0] * p[0] + w[1] * p[1] + w[2] * p[2] for w in np.random.dirichlet((1, 1, 1), min(28, 6 + int(A[i] * 8)))]
    d2 = ((views - c) ** 2).sum(1); front = ((views - c) @ nr) > .01; idx = np.where(front)[0]
    if not len(idx): return False
    if len(idx) > k: near = idx[np.argsort(d2[idx])[:k]]; idx = near
    for q in sm:
        o = Vector(q + nr * .003)
        for j in idx:
            d = Vector(views[j]) - o; L = d.length
            if bvh.ray_cast(o, d / L, L)[0] is None: return True
    return False
n = len(F); cls = np.zeros(n, np.int8); flip = np.zeros(n, bool); dbl = np.zeros(n, bool)
small = np.array([1])
for i in range(n):
    a = vis(bvh_all, i, IN, 26, NR[i]); b = False
    if not a or see[MI[i]]: b = vis(bvh_all, i, IN, 26, -NR[i])
    if a: cls[i] = 1; dbl[i] = b
    elif b: cls[i] = 1; flip[i] = True
    elif vis(bvh_open, i, OUT, 24, NR[i]): cls[i] = 2
    elif vis(bvh_open, i, OUT, 24, -NR[i]): cls[i] = 2; flip[i] = True
    if i % 40000 == 0: print(i, round(time.time() - t0), flush=True)
print('in', (cls == 1).sum(), 'ext', (cls == 2).sum(), 'hidden', (cls == 0).sum(), 'flipped', flip.sum(), 'dbl', dbl.sum(), round(time.time() - t0))
np.savez_compressed('/home/claude/f2/m/soup.npz', V=V, F=F, UV=UV, MI=MI, RT=RT, DR=DR, cls=cls, flip=flip, dbl=dbl, CN=CN, iscl=iscl)
json.dump(dict(mats=mats, roots=roots, doors=doors), open('/home/claude/f2/m/soup.json', 'w'), ensure_ascii=False)
