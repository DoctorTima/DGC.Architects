import os, sys, json
from PIL import Image
from playwright.sync_api import sync_playwright
F = '/home/claude/f2/fin/'; FONT = 'file:///home/claude/dgc.architects/posad/fonts/'
AR = {}
def im(k, h, box=None):
    p = f'i/{k}.jpg'; a = Image.open(F + k + '.png').convert('RGB')
    if box: a = a.crop([round(b * (a.width if i % 2 == 0 else a.height)) for i, b in enumerate(box)])
    H = round(h * 2.45); 
    if a.height > H: a = a.resize((round(a.width * H / a.height), H), Image.LANCZOS)
    a.save(p, quality=90, subsampling=0, optimize=True); return p, a.width / a.height
css = ''
for f, n, w in (('IBM Plex Sans', 'ibm-plex-sans', 300), ('IBM Plex Sans', 'ibm-plex-sans', 400), ('IBM Plex Sans', 'ibm-plex-sans', 500), ('IBM Plex Mono', 'ibm-plex-mono', 400), ('Dela Gothic One', 'dela-gothic-one', 400)):
    for s, r in (('cyrillic', 'U+0301,U+0400-045F,U+0490-0491,U+2116'), ('latin', 'U+0000-00FF,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212')): css += f"@font-face{{font-family:'{f}';font-weight:{w};src:url('{FONT}{n}-{s}-{w}-normal.woff2') format('woff2');unicode-range:{r}}}\n"
css += '''@page{size:1600px 900px;margin:0}*{box-sizing:border-box;margin:0;padding:0}body{background:#EFEEEA;color:#1B1B19;font:400 20px/1.45 "IBM Plex Sans"}
.p{position:relative;width:1600px;height:900px;overflow:hidden;background:#EFEEEA;break-after:page;page-break-after:always}.p:last-child{break-after:auto;page-break-after:auto}
img{display:block;position:absolute}h2{font-weight:300;font-size:66px;line-height:1.02;letter-spacing:-.02em}h3{font-weight:300;font-size:27px;line-height:1.2;letter-spacing:-.01em}p{color:#55544E;text-wrap:pretty}
.c{position:absolute;top:0;bottom:0;padding:38px 44px 36px 48px;display:flex;flex-direction:column}.c .g{flex:1}.m{font:400 14px/1.4 "IBM Plex Mono";color:#55544E}.m b{font-weight:400;color:#8C2D3E}.lg{font-size:19px}.lg i{font-style:normal;font-weight:500;color:#44596E}
.c h2+p{margin-top:20px}.c h3+p{margin-top:8px}.r{border-top:1px solid #1B1B19;padding-top:12px;display:flex;justify-content:space-between}
.s{position:absolute;left:48px;right:48px;bottom:0;display:flex}.s>div{padding-top:20px}
.big{position:absolute;left:0;right:0;top:46px;text-align:center;font:400 203px/1 "Dela Gothic One";letter-spacing:-.03em;white-space:nowrap}'''
N = [0]; out = []
def foot(sec): return f'<div class="r m"><span>{sec}</span><b>{N[0]:02d}</b></div>'
def solo(k, sec, h='', t='', title=None, side='r', txt=None):
    N[0] += 1; p, a = im(k, 900); w = round(900 * a); col = 1600 - w; left = side == 'r'
    head = f'<h2>{title}</h2>' + (f'<p>{txt}</p>' if txt else '') if title else ''
    out.append(f'<section class="p"><img src="{p}" style="{"right" if left else "left"}:0;top:0;width:{w}px;height:900px"><div class="c" style="{"left" if left else "right"}:0;width:{col}px">{head}<div class="g"></div><h3>{h}</h3>{f"<p>{t}</p>" if t else ""}<div style="height:26px"></div>{foot(sec)}</div></section>')
def row(ks, sec, caps, gap=8, title=None, txt=None, maxh=900):
    N[0] += 1; ims = []; tot = 0
    for k in ks: a = Image.open(F + k + '.png'); tot += a.width / a.height
    H = min(maxh, (1600 - gap * (len(ks) - 1)) / tot); x = 0; html = ''; xs = []
    for k in ks: p, a = im(k, H); w = H * a; html += f'<img src="{p}" style="left:{x:.1f}px;top:0;width:{w:.1f}px;height:{H:.1f}px">'; xs.append((x, w)); x += w + gap
    s = ''
    if 900 - H > 60:
        if title: s = f'<div class="c" style="left:0;right:0;top:{H:.0f}px;padding:20px 48px 24px"><div style="display:grid;grid-template-columns:{xs[1][0]:.0f}px 1fr;align-items:start"><h2 style="font-size:58px">{title}</h2><p style="max-width:62ch;padding-top:9px">{txt}</p></div><div class="g"></div>{foot(sec)}</div>'
        else: s = ''.join(f'<div style="position:absolute;left:{x + (48 if i == 0 else 14):.0f}px;top:{H + 14:.0f}px;width:{w - 60:.0f}px"><h3>{c[0]}</h3><p style="margin-top:2px">{c[1]}</p></div>' for i, ((x, w), c) in enumerate(zip(xs, caps))) + f'<div style="position:absolute;left:48px;right:48px;bottom:20px">{foot(sec)}</div>'
    out.append(f'<section class="p">{html}{s}</section>')
# ---- cover
N[0] += 1; p, a = im('bed_1', 708, (0, .302, 1, .831)); print('cover', a)
out.append(f'<section class="p"><div class="big">ВАБИ-САБИ</div><img src="{p}" style="left:0;top:192px;width:1600px;height:708px;object-fit:cover"><div class="m" style="position:absolute;left:48px;right:48px;top:18px;display:flex;justify-content:space-between"><span style="font:400 19px/1 \'IBM Plex Sans\';color:#1B1B19" class="lg"><i>DGC.</i>Architects</span><span>Мальцево · второй этаж</span></div></section>')
S = 'Лестница и холл'
solo('hall_1', S, 'Холл', 'Двери в тон стен, на лестнице высокое окно.', title='Лестница<br>и холл')
row(['hall_2', 'hall_3'], S, [('С лестницы', 'Верхний марш и перегородка кабинета.'), ('Стеклянная перегородка', 'Шторы закрывают кабинет от холла.')])
S = 'Кабинет'
solo('study_1', S, 'Стол у окна', 'От стены до стены, по бокам ниши с полками.', title='Кабинет', side='l')
solo('study_2', S, 'Стеллаж', 'Книги, лампа и картина с птицами.')
solo('study_3', S, 'Кресло и торшер', 'Место для чтения рядом со столом.', side='l')
solo('study_4', S, 'Шторы раздвинуты', 'За стеклом видно холл и окно на лестнице.')
S = 'Мастер-спальня'
solo('bed_1', S, 'Кровать', 'На стене за ней рисунок из трав.', title='Мастер-<br>спальня', side='l')
solo('bed_3', S, 'Окно', 'Римская штора и деревянные жалюзи.')
solo('bed_4', S, 'Зеркало и консоль', 'Справа от двери в гардеробную.', side='l')
row(['bed_2', 'bed_5'], S, [('От окна', 'Двустворчатая дверь ведёт в гардеробную.'), ('Столик у кровати', 'Лампа и картина над изголовьем.')])
S = 'Гардеробная'
row(['ward_1', 'ward_2', 'ward_3', 'ward_4'], S, [], title='Гардеробная', txt='Стеллаж с подсветкой и шкафы до потолка. С одной стороны дверь в спальню, изнутри на ней зеркало, с другой дверь в санузел.')
S = 'Мастер-санузел'
N[0] += 1; h = ''; x = 1600
for k in ('bath_3', 'bath_2'): p, a = im(k, 900); w = 900 * a; x -= w; h += f'<img src="{p}" style="left:{x:.1f}px;top:0;width:{w:.1f}px;height:900px">'; x -= 8
out.append(f'<section class="p">{h}<div class="c" style="left:0;width:{x + 8:.0f}px;padding-right:28px"><h2 style="font-size:58px">Мастер-<br>санузел</h2><div class="g"></div><h3>Душ за стеклом</h3><p>Напротив шкафы в цвет стен.</p><div style="height:26px"></div>{foot(S)}</div></section>')
row(['bath_1', 'bath_5'], S, [])
solo('bath_4', S, 'Полки у тумбы', 'Подсветка под каждой полкой и под тумбой.', side='l')
solo('bath_6', S, 'Раковина', 'Плетёная вставка под зеркалом, медный смеситель.')
if os.path.exists('i/model.jpg'):
    N[0] += 1; out.append(f'<section class="p"><img src="i/model.jpg" style="right:0;top:0;width:1150px;height:900px;object-fit:cover"><div class="c" style="left:0;width:450px"><h2>Макет</h2><p>Его можно покрутить и встать в любую из 22 точек, откуда сделаны визуализации.</p><p style="margin-top:22px"><a href="https://doctortima.github.io/DGC.Architects/maltsevo-floor2/" style="color:#8C2D3E;text-decoration:none;border-bottom:1px solid #CBC9C2">Открыть макет</a></p><div class="g"></div><p class="m">Интерьер: Владислав Изотов, Тимофей Мельниченко<br>Визуализация: DGC.Architects</p><div style="height:26px"></div>{foot("Мальцево · второй этаж")}</div></section>')
open('p.html', 'w').write(f'<!doctype html><html lang="ru"><meta charset="utf-8"><title>Ваби-саби. Мальцево, второй этаж</title><style>{css}</style><body>{"".join(out)}</body></html>')
dst = '/home/claude/f2/pdf/Ваби-саби_Мальцево_второй_этаж.pdf'
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--allow-file-access-from-files']); pg = b.new_page(viewport=dict(width=1600, height=900)); pg.goto('file:///home/claude/f2/pdf/p.html'); pg.wait_for_load_state('networkidle'); pg.evaluate('document.fonts.ready'); pg.wait_for_timeout(500); pg.pdf(path=dst, width='1600px', height='900px', print_background=True, prefer_css_page_size=True); b.close()
print(N[0], 'pages', os.path.getsize(dst) / 1e6, 'MB')
from pypdf import PdfReader, PdfWriter
from pypdf.generic import RectangleObject
r = PdfReader(dst); w = PdfWriter(clone_from=r)
for q in w.pages: h = float(q.mediabox.height); b = RectangleObject([0, h - 675, 1200, h]); q.mediabox = b; q.cropbox = b
w.add_metadata({'/Title': 'Ваби-саби. Мальцево, второй этаж', '/Author': 'DGC.Architects'}); w.write(dst)
