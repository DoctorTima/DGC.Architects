# -*- coding: utf-8 -*-
"""Статическая копия сайта «Рыжий кот» для GitHub Pages.
python3 export_static.py <project_dir> <out_dir>
Главная v2 -> index.html, Статьи -> stati.html, Статья -> statya.html.
React кладётся в vendor/, чтобы не зависеть от CDN.
"""
import os, shutil, sys, re
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build_pages

SRC, OUT = sys.argv[1], sys.argv[2]
VENDOR = '/home/claude/vendor/x'
NAMES = {'Главная v2 насыщенная.dc.html': 'index.html', 'Статьи.dc.html': 'stati.html', 'Статья.dc.html': 'statya.html'}
HEAD_INJECT = ('<script src="vendor/react.production.min.js"></script>\n'
               '<script src="vendor/react-dom.production.min.js"></script>\n'
               '<script src="./support.js"></script>')

if os.path.exists(OUT):
    shutil.rmtree(OUT)
os.makedirs(OUT + '/vendor')
shutil.copy(VENDOR + '/react/umd/react.production.min.js', OUT + '/vendor/')
shutil.copy(VENDOR + '/react-dom/umd/react-dom.production.min.js', OUT + '/vendor/')
shutil.copy(os.path.join(SRC, 'support.js'), OUT)
for d in ('assets/photos', 'assets/cats', 'assets/cats-sm'):
    shutil.copytree(os.path.join(SRC, d), os.path.join(OUT, d))
for f in ('assets/cat_clean.svg', 'assets/player.js', 'assets/walk.json'):
    shutil.copy(os.path.join(SRC, f), os.path.join(OUT, f))

# статьи — из шаблонов, сразу с новыми именами
build_pages.build(OUT, 'index.html', 'stati.html', 'statya.html')

# главная — из текущего файла проекта
s = open(os.path.join(SRC, 'Главная v2 насыщенная.dc.html'), encoding='utf-8').read()
for old, new in NAMES.items():
    s = s.replace('href="' + old, 'href="' + new)
# Публичная версия: без заметок для владелицы
s = s.replace('devNotes = this.props.devNotes ?? true', 'devNotes = this.props.devNotes ?? false')
assert s.count('devNotes = this.props.devNotes ?? false') == 1
DP = '&quot;devNotes&quot;:{&quot;editor&quot;:&quot;boolean&quot;,&quot;default&quot;:'
s = s.replace(DP + 'true', DP + 'false')
assert s.count(DP + 'false') == 1
# Публичная версия: вместо редактируемых слотов — обычные картинки
# (у слотов есть уголки для кадрирования; в старых iOS и встроенных браузерах они видны точками)
def slot_to_img(m):
    a = dict(re.findall(r'([\w-]+)="([^"]*)"', m.group(1)))
    r = a.get('radius', '0')
    lazy = '{{' in a['src']
    return ('<img src="%s" alt="" decoding="async"%s style="display:block; width:100%%; height:100%%; object-fit:cover; border-radius:%spx">'
            % (a['src'], ' loading="lazy"' if lazy else '', r))
s, n = re.subn(r'<image-slot\s([^>]*)></image-slot>', slot_to_img, s)
assert n == 5 and '<image-slot' not in s, n
RK_API = os.environ.get('RK_API', '')
assert s.count("const LIVE_API = '';") == 1
if RK_API:
    s = s.replace("const LIVE_API = '';", "const LIVE_API = " + repr(RK_API) + ";")
assert s.count('<script src="./image-slot.js"></script>\n') == 1
s = s.replace('<script src="./image-slot.js"></script>\n', '')
open(os.path.join(OUT, 'index.html'), 'w', encoding='utf-8').write(s)

for name in NAMES.values():
    p = os.path.join(OUT, name)
    s = open(p, encoding='utf-8').read()
    assert s.count('<script src="./support.js"></script>') == 1, name
    s = s.replace('<script src="./support.js"></script>', HEAD_INJECT)
    left = re.findall(r'href="[^"]*\.dc\.html', s)
    assert not left, (name, left)
    open(p, 'w', encoding='utf-8').write(s)

# кабинет специалистов
cab = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'kabinet', 'kabinet.html'), encoding='utf-8').read()
if RK_API:
    cab = cab.replace("var API = '__RK_API__';", "var API = " + repr(RK_API) + ";")
open(os.path.join(OUT, 'kabinet.html'), 'w', encoding='utf-8').write(cab)
open(os.path.join(OUT, 'README.md'), 'w', encoding='utf-8').write(
    '# «Рыжий кот» — предпросмотр сайта\n\n'
    'Психологический центр «Рыжий кот», Раменское. Предпросмотр для согласования, сделан DGC.Interactive.\n\n'
    '- `index.html` — главная\n- `stati.html` — все статьи\n- `statya.html?a=<slug>` — статья\n\n'
    'Страницы рисует движок Claude Design (`support.js`) на React 18 (`vendor/`). Форма записи работает в демо-режиме и заявки не отправляет.\n')
print('ok', sorted(os.listdir(OUT)))

# Копия на GitHub — только для просмотра: закрываем от поисковиков, чтобы не была дублем основного сайта
for _n in ('index.html', 'stati.html', 'statya.html'):
    _f = os.path.join(sys.argv[2], _n)
    if os.path.isfile(_f):
        _s = open(_f, encoding='utf-8').read()
        _v = '<meta name="viewport" content="width=device-width, initial-scale=1">'
        assert _s.count(_v) == 1
        if 'name="robots"' not in _s:
            open(_f, 'w', encoding='utf-8').write(_s.replace(_v, _v + '\n<meta name="robots" content="noindex">'))
