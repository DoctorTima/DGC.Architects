import numpy as np,glob,json,os,subprocess
from PIL import Image,ImageDraw,ImageFont
B='/mnt/user-data/uploads/Проекты/'; O='/home/claude/dgc.architects/site/gal/'; PA=(239,238,234); RED=(140,45,62); G={}
FC=lambda s,w=400:ImageFont.truetype(f'plex-cyrillic-{w}.ttf',s); FL=lambda s,w=500:ImageFont.truetype(f'plex-latin-{w}.ttf',s)
def save(n,im,w=1500):
    im=im.convert('RGB')
    if im.width>w: im=im.resize((w,round(im.height*w/im.width)),Image.LANCZOS)
    im.save(O+n+'.webp',quality=86,method=6); s=im.resize((800,round(im.height*800/im.width)),Image.LANCZOS) if im.width>800 else im; s.save(O+n+'_s.webp',quality=84,method=6); G[n]=[im.width,im.height,s.width,s.height]; return im
def pad(im,p=24):
    a=np.asarray(im.convert('RGB')).astype(int); m=np.abs(a-np.array(PA)).max(2)>14; y=np.where(m.any(1))[0]; x=np.where(m.any(0))[0]; c=im.crop((x[0],y[0],x[-1]+1,y[-1]+1)); r=Image.new('RGB',(c.width+2*p,c.height+2*p),PA); r.paste(c,(p,p)); return r
def wipe(im,box):  # убрать слово, вернув рисунок досок под ним
    a=np.asarray(im).copy(); x0,y0,x1,y1=box; h=y1-y0; best=None
    for d in list(range(h+2,h+120))+[-v for v in range(h+2,h+120)]:
        if y0+d<0 or y1+d>a.shape[0]: continue
        p=a[y0+d:y1+d,x0:x1].astype(int); e=np.abs(p[0]-a[y0-1,x0:x1]).mean()+np.abs(p[-1]-a[y1,x0:x1]).mean()+p.std()*.25
        if best is None or e<best[0]: best=(e,d)
    d=best[1]; a[y0:y1,x0:x1]=a[y0+d:y1+d,x0:x1]; return Image.fromarray(a)
K=2800/780
def slavic():
    D=sorted(glob.glob(B+'2025/SLAVIC/OUT/Behance/2026-12-29/*house_[A-G].jpg')); I={f[-5]:Image.open(f).convert('RGB') for f in D}
    P=dict(A1=('A',45,120,478,617,[('Терраса',390,541,437,555)]),B1=('B',40,120,386,582,[('Терраса',109,135,156,150)]),B2=('B',402,200,740,582,[('Терраса на крыше',608,492,681,508)]),C1=('C',45,120,401,495,[('Терраса',293,130,339,146)]),C2=('C',424,185,736,495,[('Крыша',453,298,484,314),('Терраса на крыше',632,414,704,430)]),
        D1=('D',42,122,738,516,[('Терраса',287,425,333,441)]),D2=('D',90,690,738,975,[('Терраса на крыше',146,810,217,827)]),E1=('E',45,120,740,515,[('Терраса',284,427,330,443)]),E2=('E',88,685,402,905,[]),F1=('F',55,122,460,521,[('Терраса',143,148,189,164)]),F2=('F',488,195,740,521,[]),G1=('G',45,122,738,768,[('Бассейн',189,233,218,249),('Двор',452,387,511,403)]))
    for k,(h,x0,y0,x1,y1,W) in P.items():
        im=I[h]; s=lambda v:round(v*K); Y=lambda v:1500+round(v*K); ru=im.copy()
        for t,a,b,c,d in W:
            q=(s(a)-4,Y(b)-3,s(c)+6,Y(d)+3); ru=wipe(ru,q); dr=ImageDraw.Draw(ru); f=FC(38); w=dr.textlength(t,font=f); dr.text((min((q[0]+q[2]-w)/2, s(x1)-w-60),(q[1]+q[3])/2),t,font=f,fill=(96,88,70),anchor='lm')
        for l,z in (('ru',ru),('en',im)):
            c=z.crop((s(x0),Y(y0),s(x1),Y(y1)))
            if k=='D2': ImageDraw.Draw(c).rectangle((0,s(895-y0),s(236),s(975-y0)),fill=PA)
            save(f'pl_slavic_{k}_{l}',pad(c),1400)
    for h,(a,b) in dict(A=(635,968),B=(805,1200),C=(718,1096),D=(998,1262),E=(928,1195),F=(842,1240),G=(1052,1290)).items(): save(f'pl_slavic_{h}s',I[h].crop((0,1500+round(a*K),2800,1500+round(b*K))),1500)
def cube():
    d=B+'2023/Cube/Out/Behance/2026-12-29/Cube_behance_'; f=Image.open(d+'11_floors.jpg').convert('RGB')
    for i,(x0,y0,x1,y1) in enumerate(((60,430,1400,1420),(1400,430,2800,1420),(60,1850,1400,3110),(1400,1850,2800,3110)),1): save(f'pl_cube_{i}',pad(f.crop((x0,y0,x1,y1))),1200)
    save('pl_cube_s',pad(Image.open(d+'07_section.jpg').convert('RGB').crop((0,560,2800,3170)),10),1500)
    a=Image.open(d+'05_frame.jpg').convert('RGB'); r=ImageDraw.Draw(a); r.rectangle((0,0,1230,560),fill=PA); r.rectangle((0,2330,1110,3000),fill=PA); save('pl_cube_x',pad(a),1400)
    save('pl_cube_g',Image.open(d+'04_site.jpg').convert('RGB').crop((0,612,2800,2560)),1600)
def kolos():
    d=B+'2024/KolosPavilion/Behance/2026-12-29/KolosPavilion_behance_'; f=Image.open(d+'11_plans.jpg').convert('RGB'); save('pl_kolos_1',f.crop((60,190,1390,2400)),1100); save('pl_kolos_2',f.crop((1480,190,2720,2400)),1100); save('pl_kolos_s',Image.open(d+'07_section.jpg').convert('RGB').crop((0,600,2800,2110)),1500)
def posad(): save('pl_posad_b',pad(Image.open(B+'2025/POSAD/Визуализации/Behance/2026-12-29/POSAD_behance_14_bathhouse_plan.jpg').convert('RGB').crop((1440,480,2700,1730))),1300)
def badge(d,x,y,n,r=30):
    d.ellipse((x-r,y-r,x+r,y+r),fill=RED); d.text((x,y+1),str(n),font=FL(round(r*1.02)),fill=(255,255,255),anchor='mm')
def brick():
    E={1:([('1',816,354,745,330,886,378),('2',1143,354,1082,330,1204,378),('3',915,1049,800,1026,1030,1072),('4',1186,647,1150,625,1224,669),('5',1183,909,1108,886,1258,930),('6',483,776,360,752,606,800)],(60,0,1420,1540)),2:None}
    for i in (1,2):
        m=Image.open(f'src/BH{i}-1.png').convert('RGB'); a=np.asarray(m).astype(np.float32); mx=a.max(2); mn=a.min(2); sat=(mx-mn)/np.maximum(mx,1); L=a.mean(2); wood=np.clip((sat-.12)/.1,0,1)*np.clip((L-95)/40,0,1); L=L*(1-wood)+252*wood; L=np.where(L>205,252,L); o=np.clip(L,0,255)/255; o=o[...,None]*np.array([252,251,248],np.float32); im=Image.fromarray(o.clip(0,255).astype(np.uint8)); yield i,im
def pine():
    F=dict(p2=('db310d47','8zwcaw-d2cf8ab1','tcdpn7-5dbb6c68'),p1=(None,'tnqat6-3233095e','hfh7xk-dffc220f')); T='/tmp/claude-tool-results/be2ed1b9-2d2e-5683-aca8-9f7f9f5c51a1/'
    for k,(_,a,b) in F.items():
        A=Image.open(glob.glob(T+'*'+a+'.jpg')[0]).convert('RGB'); C=Image.open(glob.glob(T+'*'+b+'.jpg')[0]).convert('RGB'); r=Image.new('RGB',(1500,500+C.height),(244,244,244)); r.paste(C.crop((0,0,1500,C.height)),(0,500)); r.paste(A.crop((0,0,1500,505)),(0,0)); d=ImageDraw.Draw(r); d.rectangle((1400,0,1500,r.height),fill=(244,244,244))
        if k=='p1': r.paste(C.crop((776,376,800,402)).resize((24,26)),(776,876)); d.rectangle((774,874,802,904),fill=(244,244,244)); d.rectangle((774,374,802,404),fill=(244,244,244))
        x=np.asarray(r).astype(np.float32); L=np.clip((x.mean(2)-20)/(238-20),0,1)[...,None]; o=np.array([27,27,25])*(1-L)+np.array(PA)*L; save('pl_pine_'+k[1],pad(Image.fromarray(o.astype(np.uint8))),1400)
def wabi():
    R='/home/claude/dgc.architects/tools/instagram/plans/'
    for n,(a,b) in {1:('kitchen','living'),2:('master','study')}.items():
        x=np.asarray(Image.open(R+a+'.png').convert('RGBA')); y=np.asarray(Image.open(R+b+'.png').convert('RGBA')); m=np.where(x[...,3:]<=y[...,3:],x,y); im=Image.new('RGBA',(m.shape[1],m.shape[0]),PA+(255,)); im.alpha_composite(Image.fromarray(m)); J=json.load(open(R+a+'.json'))['labels']; d=ImageDraw.Draw(im); print(n,im.size,[(q[0]) for q in J])
        for i,q in enumerate(J,1): badge(d,q[1]*im.width,q[2]*im.height,i,34)
        save(f'pl_wabi_{n}',pad(im.convert('RGB'),20),1400)
if __name__=='__main__':
    slavic(); cube(); kolos(); posad(); pine(); wabi()
    for i,im in brick(): im.save(f'src/bhc{i}.png')
    json.dump(G,open('plans.json','w')); print(len(G))
