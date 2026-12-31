import sys,glob,numpy as np,cv2
from PIL import Image
U='/mnt/user-data/uploads/'; T=U+'Telegram Desktop/'; R='/home/claude/dgc.architects/maltsevo-floor1/img/'; P=U+'Проекты/'; g=lambda p:sorted(glob.glob(p))[0]
CU=g(P+'2023/Cube/Визуализации/Старые версии/Чистовые 26 декабря/Cube_37*'); OUT='/home/claude/dgc.architects/site/img/'
# имя: (файл, доля ширины слева, справа, дорисовать неба сверху, срез снизу)
PH=dict(slavic=(T+'SLAVIC_Instagram_type_F_corner (2).jpg',.03,None,0,1),posad=(P+'2025/POSAD/Визуализации/Кадры/POSAD_02_терраса_сумерки.jpg',.455,None,.5,1),scandi=(T+'SCANDI 12 Кухня стол v2.jpg',.2,None,0,1),brick=(P+'2024/BrickHouse/Визуализации/Кадры/BrickHouse 01 Щипец с улицы.jpg',.13,None,0,1),cube=(CU,.24,None,.42,1),wabi=(R+'terrace_1.jpg',.1,None,0,1),pestovo=(P+'2025/PESTOVO/Визуализации/Кадры/Пестово 08 торец прямо вечер.jpg',.155,None,.62,1),kolos=(T+'Kolos_02_mostok_den (2).jpg',.15,None,0,1),pine=(T+'PineHouse 66 Лестничное окно днём.jpg',0,None,0,1))
DE=dict(slavic=T+'SLAVIC_Type_F_street (3).jpg',posad=PH['posad'][0],scandi=T+'SCANDI 10 Кухня общий вид v2.jpg',brick=P+'2024/BrickHouse/Визуализации/Кадры/BrickHouse 08 Дом с улицы.jpg',cube=CU,wabi=R+'terrace_1.jpg',pestovo=P+'2025/PESTOVO/Визуализации/Кадры/Пестово 01б улица прямо вечер.jpg',kolos=T+'Kolos_01_vhod_den (2).jpg',pine=T+'PineHouse 02б Вид с улицы.jpg')
def tone(im,n):
    a=np.asarray(im).astype(np.float32)/255; h=cv2.cvtColor(a,cv2.COLOR_RGB2HSV); b=np.clip(1-np.abs(h[...,0]-212)/42,0,1); h[...,1]*=1-.42*b; a=cv2.cvtColor(h,cv2.COLOR_HSV2RGB)
    if n=='wabi': a=a**.8
    return Image.fromarray((a.clip(0,1)*255).round().astype(np.uint8))
def sky(im,k):
    if not k: return im
    a=np.asarray(im).astype(np.float32); H,W=a.shape[:2]; e=int(H*k); t=cv2.GaussianBlur(a[:int(H*.1)],(0,0),W*.03); row=t[:6].mean(0); up=np.repeat(row[None],e,0); y=np.linspace(0,1,e)[:,None,None]; m=row.mean(0); d=(a[:int(H*.02)].mean((0,1))-a[int(H*.10):int(H*.12)].mean((0,1)))*1.1; d=np.clip(d,-14,6)
    up=up*(y**1.2)+m*(1-y**1.2)+d*(1-y)*1.0; up+=np.random.default_rng(2).normal(0,1.1,(e,W,1)); o=np.vstack([up,a]); s=e; w=int(H*.05); o[s-2:s+w]=o[s-2:s+w]; return Image.fromarray(o.clip(0,255).astype(np.uint8))
def dark(im,k,D,f):
    a=np.asarray(im).astype(np.float32); H,W=a.shape[:2]; e=int(H*k); D=np.array(D,np.float32); y=np.arange(H)/(H*f); m=np.clip(1-y,0,1); m=(m*m*(3-2*m))[:,None,None]; a=a*(1-m)+D*m; o=np.vstack([np.broadcast_to(D*np.linspace(.82,1,e)[:,None,None],(e,W,3)),a]); o=o+np.random.default_rng(2).normal(0,1.0,(H+e,W,1)); return Image.fromarray(o.clip(0,255).astype(np.uint8))
RAT=1080/1964
for n in (sys.argv[1:] or PH):
    f,l,_,k,cb=PH[n]; im=Image.open(f).convert('RGB'); 
    if im.width>3000: im=im.resize((2600,round(im.height*2600/im.width)),Image.LANCZOS)
    im=dark(tone(im,n),k,(30,36,37),.42) if n=='posad' else dark(tone(im,n),k,(50,58,66),.2) if n=='cube' else sky(tone(im,n),k); H=int(im.height*cb); w=int(H*RAT); x=int(l*im.width); x=min(x,im.width-w); im.crop((x,0,x+w,H)).resize((1080,1964),Image.LANCZOS).save(OUT+f'h-{n}-p.webp',quality=76,method=6)
    d=tone(Image.open(DE[n]).convert('RGB'),n); 
    for w in (2400,1500): d.resize((min(w,d.width),round(d.height*min(w,d.width)/d.width)),Image.LANCZOS).save(OUT+f'h-{n}-{w}.webp',quality=77 if w==2400 else 74,method=6)
    print(n,(x/im.width),((x+w)/im.width) if 0 else '',d.size)
