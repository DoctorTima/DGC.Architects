import bpy,os,json,collections
bpy.ops.wm.open_mainfile(filepath='/workspace/pine/work/vzr/x39.blend')
D=collections.defaultdict(list);tot=0
for i in bpy.data.images:
    if i.source in('GENERATED','VIEWER') or not i.users or i.packed_file: continue
    p=bpy.path.abspath(i.filepath);tot+=1
    if not os.path.exists(p): D[os.path.dirname(p)].append(os.path.basename(p))
json.dump(D,open('/workspace/pine/miss.json','w'),indent=0);print('IMAGES',tot,'MISSING',sum(map(len,D.values())))
for k,v in D.items(): print('MD',k,len(v))
