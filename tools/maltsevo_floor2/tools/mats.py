import bpy, json, numpy as np, os, re
from PIL import Image
bpy.ops.wm.open_mainfile(filepath='/home/claude/f2/m/all0.blend')
SK=json.load(open('/home/claude/f2/m/skpmat.json')); TG={'K':'kab','M':'mb','D':'dom'}
area={}; tri={}; roots={}
for o in bpy.context.scene.objects:
    me=o.data
    n=len(me.polygons); A=np.zeros(n); me.polygons.foreach_get('area',A); mi=np.zeros(n,int); me.polygons.foreach_get('material_index',mi); lt=np.zeros(n,int); me.polygons.foreach_get('loop_total',lt)
    for i in np.unique(mi):
        m=me.materials[i] if i<len(me.materials) else None; k=m.name if m else '-'
        area[k]=area.get(k,0)+A[mi==i].sum(); tri[k]=tri.get(k,0)+int((lt[mi==i]-2).sum()); roots.setdefault(k,set()).add(o.get('root'))
out={}
for k in sorted(area,key=lambda k:-area[k]):
    m=bpy.data.materials.get(k); img=None; col=None; alpha=1
    if m and m.node_tree:
        for nd in m.node_tree.nodes:
            if nd.type=='BSDF_PRINCIPLED':
                col=[round(v,3) for v in nd.inputs['Base Color'].default_value[:3]]; alpha=round(nd.inputs['Alpha'].default_value,2)
            if nd.type=='TEX_IMAGE' and nd.image: img=nd.image
    info=SK[TG[k[0]]] if k[0] in TG and k[1]==':' else {}
    base=re.sub(r'\.\d{3}$','',k[2:]); sk=info.get(base) or info.get(base.replace('<','_').replace('>','_')) or {}
    f=None
    if img:
        try:
            w,h=img.size; px=np.empty(w*h*4,np.float32); img.pixels.foreach_get(px); im=Image.fromarray((np.flipud(px.reshape(h,w,4))*255+.5).astype('uint8'),'RGBA')
            f='tex/'+re.sub(r'[^\w.-]+','_',k)+'.png'; im.save('/home/claude/f2/'+f)
        except Exception as e: print('IMG',k,e)
    out[k]=dict(area=round(float(area[k]),3),tri=tri[k],roots=sorted(roots[k])[:6],col=col,alpha=alpha,tex=f,size=list(img.size) if img else None,sk={x:sk.get(x) for x in('type','color','cz','trans','ut','avg')} if sk else None)
json.dump(out,open('/home/claude/f2/m/mats.json','w'),ensure_ascii=False,indent=0)
for k,v in out.items():
    s=v['sk'] or {}
    print(k[:40].ljust(40),'%8.2f'%v['area'],v['tri'],v['size'],s.get('type'),s.get('color'),v['alpha'],s.get('trans'),','.join(r[2:16] for r in v['roots'])[:50])
