# туман между соснами и именем PINEHOUSE: только над крышей и слева от дома
import subprocess,numpy as np
from PIL import Image
O='../../site/img/'; ss=lambda t:(lambda q:q*q*(3-2*q))(np.clip(t,0,1))
for w in (1800,1400):
    raw=subprocess.run(['git','show',f'16d769d:site/img/pine-{w}.webp'],capture_output=True).stdout; open('/tmp/pine.webp','wb').write(raw); m=Image.open('/tmp/pine.webp').convert('RGB'); a=np.asarray(m).astype(np.float32); H,W=a.shape[:2]; y=np.arange(H)/H
    f=np.asarray(Image.open(O+f'pine-f-{w}.webp').convert('RGBA'))[...,3]>128; top=np.where(f.any(0),f.argmax(0),H); top[(top<H*.5)|(top>H*.6)]=H; print(w,(top<H).mean(),top.min()/H)
    k=np.repeat((.74*ss((y-.34)/.15)*(1-ss((y-.575)/.14)))[:,None],W,1); k[np.arange(H)[:,None]>=top[None]]=0; fog=np.array([226,228,226],np.float32); a=a*(1-k[...,None])+fog*k[...,None]; Image.fromarray(a.clip(0,255).round().astype(np.uint8)).save(O+f'pine-{w}.webp',quality=80,method=6)
