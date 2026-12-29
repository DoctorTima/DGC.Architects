import sys, json, time
sys.path.insert(0, "/home/claude/addons")
import bpy, blender_skp_io
from mathutils import Vector
src, out = sys.argv[-2:]
t = time.time()
bpy.ops.wm.read_factory_settings(use_empty=True)
blender_skp_io.register()
bpy.ops.import_scene.skp(filepath=src)
print("import", round(time.time() - t, 1), "s", flush=True)
rows = []
for o in bpy.context.scene.objects:
    r = dict(name=o.name, type=o.type, parent=o.parent.name if o.parent else None, hide=o.hide_get() or o.hide_viewport, polys=0, mats=[])
    if o.type == 'MESH':
        r['polys'] = len(o.data.polygons)
        r['mats'] = sorted({s.material.name for s in o.material_slots if s.material})
        bb = [o.matrix_world @ Vector(c) for c in o.bound_box]
        r['lo'] = [round(min(v[i] for v in bb), 3) for i in range(3)]
        r['hi'] = [round(max(v[i] for v in bb), 3) for i in range(3)]
    elif o.type == 'CAMERA':
        r['mw'] = [list(x) for x in o.matrix_world]; r['fov'] = o.data.angle; r['fit'] = o.data.sensor_fit
    rows.append(r)
json.dump(rows, open(out + '.json', 'w'), ensure_ascii=False)
print("objects", len(rows), "polys", sum(r['polys'] for r in rows), flush=True)
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=out + '.blend', compress=False)
print("SAVED", flush=True)
