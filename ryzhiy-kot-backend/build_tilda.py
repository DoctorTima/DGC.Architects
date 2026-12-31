#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Собирает код страниц «Рыжего кота» для блока T123 на Тильде.

build_tilda.py <папка публичной копии (index/stati/statya.html)> <выход> [BASE]
Перед ним: seo_extract.py <та же папка> seo.json (путь — в переменной RK_SEO).
RK_SITE=https://домен — когда домен известен: появятся полные адреса в разметке и хлебные крошки.

BASE — откуда страницы берут картинки, шрифтовые стили и скрипты.
На выходе: home.txt, list.txt, st-<slug>.txt, pages.json (адреса, заголовки, описания).
"""
import html, json, os, re, sys

SRC, OUT = sys.argv[1], sys.argv[2]
BASE = sys.argv[3] if len(sys.argv) > 3 else 'https://doctortima.github.io/DGC.Architects/ryzhiy-kot/'
VER = os.environ.get('RK_VER', '1')
SITE_URL = os.environ.get('RK_SITE', '').rstrip('/')
SEO = json.load(open(os.environ.get('RK_SEO', 'seo.json'), encoding='utf-8'))
os.makedirs(OUT, exist_ok=True)

HOME, LIST = '/', '/stati'
ART = lambda slug: '/stati/' + slug          # адрес отдельной статьи
SPEC_SLUG = {'korchagina': 'mariya-korchagina', 'khokhryakova': 'yuliya-khokhryakova', 'tuvaykina': 'olga-tuvaykina',
             'zyatchenkov': 'aleksandr-zyatchenkov', 'molchanova': 'elena-molchanova', 'novikova': 'mariya-novikova', 'rogover': 'yuliya-rogover'}
SPEC = lambda s: '/specialisty/' + SPEC_SLUG[s['id']]
POLICY, CONSENT = '/politika', '/soglasie'      # политика и согласие — отдельные страницы (152-ФЗ, ст. 9: согласие отдельно от других документов)
OWNER = 'Корчагина Мария Евгеньевна'
INN = '772396727530'
PHONE, TEL = '+7 926 044-33-43', '+79260443343'
ADDRESS = {'@type': 'PostalAddress', 'streetAddress': 'Северное шоссе, д. 10, бизнес-центр «Плаза Рамстарс»', 'addressLocality': 'Раменское', 'addressRegion': 'Московская область', 'addressCountry': 'RU'}


def read(name):
    return open(os.path.join(SRC, name), encoding='utf-8').read()


def split(page):
    """helmet, шаблон, <script data-dc-script …>"""
    t = page[page.index('<x-dc>') + 6:page.rindex('</x-dc>')]
    h0, h1 = t.index('<helmet>'), t.index('</helmet>') + 9
    helmet, tpl = t[h0 + 8:h1 - 9], t[:h0] + t[h1:]
    m = re.search(r'<script type="text/x-dc" data-dc-script[^>]*>.*?</script>', page, re.S)
    return helmet, tpl.strip('\n'), m.group(0)


ALTS = {
    'photos/hero-warm.jpg': 'Кабинет психологического центра «Рыжий кот» в Раменском: оранжевый диван и белое кресло',
    'photos/hero-green.jpg': 'Зелёная комната для консультаций в центре «Рыжий кот»: два кресла у окна',
}


def absolutize(s):
    s = re.sub(r'''(?<![\w/.-])assets/''', BASE + 'assets/', s)
    s = re.sub(r'(assets/cats/[a-z]+)\.png', r'\1.webp', s)          # 0,33 МБ вместо 2,5 МБ
    for photo, alt in ALTS.items():
        s = s.replace(photo + '" alt=""', photo + '" alt="' + alt + '"')
    s = re.sub(r'(?:index\.html)?#privacy(?=")', POLICY, s)
    s = re.sub(r'(?:index\.html)?#soglasie(?=")', CONSENT, s)
    s = re.sub(r'index\.html#', '/#', s)
    s = s.replace('href="index.html"', 'href="%s"' % HOME)
    s = s.replace('stati.html?t=', LIST + '?t=')
    s = s.replace('href="stati.html"', 'href="%s"' % LIST)
    s = re.sub(r'statya\.html\?a=([a-z-]+)', lambda m: ART(m.group(1)), s)
    return s


def styles(helmet):
    return re.search(r'<style>(.*?)</style>', helmet, re.S).group(1).strip()


# Стили страницы + то, что нужно именно на Тильде: наш корень живёт прямо в body, выше блоков Тильды,
# поэтому её стили ссылок (#allrecords a) на нас не действуют; высоту возвращаем в auto, иначе метка Тильды ложится поверх.
TILDA_CSS = '''
.rk-js x-dc,.rk-js #rk-static{display:none!important}
html,body{height:auto!important}
#dc-root,#dc-root>.sc-host{height:auto!important}
#rk-static{max-width:760px;margin:0 auto;padding:32px 20px}
'''


def block(helmet, tpl, script, static='', ld='', pre=''):
    assert '<script' not in tpl and '</script' not in tpl
    return f'''<!-- Рыжий кот · сборка DGC Interactive. Не править руками: код собирается скриптом build_tilda.py -->
<script>document.documentElement.classList.add('rk-js');if(window.TelegramWebviewProxy||/Telegram/i.test(navigator.userAgent))document.documentElement.classList.add('rk-tg');{pre}</script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Onest:wght@400;500;600&display=swap">
<style>
{styles(helmet)}
{TILDA_CSS.strip()}
</style>
{ld}{static}<script type="text/x-dc-template" id="rk-tpl"><x-dc>
{tpl}
</x-dc></script>
{script}
<script>(function(d){{var b=d.body,h=d.createElement('div'),s=d.getElementById('rk-static');h.innerHTML=d.getElementById('rk-tpl').textContent;b.insertBefore(h.firstElementChild,b.firstChild);if(s)s.remove();}})(document);</script>
<script src="{BASE}vendor/react.production.min.js"></script>
<script src="{BASE}vendor/react-dom.production.min.js"></script>
<script src="{BASE}support.js?v={VER}"></script>
'''


def jsonld(*items):
    return ''.join('<script type="application/ld+json">%s</script>\n' % json.dumps({'@context': 'https://schema.org', **x}, ensure_ascii=False).replace('</', '<\\/')
                   for x in items if x)


def crumbs(*path):
    """Хлебные крошки: нужны полные адреса, поэтому только когда известен домен"""
    if not SITE_URL:
        return None
    return {'@type': 'BreadcrumbList', 'itemListElement': [
        {'@type': 'ListItem', 'position': i + 1, 'name': n, 'item': SITE_URL + u} for i, (n, u) in enumerate(path)]}


def check(name, s):
    left = re.findall(r'(?:href|src)="(?!https?:|/|#|\{\{|tel:|mailto:)[^"]*"', s)
    assert not left, (name, left[:5])
    for bad in ('index.html', 'stati.html', 'statya.html', '.dc.html', '.png', 'const LIVE_API = \'\''):
        assert bad not in s, (name, bad)


def fluid(s):
    """vw и vh -> переменные --rkw и --rkh, их ставит rk.js. Иначе в Telegram на айфоне страница пересчитывается на каждом кадре прокрутки."""
    s = re.sub(r'(?<![\w.])(\d*\.?\d+)vw\b', r'calc(\1*var(--rkw,1vw))', s)
    return re.sub(r'(?<![\w.])(\d*\.?\d+)vh\b', r'calc(\1*var(--rkh,1vh))', s)


def write(name, s):
    s = fluid(s)
    check(name, s)
    open(os.path.join(OUT, name), 'w', encoding='utf-8').write(s)


pages = []
esc = html.escape

# ---------- Главная ----------
h, t, sc = split(read('index.html'))
NB = lambda n: f'{n:,}'.replace(',', ' ')


def spec_html(s):
    o = [f'<h3>{esc(s["name"])}</h3>', f'<p>{esc(s["role"])}. {esc(s["who"])}.' + (f' {esc(s["experience"])}.' if s.get('experience') else '') + '</p>']
    o += [f'<p>{esc(x)}</p>' for x in (s.get('about') or [s['lead']])]
    for title, key in ((s.get('topicsTitle') or 'Темы', 'topics'), ('Методы', 'methods'), ('Специализация', 'specializations'), ('Образование', 'education')):
        if s.get(key):
            o.append(f'<h4>{esc(title)}</h4><ul>' + ''.join(f'<li>{esc(x)}</li>' for x in s[key]) + '</ul>')
    o.append('<h4>Стоимость</h4><ul>' + ''.join(f'<li>{esc(v["name"])}: {v["duration"]} минут, {NB(v["price"])} ₽</li>' for v in s['services']) + '</ul>')
    o += [f'<p>{esc(s[k])}</p>' for k in ('location', 'rules', 'prepay') if s.get(k)]
    return ''.join(o)


def home_static(arts):
    o, cur = [], None
    for tag, x, sec in SEO['home']:
        if tag == 'summary':
            o.append(f'<h3>{esc(x)}</h3>')
        elif tag in ('dt', 'dd', 'figcaption'):
            if tag == 'dd':
                o.append(f'<p>{esc(x)}</p>')
        else:
            o.append(f'<{tag}>{esc(x)}</{tag}>')
        if tag == 'h2' and sec == 'specialisty':
            o += [spec_html(s) for s in SEO['specs']]
        if tag == 'h2' and sec == 'stati':
            o.append('<ul>' + ''.join(f'<li><a href="{ART(a["slug"])}">{esc(a["title"])}</a></li>' for a in arts) + f'</ul><p><a href="{LIST}">Все статьи</a></p>')
    o.append('<ul>' + ''.join(f'<li><a href="{SPEC(s)}">{esc(s["short"])}</a></li>' for s in SEO['specs']) + '</ul>')
    return '<div id="rk-static">' + ''.join(o) + '</div>\n'


def home_ld():
    prices = [v['price'] for s in SEO['specs'] for v in s['services']]
    org = {'@type': 'ProfessionalService', 'name': 'Психологический центр «Рыжий кот», Раменское',
           'description': re.search(r'name="description" content="(.*?)"', h).group(1),
           'address': ADDRESS, 'telephone': TEL,
           'areaServed': 'Раменское', 'priceRange': f'{NB(min(prices))}–{NB(max(prices))} ₽',
           'image': BASE + 'assets/photos/hero-warm.jpg', 'logo': BASE + 'assets/cat_clean.svg',
           'employee': [{'@type': 'Person', 'name': s['short'], 'jobTitle': s['role']} for s in SEO['specs']]}
    if SITE_URL:
        org['url'] = SITE_URL + '/'
    faq, q = [], None
    for tag, x, sec in SEO['home']:
        if sec == 'voprosy' and tag == 'summary':
            q = x
        elif sec == 'voprosy' and tag == 'p' and q:
            faq.append({'@type': 'Question', 'name': q, 'acceptedAnswer': {'@type': 'Answer', 'text': x}}); q = None
    return jsonld(org, {'@type': 'FAQPage', 'mainEntity': faq})


def patch_home(t, sc):
    assert "get('spec')" in sc      # /?spec=korchagina#zapis — запись сразу к этому специалисту
    n = '<nav aria-label="Статьи" style="display:flex; flex-direction:column; gap:4px">'
    assert t.count(n) == 1
    link = 'style="color:#FBF1E1; font-size:16px; text-decoration:none; min-height:36px; display:flex; align-items:center" style-hover="text-decoration:underline"'
    col = ('<nav aria-label="Специалисты" style="display:flex; flex-direction:column; gap:4px">\n<p style="margin:0 0 6px; font-size:14px; color:#E8D9BF">Специалисты</p>\n'
           + '\n'.join(f'<a href="{SPEC(s)}" {link}>{esc(s["short"])}</a>' for s in SEO['specs']) + '\n</nav>\n')
    return t.replace(n, col + n), sc


t, sc = patch_home(t, sc)
_ps = read('statya.html')
arts, _ = json.JSONDecoder().raw_decode(_ps, _ps.index('const ARTICLES = ') + len('const ARTICLES = '))
write('home.txt', block(h, absolutize(t), absolutize(sc), home_static(arts), home_ld()))
pages.append(dict(file='home.txt', alias='', name='Главная',
                  title=re.search(r'<title>(.*?)</title>', h).group(1),
                  descr=re.search(r'name="description" content="(.*?)"', h).group(1)))

# ---------- Статьи: данные ----------
ph, pt, ps = split(read('statya.html'))
lh, lt, ls = split(read('stati.html'))

# ---------- Список ----------
ls2 = ls.replace("const ARTICLE_URL = 'statya.html';", "const ARTICLE_URL = '%s';" % ART(''))
assert ls2.count("ARTICLE_URL + '?a=' + a.slug") == 1
ls2 = ls2.replace("ARTICLE_URL + '?a=' + a.slug", 'ARTICLE_URL + a.slug')
static = '<div id="rk-static"><h1>Статьи</h1><ul>' + ''.join(
    f'<li><a href="{ART(a["slug"])}">{esc(a["title"])}</a><p>{esc(a["card"])}</p></li>' for a in arts) + '</ul></div>\n'
write('list.txt', block(lh, absolutize(lt), absolutize(ls2), static, jsonld(crumbs(('Главная', '/'), ('Статьи', LIST)))))
pages.append(dict(file='list.txt', alias='stati', name='Статьи',
                  title=re.search(r'<title>(.*?)</title>', lh).group(1),
                  descr=re.search(r'name="description" content="(.*?)"', lh).group(1)))


# ---------- Каждая статья — отдельная страница ----------
def plain(a):
    out = [f'<h1>{esc(a["title"])}</h1>']
    if a.get('sub'):
        out.append(f'<p>{esc(a["sub"])}</p>')
    for b in a['blocks']:
        k = b['t']
        if k in ('p', 'quote'):
            out.append(('<p>%s</p>' if k == 'p' else '<blockquote>%s</blockquote>') % esc(b['x']))
        elif k == 'h':
            out.append(f'<h2>{esc(b["x"])}</h2>')
        elif k in ('list', 'ol'):
            tag = 'ul' if k == 'list' else 'ol'
            out.append(f'<{tag}>' + ''.join(f'<li>{esc(x)}</li>' for x in b['items']) + f'</{tag}>')
        elif k == 'steps':
            out.append('<ol>' + ''.join(f'<li><b>{esc(x["b"])}</b> {esc(x["x"])}</li>' for x in b['items']) + '</ol>')
    more = ''.join(f'<li><a href="{ART(x["slug"])}">{esc(x["title"])}</a></li>' for x in arts if x['slug'] != a['slug'])
    return '<div id="rk-static"><article>' + ''.join(out) + f'</article><h2>Ещё по теме</h2><ul>{more}</ul><p><a href="/#zapis">Записаться к психологу в Раменском</a></p></div>\n'


SLUG = "slug() { try { return new URLSearchParams(location.search).get('a') || ARTICLES[0].slug; } catch (e) { return ARTICLES[0].slug; } }"
assert ps.count(SLUG) == 1
assert ps.count("ARTICLE_URL + '?a=' + r.slug") == 1
TOPICS = json.loads(re.search(r'const TOPIC_NAMES = (\{.*?\});', ps).group(1))
start = ps.index('const ARTICLES = ') + len('const ARTICLES = ')
_, end = json.JSONDecoder().raw_decode(ps, start)
for a in arts:
    # полный текст — только у своей статьи, у остальных лишь карточка для «Ещё по теме»
    lite = [x if x['slug'] == a['slug'] else {k: v for k, v in x.items() if k != 'blocks'} for x in arts]
    s = ps[:start] + json.dumps(lite, ensure_ascii=False).replace('</', '<\\/') + ps[end:]
    s = s.replace("const ARTICLE_URL = 'statya.html';", "const ARTICLE_URL = '%s';" % ART(''))
    s = s.replace("ARTICLE_URL + '?a=' + r.slug", 'ARTICLE_URL + r.slug')
    s = s.replace(SLUG, "slug() { return '%s'; }" % a['slug'])
    fn = 'st-%s.txt' % a['slug']
    ld = {'@type': 'BlogPosting', 'headline': a['title'], 'description': a['card'], 'inLanguage': 'ru',
          'articleSection': TOPICS.get(a['topic'], ''), 'image': BASE + 'assets/cats/%s.webp' % a['cat'],
          'author': {'@type': 'Organization', 'name': 'Психологический центр «Рыжий кот», Раменское'},
          'publisher': {'@type': 'Organization', 'name': 'Психологический центр «Рыжий кот», Раменское'}}
    if os.environ.get('RK_PUBDATE'):
        ld['datePublished'] = os.environ['RK_PUBDATE']
    if SITE_URL:
        ld['mainEntityOfPage'] = SITE_URL + ART(a['slug'])
    tp = pt.replace('cats-sm/{{ a.cat }}.webp', 'cats-sm/%s.webp' % a['cat'])   # иначе браузер запрашивает картинку с фигурными скобками
    write(fn, block(ph, absolutize(tp), absolutize(s), plain(a), jsonld(ld, crumbs(('Главная', '/'), ('Статьи', LIST), (a['title'], ART(a['slug']))))))
    pages.append(dict(file=fn, alias=ART(a['slug']).strip('/'), name='Статья: ' + a.get('short', a['title']),
                      title=a['title'] + ' — «Рыжий кот», Раменское', descr=a['card']))

# ---------- Каждый специалист — отдельная страница ----------
def fio(s):
    p = s['name'].split()
    return ' '.join(p[1:] + p[:1])                      # «Мария Евгеньевна Корчагина»


def job(s):
    """Чем занимается — для заголовка: без «руководитель центра», «супервизор» и т. п."""
    keep = [x.strip().lower() for x in s['role'].split(',')]
    keep = [x for x in keep if x.endswith(('психолог', 'гештальт-терапевт'))]
    return ', '.join(keep[:2])


def dative(s):
    n = s['short'].split()[0]
    return n + 'у' if n == 'Александр' else re.sub('а$', 'е', re.sub('я$', 'и', n))


HEAD = lt[:lt.index('</div>', lt.index('<div class="rk-head-space"')) + 6]
HEAD = HEAD.replace('<a href="stati.html" aria-current="page" style="font-size:16px; font-weight:500; color:#1F3A2A; padding:10px 0; text-underline-offset:6px; text-decoration:underline"',
                    '<a href="stati.html" style="font-size:16px; font-weight:500; text-decoration:none; color:#1F3A2A; padding:10px 0; text-underline-offset:6px"').replace(' aria-current="page"', '')
FOOT = lt[lt.index('</main>'):]
ul = lambda xs: '<ul style="margin:0; padding-left:1.1em; display:flex; flex-direction:column; gap:6px; font-size:16px">' + ''.join(f'<li style="text-wrap:pretty">{esc(x)}</li>' for x in xs) + '</ul>'
box = lambda h_, body: f'<div style="display:flex; flex-direction:column; gap:10px">\n<h2 style="margin:0; font-size:20px; line-height:1.2; font-weight:500">{esc(h_)}</h2>\n{body}\n</div>\n'


def spec_page(s, i):
    pr = [v['price'] for v in s['services']]
    price = ('от ' if len(pr) > 1 else '') + NB(min(pr)) + ' ₽'
    online = any('Онлайн' in v['formats'] for v in s['services'])
    book = f'/?spec={s["id"]}#zapis'
    facts = [('С кем', s['who']), ('Формат', 'Очно и онлайн' if online else 'Очно')] + ([('Опыт', s['experience'])] if s.get('experience') else []) + [('Стоимость', price)]
    photo = f'assets/photos/spec-{s["id"]}.jpg'
    btn = 'display:inline-flex; align-items:center; gap:12px; min-height:52px; padding:14px 22px; border-radius:16px; font-size:17px; font-weight:500; text-decoration:none; color:#1F3A2A;'
    hero = f"""<main id="rc-main" style="flex:1; padding-bottom:clamp(56px,8vw,112px)">
<div style="max-width:1280px; margin:0 auto; padding:clamp(24px,4vw,48px) clamp(16px,4vw,40px) 0; display:flex; flex-direction:column; gap:clamp(28px,4vw,48px)">
<nav aria-label="Хлебные крошки">
<ol style="margin:0; padding:0; list-style:none; display:flex; flex-wrap:wrap; gap:8px; font-size:15px; color:#635A45">
<li><a href="index.html" style="color:#635A45; text-underline-offset:3px">Главная</a></li>
<li aria-hidden="true">/</li>
<li><a href="index.html#specialisty" style="color:#635A45; text-underline-offset:3px">Специалисты</a></li>
<li aria-hidden="true">/</li>
<li aria-current="page">{esc(s['short'])}</li>
</ol>
</nav>
<div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(min(100%, 340px), 1fr)); gap:clamp(24px,4vw,64px); align-items:center">
<div style="border-radius:28px; overflow:hidden; background:{'#E3EDC2' if i % 2 else '#FFE0C2'}">
<img src="{photo}" alt="{esc(s['short'])} — {esc(job(s))} в Раменском" width="900" height="720" decoding="async" style="display:block; width:100%; height:auto; aspect-ratio:5 / 4; object-fit:cover">
</div>
<div style="display:flex; flex-direction:column; gap:20px; min-width:0">
<div style="display:flex; flex-direction:column; gap:10px">
<p style="margin:0; font-size:17px; color:#635A45; text-wrap:pretty">{esc(s['role'])} · Раменское</p>
<h1 style="margin:0; font-size:clamp(34px,4.2vw,56px); line-height:1.06; font-weight:500; letter-spacing:-0.02em; text-wrap:balance">{esc(fio(s))}</h1>
</div>
<ul aria-label="Направления" style="margin:0; padding:0; list-style:none; display:flex; flex-wrap:wrap; gap:8px">{''.join(f'<li style="padding:5px 12px; border-radius:999px; background:#E3EDC2; font-size:14px; font-weight:500">{esc(x)}</li>' for x in s['tags'])}</ul>
<p style="margin:0; max-width:34em; font-size:clamp(17px,1.4vw,20px); line-height:1.5; text-wrap:pretty">{esc(s['lead'])}</p>
<dl style="margin:0; display:flex; flex-direction:column; font-size:16px">
{''.join(f'<div style="display:flex; justify-content:space-between; gap:16px; padding:10px 0; border-top:1px solid #E8D9BF"><dt style="flex:none; color:#635A45">{k}</dt><dd style="margin:0; text-align:right; font-weight:500; text-wrap:pretty">{esc(v)}</dd></div>' for k, v in facts)}
</dl>
<div style="display:flex; flex-wrap:wrap; gap:12px">
<a href="{book}" style="{btn} background:#FF8A3D; transition:background-color 180ms ease" style-hover="background:#F2742A">Записаться к {dative(s)} <span aria-hidden="true">↗</span></a>
<a href="index.html#specialisty" style="{btn} border:1.5px solid #1F3A2A" style-hover="background:#E3EDC2">Все специалисты</a>
</div>
</div>
</div>
"""
    left = box('Образование', ul(s['education'])) + (box('Подход и методы', ul(s['methods'])) if s['methods'] else '') + (box('Специализации', ul(s['specializations'])) if s['specializations'] else '')
    if s.get('about'):
        left += box('О себе', '\n'.join(f'<p style="margin:0; font-size:16px; line-height:1.55; text-wrap:pretty">{esc(x)}</p>' for x in s['about']))
    right = box(s['topicsTitle'], ul(s['topics']))
    if s.get('notWith'):
        right += f'<div style="display:flex; flex-direction:column; gap:6px; padding:14px 16px; border-radius:14px; background:#FBF1E1"><h2 style="margin:0; font-size:16px; font-weight:500">Не работает с</h2><p style="margin:0; font-size:15px; color:#635A45; text-wrap:pretty">{esc(s["notWith"])}</p></div>\n'
    rows = ''.join(f'<div style="display:flex; flex-wrap:wrap; align-items:baseline; justify-content:space-between; gap:4px 16px; padding:10px 0; border-bottom:1px solid #E8D9BF"><span style="display:flex; flex-direction:column"><span style="font-size:16px; font-weight:500">{esc(v["name"])}</span><span style="font-size:14px; color:#635A45">{esc(" и ".join(v["formats"]).capitalize())} · {v["duration"]} минут</span></span><span style="font-size:18px; font-weight:600; white-space:nowrap">{NB(v["price"])} ₽</span></div>' for v in s['services'])
    notes = ''.join(f'<p style="margin:8px 0 0; font-size:14px; color:#635A45; text-wrap:pretty">{esc(s[k])}</p>' for k in ('location', 'rules', 'prepay') if s.get(k))
    right += f'<div style="display:flex; flex-direction:column; padding:18px 20px; border-radius:18px; background:#FFFDF8"><h2 style="margin:0 0 4px; font-size:20px; font-weight:500">Услуги и стоимость</h2>{rows}{notes}</div>\n'
    col = 'style="display:flex; flex-direction:column; gap:28px; min-width:0"'
    detail = f'<section style="background:#E3EDC2; border-radius:28px; padding:clamp(20px,3.5vw,48px); display:grid; grid-template-columns:repeat(auto-fit, minmax(min(100%, 320px), 1fr)); gap:32px clamp(28px,4vw,64px)">\n<div {col}>\n{left}</div>\n<div {col}>\n{right}</div>\n</section>\n'
    others = ''.join(f'<li style="display:flex"><a href="{SPEC(o)}" style="flex:1; display:flex; align-items:center; gap:14px; padding:12px; border-radius:20px; background:#FFFDF8; border:1px solid #E8D9BF; color:#1F3A2A; text-decoration:none; transition:border-color 200ms ease" style-hover="border-color:#1F3A2A"><img src="assets/photos/spec-{o["id"]}.jpg" alt="" width="900" height="720" loading="lazy" style="flex:none; width:88px; height:72px; object-fit:cover; border-radius:12px"><span style="display:flex; flex-direction:column; gap:2px; min-width:0"><span style="font-size:17px; line-height:1.2; font-weight:500">{esc(o["short"])}</span><span style="font-size:14px; line-height:1.3; color:#635A45">{esc(o["role"])}</span></span></a></li>\n' for o in SEO['specs'] if o is not s)
    more = f'<section aria-labelledby="h-more" style="display:flex; flex-direction:column; gap:20px">\n<h2 id="h-more" style="margin:0; font-size:clamp(24px,2.6vw,34px); line-height:1.15; font-weight:500; letter-spacing:-0.015em">Другие специалисты центра</h2>\n<ul style="margin:0; padding:0; list-style:none; display:grid; grid-template-columns:repeat(auto-fill, minmax(min(100%, 300px), 1fr)); gap:14px">\n{others}</ul>\n</section>\n</div>\n'
    return HEAD + '\n\n' + hero + detail + more + FOOT


# у страницы специалиста нет своей логики, нужно только меню: берём класс списка статей без статей
ls3 = re.sub(r'const ARTICLES = \[.*?\];\n', 'const ARTICLES = [];\n', ls, count=1, flags=re.S).replace("const ARTICLE_URL = 'statya.html';", "const ARTICLE_URL = '';")
assert 'const ARTICLES = [];' in ls3
for i, s in enumerate(SEO['specs']):
    mins = [v['price'] for v in s['services']]
    title = f'{s["short"]} — {job(s)} в Раменском, «Рыжий кот»'
    descr = f'{s["role"]}. {s["who"]}. ' + ('Очно в Раменском и онлайн' if any('Онлайн' in v['formats'] for v in s['services']) else 'Очно в Раменском') + f', {"от " if len(mins) > 1 else ""}{NB(min(mins))} ₽. Темы, образование, запись.'
    ld = {'@type': 'Person', 'name': fio(s), 'jobTitle': s['role'], 'description': s['lead'], 'knowsAbout': s['tags'],
          'image': BASE + f'assets/photos/spec-{s["id"]}.jpg',
          'worksFor': {'@type': 'ProfessionalService', 'name': 'Психологический центр «Рыжий кот», Раменское',
                       'address': ADDRESS, 'telephone': TEL}}
    if SITE_URL:
        ld['url'] = SITE_URL + SPEC(s)
    static = ('<div id="rk-static">' + spec_html(s).replace(f'<h3>{esc(s["name"])}</h3>', f'<h1>{esc(fio(s))}</h1>', 1).replace('h4>', 'h2>')
              + f'<p><a href="/?spec={s["id"]}#zapis">Записаться к {dative(s)}</a></p><h2>Другие специалисты центра</h2><ul>'
              + ''.join(f'<li><a href="{SPEC(o)}">{esc(o["short"])}</a></li>' for o in SEO['specs'] if o is not s) + '</ul></div>\n')
    fn = f'sp-{s["id"]}.txt'
    write(fn, block(lh, absolutize(spec_page(s, i)), absolutize(ls3), static, jsonld(ld, crumbs(('Главная', '/'), ('Специалисты', '/#specialisty'), (s['short'], SPEC(s))))))
    pages.append(dict(file=fn, alias=SPEC(s).strip('/'), name='Специалист: ' + s['short'], title=title, descr=descr))

# ---------- Политика и согласие ----------
SITE_NAME = (SITE_URL or 'https://ram.redcat.pro').split('//')[1]
WHO = f'{OWNER}, самозанятая (плательщик налога на профессиональный доход), ИНН {INN}'
WHERE = 'Московская область, г. Раменское, Северное шоссе, д. 10, бизнес-центр «Плаза Рамстарс»'
DATA = ['имя — так, как вы его указали', 'номер телефона', 'комментарий, если вы его оставили', 'выбранные специалист, услуга, формат, дата и время встречи', 'дата и время отправки заявки, отметка о согласии']
LEGAL = [
    ('politika', 'Политика обработки персональных данных', 'Как центр «Рыжий кот» в Раменском собирает, хранит и удаляет данные из заявок на консультацию.', [
        ('p', f'Здесь описано, какие данные мы получаем, когда вы оставляете заявку на сайте {SITE_NAME}, зачем они нужны, где хранятся и как попросить их удалить. Политика составлена по Федеральному закону от 27.07.2006 № 152-ФЗ «О персональных данных».'),
        ('h', 'Кто отвечает за данные'),
        ('p', f'Оператор персональных данных — {WHO}. Адрес: {WHERE}. Телефон: {PHONE}.'),
        ('h', 'Какие данные мы получаем'),
        ('ul', DATA),
        ('p', 'Мы не просим указывать диагнозы и сведения о здоровье. Пожалуйста, не пишите их в комментарии: подробности лучше обсудить на встрече.'),
        ('h', 'Зачем они нужны'),
        ('p', 'Чтобы связаться с вами по заявке, подтвердить, перенести или отменить встречу и передать заявку специалисту, которого вы выбрали. Для рассылок и рекламы мы данные не используем.'),
        ('h', 'На каком основании'),
        ('p', f'Мы обрабатываем данные, потому что вы дали на это <a href="{CONSENT}">согласие</a>, когда отправляли заявку.'),
        ('h', 'Что мы делаем с данными'),
        ('p', 'Собираем, записываем, систематизируем, накапливаем, храним, уточняем, извлекаем, используем, передаём выбранному специалисту центра, блокируем, удаляем и уничтожаем. Обработка смешанная: в электронном виде и вручную.'),
        ('h', 'Где хранятся и кто их видит'),
        ('p', 'Заявки хранятся в базе данных в облаке Yandex Cloud, на серверах в России. Их видят руководитель центра и специалист, к которому вы записываетесь. Другим людям и компаниям мы заявки не передаём, кроме случаев, когда этого требует закон.'),
        ('h', 'Сколько храним'),
        ('p', 'Не дольше одного года со дня заявки. Если вы отзовёте согласие раньше, мы прекратим обработку и удалим данные в сроки, которые установлены законом.'),
        ('h', 'Какие у вас права'),
        ('ul', ['узнать, какие ваши данные у нас есть и как мы их используем', 'попросить исправить неточные данные', 'попросить удалить данные или отозвать согласие', 'пожаловаться в Роскомнадзор или обратиться в суд']),
        ('p', f'Для этого позвоните по номеру {PHONE} или напишите по адресу: {WHERE}.'),
        ('h', 'Как мы защищаем данные'),
        ('p', 'Заявки передаются по защищённому соединению. Доступ к ним открывается только по личным ссылкам, которые можно отозвать.'),
        ('h', 'Изменения'),
        ('p', 'Если политика изменится, новая версия появится на этой странице. Действует с __DATE__.'),
    ]),
    ('soglasie', 'Согласие на обработку персональных данных', 'Согласие, которое вы даёте, когда отправляете заявку на сайте центра «Рыжий кот» в Раменском.', [
        ('p', f'Ставя отметку «Даю согласие на обработку персональных данных» и отправляя заявку на сайте {SITE_NAME}, я свободно, своей волей и в своём интересе даю согласие оператору на обработку моих персональных данных.'),
        ('h', 'Кому'),
        ('p', f'{WHO}. Адрес: {WHERE}. Телефон: {PHONE}.'),
        ('h', 'Какие данные'),
        ('ul', DATA),
        ('h', 'Для чего'),
        ('p', 'Связаться со мной по заявке, подтвердить, перенести или отменить консультацию.'),
        ('h', 'Какие действия разрешаю'),
        ('p', 'Сбор, запись, систематизацию, накопление, хранение, уточнение, извлечение, использование, передачу выбранному мной специалисту центра, блокирование, удаление и уничтожение, с использованием средств автоматизации и без них. Данные хранятся в облаке Yandex Cloud на серверах в России.'),
        ('h', 'На какой срок'),
        ('p', 'На один год со дня отправки заявки или до отзыва согласия, если я отзову его раньше.'),
        ('h', 'Как отозвать'),
        ('p', f'Позвонить по номеру {PHONE} или написать по адресу: {WHERE}. После отзыва данные удалят в сроки, установленные законом.'),
        ('p', f'Подробнее о том, как мы обращаемся с данными, — в <a href="{POLICY}">политике обработки персональных данных</a>.'),
    ]),
]
_months = 'января февраля марта апреля мая июня июля августа сентября октября ноября декабря'.split()
_d = os.environ.get('RK_PUBDATE', '2026-12-30').split('-')
DATE_RU = f'{int(_d[2])} {_months[int(_d[1]) - 1]} {_d[0]} года'


def legal_page(title, body, plain_):
    o = []
    for k, x in body:
        if k == 'ul':
            o.append('<ul>' + ''.join(f'<li>{y}</li>' for y in x) + '</ul>' if plain_ else
                     '<ul style="margin:0; padding-left:1.1em; display:flex; flex-direction:column; gap:6px; font-size:17px; line-height:1.5">' + ''.join(f'<li style="text-wrap:pretty">{y}</li>' for y in x) + '</ul>')
            continue
        x = x.replace('__DATE__', DATE_RU).replace(PHONE, f'<a href="tel:{TEL}">{PHONE.replace(" ", NBSP)}</a>')
        if plain_:
            o.append(f'<h2>{x}</h2>' if k == 'h' else f'<p>{x}</p>')
            continue
        x = x.replace('<a href', '<a style="color:#1F3A2A; text-underline-offset:3px" href')
        o.append(f'<h2 style="margin:20px 0 0; font-size:clamp(20px,1.8vw,24px); line-height:1.2; font-weight:500">{x}</h2>' if k == 'h'
                 else f'<p style="margin:0; font-size:17px; line-height:1.55; text-wrap:pretty">{x}</p>')
    if plain_:
        return f'<div id="rk-static"><h1>{title}</h1>{"".join(o)}</div>\n'
    main = ('<main id="rc-main" style="flex:1; padding-bottom:clamp(56px,8vw,112px)">\n<article style="max-width:760px; margin:0 auto; padding:clamp(32px,5vw,72px) clamp(16px,4vw,40px) 0; display:flex; flex-direction:column; gap:14px">\n'
            f'<h1 style="margin:0 0 12px; font-size:clamp(28px,3.6vw,46px); line-height:1.1; font-weight:500; letter-spacing:-0.02em; text-wrap:balance">{title}</h1>\n' + '\n'.join(o) + '\n</article>\n')
    return HEAD + '\n\n' + main + FOOT


NBSP = '\u00a0'
for slug, title, descr, body in LEGAL:
    fn = f'{slug}.txt'
    write(fn, block(lh, absolutize(legal_page(title, body, False)), absolutize(ls3), legal_page(title, body, True), jsonld(crumbs(('Главная', '/'), (title, '/' + slug)))))
    pages.append(dict(file=fn, alias=slug, name=title, title=title + ' — «Рыжий кот», Раменское', descr=descr))

open(os.path.join(OUT, 'pages.json'), 'w', encoding='utf-8').write(json.dumps(pages, ensure_ascii=False, indent=1))
for p in pages:
    print(p['file'], os.path.getsize(os.path.join(OUT, p['file'])), '/' + p['alias'], '|', p['title'], '|', len(p['descr']))
