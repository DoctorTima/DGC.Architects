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
  story     — сторис 1080×1920: рендер + строка текста
Размер ленты 1080×1350 (4:5), сторис 1080×1920.
"""
import argparse, base64, html, io, json, os, sys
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
    tag = f"{post['series']} · {post['num']} · {post['room']}"
    return page(f"<img class='full' src='{data_uri(img)}'><div class='tag mono'>{html.escape(tag)}</div>")


def slide_photo(s, post, src):
    img = fit_cover(Image.open(src / s['src']), W, H, tuple(s.get('focus', (0.5, 0.5))))
    return page(f"<img class='full' src='{data_uri(img)}'>")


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
             f"<div class='on mono kick' style='left:56px;top:140px'>{html.escape(s.get('kicker', post['series'] + ' · ' + post['num']))}</div>"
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
    from PIL import ImageFilter
    plan = Image.open(PLAN_PNG).crop(PLAN['bbox'])
    alpha = plan.split()[3].filter(ImageFilter.MaxFilter(3))
    bg = Image.new('RGBA', plan.size, (27, 27, 25, 0)); bg.putalpha(alpha)
    buf = io.BytesIO(); bg.save(buf, 'PNG')
    plan_uri = 'data:image/png;base64,' + base64.b64encode(buf.getvalue()).decode()
    pw = 968; scale = pw / plan.width; ph = int(plan.height * scale)
    ox, oy = 56, 572
    zones = []
    for z in s['zones']:
        x0, y0 = plan_px(z[0], z[3], scale, ox, oy)
        x1, y1 = plan_px(z[2], z[1], scale, ox, oy)
        zones.append(f"<div class='on' style='left:{x0:.0f}px;top:{y0:.0f}px;width:{x1 - x0:.0f}px;height:{y1 - y0:.0f}px;background:rgba(140,45,62,.16)'></div>")
    labels = []
    for key, (name, (lx, ly)) in ROOMS_F1.items():
        x, y = plan_px(lx, ly, scale, ox, oy)
        cur = key == s.get('room_key')
        labels.append(f"<div class='on mono' style='left:{x:.0f}px;top:{y:.0f}px;transform:translate(-50%,-50%);font-size:{17 if cur else 14}px;"
                      f"color:{ACCENT if cur else INK3};white-space:nowrap'>{name}</div>")
    facts = s.get('facts', [])
    inner = (edge_words(post, top=-260) + head(f"Журнал · {post['series']}") +
             f"<div class='on mono kick' style='left:56px;top:140px'>{html.escape(post['series'] + ' · ' + post['num'] + ' · ' + s.get('kicker', 'Где это в доме'))}</div>"
             f"<div class='on light' style='left:50px;top:178px;font-size:96px'>{html.escape(post['room'])}</div>"
             + facts_table(facts, 56, 316, 968) +
             f"<div class='on' style='left:{ox}px;top:{oy - 10}px;width:{pw}px;height:{ph + 20}px;background:{PAPER}'></div>"
             + ''.join(zones) +
             f"<img class='on' src='{plan_uri}' style='left:{ox}px;top:{oy}px;width:{pw}px;height:{ph}px'>"
             + ''.join(labels) +
             f"<div class='on mono ann' style='left:56px;top:{oy + ph + 18}px;background:{PAPER}'>План первого этажа. Выделено: {html.escape(s.get('zone_name', post['room'].lower()))}</div>"
             + ruler_block(post, H - 156) +
             f"<div class='on mono' style='left:56px;top:{H - 66}px;font-size:16px;color:{ACCENT}'>{html.escape(s.get('next', ''))}</div>")
    return page(inner)


def slide_story(s, post, src):
    sw, sh = 1080, 1920
    img = fit_cover(Image.open(src / s['src']), sw, sh, tuple(s.get('focus', (0.5, 0.5))))
    top = html.escape(s.get('top', f"{post['series']} · {post['num']}"))
    text = html.escape(s.get('text', ''))
    word = html.escape(post['series'].upper())
    inner = (f"<img class='full' src='{data_uri(img)}'>"
             f"<div style='position:absolute;right:-30px;top:-60px;writing-mode:vertical-rl;white-space:nowrap;font-family:Dela,sans-serif;font-size:250px;line-height:1;"
             f"color:transparent;-webkit-text-stroke:1.6px rgba(255,255,255,.42)'>{word} {word}</div>"
             f"<div style='position:absolute;left:0;right:0;top:0;height:260px;background:linear-gradient(to bottom,rgba(18,14,10,.45),rgba(18,14,10,0))'></div>"
             f"<div style='position:absolute;left:64px;top:120px;font:600 30px/1 Plex,sans-serif;color:#fff'>DGC<span style='font-weight:400'>.Architects</span></div>"
             f"<div style='position:absolute;left:0;right:0;bottom:0;height:820px;background:linear-gradient(to top,rgba(18,14,10,.74),rgba(18,14,10,0))'></div>"
             f"<div class='mono' style='position:absolute;left:68px;bottom:560px;font-size:24px;color:rgba(255,255,255,.92)'>{top}</div>"
             f"<div class='light' style='position:absolute;left:62px;right:72px;bottom:430px;font-size:112px;color:#fff'>{html.escape(post['room'])}</div>"
             f"<div style='position:absolute;left:68px;width:944px;bottom:396px;height:1.5px;background:rgba(255,255,255,.85)'></div>"
             f"<div style='position:absolute;left:68px;bottom:384px;width:1.5px;height:24px;background:#fff'></div><div style='position:absolute;left:1010px;bottom:384px;width:1.5px;height:24px;background:#fff'></div>"
             f"<div style='position:absolute;left:68px;right:72px;bottom:250px;font-size:38px;line-height:1.3;font-weight:300;color:rgba(255,255,255,.96)'>{text}</div>")
    return page(inner, w=sw, h=sh), (sw, sh)


RENDER = {'cover': slide_cover, 'photo': slide_photo, 'crop': slide_crop, 'paper': slide_paper,
          'materials': slide_materials, 'plan': slide_plan, 'story': slide_story}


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
            name = (f"story{i - len(post['slides']):02d}.jpg" if s['type'] == 'story' else f"{i:02d}.jpg")
            Image.open(io.BytesIO(png)).convert('RGB').save(out / name, 'JPEG', quality=92, subsampling=0)
            files.append(name)
            tmp.unlink()
        br.close()
    print(json.dumps({'out': str(out), 'files': files}, ensure_ascii=False))


if __name__ == '__main__':
    main()
