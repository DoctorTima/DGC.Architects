import bpy, bmesh, re, json
from mathutils import Vector, Matrix
bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene
for t in ('kab', 'mb', 'dom'):
    with bpy.data.libraries.load(f'/home/claude/f2/m/p_{t}.blend') as (a, b): b.objects = list(a.objects)
    for o in b.objects:
        if o: S.collection.objects.link(o)
bpy.context.view_layer.update()
def root(n): return [o for o in S.objects if o.get('root') == n]
def rm(objs):
    for o in objs: bpy.data.objects.remove(o, do_unlink=True)
# bake world transforms into meshes, single users
dg = bpy.context.evaluated_depsgraph_get()
news = []
for o in [o for o in S.objects if o.type == 'MESH']:
    if not len(o.data.polygons): continue
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg)
    for i, s in enumerate(o.material_slots):
        if i < len(me.materials): me.materials[i] = s.material
    M = o.matrix_world.copy(); me.transform(M)
    if M.to_3x3().determinant() < 0:
        bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.reverse_faces(bm, faces=bm.faces[:]); bm.to_mesh(me); bm.free()
    news.append((o.name, o.get('root'), me))
rm(list(S.objects))
for n, r, me in news:
    o = bpy.data.objects.new(n, me); o['root'] = r; S.collection.objects.link(o)
def crop(objs, x0=None, x1=None, y0=None, y1=None, z0=None, z1=None):
    for o in objs:
        bm = bmesh.new(); bm.from_mesh(o.data)
        for co, no in ((x0, (-1, 0, 0)), (x1, (1, 0, 0)), (y0, (0, -1, 0)), (y1, (0, 1, 0)), (z0, (0, 0, -1)), (z1, (0, 0, 1))):
            if co is None: continue
            p = Vector([abs(c) * co for c in no])
            bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=p, plane_no=no, clear_outer=True, dist=1e-5)
        bm.to_mesh(o.data); bm.free()
# hall floor out of the slab between the storeys
crop(root('D:Группа#36'), 9.25, 13.49, 6.93, 9.92)
bpy.context.view_layer.update()
bpy.ops.wm.save_as_mainfile(filepath='/home/claude/f2/m/all0.blend', compress=False)
print('objects', len(S.objects), 'polys', sum(len(o.data.polygons) for o in S.objects))
