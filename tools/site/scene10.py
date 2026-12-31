# сцены с длинным продолжением: небо и земля кадра уходят за его края и мягко теряют резкость, поэтому переход к соседнему проекту идёт через саму картинку.
# Геометрия та же, что у передних слоёв (-f): к кадру добавлено ET ширины сверху и EB ширины снизу. python3 scene10.py [имена]
import sys; MY=sys.argv[1:]; sys.argv=['x','x']; exec(open('/home/claude/site/v6/web6.py').read().split("\nif __name__")[0]); sys.path.insert(0,'/home/claude/dgc.architects/tools/site'); from dn_pairs import PR,T,P as PJ
O='/home/claude/dgc.architects/site/img/'; G='/home/claude/dgc.architects/site/gal/'; ET,EB=.30,.34; W=2400
def rd(f): m=Image.open(f).convert('RGB'); return np.asarray(m.resize((W,round(m.height*W/m.width)),Image.LANCZOS)).astype(np.float32)/255
sm=lambda x:(lambda t:t*t*t*(t*(6*t-15)+10))(np.clip(x,0,1))
def lum(c): return (c@LW)[...,None]
def grow(im,n,h,tone,mix,top,amp=0.,seed=1,flat=0.,sp=.95):
    """n строк за краем кадра: сначала почти зеркало, дальше всё мягче, к концу цвет tone"""
    S=im if top else im[::-1]; H=S.shape[0]; h=h*H; y=np.arange(1,n+1,dtype=np.float32); f=h*(1-np.exp(-y/h)); f0=np.floor(f).astype(int); fr=(f-f0)[:,None,None]; E=S[f0]*(1-fr)+S[np.minimum(f0+1,H-1)]*fr
    c=900; Z=np.vstack([S[:c][::-1],E]).astype(np.float32); L=[Z]; q=cv2.resize(Z,None,fx=.25,fy=.25,interpolation=cv2.INTER_AREA)
    for s in (5,16,48,120): L.append(cv2.GaussianBlur(Z,(0,0),s) if s<10 else cv2.resize(cv2.GaussianBlur(q,(0,0),s/4,borderType=cv2.BORDER_REFLECT),(Z.shape[1],Z.shape[0]),interpolation=cv2.INTER_CUBIC))
    # резкость уходит плавно и начинает уходить ещё внутри кадра
    k0=int(H*.05); t=(np.arange(Z.shape[0])-(c-k0))/(n*.6+k0); g=np.clip(t,0,1)**(.62 if h<H*.03 else .75)*4; i=np.minimum(np.floor(g).astype(int),3); w=(g-i)[:,None,None]; A=np.stack(L); r=np.arange(Z.shape[0]); Z=A[i,r]*(1-w)+A[i+1,r]*w
    if flat: m=(sm((np.arange(Z.shape[0])-c+k0*(flat>.9)*.5)/(n*(.2 if flat>=.8 else .45)))*flat)[:,None,None]; Z=Z*(1-m)+Z.mean(1,keepdims=True)*m
    if tone is not None: m=sm((np.arange(Z.shape[0])-c)/(n*sp))[:,None,None]*mix; Z=Z*(1-m)+np.array(rgb(tone))*m
    if amp:  # редкие облака, чтобы небо не было ровной заливкой
        R=np.random.default_rng(seed); N=np.zeros((Z.shape[0],W),np.float32)
        for a,b,v in ((3,5,1.),(6,11,.55),(12,24,.28)): N+=v*cv2.resize(R.normal(0,1,(a+3,b+3)).astype(np.float32),(W,Z.shape[0]),interpolation=cv2.INTER_CUBIC)
        N=cv2.GaussianBlur(N,(0,0),26); m=sm((np.arange(Z.shape[0])-c+n*.05)/(n*.5))[:,None]; Z=Z+(N*m*amp)[...,None]
    return Z[:c],Z[c:],k0
def tall(B,sky_h,top_tone,top_mix,bot_tone,bot_mix,hb=.02,amp=0.,cut=0,keep=None,flat=0.,sp=.95,fb=0.):
    """B: готовый кадр. cut: сколько верхних строк B заменить продолжением. keep: маска, где кадр не размывать"""
    H=B.shape[0]; et,eb=round(ET*W),round(EB*W); S=B[cut:]; a,E,k=grow(S,et+cut,sky_h,top_tone,top_mix,True,amp,1,flat,sp); a=a[::-1]; S=S.copy(); z=a[:k*2]; m=1 if keep is None else (1-keep[cut:cut+k*2,:,None]); S[:k*2]=S[:k*2]*(1-m)+z*m
    b,F,k=grow(S,eb,hb,bot_tone,bot_mix,False,flat=fb); S[-k*2:]=b[-k*2:]
    Z=np.vstack([E[::-1],S,F]); return Z+np.random.default_rng(5).normal(0,.0032,(Z.shape[0],W,1))
ramp=lambda n:sm(np.arange(n)/n)
def alpha(k):
    b=Image.open(U+k+'.webp'); w,H=b.size; y0,y1=J[k]['band']; f=np.asarray(Image.open(U+k+'F.webp').convert('RGBA'))[...,3].astype(np.float32)/255; al=np.zeros((H,w),np.float32); al[y0:y1]=f; al[y1:]=1; return al
def day(k,sat,c,tint=(1.,.996,.988)):  # небо: меньше синего, светлее, облака остаются
    C=np.asarray(Image.open(U+k+'.webp').convert('RGB')).astype(np.float32)/255; al=alpha(k); L=lum(C); q=L+(C-L)*sat; q=(1-(1-q)*c)*np.array(tint,np.float32); return C*al[...,None]+q*(1-al[...,None]),al
def night(k,C,sat,gain,e):
    al=alpha(k); H=al.shape[0]; C=np.vstack([np.repeat(cv2.GaussianBlur(C[:8].mean(0,keepdims=True),(601,1),120),e,0),C])[:H]; L=lum(C); q=(L+(C-L)*sat)*gain; return C*al[...,None]+q*(1-al[...,None]),al
def save(n,Z,qs=(80,77,74)):
    b=Image.fromarray((Z.clip(0,1)*255).round().astype(np.uint8))
    for w,q in zip((2400,1800,1400),qs): b.resize((w,round(b.height*w/W)),Image.LANCZOS).save(O+f'x-{n}-{w}.webp',quality=q,method=6)
    s=lambda a:'#%02x%02x%02x'%tuple(int(v*255) for v in a.mean((0,1)).clip(0,1)); et=round(ET*W); eb=round(EB*W); print(n,b.size,'верх',s(Z[:40]),'у кадра',s(Z[et:et+60]),'низ',s(Z[-eb-60:-eb]),'край',s(Z[-40:]),flush=True)
CUTS=dict(slavic=420,kolos=330,pestovo=360,brick=360,cube=430)
def blue(B,v=.62):  # синее небо спокойнее
    h=cv2.cvtColor(B.clip(0,1),cv2.COLOR_RGB2HSV); b=np.clip(1-np.abs(h[...,0]-214)/44,0,1); h[...,1]*=1-v*b; h[...,2]=h[...,2]*(1-.16*b)+.16*b; return cv2.cvtColor(h,cv2.COLOR_HSV2RGB)
def B_(k):
    sky=dict(flat=.8,amp=.010); nsk=dict(flat=.8,amp=.006)
    if k=='slavic': B,a=day(k,.16,.52); save(k,tall(B,.05,None,0,'#cbc6bc',.5,hb=.08,cut=400,keep=a,**sky))
    if k=='kolos':
        B,a=day(k,.26,.72); save(k,tall(B,.05,None,0,'#c9c4b9',.5,hb=.05,cut=310,keep=a,**sky)); C=rd(PR[k][1]); B,a=night(k,C,.42,.86,330); save(k+'-n',tall(B,.05,'#2b2d2f',.5,'#262421',.7,hb=.05,cut=310,keep=a,**nsk))
    if k=='pestovo':
        B,a=day(k,.26,.62); save(k,tall(B,.05,None,0,'#c9cac1',.5,hb=.07,cut=340,keep=a,**sky)); C=rd(PR[k][1]); B,a=night(k,C,.42,.72,360); save(k+'-n',tall(B,.05,'#2a3033',.5,'#232726',.7,hb=.07,cut=340,keep=a,**nsk))
    if k=='brick':
        B,a=day(k,.24,.60); save(k,tall(B,.05,None,0,'#d3cfc9',.5,hb=.03,cut=340,keep=a,**sky)); C=rd(PR[k][1])[:1660]; B,a=night(k,C,.42,.9,360); save(k+'-n',tall(B,.05,'#26282b',.5,'#26231f',.7,hb=.03,cut=340,keep=a,**nsk))
    if k=='cube':
        C=np.asarray(Image.open(U+k+'.webp').convert('RGB')).astype(np.float32)/255; al=alpha(k); L=lum(C); q=L+(C-L)*.30; B=C*al[...,None]+q*(1-al[...,None]); save(k,tall(B,.012,'#202427',.55,'#211d17',.7,hb=.04,cut=420,keep=al,**nsk))
        n=np.asarray(Image.open(O+'cube-n-2400.webp').convert('RGB')).astype(np.float32)/255; q=1-(1-lum(n)-(n-lum(n))*.5)*.8; n=n*al[...,None]+q*(1-al[...,None]); save(k+'-n',tall(n,.012,'#d3d2ce',.8,'#c9c5bd',.5,hb=.04,cut=420,keep=al,**sky))
    if k=='pine': B=rd(T+'PineHouse 02б Вид с улицы.jpg')[:1350]; save(k,tall(B,.008,'#23251f',.97,'#20221c',.7,hb=.03,sp=.8))
    if k=='scandi': B=rd(T+'SCANDI 10 Кухня общий вид v2.jpg')**.95; save(k,tall(B[:1800],.010,None,0,'#cbc5bb',.6,hb=.02,fb=.8))
    if k=='wabi': B=rd('/home/claude/dgc.architects/maltsevo-floor1/img/terrace_1.jpg')**.82; save(k,tall(B[:1751],.012,None,0,'#c9c6c1',.6,hb=.02))
    if k=='posad':
        P=[[(680,578),(1562,578),(1562,515),(1590,515),(1590,578),(2415,578),(2790,888),(2790,1688),(0,1688),(0,790),(380,790),(400,770)]]; a=poly((1350,W),P,.8,inset=0); e=260; A=np.zeros((1610,W),np.float32); A[e:]=a; y=np.arange(1350)
        C=rd(PR[k][1])[:1350]; L=lum(C); C=C*(1-.62*np.clip((L-.24)/.3,0,1)*(1-a[...,None])*np.clip((760-y)/240,0,1)[:,None,None]); g=.6*(1-sm(y/300))[:,None,None]; C=C*(1-g)+np.array(rgb('#22272a'),np.float32)*g; save('sc-posad',tall(np.vstack([np.repeat(C[:1],e,0),C]),.006,'#1c2020',.92,'#20221f',.6,hb=.012,cut=e,keep=A,sp=.5,flat=.92,fb=.85))
        C=rd(PR[k][0])[:1350]; D=np.array(rgb('#d9d9d4'),np.float32); hz=.42*np.clip((720-y)/520,0,1)[:,None,None]*(1-a[...,None]); C=C*(1-hz)+D*hz; g=.55*(1-sm(y/300))[:,None,None]; C=C*(1-g)+np.array(rgb('#d9d9d5'),np.float32)*g; save('sc-posad-n',tall(np.vstack([np.repeat(C[:1],e,0),C]),.006,'#d9d9d5',.96,'#d2d0c8',.85,hb=.012,cut=e,keep=A,sp=.5,flat=.92,fb=.9))
    if k in('slavF','gost'):
        n={'slavF':'dn_slavic','gost':'dn_scandi'}[k]; s={'slavF':'slavF','gost':'scandi'}[k]
        for v,f in zip('dn',PR[s]): B=rd(f); dk=v=='n'; B=blue(B) if k=='slavF' else B; save(n+'_'+v,tall(B,.02 if k=='slavF' else .01,None if not dk else '#1f2121',0 if not dk else .6,'#262522' if dk else '#cbc6bd',.7 if dk else .5,hb=.04 if k=='slavF' else .02,flat=.92 if k=='slavF' else 0,amp=.008 if k=='slavF' else 0))
for k in MY or ['slavic','posad','scandi','wabi','kolos','pestovo','brick','cube','pine','slavF','gost']: B_(k)
