#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Собирает код страниц «Рыжего кота» для блока T123 на Тильде.

build_tilda.py <папка публичной копии (index/stati/statya.html)> <выход> [BASE]

BASE — откуда страницы берут картинки, шрифтовые стили и скрипты.
На выходе: home.html, stati.html, st-<slug>.html, head.html, pages.json (адреса, заголовки, описания).
"""
import html, json, os, re, sys

SRC, OUT = sys.argv[1], sys.argv[2]
BASE = sys.argv[3] if len(sys.argv) > 3 else 'https://doctortima.github.io/DGC.Architects/ryzhiy-kot/'
VER = os.environ.get('RK_VER', '1')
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


def absolutize(s):
    s = re.sub(r'''(?<![\w/.-])assets/''', BASE + 'assets/', s)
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


def block(helmet, tpl, script, static='', pre=''):
    return f'''<!-- Рыжий кот · сборка DGC Interactive. Не править руками: код собирается скриптом build_tilda.py -->
<script>document.documentElement.classList.add('rk-js');{pre}</script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Onest:wght@400;500;600&display=swap">
<style>
{styles(helmet)}
{TILDA_CSS.strip()}
</style>
{static}<x-dc>
{tpl}
</x-dc>
{script}
<script>(function(d){{var b=d.body,x=d.querySelector('x-dc'),s=d.getElementById('rk-static');if(x)b.insertBefore(x,b.firstChild);if(s)s.remove();}})(document);</script>
<script src="{BASE}vendor/react.production.min.js"></script>
<script src="{BASE}vendor/react-dom.production.min.js"></script>
<script src="{BASE}support.js?v={VER}"></script>
'''


def check(name, s):
    left = re.findall(r'(?:href|src)="(?!https?:|/|#|\{\{|tel:|mailto:)[^"]*"', s)
    assert not left, (name, left[:5])
    for bad in ('index.html', 'stati.html', 'statya.html', '.dc.html', 'const LIVE_API = \'\''):
        assert bad not in s, (name, bad)


def write(name, s):
    check(name, s)
    open(os.path.join(OUT, name), 'w', encoding='utf-8').write(s)


pages = []
esc = html.escape

# ---------- Главная ----------
h, t, sc = split(read('index.html'))
write('home.html', block(h, absolutize(t), absolutize(sc)))
pages.append(dict(file='home.html', alias='', name='Главная',
                  title=re.search(r'<title>(.*?)</title>', h).group(1),
                  descr=re.search(r'name="description" content="(.*?)"', h).group(1)))

# ---------- Статьи: данные ----------
ph, pt, ps = split(read('statya.html'))
arts, _ = json.JSONDecoder().raw_decode(ps, ps.index('const ARTICLES = ') + len('const ARTICLES = '))
lh, lt, ls = split(read('stati.html'))

# ---------- Список ----------
ls2 = ls.replace("const ARTICLE_URL = 'statya.html';", "const ARTICLE_URL = '%s';" % ART(''))
assert ls2.count("ARTICLE_URL + '?a=' + a.slug") == 1
ls2 = ls2.replace("ARTICLE_URL + '?a=' + a.slug", 'ARTICLE_URL + a.slug')
static = '<div id="rk-static"><h1>Статьи</h1><ul>' + ''.join(
    f'<li><a href="{ART(a["slug"])}">{esc(a["title"])}</a><p>{esc(a["card"])}</p></li>' for a in arts) + '</ul></div>\n'
write('stati.html'.replace('stati', 'list'), block(lh, absolutize(lt), absolutize(ls2), static))
pages.append(dict(file='list.html', alias='stati', name='Статьи',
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
    return '<div id="rk-static"><article>' + ''.join(out) + '</article></div>\n'


SLUG = "slug() { try { return new URLSearchParams(location.search).get('a') || ARTICLES[0].slug; } catch (e) { return ARTICLES[0].slug; } }"
assert ps.count(SLUG) == 1
assert ps.count("ARTICLE_URL + '?a=' + r.slug") == 1
raw = json.dumps(arts, ensure_ascii=False)
start = ps.index('const ARTICLES = ') + len('const ARTICLES = ')
_, end = json.JSONDecoder().raw_decode(ps, start)
for a in arts:
    # полный текст — только у своей статьи, у остальных лишь карточка для «Ещё по теме»
    lite = [x if x['slug'] == a['slug'] else {k: v for k, v in x.items() if k != 'blocks'} for x in arts]
    s = ps[:start] + json.dumps(lite, ensure_ascii=False).replace('</', '<\\/') + ps[end:]
    s = s.replace("const ARTICLE_URL = 'statya.html';", "const ARTICLE_URL = '%s';" % ART(''))
    s = s.replace("ARTICLE_URL + '?a=' + r.slug", 'ARTICLE_URL + r.slug')
    s = s.replace(SLUG, "slug() { return '%s'; }" % a['slug'])
    fn = 'st-%s.html' % a['slug']
    tp = pt.replace('cats-sm/{{ a.cat }}.webp', 'cats-sm/%s.webp' % a['cat'])   # иначе браузер запрашивает картинку с фигурными скобками
    write(fn, block(ph, absolutize(tp), absolutize(s), plain(a)))
    pages.append(dict(file=fn, alias=ART(a['slug']).strip('/'), name='Статья: ' + a.get('short', a['title']),
                      title=a['title'] + ' — «Рыжий кот», Раменское', descr=a['card']))

open(os.path.join(OUT, 'pages.json'), 'w', encoding='utf-8').write(json.dumps(pages, ensure_ascii=False, indent=1))
for p in pages:
    print(p['file'], os.path.getsize(os.path.join(OUT, p['file'])), '/' + p['alias'], '|', p['title'], '|', len(p['descr']))
