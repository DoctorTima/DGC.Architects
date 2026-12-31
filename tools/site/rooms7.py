# интерьеры: полный кадр сзади, стены и лампы спереди, имя на потолке между ними
import numpy as np
from PIL import Image
O='/home/claude/dgc.architects/site/img/'; V='/home/claude/site/v6/img/'
for n,f,e,g in (('scandi','/mnt/user-data/uploads/Telegram Desktop/SCANDI 10 Кухня общий вид v2.jpg',272,.95),('wabi','/home/claude/dgc.architects/maltsevo-floor1/img/terrace_1.jpg',384,.82)):
    b=Image.open(f).convert('RGB'); b=b.resize((2400,round(b.height*2400/b.width)),Image.LANCZOS); a=(np.asarray(b)/255.)**g; F=Image.open(V+n+'-f-2400.webp').convert('RGBA'); H=b.height; A=np.asarray(F)[F.height-H:,:,3]; print(n,F.size,b.size,F.height-H)
    x=np.dstack([(a*255).round().astype(np.uint8),A]); k=np.ones(H); s=int(H*.5); k[s:s+80]=np.linspace(1,0,80); k[s+80:]=0; x[...,3]=(x[...,3]*k[:,None]).astype(np.uint8); x[x[...,3]==0]=0
    B=Image.fromarray((a*255).round().astype(np.uint8)); X=Image.fromarray(x,'RGBA')
    for w in (2400,1400): h=round(H*w/2400); B.resize((w,h),Image.LANCZOS).save(O+f'{n}-{w}.webp',quality=80,method=6); X.resize((w,h),Image.LANCZOS).save(O+f'{n}-f-{w}.webp',quality=80,method=6)
