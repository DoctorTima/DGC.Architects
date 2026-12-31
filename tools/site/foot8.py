# посёлок для подвала: неба нет, дальний лес тонет в тумане цвета страницы
import numpy as np,glob
from PIL import Image
O='../../site/img/'; m=Image.open(glob.glob('/mnt/user-data/uploads/Telegram Desktop/SLAVIC_General_view_type_D_concrete (5).jpg')[0]).convert('RGB'); m=m.resize((2400,1350),Image.LANCZOS); a=np.asarray(m).astype(np.float32); H,W=a.shape[:2]
y0,y1,yb=int(H*.215),int(H*.60),int(H*.93); y=np.arange(H)[:,None]; t=np.clip((y-y0)/(y1-y0),0,1); al=t*t*t*(t*(6*t-15)+10); al=np.repeat(al,W,1)
# небо над лесом: светлое и ровное, его убираем совсем
L=a.mean(2); sat=a.max(2)-a.min(2); hor=int(H*.34); sky=np.clip((L-150)/22,0,1)*np.clip((30-sat)/14,0,1); sky[hor:]=0; al=al*(1-sky)
# лёгкая теплота дальнего плана
fog=np.array([217,207,187],np.float32); k=(1-t)*.55; a=a*(1-k[...,None])+fog*k[...,None]
o=np.dstack([a.clip(0,255),al*255]).round().astype(np.uint8)[y0:yb]; I=Image.fromarray(o,'RGBA')
for w in (2400,1400): I.resize((w,round(I.height*w/2400)),Image.LANCZOS).save(O+f'foot-{w}.webp',quality=80,method=6)
print(I.size)
