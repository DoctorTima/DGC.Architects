#!/usr/bin/env python3
"""Слайды Instagram DGC.Architects из JSON-описания поста.

Запуск: python3 make_slides.py posts/ws01-prihozhaya.json [--out DIR] [--src DIR]

Типы слайдов:
  cover     — рендер на весь кадр, мелкая подпись серии внизу
  photo     — рендер на весь кадр (focus [x, y] 0..1 — куда смещать кадрирование)
  crop      — фрагмент рендера в исходном разрешении, box [x0, y0, x1, y1]
  paper     — горизонтальный рендер на светлой бумаге с подписью
  materials — 2×2 фрагмента с подписями, items[{src, box [cx, cy, size], label, note}]
  plan      — где комната на плане этажа: zones [[x0, y0, x1, y1] в метрах модели]
  house     — план дома целиком (plans/<plan>.png) и колонка цифр facts [[что, сколько]]
  price_cover — цена крупно, ниже одна и та же камера: «Сейчас» и «Проект»
  price_step  — часть работ: сумма, что входит, кадр модели; внизу линия бюджета с набранной суммой
  pair      — фото сейчас сверху, модель проекта снизу
  budget    — все части полосами, резерв и крупный вопрос (данные из post['budget'])
  price_story — сторис с ценой и двумя моделями
  story     — сторис 1080×1920: рендер + строка текста
Размер ленты 1080×1350 (4:5), сторис 1080×1920.
"""
import argparse, base64, html, io, json, os, sys
from decimal import Decimal, ROUND_HALF_UP
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
FONTS = ROOT / 'assets' / 'fonts'
PLAN_PNG = ROOT / 'maltsevo-floor1' / 'img' / 'plan.png'
PLAN = {'x0': 1.4, 'y1': 14.4, 'ppm': 110, 'bbox': (47, 51, 2063, 1270)}
W, H = 1080, 1350
PAPER = '#EFEEEA'
INK = '#1B1B19'
INK2 = '#44443F'
INK3 = '#6A6963'
RULE = '#CBC9C2'
RULE2 = '#A9A7A0'
ACCENT = '#8C2D3E'   # винный акцент журнала REC
BLUE = '#44596E'
RED = ACCENT
SERIES_TOTAL = 10

ROOMS_F1 = {  # подписи комнат первого этажа (координаты модели, как на странице maltsevo-floor1)
    'hall': ('Прихожая', [18.2, 9.4]), 'living': ('Гостиная', [9.8, 5.6]),
    'kitchen': ('Кухня', [7.6, 10.8]), 'bath': ('Санузел', [15.0, 11.35]),
    'terrace': ('Терраса', [3.9, 8.3]), 'pantry': ('Кладовая', [10.2, 12.65]),
    'laundry': ('Прачечная', [10.2, 9.9]),
}


def font_css():
    faces = []
    def face(fam, file, weight, rng):
        p = FONTS / file
        faces.append(f"@font-face{{font-family:'{fam}';src:url('{p.as_uri()}') format('woff2');"
                     f"font-weight:{weight};unicode-range:{rng};}}")
    cyr = 'U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116'
    lat = 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+2074,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD'
    for sub, rng in (('cyrillic', cyr), ('latin', lat)):
        face('Dela', f'dela-gothic-one-{sub}-400-normal.woff2', 400, rng)
        for w in (400, 500):
            face('PlexMono', f'ibm-plex-mono-{sub}-{w}-normal.woff2', w, rng)
        for w in (300, 400, 500, 600):
            face('Plex', f'ibm-plex-sans-{sub}-{w}-normal.woff2', w, rng)
    for w in (300, 400):   # знак рубля
        face('Plex', f'ibm-plex-sans-latin-ext-{w}-normal.woff2', w, 'U+20BD')
    return '\n'.join(faces)


def data_uri(img: Image.Image, q=93):
    buf = io.BytesIO()
    img.convert('RGB').save(buf, 'JPEG', quality=q)
    return 'data:image/jpeg;base64,' + base64.b64encode(buf.getvalue()).decode()


def fit_cover(img, w, h, focus=(0.5, 0.5)):
    """Кадрирует под w×h без растяжения, со смещением к focus."""
    r = w / h
    iw, ih = img.size
    if iw / ih > r:
        cw, ch = int(ih * r), ih
    else:
        cw, ch = iw, int(iw / r)
    fx, fy = focus
    x0 = min(max(int(iw * fx - cw / 2), 0), iw - cw)
    y0 = min(max(int(ih * fy - ch / 2), 0), ih - ch)
    return img.crop((x0, y0, x0 + cw, y0 + ch)).resize((w, h), Image.LANCZOS)


def box_crop(img, box, w, h):
    x0, y0, x1, y1 = box
    return fit_cover(img.crop((x0, y0, x1, y1)), w, h)


def sq_crop(img, cx, cy, size):
    x0 = max(0, min(img.width - size, int(cx - size / 2)))
    y0 = max(0, min(img.height - size, int(cy - size / 2)))
    return img.crop((x0, y0, x0 + size, y0 + size))


BASE_CSS = f"""
*{{margin:0;padding:0;box-sizing:border-box}}
html,body{{width:{W}px;height:{H}px;overflow:hidden;background:{PAPER};color:{INK}}}
body{{font-family:'Plex',sans-serif;font-weight:300;-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility}}
.mono{{font-family:'PlexMono',monospace;font-weight:400;letter-spacing:.04em;text-transform:uppercase}}
.light{{font-family:'Plex',sans-serif;font-weight:300;letter-spacing:-.035em;line-height:1}}
.full{{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}}
.tag{{position:absolute;left:48px;bottom:44px;font-size:20px;color:rgba(255,255,255,.94);text-shadow:0 1px 12px rgba(0,0,0,.35)}}
.edge{{position:absolute;top:-40px;writing-mode:vertical-rl;white-space:nowrap;font-family:'Dela',sans-serif;font-size:230px;line-height:1;
  letter-spacing:-.01em;color:transparent;-webkit-text-stroke:1.4px {RULE2};opacity:.55;z-index:0}}
.edge em{{font-style:normal;-webkit-text-stroke-color:rgba(140,45,62,.55)}}
.on{{position:absolute;z-index:1}}
.head{{position:absolute;left:56px;right:56px;top:0;height:92px;border-bottom:1px solid {INK};z-index:2;background:{PAPER}}}
.logo{{position:absolute;left:0;top:34px;font:600 26px/1 'Plex',sans-serif;letter-spacing:.01em}}
.logo b{{color:{BLUE};font-weight:600}} .logo span{{font-weight:400;color:{INK}}}
.head .mono{{position:absolute;right:0;top:38px;font-size:17px;color:{INK2}}}
.kick{{font-size:18px;color:{ACCENT}}}
.ruler{{position:relative;height:30px}}
.ruler .l{{position:absolute;left:0;right:0;top:14px;height:1.5px;background:{INK}}}
.ruler .t{{position:absolute;top:2px;width:1.5px;height:26px;background:{INK}}}
.ruler .c{{position:absolute;top:11px;height:7px;background:{ACCENT}}}
.ann{{font-size:15px;color:{INK3};text-transform:none;letter-spacing:.02em}}
"""


def page(inner, extra_css='', w=W, h=H):
    css = BASE_CSS.replace(f'width:{W}px;height:{H}px', f'width:{w}px;height:{h}px')
    return f"<!doctype html><html><head><meta charset='utf-8'><style>{font_css()}{css}{extra_css}</style></head><body>{inner}</body></html>"


def edge_words(post, right=-24, top=-40):
    """Бегущие слова журнала: контурный Dela по краю, одно слово винным."""
    w = html.escape(post['series'].upper())
    return f"<div class='edge' style='right:{right}px;top:{top}px'>{w} <em>{html.escape(post['room'].upper())}</em> {w}</div>"


def head(right_text):
    return (f"<div class='head'><div class='logo'><b>DGC</b><span>.Architects</span></div>"
            f"<div class='mono'>{html.escape(right_text)}</div></div>")


def ruler(width, num, total=SERIES_TOTAL):
    """Размерная линия как в REC: тонкая чёрная, засечки по частям серии, текущая часть — винным."""
    step = width / total
    ticks = ''.join(f"<div class='t' style='left:{round(i * step)}px'></div>" for i in range(total + 1))
    i = int(num) - 1
    cur = f"<div class='c' style='left:{round(i * step) + 4}px;width:{round(step) - 8}px'></div>"
    return f"<div class='ruler' style='width:{width}px'><div class='l'></div>{ticks}{cur}</div>"


def ruler_block(post, top, left=56, width=968):
    return (f"<div class='on' style='left:{left}px;top:{top}px'>{ruler(width, post['num'])}</div>"
            f"<div class='on mono ann' style='left:{left}px;top:{top + 40}px'>Серия по комнатам, части 1–{SERIES_TOTAL}. По проекту интерьера</div>"
            f"<div class='on mono ann' style='right:{W - left - width}px;top:{top + 40}px'>{post['num']} / {SERIES_TOTAL}</div>")


def slide_cover(s, post, src):
    img = fit_cover(Image.open(src / s['src']), W, H, tuple(s.get('focus', (0.5, 0.5))))
    tag = s.get('tag') or f"{post['series']} · {post['num']} · {post['room']}"
    return page(f"<img class='full' src='{data_uri(img)}'><div class='tag mono'>{html.escape(tag)}</div>")


def slide_photo(s, post, src):
    img = fit_cover(Image.open(src / s['src']), W, H, tuple(s.get('focus', (0.5, 0.5))))
    lab = (f"<div style='position:absolute;left:0;right:0;bottom:0;height:420px;background:linear-gradient(to top,rgba(14,12,10,.72),rgba(14,12,10,0))'></div>"
           f"<div style='position:absolute;left:56px;right:56px;bottom:56px;font-size:36px;line-height:1.3;font-weight:400;color:#fff'>{html.escape(s['label'])}</div>") if s.get('label') else ''
    return page(f"<img class='full' src='{data_uri(img)}'>{lab}")


def slide_crop(s, post, src):
    img = box_crop(Image.open(src / s['src']), s['box'], W, H)
    return page(f"<img class='full' src='{data_uri(img)}'>")


def slide_paper(s, post, src):
    im = Image.open(src / s['src'])
    iw = W
    ih = min(int(iw * im.height / im.width), 860)
    img = fit_cover(im, iw, ih, tuple(s.get('focus', (0.5, 0.5))))
    top = 250
    inner = (edge_words(post, top=-120) + head(f"Журнал · {post['series']}") +
             f"<div class='on mono kick' style='left:56px;top:140px'>{html.escape(s.get('kicker', post['series'] + ' · ' + post.get('num', '')))}</div>"
             f"<div class='on light' style='left:52px;top:176px;font-size:52px'>{html.escape(s.get('title', post['room']))}</div>"
             f"<img class='on' src='{data_uri(img)}' style='left:0;top:{top}px;width:{iw}px;height:{ih}px;object-fit:cover'>"
             f"<div class='on' style='left:56px;right:56px;top:{top + ih + 30}px;font-size:30px;line-height:1.34;font-weight:300;background:{PAPER}'>{html.escape(s.get('caption', ''))}</div>"
             f"<div class='on mono ann' style='left:56px;top:{top + ih + 30 + 92}px;background:{PAPER}'>{html.escape(s.get('note', 'Визуализация DGC.Architects'))}</div>")
    return page(inner)


def slide_materials(s, post, src):
    cell, gap, left, top0 = 470, 28, 56, 380
    items = []
    for i, it in enumerate(s['items'][:4]):
        im = Image.open(src / it['src'])
        cx, cy, size = it['box']
        c = sq_crop(im, cx, cy, size).resize((cell, cell), Image.LANCZOS)
        col, row = i % 2, i // 2
        x = left + col * (cell + gap)
        y = top0 + row * (cell + 120)
        items.append(f"<img class='on' src='{data_uri(c)}' style='left:{x}px;top:{y}px;width:{cell}px;height:{cell}px;object-fit:cover'>"
                     f"<div class='on' style='left:{x}px;top:{y + cell + 14}px;width:{cell}px;font-size:28px;font-weight:300;letter-spacing:-.015em;line-height:1.15;background:{PAPER}'>{html.escape(it['label'])}</div>"
                     + (f"<div class='on mono ann' style='left:{x}px;top:{y + cell + 52}px;width:{cell}px;background:{PAPER}'>{html.escape(it.get('note', ''))}</div>" if it.get('note') else ''))
    hdr = (edge_words(post) + head(f"Журнал · {post['series']}") +
           f"<div class='on mono kick' style='left:56px;top:140px'>{html.escape(post['series'] + ' · ' + post['num'] + ' · ' + s.get('kicker', 'Из чего собрано'))}</div>"
           f"<div class='on light' style='left:50px;top:178px;font-size:96px'>{html.escape(post['room'])}</div>"
           + ruler_block(post, 296))
    return page(hdr + ''.join(items))


def plan_px(x, y, scale, ox, oy):
    b = PLAN['bbox']
    px = (x - PLAN['x0']) * PLAN['ppm'] - b[0]
    py = (PLAN['y1'] - y) * PLAN['ppm'] - b[1]
    return ox + px * scale, oy + py * scale


def facts_table(cells, left, top, width):
    cw = width // 2
    out = []
    for i, (k, v) in enumerate(cells):
        col, row = i % 2, i // 2
        x = left + col * cw
        y = top + row * 112
        out.append(f"<div class='on' style='left:{x}px;top:{y}px;width:{cw}px;height:112px;border:1px solid {RULE};{'border-left:0;' if col else ''}{'border-top:0;' if row else ''}background:{PAPER};padding:16px 18px'>"
                   f"<div class='mono' style='font-size:14px;color:{INK3}'>{html.escape(k)}</div>"
                   f"<div style='font-size:27px;font-weight:300;line-height:1.15;margin-top:8px;letter-spacing:-.01em'>{html.escape(v)}</div></div>")
    return ''.join(out)


def slide_plan(s, post, src):
    """План этажа из tools/instagram/plans/<plan>.png (стены залиты, комната подсвечена) + подписи из <plan>.json."""
    pdir = Path(__file__).resolve().parent / 'plans'
    meta = json.load(open(pdir / (s['plan'] + '.json'), encoding='utf-8'))
    im = Image.open(pdir / (s['plan'] + '.png')).convert('RGBA')
    boxw, boxh = 968, 600
    sc = min(boxw / im.width, boxh / im.height)
    pw, ph = int(im.width * sc), int(im.height * sc)
    buf = io.BytesIO(); im.save(buf, 'PNG')
    plan_uri = 'data:image/png;base64,' + base64.b64encode(buf.getvalue()).decode()
    ox = 56 + (boxw - pw) // 2
    oy = 560 + (boxh - ph) // 2
    labels = []
    for name, fx, fy, cur in meta['labels']:
        x, y = ox + fx * pw, oy + fy * ph
        labels.append(f"<div class='on mono' style='left:{x:.0f}px;top:{y:.0f}px;transform:translate(-50%,-50%);font-size:{17 if cur else 13}px;"
                      f"color:{ACCENT if cur else INK3};white-space:nowrap;background:{'rgba(239,238,234,.85)' if cur else 'transparent'};padding:0 4px'>{html.escape(name)}</div>")
    facts = s.get('facts', [])
    floor = meta.get('floor', '')
    inner = (edge_words(post, top=-260) + head(f"Журнал · {post['series']}") +
             f"<div class='on mono kick' style='left:56px;top:140px'>{html.escape(post['series'] + ' · ' + post['num'] + ' · ' + s.get('kicker', 'Где это в доме'))}</div>"
             f"<div class='on light' style='left:50px;top:178px;font-size:96px'>{html.escape(post['room'])}</div>"
             + facts_table(facts, 56, 316, 968) +
             f"<div class='on' style='left:56px;top:552px;width:968px;height:616px;background:{PAPER}'></div>"
             f"<img class='on' src='{plan_uri}' style='left:{ox}px;top:{oy}px;width:{pw}px;height:{ph}px'>"
             + ''.join(labels) +
             f"<div class='on mono ann' style='left:56px;top:{H - 196}px;background:{PAPER}'>{html.escape(floor)} · по чертежу В. Изотова и Т. Мельниченко · выделено: {html.escape(s.get('zone_name', post['room'].lower()))}</div>"
             + ruler_block(post, H - 156) +
             f"<div class='on mono' style='left:56px;top:{H - 66}px;font-size:16px;color:{ACCENT}'>{html.escape(s.get('next', ''))}</div>")
    return page(inner)


def png_uri(path):
    return 'data:image/png;base64,' + base64.b64encode(Path(path).read_bytes()).decode()


def mln(v):
    return str(Decimal(str(round(v, 6))).quantize(Decimal('0.01'), ROUND_HALF_UP)).replace('.', ',')


def budget_line(post, upto, top, labels=False):
    """Размерная линия на весь бюджет: набранные части винным, засечки на границах частей."""
    b, w, left = post['budget'], 968, 56
    total = sum(p['sum'] for p in b['parts']) + b['reserve']
    x, out, got = 0, [], 0
    edges = [0]
    for i, p in enumerate(b['parts']):
        nx = x + p['sum'] / total * w
        if i < upto:
            got += p['sum']
            out.append(f"<div class='on' style='left:{left + x + 4:.1f}px;top:{top + 9}px;width:{nx - x - 8:.1f}px;height:{12 if i == upto - 1 else 8}px;margin-top:{0 if i == upto - 1 else 2}px;background:{ACCENT};opacity:{1 if i == upto - 1 else .45}'></div>")
        x = nx; edges.append(x)
    edges.append(w)
    ticks = ''.join(f"<div class='on' style='left:{left + e - .75:.1f}px;top:{top}px;width:1.5px;height:30px;background:{INK}'></div>" for e in edges)
    base = f"<div class='on' style='left:{left}px;top:{top + 14}px;width:{w}px;height:1.5px;background:{INK}'></div>"
    lab = (f"<div class='on' style='left:{left}px;top:{top + 46}px;font-size:26px;font-weight:400;color:{ACCENT}'>Набралось {mln(got)} млн ₽</div>"
           f"<div class='on' style='right:{W - left - w}px;top:{top + 46}px;font-size:26px;font-weight:300;color:{INK2}'>из {mln(total)} с резервом</div>")
    return base + ''.join(out) + ticks + (lab if labels else '')


def slide_price_cover(s, post, src):
    """Цена внутри вопроса: «Переделать этот дом за / 21,76 млн ₽ / или построить новый?», ниже «Сейчас» и «Проект»."""
    hh, m = 500, s.get('margin', 56)   # в сетке профиля 4:5 режется до 3:4: по 34 px с боков, поэтому margin 90
    inner = (head(s.get('right', 'Реконструкция')).replace("class='head'", f"class='head' style='left:{m}px;right:{m}px'") +
             f"<div class='on light' style='left:{m - 4}px;top:124px;font-size:64px;line-height:1.05'>{html.escape(s['title'])}</div>"
             f"<div class='on light' style='left:{m - 10}px;top:192px;font-size:160px;letter-spacing:-.05em;color:{ACCENT};white-space:nowrap'>{html.escape(s['price'])}</div>"
             f"<div class='on light' style='left:{m - 4}px;top:366px;font-size:64px;line-height:1.05'>{html.escape(s['question'])}</div>"
             f"<img class='on' src='{png_uri(src / s['before'])}' style='left:{(m - 56) // 2}px;top:424px;width:{W}px;height:{hh}px'>"
             f"<img class='on' src='{png_uri(src / s['after'])}' style='left:{(m - 56) // 2}px;top:842px;width:{W}px;height:{hh}px'>"
             f"<div class='on' style='left:{m}px;top:508px;font-size:32px;font-weight:400'>Сейчас</div>"
             f"<div class='on' style='left:{m}px;top:930px;font-size:32px;font-weight:400;color:{ACCENT}'>Проект</div>")
    return page(inner)


def slide_price_step(s, post, src):
    n = s['part']; p = post['budget']['parts'][n - 1]
    inner = (head(s.get('right', 'Реконструкция')) +
             f"<div class='on' style='left:56px;top:126px;font-size:34px;font-weight:400;color:{ACCENT}'>{html.escape(p['name'])}</div>"
             f"<div class='on light' style='left:48px;top:172px;font-size:148px;letter-spacing:-.05em;white-space:nowrap'>{mln(p['sum'])} <span style='font-size:72px;letter-spacing:-.03em'>млн ₽</span></div>"
             f"<div class='on' style='left:56px;right:56px;top:342px;font-size:33px;line-height:1.32;font-weight:300'>{html.escape(s['text'])}</div>"
             f"<img class='on' src='{png_uri(src / s['src'])}' style='left:0;top:{s.get('top', 500)}px;width:{W}px'>"
             + budget_line(post, n, 1262, s.get('line_labels', False)))
    return page(inner)


def slide_pair(s, post, src):
    ph = fit_cover(Image.open(src / s['photo']), W, 675, tuple(s.get('focus', (0.5, 0.5))))
    inner = (f"<div class='on' style='left:0;top:675px;width:{W}px;height:675px;background:#D8D4CB'></div>"
             f"<img class='on' src='{data_uri(ph)}' style='left:0;top:0;width:{W}px;height:675px'>"
             f"<div class='on' style='left:56px;top:606px;font-size:34px;font-weight:500;color:#fff;text-shadow:0 1px 14px rgba(0,0,0,.6)'>Сейчас</div>"
             f"<div class='on' style='left:56px;top:706px;font-size:34px;font-weight:500;color:{ACCENT}'>Проект</div>"
             f"<img class='on' src='{png_uri(src / s['model'])}' style='left:0;top:675px;width:{W}px'>")
    return page(inner)


def slide_budget(s, post, src):
    b = post['budget']; parts = b['parts']
    total = sum(p['sum'] for p in parts) + b['reserve']
    rows = sorted(parts, key=lambda p: -p['sum']) + [{'name': f"Резерв {b['reserve_pct']} %", 'sum': b['reserve'], 'r': 1}]
    mx = max(p['sum'] for p in rows)
    out, y = [], 306
    for p in rows:
        wd = p['sum'] / mx * 968
        out.append(f"<div class='on' style='left:56px;top:{y}px;font-size:32px;font-weight:300'>{html.escape(p['name'])}</div>"
                   f"<div class='on' style='right:56px;top:{y}px;font-size:32px;font-weight:400;font-variant-numeric:tabular-nums'>{mln(p['sum'])}</div>"
                   f"<div class='on' style='left:56px;top:{y + 46}px;width:968px;height:1px;background:{RULE}'></div>"
                   f"<div class='on' style='left:56px;top:{y + 43}px;width:{wd:.0f}px;height:7px;background:{RULE2 if p.get('r') else ACCENT}'></div>")
        y += 92
    inner = (head(s.get('right', 'Реконструкция')) +
             f"<div class='on light' style='left:46px;top:134px;font-size:136px;letter-spacing:-.05em;white-space:nowrap'>{mln(total)} <span style='font-size:72px;letter-spacing:-.03em'>млн ₽</span></div>"
             + ''.join(out) +
             f"<div class='on light' style='left:52px;right:40px;top:{y + 88}px;font-size:92px;line-height:1.06;letter-spacing:-.045em;color:{ACCENT}'>{html.escape(s['question']).replace('|', '<br>')}</div>")
    return page(inner)


def slide_price_story(s, post, src):
    sw, sh = 1080, 1920
    inner = (f"<div style='position:absolute;left:64px;top:300px;font:600 34px/1 Plex,sans-serif;color:{BLUE}'>DGC<span style='font-weight:400;color:{INK}'>.Architects</span></div>"
             f"<div class='light' style='position:absolute;left:60px;top:376px;font-size:74px;line-height:1.05'>{html.escape(s['title'])}</div>"
             f"<div class='light' style='position:absolute;left:52px;top:456px;font-size:168px;letter-spacing:-.05em;color:{ACCENT};white-space:nowrap'>{html.escape(s['price'])}</div>"
             f"<div class='light' style='position:absolute;left:60px;top:642px;font-size:74px;line-height:1.05'>{html.escape(s['question'])}</div>"
             f"<img src='{png_uri(src / s['before'])}' style='position:absolute;left:0;top:726px;width:1080px'>"
             f"<div style='position:absolute;left:64px;top:826px;font-size:36px;font-weight:400'>Сейчас</div>"
             f"<img src='{png_uri(src / s['after'])}' style='position:absolute;left:0;top:1160px;width:1080px'>"
             f"<div style='position:absolute;left:64px;top:1260px;font-size:36px;font-weight:400;color:{ACCENT}'>Проект</div>")
    return page(inner, w=sw, h=sh), (sw, sh)


def slide_house(s, post, src):
    """Проект дома: план крупно слева, цифры колонкой справа, авторы внизу."""
    pdir = Path(__file__).resolve().parent / 'plans'
    meta = json.load(open(pdir / (s['plan'] + '.json'), encoding='utf-8'))
    im = Image.open(pdir / (s['plan'] + '.png')).convert('RGB')
    top, ph = 316, 900
    pw = int(im.width * ph / im.height)
    im = im.resize((pw * 2, ph * 2), Image.LANCZOS).resize((pw, ph), Image.LANCZOS)
    buf = io.BytesIO(); im.save(buf, 'PNG')
    ox = 56
    labels = ''.join(f"<div class='on mono' style='left:{ox + fx * pw:.0f}px;top:{top + fy * ph:.0f}px;transform:translate(-50%,-50%);font-size:15px;"
                     f"color:{ACCENT};white-space:nowrap;background:{PAPER};padding:1px 5px;letter-spacing:.02em'>{html.escape(n)}</div>" for n, fx, fy in meta['labels'])
    cx = ox + pw + 28
    cw = W - 56 - cx
    facts = ''.join(f"<div class='on' style='left:{cx}px;top:{top + 10 + i * 118}px;width:{cw}px;height:118px;border-top:1px solid {INK}'>"
                    f"<div class='mono' style='font-size:14px;color:{INK3};margin-top:12px'>{html.escape(k)}</div>"
                    f"<div style='font-size:34px;font-weight:300;letter-spacing:-.02em;line-height:1.1;margin-top:8px;white-space:nowrap'>{html.escape(v)}</div></div>"
                    for i, (k, v) in enumerate(s['facts']))
    inner = (head(f"Журнал · {post['series']}") +
             f"<div class='on mono kick' style='left:56px;top:140px'>{html.escape(s.get('kicker', 'План'))}</div>"
             f"<div class='on light' style='left:50px;top:178px;font-size:96px'>{html.escape(post['room'])}</div>"
             f"<img class='on' src='data:image/png;base64,{base64.b64encode(buf.getvalue()).decode()}' style='left:{ox}px;top:{top}px;width:{pw}px;height:{ph}px'>"
             + labels + facts +
             f"<div class='on mono ann' style='left:56px;top:{H - 74}px'>{html.escape(s.get('note', ''))}</div>")
    return page(inner)


def slide_story(s, post, src):
    # верхние ~250 px закрывает строка аккаунта в Instagram: логотип и текст только ниже
    sw, sh = 1080, 1920
    img = fit_cover(Image.open(src / s['src']), sw, sh, tuple(s.get('focus', (0.5, 0.5))))
    top = html.escape(s.get('top', f"{post['series']} · {post.get('num', '')}"))
    text = html.escape(s.get('text', ''))
    word = html.escape(post['series'].upper())
    inner = (f"<img class='full' src='{data_uri(img)}'>"
             f"<div style='position:absolute;right:-30px;top:-60px;writing-mode:vertical-rl;white-space:nowrap;font-family:Dela,sans-serif;font-size:250px;line-height:1;"
             f"color:transparent;-webkit-text-stroke:1.6px rgba(255,255,255,.42)'>{word} {word}</div>"
             f"<div style='position:absolute;left:0;right:0;top:0;height:440px;background:linear-gradient(to bottom,rgba(18,14,10,.5),rgba(18,14,10,0))'></div>"
             f"<div style='position:absolute;left:64px;top:270px;font:600 32px/1 Plex,sans-serif;color:#fff;text-shadow:0 1px 16px rgba(0,0,0,.6)'>DGC<span style='font-weight:400'>.Architects</span></div>"
             f"<div style='position:absolute;left:0;right:0;bottom:0;height:820px;background:linear-gradient(to top,rgba(18,14,10,.74),rgba(18,14,10,0))'></div>"
             f"<div class='mono' style='position:absolute;left:68px;bottom:560px;font-size:24px;color:rgba(255,255,255,.92)'>{top}</div>"
             f"<div class='light' style='position:absolute;left:62px;right:72px;bottom:430px;font-size:112px;color:#fff'>{html.escape(post['room'])}</div>"
             f"<div style='position:absolute;left:68px;width:944px;bottom:396px;height:1.5px;background:rgba(255,255,255,.85)'></div>"
             f"<div style='position:absolute;left:68px;bottom:384px;width:1.5px;height:24px;background:#fff'></div><div style='position:absolute;left:1010px;bottom:384px;width:1.5px;height:24px;background:#fff'></div>"
             f"<div style='position:absolute;left:68px;right:72px;bottom:250px;font-size:38px;line-height:1.3;font-weight:300;color:rgba(255,255,255,.96)'>{text}</div>")
    return page(inner, w=sw, h=sh), (sw, sh)


RENDER = {'cover': slide_cover, 'photo': slide_photo, 'crop': slide_crop, 'paper': slide_paper,
          'materials': slide_materials, 'plan': slide_plan, 'house': slide_house, 'story': slide_story,
          'price_cover': slide_price_cover, 'price_step': slide_price_step, 'pair': slide_pair, 'budget': slide_budget, 'price_story': slide_price_story}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('spec')
    ap.add_argument('--out', default=None)
    ap.add_argument('--src', default=str(ROOT / 'maltsevo-floor1' / 'img'))
    ap.add_argument('--chrome', default='/usr/bin/google-chrome')
    a = ap.parse_args()
    post = json.load(open(a.spec, encoding='utf-8'))
    out = Path(a.out or (ROOT / 'assets' / 'img' / 'instagram' / post['id']))
    out.mkdir(parents=True, exist_ok=True)
    src = Path(a.src)
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        br = p.chromium.launch(executable_path=a.chrome, args=['--allow-file-access-from-files'])
        pg = br.new_page(viewport={'width': W, 'height': H}, device_scale_factor=1)
        files = []
        for i, s in enumerate(post['slides'] + post.get('stories', []), 1):
            res = RENDER[s['type']](s, post, src)
            doc, size = (res if isinstance(res, tuple) else (res, (W, H)))
            pg.set_viewport_size({'width': size[0], 'height': size[1]})
            tmp = out / '_slide.html'
            tmp.write_text(doc, encoding='utf-8')
            pg.goto(tmp.as_uri())
            pg.evaluate('document.fonts.ready')
            pg.wait_for_timeout(150)
            png = pg.screenshot(type='png')
            name = (f"story{i - len(post['slides']):02d}.jpg" if s['type'].endswith('story') else f"{i:02d}.jpg")
            Image.open(io.BytesIO(png)).convert('RGB').save(out / name, 'JPEG', quality=92, subsampling=0)
            files.append(name)
            tmp.unlink()
        br.close()
    print(json.dumps({'out': str(out), 'files': files}, ensure_ascii=False))


if __name__ == '__main__':
    main()
