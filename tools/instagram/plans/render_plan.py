import ezdxf, sys, math
from shapely.geometry import LineString, Polygon
from shapely.ops import polygonize, unary_union
import cairocffi as cairo

def segs_of(msp, layer):
    out=[]
    for e in msp.query(f'*[layer=="{layer}"]'):
        t=e.dxftype()
        if t=='LINE':
            out.append(((e.dxf.start.x,e.dxf.start.y),(e.dxf.end.x,e.dxf.end.y)))
        elif t=='LWPOLYLINE':
            pts=[(p[0],p[1]) for p in e.get_points()]
            if e.closed: pts.append(pts[0])
            out+= list(zip(pts[:-1],pts[1:]))
    return out

def hatch_polys(msp, layer):
    polys=[]
    for h in msp.query(f'HATCH[layer=="{layer}"]'):
        for path in h.paths:
            try:
                verts=[(v[0],v[1]) for v in path.vertices]
            except AttributeError:
                verts=[]
                for ed in path.edges:
                    verts.append((ed.start[0],ed.start[1]))
            if len(verts)>=3: polys.append(Polygon(verts).buffer(0))
    return polys

def build(dxf):
    doc=ezdxf.readfile(dxf); msp=doc.modelspace()
    wall_segs=segs_of(msp,'А_Стены')+segs_of(msp,'А_Колонны_шахты')
    lines=unary_union([LineString(s) for s in wall_segs if s[0]!=s[1]])
    faces=list(polygonize(lines))
    walls=[]; rooms=[]
    for f in faces:
        if f.area<=0: continue
        thick=f.area/(f.length/2)
        (walls if thick<450 else rooms).append(f)
    parts=hatch_polys(msp,'А_Перегородки')
    furn=segs_of(msp,'А_Мебель')
    texts=[(e.dxf.text,(e.dxf.insert.x,e.dxf.insert.y)) for e in msp.query('TEXT[layer=="А_Помещения"]')]
    return walls, rooms, parts, furn, texts, wall_segs

def render(dxf, out, highlight=None, W=1936, pad=40, show_furn=True, label_font='IBM Plex Mono'):
    walls, rooms, parts, furn, texts, ws = build(dxf)
    allg=unary_union(walls+parts)
    minx,miny,maxx,maxy=allg.bounds
    s=(W-2*pad)/(maxx-minx)
    H=int((maxy-miny)*s+2*pad)
    surf=cairo.ImageSurface(cairo.FORMAT_ARGB32,W,H); c=cairo.Context(surf)
    X=lambda x:(x-minx)*s+pad; Y=lambda y:(maxy-y)*s+pad
    def poly(g):
        if g.geom_type=='MultiPolygon':
            for gg in g.geoms: poly(gg)
            return
        for ring in [g.exterior]+list(g.interiors):
            pts=list(ring.coords)
            c.move_to(X(pts[0][0]),Y(pts[0][1]))
            for x,y in pts[1:]: c.line_to(X(x),Y(y))
            c.close_path()
    # подсветка комнаты
    from shapely.geometry import Point
    hl=None
    if highlight:
        for txt,(tx,ty) in texts:
            if txt.strip().lower()==highlight.lower():
                for r in rooms:
                    if r.contains(Point(tx,ty)): hl=r
    if hl is not None:
        c.set_source_rgba(140/255,45/255,62/255,.16); poly(hl); c.fill()
    # мебель
    if show_furn:
        c.set_source_rgba(0.42,0.41,0.39,.55); c.set_line_width(max(1.0,W/1936*1.1))
        for (a,b) in furn:
            c.move_to(X(a[0]),Y(a[1])); c.line_to(X(b[0]),Y(b[1]))
        c.stroke()
    # стены и перегородки — заливка
    c.set_source_rgb(27/255,27/255,25/255)
    for g in walls: poly(g)
    c.set_fill_rule(cairo.FILL_RULE_WINDING); c.fill()
    for g in parts: poly(g)
    c.fill()
    # контур стен тонкой линией
    c.set_line_width(max(1.0,W/1936*1.4))
    for (a,b) in ws:
        c.move_to(X(a[0]),Y(a[1])); c.line_to(X(b[0]),Y(b[1]))
    c.stroke()
    surf.write_to_png(out)
    labels=[]
    for txt,(tx,ty) in texts:
        labels.append((txt, X(tx)/W, Y(ty)/H))
    return W,H,labels
