"""Планы для слайдов «Где это в доме» по листам электрики 01.12 (актуальная мебель)."""
import sys, json, os, numpy as np, cv2
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import el_plan
os.chdir(os.environ.get('EL_DIR', '.'))
F1 = {
    'terrace': ('Терраса', [[206, 426, 794, 1646]], (500, 1385)),
    'kitchen': ('Кухня', [[860, 340, 1372, 1044]], (1075, 700)),
    'living': ('Гостиная', [[860, 1064, 2120, 1732], [1424, 1732, 2120, 1906]], (1150, 1200)),
    'pantry': ('Кладовая', [[1394, 166, 1756, 540]], (1560, 310)),
    'laundry': ('Прачечная', [[1394, 564, 1756, 1044]], (1600, 790)),
    'bath': ('Санузел', [[2140, 340, 2684, 740]], (2440, 560)),
    'guest': ('Гостевая', [[2144, 1030, 2684, 1732]], (2420, 1680)),
    'hall': ('Прихожая', [[2756, 600, 3210, 1644], [2124, 756, 2756, 1016]], (2985, 1400)),
}
F2 = {
    'guest2': ('Гостевая', [[564, 316, 1110, 1000]], (840, 920)),
    'kids': ('Детская', [[564, 1024, 1110, 1710]], (836, 1276)),
    'bath2': ('Санузел', [[1130, 144, 1470, 750]], (1310, 440)),
    'stair': ('Лестница', [[1480, 144, 1830, 750]], (1655, 230)),
    'hall2': ('Холл', [[1130, 770, 1830, 1256]], (1480, 1010)),
    'study': ('Кабинет', [[1130, 1276, 1830, 1884]], (1560, 1560)),
    'mbath': ('Мастер-санузел', [[1844, 316, 2390, 690]], (2110, 420)),
    'wardrobe': ('Гардеробная', [[1844, 710, 2390, 990]], (2117, 948)),
    'master': ('Мастер-спальня', [[1844, 1010, 2390, 1704]], (2070, 1630)),
}
FLOORS = {1: ('light_f1.png', 'f1c.npz', F1, 'Первый этаж', [(215, 450, 470, 505), (880, 494, 958, 526), (904, 536, 944, 584)]),
          2: ('light_f2.png', 'f2c.npz', F2, 'Второй этаж', [])}
_cache = {}


def entrance_door(w, f, l):
    """Входная дверь (на листах электрики створки нет). Тимофей 21.12: проём А между тамбуром и прихожей,
    открывается наружу (в тамбур), петли слева, если смотреть с улицы, — на плане это правый косяк проёма."""
    l[525:608, 2800:2966] = 0                       # линии поперёк проёма
    l[476:592, 856:964] = 0                         # значок ПММ без подписи читается как мусор
    cv2.rectangle(l, (2955, 361), (2970, 532), 1, -1)  # створка в открытом положении
    cv2.ellipse(l, (2962, 532), (167, 167), 0, 180, 270, 1, 3)
    return w, f, l


EXTRA = {1: entrance_door}


def make(floor, keys, out):
    light, npz, rooms, fname, drop = FLOORS[floor]
    if floor not in _cache:
        _cache[floor] = el_plan.layers(light, npz, drop)
        if floor in EXTRA:
            _cache[floor] = EXTRA[floor](*_cache[floor])
    w, f, l = _cache[floor]
    rects = [r for k in keys for r in rooms[k][1]]
    (x0, y0, x1, y1), size = el_plan.render(w, f, l, rects, out + '.png')
    labels = [(n, (p[0] - x0) / (x1 - x0), (p[1] - y0) / (y1 - y0), k in keys) for k, (n, _, p) in rooms.items()]
    json.dump({'labels': labels, 'floor': fname}, open(out + '.json', 'w'), ensure_ascii=False)


if __name__ == '__main__':
    os.makedirs('plans', exist_ok=True)
    for k in ['terrace', 'kitchen', 'living', 'bath', 'hall']:
        make(1, [k], f'plans/{k}')
    make(1, ['pantry', 'laundry'], 'plans/pantry-laundry')
    make(2, ['study', 'hall2'], 'plans/study-hall2')
    make(2, ['study'], 'plans/study')
    make(2, ['master'], 'plans/master')
    make(2, ['wardrobe'], 'plans/wardrobe')
    make(2, ['mbath'], 'plans/mbath')
    print(sorted(os.listdir('plans')))
