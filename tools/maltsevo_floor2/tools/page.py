import re, json, os, sys
from PIL import Image
V = sys.argv[1] if len(sys.argv) > 1 else '1'; A = open('/home/claude/dgc.architects/posad/index.html', encoding='utf8').read(); css = A[A.find('<style>') + 7:A.find('</style>')]
R = [('hall', 'Лестница и холл', 'Холл'), ('study', 'Кабинет', 'Кабинет'), ('bed', 'Мастер-спальня', 'Спальня'), ('ward', 'Гардеробная', 'Гардеробная'), ('bath', 'Мастер-санузел', 'Санузел')]
T = dict(hall_1='Холл', hall_2='С лестницы', hall_3='Стеклянная перегородка', study_1='Стол у окна', study_2='Стеллаж', study_3='Кресло и торшер', study_4='Шторы раздвинуты', bed_1='Кровать', bed_2='От окна', bed_3='Окно', bed_4='Зеркало и консоль', bed_5='Столик у кровати', ward_1='Стеллаж с подсветкой', ward_2='Шкафы до потолка', ward_3='Шкаф на четыре двери', ward_4='Дверь с зеркалом', bath_1='Тумба и зеркало', bath_2='Душ за стеклом', bath_3='Шкафы в цвет стен', bath_4='Полки у тумбы', bath_5='Дверь в гардеробную', bath_6='Раковина')
TXT = dict(hall='Между холлом и кабинетом стеклянная перегородка. На лестнице высокое окно.', study='Стол во всю ширину комнаты, по бокам от окна ниши с полками.', bed='За кроватью рисунок из трав. На окне римская штора и деревянные жалюзи.', ward='Двери ведут в спальню и в санузел.', bath='Душ за стеклом, шкафы в цвет стен, подсветка под полками и вокруг зеркала.')
ids = list(T); N = {k: i + 1 for i, k in enumerate(ids)}; S = {}
for k in ids:
    a = Image.open(f'fin/{k}.png').convert('RGB'); S[k] = a.size; n = N[k]
    for suf, m, q in (('', 2400, 84), ('_s', 1100, 80)):
        p = f'site/img/{n:02d}{suf}.webp'
        if not os.path.exists(p) or os.path.getmtime(p) < os.path.getmtime(f'fin/{k}.png'): b = a.copy(); b.thumbnail((m, m), Image.LANCZOS); b.save(p, quality=q, method=6)
wh = lambda k: Image.open(f'site/img/{N[k]:02d}.webp').size
def fig(k, cls='', sizes='100vw', style='', pos=''):
    n = N[k]; w, h = wh(k); sw = Image.open(f'site/img/{n:02d}_s.webp').size[0]; t = T[k]
    return f'<figure class="fg {cls}"{f" style={chr(34)}{style}{chr(34)}" if style else ""}><button class="sh" data-n="{n}" aria-label="Открыть крупно: {t}"><img src="img/{n:02d}_s.webp" srcset="img/{n:02d}_s.webp {sw}w, img/{n:02d}.webp {w}w" sizes="{sizes}" width="{w}" height="{h}" alt="{t}" loading="lazy" decoding="async"{f" style={chr(34)}object-position:{pos}{chr(34)}" if pos else ""}></button><figcaption><h3>{t}</h3><a class="to3d" href="#plot" data-view="{k}" aria-label="Показать на макете: {t}">На макете</a></figcaption></figure>'
def row(ks, cls=''):
    s = sum(wh(k)[0] / wh(k)[1] for k in ks); return f'<div class="rw {cls}">' + ''.join(fig(k, '', f'(max-width:800px) {"50vw" if "pair" in cls else "100vw"}, {round(100 * wh(k)[0] / wh(k)[1] / s)}vw', f'flex:{wh(k)[0] / wh(k)[1]:.4f} 1 0') for k in ks) + '</div>'
full = lambda k, pos='50% 50%': fig(k, 'full cut', '100vw', '', pos)
head = lambda i: f'\n<header class="ch" id="{i}"><h2>{dict((a, b) for a, b, c in R)[i]}</h2><p>{TXT[i]}</p></header>\n'
body = head('hall') + full('hall_1', '50% 70%') + row(['hall_2', 'hall_3']) + head('study') + full('study_1', '50% 62%') + row(['study_2', 'study_3']) + full('study_4') + head('bed') + full('bed_1', '50% 78%') + row(['bed_2', 'bed_3']) + row(['bed_4', 'bed_5']) + head('ward') + row(['ward_1', 'ward_2', 'ward_3', 'ward_4'], 'pair four') + head('bath') + row(['bath_1', 'bath_5'], 'pair') + row(['bath_2', 'bath_3', 'bath_4'], 'mix') + full('bath_6')
h = Image.open('fin/bed_1.png').convert('RGB'); w0, h0 = h.size; h = h.crop((0, round(h0 * .285), w0, round(h0 * .955))); h.resize((2400, round(2400 * h.height / h.width)), Image.LANCZOS).save('site/img/hero.webp', quality=84, method=6); h.resize((1200, round(1200 * h.height / h.width)), Image.LANCZOS).save('site/img/hero_s.webp', quality=80, method=6); hw, hh = Image.open('site/img/hero.webp').size
st = json.load(open('web/out/stops.json')); room = {'hall': 'Холл', 'study': 'Кабинет', 'bed': 'Мастер-спальня', 'ward': 'Гардеробная', 'bath': 'Мастер-санузел'}
for s in st: s['n'] = N[s['id']]; s['t'] = T[s['id']]; s['r'] = room[s['id'].split('_')[0]]
json.dump(st, open('site/models/stops.json', 'w'), ensure_ascii=False)
strip = ''.join(f'<button data-view="{k}"><img src="img/{N[k]:02d}_s.webp" alt="" loading="lazy" decoding="async"><span>{N[k]}</span><em>{T[k]}</em></button>' for k in ids)
css += '''
.meta{padding-top:16px}.big{font-size:12.7vw;top:42px;letter-spacing:-.03em}.hero{margin-top:calc(11.6vw - 9px);height:auto}.cover::after{display:none}
.cut .sh img{height:auto;aspect-ratio:3/2;object-fit:cover}.fg.full{margin-bottom:clamp(30px,4vw,64px)}figcaption{padding-top:14px}
.rw{display:flex;gap:8px;margin-bottom:clamp(30px,4vw,64px)}.rw .fg+.fg figcaption{padding-left:14px}.rw figcaption{gap:14px}
.stage{background:#E6E3DC}.stage canvas{cursor:grab}.stage::after{content:"";position:absolute;left:0;top:0;right:0;bottom:0;background:#E6E3DC;opacity:0;pointer-events:none;transition:opacity .2s;z-index:1}.stage.dip::after{opacity:1}
.nm{position:absolute;left:0;top:0;width:0;height:0;pointer-events:auto}.nm b{position:absolute;left:-13px;top:-13px;width:26px;height:26px;border-radius:50%;background:var(--wine);color:#fff;font:500 13px/26px var(--f);text-align:center;box-shadow:0 0 0 1.5px var(--bg);transition:background-color .15s}.nm i{position:absolute;left:0;top:0;width:0;height:0}.nm i::after{content:"";position:absolute;left:-6px;top:-23px;border:6px solid transparent;border-top:0;border-bottom:8px solid var(--wine)}.nm::after{content:"";position:absolute;left:-19px;top:-19px;width:38px;height:38px;border-radius:50%}.nm em{position:absolute;bottom:26px;left:0;transform:translateX(-50%);background:var(--ink);color:var(--bg);font:400 14px/1 var(--f);white-space:nowrap;padding:8px 10px;opacity:0;transition:opacity .15s;pointer-events:none}.nm:hover,.nm:focus-visible{z-index:5}.nm:hover b,.nm:focus-visible b{background:var(--ink)}.nm:hover em,.nm:focus-visible em{opacity:1}
.stage[data-mode=in] .nm b{left:-17px;top:-17px;width:34px;height:34px;line-height:34px;font-size:15px}.stage[data-mode=in] .nm i::after{top:-29px}
.stage[data-mode=in] .orb,.stage:not([data-mode=in]) .ins{display:none}.stage[data-mode=in] .tags .hs{display:none}
.card{background:rgba(239,238,234,.98);display:flex;align-items:stretch;gap:18px;padding:12px 24px 12px 12px;min-width:0;left:var(--pad);bottom:18px}.card[hidden]{display:none}.card .pic{width:168px;padding:0;margin:0;border:0;min-height:0;cursor:zoom-in;background:#dedcd5}.card .pic img{width:100%;height:126px;object-fit:cover}.card .pic[hidden]{display:none}.card h3{margin:7px 0 0;font-size:24px}.card p{color:var(--mut);font-size:15px;margin-top:2px}.card .bt{display:flex;margin-top:12px}.card .tx{display:flex;flex-direction:column;justify-content:space-between}.card .bt button{white-space:nowrap}
.ctl{pointer-events:none}.ctl .sg{pointer-events:auto}.stage[data-mode=in] .ctl{display:flex}.stage[data-mode=in] .ctl[hidden]{display:none}
.mini{position:absolute;right:var(--pad);top:18px;width:176px;background:var(--bg);padding:6px;pointer-events:none;z-index:2}.mini[hidden]{display:none}.mini div{position:relative}.mini img{width:100%;height:auto}.mini svg{position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible}
.hint{position:absolute;left:var(--pad);top:18px;z-index:2;font:400 13px/1.4 var(--m);color:var(--mut);pointer-events:none;transition:opacity .5s}.stage[data-mode=in] .hint{background:var(--bg);color:var(--ink);padding:7px 10px}
.stage .poster{object-fit:cover}.stage.live .poster{visibility:hidden;transition:opacity .6s,visibility 0s .6s}.strip{align-items:flex-start}
@media(max-width:800px){.rw{flex-direction:column;gap:22px}.rw .fg{flex:none!important}.rw .fg+.fg figcaption{padding-left:var(--pad)}.rw.pair{display:grid;grid-template-columns:1fr 1fr;gap:18px 6px}.rw.pair .fg+.fg figcaption{padding-left:12px}.rw.pair .to3d{display:none}.rw.pair .sh img{object-fit:cover;aspect-ratio:.89}.rw.four .sh img{aspect-ratio:.55}.rw.pair figcaption{padding-left:12px;padding-right:8px}.cut .sh img{aspect-ratio:auto}.mini{display:none}.hint{display:none}.card{left:0;bottom:0;right:0;gap:12px;padding:10px 12px 10px 10px;padding-bottom:calc(10px + env(safe-area-inset-bottom))}.card .pic{width:112px}.card .pic img{height:96px}.card h3{font-size:19px;margin-top:4px}.card p{font-size:14px}.card .bt{margin-top:8px}.card .bt button{margin-right:6px;padding:0 12px}.stage[data-mode=in] .ctl{display:none}.nm b{left:-11px;top:-11px;width:22px;height:22px;font-size:12px;line-height:22px}.nm i::after{top:-19px;left:-5px;border-width:0 5px 7px}}
@media(max-width:700px){.big{font-size:12.9vw;top:44px;letter-spacing:-.035em}.hero{width:100%;margin:calc(11.5vw - 2px) 0 0;height:112vw;object-fit:cover;object-position:38% 60%}.meta span:nth-child(2){display:inline}}
@media(pointer:coarse){.stage:not(.fs) .nm,.stage:not(.fs) .hs{pointer-events:auto}.stage.fs .mini{display:none}}
@media(max-height:500px) and (min-width:560px){.card .pic{width:110px}.card .pic img{height:84px}}
'''
nav = ''.join(f'<a href="#{i}">{c}</a>' for i, b, c in R)
html = f'''<!doctype html>
<html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover"><meta name="color-scheme" content="light"><meta name="theme-color" content="#EFEEEA"><meta name="robots" content="noindex,nofollow">
<title>Ваби-саби. Мальцево, второй этаж</title><meta name="description" content="Лестница и холл, кабинет, мастер-спальня, гардеробная и санузел. Визуализации и макет, который можно покрутить.">
<meta property="og:title" content="Ваби-саби. Мальцево, второй этаж"><meta property="og:description" content="Визуализации и макет, который можно покрутить. DGC.Architects"><meta property="og:type" content="website"><meta property="og:url" content="https://doctortima.github.io/DGC.Architects/maltsevo-floor2/"><meta property="og:image" content="https://doctortima.github.io/DGC.Architects/maltsevo-floor2/img/share.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' fill='%23EFEEEA'/%3E%3Cpath d='M3 17 16 8l13 9v9H3z' fill='%238C2D3E'/%3E%3C/svg%3E">
<style>{css}</style></head>
<body>
<header class="bar"><a class="lg" href="#top"><i>DGC.</i>Architects</a><nav aria-label="Разделы"><a href="#plot">Макет</a>{nav}</nav></header>
<main id="top">
<section class="cover"><div class="meta"><span>Мальцево</span><span>Второй этаж</span></div>
<h1 class="big" aria-label="Ваби-саби"><span>ВАБИ-САБИ</span></h1><img class="hero" src="img/hero.webp" srcset="img/hero_s.webp 1200w, img/hero.webp 2400w" sizes="(max-width:700px) 190vw, 100vw" width="{hw}" height="{hh}" alt="Мастер-спальня: кровать, на стене рисунок из трав, над кроватью люстра" fetchpriority="high"></section>
<section class="plot" id="plot"><header class="ch"><h2>Макет</h2><p>Номера показывают, откуда сделаны визуализации. Нажмите на номер, чтобы встать в эту точку.</p></header>
<div class="stage" id="stage" data-mode="orbit"><picture><source media="(max-width:700px)" srcset="img/plot_m.webp"><img class="poster" src="img/plot.webp" alt="Макет части второго этажа без потолка" width="1800" height="900"></picture><div class="tags" id="tags"></div>
<div class="ld" id="ld"><span>Макет загружается</span><i><b></b></i></div><div class="hint" id="hint"></div>
<figure class="mini" id="mini" hidden><div><img src="img/plan.webp" alt="" width="456" height="660"><svg viewBox="0 0 760 1100" aria-hidden="true"><path fill="#8C2D3E" fill-opacity=".35"/><circle r="26" fill="#8C2D3E" stroke="#EFEEEA" stroke-width="8"/></svg></div></figure>
<div class="card" id="card" hidden><button class="pic" data-a="open" aria-label="Открыть визуализацию крупно"><img alt=""></button><div class="tx"><div><b></b><h3></h3><p></p></div><div class="bt"><button data-a="prev" aria-label="Предыдущая точка">←</button><button data-a="next" aria-label="Следующая точка">→</button><button data-a="exit">К макету</button></div></div></div>
<button class="spin" data-a="full"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M20 12a8 4 0 0 1-8 4 8 4 0 0 1-8-4 8 4 0 0 1 14-2.6M18 5v4.6h-4.6" fill="none" stroke="currentColor" stroke-width="1.6"/></svg><i>Крутить макет</i><em>Закрыть</em></button>
<div class="ctl" id="ctl" hidden><div class="sg orb" role="group" aria-label="Что показать на макете"><button data-a="t-pin" aria-pressed="true">Виды</button><button data-a="t-obj" aria-pressed="false">Помещения</button></div><div class="sg orb"><button data-a="top" aria-pressed="false">Сверху</button></div><span class="sp"></span><div class="sg ic"><button class="orb" data-a="left" aria-label="Повернуть влево">↺</button><button class="orb" data-a="right" aria-label="Повернуть вправо">↻</button><button class="orb" data-a="in" aria-label="Ближе">+</button><button class="orb" data-a="out" aria-label="Дальше">−</button><button data-a="full" class="fsb">Во весь экран</button></div></div></div>
<div class="strip" id="strip" aria-label="Все точки">{strip}</div></section>
{body}
</main>
<footer class="wrap ft"><span class="lg"><i>DGC.</i>Architects</span><span>Интерьер: Владислав Изотов, Тимофей Мельниченко</span><span>Визуализация: DGC.Architects, 2026</span><a href="https://dgcarh.com">dgcarh.com</a></footer>
<div class="lb" id="lb" role="dialog" aria-modal="true" aria-label="Визуализация крупно" hidden><img alt=""><p></p><button class="x" aria-label="Закрыть">✕</button><button class="pv" aria-label="Предыдущая">←</button><button class="nx" aria-label="Следующая">→</button></div>
<script type="module" src="app.js?v={V}"></script></body></html>'''
open('site/index.html', 'w', encoding='utf8').write(html)
P = open('/home/claude/dgc.architects/posad/app.js', encoding='utf8').read(); LB = P[P.find('// ---------- просмотр крупно'):P.find('// ---------- макет участка')].replace("document.body.style.overflow = ''; if (back) back.focus();", "document.body.style.overflow = $('.stage.fs') ? 'hidden' : ''; if (back) back.focus({ preventScroll: true });")
js = '''// Мальцево, второй этаж: страница. Макет лежит отдельным модулем; если он не запустился, визуализации остаются.
const V = '%s';
const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches, COARSE = matchMedia('(pointer: coarse)').matches;

// ---------- масштаб страницы выключен: у макета и у крупного кадра свой масштаб
['gesturestart', 'gesturechange'].forEach((k) => document.addEventListener(k, (e) => e.preventDefault(), { passive: false }));
document.addEventListener('touchmove', (e) => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
addEventListener('wheel', (e) => { if (e.ctrlKey) e.preventDefault(); }, { passive: false });

// ---------- разделы в шапке
(() => { const L = $$('.bar nav a').map((a) => [a, document.getElementById(a.hash.slice(1))]); let t = 0; const upd = () => { t = 0; let cur = null; for (const q of L) if (q[1] && q[1].getBoundingClientRect().top < innerHeight * .45) cur = q; L.forEach((q) => q[0].classList.toggle('on', q === cur)); };
  addEventListener('scroll', () => { if (!t) t = requestAnimationFrame(upd); }, { passive: true }); })();

''' % V + LB + open('web/src/stage.js', encoding='utf8').read()
open('site/app.js', 'w', encoding='utf8').write(js); print('ok', len(html), len(js))
