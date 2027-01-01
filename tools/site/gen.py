#!/usr/bin/env python3
"""Сборка сайта DGC.Architects: python3 tools/site/gen.py [--index]
Пишет в site/ (русские страницы) и site/en/ (английские). Без --index страницы закрыты от поиска."""
import json,os,re,sys,hashlib,html,shutil
HERE=os.path.dirname(os.path.abspath(__file__)); OUT=os.path.join(HERE,'..','..','site'); sys.path.insert(0,HERE)
from data import S,HERO,HN,TONE,TL,REC,SN,DN,SF,ZN,PF,CARDS,PAPER,FOOT,NIGHT,HB,ET,EB,XB,SKYT; import texts as X, plans as PL
BASE='https://doctortima.github.io/DGC.Architects/site/'; INDEX='--index' in sys.argv; JOURNAL='https://doctortima.github.io/DGC.Architects/'
DELA=json.load(open(HERE+'/dela.json')); GAL=json.load(open(HERE+'/gal.json')); TOP=json.load(open(HERE+'/hero.json')); WORD=open(HERE+'/word.svg').read().replace(' class="lk1"','').replace(' class="lk2"','')
wid=lambda s:sum(DELA[c] for c in s); r1=lambda v,n=3:('%.*f'%(n,v)).rstrip('0').rstrip('.')
ver=lambda p:hashlib.md5(open(p,'rb').read()).hexdigest()[:8]
rgb=lambda h:[int(h[i:i+2],16) for i in (1,3,5)]
def lab(h):
    c=[((v/255+.055)/1.055)**2.4 if v/255>.04045 else v/255/12.92 for v in rgb(h)]; l=(.4122214708*c[0]+.5363325363*c[1]+.0514459929*c[2])**(1/3); m=(.2119034982*c[0]+.6806995451*c[1]+.1073969566*c[2])**(1/3); s=(.0883024619*c[0]+.2817188376*c[1]+.6299787005*c[2])**(1/3)
    return [.2104542553*l+.793617785*m-.0040720468*s,1.9779984951*l-2.428592205*m+.4505937099*s,.0259040371*l+.7827717662*m-.808675766*s]
def unlab(q):
    L,a,b=q; l=(L+.3963377774*a+.2158037573*b)**3; m=(L-.1055613458*a-.0638541728*b)**3; s=(L-.0894841775*a-1.291485548*b)**3
    c=[4.0767416621*l-3.3077115913*m+.2309699292*s,-1.2684380046*l+2.6097574011*m-.3413193965*s,-.0041960863*l-.7034186147*m+1.707614701*s]; return '#%02x%02x%02x'%tuple(max(0,min(255,round(255*(1.055*v**(1/2.4)-.055 if v>.0031308 else 12.92*v)))) for v in c)

MARK=''.join(f'<i style="left:{r1(a/.78,2)}%;width:{r1((b-a)/.78,2)}%"></i>' for a,b in ((0,4),(6,18),(19,26),(28,31),(33,39),(41,43),(45,53),(54,65),(71,78)))
from PIL import Image as _I
FTS=_I.open(OUT+'/img/foot-2400.webp').size

class Site:
    GAL=GAL
    def __init__(s,lang): s.l=lang; s.d=0; s.path=''
    def t(s,ru,en): return ru if s.l=='ru' else en
    def h(s,p):  # ссылка на страницу того же языка
        return s.rel()+('' if s.l=='ru' else 'en/')+p
    def rel(s): return '../'*s.d or './'
    def a(s,p): return s.rel()+p
    # ---------- картинки
    def scimg(s,k,suf,alt,sizes,lazy,cls='',ar=None,later=0):
        big={'rec':2000}.get(k,2400); n=f'img/{k}{suf}'; W=big; ar=ar or (S[k]['ar'] if k in S else REC['ar']); D='data-' if later else ''; tile='-900' if os.path.exists(OUT+f'/{n}-900.webp') and not later else ''
        return f'<img{" class="+chr(34)+cls+chr(34) if cls else ""} {D}src="{s.a(n)}-1400.webp" {D}srcset="'+(f'{s.a(n)}-900.webp 900w, ' if tile else '')+f'{s.a(n)}-1400.webp 1400w, {s.a(n)}-{big}.webp {big}w" sizes="{sizes}" width="{W}" height="{round(W/ar)}" alt="{alt}"'+(' decoding="async"' if later else ' loading="lazy" decoding="async"' if lazy else ' fetchpriority="high"')+'>'
    def gimg(s,n,alt,lazy=True,sizes='(max-width:860px) 100vw, 60vw',extra=''):
        w,h,w2,h2=GAL[n]; return f'<img src="{s.a("gal/"+n+"_s.webp")}" srcset="{s.a("gal/"+n+"_s.webp")} {w2}w, {s.a("gal/"+n+".webp")} {w}w" sizes="{sizes}" width="{w}" height="{h}" alt="{alt}"'+(' loading="lazy" decoding="async"' if lazy else '')+f'{extra}>'
    # ---------- сцена
    PH='(max-width:860px) and (orientation:portrait)'
    def dn(s,k,v0='d'):  # переключатель времени суток
        T=s.t; return f'<div class="dn{" nn" if v0=="n" else ""}" role="group" aria-label="{T("Время суток","Time of day")}"><button type="button" data-v="d" aria-pressed="{"true" if v0=="d" else "false"}">{T("День","Day")}</button><i aria-hidden="true"></i><button type="button" data-v="n" aria-pressed="{"true" if v0=="n" else "false"}">{T("Ночь","Night")}</button></div>'
    def ximg(s,f,alt,sizes,lazy,cls,ar,later=0):  # кадр с продолжением неба и земли
        D='data-' if later else ''; n=s.a(f'img/x-{f}'); W=2400; H=round(W/ar)+round(ET*W)+round(EB*W)
        return f'<img class="{cls}" {D}src="{n}-1400.webp" {D}srcset="{n}-1400.webp 1400w, {n}-1800.webp 1800w, {n}-2400.webp 2400w" sizes="{sizes}" width="{W}" height="{H}" alt="{alt}"'+(' decoding="async"' if later else ' loading="lazy" decoding="async"' if lazy else ' fetchpriority="high"')+'>'
    def geo(s,ar,d,m,name=None,xb=.1,first=False,far=1.):
        """d, m: ширина кадра в долях экрана, центр, линия крыши, высота букв в vw. Отдаёт переменные сцены"""
        v={'bt':r1(-ET*ar*100,3)+'%','bh':r1((1+(ET+EB)*ar)*100,3)+'%'}
        for p,(iw,cx,y,cap),D,F0 in (('d',d,17.5*far,8.6),('m',m,50*far,21)):
            ih=iw*100/ar; l=.5-cx*iw; assert l<=.001 and l+iw>=.999,(p,l,l+iw); nt=y*ih-cap; gt=max(0,F0-nt) if first else min(max(3 if p=='d' else 8,D-nt),ET*iw*100-.5)
            v.update({p+'w':r1(iw*100)+'%',p+'l':r1(l*100)+'%',p+'ih':r1(ih)+'vw',p+'gt':r1(gt)+'vw',p+'F':r1((gt+nt)*.97)+'vw',p+'X':r1(ih*xb)+'vw',p+'nl':r1(-l/iw*100)+'%',p+'nw':r1(100/iw)+'%',p+'y':r1((1-y)*100)+'%'})
        return v
    def scene(s,k,tag='a',cap=None,first=False,badge=None,hd='h2',nxt=None,pair=True,zone=True,st=None,far=1.):
        """st: цвет соседа сверху. Тогда фон сцены свой и не меняется вместе со страницей: переход идёт через небо следующего кадра"""
        q=SN[k]; P=X.P[k]; V=DN.get(k) if pair else None; F=SF.get(k,k); two=q['two']; G={}; f_={}; nx_={}
        for p,(iw,cx,ct,cb,y,pc,*nx) in (('d',q['d']),('m',q['m'])):
            if nx: nx_[p+"x"]=f'{nx[0]}vw'
            lines=two if two and isinstance(two[0],str) else (two[1] if two and p=='m' else None); fs=pc*100/max(wid(z) for z in (lines or [q['n']])); G[p]=(iw,cx,y,fs*(.726+(.85 if lines else 0))); f_['df' if p=='d' else 'mf0']=r1(fs,2)+'vw'
        v=s.geo(q['ar'],G['d'],G['m'],k,XB.get(k,.1),first,far); v.update(f_); v.update(nx_); sp=lambda L:''.join(f'<span>{z}</span>' for z in L)
        if two and isinstance(two[0],str): name=f'<b class="nn dela" data-rise>{sp(two)}</b>'
        elif two: name=f'<b class="dela dk2" data-rise>{q["n"]}</b><b class="nn dela mo2" data-rise>{sp(two[1])}</b>'
        else: name=f'<b class="dela" data-rise>{q["n"]}</b>'
        nm=f'<span class="nm" aria-hidden="true">{name}</span>'; sizes=f'(max-width:860px) {round(q["m"][0]*100)}vw, {round(q["d"][0]*100)}vw'; alt=P['alt'][s.l!='ru']; lazy=not first
        im=lambda f,al,c='',D=0:s.scimg(f,'',al,sizes,lazy,c,q['ar'],D); ims=s.ximg(F,alt,sizes,lazy,'b0',q['ar'])+(s.ximg(V[1],'',sizes,lazy,'b0 n0',q['ar'],1) if V else '')+nm+im(F+'-f','','fr d0')+(im(V[1]+'-f','','fr n0',1) if V else '')
        rf=''
        if k=='posad':
            R=.44565; rf=f'<span class="rf" aria-hidden="true" style="-webkit-mask-image:url({s.a("img/sc-posad-r.webp")});mask-image:url({s.a("img/sc-posad-r.webp")});--rh:{R*100:.2f}%;--rb:{(1-q["d"][4]/R)*100:.2f}%;--mrb:{(1-q["m"][4]/R)*100:.2f}%"><div>{nm}</div></span>'
        z=ZN[k]; night=bool(q['dk']); css=';'.join(f'--{a}:{b}' for a,b in v.items())+f';--k:{q["k"]}'+(f';--k2:{V[2]}' if V else '')+(f';--pv:{st};--gd:{z[0]};--gn:{z[1]}' if st else ''); sw=s.dn(k,V[0]) if V and not nxt else ''
        href=s.h(f'projects/{k}/'); ttl=P['t'][s.l!='ru']; sub=P['s'][s.l!='ru']; mt=P['m'][s.l!='ru']
        if cap is None:
            nn=f'<span class="vh">{P["name"].rstrip(".")}. </span>'
            cap=f'<div class="cp">'+(f'<small>{nxt}</small>' if nxt else '')+f'<h2>{nn}'+(f'<a href="{href}">{ttl}</a>' if tag=='a' else ttl)+f'</h2><div><p>{sub}<span>{mt}</span></p>'+(f'<a class="go" href="{href}">{s.t("Смотреть проект","View project")}</a>' if tag=='a' else (f'<p style="margin-top:14px"><span class="sn" style="display:inline-block;opacity:1">{badge}</span></p>' if badge else ''))+(f'<a class="go" href="{s.h("projects/")}">{s.t("Все проекты","All projects")}</a>' if nxt else '')+'</div></div>'
        pic=f'<a class="pic" href="{href}" tabindex="-1" aria-hidden="true">' if tag=='a' and not first else '<div class="pic">'
        bz=z[1] if night else z[0]; zz=(f' data-bg="{bz}"'+(" data-dk" if night else "")+(f' data-d="{z[0]}" data-n="{z[1]}"' if V and not nxt else '')) if zone else ''
        if first: zz+=f' data-t0="{SKYT[k][0]}" data-t1="{SKYT[k][1]}"'
        return f'<section class="sc{" first" if first else ""}{" nx" if nxt else ""}{" st" if st else ""}{" nt2" if st and night else ""}" id="{"next" if nxt else k}"{zz} style="{css}">{"<i class=g0></i><i class=g1></i>" if st else ""}<div class="pw">{pic}<div class="im">{ims}{rf}</div>{"</a>" if tag=="a" and not first else "</div>"}{sw}</div>{"<i class=tsc></i>" if first and k=="pine" else ""}{cap}</section>\n'
    def pair(s,n,k,alt,cap):  # кадр с переключателем без имени: другой ракурс того же дома
        ar,d,m=dict(slavic=(2400/1350,(1,.5,.12,0),(1.75,.56,.2,0)),scandi=(2400/1800,(1,.5,.12,0),(1.45,.5,.16,0)),pine=(2400/1500,(1,.5,.2,0),(1.6,.6,.42,0)))[k]; v=s.geo(ar,d,m,None,.06); sz=f'(max-width:860px) {round(m[0]*100)}vw, 100vw'
        return f'<section class="sc pq" aria-label="{alt}" style="{";".join(f"--{a}:{b}" for a,b in v.items())}"><div class="pw"><div class="pic"><div class="im">{s.ximg(n+"_d",alt,sz,True,"b0",ar)}{s.ximg(n+"_n","",sz,True,"b0 n0",ar,1)}</div></div>{s.dn(k)}</div><div class="cp"><h2>{cap}</h2></div></section>\n'
    def flow(s,ks,pv=HB):
        o=''
        for i,k in enumerate(ks): o+=s.scene(k,st=pv,far=1.22 if i==0 else 1.); pv=ZN[k][1 if SN[k]['dk'] else 0]
        return o
    # ---------- шапка, меню, подвал
    def nav(s): return [(s.t('Проекты','Projects'),s.h('projects/'),'p'),(s.t('Услуги','Services'),s.h('interior/'),'s'),(s.t('Цены','Prices'),s.h('')+'#calc','c'),(s.t('Журнал','Journal'),JOURNAL,'j'),(s.t('Бюро','Studio'),s.h('')+'#team','t')]
    def tel(s): return s.t(('+79997174967','+7 999 717-49-67'),('+37282678454','+372 8267 8454'))
    def other(s): return s.rel()+('en/' if s.l=='ru' else '')+s.path
    def header(s,on='',k=None):
        n=s.nav(); T,t=s.tel(); ol=s.t('en','ru'); L=n[:1]+[(s.t('Дизайн интерьера','Interior design'),s.h('interior/'),'s'),(s.t('Проект дома','House design'),s.h('house/'),'s')]+n[2:]
        mn=''.join(f'<a href="{h}" data-l="{l}"'+(' aria-current="page"' if h.rstrip('/').endswith(s.path.rstrip('/')) and s.path and '#' not in h and h.startswith('.') else '')+f'>{x}</a>' for x,h,l in L); cur='<span aria-current="true">%s</span>'; oth=lambda x:f'<a href="{s.other()}" hreflang="{ol}" lang="{ol}">{x}</a>'
        lang=(cur%'Русский'+oth('English')) if s.l=='ru' else (oth('Русский')+cur%'English')
        return f'''<header class="hd"{chr(32)+"style=--hc:#fff" if k in("wabi","pine") else ""}><a class="lg" href="{s.h('')}" aria-label="{s.t('DGC.Architects, на главную','DGC.Architects, home')}"><span class="mk" aria-hidden="true">{'<i></i>'*9}</span>{WORD}</a><button class="mb" type="button" aria-expanded="false" aria-controls="mn" aria-label="{s.t('Открыть меню','Open menu')}" data-o="{s.t('Открыть меню','Open menu')}" data-c="{s.t('Закрыть меню','Close menu')}"><b aria-hidden="true">{s.t('Меню','Menu')}</b><span><i></i><i></i><i></i></span></button></header>
<div class="mn" id="mn" aria-hidden="true"><div><nav aria-label="{s.t('Меню','Menu')}">{mn}</nav><div class="mp"><p class="la" role="group" aria-label="{s.t('Язык','Language')}">{lang}</p><p><a href="tel:{T}">{t}</a><a href="https://t.me/DGCArchitects">Telegram</a></p></div></div></div>
'''
    def footer(s,nx=None):  # после вечернего кадра подвал тоже тёмный
        T,t=s.tel(); li=lambda h,L:f'<div><h2>{h}</h2><ul>'+''.join(f'<li><a href="{u}">{x}</a></li>' for x,u in L)+'</ul></div>'; pr=lambda ks:[(X.P[k]['name'],s.h(f'projects/{k}/')) for k in ks]
        return f'''<footer class="ft" {f"data-bg={chr(34)}{ZN[nx][1]}{chr(34)} data-dk" if nx and SN[nx]["dk"] else f"data-bg={chr(34)}{FOOT}{chr(34)}"}><div class="fc w"><div class="fa"><a class="fl" href="{s.h('')}" aria-label="{s.t('DGC.Architects, на главную','DGC.Architects, home')}"><span class="mk" aria-hidden="true">{MARK}</span>{WORD}</a><p>{s.t('Архитектурное бюро. Проектируем дома и&nbsp;интерьеры.','Architecture studio. We design houses and&nbsp;interiors.')}</p><p class="ph"><a href="tel:{T}">{t}</a></p></div>
{li(s.t('Проекты','Projects'),pr(['slavic','posad','scandi','wabi','brick'])+[(s.t('Все проекты','All projects'),s.h('projects/'))])}{li(s.t('Услуги','Services'),[(s.t('Дизайн интерьера','Interior design'),s.h('interior/')),(s.t('Проект дома','House design'),s.h('house/')),(s.t('Цены','Prices'),s.h('')+'#calc'),(s.t('Журнал','Journal'),JOURNAL)])}{li(s.t('Связь','Contact'),[('Telegram','https://t.me/DGCArchitects'),(s.t('Почта','Email'),'mailto:dgc.architects.official@gmail.com'),('Instagram','https://www.instagram.com/dgc.architects/'),('Behance','https://www.behance.net/1d2ac2c1')])}</div>
<div class="fp"><img src="{s.a('img/foot-1400.webp')}" srcset="{s.a('img/foot-1400.webp')} 1400w, {s.a('img/foot-2400.webp')} 2400w" sizes="(max-width:860px) 210vw, 100vw" width="{FTS[0]}" height="{FTS[1]}" alt="{s.t('Посёлок SLAVIC сверху, осень','The SLAVIC settlement from above, autumn')}" loading="lazy" decoding="async"></div></footer>
<div class="lb" hidden role="dialog" aria-modal="true" aria-label="{s.t('Картинка крупно','Large picture')}" data-of="{s.t('из','of')}"><div class="lt"></div><p><span></span><small></small></p><button class="x" type="button" aria-label="{s.t('Закрыть','Close')}"></button><button class="pv0" type="button" aria-label="{s.t('Предыдущая','Previous')}">←</button><button class="nx" type="button" aria-label="{s.t('Следующая','Next')}">→</button></div>
'''
    # ---------- блоки
    def hero(s):
        o='';nm=''
        for i,(k,(foc,focp),pale,ln,poly) in enumerate(HERO):
            P=X.P[k]; z=S[k]; t=P['t'][s.l!='ru']; H=TOP[k]; D='' if i==0 else 'data-'; big=2400; mob='(max-width:860px) and (orientation:portrait)'; e=s.a('img/'+k); hp=s.a(f'img/h-{k}-p')
            pic=lambda f,alt,pr='':f'<picture><source media="{s.PH}" {D}srcset="{hp+("f" if f and k in PF else "")}5.webp" data-hi="{hp+("f" if f and k in PF else "")}.webp"><img {D}src="{e}{f}-1400.webp" data-hi="{e}{f}-2400.webp" width="{big}" height="{round(big/z["ar"])}" alt="{alt}"{pr}></picture>'
            fr=f'<span class="fr" style="--fp:{"polygon("+poly+")" if poly else "none" if k in PF else "inset(0 0 100% 0)"}">{pic("-f","")}</span>'
            o+=f'<a class="sl{" on" if i==0 else ""}" href="{s.h("projects/"+k+"/")}" data-ar="{r1(z["ar"],4)}" data-y="{z["d"][4]}" data-yp="{r1(ln/100,4)}" data-w="{r1(wid(z["n"]),3)}" data-f="{foc}" data-fp="{focp}"{f' data-hp="{HN[k][0][0]},{HN[k][0][1]}" data-hd="{HN[k][1][0]},{HN[k][1][1]}"' if k in HN else ""} data-c="{z["c"]}" data-p="{H["p"]}"{" data-kp" if pale else ""} aria-label="{P["name"]}. {re.sub("&nbsp;"," ",t)}"><span class="si"><span class="bx">{pic("",P["alt"][s.l!="ru"] if i==0 else ""," fetchpriority=high" if i==0 else "")}<span class="hm" aria-hidden="true"><b style="color:{z["k"]};--kq:{"#A4532E" if k=="pine" else z["k"]}">{z["n"]}</b></span>{fr}</span></span></a>'
            nm+=f'<span>{t}</span>'
        return f'''<section class="hero" aria-label="{s.t('Первый экран','Intro')}"><div class="hs">{o}<div class="ps" aria-hidden="true">{"<i></i>"*9}</div></div><div class="hv"></div><div class="hb w"><div class="ht"><h1 class="h1">{s.t('Проектируем дома и&nbsp;интерьеры','We design houses and&nbsp;interiors')}</h1><p class="pr"><a href="#calc">{s.t('Дома от&nbsp;1&nbsp;000, интерьеры от&nbsp;3&nbsp;000&nbsp;₽ за&nbsp;м²','Houses from $10, interiors from $30 per&nbsp;m²')}</a></p></div><div class="hr"><p class="hn" aria-hidden="true"><span class="on"><i class="hv1">{s.t('Проведите курсором','Move the&nbsp;cursor')}</i></span>{nm}</p><a class="bt" href="#calc">{s.t('Посчитать стоимость','Count the&nbsp;cost')}</a></div></div></section>
'''
    def cards(s,ks,kind=None,lazy=True,wide=False):
        o=''
        for i,k in enumerate(ks):
            q=S.get(k); ar,y,n,col=(REC['ar'],REC['y'],REC['n'],REC['k']) if k=='rec' else (q['ar'],q['d'][4],q['n'],q['k']); pc,dx,zm,cx=TL[k]; v={}
            for p,R in (('h',1.25),('w',2.1),('m',1.18)):
                bw=max(1,ar/R)*zm; bh=bw*R/ar; f=min(pc*(.86 if p=='w' else 1.04 if p=='m' else 1),.94)/wid(n)*(1 if k not in('scandi','wabi') else bw if p!='w' else 1); cap=f*.726*R
                top=min(0,max(1-bh,.105-(y*bh-cap))); l=min(0,max(1-bw,.5-cx*bw)); v.update({p+'b':r1(bw*100,2)+'%',p+'l':r1(l*100,2)+'%',p+'t':r1(top*100,2)+'%',p+'x':r1((-l+dx*bw)/bw*100,2)+'%',p+'n':r1(100/bw,2)+'%',p+'f':r1(f,5)})
            st=';'.join(f'--{a}:{b}' for a,b in v.items())+f';--ar:{r1(ar,4)};--ny:{r1((1-y)*100,2)}%;--k:{col}'
            if k=='rec': t,m,hr,alt,tg=s.t('Вторая жизнь пятиэтажки','A&nbsp;second life for a&nbsp;five-storey block'),s.t('Реконструкция, статья в&nbsp;журнале','Renewal, an article in the&nbsp;journal'),JOURNAL+'#rec-vtoraya-zhizn-pyatietazhki',s.t('Пятиэтажка после реконструкции','The five-storey block after renewal'),'pub'
            else: P=X.P[k]; t,m,hr,alt,tg=P['t'][s.l!='ru'],X.CARD[k][s.l!='ru'],None if k in('luk','block') else s.h(f'projects/{k}/'),P['alt'][s.l!='ru'],X.TAG[k]
            wd=wide and (i%5==0 or (i==len(ks)-1 and i%5 in(1,3))); sz='(max-width:860px) 74vw, '+('100vw' if wd else '56vw'); lz=lazy or i>1
            el='a' if hr else 'div'; o+=f'<{el} class="tl{" wd" if wd else ""}" data-k="{tg}" style="{st}"'+(f' href="{hr}"' if hr else '')+f'><span class="tw pic0"><span class="tb im">{s.scimg(k,"",alt,sz,lz)}<span class="tm0"><b>{n}</b></span>{s.scimg(k,"-f","",sz,True,"fr")}</span></span><span class="tc"><span>{t}</span>{f"<em>{s.t(chr(1057)+chr(1082)+chr(1086)+chr(1088)+chr(1086),chr(67)+'oming soon')}</em>" if not hr else ""}<small>{m}</small></span></{el}>'
        return f'<div class="ts w">{o}</div>\n'
    def himg(s,k): return f'<img src="{s.a(f"img/h-{k}-1500.webp")}" srcset="{s.a(f"img/h-{k}-1500.webp")} 1500w, {s.a(f"img/h-{k}-2400.webp")} 2400w" sizes="(max-width:860px) 170vw, 100vw" width="{TOP[k]["w"]}" height="{TOP[k]["h"]}" alt="" loading="lazy" decoding="async">'
    def filt(s):
        L=[('all','Все','All'),('dom','Дома','Houses'),('int','Интерьеры','Interiors'),('pub','Общественные','Public')]
        return f'<div class="fi w" role="group" aria-label="{s.t("Какие проекты показать","Which projects to show")}">'+''.join(f'<button type="button" data-f="{f}" aria-pressed="{"true" if i==0 else "false"}">{s.t(a,b)}</button>' for i,(f,a,b) in enumerate(L))+'</div>'
    def collage(s,live=False):
        o='<div class="kl"><i class="w1"></i><i class="w2"></i><img class="pi" src="%s" alt="" loading="lazy"><img class="fl" src="%s" alt="" loading="lazy">'%(s.a('kit/oPine.webp'),s.a('kit/oFloor.webp'))
        for i in (4,5,2,3,0,1,8,7,6):
            ru,en,k,x,y,w=X.KIT[i]; o+=f'<img class="{k}" src="{s.a("kit/"+k+".webp")}" alt="{s.t(ru,en) if live else ""}" style="left:{x}%;top:{r1(y/.66,2)}%;width:{w}%" loading="lazy"'+(f' data-i="{i}"' if live else '')+'>'
        return o+'</div>'
    def eq(s): return '<ul class="eq">'+''.join(f'<li><img src="{s.a("kit/"+k+".webp")}" alt="" loading="lazy"><b>{s.t(*n)}</b><small>{s.t(*r)}</small><strong>{s.t(*p)}</strong><a href="{u}" rel="nofollow noopener" target="_blank">{s.t(*m)}</a></li>' for k,n,r,p,m,u in X.EQ)+'</ul>'
    def gets(s,stat=False):
        T=s.t; V=[('Планировка','Layout','Расставляем мебель и&nbsp;проверяем проходы.','We place the&nbsp;furniture and check the&nbsp;passages.','ct',s.gimg('plan1',T('План первого этажа с мебелью','Ground floor plan with furniture'))),
        ('Коллаж','Mood board','Мебель, свет, дерево и&nbsp;краска рядом, ещё до&nbsp;покупки.','Furniture, lamps, wood and paint side by side, before you buy anything.','',s.collage()),
        ('Визуализация','Rendering','Комната до&nbsp;начала ремонта.','The&nbsp;room before the&nbsp;works begin.','',s.gimg('scandi1',T('Визуализация гостиной SCANDI','SCANDI living room rendering'))),
        ('Рабочая документация','Working drawings','Размеры, отделка, потолки и&nbsp;свет для&nbsp;строителей.','Dimensions, finishes, ceilings and lighting for the&nbsp;builders.','wh',s.gimg('d4',T('Чертёж: план отделки стен','Drawing: wall finishes plan'))),
        ('Комплектация','Shopping list','Что купить, где и&nbsp;за&nbsp;сколько, со&nbsp;ссылками на&nbsp;магазины.','What to buy, where and for how much, with links to the&nbsp;shops.','eqw',s.eq()+f'<p class="nt">{T(*X.EQN)}</p>'),
        ('Авторский надзор','Site supervision','Приезжаем на&nbsp;стройку и&nbsp;сверяем её с&nbsp;проектом.','We visit the&nbsp;site and check it against the&nbsp;design.','',s.gimg('build',T('Стройка дома POSAD: стены из керамических блоков и стропила','POSAD under construction: ceramic block walls and rafters'))),
        ('Реализация','Finished room','Готовая квартира в&nbsp;Белграде, 54,2&nbsp;м². Это фото.','A&nbsp;finished flat in Belgrade, 54.2&nbsp;m². This is a&nbsp;photo.','pr2',s.gimg('real1',T('Гостиная в Белграде: зелёный диван и полосатый ковёр','Living room in Belgrade: green sofa and striped rug'))+s.gimg('real2',T('Та же квартира: тёмно-красный коридор и медный светильник','The same flat: dark red hallway and a copper lamp')))]
        li=''.join(f'<li><button type="button" aria-pressed="{"true" if i==0 else "false"}"><b>{T(a,b)}</b><span><i>{T(c,d)}</i></span></button><div class="gm{" on" if i==0 else ""}"><div><div class="in {cl}">{hh}</div></div></div></li>' for i,(a,b,c,d,cl,hh) in enumerate(V)); vw=''.join(f'<div class="{cl}{" on" if i==0 else ""}">{hh}</div>' for i,(a,b,c,d,cl,hh) in enumerate(V))
        return f'<section class="sec{" st" if stat else ""}" {"" if not stat else f"style={chr(34)}--gd:{CARDS}{chr(34)} "}data-bg="{CARDS}" aria-labelledby="t-g"><div class="w"><h2 class="h2" id="t-g">{T("Что вы&nbsp;получаете","What you get")}</h2></div><div class="gt"><ul class="gl">{li}</ul><div class="gv" aria-hidden="true">{vw}</div></div></section>\n'
    def calc(s,t='int',m=150,both=True,h=None,pic='pine',pv=None):
        T=s.t; B=[(0,4),(6,18),(19,26),(28,31),(33,39),(41,43),(45,53),(54,65),(71,78)]; rc=''.join(f'<rect x="{k*80+a}" y="0" width="{b-a}" height="10"/>' for k in range(6) for a,b in B); sv=lambda c:f'<svg viewBox="0 0 478 10" preserveAspectRatio="none" aria-hidden="true" class="{c}">{rc}</svg>'
        J=dict(sep=T('\u00a0',','),m2=T('\u00a0м²','\u00a0m²'),ti=T('Дизайн интерьера','Interior design'),td=T('Проект дома','House design'),post=T('\u00a0₽',''),pre=T('','$'),k=T(1,.01),line=T('{m}\u00a0м² по\u00a0{r}.','{m}\u00a0m² at\u00a0{r} per\u00a0m².'),small=T('До\u00a0100\u00a0м² считаем так: 100\u00a0000\u00a0₽ за\u00a0проект и\u00a02\u00a0000\u00a0₽ за\u00a0каждый метр.','Up to 100\u00a0m² we count $1,000 for the\u00a0project plus $20 per\u00a0m².'),mini=T('Дома до\u00a080\u00a0м² считаем как 80\u00a0м².','Houses under 80\u00a0m² are priced as 80\u00a0m².'),fix=T('Цена фиксированная.','The price is fixed.'),int=T('Планировка, коллажи, визуализации и рабочая документация. Авторский надзор считаем отдельно.','Layout, mood boards, renderings and working drawings. Site supervision is priced separately.'),dom=[T(b,d) for a,b,c,d,p in X.ST],st=[T(a,c) for a,b,c,d,p in X.ST],wi=T('дизайн интерьера','interior design'),wd=T('проект дома, состав «{s}»','house design, scope “{s}”'),msg=T('Здравствуйте! Хочу обсудить {w}: {m} м². На сайте вышло {s}.','Hello! I would like to discuss {w}: {m} m². The site says {s}.'),sub=T('Проект с сайта','Project from the website'))
        tg=f'<div class="sw" role="group" aria-label="{T("Что проектируем","What we design")}"><button type="button" data-t="int">{T("Интерьер","Interior")}</button><button type="button" data-t="dom">{T("Дом","House")}</button></div>' if both else ''
        stp=f'<div class="stp" role="group" aria-label="{T("Состав проекта дома","House project scope")}">'+''.join(f'<button type="button"><span>{T(a,c)}</span><small>{p+"&nbsp;₽ за&nbsp;м²" if s.l=="ru" else "$"+str(int(p.replace("&nbsp;",""))//100)+" per&nbsp;m²"}</small></button>' for a,b,c,d,p in X.ST)+'</div>' if both or t=='dom' else ''
        return f'''<section class="cl{" up" if pv else ""}" id="calc" data-bg="{NIGHT}" data-dk data-t="{t}" aria-labelledby="t-c"{f' style="--pv:{pv}"' if pv else ""}>{"<i class=g0></i>" if pv else ""}<div class="cb">{s.gimg('brick8','',True,'(max-width:860px) 170vw, 100vw') if pic=='brick' else s.himg(pic)}</div><div class="w"><div class="tp"><h2 class="h2" id="t-c">{h or T('Сколько стоит проект','What a&nbsp;project costs')}</h2>{tg}</div>
<p class="wa"><span></span>, <b></b></p><p class="sum" aria-live="polite"><span></span></p>{stp}
<div class="ru">{sv('a')}<div class="cut" style="position:absolute;inset:0">{sv('b')}</div><input type="range" min="20" max="500" step="5" value="{m}" aria-label="{T('Площадь, м²','Area, m²')}"><u><b></b></u></div><div class="sk"><span>20&nbsp;{T('м²','m²')}</span><span>500&nbsp;{T('м²','m²')}</span></div>
<div class="cf"><p></p><div><a class="bt" data-tg href="https://t.me/DGCArchitects">{T('Обсудить в&nbsp;Telegram','Discuss in Telegram')}</a><a class="bt q" data-ml href="mailto:dgc.architects.official@gmail.com">{T('Написать на&nbsp;почту','Send an&nbsp;email')}</a></div></div>
</div><script type="application/json" id="calc-t">{json.dumps(J,ensure_ascii=False)}</script></section>
'''
    def team(s):
        T=s.t; g=(1.1,1,1.25,.9,1.05); pos=('42% 24%','50% 20%','50% 24%','46% 20%','54% 20%')
        bt=''.join(f'<button type="button" style="--g:{g[i]}" aria-label="{T(a,b)}" aria-pressed="{"true" if i==0 else "false"}" data-q="{html.escape(T("«"+c+"»","“"+d+"”"))}"><img src="{s.a(f"kit/m{i+1}.webp")}" alt="{T(a,b)}" width="1200" height="1500" loading="lazy" decoding="async" style="object-position:{pos[i]}"></button>' for i,(a,b,c,d) in enumerate(X.TEAM))
        nn=''.join(f'<button type="button" aria-pressed="{"true" if i==0 else "false"}">{T(a,b)}</button>' for i,(a,b,c,d) in enumerate(X.TEAM)); q=X.TEAM[0]
        return f'<section class="sec bu" id="team" data-bg="{NIGHT}" data-dk aria-labelledby="t-t"><div class="tq w"><h2 class="h2" id="t-t">{T("Бюро","Studio")}</h2><blockquote>{T("«"+q[2]+"»","“"+q[3]+"”")}</blockquote></div><div class="tm">{bt}</div><div class="tn">{nn}</div></section>\n'
    def journal(s):
        T=s.t; row=lambda txt,mf,ms,top,c='':f'<span class="mq {c}" aria-hidden="true" style="--mf:{mf};--ms:{ms}s;top:{top}"><span>{txt}</span><span>{txt}</span></span>'
        r1_=T('ВТОРАЯ ЖИЗНЬ ПЯТИЭТАЖКИ ','SECOND LIFE OF A FIVE-STOREY BLOCK ')*2; d1=T('ЧТО ПОМЕЩАЕТСЯ НА 26,6 М² ','WHAT FITS INTO 26.6 M² ')*2
        return f'''<section class="jo" id="journal" data-bg="#e6ded8" aria-labelledby="t-j"><div class="jh w"><h2 class="h2" id="t-j">{T('Журнал','Journal')}</h2><a class="go" href="{JOURNAL}">{T('Все статьи','All articles')}</a></div>
<a class="ja jr" href="{JOURNAL}#rec-vtoraya-zhizn-pyatietazhki" tabindex="-1" aria-hidden="true">{row(r1_,'var(--m1)',70,'0','o rv')}{row('REC. REC. REC. REC. REC. REC. ','var(--m2)',52,'calc(var(--m1)*.98)')}<img class="hs" src="{s.a('img/rec-sf.webp')}" width="1296" height="1000" alt="" loading="lazy" decoding="async"></a>
<div class="jt"><h3 class="h3"><a href="{JOURNAL}#rec-vtoraya-zhizn-pyatietazhki">{T('REC. Вторая жизнь пятиэтажки','REC. A&nbsp;second life for a&nbsp;five-storey block')}</a></h3><a class="go" style="justify-self:start" href="{JOURNAL}#rec-vtoraya-zhizn-pyatietazhki">{T('Читать','Read')}</a></div>
<a class="ja jd jg" href="{JOURNAL}#dolina" tabindex="-1" aria-hidden="true">{row(d1,'var(--m1)',64,'0','o')}{row('DOLINA DOLINA DOLINA DOLINA ','var(--m2)',60,'calc(var(--m1)*.98)','rv')}<img class="hs" src="{s.a('kit/dolina.webp')}" width="1400" height="1108" alt="" loading="lazy" decoding="async"></a>
<div class="jt"><h3 class="h3"><a href="{JOURNAL}#dolina">{T('DOLINA. Что помещается на&nbsp;26,6&nbsp;м²?','DOLINA. What fits into 26.6&nbsp;m²?')}</a></h3><a class="go" style="justify-self:start" href="{JOURNAL}#dolina">{T('Читать','Read')}</a></div></section>
'''
    def gallery(s,k,a=0,b=99,lab=None,seq=None,cls='gy w',one=True):  # a, b: какие кадры из списка проекта; seq: номера кадров в нужном порядке
        rows=[[]]; acc=0
        for i,c in ([(j-1,X.GCAP[k][j-1]) for j in seq] if seq else enumerate(X.GCAP[k])):
            if not a<=i<b: continue
            if not seq and (k,i+1) in (('kolos',8),('cube',1),('posad',4)): continue  # этот ракурс уже стоит на первом экране
            n=f'{k}{i+1}'; r=GAL[n][0]/GAL[n][1]
            if rows[-1] and acc+r>3.65: rows.append([]); acc=0
            rows[-1].append((n,r,s.t(*c),i)); acc+=r+(9 if one and not a and len(rows)==1 and len(rows[0])==1 and r>1.5 else 0)
        o=''
        for R in rows:
            tot=sum(r for _,r,_,_ in R); o+=f'<div class="gr{" one" if len(R)==1 else ""}">'
            for n,r,c,i in R: o+=f'<figure class="{"v" if r<1.05 else "h"}" style="--r:{r1(r)}"><button type="button" data-big="{s.a("gal/"+n+".webp")}" data-cap="{c}" aria-label="{s.t("Открыть крупно","Open large")}: {c}">{s.gimg(n,X.P[k]["name"]+": "+c,i>1,f"(max-width:860px) {84 if r>=1.05 else 60}vw, {round(94*r/tot)}vw")}</button><figcaption>{c}</figcaption></figure>'
            o+='</div>'
        return f'<div class="{cls}" role="region" aria-label="{lab or s.t("Визуализации","Renderings")}">{o}</div>'
    # ---------- планировки
    def plans(s,k):
        T=s.t; num=lambda v:v if s.l=='ru' else v.replace(',','.'); big=lambda n,c,sz:f'<button type="button" class="pb1" data-big="{s.a("gal/"+n+".webp")}" data-cap="{c}" aria-label="{T("Открыть план","Open plan")}: {c}">{s.gimg(n,X.P[k]["name"]+": "+c,True,sz)}</button>'
        L=PL.P.get(k,[]); tb='';pn=''
        for i,(tt,im,rm,st,nt,sec) in enumerate(L):
            c=T(*tt); tb+=f'<button type="button" aria-pressed="{"true" if i==0 else "false"}">{re.sub("^(Дом|House) (?=[A-G],)",lambda q:f'<span class="dw">{q[0]}</span>',c)}</button>'; im=[x.replace('@',s.l) for x in im]
            li=''.join(f'<li>{f"<i>{st+j}</i>" if st else ""}<span>{T(a,e)}</span>{f"<b>{num(v)}&nbsp;{T(chr(1084)+chr(178),chr(109)+chr(178))}</b>" if v else ""}</li>' for j,(a,e,v) in enumerate(rm))
            duo=k in PL.DUO; hs=''.join(big(x,c+(T(', изометрия',', isometric view') if duo and j else ''),f'(max-width:860px) 92vw, {60//len(im) if not duo else 38+j*16}vw').replace('class="pb1"',f'class="pb1" style="--r:{r1(GAL[x][0]/GAL[x][1])}"' if duo else f'class="pb1" style="--r:{PL.RW[x[:-3]]}"' if x[:-3] in PL.RW else 'class="pb1"') for j,x in enumerate(im)); hg=PL.HG.get(k)
            pn+=f'<div class="px{" duo" if duo else ""}{" on" if i==0 else ""}"><div class="pg n{len(im)}">{hs}</div><div class="pt2">'+(f'<p>{T(*nt)}</p>' if nt else '')+f'<ol class="rm">{li}</ol></div>'+(s.gallery(k,seq=hg[i],lab=c+T(': визуализации',': renderings'),cls='gy hg',one=False) if hg else '')+(f'<details class="mr"><summary>{T("Разрез","Section")}</summary><figure class="se">{big(sec,c+", "+T("разрез","section"),"94vw")}<figcaption>{T(*PL.MM)}</figcaption></figure></details>' if sec else '')+'</div>'
        ex=''
        for im,cp,lg,nt in PL.EX.get(k,[]):
            ex+=f'<figure class="ex{" l" if lg else (" o" if len(PL.EX[k])==1 else "")}">{big(im,re.sub("&nbsp;"," ",T(*cp)),"94vw" if not lg else "(max-width:860px) 92vw, 60vw")}<figcaption><h3 class="h3">{T(*cp)}</h3>'+(f'<ol class="rm">'+''.join(f'<li><i>{j}</i><span>{T(a,e)}</span></li>' for j,(a,e) in enumerate(lg,1))+'</ol>' if lg else '')+(f'<p class="nt">{T(*nt)}</p>' if nt else '')+'</figcaption></figure>'
        return f'<section class="sec w pls" aria-labelledby="t-pl"><h2 class="h2" id="t-pl">{T(*PL.H.get(k,("Планировка","Layout")))}</h2><div class="sg" role="group" aria-label="{T("Что показать","What to show")}">{tb}</div>{pn}</section>\n'+((f'<section class="sec w exs">{ex}</section>\n' if k=='pestovo' else f'<div class="w mrw"><details class="mr"><summary>{T("Разрезы и&nbsp;схемы","Sections and schemes") if len(PL.EX[k])>1 else T("Разрез","Section")}</summary><div class="exs">{ex}</div></details></div>\n') if ex else '')
    def posts(s,k):
        L=PL.POST.get(k); T=s.t
        return f'<section class="sec w" aria-labelledby="t-po"><h2 class="h2" id="t-po">{T("Ещё о&nbsp;проекте","More about the&nbsp;project")}</h2><ul class="po">'+''.join(f'<li><a href="{u}" target="_blank" rel="noopener"><span>{T(*c)}</span><small>{w}</small></a></li>' for w,c,u in L)+'</ul></section>\n' if L else ''
    def ask(s): return f'<section class="sec w bk"><p class="h3">{s.t("Расскажите, что хотите построить или переделать.","Tell us what you want to build or renew.")}</p><a class="bt" href="https://t.me/DGCArchitects">{s.t("Обсудить в&nbsp;Telegram","Discuss in Telegram")}</a></section>\n'
    def nextp(s,k,lab=None): return s.scene(k,nxt=lab or s.t('Следующий проект','Next project'),pair=False)
    def facts(s,k):
        F=X.FACTS.get(k); 
        return '<dl class="fct w">'+''.join(f'<div><dt>{s.t(a,b)}</dt><dd>{s.t(c,d)}</dd></div>' for a,b,c,d in F)+'</dl>' if F else ''
    def sheets(s,sub):
        o=''.join(f'<button type="button" data-big="{s.a("gal/d"+str(i)+".webp")}" data-cap="{s.t(a,b)}" aria-label="{s.t("Открыть лист","Open sheet")}: {s.t(a,b)}">{s.gimg("d"+str(i),s.t(a,b),True,"(max-width:860px) 88vw, 54vw")}</button>' for i,(a,b) in enumerate(X.DOCS,1))
        return f'<section class="sec" aria-labelledby="t-d"><div class="w"><h2 class="h2" id="t-d">{s.t("Чертежи для&nbsp;строителей","Drawings for the&nbsp;builders")}</h2><p style="max-width:48ch;margin-top:18px">{sub}</p></div><div class="dk" tabindex="0" role="region" aria-label="{s.t("Листы","Sheets")}">{o}</div></section>\n'
    # ---------- страница
    def page(s,path,title,desc,body,on='',k=None,ld=None,js='',css=''):
        z=S[k] if k else None; bg=(ZN[k][1] if SN[k]['dk'] else ZN[k][0]) if z else PAPER; tn=TONE[k] if k else PAPER; s.path=path; url=BASE+('' if s.l=='ru' else 'en/')+path; ru,en=BASE+path,BASE+'en/'+path
        L=[{"@context":"https://schema.org","@type":"ProfessionalService","name":"DGC.Architects","url":BASE if s.l=='ru' else BASE+'en/',"telephone":s.tel()[0],"email":"dgc.architects.official@gmail.com","sameAs":["https://www.instagram.com/dgc.architects/","https://t.me/DGCArchitects","https://dgcarh.com"]}] if not path else []
        if path:
            c=[(s.t('Главная','Home'),BASE+('' if s.l=='ru' else 'en/'))]+([(s.t('Проекты','Projects'),BASE+('' if s.l=='ru' else 'en/')+'projects/')] if path.startswith('projects/') and path!='projects/' else [])+[(re.sub('&nbsp;',' ',title.split(' | ')[0]),url)]
            L.append({"@context":"https://schema.org","@type":"BreadcrumbList","itemListElement":[{"@type":"ListItem","position":i+1,"name":n,"item":u} for i,(n,u) in enumerate(c)]})
        L+=ld or []
        h=f'''<!doctype html>
<html lang="{s.l}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,viewport-fit=cover">
<title>{title}</title><meta name="description" content="{html.escape(desc)}">{'' if INDEX else '<meta name="robots" content="noindex">'}
<link rel="canonical" href="{url}"><link rel="alternate" hreflang="ru" href="{ru}"><link rel="alternate" hreflang="en" href="{en}"><link rel="alternate" hreflang="x-default" href="{ru}">
<meta property="og:title" content="{title}"><meta property="og:description" content="{html.escape(desc)}"><meta property="og:type" content="website"><meta property="og:url" content="{url}"><meta property="og:image" content="{BASE}img/share-{s.l}.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image"><meta property="og:locale" content="{s.t('ru_RU','en_US')}"><meta name="theme-color" content="{'#3b3a37' if not path else SKYT[k][1 if SN[k]['dk'] else 0] if k else bg}">
<link rel="icon" href="{s.a('img/icon.svg')}" type="image/svg+xml"><link rel="apple-touch-icon" href="{s.a('img/icon-180.png')}">
<link rel="preload" href="{s.a('fonts/dela-gothic-one-latin-400-normal.woff2')}" as="font" type="font/woff2" crossorigin><link rel="preload" href="{s.a('fonts/ibm-plex-sans-'+s.t('cyrillic','latin')+'-300-normal.woff2')}" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="{s.a('css/fonts.css')}?v={V['f']}"><link rel="stylesheet" href="{s.a('css/site.css')}?v={V['c']}">{css}
<script>if(window.top===window.self&&(window.TelegramWebviewProxy||/Telegram/i.test(navigator.userAgent)))document.documentElement.classList.add('in-tg');document.documentElement.classList.add('hj')</script>
{''.join('<script type="application/ld+json">'+json.dumps(x,ensure_ascii=False)+'</script>' for x in L)}</head><body data-tone="{tn}"{' class="nt"' if z and z["dk"] else ''} ><div class="bgf" aria-hidden="true"><i class="on" style="background-color:{bg}"></i><i></i></div>
{s.header(on,k)}{body}<script src="{s.a('js/motion.js')}?v={V['m']}" defer></script><script src="{s.a('js/site.js')}?v={V['j']}" defer></script>{js}
</body></html>
'''
        f=os.path.join(OUT,'' if s.l=='ru' else 'en',path); os.makedirs(f,exist_ok=True); open(os.path.join(f,'index.html'),'w').write(h); PAGES.append(url)
for f,d in (('site.css','css'),('site.js','js'),('motion.js','js'),('plot.js','js'),('interior.js','js')): shutil.copy(os.path.join(HERE,f),os.path.join(OUT,d,f))
PAGES=[]; V=dict(c=ver(OUT+'/css/site.css'),j=ver(OUT+'/js/site.js'),f=ver(OUT+'/css/fonts.css'),p=ver(OUT+'/js/plot.js'),m=ver(OUT+'/js/motion.js'),i=ver(OUT+'/js/interior.js'))
import pages
for l in ('ru','en'): pages.build(Site(l),S,X,V,os.path.join(OUT,''))
if INDEX: open(OUT+'/sitemap.xml','w').write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+''.join(f'<url><loc>{u}</loc></url>\n' for u in PAGES)+'</urlset>\n')
print(len(PAGES),'страниц')
