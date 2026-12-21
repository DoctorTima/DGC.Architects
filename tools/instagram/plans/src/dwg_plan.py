"""Планы этажей Мальцево для слайдов «Где это в доме» — прямо из DWG «Листы Мальцево 11.12» (верхние чистые планы).
DWG → DXF: LibreDWG (WebAssembly, npm @mlightcad/libredwg-web). Стены, перегородки и колонны — заливка тушью
по контурам штриховок DWG; двери, окна, лестница — тушью; мебель и сантехника — серой линией. Красная раскладка плитки,
светильники и подписи не рисуются. Ничего не перерисовывается вручную, кроме двух правок Тимофея (входная дверь,
двустворчатые двери мастер-блока) — они в EXTRA."""
import sys, math, json
import ezdxf, numpy as np, matplotlib
from ezdxf import path as zpath
from shapely.geometry import Polygon
from shapely.ops import unary_union
from shapely.geometry.polygon import orient
from matplotlib.path import Path as MPath
from matplotlib.patches import PathPatch
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from ezdxf import bbox
from ezdxf.addons.drawing import RenderContext, Frontend
from ezdxf.addons.drawing.matplotlib import MatplotlibBackend
from ezdxf.addons.drawing.config import Configuration, BackgroundPolicy, ColorPolicy, LineweightPolicy

INK = '#1b1b19'
FURN = '#6b6a64'
FLOORS = {1: (82600, 101300), 2: (113400, 125000)}


def load(path):
    doc = ezdxf.readfile(path)
    return doc, doc.modelspace()


def floor_entities(msp, floor):
    x0, x1 = FLOORS[floor]
    out = []
    for e in msp:
        b = bbox.extents([e], fast=True)
        if b.has_data and b.extmin.y > 60000 and x0 < b.center.x < x1:
            out.append(e)
    return out


def is_wall_hatch(e):
    return e.dxftype() == 'HATCH' and (e.dxf.layer == 'Монолит' or (e.dxf.layer == '0' and (e.dxf.pattern_name.startswith('ANSI3') or (e.dxf.solid_fill and e.dxf.get('color', 256) == 251))))


def prepare(doc, ents):
    keep = []
    for e in ents:
        t = e.dxftype()
        if t in ('TEXT', 'MTEXT', 'POINT', 'DIMENSION', 'MULTILEADER'):
            continue
        if e.dxf.get('color', 256) == 1 or e.dxf.layer in ('Lighting', 'Sockets', 'FRIGERIO_ombra'):
            continue
        keep.append(e)
    return keep


def wall_geometry(ents, min_loop=10000):
    """Стены, перегородки, колонны: контуры штриховок DWG (чётно-нечётное правило), без крошечных петель-точек."""
    geoms = []
    for e in ents:
        if not is_wall_hatch(e):
            continue
        g = None
        for p in zpath.from_hatch(e):
            v = [(q.x, q.y) for q in p.flattening(5)]
            if len(v) < 3:
                continue
            poly = Polygon(v).buffer(0)
            if poly.area < min_loop and g is not None and g.buffer(1).contains(poly):
                continue          # крошечная петля внутри стены дала бы белую точку
            g = poly if g is None else g.symmetric_difference(poly)
        if g is not None:
            geoms.append(g)
    # щели меньше 4 см между соседними штриховками закрываем, кромки остаются на месте
    g = unary_union(geoms).buffer(20, join_style=2).buffer(-20, join_style=2)
    # мелкие дырки внутри стен (остатки петель штриховки) заливаем
    from shapely.geometry import Polygon as P, MultiPolygon as MP
    polys = [g] if g.geom_type == 'Polygon' else list(g.geoms)
    fixed = [P(p.exterior, [r for r in p.interiors if P(r).area > 60000]) for p in polys]
    return unary_union(fixed)


def draw_geometry(ax, geom, color):
    polys = [geom] if geom.geom_type == 'Polygon' else list(geom.geoms)
    for pg in polys:
        pg = orient(pg)
        verts, codes = [], []
        for ring in [pg.exterior] + list(pg.interiors):
            c = list(ring.coords)
            verts += c; codes += [MPath.MOVETO] + [MPath.LINETO] * (len(c) - 2) + [MPath.CLOSEPOLY]
        ax.add_patch(PathPatch(MPath(verts, codes), facecolor=color, edgecolor=color, linewidth=0.4, zorder=5))


def wall_bbox(ents, pad=300):
    hs = [e for e in ents if e.dxftype() == 'HATCH']
    b = bbox.extents(hs)
    return b.extmin.x - pad, b.extmin.y - pad, b.extmax.x + pad, b.extmax.y + pad


def render(doc, ents, out_png, box, width=1936, lw_arch=0.32, lw_furn=0.2, post=None):
    x0, y0, x1, y1 = box
    W = width; H = int(round(width * (y1 - y0) / (x1 - x0)))
    dpi = 100
    fig = plt.figure(figsize=(W / dpi, H / dpi), dpi=dpi)
    ax = fig.add_axes([0, 0, 1, 1]); ax.axis('off')
    cfg = Configuration(background_policy=BackgroundPolicy.OFF, color_policy=ColorPolicy.COLOR,
                        lineweight_policy=LineweightPolicy.ABSOLUTE, min_lineweight=0.05)
    fe = Frontend(RenderContext(doc), MatplotlibBackend(ax), config=cfg)

    def override(entity, props):
        t = entity.dxftype()
        if t in ('TEXT', 'MTEXT', 'ATTRIB'):
            props.is_visible = False; return
        c = props.color.lower()
        grey = c not in ('#ffffff', '#000000') and len(c) >= 7
        if t == 'HATCH':
            props.color = INK if (entity.dxf.solid_fill and not grey) or is_wall_hatch(entity) else FURN
            return
        if grey:
            props.color = FURN; props.lineweight = lw_furn
        else:
            props.color = INK; props.lineweight = lw_arch
    fe.push_property_override_function(override)
    fe.draw_entities([e for e in ents if not is_wall_hatch(e)])
    draw_geometry(ax, wall_geometry(ents), INK)
    if post:
        post(ax)
    ax.set_xlim(x0, x1); ax.set_ylim(y0, y1)
    fig.savefig(out_png, dpi=dpi, transparent=True)
    plt.close(fig)
    return W, H


if __name__ == '__main__':
    doc, msp = load(sys.argv[1])
    for fl in (1, 2):
        ents = prepare(doc, floor_entities(msp, fl))
        box = wall_bbox(ents)
        print(fl, box, render(doc, ents, f'test_f{fl}.png', box))
