# передний слой для телефона: решётка CUBE., рёбра KOLOSPAVILION. Имя стоит за ними; полосы проектов для первого экрана
import sys,numpy as np,cv2; sys.argv=['x','none']
from PIL import Image
O='/home/claude/dgc.architects/site/img/'; AS='/home/claude/site/v3/as/'
def cube():
    A=np.asarray(Image.open(AS+'cube.webp').convert('RGBA'))[...,3]; h0,W0=A.shape; H0=round(1875*W0/3000); A=np.vstack([A,np.full((max(0,H0-h0),W0),255,np.uint8)])[:H0]
    # тот же срез, что у вертикального кадра: левый край .24, сверху дорисовано .42 высоты
    e=int(H0*.42); H=H0+e; w=int(H*1080/1964); x=min(int(.24*W0),W0-w); V=np.vstack([np.zeros((e,W0),np.uint8),A])[:,x:x+w]; M=cv2.resize(V,(1080,1964),interpolation=cv2.INTER_AREA).astype(np.float32)/255; return M
def save(n,M,y1):
    im=np.asarray(Image.open(O+f'h-{n}-p.webp').convert('RGB')).astype(np.float32); a=M.copy(); a[y1:]=0; a[y1-40:y1]*=np.linspace(1,0,40)[:,None]; q=np.dstack([im,a*255]).round().astype(np.uint8); q[q[...,3]==0]=0; F=Image.fromarray(q,'RGBA'); F.save(O+f'h-{n}-pf.webp',quality=80,method=6); F.resize((540,982),Image.LANCZOS).save(O+f'h-{n}-pf5.webp',quality=76,method=6); return F
if __name__=='__main__':
    M=cube(); ys=np.where((M>.5).mean(1)>.03)[0]; print('верх решётки',ys[0]/1964)
    for n in ('cube','cube-n'): save(n,M,1100)
    # узкие полосы соседних проектов: один общий файл, девять столбцов
    from data import HERO
    C=Image.new('RGB',(9*40,1310))
    for i,(k,(f,fp),*_) in enumerate(HERO):
        im=Image.open(O+f'h-{k}-p.webp').convert('RGB'); x=int(min(max(fp*1080-30,0),1020)); C.paste(im.crop((x,0,x+60,1964)).resize((40,1310),Image.LANCZOS),(i*40,0))
    C.save(O+'strips.webp',quality=78,method=6); print('полосы',C.size)
