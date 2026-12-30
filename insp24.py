# lists what stands at the roof edges of the house and the garage
import bpy,mathutils
bpy.ops.wm.open_mainfile(filepath='/workspace/pine/work/vzr/x39.blend')
f=open('/workspace/pine/insp24.txt','w')
for o in bpy.context.scene.objects:
    if o.type!='MESH' or not o.data.vertices: continue
    q=[o.matrix_world@mathutils.Vector(b) for b in o.bound_box];lo=[min(a[i] for a in q) for i in range(3)];hi=[max(a[i] for a in q) for i in range(3)]
    if hi[0]-lo[0]>60 or hi[1]-lo[1]>60 or hi[2]<3.0 or hi[2]>10 or lo[0]<-3 or hi[0]>32 or lo[1]<-2 or hi[1]>24: continue
    print(o.name,[round(a,2) for a in lo+hi],'hid' if o.hide_render else '',len(o.data.polygons),[m.name for m in o.data.materials if m][:3],file=f)
f.close();print('INSP24 ok')
