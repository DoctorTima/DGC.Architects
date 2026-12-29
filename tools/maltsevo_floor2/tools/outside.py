import cv2, numpy as np
a=cv2.imread('src/k4.jpg').astype(np.float32); f=2748/2072
src=[a[int(1028*f):int(1300*f),int(1216*f):int(1334*f)], a[int(845*f):int(996*f),int(1216*f):int(1376*f)], a[int(1028*f):int(1250*f),int(1235*f):int(1350*f)]]
rng=np.random.default_rng(7); H=W=1024; o=np.zeros((H,W,3),np.float32); w=np.zeros((H,W,1),np.float32)
for i in range(420):
    s=src[rng.integers(3)]; h=int(rng.integers(90,140)); y=rng.integers(0,s.shape[0]-h) if s.shape[0]>h else 0; x=rng.integers(0,max(1,s.shape[1]-h)); p=s[y:y+h,x:x+h]
    k=rng.uniform(1.25,1.9); p=cv2.resize(p,None,fx=k,fy=k,interpolation=cv2.INTER_CUBIC)
    if rng.random()<.5: p=p[:,::-1]
    hh,ww=p.shape[:2]; yy,xx=np.mgrid[0:hh,0:ww]; r=np.sqrt(((yy/hh-.5)*2)**2+((xx/ww-.5)*2)**2); m=(np.clip(1.0-r,0,1)**.8)[...,None]
    cy,cx=rng.integers(-60,H-20),rng.integers(-60,W-20); y0,x0=max(0,cy),max(0,cx); y1,x1=min(H,cy+hh),min(W,cx+ww); 
    if y1<=y0 or x1<=x0: continue
    pp=p[y0-cy:y1-cy,x0-cx:x1-cx]; mm=(m[y0-cy:y1-cy,x0-cx:x1-cx]*rng.uniform(.6,1.4))**3*30; o[y0:y1,x0:x1]=(o[y0:y1,x0:x1]*w[y0:y1,x0:x1]+pp*mm)/(w[y0:y1,x0:x1]+mm+1e-6); w[y0:y1,x0:x1]+=mm
o=cv2.GaussianBlur(o,(0,0),1.6)
sky=np.zeros_like(o); g=np.linspace(0,1,H)[:,None,None]; sky[:]=np.array([226,234,226],np.float32)*(1-.0*g)+np.array([10,6,8],np.float32)*g
n=sum(cv2.resize(rng.random((1,k)).astype(np.float32),(W,1),interpolation=cv2.INTER_CUBIC)[0]*v for k,v in((7,.16),(22,.06),(70,.025)))
y=np.arange(H)[:,None]/H; m=np.clip((y-(.16+n[None]))/.035,0,1)[...,None]; r=o*m+sky*(1-m); r=cv2.GaussianBlur(r,(0,0),1.6)
cv2.imwrite('tex/outside.png',np.clip(r*1.04,0,255).astype('uint8')); cv2.imwrite('web/tex/outside.png',np.clip(r*1.04,0,255).astype('uint8'))
from PIL import Image
Image.open('tex/outside.png').save('web/tex/outside.webp',quality=80)
