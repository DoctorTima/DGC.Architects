# all0.blend -> all1.blend : clean geometry of the second floor, windows as on the renders, doors, mirrors
import bpy, bmesh, re, math, json, random
import numpy as np
from mathutils import Vector, Matrix
bpy.ops.wm.open_mainfile(filepath='/home/claude/f2/m/all0.blend')
S = bpy.context.scene
R = {}
for o in S.objects: R.setdefault(o['root'], []).append(o)
def rm(r):
    for o in R.pop(r, []): bpy.data.objects.remove(o, do_unlink=True)
def crop(objs, **k):
    for o in list(objs):
        bm = bmesh.new(); bm.from_mesh(o.data)
        for key, no in (('x0', (-1, 0, 0)), ('x1', (1, 0, 0)), ('y0', (0, -1, 0)), ('y1', (0, 1, 0)), ('z0', (0, 0, -1)), ('z1', (0, 0, 1))):
            if key in k: bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=Vector([abs(c) * k[key] for c in no]), plane_no=no, clear_outer=True, dist=1e-5)
        bm.to_mesh(o.data); bm.free()
def dup(root, new):
    out = []
    for o in R[root]:
        c = bpy.data.objects.new(o.name + '_c', o.data.copy()); c['root'] = new; S.collection.objects.link(c); out.append(c)
    R[new] = out; return out
def move(objs, d):
    for o in objs: o.data.transform(Matrix.Translation(d))
def scale(objs, c, s):
    M = Matrix.Translation(c) @ Matrix.Diagonal((*s, 1)) @ Matrix.Translation(-Vector(c))
    for o in objs: o.data.transform(M)
def bb(objs):
    v = np.concatenate([np.array([x.co[:] for x in o.data.vertices]) for o in objs if len(o.data.vertices)]); return v.min(0), v.max(0)
MAT = {}
def mat(name, rgb, rough=.6, metal=0, alpha=1, emit=0):
    if name in MAT: return MAT[name]
    m = bpy.data.materials.new('W:' + name); m.use_nodes = True; p = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    lin = [((c / 255 + .055) / 1.055) ** 2.4 if c > 10 else c / 255 / 12.92 for c in rgb]
    p.inputs['Base Color'].default_value = (*lin, 1); p.inputs['Roughness'].default_value = rough; p.inputs['Metallic'].default_value = metal; p.inputs['Alpha'].default_value = alpha
    m['rgb'] = rgb; MAT[name] = m; return m
def boxes(name, root, bs, m):
    bm = bmesh.new()
    for x0, x1, y0, y1, z0, z1 in bs:
        r = bmesh.ops.create_cube(bm, size=1)
        for v in r['verts']: v.co = Vector((x0 if v.co.x < 0 else x1, y0 if v.co.y < 0 else y1, z0 if v.co.z < 0 else z1))
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); me.materials.append(m)
    o = bpy.data.objects.new(name, me); o['root'] = root; S.collection.objects.link(o); R.setdefault(root, []).append(o); return o

# ---------- walls: one wall instead of two in the same place
rm('K:Группа#4')
crop(R['K:Группа#3'], y1=3.905); crop(R['K:Группа#4.001'], y1=6.47)
crop(R['M:Группа#68'], y1=9.99); crop(R['M:Группа#35'], x0=13.88)
crop(R['D:Группа#290'], z0=3.2); crop(R['D:Группа#290'], y0=6.93)
for r in ('M:Группа#130', 'M:Группа#131', 'M:Группа#129'): crop(R[r], x0=13.49)
crop(R['K:Группа#5'], x1=13.37, x0=9.25)
# floors
dup('K:Группа#11', 'K:floor2'); crop(R['K:Группа#11'], y0=4.31, x0=9.25, x1=13.43); crop(R['K:floor2'], y1=4.31, x1=13.43)
crop(R['M:Группа#269'], x0=13.43, z0=-.2); crop(R['D:Группа#36'], x1=13.43, z0=-.2)
crop(R['M:Группа#74'], x0=13.4); crop(R['M:Группа#84'], x0=13.4)
# stair shaft: walls are cut at -0.56 so that the part below can be switched off
for r in ('D:Группа#6', 'D:Группа#12', 'D:Группа#13', 'D:Группа#286'):
    for o in R[r]:
        bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, -.56), plane_no=(0, 0, 1), dist=1e-5); bm.to_mesh(o.data); bm.free()
# stair shaft: nothing of the storey below but the flight itself
crop(R['D:Группа#13'], y0=9.8); rm('D:Группа#68')
wall = bpy.data.materials.get('M:_5')
boxes('shaft', 'W:shaft', [(16.022, 16.62, 9.565, 10.16, 0, 3.2)], wall)
boxes('stairend', 'W:stairend', [(11.37, 13.37, 9.80, 9.92, -3.49, -.14)], wall)
grout = mat('grout', (186, 172, 154), .9)
boxes('bathbase', 'W:bathbase', [(13.43, 16.7, 10.215, 12.5, -.2, -.021)], grout)
boxes('blank', 'W:blank', [(9.25, 9.31, 7.24, 8.13, 0, 2.3), (9.25, 9.31, 8.65, 9.54, 0, 2.3), (9.89, 10.68, 9.86, 9.92, 0, 2.3)], wall)
# ---------- things that the renders have and the file has not
D = R['D:Mantis_Chandelier']; lo, hi = bb(D)
for o in D:
    for v in o.data.vertices:
        if v.co.z < 3.2: v.co.z += .2 * min(1, (3.41 - v.co.z) / .5)
tv = R['M:Группа#215']; lo, hi = bb(tv); scale(tv, ((13.49), (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2), (1, 1.12, 1.12)); move(tv, (0, 0, 1.15 - (lo[2] + hi[2]) / 2))
rad = dup('K:Группа#135', 'M:radiator'); lo, hi = bb(rad); move(rad, (15.37 - (lo[0] + hi[0]) / 2, 4.44 - lo[1], .16 - lo[2]))
led = R['M:Группа#193']; lo, hi = bb(led); scale(led, (0, (lo[1] + hi[1]) / 2, 0), (1, 1.73 / (hi[1] - lo[1]), 1)); lo, hi = bb(led); move(led, (0, 11.35 - (lo[1] + hi[1]) / 2, -.004))
def picture(name, root, p, key):
    me = bpy.data.meshes.new(name); me.from_pydata(p, [], [(0, 1, 2, 3)]); uv = me.uv_layers.new(name='UVMap')
    for i, c in enumerate(((0, 0), (1, 0), (1, 1), (0, 1))): uv.data[i].uv = c
    me.materials.append(mat(key, (200, 190, 175))); o = bpy.data.objects.new(name, me); o['root'] = root; S.collection.objects.link(o); R.setdefault(root, []).append(o)
fr = mat('a1_frame', (143, 73, 53), .5)
boxes('a1_box', 'W:a1', [(9.37, 9.392, 5.524, 6.145, 1.124, 1.987)], fr)
picture('a1', 'W:a1', [(9.3925, 5.524, 1.124), (9.3925, 6.145, 1.124), (9.3925, 6.145, 1.987), (9.3925, 5.524, 1.987)], 'a1')
# ---------- windows exactly as on the renders: brown profile, sashes, handles
br = mat('frame_brown', (62, 48, 41), .45); hnd = mat('handle_silver', (176, 174, 170), .35, 1); gl = mat('window_glass', (214, 222, 222), .05, 0, .12)
def window(root, x0, x1, y0, y1, z0, z1, side, mull, bot, handles, transoms=()):
    rm(root); t = .055; bs = []; d = y1 - y0; yi0, yi1 = (y0 - .004, y1 + .012)
    bs += [(x0, x0 + t, y0, y1, z0, z1), (x1 - t, x1, y0, y1, z0, z1), (x0 + t, x1 - t, y0, y1, z0, z0 + t), (x0 + t, x1 - t, y0, y1, z1 - t, z1)]
    edges = [x0 + t] + [m for m in mull] + [x1 - t]
    for i in range(len(edges) - 1):
        a, b = edges[i], edges[i + 1]; g = .004 if mull else 0; s = side; a += g; b -= g
        if mull: bs += [(a, a + s, yi0, yi1, z0 + t + .004, z1 - t - .004), (b - s, b, yi0, yi1, z0 + t + .004, z1 - t - .004), (a + s, b - s, yi0, yi1, z0 + t + .004, z0 + t + bot), (a + s, b - s, yi0, yi1, z1 - t - bot, z1 - t - .004)]
    if mull: bs += [(m - .012, m + .012, y0 + .004, y1 - .002, z0 + t, z1 - t) for m in mull]
    for z in transoms: bs.append((x0 + t, x1 - t, yi0, yi1, z - .034, z + .034))
    boxes(root + '_frame', root + '_frame', bs, br)
    boxes(root + '_glass', root + '_glass', [(x0 + t, x1 - t, (y0 + y1) / 2 - .003, (y0 + y1) / 2 + .003, z0 + t, z1 - t)], gl)
    if handles: boxes(root + '_h', root + '_h', [b for m, z in handles for b in ((m - .014, m + .014, yi1, yi1 + .012, z - .035, z + .035), (m - .010, m + .010, yi1 + .012, yi1 + .04, z - .012, z + .012), (m - .010, m + .010, yi1 + .03, yi1 + .042, z - .012, z + .12))], hnd)
window('K:Группа#34', 10.16, 12.58, 2.80, 2.86, .70, 2.77, .062, [10.16 + .806, 10.16 + 1.612], .062, [(10.16 + .806 + .05, 1.62), (10.16 + 1.612 + .05, 1.62)])
window('M:Группа#34', 14.41, 16.33, 3.965, 4.025, .70, 2.99, .078, [14.41 + .69, 14.41 + 1.262], .11, [(14.41 + .69 - .05, 1.62), (14.41 + 1.262 + .05, 1.62)])
window('D:Группа#184', 11.87, 12.87, 13.62, 13.68, -.50, 2.96, 0, [], 0, None, transoms=(1.22,))
# ---------- blinds: wooden slats, denser at the bottom, cords
wood = mat('blind_wood', (214, 180, 142), .55); cord = mat('blind_cord', (92, 84, 78), .8)
def blinds(root, y):
    lo, hi = bb(R[root]); rm(root); x0, x1 = lo[0] + .01, hi[0] - .01; zb = lo[2] + .01; zt = min(hi[2], 3.19); zs = []
    z = zb + .034
    while z < zb + .34: zs.append(z); z += .0215
    while z < zt - .05: zs.append(z); z += .042
    bm = bmesh.new()
    for z in zs:
        r = bmesh.ops.create_cube(bm, size=1); a = math.radians(9)
        for v in r['verts']:
            yy, zz = (.025 if v.co.y > 0 else -.025), (.0014 if v.co.z > 0 else -.0014)
            v.co = Vector((x0 if v.co.x < 0 else x1, y + yy * math.cos(a) - zz * math.sin(a), z + yy * math.sin(a) + zz * math.cos(a)))
    me = bpy.data.meshes.new('blinds'); bm.to_mesh(me); bm.free(); me.materials.append(wood)
    o = bpy.data.objects.new(root + '_slats', me); o['root'] = root; S.collection.objects.link(o); R[root] = [o]
    boxes(root + '_rail', root, [(x0, x1, y - .026, y + .026, zb, zb + .016), (x0, x1, y - .028, y + .028, zt - .045, zt)], wood)
    w = x1 - x0; cs = [x0 + .09, x0 + w * .36, x0 + w * .66, x1 - .09]
    boxes(root + '_cord', root, [(c - .008, c + .008, y - .029, y - .027, zb - .03, zt) for c in cs] + [(c - .008, c + .008, y + .027, y + .029, zb - .03, zt) for c in cs] + [(c - .014, c + .014, y - .02, y + .02, zb - .035, zb) for c in cs], cord)
blinds('K:Modular Window Blinds#3', 3.345); blinds('M:Modular Window Blinds#3', 4.445)
move(R['D:roman shad.001'], (0, -.012, 0))
# curtains of the study: gathered at the sides, as on the study renders
rm('D:Упр Шторы.stl.004'); rm('D:Упр Шторы.stl.005')
with bpy.data.libraries.load('/home/claude/f2/m/kab.blend') as (a, b): b.objects = [n for n in a.objects if n.startswith('Упр Шторы')]
cur = [o for o in b.objects if o]
for o in cur:
    if o.type == 'MESH' or True: S.collection.objects.link(o)
bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); n = 0
kids = set(cur)
for o in list(cur): kids |= set(o.children_recursive)
for o in kids:
    if o.name not in S.collection.objects: S.collection.objects.link(o)
bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get()
cm = bpy.data.materials.get('D:curtainnn') or bpy.data.materials.get('K:curtainnn')
for o in kids:
    if o.type != 'MESH' or not len(o.data.polygons): continue
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg); me.transform(Matrix.Translation((5.61, 2.80, 0)) @ o.matrix_world); me.materials.clear(); me.materials.append(cm)
    c = bpy.data.objects.new('curtain%d' % n, me); c['root'] = 'K:curtain'; S.collection.objects.link(c); R.setdefault('K:curtain', []).append(c); n += 1
for o in kids: bpy.data.objects.remove(o, do_unlink=True)
print('curtain', n, bb(R['K:curtain']))
crop(R['K:curtain'], z1=3.3)
# ---------- lamps have two shells (switched on / switched off): keep the lit one
kill = 0
for o in list(S.objects):
    me = o.data; bad = [i for i, m in enumerate(me.materials) if m and re.search(r'выключ|Задник — МДФ', m.name)]
    if not bad: continue
    bm = bmesh.new(); bm.from_mesh(me); fs = [f for f in bm.faces if f.material_index in bad]; kill += len(fs)
    bmesh.ops.delete(bm, geom=fs, context='FACES'); bm.to_mesh(me); bm.free()
print('removed duplicate faces', kill)
# ---------- doors
def setd(objs, d):
    for o in objs: o['door'] = d
for o in R['D:Группа#339']:
    lo, hi = bb([o]); 
    if hi[2] < 2.81:
        if lo[0] > 10.46 and hi[0] < 11.38: o['door'] = 'glassL'
        elif lo[0] > 11.36 and hi[0] < 12.28: o['door'] = 'glassR'
for o in R['D:Группа#308.001']: o['door'] = 'bed'
for o in R['M:Группа#259']:
    lo, hi = bb([o])
    if hi[2] < 1.5: o.data.transform(Matrix.Translation((0, 7.24 + 8.13, 0)) @ Matrix.Diagonal((1, -1, 1, 1))); o.data.flip_normals()
    o['door'] = 'bed'
for r, a, b_, xm in (('M:Группа#141', 'wardL', 'wardR', 14.85), ('M:Группа#26', 'bathL', 'bathR', 14.80), ('M:Группа#151', 'bathL', 'bathR', 14.80), ('M:Группа#151.003', 'bathL', 'bathR', 14.80)):
    for o in R[r]:
        lo, hi = bb([o]); o['door'] = a if (lo[0] + hi[0]) / 2 < xm else b_
rm('M:Группа#193.001') if 'M:Группа#193.001' in R else None
for o in list(S.objects):
    if not len(o.data.polygons): bpy.data.objects.remove(o, do_unlink=True)
bpy.context.view_layer.update()
bpy.ops.outliner.orphans_purge(do_recursive=True)
bpy.ops.wm.save_as_mainfile(filepath='/home/claude/f2/m/all1.blend', compress=False)
print('objects', len(S.objects), 'polys', sum(len(o.data.polygons) for o in S.objects))
