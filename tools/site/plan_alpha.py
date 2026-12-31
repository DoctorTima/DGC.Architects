# планы с прозрачным фоном: линии ложатся на цвет страницы сами, браузеру не нужно смешивание
import glob,numpy as np
from PIL import Image
G='/home/claude/dgc.architects/site/gal/'
for f in glob.glob(G+'pl_*.webp')+glob.glob(G+'plan[12]*.webp')+glob.glob(G+'planh*.webp'):
    if 'cube_g' in f or 'pestovo_now' in f: continue
    m=Image.open(f)
    if m.mode=='RGBA': continue
    c=np.clip(np.asarray(m.convert('RGB')).astype(np.float32)*1.072/255,0,1); a=1-c.min(2); a=np.clip((a-.022)/(1-.022),0,1); q=np.maximum(a,1e-3)[...,None]; k=np.clip((c-(1-q))/q,0,1); k[a<.004]=0; Image.fromarray((np.dstack([k,a])*255).round().astype(np.uint8),'RGBA').save(f,quality=82,alpha_quality=88,method=5)
