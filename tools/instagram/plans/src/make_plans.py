"""Планы «Где это в доме» из DWG «Листы Мальцево 11.12» (верхние чистые планы этажей)."""
import sys, os, json, math
import numpy as np
from PIL import Image
import matplotlib.pyplot as plt
from matplotlib.patches import Polygon as MPoly, Arc
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import dwg_plan as dp

ACC = (140, 45, 62)
W = 1936
# комнаты и подписи — в пикселях кадра шириной 1936 (поле стены + 300 мм), переводятся в мм чертежа
ROOMS = {
    1: {
        'terrace': ('Терраса', [(82, 238, 430, 955)], (255, 800)),
        'kitchen': ('Кухня', [(468, 187, 770, 600)], (600, 520)),
        'living': ('Гостиная', [(468, 610, 1210, 1007), (800, 1007, 1210, 1110)], (640, 655)),
        'pantry': ('Кладовая', [(782, 84, 993, 307)], (885, 172)),
        'laundry': ('Прачечная', [(782, 318, 993, 600)], (890, 462)),
        'bath': ('Санузел', [(1222, 187, 1546, 420)], (1420, 262)),
        'guest': ('Гостевая', [(1222, 592, 1546, 1007)], (1372, 968)),
        'hall': ('Прихожая', [(1584, 340, 1852, 672), (1005, 432, 1584, 582)], (1700, 468)),
    },
    2: {
        'guest2': ('Гостевая', [(130, 290, 628, 917)], (380, 850)),
        'kids': ('Детская', [(130, 938, 628, 1565)], (380, 1190)),
        'bath2': ('Санузел', [(650, 130, 948, 684)], (800, 330)),
        'stair': ('Лестница', [(968, 130, 1287, 688)], (1128, 210)),
        'hall2': ('Холл', [(650, 705, 1287, 1148)], (960, 900)),
        'study': ('Кабинет', [(650, 1170, 1287, 1725)], (1050, 1530)),
        'mbath': ('Мастер-санузел', [(1308, 290, 1806, 628)], (1560, 450)),
        'wardrobe': ('Гардеробная', [(1308, 650, 1806, 903)], (1555, 860)),
        'master': ('Мастер-спальня', [(1308, 925, 1806, 1565)], (1560, 1515)),
    },
}
FLOOR_NAME = {1: 'Первый этаж', 2: 'Второй этаж'}
HIDE = {2: {'10E82', '10ED0'}}   # двери мастер-блока заменяются двустворчатыми


def door_leaf(ax, H, D, L, t, lw):
    """Створка в открытом положении: прямоугольник t мм от петли H вдоль D длиной L."""
    nx, ny = -D[1], D[0]
    p = [(H[0], H[1]), (H[0] + D[0] * L, H[1] + D[1] * L), (H[0] + D[0] * L + nx * t, H[1] + D[1] * L + ny * t), (H[0] + nx * t, H[1] + ny * t)]
    ax.add_patch(MPoly(p, closed=True, facecolor=dp.INK, edgecolor=dp.INK, linewidth=0.3, zorder=6))


def swing(ax, H, A, B, lw):
    """Дуга открывания с центром H от точки A до точки B (меньшая дуга)."""
    r = math.hypot(A[0] - H[0], A[1] - H[1])
    a1 = math.degrees(math.atan2(A[1] - H[1], A[0] - H[0])); a2 = math.degrees(math.atan2(B[1] - H[1], B[0] - H[0]))
    d = (a2 - a1 + 360) % 360
    t1, t2 = (a1, a2) if d <= 180 else (a2, a1)
    ax.add_patch(Arc(H, 2 * r, 2 * r, theta1=t1, theta2=t2, color=dp.INK, linewidth=lw, zorder=6))


def extras(doc, ents, floor, ax, lw):
    if floor == 2:
        for e in ents:
            if e.dxftype() == 'INSERT' and e.dxf.handle in HIDE[2]:
                arc = [v for v in e.virtual_entities() if v.dxftype() == 'ARC'][0]
                H = arc.ocs().to_wcs(arc.dxf.center); r = arc.dxf.radius
                P1, P2 = arc.start_point, arc.end_point
                # открытая створка — та точка дуги, что дальше от стены: у этих дверей стена горизонтальна
                O, C = (P1, P2) if abs(P1.y - H.y) > abs(P2.y - H.y) else (P2, P1)
                D = ((O.x - H.x) / r, (O.y - H.y) / r)
                M = ((H.x + C.x) / 2, (H.y + C.y) / 2); h = r / 2
                for hinge, sign in ((H, 1), (C, -1)):
                    hx, hy = hinge.x, hinge.y
                    tip = (hx + D[0] * h, hy + D[1] * h)
                    door_leaf(ax, (hx, hy), D if sign > 0 else D, h, 40 if (C.x - H.x) * sign < 0 else -40, lw)
                    swing(ax, (hx, hy), tip, M, lw)
    if floor == 1:
        # входная дверь (Тимофей 21.12): проём А между тамбуром и прихожей, открывается наружу в тамбур,
        # петли — у левого косяка на плане (Тимофей 10:27: «в другую сторону»)
        g = dp.wall_geometry(ents)
        from shapely.geometry import LineString
        x0, y0, x1, y1 = dp.wall_bbox(ents)
        fx = lambda px: x0 + px / W * (x1 - x0)
        Hh = W * (y1 - y0) / (x1 - x0)
        fy = lambda py: y1 - py / Hh * (y1 - y0)
        yb = fy(315)
        seg = LineString([(fx(1560), yb), (fx(1850), yb)]).difference(g)
        parts = sorted([p for p in (seg.geoms if hasattr(seg, 'geoms') else [seg]) if p.length > 400], key=lambda p: p.bounds[0])
        a = parts[0]; xl, xr = a.bounds[0], a.bounds[2]
        # наружная грань — верх простенка у проёма
        col = LineString([(xr + 60, fy(250)), (xr + 60, fy(380))]).intersection(g)
        ytop = col.bounds[3]
        L = xr - xl
        door_leaf(ax, (xl, ytop), (0, 1), L, -40, lw)
        swing(ax, (xl, ytop), (xl, ytop + L), (xr, ytop), lw)
        return (xl, xr, ytop)


def build(dxf, outdir):
    doc, msp = dp.load(dxf)
    os.makedirs(outdir, exist_ok=True)
    made = {}
    for floor in (1, 2):
        ents = dp.prepare(doc, dp.floor_entities(msp, floor))
        ents = [e for e in ents if not (e.dxftype() == 'INSERT' and e.dxf.handle in HIDE.get(floor, set()))] + \
               [e for e in ents if e.dxftype() == 'INSERT' and e.dxf.handle in HIDE.get(floor, set())]
        box = dp.wall_bbox(ents)
        x0, y0, x1, y1 = box
        Hpx = int(round(W * (y1 - y0) / (x1 - x0)))
        # толщины: на слайде мебель ~1 px, архитектура ~1,4 px
        slide_scale = min(968 / W, 600 / Hpx)
        k = 0.5 / slide_scale / 2
        lw_f, lw_a = 0.5 * k * 2, 0.72 * k * 2
        base = os.path.join(outdir, f'_f{floor}.png')
        fig_ax = {}

        def hook(ax):
            fig_ax['ax'] = ax
        dp.render(doc, [e for e in ents if not (e.dxftype() == 'INSERT' and e.dxf.handle in HIDE.get(floor, set()))], base, box,
                  width=W, lw_arch=lw_a, lw_furn=lw_f, post=lambda ax: extras(doc, ents, floor, ax, lw_a * 72 / 25.4))
        plan = Image.open(base).convert('RGBA')
        for key, (name, rects, lab) in ROOMS[floor].items():
            pass
        made[floor] = (plan, box, Hpx)
    return made


def compose(made, floor, keys, out):
    plan, box, Hpx = made[floor]
    hl = np.zeros((plan.height, plan.width, 4), np.uint8)
    for k in keys:
        for (a, b, c, d) in ROOMS[floor][k][1]:
            hl[b:d, a:c] = (*ACC, 41)
    img = Image.fromarray(hl, 'RGBA'); img.alpha_composite(plan)
    img.save(out + '.png')
    labels = [(n, p[0] / plan.width, p[1] / plan.height, k in keys) for k, (n, _, p) in ROOMS[floor].items()]
    json.dump({'labels': labels, 'floor': FLOOR_NAME[floor]}, open(out + '.json', 'w'), ensure_ascii=False)


if __name__ == '__main__':
    dxf, outdir = sys.argv[1], sys.argv[2]
    made = build(dxf, outdir)
    for k in ['terrace', 'kitchen', 'living', 'bath', 'hall']:
        compose(made, 1, [k], f'{outdir}/{k}')
    compose(made, 1, ['pantry', 'laundry'], f'{outdir}/pantry-laundry')
    compose(made, 2, ['study', 'hall2'], f'{outdir}/study-hall2')
    compose(made, 2, ['study'], f'{outdir}/study')
    compose(made, 2, ['master'], f'{outdir}/master')
    compose(made, 2, ['wardrobe'], f'{outdir}/wardrobe')
    compose(made, 2, ['mbath'], f'{outdir}/mbath')
    print(sorted(os.listdir(outdir)))
