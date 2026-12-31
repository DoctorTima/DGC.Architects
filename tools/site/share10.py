# обложка ссылки для мессенджеров: девять штрихов логотипа, в каждом свой проект, и имя бюро. python3 share10.py
import os,base64
from playwright.sync_api import sync_playwright
H=os.path.dirname(os.path.abspath(__file__)); I=H+'/../../site/img/'; F=H+'/../../site/fonts/'; W=open(H+'/word.svg').read()
B=[(0,4),(6,18),(19,26),(28,31),(33,39),(41,43),(45,53),(54,65),(71,78)]
# проект и точка кадра по горизонтали для каждого штриха, %
P=[('brick',50),('kolos',42),('pine',46),('posad',14),('scandi',30),('cube',72),('wabi',88),('slavic',62),('pestovo',52)]
u=lambda f:'data:image/webp;base64,'+base64.b64encode(open(I+f,'rb').read()).decode(); ft=lambda n:'data:font/woff2;base64,'+base64.b64encode(open(F+n,'rb').read()).decode()
def html(v,lang):
    x0,w,top,h=(56,1088,0,440) if v=='a' else (56,1088,56,384); k=w/78
    bars=''.join(f'<i style="left:{x0+a*k:.1f}px;width:{(b-a)*k:.1f}px;top:{top}px;height:{h}px;background:url({u(f"h-{n}-p.webp")}) {fx}% 40%/auto {max(h*1.12,(b-a)*k*1964/1080*1.02):.0f}px"></i>' for (a,b),(n,fx) in zip(B,P))
    t='Проектируем дома<br>и интерьеры' if lang=='ru' else 'We design houses<br>and interiors'
    return f'''<style>@font-face{{font-family:P;font-weight:300;src:url({ft("ibm-plex-sans-cyrillic-300-normal.woff2")});unicode-range:U+0400-04FF}}@font-face{{font-family:P;font-weight:300;src:url({ft("ibm-plex-sans-latin-300-normal.woff2")})}}*{{margin:0}}body{{width:1200px;height:630px;background:#e6e1d9;position:relative;overflow:hidden;color:#1B1B19}}i{{position:absolute}}.l{{position:absolute;left:54px;bottom:62px}}.l svg{{height:62px;width:auto;fill:#1B1B19;display:block}}p{{position:absolute;right:56px;bottom:55px;font:300 34px/1.12 P;letter-spacing:-.03em;text-align:left}}</style><body>{bars}<div class="l">{W}</div><p>{t}</p></body>'''
with sync_playwright() as p:
    b=p.chromium.launch(); g=b.new_page(viewport=dict(width=1200,height=630),device_scale_factor=1)
    for v,l,n in (('a','ru','share-ru'),('a','en','share-en')):
        g.set_content(html(v,l)); g.wait_for_timeout(700); g.screenshot(path=I+n+'.jpg',type='jpeg',quality=90); print(n,os.path.getsize(I+n+'.jpg'))
    b.close()
