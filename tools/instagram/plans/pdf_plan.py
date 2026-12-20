import pymupdf, cairocffi as cairo, numpy as np, cv2
from PIL import Image

def key(x): return (round(x.get('width') or 0,2), tuple(round(v,2) for v in (x.get('color') or ())), tuple(round(v,2) for v in (x.get('fill') or ())), x['type'])

def path_items(c, x, ox, oy, s):
    for it in x['items']:
        if it[0]=='l':
            a,b=it[1],it[2]; c.move_to((a.x-ox)*s,(a.y-oy)*s); c.line_to((b.x-ox)*s,(b.y-oy)*s)
        elif it[0]=='re':
            r=it[1]; c.rectangle((r.x0-ox)*s,(r.y0-oy)*s,r.width*s,r.height*s)
        elif it[0]=='c':
            a,b1,b2,e=it[1:5]; c.move_to((a.x-ox)*s,(a.y-oy)*s); c.curve_to((b1.x-ox)*s,(b1.y-oy)*s,(b2.x-ox)*s,(b2.y-oy)*s,(e.x-ox)*s,(e.y-oy)*s)
        elif it[0]=='qu':
            q=it[1]
            c.move_to((q.ul.x-ox)*s,(q.ul.y-oy)*s); c.line_to((q.ur.x-ox)*s,(q.ur.y-oy)*s); c.line_to((q.lr.x-ox)*s,(q.lr.y-oy)*s); c.line_to((q.ll.x-ox)*s,(q.ll.y-oy)*s); c.close_path()

def groups_of(page):
    g={}
    for x in page.get_drawings(): g.setdefault(key(x),[]).append(x)
    return g

def bbox_of(xs):
    r=pymupdf.Rect(xs[0]['rect'])
    for x in xs[1:]: r|=x['rect']
    return r

def wall_mask(page, s=4.0, pad=12):
    g=groups_of(page)
    hatch=g.get((0.72,(0.58,0.58,0.6),(),'s'),[])
    outl=g.get((0.84,(0.0,0.0,0.0),(),'s'),[])
    cols=g.get((1.14,(0.0,0.0,1.0),(),'s'),[])
    r=bbox_of(hatch+outl)
    ox,oy=r.x0-pad,r.y0-pad
    W,H=int((r.width+2*pad)*s),int((r.height+2*pad)*s)
    surf=cairo.ImageSurface(cairo.FORMAT_A8,W,H); c=cairo.Context(surf)
    c.set_line_width(2.6*s); c.set_line_cap(cairo.LINE_CAP_ROUND)
    for x in hatch: path_items(c,x,ox,oy,s)
    c.stroke()
    for x in cols: path_items(c,x,ox,oy,s)
    c.fill()
    m=np.ndarray(shape=(H,surf.get_stride()),dtype=np.uint8,buffer=surf.get_data())[:,:W].copy()
    m=(m>0).astype(np.uint8)*255
    k=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(int(1.4*s)*2+1,)*2)
    m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,k)
    m=cv2.erode(m,cv2.getStructuringElement(cv2.MORPH_RECT,(int(1.1*s),int(1.1*s))))
    return m,(ox,oy,s,W,H),g

def render(page, out_png, seeds=(), s=4.0, furn=True):
    m,(ox,oy,s,W,H),g=wall_mask(page,s)
    # подсветка комнат: заливка от точки (в координатах pdf) по маске стен
    hl=np.zeros((H,W),np.uint8)
    inv=255-m
    for (px,py) in seeds:
        ff=inv.copy(); mask=np.zeros((H+2,W+2),np.uint8)
        cv2.floodFill(ff,mask,(int((px-ox)*s),int((py-oy)*s)),128, flags=4 | (255<<8) | cv2.FLOODFILL_MASK_ONLY)
        hl|=mask[1:-1,1:-1]
    surf=cairo.ImageSurface(cairo.FORMAT_ARGB32,W,H); c=cairo.Context(surf)
    if hl.any():
        rgba=np.zeros((H,W,4),np.uint8); rgba[hl>0]=(62*0+0,0,0,0)
        # заливка акцентом
        a=(hl>0)
        img=np.zeros((H,W,4),np.uint8)
        img[a]=[int(62*.16),int(45*.16),int(140*.16),int(255*.16)]  # BGRA premultiplied for cairo (B,G,R,A)
        hs=cairo.ImageSurface.create_for_data(memoryview(img),cairo.FORMAT_ARGB32,W,H)
        c.set_source_surface(hs,0,0); c.paint()
    if furn:
        c.set_source_rgba(0.42,0.41,0.39,.55); c.set_line_width(0.7*s/2)
        for x in g.get((0.72,(0.0,0.0,0.0),(),'s'),[])+g.get((0.72,(0.86,0.86,0.86),(),'s'),[]): path_items(c,x,ox,oy,s)
        c.stroke()
    # окна и контуры стен
    c.set_source_rgb(27/255,27/255,25/255); c.set_line_width(0.55*s/2)
    for x in g.get((0.84,(0.0,0.0,0.0),(),'s'),[]): path_items(c,x,ox,oy,s)
    c.stroke()
    # заливка стен
    cnts,_=cv2.findContours(m,cv2.RETR_CCOMP,cv2.CHAIN_APPROX_SIMPLE)
    for cn in cnts:
        cn=cv2.approxPolyDP(cn,0.6,True)
        pts=cn[:,0,:]
        c.move_to(*pts[0])
        for p in pts[1:]: c.line_to(*p)
        c.close_path()
    c.set_fill_rule(cairo.FILL_RULE_EVEN_ODD); c.fill()
    surf.write_to_png(out_png)
    return (ox,oy,s,W,H)

def raster(xs, ox, oy, s, W, H, lw, fill=False):
    surf=cairo.ImageSurface(cairo.FORMAT_A8,W,H); c=cairo.Context(surf)
    c.set_line_width(lw); c.set_antialias(cairo.ANTIALIAS_NONE)
    for x in xs: path_items(c,x,ox,oy,s)
    (c.fill if fill else c.stroke)()
    m=np.ndarray(shape=(H,surf.get_stride()),dtype=np.uint8,buffer=surf.get_data())[:,:W].copy()
    return (m>0).astype(np.uint8)

def wall_mask2(page, s=4.0, pad=12):
    g=groups_of(page)
    hatch=g.get((0.72,(0.58,0.58,0.6),(),'s'),[])
    outl=g.get((0.84,(0.0,0.0,0.0),(),'s'),[])
    cols=g.get((1.14,(0.0,0.0,1.0),(),'s'),[])
    r=bbox_of(hatch+outl)
    ox,oy=r.x0-pad,r.y0-pad
    W,H=int((r.width+2*pad)*s),int((r.height+2*pad)*s)
    ol=raster(outl,ox,oy,s,W,H,1.0)
    ol=cv2.dilate(ol,np.ones((2,2),np.uint8))
    ht=raster(hatch,ox,oy,s,W,H,1.0)
    n,lab,st,_=cv2.connectedComponentsWithStats(1-ol,connectivity=4)
    hcount=np.bincount(lab.ravel(),weights=ht.ravel(),minlength=n)
    walls=np.zeros((H,W),np.uint8)
    for i in range(1,n):
        area=st[i,cv2.CC_STAT_AREA]
        if area<20: continue
        w,h=st[i,cv2.CC_STAT_WIDTH],st[i,cv2.CC_STAT_HEIGHT]
        frac=hcount[i]/area
        comp=(lab==i).astype(np.uint8) if (frac>0.04 or min(w,h)<5*s) else None
        if comp is None: continue
        # толщина: площадь / полупериметр контура
        cn,_=cv2.findContours(comp,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_SIMPLE)
        per=sum(cv2.arcLength(x,True) for x in cn)
        thick=area/(per/2+1e-6)/s   # в пунктах
        if frac>0.04 and area< W*H*0.2:
            walls|=comp
        elif thick<4.2 and max(w,h)>8*s:   # перегородка между двойными линиями
            walls|=comp
    cm=raster(cols,ox,oy,s,W,H,1.0,fill=True)
    walls|=cm
    # захватить линии контура вокруг стен
    walls=cv2.morphologyEx(walls,cv2.MORPH_CLOSE,np.ones((5,5),np.uint8))
    return walls*255,(ox,oy,s,W,H),g
