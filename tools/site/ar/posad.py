from glb import *; from out import *; from PIL import Image; import json
from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
R='/home/claude/dgc.architects/posad/models/'; H='/home/claude/site/v6/ar/'; g=G('posad_raw.glb'); inf=json.load(open(R+'scene.json')); inst=np.fromfile(R+'inst.bin',np.float32).reshape(-1,4,4); rng=np.random.default_rng(5)
srgb=lambda c:np.where(c<=.0031308,12.92*c,1.055*np.clip(c,0,1)**(1/2.4)-.055)
KEEP=lambda n:(.3,1.5) if 'Tree' in n else (1,1) if 'Field' in n else (.13,2.3) if any(k in n for k in('Juniper','Abelia','Cistus','Yew')) else (.25,1.6) if any(k in n for k in('Laven','Arrhen','Mexican','Penni','Herb')) else (1,1)
def thin(P,N,T,I,k,s):
    if k==1: return P,N,T,I
    _,w=np.unique(np.round(P,3),axis=0,return_inverse=True); w=w.reshape(-1); J=w[I]; n=w.max()+1; e=np.concatenate([J[:,[0,1]],J[:,[1,2]]]); c,l=connected_components(coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),shape=(n,n)),directed=False); lv=l[w]; sz=np.bincount(l[J[:,0]],minlength=c); keep=(rng.random(c)<k)|(sz>40); 
    ce=np.stack([np.bincount(lv,P[:,i],c)/np.maximum(np.bincount(lv,minlength=c),1) for i in range(3)],1)[lv]; sm=(sz<=40)[lv]; P=np.where(sm[:,None],ce+(P-ce)*s,P); return P,N,T,I[keep[l[J[:,0]]]]
parts={}; cols=[]; pend=[]
add=lambda m,*a:parts.setdefault(m,[]).append(a)
for n,m,M,A,I in g.meshes():
    mt=m['name']; P=A['POSITION']; N=A['NORMAL'][:,:3]; T=A.get('_T'); a=T[:,:3]**2 if T is not None else None; ns=np.linalg.inv(M[:3,:3]).T
    if n.startswith('PL_'):
        s0,b=inf['inst'][n]; X=inst[s0:s0+b].transpose(0,2,1); k,s=KEEP(n); sel=rng.random(b)<(0 if 'Field' in n else 1); P=P@M[:3,:3].T+M[:3,3]; N=N@ns.T; P1,N1,a1,I1=thin(P,N,a,I,1 if 'Field' in n else k,s)
        for x in X[sel]: h=(.9+.2*rng.random(3))*(1 if 'Rock' in n else 1.75); pend.append((P1@x[:3,:3].T+x[:3,3],N1@np.linalg.inv(x[:3,:3]),a1*h,I1))
        continue
    W=P@M[:3,:3].T+M[:3,3]; N=N@ns.T; U=A.get('TEXCOORD_0'); one=lambda c:np.tile(np.array(c,float),(len(P),1))
    if mt=='flat': pend.append((W,N,a,I))
    elif mt=='roof': add('roof',W,N,np.stack([U[:,0]*2.38/.186,U[:,1]],1),I)
    elif mt in('H','B'): add('mass',W,N,None,I)
    elif mt in('glass','water','skirt','glow'): add(mt,W,N,None,I)
    elif mt=='fire': continue
    else: add(mt,W,N,U,I)
import fast_simplification as fs
def simp(W,N,a,I,ratio):
    c=np.unique(np.round(srgb(a)*31).astype(int),axis=0,return_inverse=True)[1].reshape(-1); out=[]
    for k in np.unique(c):
        J=I[c[I[:,0]]==k]
        if len(J)<200: 
            out.append((W[J].reshape(-1,3),N[J].reshape(-1,3),a[J].reshape(-1,3),np.arange(J.size).reshape(-1,3))); continue
        u,v=np.unique(np.round(W[J.reshape(-1)],3),axis=0,return_inverse=True); p,f=fs.simplify(u.astype(np.float32),v.reshape(-1,3).astype(np.int32),target_reduction=1-ratio,agg=3); 
        t=p[f]; n=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]); n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9); out.append((t.reshape(-1,3),np.repeat(n,3,0),np.tile(a[J[0,0]],(len(f)*3,1)),np.arange(len(f)*3).reshape(-1,3)))
    return out
big=[]; 
for p in pend:
    if len(p[3])>9000 and p[0].ptp(0).max()>5 if hasattr(p[0],'ptp') else len(p[3])>9000: big+=simp(*p,.5)
    else: big.append(p)
print('до',sum(len(p[3]) for p in pend),'после',sum(len(p[3]) for p in big)); print('без упрощения')
C=np.concatenate([p[2] for p in pend]); q=np.round(srgb(C)*31).astype(int); u,inv,cn=np.unique(q,axis=0,return_inverse=True,return_counts=True); inv=inv.reshape(-1); print('цветов',len(u))
from scipy.cluster.vq import kmeans2
if len(u)>1024: ce,lb=kmeans2(u.astype(float),1024,minit='++',seed=1); u=ce; inv=lb[inv]
pal=np.zeros((128,128,3),np.uint8); 
for i,c in enumerate(u): y,x=divmod(i,32); pal[y*4:y*4+4,x*4:x*4+4]=np.clip(c/31*255,0,255)
Image.fromarray(pal).resize((512,512),0).save(H+'pal.jpg',quality=97,subsampling=0); o=0
for P,N,a,I in pend: k=inv[o:o+len(P)]; o+=len(P); add('pal',P,N,np.stack([(k%32*4+2)/128,(k//32*4+2)/128],1),I)
for f,s in(('brick',1024),('log',512),('stone',512),('conc',512),('plaster',512),('wood',512),('wicker',256)): Image.open(R+f+'.webp').convert('RGB').resize((s,s),1).save(H+f+'.jpg',quality=84)
x=np.arange(64)/64*2*np.pi; r=np.array([.066,.069,.075])*1.5; Image.fromarray((np.tile(srgb(r*(1+.42*np.sin(x))[:,None])[None],(64,1,1))*255).astype(np.uint8)).save(H+'roof.jpg',quality=95)
gr=np.asarray(Image.open(R+'ground.webp').convert('RGB').resize((1536,1536),1),float)/255; l=np.asarray(Image.open(R+'gm_day.webp').convert('RGB').resize((1536,1536),1),float)/255; l=(l**2).mean(2,keepdims=True); l=l/np.percentile(l,85); Image.fromarray((np.clip(srgb(gr**2.2*np.clip(.42+.62*l,0,1.12)*1.12),0,1)*255).astype(np.uint8)).save(H+'ground.jpg',quality=84)
mats=dict(pal=dict(tex=H+'pal.jpg',rough=.85),ground=dict(tex=H+'ground.jpg',rough=.95,clamp=1),roof=dict(tex=H+'roof.jpg',rough=.5),mass=dict(col=(.03,.026,.02),rough=.9),glass=dict(col=(.05,.055,.06),rough=.08,op=.55),water=dict(col=(.012,.018,.016),rough=.06),skirt=dict(col=(.5,.48,.44),rough=.9),glow=dict(col=(.9,.8,.65),rough=.5,em=.35),**{k:dict(tex=H+k+'.jpg',rough=.85) for k in('brick','log','stone','conc','plaster','wood','wicker')})
parts={k:merge(v) for k,v in parts.items()}; print({k:(len(v[0]),len(v[3])) for k,v in parts.items()},sum(len(v[3]) for v in parts.values()))
P=np.concatenate([v[0] for v in parts.values()]); print(P.min(0),P.max(0)); dy=-parts['skirt'][0][:,1].min()
for k,v in parts.items(): v[0][:,1]+=dy
usdz(H+'posad.usdz','POSAD',parts,mats,.01); glb(H+'posad.glb',parts,mats,.01)
