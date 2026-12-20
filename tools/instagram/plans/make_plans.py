"""Чистые планы этажей Мальцево для слайдов «Где это в доме».
1-й этаж — из PDF Влада «Планы расстановки мебели 2-х этажей» (стены залиты, перегородки линией, мебель тонко).
2-й этаж — из DXF Maltsevo_rozetki_2_etazh (слои А_Стены, А_Перегородки, А_Мебель, А_Помещения).
Выход: plans/<room>.png (прозрачный фон) + plans/<room>.json (подписи комнат в долях кадра)."""
import json, sys, numpy as np, cv2, pymupdf, cairocffi as cairo
from PIL import Image
sys.path.insert(0, '.')
import pdf_plan, render_plan
pdf_plan.wall_mask = pdf_plan.wall_mask2

INK = (27, 27, 25)
ACC = (140, 45, 62)
# 1-й этаж: прямоугольники комнат в координатах повернутого кадра при масштабе 1/3
F1 = {
    'terrace': ('Терраса', [[65, 140, 270, 565]]),
    'kitchen': ('Кухня', [[295, 108, 475, 355]]),
    'living': ('Гостиная', [[295, 355, 740, 600], [465, 600, 765, 690]]),
    'pantry': ('Кладовая', [[483, 45, 612, 185]]),
    'laundry': ('Прачечная', [[483, 187, 612, 355]]),
    'bath': ('Санузел', [[745, 108, 935, 248]]),
    'hall': ('Прихожая', [[960, 200, 1118, 565], [740, 250, 960, 345]]),
    'guest': ('Гостевая', [[745, 350, 935, 595]]),
}
LABEL_F1 = {'terrace': (167, 470), 'kitchen': (385, 300), 'living': (600, 560), 'pantry': (548, 130), 'laundry': (548, 315),
            'bath': (840, 200), 'hall': (1040, 470), 'guest': (840, 470)}


def f1(keys, out):
    d = pymupdf.open('furn.pdf')
    pdf_plan.render(d[0], 'tmp_f1.png')
    im = Image.open('tmp_f1.png').rotate(90, expand=True)
    W, H = im.size
    hl = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    a = np.zeros((H, W, 4), np.uint8)
    for k in keys:
        for x0, y0, x1, y1 in F1[k][1]:
            a[y0 * 3:y1 * 3, x0 * 3:x1 * 3] = (*ACC, 41)
    hl = Image.fromarray(a, 'RGBA')
    hl.alpha_composite(im)
    hl = hl.crop(hl.getbbox())
    bw, bh = hl.size
    hl.save(out + '.png')
    ox, oy = Image.open('tmp_f1.png').rotate(90, expand=True).getbbox()[:2]
    labels = [(F1[k][0], (LABEL_F1[k][0] * 3 - ox) / bw, (LABEL_F1[k][1] * 3 - oy) / bh, k in keys) for k in F1]
    json.dump({'labels': labels, 'floor': 'Первый этаж'}, open(out + '.json', 'w'), ensure_ascii=False)


F2_NAMES = {'study': 'Кабинет', 'hall2': 'Холл', 'master': 'Мастер-спальня', 'wardrobe': 'Гардеробная', 'mbath': 'С/у 1'}


def f2(keys, out):
    names = [F2_NAMES[k] for k in keys]
    # render_plan.render подсвечивает одну комнату; для нескольких — по очереди наложим
    W, H, labels = render_plan.render('f2.dxf', out + '.png', highlight=names[0])
    for n in names[1:]:
        render_plan.render('f2.dxf', 'tmp2.png', highlight=n)
        a = Image.open(out + '.png'); b = Image.open('tmp2.png')
        Image.alpha_composite(a, b).save(out + '.png')
    nice = {'С/у 1': 'Мастер-санузел', 'С/у 2': 'Санузел', 'Гостевая': 'Гостевая', 'Детская': 'Детская'}
    lab = [(nice.get(t, t), fx, fy, t in names) for t, fx, fy in labels]
    json.dump({'labels': lab, 'floor': 'Второй этаж'}, open(out + '.json', 'w'), ensure_ascii=False)


if __name__ == '__main__':
    import os
    os.makedirs('plans', exist_ok=True)
    for k in ['terrace', 'kitchen', 'living', 'bath', 'hall']:
        f1([k], f'plans/{k}')
    f1(['pantry', 'laundry'], 'plans/pantry-laundry')
    f2(['study', 'hall2'], 'plans/study-hall2')
    f2(['study'], 'plans/study')
    f2(['master'], 'plans/master')
    f2(['wardrobe'], 'plans/wardrobe')
    f2(['mbath'], 'plans/mbath')
    print(sorted(os.listdir('plans')))
