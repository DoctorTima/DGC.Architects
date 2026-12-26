import json, html
from pathlib import Path

P = Path('/home/claude/dgc.architects/tools/instagram/posts')
WEEK = '28 декабря – 3 января'
WEEK_SHORT = '28.12–03.01'
posts = {p: json.load(open(P / f'{p}.json', encoding='utf-8')) for p in ['ws04-gostinaya', 'ws05-kuhnya', 'ws06-spalnya']}
REEL_ID = 'ws45-gostinaya-kuhnya'
REEL_CAPTION = json.load(open(f'/home/claude/dgc.architects/tools/instagram/reels/{REEL_ID}.caption.json', encoding='utf-8'))['caption']
PENDING = {'ws06-spalnya'}   # кадры этой части ещё не собраны

# n, day, time, kind, title, key
plan = [
    (1, 'Пн 28.12', '20:00', 'Карусель · 7 слайдов', 'Ваби-саби 04 — гостиная', 'ws04-gostinaya'),
    (2, 'Пн 28.12', '21:00', 'Сторис', 'Гостиная уже в ленте', 'ws04-gostinaya:story'),
    (3, 'Ср 30.12', '12:30', 'Карусель · 6 слайдов', 'Ваби-саби 05 — кухня', 'ws05-kuhnya'),
    (4, 'Ср 30.12', '13:30', 'Сторис', 'Кухня уже в ленте', 'ws05-kuhnya:story'),
    (5, 'Чт 31.12', '09:00', 'Рилс · 17 с', 'Из гостиной в кухню без порога', 'reel'),
    (6, 'Вс 03.01', '20:00', 'Карусель · 7 слайдов', 'Ваби-саби 06 — спальня · ждёт кадры', 'ws06-spalnya'),
    (7, 'Вс 03.01', '21:00', 'Сторис', 'Спальня уже в ленте · ждёт кадры', 'ws06-spalnya:story'),
]

e = html.escape


def thumb(key):
    if key == 'reel':
        return f'img/{REEL_ID}-cover.jpg'
    k, _, st = key.partition(':')
    if k in PENDING:
        return f'img/{k}/plan.jpg'
    return f'img/{k}/story01.jpg' if st else f'img/{k}/01.jpg'


rows = ''.join(
    f"<a class='row' href='#p{n}'><span class='n'>{n}</span><span class='when'><b>{d}</b> {t}</span>"
    f"<span class='what'><span class='k'>{e(kind)}</span>{e(title)}</span><img src='{thumb(key)}' alt='' loading='lazy'></a>"
    for n, d, t, kind, title, key in plan)


def caption_block(text):
    first, _, rest = text.partition('\n')
    return (f"<div class='cap'><b>dgc.architects</b> {e(first)}<details><summary>ещё</summary>"
            f"<div class='rest'>{e(rest.strip())}</div></details></div>")


TAG_NOTE = ("<p class='note'>Отметки марок по правилу 25.12: @official_divan.ru, @maytoni, @korting_russia и @finex_handcrafted_floors. "
            "Профили я открыл 26.12 в Instagram, это официальные аккаунты (41 тыс., 22 тыс. и 39 тыс. подписчиков, ссылки на maytoni.de, korting.ru, finexfloors.ru). "
            "«Риббл 5» в бежевом букле и паркет «Эстейт NEW brushed» есть на сайтах. У вытяжки Korting KHC 35969 DX страница модели есть, наличие сверю перед постановкой. Если модели не окажется в продаже, отметку уберу. "
            "Метки на фото поставлю на те слайды, где вещь видна.</p>"
            "<p class='note'>Место «Московская область» Buffer нашему каналу не ставит. Добавлю его вручную после выхода, как 25.12.</p>")


def post_card(n, d, t, kind, title, key):
    if key == 'reel':
        media = ("<div class='phone tall'><div class='ph-head'><i></i><b>dgc.architects</b><span>и plxrgram</span></div>"
                 f"<video src='img/{REEL_ID}.mp4' poster='img/{REEL_ID}-cover.jpg' controls playsinline preload='none'></video></div>")
        side = (f"<p class='k'>Текст рилса · {len(REEL_CAPTION)} знаков</p><pre>{e(REEL_CAPTION)}</pre>"
                "<p class='note'>Монтаж по правилам 25.12: без наездов и растворений, прямые склейки на долю музыки, титр стоит и меняется вместе со склейкой. "
                "Общий план и крупный чередуются: гостиная, рельеф стены, лампы, проём в кухню, вытяжка, окно, мойка, барная стойка. "
                "Камеру я не двигаю: для честного проезда нужна глубина из 3D-сцены Мальцева, она на ПК.</p>"
                "<p class='note'>Музыка своя, 17 с: кото по пентатонике ре минор, тёплая подкладка, пиццикато на склейках. Перед каждой склейкой короткий затакт, звук приходит раньше картинки. "
                "Собрана кодом из GeneralUser GS (свободная лицензия), −14 LUFS. Я её не слышу, проверял по графику. Включи звук и скажи, подходит ли.</p>"
                "<p class='note'>Прошлый рилс смотрели в среднем 3,1 с из 14. Поэтому первый кадр самый сильный и стоит 2,7 с вместе с крючком.</p>")
        return section(n, d, t, kind, title, media, side)
    k, _, st = key.partition(':')
    p = posts[k]
    if k in PENDING:
        if st:
            sto = p['stories'][0]
            side = (f"<p class='k'>Сторис через час после поста</p><p>Кадр спальни (вид 2) с подписью: «{e(sto['text'])}».</p>"
                    "<p class='note'>Соберу вместе с каруселью, когда будут кадры.</p>")
            return section(n, d, t, kind, title, "<div class='phone tall wait'><p>Сторис 06<br>ждёт кадры второго этажа</p></div>", side)
        media = (f"<div class='phone'><div class='ph-head'><i></i><b>dgc.architects</b><span>и plxrgram</span></div>"
                 f"<img class='one' src='img/{k}/plan.jpg' alt='План второго этажа, спальня выделена' loading='lazy'>"
                 f"{caption_block(p['caption'])}</div>")
        order = ''.join(f"<li>{e(s.get('alt', s['type']))}</li>" for s in p['slides'])
        side = ("<p class='note warn'>Кадры спальни этому запуску недоступны: папка Telegram Desktop не подключилась к задаче. "
                "Перенести их через облачную песочницу Higgsfield мне не дал авто-режим. Готовы текст, порядок слайдов и план. Карусель соберу, как только папка откроется.</p>"
                f"<p class='k'>Слайды по порядку</p><ol class='ord'>{order}</ol>"
                f"<p class='k'>Текст поста · {len(p['caption'])} знаков</p><pre>{e(p['caption'])}</pre>"
                "<p class='note'>Марки спальни: Creatica (кровать «Либерти», ткань «Бокс 2»), Диван.ру (тумбы «Мекку»), Dantone Home (лампы «Минна»). "
                "Ники Creatica и Dantone Home найду и проверю перед сборкой. Люстру и зеркало с Ozon по марке не называю.</p>")
        return section(n, d, t, kind, title, media, side)
    if st:
        sto = p['stories'][0]
        media = f"<div class='phone tall'><img src='img/{k}/story01.jpg' alt='Сторис: {e(p['room'])}' loading='lazy'></div>"
        side = (f"<p class='k'>Сторис через час после поста</p><p>Кадр со своей подписью: «{e(sto['text'])}».</p>"
                "<p class='note'>Строку аккаунта сверху Instagram рисует поверх кадра, логотип стоит ниже неё. Кнопку «поделиться публикацией» и опрос сервисы ставить не дают, их можно добавить в приложении.</p>")
        return section(n, d, t, kind, title, media, side)
    allf = sorted(f.name for f in Path(f'img/{k}').glob('0*.jpg'))
    pairs = list(zip(allf, p['slides']))
    files = [f for f, _ in pairs]
    slides = ''.join(f"<img src='img/{k}/{f}' alt='{e(s.get('alt', ''))}' loading='lazy'>" for f, s in pairs)
    dots = ''.join('<i></i>' for _ in files)
    media = (f"<div class='phone'><div class='ph-head'><i></i><b>dgc.architects</b><span>и plxrgram</span></div>"
             f"<div class='car' id='c{n}'>{slides}</div><div class='dots'>{dots}</div>"
             f"<div class='ph-nav'><button data-c='c{n}' data-d='-1' aria-label='Назад'>‹</button><span id='c{n}n'>1 / {len(files)}</span><button data-c='c{n}' data-d='1' aria-label='Вперёд'>›</button></div>"
             f"{caption_block(p['caption'])}</div>")
    strip = ''.join(f"<figure><img src='img/{k}/{f}' alt='' loading='lazy'><figcaption>{i + 1}</figcaption></figure>" for i, f in enumerate(files))
    side = (f"<p class='k'>Слайды</p><div class='strip'>{strip}</div>"
            f"<p class='k'>Текст поста · {len(p['caption'])} знаков</p><pre>{e(p['caption'])}</pre>" + TAG_NOTE +
            "<p class='note'>Соавтор — @plxrgram, как у 01–03.</p>")
    return section(n, d, t, kind, title, media, side)


def section(n, d, t, kind, title, media, side):
    return (f"<section class='post' id='p{n}'><div class='ph-col'>{media}</div><div class='side'>"
            f"<p class='kick'>{n} · {e(d)}, {t} · {e(kind)}</p><h2>{e(title)}</h2>{side}</div></section>")


cards = ''.join(post_card(*x) for x in plan)

findings = [
    ('Подписчики', '55, как и 21 декабря. Новых подписок с постов ноль (Buffer, Follows = 0 у всех). За 7 дней 1 306 просмотров, 44 % из них не подписчики, 211 зрителей, 91 взаимодействие, 31 заход в профиль, 1 переход по ссылке. За 30 дней 1 861 просмотр и 66 заходов в профиль.'),
    ('Лучший пост', '01 кабинет: 381 просмотр, охват 117, 23 реакции, 2 комментария, 2 репоста. Первая часть серии, самый светлый кадр на обложке и Влад в соавторах.'),
    ('Худший пост', 'Реконструкция 22.12: 225 просмотров, охват 76, 9 реакций, 2 комментария. Без соавтора, на слайдах суммы и схемы вместо чистого кадра. SCANDI 25.12 за первые сутки набрал 117 просмотров и 3 комментария, судить рано.'),
    ('Рилс 24.12', 'Самый широкий охват недели, 130, но смотрят в среднем 3,1 с из 14,3: уходят на втором кадре. В новом рилсе крючок стоит на самом сильном кадре 2,7 с.'),
    ('Сохранения', 'Ноль у всех постов. В текст гостиной добавлен призыв сохранить серию, на каждом посте есть план «Где это в доме».'),
    ('Сторис', 'Стабильно 25–29 просмотров. Это подписчики, новых людей сторис не приводят.'),
    ('Сетка', 'По этой задаче ваби-саби выходит трижды в неделю: пн, ср, вс и рилс в чт. В общей сетке от 26.12 ваби-саби остаётся только в воскресенье. Тогда 03.01 выходит гостиная, кухня 10.01, спальня 17.01, а пн и ср занимают SCANDI и SLAVIC из своих серий. Выбор за тобой, вариант Б ниже.'),
]
fnd = ''.join(f"<div class='f'><p class='k'>{e(a)}</p><p>{e(b)}</p></div>" for a, b in findings)

need = [
    'Ответить в чате: «ок» или правки по номерам, например «3 — другая обложка», «5 — другая музыка».',
    'Выбрать сетку: А — как на странице, Б — только воскресенье по общей сетке 26.12 (тогда ставлю одну гостиную на 03.01).',
    'Спальня 06: папки Telegram Desktop, VABI SABI и DGC_Render к этому запуску не подключились. Открой их задаче заново в приложении Claude на ПК (или напиши «разрешаю», и я попрошу доступ). Тогда соберу 06 и покажу до воскресенья.',
    'Мастер-санузел 08: финалы в «Загрузках», эта папка задаче не подключена. Разреши её или переложи 8 файлов в Telegram Desktop.',
    'Послушать музыку рилса (пункт 5): я её не слышу.',
    'По-прежнему ждут ответа: согласие заказчицы, предупредить Влада о приглашениях в соавторы, где жить списку со ссылками и ценами.',
]
needs = ''.join(f"<li>{e(x)}</li>" for x in need)

variant_b = ("<section class='need'><p class='kick'>Вариант Б · общая сетка от 26.12</p>"
             "<p>Вс 03.01, 20:00 — Ваби-саби 04, гостиная (эта карусель) и сторис в 21:00. Кухня уходит на 10.01, спальня на 17.01, рилс на январь. "
             "Пн и ср по общей сетке занимают SCANDI, рилс «Чертёж → дом», и SLAVIC, рилс «День и вечер». Они собраны в своих чатах и ждут твоего «ок» там. У SLAVIC кадры ещё надо заменить.</p></section>")

page = f"""<!DOCTYPE html>
<html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Instagram DGC.Architects — неделя {WEEK}</title>
<meta name="claude:search" content="Страница утверждения недели публикаций в Instagram для архитектурной студии: расписание, превью каруселей как в телефоне, тексты постов, сторис и рилс. Стиль архитектурного журнала: светлая бумага, тонкие линии, моноширинные подписи. Контент-план, сетка публикаций, approval board.">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400&family=IBM+Plex+Sans:wght@300;400;600&family=Dela+Gothic+One&display=swap&subset=cyrillic" rel="stylesheet">
<style>
:root{{color-scheme:light;--paper:#EFEEEA;--surface:#F7F6F3;--ink:#1B1B19;--ink2:#44443F;--ink3:#6A6963;--rule:#CBC9C2;--rule2:#A9A7A0;--acc:#8C2D3E;--blue:#44596E}}
:root[data-theme=dark]{{color-scheme:dark;--paper:#1B1B19;--surface:#242421;--ink:#EFEEEA;--ink2:#D6D4CE;--ink3:#A9A7A0;--rule:#3A3A36;--rule2:#5A5953;--acc:#D07A8A;--blue:#9DB3C9}}
@media (prefers-color-scheme:dark){{:root:not([data-theme=light]){{color-scheme:dark;--paper:#1B1B19;--surface:#242421;--ink:#EFEEEA;--ink2:#D6D4CE;--ink3:#A9A7A0;--rule:#3A3A36;--rule2:#5A5953;--acc:#D07A8A;--blue:#9DB3C9}}}}
*{{box-sizing:border-box;min-width:0}}
body{{margin:0;background:var(--paper);color:var(--ink);font:300 17px/1.6 "IBM Plex Sans",system-ui,sans-serif;overflow-x:clip}}
.wrap{{max-width:1240px;margin:0 auto;padding:0 clamp(16px,3.2vw,48px);position:relative;z-index:1}}
.k,.kick,.mono{{font:400 12.5px/1.5 "IBM Plex Mono",monospace;letter-spacing:.04em;text-transform:uppercase;color:var(--ink3);margin:0}}
.kick{{color:var(--acc)}}
h1,h2{{font-weight:300;letter-spacing:-.035em;line-height:1.02;margin:0}}
pre{{white-space:pre-wrap;font:300 15.5px/1.55 "IBM Plex Sans",sans-serif;background:var(--surface);border:1px solid var(--rule);padding:16px 18px;margin:8px 0 18px}}
.note{{font-size:14px;color:var(--ink3);margin:0 0 12px}}
@media (prefers-reduced-motion:reduce){{*,*::before,*::after{{animation:none!important;transition:none!important}}}}
</style></head><body>

<style>
.edges{{position:fixed;top:0;right:-30px;bottom:0;writing-mode:vertical-rl;white-space:nowrap;font:400 190px/1 "Dela Gothic One",sans-serif;color:transparent;-webkit-text-stroke:1.2px var(--rule2);opacity:.45;pointer-events:none;z-index:0;animation:run 60s linear infinite}}
.edges em{{font-style:normal;-webkit-text-stroke-color:var(--acc)}}
@keyframes run{{from{{transform:translateY(0)}}to{{transform:translateY(-50%)}}}}
header{{position:sticky;top:0;z-index:5;background:var(--paper);border-bottom:1px solid var(--ink)}}
header .wrap{{display:flex;align-items:center;justify-content:space-between;height:56px}}
.logo{{font:600 16px/1 "IBM Plex Sans";color:var(--ink)}}.logo b{{color:var(--blue)}}.logo span{{font-weight:400}}
.hero{{padding:56px 0 28px;display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);gap:40px;align-items:end}}
.hero h1{{font-size:clamp(40px,6vw,84px);margin:12px 0 18px}}
.hero p.lead{{font-size:clamp(19px,1.8vw,24px);line-height:1.4;margin:0;max-width:34ch}}
.ask{{border:1px solid var(--ink);padding:20px 22px;background:var(--surface)}}
.ask p{{margin:6px 0 0}} .ask b{{font-weight:600}}
.ruler{{position:relative;height:28px;margin:8px 0 4px}}.ruler::before{{content:"";position:absolute;left:0;right:0;top:13px;height:1px;background:var(--ink)}}
.ruler i{{position:absolute;top:2px;width:1px;height:24px;background:var(--ink)}}.ruler s{{position:absolute;top:10px;height:7px;background:var(--acc)}}
@media(max-width:820px){{.hero{{grid-template-columns:1fr}}}}
</style>
<div class="edges" aria-hidden="true">ВАБИ-САБИ <em>ГОСТИНАЯ</em> ВАБИ-САБИ <em>КУХНЯ</em> ВАБИ-САБИ <em>СПАЛЬНЯ</em> ВАБИ-САБИ <em>ГОСТИНАЯ</em> ВАБИ-САБИ <em>КУХНЯ</em> ВАБИ-САБИ <em>СПАЛЬНЯ</em></div>
<header><div class="wrap"><span class="logo"><b>DGC</b><span>.Architects</span></span><span class="mono">Instagram · неделя {WEEK_SHORT}</span></div></header>
<main class="wrap">
<div class="hero"><div><p class="kick">Ваби-саби · серия по комнатам · 04–06 из 10 · совместно с @plxrgram</p>
<h1>Неделя на утверждение</h1>
<p class="lead">Три карусели, рилс и три сторис. Гостиная, кухня и рилс готовы, спальня ждёт кадры второго этажа. После твоего «ок» в чате всё встанет в Buffer.</p>
<div class="ruler" id="ruler"></div><p class="mono">Серия: 10 частей · вышли 01–03, на этой неделе 04–06</p></div>
<div class="ask"><p class="kick">Как утвердить</p><p><b>Напиши в чате «ок»</b> — ставлю ровно так, как здесь.</p><p>Или правки по номерам: «3 — другая обложка», «5 — другая музыка», «1 — короче текст».</p></div></div>

<style>
.plan{{border-top:1px solid var(--ink);margin:10px 0 56px}}
.row{{display:grid;grid-template-columns:44px 170px minmax(0,1fr) 64px;gap:16px;align-items:center;padding:10px 0;border-bottom:1px solid var(--rule);color:inherit;text-decoration:none}}
.row:hover .what{{color:var(--acc)}}
.row .n{{font:400 13px "IBM Plex Mono";color:var(--acc)}}.row .when b{{font-weight:600}}
.row .what{{font-size:18px}}.row .what .k{{display:block}}
.row img{{width:64px;height:80px;object-fit:cover}}
@media(max-width:640px){{.row{{grid-template-columns:28px minmax(0,1fr) 52px}}.row .when{{grid-column:2}}.row .what{{grid-column:2}}.row img{{grid-row:1/3;grid-column:3;width:52px;height:65px}}}}
</style>
<section class="plan"><p class="k" style="padding:10px 0">Расписание · время московское</p>{rows}</section>

<style>
.post{{display:grid;grid-template-columns:minmax(0,400px) minmax(0,1fr);gap:48px;padding:48px 0;border-top:1px solid var(--ink);scroll-margin-top:70px}}
.post h2{{font-size:clamp(30px,3.4vw,46px);margin:8px 0 22px}}
.phone{{background:#fff;color:#111;border:1px solid var(--rule);font:400 14px/1.4 system-ui,sans-serif}}
.phone.tall img,.phone.tall video{{display:block;width:100%;aspect-ratio:9/16;object-fit:cover;background:#000}}
.ph-head{{display:flex;align-items:center;gap:8px;padding:10px 12px}}.ph-head i{{width:30px;height:30px;border-radius:50%;background:var(--blue);display:block}}.ph-head span{{color:#777}}
.car{{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none}}.car::-webkit-scrollbar{{display:none}}
.car img{{flex:0 0 100%;width:100%;aspect-ratio:4/5;object-fit:cover;scroll-snap-align:start;display:block}}
.dots{{display:flex;justify-content:center;gap:4px;padding:8px 0 2px}}.dots i{{width:6px;height:6px;border-radius:50%;background:#ccc}}.dots i.on{{background:#0095f6}}
.ph-nav{{display:flex;justify-content:space-between;align-items:center;padding:0 12px}}.ph-nav button{{width:44px;height:44px;border:0;background:none;font-size:26px;color:#111}}.ph-nav span{{font:12px "IBM Plex Mono";color:#777}}
.cap{{padding:4px 12px 14px}}.cap b{{font-weight:600}}.cap details{{display:inline}}.cap summary{{display:inline;color:#888;cursor:pointer}}.cap .rest{{white-space:pre-wrap;margin-top:8px}}
.strip{{display:grid;grid-template-columns:repeat(auto-fill,minmax(84px,1fr));gap:8px;margin:8px 0 22px}}
.one{{display:block;width:100%;aspect-ratio:4/5;object-fit:cover}}.wait{{display:grid;place-items:center;aspect-ratio:9/16;background:var(--surface);color:var(--ink3);text-align:center;font:400 13px/1.6 'IBM Plex Mono',monospace;text-transform:uppercase}}.warn{{color:var(--acc)}}.ord{{margin:6px 0 18px;padding-left:20px;font-size:15px}}
.strip figure{{margin:0}}.strip img{{width:100%;aspect-ratio:4/5;object-fit:cover;display:block}}.strip figcaption{{font:11px "IBM Plex Mono";color:var(--ink3);padding-top:2px}}
@media(max-width:820px){{.post{{grid-template-columns:1fr;gap:24px}}.ph-col{{max-width:420px}}}}
</style>
{cards}

<style>
.fnd{{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr));gap:0;border-top:1px solid var(--ink);margin-bottom:48px}}
.f{{padding:18px 20px 18px 0;border-bottom:1px solid var(--rule)}}.f p:last-child{{margin:6px 0 0}}
.need{{border:1px solid var(--ink);padding:22px 26px;margin:0 0 64px;background:var(--surface)}}.need ol{{margin:10px 0 0;padding-left:22px}}.need li{{margin:6px 0}}
footer{{border-top:1px solid var(--ink);padding:18px 0 40px}}
</style>
<section style="padding-top:40px"><p class="kick">Почему так</p><h2 style="font-size:clamp(30px,3.4vw,46px);margin:8px 0 22px">Что показал анализ 26 декабря</h2><div class="fnd">{fnd}</div></section>
{variant_b}<section class="need"><p class="kick">Что нужно от тебя</p><ol>{needs}</ol></section>
</main>
<footer><div class="wrap"><p class="mono">DGC.Architects · журнал · Instagram @dgc.architects. Картинки — визуализации DGC.Architects; интерьер — Владислав Изотов и Тимофей Мельниченко.</p></div></footer>

<script>
{{
const r=document.getElementById('ruler');let h='';for(let i=0;i<=10;i++)h+=`<i style="left:${{i*10}}%"></i>`;h+='<s style="left:31%;width:28%"></s>';r.innerHTML=h;
const upd=c=>{{const i=Math.round(c.scrollLeft/c.clientWidth),n=c.children.length;const lab=document.getElementById(c.id+'n');if(lab)lab.textContent=(i+1)+' / '+n;const d=c.parentElement.querySelectorAll('.dots i');d.forEach((x,j)=>x.classList.toggle('on',j===i));}};
document.querySelectorAll('.car').forEach(c=>{{upd(c);c.addEventListener('scroll',()=>requestAnimationFrame(()=>upd(c)),{{passive:true}});}});
document.querySelectorAll('.ph-nav button').forEach(b=>b.addEventListener('click',()=>{{const c=document.getElementById(b.dataset.c);c.scrollBy({{left:c.clientWidth*+b.dataset.d,behavior:'smooth'}});}}));
document.addEventListener('keydown',e=>{{if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;const c=[...document.querySelectorAll('.car')].find(x=>{{const b=x.getBoundingClientRect();return b.top<innerHeight/2&&b.bottom>innerHeight/2}});if(c)c.scrollBy({{left:c.clientWidth*(e.key==='ArrowRight'?1:-1),behavior:'smooth'}});}});
}}
</script>
</body></html>"""
import sys
out = Path(sys.argv[1]) if len(sys.argv) > 1 else Path('.')
(out / 'index.html').write_text(page, encoding='utf-8')
print(len(page))
