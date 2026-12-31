# вертикальные кадры дня и вечера для телефона, новый кадр PINEHOUSE, маска отражения POSAD для телефона
import sys; A=sys.argv[1:]; sys.argv=['x','none']; src=open('/home/claude/dgc.architects/tools/site/hero7.py').read().split('RAT=')[0]; exec(src); from PIL import ImageDraw,ImageFilter; import json
RAT=1080/1964; K=P+'2025/PESTOVO/Визуализации/Кадры/'; B=P+'2024/BrickHouse/Визуализации/Кадры/'; C26=g(P+'2023/Cube/Визуализации/Старые версии/*/Cube_26*')
# кадр: (файл, левый край, сколько неба дорисовать, чем: sky или тёмный/светлый тон)
V={'kolos-n':(T+'Kolos_02_mostok_vecher.jpg',.15,0,((38,41,45),.93,.40),1.3),'pestovo-n':(K+'Пестово 09 торец прямо день.jpg',.155,.62,None),'pestovo-e':(K+'Пестово 08 торец прямо вечер.jpg',.155,.62,((36,44,49),.94,.52),1.45),'brick':(B+'BrickHouse 07 Въезд прямо.jpg',.155,.36,((172,186,201),.14)),'brick-n':(B+'BrickHouse 19 Въезд прямо вечер.jpg',.155,.36,((36,38,42),.93,.44),1.12),'cube-n':(C26,.24,.42,None),'scandi-n':(T+'SCANDI 13 Кухня стол вечером v2.jpg',.2,0,None)}
def dusk(im,D,q,h):  # небо темнеет кверху, у горизонта остаётся светлее
    a=np.asarray(im).astype(np.float32); H=a.shape[0]; y=np.clip(np.arange(H)/(H*h),0,1); m=(1-y*y*(3-2*y))[:,None,None]*q; D=np.array(D,np.float32); a=a*(1-m)+D*m+np.random.default_rng(4).normal(0,.9,a.shape[:2]+(1,)); return Image.fromarray(a.clip(0,255).astype(np.uint8))
J=json.load(open('hero.json'))
for n,(f,l,k,D,*G) in V.items():
    if A and n not in A: continue
    im=Image.open(f).convert('RGB')
    if im.width>3000: im=im.resize((2600,round(im.height*2600/im.width)),Image.LANCZOS)
    im=tone(im,n.split('-')[0])
    if n.startswith('pestovo'):
        h=cv2.cvtColor(np.asarray(im).astype(np.float32)/255,cv2.COLOR_RGB2HSV); h[...,1]*=1-.5*np.clip(1-np.abs(h[...,0]-222)/45,0,1); im=Image.fromarray((cv2.cvtColor(h,cv2.COLOR_HSV2RGB)*255).round().clip(0,255).astype(np.uint8))
    if G: im=Image.fromarray(((np.asarray(im)/255.)**G[0]*255).round().astype(np.uint8))
    im=dusk(sky(im,k),*D) if D and len(D)==3 else dark(im,k,*D) if D else sky(im,k); H=im.height; w=int(H*RAT); x=min(int(l*im.width),im.width-w); o=im.crop((x,0,x+w,H)).resize((1080,1964),Image.LANCZOS); o.save(OUT+f'h-{n}-p.webp',quality=76,method=6); o.resize((540,982),Image.LANCZOS).save(OUT+f'h-{n}-p5.webp',quality=70,method=6)
    c=np.asarray(o)[:60].mean((0,1)); h='#%02x%02x%02x'%tuple(int(v) for v in c); q,v=(n.split('-')+['p'])[:2]; J[q]['pn' if v=='n' else 'pe' if v=='e' else 'p']=h; print(n,o.size,h)
json.dump(J,open('hero.json','w'))
if not A or 'pine' in A:
    m=Image.open(T+'PineHouse 02б Вид с улицы.jpg').convert('RGB').resize((2400,1350),Image.LANCZOS); s=4; k=2400/1920*s; M=Image.new('L',(2400*s//2,1350*s//2),0); k/=2
    ImageDraw.Draw(M).polygon([(x*k,y*k) for x,y in ((743,468),(870,452),(985,445),(1080,434),(1118,430),(1391,518),(1391,640),(743,640))],fill=255); M=M.resize((2400,1350),Image.LANCZOS); F=m.copy(); F.putalpha(M); a=np.asarray(F).copy(); a[a[...,3]==0]=0; F=Image.fromarray(a,'RGBA')
    for w in (2400,1400): h=round(1350*w/2400); m.resize((w,h),Image.LANCZOS).save(OUT+f'pine-{w}.webp',quality=79 if w==2400 else 76,method=6); F.resize((w,h),Image.LANCZOS).save(OUT+f'pine-f-{w}.webp',quality=80,method=6)
