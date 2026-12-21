"""Чистый план этажа из листов «Электрика Мальцево предварительно 01.12» (растр docviewer 4764 px).
Берём только то, что есть и на листе светильников, и на листе розеток (архитектура и мебель),
размеры, подписи и электрику отбрасываем. Стены — по штриховке внутри чёрного контура."""
import numpy as np, cv2, json, sys
import os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from el_align import cls

INK = np.array([27, 27, 25], np.float32) / 255
FURN = np.array([107, 105, 99], np.float32) / 255
ACC = np.array([140, 45, 62], np.float32) / 255


ZONE = 61
OLK = 11
COVT = 0.5
DBG = {}
LEAK = []


def layers(light, npz, drop_boxes=()):
    d = np.load(npz)
    black, grey, part, blue = d['black'], d['grey'], d['part'], d['blue']
    bblack = d['bblack'] if 'bblack' in d.files else np.zeros_like(black)
    im, a_black, a_grey = cls(light)
    H, W = black.shape
    b, g, r = [im[..., i].astype(np.int16) for i in range(3)]
    mx = np.maximum(np.maximum(r, g), b); mn = np.minimum(np.minimum(r, g), b)
    colored = ((mx - mn) > 45).astype(np.uint8)
    # колонны: сплошной синий
    cols0 = cv2.morphologyEx(cv2.morphologyEx(blue, cv2.MORPH_CLOSE, np.ones((7, 7), np.uint8)), cv2.MORPH_OPEN, np.ones((15, 15), np.uint8))
    # стены: штриховка (45° в обе стороны), найденная по длинным диагоналям и залитая
    thin = a_grey & (1 - cv2.morphologyEx(a_grey, cv2.MORPH_OPEN, np.ones((4, 4), np.uint8)))  # штриховка тонкая, контур ванны толстый
    def dg(L):
        e = np.eye(L, dtype=np.uint8)
        return cv2.morphologyEx(thin, cv2.MORPH_OPEN, e) | cv2.morphologyEx(thin, cv2.MORPH_OPEN, np.fliplr(e).copy())
    d25, d9 = dg(25), dg(9)
    den = cv2.boxFilter(d25.astype(np.float32), -1, (25, 25))
    seed = cv2.morphologyEx((den > 0.08).astype(np.uint8), cv2.MORPH_OPEN, np.ones((9, 9), np.uint8))
    zone = cv2.dilate(seed, np.ones((ZONE, ZONE), np.uint8))
    walls = cv2.morphologyEx(d9 & zone, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_RECT, (15, 15)))
    walls = cv2.morphologyEx(walls, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
    # кромки — по чёрному контуру: берём области между линиями, которые штриховка покрывает больше чем наполовину
    ol = cv2.dilate(black | a_black | bblack, np.ones((OLK, OLK), np.uint8))  # контур с листа светильников: на листе розеток его рвут розетки
    n, lab, st, _ = cv2.connectedComponentsWithStats((1 - ol).astype(np.uint8), connectivity=4)
    cov = np.bincount(lab.ravel(), weights=walls.ravel().astype(np.float64), minlength=n)
    exact = np.zeros_like(walls)
    LEAK.clear()
    sel = np.zeros(n, np.uint8)
    for i in range(1, n):
        ar = st[i, cv2.CC_STAT_AREA]
        if ar > 50 and ar < H * W * 0.05 and cov[i] / ar > COVT:
            sel[i] = 1
        elif cov[i] > 5000:
            LEAK.append(i)          # стена слилась с комнатой через разрыв контура — берём только штриховку
            sel[i] = 2
    DBG.update(lab=lab, st=st, cov=cov)
    leak = ((sel[lab] == 2) & (walls > 0)).astype(np.uint8)
    leak = cv2.morphologyEx(leak, cv2.MORPH_CLOSE, np.ones((41, 1), np.uint8)) | cv2.morphologyEx(leak, cv2.MORPH_CLOSE, np.ones((1, 41), np.uint8))
    exact = (sel[lab] == 1).astype(np.uint8) | leak
    exact = cv2.dilate(exact, np.ones((OLK, OLK), np.uint8)) & (1 - cv2.dilate(black | a_black | bblack, np.ones((1, 1), np.uint8)) | exact)
    walls = cv2.morphologyEx(exact, cv2.MORPH_CLOSE, np.ones((7, 7), np.uint8))
    # контур стены вливаем в заливку, чтобы между ними не оставалось светлой щели с точками
    walls |= black & cv2.dilate(walls, np.ones((9, 9), np.uint8))
    walls = cv2.morphologyEx(walls, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
    walls = cv2.morphologyEx(cv2.morphologyEx(walls, cv2.MORPH_OPEN, np.ones((9, 9), np.uint8)), cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))  # без зазубрин
    walls |= cv2.morphologyEx(part, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
    # колонны (синие квадраты со штриховкой) — только у стен, легенда листа не попадает
    near = cv2.dilate(walls, np.ones((41, 41), np.uint8))
    n, lab, st, _ = cv2.connectedComponentsWithStats(cols0, connectivity=8)
    cols = np.zeros_like(walls)
    for i in range(1, n):
        x, y, w_, h_, ar = st[i]
        if 300 < ar < 12000 and 0.6 < w_ / h_ < 1.7 and near[lab == i].any():
            cols[lab == i] = 1
    walls |= cv2.dilate(cols, np.ones((5, 5), np.uint8))
    walls = cv2.morphologyEx(walls, cv2.MORPH_CLOSE, np.ones((11, 11), np.uint8))
    # ровные кромки: контуры упрощаем и заливаем заново
    cn, hier = cv2.findContours(walls, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_SIMPLE)
    w2 = np.zeros_like(walls)
    for i, c in enumerate(cn):
        if cv2.contourArea(c) < 200:
            continue
        c = cv2.approxPolyDP(c, 3.0, True)
        cv2.drawContours(w2, [c], -1, 0 if hier[0][i][3] >= 0 else 1, -1)
    walls = w2
    wz = cv2.dilate(walls, np.ones((5, 5), np.uint8))
    # мебель: серое, общее для двух листов, не в стенах, не у снятых подписей и электрики
    removed = a_black & (1 - cv2.dilate(black, np.ones((3, 3), np.uint8)))
    light = (mx >= 185).astype(np.uint8)  # светлая кайма сглаживания, ядро линий мебели ~150
    halo = (cv2.dilate(removed, np.ones((7, 7), np.uint8)) & light) | cv2.dilate(colored, np.ones((3, 3), np.uint8))
    furn = grey & (1 - wz) & (1 - halo) & (1 - (cv2.dilate(black, np.ones((3, 3), np.uint8)) & light))
    n, lab, st, _ = cv2.connectedComponentsWithStats(furn, connectivity=8)
    keep = np.zeros(n, np.uint8); keep[1:] = (st[1:, cv2.CC_STAT_AREA] >= 30)
    furn = keep[lab]
    n, lab, st, _ = cv2.connectedComponentsWithStats(walls, connectivity=8)
    keep = np.zeros(n, np.uint8); keep[1:] = st[1:, cv2.CC_STAT_AREA] >= 1500   # мелкие чёрные пятна — не стены
    walls = keep[lab]
    lines = black & (1 - walls)
    # засечки размеров на кромке стен (короткие штрихи 45°) убираем
    e = np.eye(7, dtype=np.uint8)
    diag = cv2.morphologyEx(lines, cv2.MORPH_OPEN, e) | cv2.morphologyEx(lines, cv2.MORPH_OPEN, np.fliplr(e).copy())
    n, lab, st, _ = cv2.connectedComponentsWithStats(diag, connectivity=8)
    tick = np.zeros(n, np.uint8)
    tick[1:] = np.maximum(st[1:, cv2.CC_STAT_WIDTH], st[1:, cv2.CC_STAT_HEIGHT]) <= 22
    straight = cv2.morphologyEx(lines, cv2.MORPH_OPEN, np.ones((1, 61), np.uint8)) | cv2.morphologyEx(lines, cv2.MORPH_OPEN, np.ones((61, 1), np.uint8))
    # засечка пересекает прямую линию или кромку стены; дуга двери — нет
    cross = cv2.dilate(straight | walls, np.ones((3, 3), np.uint8))
    hit = np.bincount(lab.ravel(), weights=cross.ravel().astype(np.float64), minlength=n) > 0
    tick = (tick & hit.astype(np.uint8))[lab]
    lines &= 1 - cv2.dilate(tick, np.ones((3, 3), np.uint8))
    n, lab, st, _ = cv2.connectedComponentsWithStats(lines, connectivity=8)
    keep = np.zeros(n, np.uint8)
    keep[1:] = (st[1:, cv2.CC_STAT_AREA] >= 120) & (np.maximum(st[1:, cv2.CC_STAT_WIDTH], st[1:, cv2.CC_STAT_HEIGHT]) >= 36)
    lines = keep[lab]
    for x0, y0, x1, y1 in drop_boxes:
        furn[y0:y1, x0:x1] = 0; lines[y0:y1, x0:x1] = 0
    return walls, furn, lines


def render(walls, furn, lines, rects, out_png, width=1936, pad=24):
    H, W = walls.shape
    ys, xs = np.nonzero(walls)
    x0, y0, x1, y1 = xs.min() - pad, ys.min() - pad, xs.max() + pad, ys.max() + pad
    x0, y0 = max(x0, 0), max(y0, 0)
    crop = lambda m: m[y0:y1, x0:x1].astype(np.float32)
    s = width / (x1 - x0)
    size = (width, int(round((y1 - y0) * s)))
    dn = lambda m: cv2.resize(crop(m), size, interpolation=cv2.INTER_AREA)
    hl = np.zeros((H, W), np.uint8)
    for (a, b, c, d) in rects:
        hl[b:d, a:c] = 1
    hl = dn(hl) * 0.16
    cf = dn(furn) * 0.62; cl = np.clip(dn(lines) * 1.15, 0, 1); cw = np.clip(dn(walls) * 1.05, 0, 1)
    rgb = np.zeros((size[1], size[0], 3), np.float32); al = np.zeros((size[1], size[0]), np.float32)
    def over(col, a):
        nonlocal rgb, al
        na = a + al * (1 - a)
        rgb = (col[None, None, :] * a[..., None] + rgb * (al * (1 - a))[..., None]) / np.maximum(na, 1e-6)[..., None]
        al = na
    over(ACC, hl); over(FURN, cf); over(INK, cl); over(INK, cw)
    outp = np.dstack([rgb, al])
    outp = (np.clip(outp, 0, 1) * 255 + .5).astype(np.uint8)
    cv2.imwrite(out_png, cv2.cvtColor(outp, cv2.COLOR_RGBA2BGRA))
    return (x0, y0, x1, y1), size
