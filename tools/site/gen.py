#!/usr/bin/env python3
"""Сборка сайта DGC.Architects: python3 tools/site/gen.py [--index]
Пишет в site/ (русские страницы) и site/en/ (английские). Без --index страницы закрыты от поиска."""
import json,os,re,sys,hashlib,html,shutil
HERE=os.path.dirname(os.path.abspath(__file__)); OUT=os.path.join(HERE,'..','..','site'); sys.path.insert(0,HERE)
from data import S,HERO,GAPS; import texts as X
BASE='https://doctortima.github.io/DGC.Architects/site/'; INDEX='--index' in sys.argv; JOURNAL='https://doctortima.github.io/DGC.Architects/'
DELA=json.load(open(HERE+'/dela.json')); GAL=json.load(open(HERE+'/gal.json')); WORD=open(HERE+'/word.svg').read().replace(' class="lk1"','').replace(' class="lk2"','')
wid=lambda s:sum(DELA[c] for c in s); r1=lambda v,n=3:('%.*f'%(n,v)).rstrip('0').rstrip('.')
ver=lambda p:hashlib.md5(open(p,'rb').read()).hexdigest()[:8]
rgb=lambda h:[int(h[i:i+2],16) for i in (1,3,5)]
def lab(h):
    c=[((v/255+.055)/1.055)**2.4 if v/255>.04045 else v/255/12.92 for v in rgb(h)]; l=(.4122214708*c[0]+.5363325363*c[1]+.0514459929*c[2])**(1/3); m=(.2119034982*c[0]+.6806995451*c[1]+.1073969566*c[2])**(1/3); s=(.0883024619*c[0]+.2817188376*c[1]+.6299787005*c[2])**(1/3)
    return [.2104542553*l+.793617785*m-.0040720468*s,1.9779984951*l-2.428592205*m+.4505937099*s,.0259040371*l+.7827717662*m-.808675766*s]
def unlab(q):
    L,a,b=q; l=(L+.3963377774*a+.2158037573*b)**3; m=(L-.1055613458*a-.0638541728*b)**3; s=(L-.0894841775*a-1.291485548*b)**3
    c=[4.0767416621*l-3.3077115913*m+.2309699292*s,-1.2684380046*l+2.6097574011*m-.3413193965*s,-.0041960863*l-.7034186147*m+1.707614701*s]; return '#%02x%02x%02x'%tuple(max(0,min(255,round(255*(1.055*v**(1/2.4)-.055 if v>.0031308 else 12.92*v)))) for v in c)
def grad(a,b):
    # переход между страницами проектов: через тёплую середину, если рядом день и ночь
    A,B=lab(a),lab(b); far=abs(A[0]-B[0])>.35; o=[]
    for i in range(9):
        t=i/8; k=t*t*(3-2*t); q=[A[j]+(B[j]-A[j])*k for j in range(3)]
        if far: w=4*k*(1-k); q[1]+=.012*w; q[2]+=.022*w
        o.append(f'{unlab(q)} {r1(t*100,1)}%')
    return 'linear-gradient('+','.join(o)+')'
PAPER='#efeeea'

class Site:
    GAL=GAL
    def __init__(s,lang): s.l=lang; s.d=0; s.path=''
    def t(s,ru,en): return ru if s.l=='ru' else en
    def h(s,p):  # ссылка на страницу того же языка
        return s.rel()+('' if s.l=='ru' else 'en/')+p
    def rel(s): return '../'*s.d or './'
    def a(s,p): return s.rel()+p
    # ---------- картинки
    def scimg(s,k,suf,alt,sizes,lazy,cls=''):
        big=1800 if k=='pine' else 2400; n=f'img/{k}{suf}'; W=big; ar=S[k]['ar'] if k in S else 2400/1680
        return f'<img{" class="+chr(34)+cls+chr(34) if cls else ""} src="{s.a(n)}-1400.webp" srcset="{s.a(n)}-1400.webp 1400w, {s.a(n)}-{big}.webp {big}w" sizes="{sizes}" width="{W}" height="{round(W/ar)}" alt="{alt}"'+(' loading="lazy" decoding="async"' if lazy else ' fetchpriority="high"')+'>'
    def gimg(s,n,alt,lazy=True,sizes='(max-width:860px) 100vw, 60vw',extra=''):
        w,h,w2,h2=GAL[n]; return f'<img src="{s.a("gal/"+n+"_s.webp")}" srcset="{s.a("gal/"+n+"_s.webp")} {w2}w, {s.a("gal/"+n+".webp")} {w}w" sizes="{sizes}" width="{w}" height="{h}" alt="{alt}"'+(' loading="lazy" decoding="async"' if lazy else '')+f'{extra}>'
    # ---------- сцена
    def scene(s,k,tag='a',cap=None,first=False,badge=None,hd='h2'):
        q=S[k]; P=X.P[k]; v={}
        for p,(iw,cx,ct,cb,y,pc,*nx) in (('d',q['d']),('m',q['m'])):
            if nx: v[p+'x']=f'{nx[0]}vw'
            vis=cb-ct; l=.5-cx*iw; assert l<=.001 and l+iw>=.999,(k,p,l,l+iw); two=q['two']; lines=two if two and isinstance(two[0],str) else (two[1] if two and p=='m' else None); fs=pc*100/max(wid(z) for z in (lines or [q['n']]))
            v.update({p+'a':r1(q['ar']/(iw*vis),4),p+'w':r1(iw*100)+'%',p+'l':r1(l*100)+'%',p+'t':r1(-ct/vis*100)+'%',p+'nl':r1(-l/iw*100)+'%',p+'nw':r1(100/iw)+'%',p+'y':r1((1-y)*100)+'%',('df' if p=='d' else 'mf0'):r1(fs,2)+'vw'})
            capt=fs*(.726+(.85 if lines else 0)); v['_'+p]=(y-ct)*iw/q['ar']*100-capt
        two=q['two']; sp=lambda L:''.join(f'<span>{z}</span>' for z in L)
        if two and isinstance(two[0],str): name=f'<b class="nn dela" data-rise>{sp(two)}</b>'
        elif two: name=f'<b class="dela dk2" data-rise>{q["n"]}</b><b class="nn dela mo2" data-rise>{sp(two[1])}</b>'
        else: name=f'<b class="dela" data-rise>{q["n"]}</b>'
        nm=f'<span class="nm" aria-hidden="true">{name}</span>'; sizes=f'(max-width:860px) {round(q["m"][0]*100)}vw, {round(q["d"][0]*100)}vw'; alt=P['alt'][s.l!='ru']; lazy=not first
        if k in ('scandi','wabi'): ims=nm+s.scimg(k,'-f',alt,sizes,lazy,'fr')
        else: ims=s.scimg(k,'',alt,sizes,lazy)+nm+s.scimg(k,'-f','',sizes,lazy,'fr')
        rf=''
        if k=='posad':
            R=.44565; rf=f'<span class="rf" aria-hidden="true" style="-webkit-mask-image:url({s.a("img/posad-r-1400.webp")});mask-image:url({s.a("img/posad-r-1400.webp")});--rh:{R*100:.2f}%;--rb:{(1-q["d"][4]/R)*100:.2f}%;--mrb:{(1-q["m"][4]/R)*100:.2f}%"><div>{nm}</div></span>'
        extra=''
        if first:
            pd,pm=max(0,8.6-v['_d']),max(0,21-v['_m']); extra=f'<div class="tp0" style="--pd:{pd:.1f}vw;--pm:{pm:.1f}vw"></div>'
        st=';'.join(f'--{a}:{b}' for a,b in v.items() if a[0]!='_')+f';--ar:{r1(q["ar"],4)};--c:{q["c"]};--a:{q["a"]};--k:{q["k"]};--t:{"#F3F0EA" if q["dk"] else "#1B1B19"};--ra:{",".join(map(str,rgb(q["a"])))};--rc:{",".join(map(str,rgb(q["c"])))}'
        href=s.h(f'projects/{k}/'); ttl=P['t'][s.l!='ru']; sub=P['s'][s.l!='ru']; mt=P['m'][s.l!='ru']
        if cap is None:
            nn=f'<span class="vh">{P["name"]}. </span>'
            cap=f'<div class="cp"><h2>{nn}'+(f'<a href="{href}">{ttl}</a>' if tag=='a' else ttl)+f'</h2><div><p>{sub}<span>{mt}</span></p>'+(f'<a class="go" href="{href}">{s.t("Смотреть проект","View project")}</a>' if tag=='a' else (f'<p style="margin-top:14px"><span class="sn" style="display:inline-block;opacity:1">{badge}</span></p>' if badge else ''))+'</div></div>'
        pic=f'<a class="pic" href="{href}" tabindex="-1" aria-hidden="true">' if tag=='a' and not first else f'<div class="pic"{" data-first" if first else ""}>'
        return f'<section class="sc{" first" if first else ""}" id="{k}" style="{st}">{extra}{pic}<div class="im">{ims}{rf}</div>{"</a>" if tag=="a" and not first else "</div>"}{cap}</section>\n'
    def gap(s,a,b,sm=False): return f'<div class="gp{" sm" if sm else (" fr2" if abs(lab(a)[0]-lab(b)[0])>.35 else "")}" style="background:{grad(a,b)}"></div>\n'
    def flow(s,ks,start=PAPER,end=PAPER,**kw):
        o='';p=start
        for k in ks: kk,opt=(k if isinstance(k,tuple) else (k,{})); o+=s.gap(p,S[kk]['c'])+s.scene(kk,**opt); p=S[kk]['a']
        return o+(s.gap(p,end) if end else '')
    # ---------- шапка, меню, подвал
    def nav(s): return [(s.t('Проекты','Projects'),s.h('projects/'),'p'),(s.t('Услуги','Services'),s.h('interior/'),'s'),(s.t('Цены','Prices'),s.h('')+'#calc','c'),(s.t('Журнал','Journal'),JOURNAL,'j'),(s.t('Бюро','Studio'),s.h('')+'#team','t')]
    def tel(s): return s.t(('+79997174967','+7 999 717-49-67'),('+37282678454','+372 8267 8454'))
    def other(s): return s.rel()+('en/' if s.l=='ru' else '')+s.path
    def header(s,on='',dark=False):
        n=s.nav(); T,t=s.tel(); ol=s.t('en','ru'); a=''.join(f'<a href="{h}" data-l="{l}"'+(' aria-current="page"' if l==on else '')+f'>{x}</a>' for x,h,l in n); mn=''.join(f'<a href="{h}">{x}</a>' for x,h,l in n[:1]+[(s.t('Дизайн интерьера','Interior design'),s.h('interior/'),''),(s.t('Проект дома','House design'),s.h('house/'),'')]+n[2:])
        return f'''<header class="hd"{' style="--hc:#F3F0EA"' if dark else ''}><a class="lg" href="{s.h('')}" aria-label="{s.t('DGC.Architects, на главную','DGC.Architects, home')}"><span class="mk" aria-hidden="true">{'<i></i>'*9}</span>{WORD}</a><nav class="nv" aria-label="{s.t('Разделы','Sections')}">{a}</nav><a class="ln" href="{s.other()}" hreflang="{ol}" lang="{ol}">{ol.upper()}</a><button class="mb" type="button" aria-expanded="false" aria-controls="mn" aria-label="{s.t('Открыть меню','Open menu')}" data-o="{s.t('Открыть меню','Open menu')}" data-c="{s.t('Закрыть меню','Close menu')}"><i></i><i></i><i></i></button></header>
<div class="mn" id="mn" aria-hidden="true"><i></i><i></i><i></i><div><nav aria-label="{s.t('Меню','Menu')}">{mn}</nav><p><a href="tel:{T}">{t}</a><a href="https://t.me/DGCArchitects">Telegram</a><a href="{s.other()}" hreflang="{ol}" lang="{ol}">{s.t('English','Русский')}</a></p></div></div>
'''
    def footer(s,frm=PAPER):
        T,t=s.tel(); li=lambda L:'<ul>'+''.join(f'<li><a href="{h}">{x}</a></li>' for x,h in L)+'</ul>'
        g=s.gap(frm,PAPER,True) if frm!=PAPER else ''
        return f'''{g}<footer class="ft"><div class="fc w"><p class="ph"><a href="tel:{T}">{t}</a></p>
{li([(s.t('Проекты','Projects'),s.h('projects/')),(s.t('Дизайн интерьера','Interior design'),s.h('interior/')),(s.t('Проект дома','House design'),s.h('house/')),(s.t('Журнал','Journal'),JOURNAL)])}{li([('Telegram','https://t.me/DGCArchitects'),('Instagram','https://www.instagram.com/dgc.architects/'),(s.t('Почта','Email'),'mailto:dgc.architects.official@gmail.com')])}</div>
<div class="fp"><div class="im">{s.scimg('foot','',s.t('Улица посёлка SLAVIC осенью','A street of the SLAVIC settlement in autumn'),'(max-width:860px) 172vw, 100vw',True)}<span class="fw" aria-hidden="true" data-rise>{WORD}</span>{s.scimg('foot','-f','','(max-width:860px) 172vw, 100vw',True,'fr')}</div></div></footer>
<div class="lb" hidden role="dialog" aria-modal="true" aria-label="{s.t('Картинка крупно','Large picture')}"><img alt=""><p></p><button class="x" type="button" aria-label="{s.t('Закрыть','Close')}">×</button><button class="pv0" type="button" aria-label="{s.t('Предыдущая','Previous')}">←</button><button class="nx" type="button" aria-label="{s.t('Следующая','Next')}">→</button></div>
'''
    # ---------- блоки
    def hero(s):
        o='';nm='';f=0
        for i,(k,w,y,p,q) in enumerate(HERO):
            z=S[k]; iw=31/(1-y)*z['ar']; n=z['n']; fs=min(94/wid(n),19); P=X.P[k]; im=f'img/{k}-{"h" if k=="pine" else "sf"}.webp'; ar=1258/901 if k=='pine' else z['ar']
            if i: o+='<i></i>'
            o+=f'<a href="{s.h("projects/"+k+"/")}" data-c="{z["c"]}" data-n="{P["name"]}" data-t="{html.escape(P["t"][s.l!="ru"])}"{" data-d=1" if z["dk"] else ""}{" data-cut" if k=="pine" else ""} aria-label="{P["name"]}. {re.sub("&nbsp;"," ",P["t"][s.l!="ru"])}" style="--iw:{r1(iw,2)};--p:{p};--q:{q}"><img src="{s.a(im)}" width="{round(1000*ar)}" height="1000" alt=""{" fetchpriority=high" if i<2 else ""}></a>'
            nm+=f'<b style="--fs:{r1(fs,2)}vw;--k:{z["k"]}">{n}</b>'
        return f'''<section class="hero" aria-label="{s.t('Первый экран','Intro')}"><div class="st"><div class="hn" aria-hidden="true">{nm}</div><div class="rw">{o}</div></div>
<div class="hb"><p class="now" aria-live="off"></p><h1 class="h1">{s.t('Проектируем дома и&nbsp;интерьеры','We design houses and&nbsp;interiors')}</h1><p class="pr"><a href="#calc">{s.t('<span class="nw">Дома от&nbsp;1&nbsp;000&nbsp;₽ за&nbsp;м²,</span> <span class="nw">интерьеры от&nbsp;3&nbsp;000&nbsp;₽ за&nbsp;м²</span>','<span class="nw">Houses from 1,000&nbsp;₽ per&nbsp;m²,</span> <span class="nw">interiors from 3,000&nbsp;₽ per&nbsp;m²</span>')}</a></p></div></section>
'''
    def rows(s,ks,al=True,h=None):
        o=''
        Y={k:y for k,_,y,_,_ in HERO}; Y.update(luk=.47,block=.42,rec=.4)
        for k in ks:
            if k=='rec': ar,n,kk,hr,t=2000/1543,'REC.','#8C2D3E',JOURNAL,s.t('Реконструкция пятиэтажки, в журнале','Renewal of a five-storey block, in the journal')
            else: z=S[k]; ar,n,kk,hr,t=z['ar'],z['n'],z['k'],s.h(f'projects/{k}/'),X.P[k]['t'][s.l!='ru']
            if k in ('luk','block'): hr=s.h('projects/')+'#'+k
            if kk[1]=='F': kk='#1B1B19'
            o+=f'<a href="{hr}" style="--k:{kk};--o:{r1(min((Y[k]-.07)/ar,1/ar-.487),4)}" aria-label="{n} {re.sub("&nbsp;"," ",t)}"><b>{n}</b><span><img src="{s.a(f"img/{k}-sf.webp")}" width="{round(1000*ar)}" height="1000" alt="" loading="lazy" decoding="async"></span></a>'
        if al: o+=f'<p class="al w" style="padding-top:26px"><a class="go" style="height:auto;border-bottom:1.5px solid;overflow:visible;display:inline-flex" href="{s.h("projects/")}">{s.t("Все проекты","All projects")}</a></p>'
        return f'<nav class="ls" aria-label="{s.t("Другие проекты","Other projects")}">{o}</nav>\n'
    def collage(s,live=False):
        o='<div class="kl"><i class="w1"></i><i class="w2"></i><img class="pi" src="%s" alt="" loading="lazy"><img class="fl" src="%s" alt="" loading="lazy">'%(s.a('kit/oPine.webp'),s.a('kit/oFloor.webp'))
        for i in (4,5,2,3,0,1,8,7,6):
            ru,en,k,x,y,w=X.KIT[i]; o+=f'<img class="{k}" src="{s.a("kit/"+k+".webp")}" alt="{s.t(ru,en) if live else ""}" style="left:{x}%;top:{r1(y/.66,2)}%;width:{w}%" loading="lazy"'+(f' data-i="{i}"' if live else '')+'>'
        return o+'</div>'
    def eq(s): return '<ul class="eq">'+''.join(f'<li><img src="{s.a("kit/"+k+".webp")}" alt="" loading="lazy"><b>{s.t(*n)}</b><small>{s.t(*r)}</small><strong>{s.t(*p)}</strong><a href="{u}" rel="nofollow noopener" target="_blank">{s.t(*m)}</a></li>' for k,n,r,p,m,u in X.EQ)+'</ul>'
    def gets(s,h=True):
        T=s.t; V=[('Планировка','Layout','Расставляем мебель и&nbsp;проверяем проходы.','We place the&nbsp;furniture and check the&nbsp;passages.','ct',s.gimg('plan1',T('План первого этажа с мебелью','Ground floor plan with furniture'))),
        ('Коллаж','Mood board','Мебель, свет, дерево и&nbsp;краска рядом, ещё до&nbsp;покупки.','Furniture, lamps, wood and paint side by side, before you buy anything.','',s.collage()),
        ('Визуализация','Rendering','Комната до&nbsp;начала ремонта.','The&nbsp;room before the&nbsp;works begin.','',s.gimg('scandi1',T('Визуализация гостиной SCANDI','SCANDI living room rendering'))),
        ('Рабочая документация','Working drawings','Размеры, отделка, потолки и&nbsp;свет для&nbsp;строителей.','Dimensions, finishes, ceilings and lighting for the&nbsp;builders.','wh',s.gimg('d4',T('Чертёж: план отделки стен','Drawing: wall finishes plan'))),
        ('Комплектация','Shopping list','Что купить, где и&nbsp;за&nbsp;сколько, со&nbsp;ссылками на&nbsp;магазины.','What to buy, where and for how much, with links to the&nbsp;shops.','eqw',s.eq()+f'<p class="nt">{T(*X.EQN)}</p>'),
        ('Авторский надзор','Site supervision','Приезжаем на&nbsp;стройку и&nbsp;сверяем её с&nbsp;проектом.','We visit the&nbsp;site and check it against the&nbsp;design.','',s.gimg('build',T('Стройка дома POSAD: стены из керамических блоков и стропила','POSAD under construction: ceramic block walls and rafters'))),
        ('Реализация','Finished room','Готовая квартира в&nbsp;Белграде, 54,2&nbsp;м². Это фото.','A&nbsp;finished flat in Belgrade, 54.2&nbsp;m². This is a&nbsp;photo.','pr2',s.gimg('real1',T('Гостиная в Белграде: зелёный диван и полосатый ковёр','Living room in Belgrade: green sofa and striped rug'))+s.gimg('real2',T('Та же квартира: тёмно-красный коридор и медный светильник','The same flat: dark red hallway and a copper lamp')))]
        li=''.join(f'<li><button type="button" aria-pressed="{"true" if i==0 else "false"}"><b>{T(a,b)}</b><span><i>{T(c,d)}</i></span></button><div class="gm{" on" if i==0 else ""}"><div><div class="in {cl}">{hh}</div></div></div></li>' for i,(a,b,c,d,cl,hh) in enumerate(V)); vw=''.join(f'<div class="{cl}{" on" if i==0 else ""}">{hh}</div>' for i,(a,b,c,d,cl,hh) in enumerate(V))
        return f'<section class="sec" aria-labelledby="t-g"><div class="w"><h2 class="h2" id="t-g">{T("Что вы&nbsp;получаете","What you get")}</h2></div><div class="gt"><ul class="gl">{li}</ul><div class="gv" aria-hidden="true">{vw}</div></div></section>\n'
    def calc(s,t='int',m=150,both=True,h=None):
        T=s.t; B=[(0,4),(6,18),(19,26),(28,31),(33,39),(41,43),(45,53),(54,65),(71,78)]; rc=''.join(f'<rect x="{k*80+a}" y="0" width="{b-a}" height="10"/>' for k in range(6) for a,b in B); sv=lambda c:f'<svg viewBox="0 0 478 10" preserveAspectRatio="none" aria-hidden="true" class="{c}">{rc}</svg>'
        J=dict(sep=T('\u00a0',','),pre='',post='\u00a0₽',line=T('{m}\u00a0м² по\u00a0{r}\u00a0₽.','{m}\u00a0m² at\u00a0{r}\u00a0₽.'),int=T('Планировка, коллажи, визуализации и рабочая документация. Авторский надзор считаем отдельно.','Layout, mood boards, renderings and working drawings. Site supervision is priced separately.'),dom=[T(b,d) for a,b,c,d,p in X.ST],st=[T(a,c) for a,b,c,d,p in X.ST],wi=T('дизайн интерьера','interior design'),wd=T('проект дома, состав «{s}»','house design, scope “{s}”'),msg=T('Здравствуйте! Хочу обсудить {w}: {m} м². На сайте вышло от {s}.','Hello! I would like to discuss {w}: {m} m². The site says from {s}.'),sub=T('Проект с сайта','Project from the website'))
        tg=f'<div class="sw" role="group" aria-label="{T("Что проектируем","What we design")}"><button type="button" data-t="int">{T("Интерьер","Interior")}</button><button type="button" data-t="dom">{T("Дом","House")}</button></div>' if both else ''
        stp=f'<div class="stp" role="group" aria-label="{T("Состав проекта дома","House project scope")}">'+''.join(f'<button type="button"><span>{T(a,c)}</span><small>{p if s.l=="ru" else p.replace("&nbsp;",",",1)}&nbsp;₽ {T("за&nbsp;м²","per&nbsp;m²")}</small></button>' for a,b,c,d,p in X.ST)+'</div>' if both or t=='dom' else ''
        return f'''<section class="cl w" id="calc" data-t="{t}" aria-labelledby="t-c"><div class="tp"><h2 class="h2" id="t-c">{h or T('Сколько стоит проект','What a&nbsp;project costs')}</h2>{tg}</div>
<p class="sum" aria-live="polite"><small>{T('от','from')}</small><span></span></p>{stp}
<div class="ru">{sv('a')}<div class="cut" style="position:absolute;inset:0">{sv('b')}</div><input type="range" min="20" max="500" step="5" value="{m}" aria-label="{T('Площадь, м²','Area, m²')}"><u></u></div><div class="sk"><span>20&nbsp;{T('м²','m²')}</span><span>500&nbsp;{T('м²','m²')}</span></div>
<div class="cf"><p></p><div><a class="bt" data-tg href="https://t.me/DGCArchitects">{T('Обсудить в&nbsp;Telegram','Discuss in Telegram')}</a><a class="bt q" data-ml href="mailto:dgc.architects.official@gmail.com">{T('Написать на&nbsp;почту','Send an&nbsp;email')}</a></div></div>
<script type="application/json" id="calc-t">{json.dumps(J,ensure_ascii=False)}</script></section>
'''
    def team(s):
        T=s.t; g=(1.1,1,1.25,.9,1.05); pos=('42% 24%','50% 20%','50% 24%','46% 20%','54% 20%')
        bt=''.join(f'<button type="button" style="--g:{g[i]}" aria-label="{T(a,b)}" aria-pressed="{"true" if i==0 else "false"}" data-q="{html.escape(T("«"+c+"»","“"+d+"”"))}"><img src="{s.a(f"kit/m{i+1}.webp")}" alt="{T(a,b)}" width="1200" height="1500" loading="lazy" decoding="async" style="object-position:{pos[i]}"></button>' for i,(a,b,c,d) in enumerate(X.TEAM))
        nn=''.join(f'<button type="button" aria-pressed="{"true" if i==0 else "false"}">{T(a,b)}</button>' for i,(a,b,c,d) in enumerate(X.TEAM)); q=X.TEAM[0]
        return f'<section class="sec bu" id="team" aria-labelledby="t-t"><div class="tq w"><h2 class="h2" id="t-t">{T("Бюро","Studio")}</h2><blockquote>{T("«"+q[2]+"»","“"+q[3]+"”")}</blockquote></div><div class="tm">{bt}</div><div class="tn">{nn}</div></section>\n'
    def journal(s):
        T=s.t; row=lambda txt,mf,ms,top,c='':f'<span class="mq {c}" aria-hidden="true" style="--mf:{mf};--ms:{ms}s;top:{top}"><span>{txt}</span><span>{txt}</span></span>'
        r1_=T('ВТОРАЯ ЖИЗНЬ ПЯТИЭТАЖКИ ','SECOND LIFE OF A FIVE-STOREY BLOCK ')*2; d1=T('ЧТО ПОМЕЩАЕТСЯ НА 26,6 М² ','WHAT FITS INTO 26.6 M² ')*2
        return f'''<section class="jo" id="journal" aria-labelledby="t-j"><div class="jh w"><h2 class="h2" id="t-j">{T('Журнал','Journal')}</h2><a class="go" href="{JOURNAL}">{T('Все статьи','All articles')}</a></div>
<a class="ja jr" href="{JOURNAL}#rec-vtoraya-zhizn-pyatietazhki" tabindex="-1" aria-hidden="true">{row(r1_,'var(--m1)',70,'0','o rv')}{row('REC. REC. REC. REC. REC. REC. ','var(--m2)',52,'calc(var(--m1)*.98)')}<img class="hs" src="{s.a('img/rec-sf.webp')}" width="1296" height="1000" alt="" loading="lazy" decoding="async"></a>
<div class="jt"><h3 class="h3"><a href="{JOURNAL}#rec-vtoraya-zhizn-pyatietazhki">{T('REC. Вторая жизнь пятиэтажки','REC. A&nbsp;second life for a&nbsp;five-storey block')}</a></h3><a class="go" style="justify-self:start" href="{JOURNAL}#rec-vtoraya-zhizn-pyatietazhki">{T('Читать','Read')}</a></div>
<a class="ja jd jg" href="{JOURNAL}#dolina" tabindex="-1" aria-hidden="true">{row(d1,'var(--m1)',64,'0','o')}{row('DOLINA DOLINA DOLINA DOLINA ','var(--m2)',60,'calc(var(--m1)*.98)','rv')}<img class="hs" src="{s.a('kit/dolina.webp')}" width="1400" height="1108" alt="" loading="lazy" decoding="async"></a>
<div class="jt"><h3 class="h3"><a href="{JOURNAL}#dolina">{T('DOLINA. Что помещается на&nbsp;26,6&nbsp;м²?','DOLINA. What fits into 26.6&nbsp;m²?')}</a></h3><a class="go" style="justify-self:start" href="{JOURNAL}#dolina">{T('Читать','Read')}</a></div></section>
'''
    def gallery(s,k):
        o=''
        for i,(ru,en) in enumerate(X.GCAP[k]):
            n=f'{k}{i+1}'; c=s.t(ru,en); w,h,_,_=GAL[n]; sz=f'(max-width:860px) {min(88,round(112*w/h))}vw, {round(44*w/h)}vw'
            o+=f'<figure><button type="button" data-big="{s.a("gal/"+n+".webp")}" data-cap="{c}" aria-label="{s.t("Открыть крупно","Open large")}: {c}">{s.gimg(n,X.P[k]["name"]+": "+c,i>1,sz)}</button><figcaption>{c}</figcaption></figure>'
        return f'<div class="gy"><div class="gs" tabindex="0" role="region" aria-label="{s.t("Визуализации","Renderings")}">{o}</div><div class="gb"><i></i><button type="button" aria-label="{s.t("Назад","Back")}">←</button><button type="button" aria-label="{s.t("Дальше","Next")}">→</button></div></div>'
    def facts(s,k):
        F=X.FACTS.get(k); 
        return '<dl class="fct w">'+''.join(f'<div><dt>{s.t(a,b)}</dt><dd>{s.t(c,d)}</dd></div>' for a,b,c,d in F)+'</dl>' if F else ''
    def sheets(s,sub):
        o=''.join(f'<button type="button" data-big="{s.a("gal/d"+str(i)+".webp")}" data-cap="{s.t(a,b)}" aria-label="{s.t("Открыть лист","Open sheet")}: {s.t(a,b)}">{s.gimg("d"+str(i),s.t(a,b),True,"(max-width:860px) 88vw, 54vw")}</button>' for i,(a,b) in enumerate(X.DOCS,1))
        return f'<section class="sec" aria-labelledby="t-d"><div class="w"><h2 class="h2" id="t-d">{s.t("Чертежи для&nbsp;строителей","Drawings for the&nbsp;builders")}</h2><p style="max-width:48ch;margin-top:18px">{sub}</p></div><div class="dk" tabindex="0" role="region" aria-label="{s.t("Листы","Sheets")}">{o}</div></section>\n'
    # ---------- страница
    def page(s,path,title,desc,body,on='',dark=False,ld=None,js='',css=''):
        s.path=path; url=BASE+('' if s.l=='ru' else 'en/')+path; ru,en=BASE+path,BASE+'en/'+path
        L=[{"@context":"https://schema.org","@type":"ProfessionalService","name":"DGC.Architects","url":BASE if s.l=='ru' else BASE+'en/',"telephone":s.tel()[0],"email":"dgc.architects.official@gmail.com","sameAs":["https://www.instagram.com/dgc.architects/","https://t.me/DGCArchitects","https://dgcarh.com"]}] if not path else []
        if path:
            c=[(s.t('Главная','Home'),BASE+('' if s.l=='ru' else 'en/'))]+([(s.t('Проекты','Projects'),BASE+('' if s.l=='ru' else 'en/')+'projects/')] if path.startswith('projects/') and path!='projects/' else [])+[(re.sub('&nbsp;',' ',title.split(' | ')[0]),url)]
            L.append({"@context":"https://schema.org","@type":"BreadcrumbList","itemListElement":[{"@type":"ListItem","position":i+1,"name":n,"item":u} for i,(n,u) in enumerate(c)]})
        L+=ld or []
        h=f'''<!doctype html>
<html lang="{s.l}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,viewport-fit=cover">
<title>{title}</title><meta name="description" content="{html.escape(desc)}">{'' if INDEX else '<meta name="robots" content="noindex">'}
<link rel="canonical" href="{url}"><link rel="alternate" hreflang="ru" href="{ru}"><link rel="alternate" hreflang="en" href="{en}"><link rel="alternate" hreflang="x-default" href="{ru}">
<meta property="og:title" content="{title}"><meta property="og:description" content="{html.escape(desc)}"><meta property="og:type" content="website"><meta property="og:url" content="{url}"><meta property="og:image" content="{BASE}img/share.jpg"><meta property="og:locale" content="{s.t('ru_RU','en_US')}"><meta name="theme-color" content="#EFEEEA">
<link rel="icon" href="{s.a('img/icon.svg')}" type="image/svg+xml"><link rel="apple-touch-icon" href="{s.a('img/icon-180.png')}">
<link rel="preload" href="{s.a('fonts/dela-gothic-one-latin-400-normal.woff2')}" as="font" type="font/woff2" crossorigin><link rel="preload" href="{s.a('fonts/ibm-plex-sans-'+s.t('cyrillic','latin')+'-300-normal.woff2')}" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="{s.a('css/fonts.css')}?v={V['f']}"><link rel="stylesheet" href="{s.a('css/site.css')}?v={V['c']}">{css}
<script>if(window.top===window.self&&(window.TelegramWebviewProxy||/Telegram/i.test(navigator.userAgent)))document.documentElement.classList.add('in-tg')</script>
{''.join('<script type="application/ld+json">'+json.dumps(x,ensure_ascii=False)+'</script>' for x in L)}</head><body>
{s.header(on,dark)}{body}<script src="{s.a('js/site.js')}?v={V['j']}" defer></script>{js}
</body></html>
'''
        f=os.path.join(OUT,'' if s.l=='ru' else 'en',path); os.makedirs(f,exist_ok=True); open(os.path.join(f,'index.html'),'w').write(h); PAGES.append(url)
for f,d in (('site.css','css'),('site.js','js'),('plot.js','js'),('interior.js','js')): shutil.copy(os.path.join(HERE,f),os.path.join(OUT,d,f))
PAGES=[]; V=dict(c=ver(OUT+'/css/site.css'),j=ver(OUT+'/js/site.js'),f=ver(OUT+'/css/fonts.css'),p=ver(OUT+'/js/plot.js'),i=ver(OUT+'/js/interior.js'))
import pages
for l in ('ru','en'): pages.build(Site(l),S,X,V,os.path.join(OUT,''))
if INDEX: open(OUT+'/sitemap.xml','w').write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+''.join(f'<url><loc>{u}</loc></url>\n' for u in PAGES)+'</urlset>\n')
print(len(PAGES),'страниц')
