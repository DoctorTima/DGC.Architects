# Планы CUBE. в графике листов SLAVIC и PINEHOUSE: геометрия из cubegeo.py (модель 2023 года + визуализации 26.12.2026). python3 cubeplan.py
import base64,io,json,math
from PIL import Image
from playwright.sync_api import sync_playwright
import pineplan as P, cubegeo as C
from pineplan import r,l,p,c,g,e,A,num,chair,office,arm,wc,sink,INK,HL,WOOD,WL,PAVE,ROOF,LB,PAPER
U=60; X=lambda x:(x+10.3)*U; Y=lambda y:(11.35-y)*U; W,H=int(20.6*U),int(21.5*U); RUG='#e8dfcf'; LT='#a59d90'
def R(x0,y0,x1,y1,f='none',s=HL,w=.9,rx=0,x=''): r(X(min(x0,x1)),Y(max(y0,y1)),X(max(x0,x1)),Y(min(y0,y1)),f,s,w,rx,x)
def L(x0,y0,x1,y1,s=HL,w=.9,d=''): l(round(X(x0),1),round(Y(y0),1),round(X(x1),1),round(Y(y1),1),s,w,d)
def poly(q,f='none',s=HL,w=.9): p('M'+'L'.join(f'{X(x):.1f} {Y(y):.1f}' for x,y in q)+'Z',f,s,w)
def door(hx,hy,a0,a1,B): P.door(X(hx),Y(hy),a0,a1,B*U)
def plant(x,y,q):
    g(X(x),Y(y)); q*=U; d=''
    for i in range(11):
        a=i*2*math.pi/11+.3; k=q*(1 if i%2 else .74); b=.30; d+=f'M0 0Q{math.cos(a-b)*k*.62:.1f} {math.sin(a-b)*k*.62:.1f} {math.cos(a)*k:.1f} {math.sin(a)*k:.1f}Q{math.cos(a+b)*k*.62:.1f} {math.sin(a+b)*k*.62:.1f} 0 0'
    p(d,PAPER,HL,.8); e()
def item(t,*v):
    if t=='rack':
        x,y0,y1=v; L(x,y0,x,y1,INK,1.3); d=''; n=int((y1-y0)/.085)
        for i in range(n):
            y=y0+.08+(y1-y0-.16)*(i+.5)/n; k=(.02,-.015,.01,-.025,.015,0)[i%6]; b=.24 if i%3 else .2
            if i%13 in(5,6): continue
            d+=f'M{X(x-b):.1f} {Y(y-k):.1f}L{X(x+b):.1f} {Y(y+k):.1f}'
        p(d,s=INK,w=.9)
    elif t=='pouf': x,y,a,w,d=v; R(x-w/2,y-d/2,x+w/2,y+d/2,PAPER,rx=5 if w>.7 else 3)
    elif t=='sofa':
        x,y,a,w,d=v; g(X(x),Y(y),a); w*=U; d*=U; r(-w/2,-d/2,w/2,d/2,PAPER,rx=9); r(-w/2+5,-d/2+5,w/2-5,-d/2+5+d*.24,rx=6); e()
    elif t=='part':  # кабины: перегородки
        x0,y0,x1,y1=v; n=3
        for i in range(n+1): x=x0+(x1-x0)*i/n; L(x,y0,x,y1,INK,2.6)
        b=(x1-x0)/n; y=y0 if y0>y1 and t else y0
        yy=y0 if abs(y0-7.7)<.01 or abs(y0-4.8)<.01 else y1
        for i in range(n): L(x0+b*i,yy,x0+b*i+.15,yy,INK,2.6); L(x0+b*i+.87,yy,x0+b*(i+1),yy,INK,2.6)
    elif t=='partv': x,y0,y1,(a,b)=v; L(x,y0,x,a,INK,2.6); L(x,b,x,y1,INK,2.6)
    elif t=='wc': x,y,a=v; wc(X(x),Y(y),-90 if a==0 else 90)
    elif t=='sinks':
        x0,y0,x1,y1=v; R(x0,y0,x1,y1,PAPER); n=2; top=y1>7.5
        for i in range(n): x=x0+(x1-x0)*(i+.5)/n; g(X(x),Y((y0+y1)/2),0 if (top or y0<6) else 180); r(-19,-9,19,12,PAPER,rx=5); c(0,1,1.5); l(0,-14,0,-5,w=1.6); e()
    elif t=='shelf': x0,y0,x1,y1,n=v; P.shelf(X(x0),Y(y1),X(x1),Y(y0),n)
    elif t=='counter': x0,y0,x1,y1,h=v; R(x0,y0,x1,y1,PAPER)
    elif t=='table': x0,y0,x1,y1,h=v; R(x0,y0,x1,y1,PAPER)
    elif t=='round': x,y,q=v; c(X(x),Y(y),q*U,PAPER)
    elif t=='lowtable': x,y,a,w,d=v; g(X(x),Y(y),a); r(-w*U/2,-d*U/2,w*U/2,d*U/2,PAPER); e()
    elif t=='rug': R(*v,RUG,WL,.8)
    elif t=='stool': x,y,a=v; g(X(x),Y(y),a); c(0,0,11,PAPER); p('M-10 -8Q0 -17 10 -8',w=1.5); e()
    elif t=='chair': x,y,a=v; chair(X(x),Y(y),a)
    elif t=='office': x,y,a=v; office(X(x),Y(y),a)
    elif t=='screenlet': x,y=v; l(X(x)-15,Y(y),X(x)+15,Y(y),HL,1.6)
    elif t=='wire': x,y,a=v; g(X(x),Y(y),a); r(-17,-15,17,16,PAPER,rx=9); p('M-17 -4Q-15 -19 0 -19Q15 -19 17 -4',w=1.5); e()
    elif t=='arm': x,y,a=v; arm(X(x),Y(y),a,44,42)
    elif t=='bean': x,y,a=v; g(X(x),Y(y),a); p('M0 -26Q26 -25 24 1Q23 26 0 25Q-24 26 -24 1Q-25 -25 0 -26Z',PAPER); p('M-13 -4Q-9 10 3 9Q14 8 14 -3'); e()
    elif t=='plant': plant(*v)
    elif t=='screen': x0,x1,y=v; L(x0,y,x1,y,INK,2.6)
    elif t=='easel': x,y,a=v; g(X(x),Y(y),a+180); l(-17,0,17,0,INK,2.2); p('M-13 1L0 19L13 1M0 -7V19'); e()
    elif t=='amph':
        for x0,y0,x1,y1 in AM: R(x0,y0,x1,y1,PAPER,HL,.9)
        for x0,y0,x1,y1 in AP: R(x0,y0,x1,y1,RUG,HL,.9,4)
AM=[(-6.5,.14,-3.72,1.28),(-8.7,.14,-6.5,1.94),(-6.5,1.28,-3.72,2.92),(-8.7,1.94,-6.5,3.63),(-6.5,2.92,-3.72,5.2),(-8.7,3.63,-6.5,5.2),(-8.7,5.2,-6.5,5.86),(-6.5,5.2,-3.72,5.86)]
AP=[(-5.83,1.33,-3.85,1.72),(-8.6,.2,-6.62,.6),(-5.83,2.97,-3.85,3.45),(-8.6,2.0,-6.62,2.4),(-8.6,3.68,-6.62,4.08),(-8.6,5.27,-6.57,5.79),(-6.43,5.27,-3.82,5.79)]
T=.2875
def spiral(f):  # главная лестница: четыре марша вокруг колонны
    full=f>1; run=[]
    R(-2.36,-4.3,2.36,.42,PAPER,'none') if full else None
    N_=[(.865-i*T,-1.08,.42) for i in range(7)]                      # северный марш, вверх на запад
    for x,a,b in N_: L(x,a,x,b)
    L(.865,-1.08,-.86,-1.08); L(-2.36,-1.08,-.86,-1.08)
    w=7 if full else 4
    for i in range(w): y=-1.13-i*T; L(-2.36,y,-.86,y)
    L(-.86,-1.08,-.86,-2.86 if full else -2.1)
    if full:
        for i in range(7): x=-.86+i*T; L(x,-4.3,x,-2.86); y=-2.86+i*T; L(.865,y,2.36,y)
        L(-.86,-2.86,.865,-2.86); L(.865,-2.86,.865,-1.13)
    else:
        for q in ((-.86,-2.35,-.86,-2.86),(-.86,-2.86,.865,-2.86),(.865,-2.86,.865,-1.13),(-2.36,-2.86,-.86,-2.86),(.865,-2.86,2.36,-2.86),(.865,-1.13,2.36,-1.13),(-.86,-2.86,-.86,-4.3),(.865,-2.86,.865,-4.3)): L(*q,HL,.8,'7 5')
    if f<4: yb=-1.95; p(f'M{X(-2.5)} {Y(yb-.18)}L{X(-1.75)} {Y(yb-.03)}L{X(-1.68)} {Y(yb+.12)}L{X(-1.55)} {Y(yb-.2)}L{X(-1.48)} {Y(yb-.05)}L{X(-.74)} {Y(yb+.1)}',PAPER if 0 else 'none',HL,1)
    def arr(q,a): p('M'+'L'.join(f'{X(x):.1f} {Y(y):.1f}' for x,y in q),w=.9); x,y=q[-1]; g(X(x),Y(y),a); p('M-5 7L0 0L5 7',w=.9); e()
    if f<4: c(X(.78),Y(-.33),2.6,INK); arr([(.78,-.33),(-1.61,-.33),(-1.61,-1.62)],180)
    if full: q=[(-1.61,-2.25 if f<4 else -.33),(-1.61,-3.58),(1.61,-3.58),(1.61,-.6)]; c(X(-1.61),Y(q[0][1]),2.6,INK); arr(q,0)
def back(f):  # вторая лестница: два марша, площадка на полпути
    m=f<4; yb=5.55
    for i in range(13):
        y=3.24+i*T
        if f>1 or y<yb-.1: L(0,y,1.5,y)
        if f>1: L(-1.5,y,0,y)
    L(0,3.24,0,6.69 if f>1 else yb-.05)
    if f==1:
        for q in ((0,yb+.1,0,6.69),(-1.5,6.69,1.5,6.69),(-1.5,3.24,0,3.24)): L(*q,HL,.8,'7 5')
    if m: p(f'M{X(-.06)} {Y(yb-.16)}L{X(.62)} {Y(yb-.03)}L{X(.69)} {Y(yb+.12)}L{X(.82)} {Y(yb-.2)}L{X(.89)} {Y(yb-.05)}L{X(1.58)} {Y(yb+.1)}',w=1)
    def arr(q,a): p('M'+'L'.join(f'{X(x):.1f} {Y(y):.1f}' for x,y in q),w=.9); x,y=q[-1]; g(X(x),Y(y),a); p('M-5 7L0 0L5 7',w=.9); e()
    if m: c(X(.75),Y(3.3),2.6,INK); arr([(.75,3.3),(.75,5.25)],0)
    if f>1: y0=5.85 if m else 3.3; c(X(.75),Y(y0),2.6,INK); arr([(.75,y0),(.75,7.5),(-.75,7.5),(-.75,3.35)],180)
def floor(f,T_):
    # каркас снаружи
    F=9.84; h=.12
    if f==1:
        for k in(F+h,F-h): R(-k,-k,k,k,s=HL,w=.8,x='stroke-dasharray="9 6"')
        R(-9.6,-.9,-9,2.85,PAVE,HL,.8); L(-9.3,-.9,-9.3,2.85,HL,.7)
    else:
        for s in(-1,1):
            for k in(F+h,F-h):
                L(s*k,-k,s*k,k,LT,.8); 
                if s>0 and f==2: L(-k,k,-1.8,k,LT,.8); L(1.8,k,k,k,LT,.8)
                else: L(-k,s*k,k,s*k,LT,.8)
        br={2:[(-1,2.87),(-1,-1.85),(-1,-7.85),(1,2.87),(1,-1.85)],3:[(-1,8.1),(-1,-1.85),(-1,-7.85),(1,2.87),(1,-1.85),(1,-7.85)],4:[(-1,8.1),(-1,2.87),(-1,-1.85),(-1,-7.85),(1,2.87),(1,-1.85),(1,-7.85)]}[f]
        for s,y in br: x1=8.25 if y<-1 else 9; L(s*F,y+.1,s*x1,y+.1,LT,.8); L(s*F,y-.1,s*x1,y-.1,LT,.8)
        for x in((0,8) if f==2 else (-8,0,8)): L(x-.1,-F,x-.1,-8.1,LT,.8); L(x+.1,-F,x+.1,-8.1,LT,.8)
        for i,a in enumerate(C.POST):
            for q in((a,F),(a,-F),(F,a),(-F,a)):
                if f==2 and q[1]==F and abs(a)<1.5: continue
                R(q[0]-h,q[1]-h,q[0]+h,q[1]+h,PAPER,INK,1)
    # плита и второй свет
    if f>1:
        R(-9,-9,9,9,ROOF,'none'); poly(C.SLAB[f],PAPER,HL,.8)
        for y in(-1.85,-7.85):
            pass
    if f==2:  # переход к соседнему корпусу
        for s in(-1,1): L(s*1.66,8.9,s*1.66,11.0,INK,1.1); L(s*1.56,8.9,s*1.56,11.0,INK,1.1)
        p(f'M{X(-2.1)} {Y(11.0)}H{X(-.25)}L{X(-.1)} {Y(11.24)}L{X(.1)} {Y(10.76)}L{X(.25)} {Y(11.0)}H{X(2.1)}',w=1)
        L(-1.5,8.72,1.5,8.72,w=.7); L(-1.5,9,1.5,9,w=.7)
    if f==4:
        for a,b in((2.62,2.92),): L(-8.72,a,-3.7,a,HL,.7); L(-8.72,b,-3.7,b,HL,.7)
        L(-8.15,-7.85,-8.15,5.4,HL,.7); L(-7.85,-7.85,-7.85,5.4,HL,.7)
    for q in [i for i in C.items(f) if i[0]=='rug']: item(*q)
    spiral(f); back(f)
    for q in C.items(f):
        if q[0]!='rug': item(*q)
    # ограждения, стекло, стены, колонны, двери
    for x0,y0,x1,y1 in C.rails(f):
        k=.035; a=(k,0) if x0==x1 else (0,k); L(x0-a[0],y0-a[1],x1-a[0],y1-a[1],HL,.8); L(x0+a[0],y0+a[1],x1+a[0],y1+a[1],HL,.8)
    for x0,y0,x1,y1 in C.glass(f):
        out=(x0==x1 and abs(x0)==9 and y0<-3) or (y0==y1==-9); k=.07 if out else .04; a,b=(k,0) if x0==x1 else (0,k)
        R(x0-a,y0-b,x1+a,y1+b,PAPER,INK,1 if out else .9)
        if out: L(x0,y0,x1,y1,INK,.7)
        if out:
            for t in range(-9,10,2):
                if x0==x1 and t<=-1 and t>-9: R(x0-.09,t-.05,x0+.09,t+.05,PAPER,INK,1)
                if y0==y1 and abs(t)<9: R(t-.05,y0-.09,t+.05,y0+.09,PAPER,INK,1)
    for q in C.walls(f): R(*q,INK,INK,.2)
    for x,y in C.COL: R(x-.27,y-.27,x+.27,y+.27,INK,INK,.2)
    for q in C.doors(f): door(*q)
    if f==2: pass
    for x,y,ru,en in C.LAB[f]: P.lab(X(x),Y(y)+8,T_(ru,en))
    for x,y,n in C.NUM[f]: num(X(x),Y(y),n)
if __name__=='__main__':
    ff=''.join(f'@font-face{{font-family:Px;src:url(data:font/ttf;base64,{base64.b64encode(open(P.FD+f"plex-{n}-400.ttf","rb").read()).decode()});unicode-range:{u}}}' for n,u in (('cyrillic','U+400-4FF'),('latin','U+0-3FF,U+2000-20FF')))
    K=1.45; J=json.load(open(P.HERE+'gal.json'))
    with sync_playwright() as q:
        b=q.chromium.launch(); pg=b.new_page(device_scale_factor=K*1.5)
        for i in(1,2,3,4):
            for G in('ru','en'):
                P.o.clear(); floor(i,lambda a,z:a if G=='ru' else z); pg.set_viewport_size(dict(width=W,height=H)); pg.set_content(f'<style>{ff}body{{margin:0;background:{PAPER}}}svg{{display:block;font-family:Px}}</style><svg width="{W}" height="{H}" viewBox="0 0 {W} {H}">{"".join(P.o)}</svg>'); pg.evaluate('document.fonts.ready'); pg.wait_for_timeout(250)
                m=Image.open(io.BytesIO(pg.screenshot())).convert('RGB'); m=m.resize((round(W*K),round(H*K)),Image.LANCZOS); n=f'pl_cube_{i}_{G}'; m.save(f'/home/claude/site/cube/{n}.png'); s=m.resize((1000,round(1000*H/W)),Image.LANCZOS)
                m.save(P.G+n+'.webp',quality=90,method=6); s.save(P.G+n+'_s.webp',quality=90,method=6); J[n]=[*m.size,*s.size]
        b.close()
    json.dump(J,open(P.HERE+'gal.json','w')); print('планы готовы')
