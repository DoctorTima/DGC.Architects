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
<script>document.documentElement.classList.add('rk-js');{pre}</script>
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


def write(name, s):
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
    return '<div id="rk-static">' + ''.join(o) + '</div>\n'


def home_ld():
    prices = [v['price'] for s in SEO['specs'] for v in s['services']]
    org = {'@type': 'ProfessionalService', 'name': 'Психологический центр «Рыжий кот», Раменское',
           'description': re.search(r'name="description" content="(.*?)"', h).group(1),
           'address': {'@type': 'PostalAddress', 'addressLocality': 'Раменское', 'addressRegion': 'Московская область', 'addressCountry': 'RU'},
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

open(os.path.join(OUT, 'pages.json'), 'w', encoding='utf-8').write(json.dumps(pages, ensure_ascii=False, indent=1))
for p in pages:
    print(p['file'], os.path.getsize(os.path.join(OUT, p['file'])), '/' + p['alias'], '|', p['title'], '|', len(p['descr']))
