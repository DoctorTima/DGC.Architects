import bpy,sys,re
bpy.ops.wm.open_mainfile(filepath=sys.argv[-2])
from mathutils import Vector
for r in sys.argv[-1].split(','):
    print('==',r)
    for o in bpy.context.scene.objects:
        if o.get('root')==r:
            v=[x.co for x in o.data.vertices]
            print('  ',o.name[:26].ljust(26),*['%.2f..%.2f'%(min(p[i] for p in v),max(p[i] for p in v)) for i in range(3)],len(o.data.polygons),[m.name[:26] if m else None for m in o.data.materials][:5])
