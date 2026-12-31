# POSAD днём для сцены с растворением: тот же срез, что у вечернего кадра, верх уходит в тон страницы
import sys; sys.argv=['x','x']; exec(open('/home/claude/site/v6/web6.py').read().split("\nif __name__")[0]); O='/home/claude/dgc.architects/site/img/'
m=Image.open('/home/claude/dgc.architects/posad/img/01.webp').convert('RGB'); C=np.asarray(m.resize((2400,1350),Image.LANCZOS)).astype(np.float32)/255; H,W=C.shape[:2]; s=.8
P=[[(680,578),(1562,578),(1562,515),(1590,515),(1590,578),(2415,578),(2790,888),(2790,1688),(0,1688),(0,790),(380,790),(400,770)]]; a=poly((H,W),P,s,inset=0); L=(C@LW)[...,None]; D=rgb('#dcdccf'); e=260
k=np.clip(1-np.arange(H)/350,0,1); k=(k*k*(3-2*k))[:,None,None]; hz=.34*np.clip((720-np.arange(H))/420,0,1)[:,None,None]*(1-a[...,None]); C=C*(1-hz)+D*hz; C=C*(1-k)+D*k; Q=np.vstack([np.broadcast_to(D,(e,W,3)),C]).astype(np.float32); Q[:e+300]+=np.random.default_rng(1).normal(0,.004,(e+300,W,1)); Q=Q.clip(0,1); b=Image.fromarray((Q*255).round().astype(np.uint8))
A=np.zeros((H+e,W),np.float32); A[e:]=a; v=np.ones(H+e); v[e+760:e+820]=np.linspace(1,0,60); v[e+820:]=0; A*=v[:,None]; f=np.dstack([np.asarray(b),(A*255).round().astype(np.uint8)]); f[f[...,3]==0]=0; F=Image.fromarray(f,'RGBA')
for w,q in ((2400,79),(1400,75)): h=round((H+e)*w/W); b.resize((w,h),Image.LANCZOS).save(O+f'sc-posad-n-{w}.webp',quality=q,method=6); F.resize((w,h),Image.LANCZOS).save(O+f'sc-posad-n-f-{w}.webp',quality=q,method=6)
print(b.size)
