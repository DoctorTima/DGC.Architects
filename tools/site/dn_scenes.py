# второе время суток для сцен: тот же ракурс и та же маска, поэтому кадры сменяются без сдвига
import sys; MY=sys.argv[1]; sys.argv=['x','x']; exec(open('/home/claude/site/v6/web6.py').read().split("\nif __name__")[0]); sys.path.insert(0,'/home/claude/dgc.architects/tools/site'); from dn_pairs import PR; ARG=MY
O='/home/claude/dgc.architects/site/img/'; day=lambda k:PR[k][0]; ngt=lambda k:PR[k][1]
def rdw(f,w=2400): m=Image.open(f).convert('RGB'); return np.asarray(m.resize((w,round(m.height*w/m.width)),Image.LANCZOS)).astype(np.float32)/255
def alpha(k):
    b=Image.open(U+k+'.webp'); W,H=b.size; y0,y1=J[k]['band']; f=np.asarray(Image.open(U+k+'F.webp').convert('RGBA'))[...,3].astype(np.float32)/255; al=np.zeros((H,W),np.float32); al[y0:y1]=f; al[y1:]=1; return al,(y0,y1)
def out(k,C,A,band,t,sat,gain=1.,top=.3,full=None):
    """C кадр уже с достроенным верхом, A маска, t цвет неба сверху"""
    H,W=A.shape; y0,y1=band; t=rgb(t); L=(C@LW)[...,None]; q=(L+(C-L)*sat)*gain; y=np.arange(H); e=y0+(y1-y0)*.62; k0=np.clip((e-y)/(e-y0*top),0,1); k0=(k0*k0*(3-2*k0))[:,None,None]; q=q*(1-k0)+t*k0; q=q+np.random.default_rng(3).normal(0,.0035,(H,W,1)); sk=(1-A)[...,None]; b=(C*(1-sk)+q*sk).clip(0,1); B=Image.fromarray((b*255).round().astype(np.uint8))
    a2=A.copy(); n=60; a2[y1-n:y1]*=np.linspace(1,0,n)[:,None]; a2[y1:]=0; F=(np.dstack([C.clip(0,1),a2])*255).round().astype(np.uint8); F[F[...,3]==0]=0; F=Image.fromarray(F,'RGBA')
    for w,q8 in ((2400,78),(1400,74)): h=round(H*w/W); B.resize((w,h),Image.LANCZOS).save(O+f'{k}-n-{w}.webp',quality=q8,method=6); F.resize((w,h),Image.LANCZOS).save(O+f'{k}-n-f-{w}.webp',quality=q8,method=6)
    print(k,B.size)
def ext(C,e,H): 
    row=cv2.GaussianBlur(C[:8].mean(0,keepdims=True),(601,1),120); return np.vstack([np.repeat(row,e,0),C]).astype(np.float32)[:H]
if ARG in('kolos','pestovo','brick'):
    k=ARG; A,bd=alpha(k); e=dict(kolos=330,pestovo=360,brick=360)[k]; C=rdw(ngt(k)); C=C[:1660] if k=='brick' else C; C=ext(C,e,A.shape[0]); assert C.shape[:2]==A.shape,(C.shape,A.shape)
    out(k,C,A,bd,dict(kolos='#3a3b3c',pestovo='#3c4448',brick='#35373a')[k],.38,dict(kolos=.86,pestovo=.72,brick=.9)[k])
if ARG=='cube':
    A,bd=alpha('cube'); C=rdw(day('cube')); e=430; H=A.shape[0]; a=A[e:]; w=(a<.02).astype(np.float32); w[:,500:1900]=0; row=(C*w[...,None]).sum(1)/np.maximum(w.sum(1),1)[:,None]; n=w.sum(1)>120; ys=np.arange(C.shape[0]); row=np.stack([np.interp(ys,ys[n],row[n,c]) for c in range(3)],1).astype(np.float32); row[330:]=row[330]; row=cv2.GaussianBlur(row[:,None],(1,301),0,sigmaY=60)[:,0]; B=np.repeat(row[:,None],C.shape[1],1); C=C*a[...,None]+B*(1-a[...,None]); C=ext(C,e,H); out('cube',C,A,bd,'#dcd9d1',.4,1.02)
if ARG=='posad':  # кадр целиком, без дорисованного неба и тумана: кроны видны полностью, имя стоит между соснами и крышей
    s=.8; P=[[(680,578),(1562,578),(1562,515),(1590,515),(1590,578),(2415,578),(2790,888),(2790,1688),(0,1688),(0,790),(380,790),(400,770)]]
    for k,f in (('posad',ngt('posad')),('posad-n',day('posad'))):
        C=rdw(f); H,W=C.shape[:2]; a=poly((H,W),P,s,inset=0); L=(C@LW)[...,None]; y=np.arange(H)
        if k=='posad': C=C*(1-.62*np.clip((L-.24)/.3,0,1)*(1-a[...,None])*np.clip((760-y)/240,0,1)[:,None,None])
        else: C=C*(1-.42*np.clip((L-.42)/.35,0,1)*(1-a[...,None])*np.clip((760-y)/240,0,1)[:,None,None])
        C=C.clip(0,1); b=Image.fromarray((C*255).round().astype(np.uint8)); A=a.copy(); m=np.ones(H); m[760:820]=np.linspace(1,0,60); m[820:]=0; A*=m[:,None]; q=np.dstack([np.asarray(b),(A*255).round().astype(np.uint8)]); q[q[...,3]==0]=0; F=Image.fromarray(q,'RGBA')
        for w,q8 in ((2400,79),(1400,75)): h=round(H*w/W); b.resize((w,h),Image.LANCZOS).save(O+f'{k}-{w}.webp',quality=q8,method=6); F.resize((w,h),Image.LANCZOS).save(O+f'{k}-f-{w}.webp',quality=q8,method=6)
        w=int(H*1080/1964); x=int(.452*W); v=b.crop((x,0,x+w,H)).resize((1080,1964),Image.LANCZOS)
        for t,z in (('p',(1080,1964)),('p5',(540,982))): v.resize(z,Image.LANCZOS).save(O+f'h-{k}-{t}.webp',quality=77,method=6)
        print(k,b.size,(x/W,(x+w)/W),'#%02x%02x%02x'%tuple(int(c) for c in np.asarray(v)[:60].mean((0,1))))
    r=Image.open(O+'posad-r-1400.webp').convert('RGBA')
    if r.height>800: r=r.crop((0,round(260*1400/2400),1400,r.height)); r.save(O+'posad-r-1400.webp',quality=70,method=6)
    k=1400/2400; r.crop((round(x*k),0,round((x+w)*k),r.height)).resize((540,982),Image.LANCZOS).save(O+'posad-r-p.webp',quality=70,method=6)
if ARG=='gal':
    G='/home/claude/dgc.architects/site/gal/'; g=json.load(open('/home/claude/dgc.architects/tools/site/gal.json'))
    for n,f in (('dn_slavic_d',day('slavF')),('dn_slavic_n',ngt('slavF')),('dn_scandi_d',day('scandi')),('dn_scandi_n',ngt('scandi'))):
        m=Image.open(f).convert('RGB'); a=m.resize((1900,round(m.height*1900/m.width)),Image.LANCZOS); c=m.resize((1000,round(m.height*1000/m.width)),Image.LANCZOS); a.save(G+n+'.webp',quality=77,method=6); c.save(G+n+'_s.webp',quality=73,method=6); g[n]=[a.width,a.height,c.width,c.height]
    json.dump(g,open('/home/claude/dgc.architects/tools/site/gal.json','w')); print('галерея')
