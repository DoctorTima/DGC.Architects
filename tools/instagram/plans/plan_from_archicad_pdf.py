#!/usr/bin/env python3
"""План дома из векторного PDF Archicad в стиле слайдов: стены тушью, проёмы и мебель тонкой линией.

Запуск: python3 plan_from_archicad_pdf.py альбом.pdf ЛИСТ OUT.png --clip x0 y0 x1 y1 [--scale 5]
Стена от окна отличается штриховкой: у залитых контуров стен внутри есть косые линии, у окон и дверей их нет.
"""
import argparse
import pymupdf

WALL = 'Конструктив - Стены Несущие'
FURN = 'Интерьер - Мебель'
SKIP = ('Элемент Модели - Оси', 'Элемент Модели - Зона', 'Размер - Общий', 'Конструктив - Оболочки')
INK = (27 / 255, 27 / 255, 25 / 255)
GREY = (106 / 255, 105 / 255, 99 / 255)
PAPER = (1, 1, 1)   # белое станет бумагой слайда при сохранении


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('pdf'); ap.add_argument('sheet', type=int); ap.add_argument('out')
    ap.add_argument('--clip', nargs=4, type=float, required=True)
    ap.add_argument('--scale', type=float, default=5)
    a = ap.parse_args()
    clip = pymupdf.Rect(a.clip)
    src = pymupdf.open(a.pdf)[a.sheet - 1]
    big = pymupdf.Rect(clip.x0 - 2, clip.y0 - 2, clip.x1 + 2, clip.y1 + 2)
    slab = lambda g: 'Перекрытия' in (g.get('layer') or '') and (g['width'] or 0) > .5   # контур плиты под домом
    gs = [g for g in src.get_drawings() if big.contains(g['rect']) and (g.get('layer') or '') not in SKIP and not slab(g)]
    diag = lambda it: it[0] == 'l' and abs(it[1].x - it[2].x) > .3 and abs(it[1].y - it[2].y) > .3
    hatch = []
    for g in gs:
        if g.get('layer') == WALL and g['type'] == 's' and (g['width'] or 0) < .6:
            if any(map(diag, g['items'])) and max(g['rect'].width, g['rect'].height) < 12: hatch.append(g)
    hid = {id(g) for g in hatch}
    mids = [((g['rect'].x0 + g['rect'].x1) / 2, (g['rect'].y0 + g['rect'].y1) / 2) for g in hatch]
    doc = pymupdf.open(); pg = doc.new_page(width=src.rect.width, height=src.rect.height)

    def put(g, **kw):
        sh = pg.new_shape()
        for it in g['items']:
            if it[0] == 'l': sh.draw_line(it[1], it[2])
            elif it[0] == 'c': sh.draw_bezier(*it[1:5])
            elif it[0] == 're': sh.draw_rect(it[1])
            elif it[0] == 'qu': sh.draw_quad(it[1])
        sh.finish(**kw); sh.commit()

    walls = []
    for g in gs:
        L, r = g.get('layer') or '', g['rect']
        if g['type'] == 'f':
            if L == WALL:
                n = sum(r.x0 - .1 <= x <= r.x1 + .1 and r.y0 - .1 <= y <= r.y1 + .1 for x, y in mids)
                thin = min(r.width, r.height) < 2.2 and max(r.width, r.height) > 60 and n   # тонкая перегородка
                post = max(r.width, r.height) < 6   # стойки между стёклами и рамы
                if n >= 3 or thin or post: walls.append(g); continue
            put(g, fill=PAPER, color=None, closePath=True)
        elif id(g) not in hid and not (L == WALL and (g['width'] or 0) > .6):
            white = g['color'] == (1.0, 1.0, 1.0)
            put(g, color=PAPER if white else GREY if L in (FURN, '') else INK, width=max(g['width'] or 0, .45), closePath=bool(g.get('closePath')))
    for g in walls:
        put(g, fill=INK, color=INK, width=.5, closePath=True)
    pix = pg.get_pixmap(matrix=pymupdf.Matrix(a.scale, a.scale), clip=clip, alpha=False)
    # фон листа — бумага слайда
    import numpy as np
    from PIL import Image
    im = np.frombuffer(pix.samples, np.uint8).reshape(pix.height, pix.width, 3).astype(np.uint16)
    arr = (im * np.array([239, 238, 234], np.uint16) // 255).astype(np.uint8)
    Image.fromarray(arr).save(a.out)
    print(a.out, pix.width, pix.height, 'стен', len(walls))


if __name__ == '__main__':
    main()
