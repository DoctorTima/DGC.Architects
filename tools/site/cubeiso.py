# Изометрия этажей CUBE.: тела из cubegeo.py, мягкий свет Cycles, линии по своему буферу глубины. python3 cubeiso.py [этажи]
import sys,math,os,json,pickle
import numpy as np
from PIL import Image,ImageDraw,ImageFont
import cubegeo as C
from cubeplan import AM,AP
HERE='/home/claude/dgc.architects/tools/site/'; G='/home/claude/dgc.architects/site/gal/'; WK='/home/claude/site/cube/'
ZC=1.45; EL=math.radians(43); W,H=2000,1450; PX=67.; SS=2; CY=.0
h=lambda s:tuple(int(s[i:i+2],16)/255 for i in(1,3,5))
FL,WA,WD,SO,SE,PL,PT,RG,DK,FR,ST=map(h,('#efedea','#e6e3de','#e0d4be','#c6beb2','#f4f3f0','#9da48b','#b4aca0','#e0d7c8','#6b655c','#f2f1ee','#f3f1ee')); INK=h('#1b1b19')
r_=np.array([1,1,0])/2**.5; f_=np.array([-math.cos(EL)/2**.5,math.cos(EL)/2**.5,-math.sin(EL)]); u_=np.array([-math.sin(EL)/2**.5,math.sin(EL)/2**.5,math.cos(EL)])
S=[]  # (вершины, грани, цвет, гладкое, цвет верха или None)
def solid(v,f,c,sm=False,cap=None): S.append((np.array(v,float),f,c,sm,cap))
def prism(q,z0,z1,c,cap=None,sm=False):
    n=len(q); a=sum(q[i][0]*q[(i+1)%n][1]-q[(i+1)%n][0]*q[i][1] for i in range(n)); q=q if a>0 else q[::-1]
    solid([(x,y,z0) for x,y in q]+[(x,y,z1) for x,y in q],[tuple(range(n))[::-1],tuple(range(n,2*n))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)],c,sm,cap)
def box(x0,y0,z0,x1,y1,z1,c,cap=None): x0,x1=sorted((x0,x1)); y0,y1=sorted((y0,y1)); prism([(x0,y0),(x1,y0),(x1,y1),(x0,y1)],z0,z1,c,cap)
class At:  # местные координаты: a по часовой, +y = спинка
    def __init__(s,x,y,a=0): s.x,s.y=x,y; t=math.radians(-a); s.c,s.s=math.cos(t),math.sin(t)
    def p(s,x,y): return s.x+x*s.c-y*s.s,s.y+x*s.s+y*s.c
    def box(s,x0,y0,z0,x1,y1,z1,c): prism([s.p(x0,y0),s.p(x1,y0),s.p(x1,y1),s.p(x0,y1)],z0,z1,c)
    def leg(s,x,y,z1,c=DK,q=.018,z0=0): s.box(x-q,y-q,z0,x+q,y+q,z1,c)
def cyl(x,y,q,z0,z1,c,n=28,q1=None):
    a=[2*math.pi*i/n for i in range(n)]; q1=q1 or q
    solid([(x+q*math.cos(t),y+q*math.sin(t),z0) for t in a]+[(x+q1*math.cos(t),y+q1*math.sin(t),z1) for t in a],[tuple(range(n))[::-1],tuple(range(n,2*n))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)],c,True)
def ball(x,y,z,a,b,d,c,n=20,m=10):
    v=[]; f=[]
    for j in range(m+1):
        t=math.pi*j/m
        for i in range(n): p=2*math.pi*i/n; v.append((x+a*math.sin(t)*math.cos(p),y+b*math.sin(t)*math.sin(p),z+d*math.cos(t)))
    for j in range(m):
        for i in range(n): f.append((j*n+i,(j+1)*n+i,(j+1)*n+(i+1)%n,j*n+(i+1)%n))
    solid(v,f,c,True)
def item(t,*v):
    if t=='rack':
        x,y0,y1=v
        for y in(y0,y1): box(x-.02,y-.02,0,x+.02,y+.02,1.42,DK); box(x-.22,y-.02,0,x+.22,y+.02,.04,DK)
        box(x-.015,y0,1.38,x+.015,y1,1.42,DK); n=int((y1-y0)/.16)
        for i in range(n):
            if i%6==4: continue
            y=y0+.12+(y1-y0-.24)*(i+.5)/n; z=.45+(.12,.3,.05,.22,.16)[i%5]; box(x-.21,y-.035,z,x+.21,y+.035,1.34,(SO,SE,PT,WD,SE)[i%5])
    elif t=='pouf': x,y,a,w,d=v; box(x-w/2,y-d/2,0,x+w/2,y+d/2,.42,SO if w>.7 else PT)
    elif t=='sofa': x,y,a,w,d=v; q=At(x,y,a); q.box(-w/2,-d/2,0,w/2,d/2,.42,SO); q.box(-w/2+.06,d/2-.1-d*.24,.42,w/2-.06,d/2-.08,.74,SO)
    elif t=='part':
        x0,y0,x1,y1=v; n=3; b=(x1-x0)/n; yy=y0 if abs(y0-7.7)<.01 or abs(y0-4.8)<.01 else y1
        for i in range(n+1): x=x0+b*i; box(x-.02,y0,0,x+.02,y1,ZC-.02,WA)
        for i in range(n): x=x0+b*i; box(x,yy-.02,0,x+.15,yy+.02,ZC-.02,WA); box(x+.87,yy-.02,0,x+b,yy+.02,ZC-.02,WA)
    elif t=='partv': x,y0,y1,(a,b)=v; box(x-.02,y0,0,x+.02,a,ZC-.02,WA); box(x-.02,b,0,x+.02,y1,ZC-.02,WA)
    elif t=='wc': x,y,a=v; q=At(x,y,a+180); q.box(-.19,-.15,0,.19,0,.78,SE); q.box(-.17,-.53,0,.17,-.15,.42,SE)
    elif t=='sinks': x0,y0,x1,y1=v; box(x0,y0,.72,x1,y1,.86,SE); box(x0+.06,y0+.05,0,x1-.06,y1-.05,.72,WD)
    elif t=='shelf':
        x0,y0,x1,y1,n=v; top=1.42; H_=x1-x0>y1-y0
        for i in range(n+1):
            k=(x1-x0 if H_ else y1-y0)*i/n
            if H_: box(x0+k-.02,y0,0,x0+k+.02,y1,top,WD)
            else: box(x0,y0+k-.02,0,x1,y0+k+.02,top,WD)
        for z in(.05,.5,.95,1.4): box(x0,y0,z-.02,x1,y1,z+.02,WD)
    elif t=='counter': x0,y0,x1,y1,z=v; box(x0,y0,z-.07,x1,y1,z,SE); box(x0+.04,y0+.05,0,x1-.04,y1-.05,z-.07,WA)
    elif t=='table':
        x0,y0,x1,y1,z=v; box(x0,y0,z-.06,x1,y1,z,SE); k=.22
        if x1-x0>y1-y0: box(x0+k,y0+.12,0,x0+k+.1,y1-.12,z-.06,WA); box(x1-k-.1,y0+.12,0,x1-k,y1-.12,z-.06,WA)
        else: box(x0+.12,y0+k,0,x1-.12,y0+k+.1,z-.06,WA); box(x0+.12,y1-k-.1,0,x1-.12,y1-k,z-.06,WA)
    elif t=='round': x,y,q=v; cyl(x,y,q,.5,.54,DK); cyl(x,y,.03,0,.5,DK,10)
    elif t=='lowtable': x,y,a,w,d=v; q=At(x,y,a); q.box(-w/2,-d/2,.32,w/2,d/2,.38,SE); q.box(-w/2+.15,-d/2+.12,0,w/2-.15,d/2-.12,.32,WA)
    elif t=='rug': x0,y0,x1,y1=v; box(x0,y0,0,x1,y1,.02,RG)
    elif t=='stool':
        x,y,a=v; q=At(x,y,a); cyl(x,y,.18,.68,.73,SO,20)
        for k in((-.13,-.13),(.13,-.13),(-.13,.13),(.13,.13)): q.leg(*k,.68)
        q.box(-.16,.15,.73,.16,.19,.93,SO)
    elif t in('chair','wire','office'):
        x,y,a=v; q=At(x,y,a); w=.22 if t=='chair' else .25; c=SE if t!='wire' else SO; q.box(-w,-w,.42,w,w,.47,c); q.box(-w,w-.03,.47,w,w+.02,.86,c)
        if t=='office': q.box(-.03,-.03,.06,.03,.03,.42,DK); q.box(-.26,-.03,.02,.26,.03,.07,DK); q.box(-.03,-.26,.02,.03,.26,.07,DK)
        else:
            for k in((-w+.03,-w+.03),(w-.03,-w+.03),(-w+.03,w-.03),(w-.03,w-.03)): q.leg(*k,.42)
    elif t=='screenlet': x,y=v; box(x-.27,y-.015,.85,x+.27,y+.015,1.18,DK); box(x-.03,y-.03,.75,x+.03,y+.03,.88,DK)
    elif t=='arm': x,y,a=v; q=At(x,y,a); q.box(-.36,-.34,.2,.36,.34,.42,SO); q.box(-.36,.2,.42,.36,.34,.78,SO); q.box(-.36,-.34,.42,-.27,.34,.58,SO); q.box(.27,-.34,.42,.36,.34,.58,SO); [q.leg(*k,.2) for k in((-.32,-.3),(.32,-.3),(-.32,.3),(.32,.3))]
    elif t=='bean':  # кресло-мешок: тело вращения с наклоном к спинке
        x,y,a=v; q=At(x,y,a); n=26; pr=((.0,.34),(.08,.42),(.2,.445),(.34,.41),(.48,.33),(.62,.23),(.74,.13),(.82,.05)); V=[]
        for z,r in pr:
            for i in range(n): p=2*math.pi*i/n; V.append((*q.p(r*math.cos(p),r*math.sin(p)+.2*max(0,z-.2)**.9),z))
        F=[(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i) for j in range(len(pr)-1) for i in range(n)]+[tuple(range((len(pr)-1)*n,len(pr)*n))]; solid(V,F,SE,True)
    elif t=='plant':
        x,y,q=v; cyl(x,y,.17,0,.38,PT,20,.21)
        for i in range(7): a=i*2.4; k=q*.5*(i>0); ball(x+k*math.cos(a),y+k*math.sin(a),.82+.1*(i%3)+(.28 if i==0 else 0),q*.5,q*.5,q*.56,PL,12,7)
    elif t=='screen': x0,x1,y=v; box(x0,y-.03,.35,x1,y+.03,1.42,DK)
    elif t=='easel':
        x,y,a=v; q=At(x,y,a+180); q.box(-.3,-.02,.62,.3,.02,1.42,SE); q.leg(-.2,.03,1.42); q.leg(.2,.03,1.42); q.box(-.3,-.05,.58,.3,.05,.62,DK); q.box(-.018,.03,.0,.018,.066,1.3,DK); q.leg(0,.3,.5)
    elif t=='amph':
        Z=(.2,.4,.6,.8,1.0,1.2,1.4,1.3)  # отметки верха ступеней
        Z=(.2,.4,.6,.8,1.0,1.2,1.4,1.4)
        for (x0,y0,x1,y1),z in zip(AM,Z): box(x0,y0,0,x1,y1,z,WA)
        for (x0,y0,x1,y1),z in zip(AP,(.2+.2,.4,.6+.4,.8,1.2,1.4,1.4)): pass
        for (x0,y0,x1,y1),z in zip(AP,(.6,.4,1.0,.8,1.2,1.4,1.4)): box(x0,y0,z,x1,y1,z+.07,SO)
def stairs(f):
    T=.2875; B=lambda x0,y0,x1,y1,z: box(x0,y0,z-.3,x1,y1,z,ST)
    def step(k):
        z=.16*k
        if k<=6: x=.87-T*k; B(x,-1.13,x+T,.37,z); k==6 and B(-2.36,-1.13,-.855,.37,z)
        elif k<=12: y=-1.13-T*(k-6); B(-2.36,y,-.86,y+T,z); k==12 and B(-2.36,-4.3,-.86,-2.855,z)
        elif k<=18: x=-.86+T*(k-13); B(x,-4.3,x+T,-2.86,z); k==18 and B(.865,-4.3,2.36,-2.86,z)
        else: y=-2.86+T*(k-19); B(.87,y,2.36,y+T,z)
    return step
def up2(k):
    T=.2875; z=.16*k
    if k<=12: y=3.24+T*(k-1); return 0,y,1.5,y+T,z
    y=6.69-T*(k-12); return -1.5,y,0,y+T,z
def scene(f):
    S.clear(); zs=-.35
    if f==1: box(-9.02,-9.02,zs,9.02,9.02,0,FL); box(-9.6,-.9,-.35,-9.02,2.85,-.12,FL)
    else:
        from shapely.geometry import Polygon,box as bx
        u=Polygon(C.SLAB[f]).difference(bx(-1.5,3.24,1.5,8.8))
        pts=list(u.exterior.coords)[:-1]; prism(pts,zs,0,FL)
    from shapely.geometry import box as rect,Polygon as Pg
    from shapely.ops import unary_union
    U=None; lo=0 if f==1 else zs  # части не накладываются: иначе совпадающие грани чернеют
    for q in C.walls(f)+[(x-.26,y-.26,x+.26,y+.26) for x,y in C.COL]:
        b=rect(*q); n=b if U is None else b.difference(U); U=b if U is None else unary_union([U,b])
        for t in(n.geoms if hasattr(n,'geoms') else [n]):
            if t.area>1e-4: prism(list(t.exterior.coords)[:-1],lo if f==1 or abs(t.centroid.x)>8.6 or t.centroid.y>8.6 else 0,ZC,WA,INK)
    for hx,hy,a0,a1,B in C.doors(f):
        if wood(f,hx):
            q=At(hx,hy,a1); q.box(0,-.02,0,B,.02,ZC-.02,PT)
    st=stairs(f)
    for k in range(1,10): st(k)
    for k in range(1,9): x0,y0,x1,y1,z=up2(k); box(x0,y0,z-.3,x1,y1,z,ST)
    if f>1:
        o=len(S)
        for k in range(13,25): st(k)
        for k in range(13,25): x0,y0,x1,y1,z=up2(k); box(x0,y0,z-.3,x1,y1,z,ST)
        box(-1.5,6.69,1.92-.3,1.5,8.72,1.92,ST)
        for i in range(o,len(S)): S[i][0][:,2]-=4
    if f==4: box(-8.15,-7.8,-.35,-7.85,5.4,-.02,WA); box(-7.85,2.62,-.35,-3.7,2.92,-.02,WA)
    for q in C.items(f): item(*q)
    # каркас
    if f>1:
        k=9.84; b=.12
        for a in C.POST:
            for x,y in((a,k),(a,-k),(k,a),(-k,a)):
                if (x,y) in done: continue
                done.add((x,y)); box(x-b,y-b,zs,x+b,y+b,ZC,FR,INK)
        done.clear()
done=set()
def wood(f,hx): return (f==1 and (hx>3.5 or abs(hx+3.02)<.01)) or (f==3 and hx<-5)
def proj(v): return np.c_[(v@r_)*PX*SS+W*SS/2,H*SS/2-((v@u_)-CY)*PX*SS,v@f_]
def raster():
    hh,ww=H*SS,W*SS; Z=np.full((hh,ww),1e9,np.float32); I=np.full((hh,ww),-1,np.int32); N=np.zeros((hh,ww,3),np.float32); Cc=np.zeros((hh,ww),bool)
    for j,(v,fs,c,sm,cap) in enumerate(S):
        P=proj(v)
        for fi,f in enumerate(fs):
            n=np.zeros(3)
            for a in range(len(f)): n+=np.cross(v[f[a]],v[f[(a+1)%len(f)]])
            L=np.linalg.norm(n)
            if L<1e-9: continue
            n/=L
            if n@f_>-1e-6: continue
            q=P[list(f)]; x0,x1=int(max(0,q[:,0].min())),int(min(ww-1,q[:,0].max()+1)); y0,y1=int(max(0,q[:,1].min())),int(min(hh-1,q[:,1].max()+1))
            if x1<x0 or y1<y0: continue
            m=Image.new('L',(x1-x0+1,y1-y0+1)); ImageDraw.Draw(m).polygon([(a-x0,b-y0) for a,b in q[:,:2]],fill=1); m=np.asarray(m).astype(bool)
            # глубина по плоскости
            A=np.c_[q[:,0],q[:,1],np.ones(len(q))]; s=np.linalg.lstsq(A,q[:,2],rcond=None)[0]; yy,xx=np.mgrid[y0:y1+1,x0:x1+1]; z=(s[0]*xx+s[1]*yy+s[2]).astype(np.float32)
            t=m&(z<Z[y0:y1+1,x0:x1+1]-1e-5); Z[y0:y1+1,x0:x1+1][t]=z[t]; I[y0:y1+1,x0:x1+1][t]=j; N[y0:y1+1,x0:x1+1][t]=(0,0,0) if sm else n; Cc[y0:y1+1,x0:x1+1][t]=cap is not None and n[2]>.9
    return Z,I,N,Cc
def cycles(out):
    import bpy
    bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; mats={}
    for v,fs,c,sm,cap in S:
        if c not in mats:
            m=bpy.data.materials.new('m'); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; lin=[t/12.92 if t<=.04045 else ((t+.055)/1.055)**2.4 for t in c]; b.inputs['Base Color'].default_value=(*lin,1); b.inputs['Roughness'].default_value=1; b.inputs['Specular IOR Level'].default_value=0; mats[c]=m
        me=bpy.data.meshes.new('o'); me.from_pydata(v.tolist(),[],[list(f) for f in fs]); me.materials.append(mats[c]); o=bpy.data.objects.new('o',me); sc.collection.objects.link(o)
        if sm: me.polygons.foreach_set('use_smooth',[len(f)<5 for f in fs])
    cam=bpy.data.cameras.new('c'); cam.type='ORTHO'; cam.ortho_scale=W/PX; cam.clip_end=300; co=bpy.data.objects.new('c',cam); sc.collection.objects.link(co); sc.camera=co
    import mathutils; R=mathutils.Matrix((r_.tolist(),u_.tolist(),(-f_).tolist())).transposed(); M=R.to_4x4(); pos=-f_*80+u_*CY; M.translation=mathutils.Vector(pos.tolist()); co.matrix_world=M
    w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(1,.995,.985,1); w.node_tree.nodes['Background'].inputs[1].default_value=.72
    l=bpy.data.lights.new('s','SUN'); l.energy=1.55; l.angle=math.radians(9); l.color=(1,.985,.96); lo=bpy.data.objects.new('s',l); sc.collection.objects.link(lo); lo.rotation_euler=(math.radians(38),math.radians(-8),math.radians(-62))
    sc.render.engine='CYCLES'; sc.cycles.samples=72; sc.cycles.use_denoising=True; sc.cycles.max_bounces=5; sc.render.resolution_x,sc.render.resolution_y=W,H; sc.render.film_transparent=True; sc.view_settings.view_transform='Standard'; sc.render.image_settings.file_format='PNG'; sc.render.image_settings.color_mode='RGBA'; sc.render.filepath=out; bpy.ops.render.render(write_still=True)
def lines(Z,I,N):
    dz=.12
    def d(a,b,za,zb,na,nb,ia,ib): return (ia!=ib)&((np.abs(za-zb)>dz)|(np.abs((na*nb).sum(-1)-1)>.01)&(((na*na).sum(-1)+(nb*nb).sum(-1))>.5)) | (ia==ib)&((na*na).sum(-1)>.5)&((nb*nb).sum(-1)>.5)&((na*nb).sum(-1)<.95) | ((ia!=ib)&((ia<0)|(ib<0)))
    E=np.zeros(Z.shape,np.float32); a=d(0,0,Z[:,1:],Z[:,:-1],N[:,1:],N[:,:-1],I[:,1:],I[:,:-1]); b=d(0,0,Z[1:],Z[:-1],N[1:],N[:-1],I[1:],I[:-1]); E[:,1:]+=a; E[1:]+=b
    out=(I[:,1:]<0)!=(I[:,:-1]<0); O=np.zeros(Z.shape,np.float32); O[:,1:]+=out; O[1:]+=(I[1:]<0)!=(I[:-1]<0)
    return np.clip(E,0,1),np.clip(O,0,1)
def glasslay(f,Z):
    """стекло и ограждения: заливка и рёбра с проверкой глубины"""
    hh,ww=Z.shape; fill=np.zeros((hh,ww),np.float32); ed=np.zeros((hh,ww),np.float32); void=np.zeros((hh,ww),np.float32)
    def quad(q,a,fill=fill):
        P=proj(np.array(q,float)); m=Image.new('L',(ww,hh)); ImageDraw.Draw(m).polygon([tuple(t[:2]) for t in P],fill=1); ys,xs=np.nonzero(np.asarray(m))
        if not len(ys): return
        A=np.c_[P[:,0],P[:,1],np.ones(len(P))]; s=np.linalg.lstsq(A,P[:,2],rcond=None)[0]; z=s[0]*xs+s[1]*ys+s[2]; k=z<Z[ys,xs]+.01; fill[ys[k],xs[k]]=1-(1-fill[ys[k],xs[k]])*(1-a)
    def line(a,b,w=1.6,al=1):
        a,b=proj(np.array([a,b],float)); n=int(max(abs(b-a)[:2])*1.5)+2; t=np.linspace(0,1,n)[:,None]; q=a+(b-a)*t
        for dx in np.arange(-w/2,w/2+.01,.5):
            for dy in np.arange(-w/2,w/2+.01,.5):
                if dx*dx+dy*dy>w*w/4+.01: continue
                x=np.round(q[:,0]+dx).astype(int); y=np.round(q[:,1]+dy).astype(int); k=(x>=0)&(x<ww)&(y>=0)&(y<hh); x,y,z=x[k],y[k],q[k,2]; k=z<Z[y,x]+.03; ed[y[k],x[k]]=np.maximum(ed[y[k],x[k]],al)
    def pane(x0,y0,x1,y1,z1,top,a,m=()):
        quad([(x0,y0,0),(x1,y1,0),(x1,y1,z1),(x0,y0,z1)],a); line((x0,y0,0),(x1,y1,0),1.4,.7); line((x0,y0,z1),(x1,y1,z1),top)
        for x,y in((x0,y0),(x1,y1),*m): line((x,y,0),(x,y,z1),1.6,.85)
    for x0,y0,x1,y1 in C.glass(f):
        o=(x0==x1 and abs(x0)==9 and y0<-3) or y0==y1==-9
        m=[(x0,t) for t in range(-7,0,2)] if o and x0==x1 else [(t,y0) for t in range(-7,8,2)] if o else []
        pane(x0,y0,x1,y1,ZC,3.4 if o else 2.6,.10 if o else .09,m)
    for q in C.rails(f): pane(*q,1.05,3,.07)
    for hx,hy,a0,a1,B in C.doors(f):  # открытые створки
        t=math.radians(a1); e=(hx+B*math.cos(t),hy-B*math.sin(t))
        if not wood(f,hx): pane(hx,hy,*e,ZC,2.6,.1)
    if f>1:  # второй свет тем же тоном, что на плане, и низ каркаса тонкой линией
        quad([(-9,-9,-.35),(9,-9,-.35),(9,9,-.35),(-9,9,-.35)],.115,void)
        for k in(9.96,9.72):
            for a,b in(((-k,-k),(k,-k)),((k,-k),(k,k)),((k,k),(-k,k)),((-k,k),(-k,-k))): line((*a,-.35),(*b,-.35),1.4,.42)
    return fill,ed,void
def badges(im,f):
    d=ImageDraw.Draw(im); F=ImageFont.truetype('/home/claude/site/v7/plex-latin-400.ttf',31)
    occ={1:{6:(6.2,8.25,0),5:(7.4,5.75,.9),3:(-3.0,7.4,0),4:(5.2,1.0,0)},2:{},3:{1:(-4.6,-.5,0),2:(-2.5,7.5,0),3:(4.25,5.67,0),4:(5.55,.3,0)},4:{1:(4.25,5.67,0),3:(-4.35,6.0,0)}}[f]
    for x,y,n in C.NUM[f]:
        q=proj(np.array([occ.get(n,(x,y,0))],float))[0]; X_,Y_=q[0]/SS,q[1]/SS; R=25
        big=Image.new('RGBA',(R*8+8,R*8+8)); ImageDraw.Draw(big).ellipse((4,4,R*8+4,R*8+4),fill=(140,45,62,255)); big=big.resize((R*2+2,R*2+2),Image.LANCZOS); im.paste(big,(round(X_-R-1),round(Y_-R-1)),big); d.text((X_,Y_+1),str(n),font=F,fill='white',anchor='mm')
def make(f):
    scene(f); os.environ.get('REUSE') or cycles(WK+f'cy{f}.png'); Z,I,N,Cp=raster(); E,O=lines(Z,I,N); g,ge,vo=glasslay(f,Z)
    im=Image.open(WK+f'cy{f}.png').convert('RGBA').resize((W*SS,H*SS),Image.BICUBIC); a=np.asarray(im).astype(np.float32)/255; al=(I>=0).astype(np.float32); c=a[...,:3]/np.maximum(a[...,3:],.02) if 0 else a[...,:3]
    c=np.where(Cp[...,None],np.array(INK,np.float32),c)
    def mul(img,mask,col,k): m=(mask*k)[...,None]; return img*(1-m)+np.array(col,np.float32)*m
    from scipy.ndimage import maximum_filter
    hl=h('#55544e'); e2=maximum_filter(E,2); o2=maximum_filter(O,2)
    def over(c,A,col,a):  # слой с прозрачностью поверх того, что уже есть
        N=a+A*(1-a); return (np.array(col,np.float32)*a[...,None]+c*(A*(1-a))[...,None])/np.maximum(N,1e-4)[...,None],N
    c,A_=over(c,al,h('#8f7f5e'),vo); c,A_=over(c,A_,h('#a09a8f'),g); c=mul(c,e2,hl,.62); c=mul(c,o2,INK,.72); c=mul(c,ge,INK,.72); A_=np.maximum.reduce([A_,e2*.62,o2*.72,ge*.72])
    pm=Image.fromarray((np.dstack([np.clip(c,0,1)*A_[...,None],A_])*255).round().astype(np.uint8),'RGBA'); p=np.asarray(pm).astype(np.float32).reshape(H,SS,W,SS,4).mean((1,3))/255; rgb=p[...,:3]/np.maximum(p[...,3:],1e-3); out=Image.fromarray((np.clip(np.dstack([rgb,p[...,3]]),0,1)*255).round().astype(np.uint8),'RGBA'); badges(out,f); return out
if __name__=='__main__':
    for f in [int(t) for t in sys.argv[1:]] or (1,2,3,4):
        m=make(f); n=f'pl_cube_i{f}'; m.save(WK+n+'.png'); s=m.resize((1000,round(1000*m.height/m.width)),Image.LANCZOS); m.save(G+n+'.webp',quality=88,alpha_quality=92,method=6); s.save(G+n+'_s.webp',quality=86,alpha_quality=92,method=6); J=json.load(open(HERE+'gal.json')); J[n]=[*m.size,*s.size]; json.dump(J,open(HERE+'gal.json','w')); print(n,flush=True)
