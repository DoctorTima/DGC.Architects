import json, html
from pathlib import Path

P = Path('/home/claude/dgc.architects/tools/instagram/posts')
posts = {p: json.load(open(P / f'{p}.json', encoding='utf-8')) for p in ['ws01-kabinet', 'ws02-sanuzel', 'ws03-terrasa']}
TAGS = "#dgcarchitects #вабисаби #дизайнинтерьера #загородныйдом #wabisabiinterior"
REEL_CAPTION_OLD = ("7 комнат первого этажа одного дома в стиле ваби-саби: глина, дуб, лён и тёплый свет.\n\n"
                "Каждую комнату разбираем отдельным постом: материалы, детали и место на плане. Прихожая и кухня уже в профиле, в воскресенье — терраса.\n\n"
                "Какую комнату показать подробнее?\n\n"
                "Интерьер — Владислав Изотов @plxrgram и Тимофей Мельниченко\nАрхитектура и визуализация — DGC.Architects\n\n"
                "EN: One wabi-sabi house, seven ground-floor rooms. The room-by-room series is in the profile.\n\n" + TAGS)
REEL_CAPTION = json.load(open('/home/claude/dgc.architects/tools/instagram/reels/ws-trailer.caption.json', encoding='utf-8'))['caption']

# n, day, time, kind, title, key
plan = [
    (1, 'Пн 21.12', '20:00', 'Карусель · 8 слайдов', 'Ваби-саби 01 — кабинет', 'ws01-kabinet'),
    (2, 'Пн 21.12', '21:00', 'Сторис', 'Анонс серии: «Новая серия · 01»', 'ws01-kabinet:story'),
    (3, 'Ср 23.12', '12:30', 'Карусель · 7 слайдов', 'Ваби-саби 02 — гостевой санузел', 'ws02-sanuzel'),
    (4, 'Ср 23.12', '13:30', 'Сторис', 'Санузел уже в ленте', 'ws02-sanuzel:story'),
    (5, 'Чт 24.12', '09:00', 'Рилс · 12 с', 'Один дом — 6 комнат', 'reel'),
    (6, 'Вс 27.12', '20:00', 'Карусель · 9 слайдов', 'Ваби-саби 03 — терраса', 'ws03-terrasa'),
    (7, 'Вс 27.12', '21:00', 'Сторис', 'Терраса с печью-мазанкой', 'ws03-terrasa:story'),
]

e = html.escape


def thumb(key):
    if key == 'reel':
        return 'img/ws-trailer-cover.jpg'
    k, _, st = key.partition(':')
    return f'img/{k}/story01.jpg' if st else f'img/{k}/01.jpg'


rows = ''.join(
    f"<a class='row' href='#p{n}'><span class='n'>{n}</span><span class='when'><b>{d}</b> {t}</span>"
    f"<span class='what'><span class='k'>{e(kind)}</span>{e(title)}</span><img src='{thumb(key)}' alt='' loading='lazy'></a>"
    for n, d, t, kind, title, key in plan)


def caption_block(text):
    first, _, rest = text.partition('\n')
    return (f"<div class='cap'><b>dgc.architects</b> {e(first)}<details><summary>ещё</summary>"
            f"<div class='rest'>{e(rest.strip())}</div></details></div>")


def post_card(n, d, t, kind, title, key):
    if key == 'reel':
        media = ("<div class='phone tall'><div class='ph-head'><i></i><b>dgc.architects</b><span>и plxrgram</span></div>"
                 "<video src='img/ws-trailer.mp4' poster='img/ws-trailer-cover.jpg' controls playsinline muted loop preload='none'></video></div>")
        side = (f"<p class='k'>Текст рилса</p><pre>{e(REEL_CAPTION)}</pre>"
                "<p class='note'>Музыку возьму из библиотеки Instagram через Buffer: спокойный трек без слов. Обложка — первый кадр с крючком «7 комнат первого этажа».</p>")
        return section(n, d, t, kind, title, media, side)
    k, _, st = key.partition(':')
    p = posts[k]
    if st:
        sto = p['stories'][0]
        media = f"<div class='phone tall'><img src='img/{k}/story01.jpg' alt='Сторис: {e(p['room'])}' loading='lazy'></div>"
        side = (f"<p class='k'>Сторис через час после поста</p><p>Кадр со своей подписью: «{e(sto['text'])}».</p>"
                "<p class='note'>Опрос и кнопку «поделиться публикацией» Instagram через сервисы не даёт ставить: если захочешь опрос, добавишь его в приложении за 10 секунд.</p>")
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
            f"<p class='k'>Текст поста · {len(p['caption'])} знаков</p><pre>{e(p['caption'])}</pre>"
            "<p class='note'>План на последнем слайде — прямо из DWG «Листы Мальцево 11.12»: стены залиты, двери, шкафы и мебель как в чертеже, комната выделена. Подпись под планом: «по чертежу В. Изотова и Т. Мельниченко».</p>"
            "<p class='note'>Соавтор — @plxrgram: Instagram пришлёт Владу приглашение, после принятия пост будет и в его профиле.</p>")
    return section(n, d, t, kind, title, media, side)


def section(n, d, t, kind, title, media, side):
    return (f"<section class='post' id='p{n}'><div class='ph-col'>{media}</div><div class='side'>"
            f"<p class='kick'>{n} · {e(d)}, {t} · {e(kind)}</p><h2>{e(title)}</h2>{side}</div></section>")


cards = ''.join(post_card(*x) for x in plan)

findings = [
    ('Наш аккаунт', '55 подписчиков, рост ноль. За 90 дней 622 просмотра: 55 % — сторис, 45 % — рилс DOLINA (250 просмотров, 20 взаимодействий). 69 заходов в профиль, 5 переходов по ссылке.'),
    ('brizzartt', '21 тыс. подписчиков при 77 публикациях и ни одном рилсе. За 6 дней после 15.12 +1 200. Взлетел пост из 5 рендеров одной ванной: 12 тыс. лайков, 106 комментариев, 137 репостов, подпись в две строки.'),
    ('Вывод', 'Комната — отдельный пост, первый слайд — самый сильный чистый рендер без надписей. Поэтому начинаем с кабинета и санузла, прихожую — после пересъёмки.'),
    ('ZROBIM', '242 тыс., 3–4 поста в неделю, 1,7–2,2 тыс. лайков. Длинные журнальные подписи и блок авторов — берём тон и авторов.'),
    ('Время', 'Пн 20:00 и вс 20:00 — вечерние пики (Metricool, Buffer). Ср 12:30 — дневной пик (Buffer, Sprout). Чт 09:00 — лучший утренний слот Buffer, туда рилс. Пятница и суббота у Buffer слабейшие — оставляем пустыми.'),
    ('Сверка с чертежом', 'Планы собраны прямо из DWG «Листы Мальцево 11.12» (те же планы, что на листах электрики). Кухня: мойка у окна, варочная панель и ПММ слева, два холодильника в левом ряду, барная стойка на 2 стула. Мастер-санузел: душ вместо ванны. Гостиная: угловой диван, пуф, тумбы, круглый ковёр. Остальные комнаты с текстами постов совпадают. В тексте кухни (пост 05, не на этой неделе) исправлено про холодильники.'),
    ('Цены и ссылки', 'С 1.09.2025 реклама в Instagram в России запрещена (72-ФЗ), а цена и ссылка на магазин — признаки рекламы по ФАС. Поэтому в постах — модель и производитель («что стоит в комнате»), а полный список со ссылками и ценами — на сайте или в Telegram по ссылке в шапке. Я не юрист.'),
]
fnd = ''.join(f"<div class='f'><p class='k'>{e(a)}</p><p>{e(b)}</p></div>" for a, b in findings)

need = [
    'Разрешить Buffer доступ к @dgc.architects — страница открыта во встроенном браузере.',
    'Ответить в чате: «ок» или правки по номерам (например, «3 — другая обложка», «6 — убрать слайд 5»).',
    'Подтвердить, что заказчица не против публикации рендеров и плана без адреса и имени.',
    'Предупредить Влада: ему придут приглашения в соавторы — их нужно принять в приложении.',
    'Решить, где жить списку «со ссылками и ценами»: страница на dgcarh.com или пост в Telegram DGCArchitects.',
]
needs = ''.join(f"<li>{e(x)}</li>" for x in need)

page = f"""<!DOCTYPE html>
<html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Instagram DGC.Architects — неделя 21–27 декабря</title>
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
<div class="edges" aria-hidden="true">ВАБИ-САБИ <em>КАБИНЕТ</em> ВАБИ-САБИ <em>САНУЗЕЛ</em> ВАБИ-САБИ <em>ТЕРРАСА</em> ВАБИ-САБИ <em>КАБИНЕТ</em> ВАБИ-САБИ <em>САНУЗЕЛ</em> ВАБИ-САБИ <em>ТЕРРАСА</em></div>
<header><div class="wrap"><span class="logo"><b>DGC</b><span>.Architects</span></span><span class="mono">Instagram · неделя 21–27.12</span></div></header>
<main class="wrap">
<div class="hero"><div><p class="kick">Ваби-саби · серия по комнатам · 01–03 из 10 · совместно с @plxrgram</p>
<h1>Неделя на утверждение</h1>
<p class="lead">4 публикации и 3 сторис. После твоего «ок» в чате всё встанет в Buffer и выйдет само.</p>
<div class="ruler" id="ruler"></div><p class="mono">Серия: 10 частей · на этой неделе 01–03</p></div>
<div class="ask"><p class="kick">Как утвердить</p><p><b>Напиши в чате «ок»</b> — ставлю ровно так, как здесь.</p><p>Или правки по номерам: «3 — другая обложка», «6 — убрать слайд 5», «1 — короче текст».</p></div></div>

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
<section style="padding-top:40px"><p class="kick">Почему так</p><h2 style="font-size:clamp(30px,3.4vw,46px);margin:8px 0 22px">Что показал анализ 21 декабря</h2><div class="fnd">{fnd}</div></section>
<section class="need"><p class="kick">Что нужно от тебя</p><ol>{needs}</ol></section>
</main>
<footer><div class="wrap"><p class="mono">DGC.Architects · журнал · Instagram @dgc.architects. Картинки — визуализации DGC.Architects; интерьер — Владислав Изотов и Тимофей Мельниченко.</p></div></footer>

<script>
{{
const r=document.getElementById('ruler');let h='';for(let i=0;i<=10;i++)h+=`<i style="left:${{i*10}}%"></i>`;h+='<s style="left:1%;width:28%"></s>';r.innerHTML=h;
const upd=c=>{{const i=Math.round(c.scrollLeft/c.clientWidth),n=c.children.length;const lab=document.getElementById(c.id+'n');if(lab)lab.textContent=(i+1)+' / '+n;const d=c.parentElement.querySelectorAll('.dots i');d.forEach((x,j)=>x.classList.toggle('on',j===i));}};
document.querySelectorAll('.car').forEach(c=>{{upd(c);c.addEventListener('scroll',()=>requestAnimationFrame(()=>upd(c)),{{passive:true}});}});
document.querySelectorAll('.ph-nav button').forEach(b=>b.addEventListener('click',()=>{{const c=document.getElementById(b.dataset.c);c.scrollBy({{left:c.clientWidth*+b.dataset.d,behavior:'smooth'}});}}));
document.addEventListener('keydown',e=>{{if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;const c=[...document.querySelectorAll('.car')].find(x=>{{const b=x.getBoundingClientRect();return b.top<innerHeight/2&&b.bottom>innerHeight/2}});if(c)c.scrollBy({{left:c.clientWidth*(e.key==='ArrowRight'?1:-1),behavior:'smooth'}});}});
}}
</script>
</body></html>"""
Path('index.html').write_text(page, encoding='utf-8')
print(len(page))
