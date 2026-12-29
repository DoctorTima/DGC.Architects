# one source model -> filtered, prefixed, moved into house coordinates (z = 0 is the second floor)
import bpy, sys, json, re, io
from mathutils import Matrix, Vector
tag = sys.argv[-1]
bpy.ops.wm.open_mainfile(filepath=f'/home/claude/f2/m/{tag}.blend')
T = {'kab': (5.61, 2.80, 0), 'mb': (5.61, 2.905, 0), 'dom': (0, 0, -3.49)}[tag]
P = {'kab': 'K', 'mb': 'M', 'dom': 'D'}[tag]
S = bpy.context.scene
def sub(o): return [o] + list(o.children_recursive)
def bb(objs):
    pts = [o.matrix_world @ Vector(c) for o in objs if o.type == 'MESH' and len(o.data.polygons) for c in o.bound_box]
    if not pts: return None
    return [min(p[i] for p in pts) for i in range(3)], [max(p[i] for p in pts) for i in range(3)]
DROP = {'kab': [r'^Группа#339$', r'^Упр Шторы'], 'mb': [r'^Группа#188', r'^Группа#182$', r'^Изображение', r'^Группа#187$', r'^Towel holder', r'^Towel001', r'^Группа#183\.001$'], 'dom': []}[tag]
SPECIAL = {'Группа#12', 'Группа#286', 'Группа#306', 'Группа#6', 'Группа#237', 'Группа#13', 'Группа#139', 'Группа#36', 'Группа#68'}
kill = []; keep = []
for r in [o for o in S.objects if o.parent is None]:
    t = sub(r); b = bb(t)
    if b is None: kill += t; continue
    if any(re.search(p, r.name) for p in DROP): kill += t; continue
    if tag == 'dom':
        lo, hi = b
        ok = r.name in SPECIAL or (lo[2] > 2.9 and lo[0] > 9.2 and hi[0] < 13.95 and lo[1] > 6.4 and hi[1] < 13.95)
        if not ok: kill += t; continue
    keep.append(r)
for o in kill: bpy.data.objects.remove(o, do_unlink=True)
bpy.context.view_layer.update()
rows = []
for r in keep:
    n = r.name
    for o in sub(r): o['root'] = f'{P}:{n}'
    r.matrix_world = Matrix.Translation(T) @ r.matrix_world
bpy.context.view_layer.update()
for r in keep: rows.append((f'{P}:{r.name}', *bb(sub(r)), sum(len(o.data.polygons) for o in sub(r) if o.type == 'MESH')))
for coll in (bpy.data.objects, bpy.data.materials, bpy.data.images, bpy.data.meshes):
    for d in list(coll): d.name = (P + ':' + d.name)[:62]
bpy.ops.outliner.orphans_purge(do_recursive=True)
bpy.ops.wm.save_as_mainfile(filepath=f'/home/claude/f2/m/p_{tag}.blend', compress=False)
json.dump(rows, open(f'/home/claude/f2/m/p_{tag}.json', 'w'), ensure_ascii=False)
print(tag, 'kept', len(keep), 'polys', sum(r[3] for r in rows))
