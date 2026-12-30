# -*- coding: utf-8 -*-
"""Короткий код для блоков Тильды: build_short.py <папка с полными кодами> <куда>
Текст для поиска лежит в странице, остальное подгружает rk.js"""
import json, os, re, sys, html
SRC, OUT = sys.argv[1:3]
os.makedirs(OUT, exist_ok=True)
BASE = 'https://doctortima.github.io/DGC.Architects/ryzhiy-kot/tilda/'
for p in json.load(open(SRC + '/pages.json', encoding='utf-8')):
    s = open(f"{SRC}/{p['file']}", encoding='utf-8').read()
    st = re.search(r'<div id="rk-static">.*?</div>\n', s, re.S).group(0).strip().replace('\n', ' ')
    if p['file'] == 'home.txt':       # на главной — карточки со ссылками, полные анкеты лежат на страницах специалистов
        cards = ''
        for x in json.load(open(os.environ.get('RK_SEO', 'seo.json'), encoding='utf-8'))['specs']:
            a = re.search(r'<li><a href="(/specialisty/[^"]+)">' + re.escape(x['short']) + '</a>', st).group(1)
            pr = [v['price'] for v in x['services']]
            cards += f'<h3><a href="{a}">{x["short"]}</a></h3><p>{x["role"]}. {x["who"]}. {"От " if len(set(pr)) > 1 else ""}{min(pr) // 1000} {min(pr) % 1000:03d} ₽.</p>'
        i, j = st.index('<h2>Специалисты и стоимость</h2>') + len('<h2>Специалисты и стоимость</h2>'), st.index('<h2>Как проходит первая встреча</h2>')
        st = st[:i] + cards + st[j:]
        st = re.sub(r'<ul>(<li><a href="/specialisty/[^<]+</a></li>)+</ul>', '', st)
    st = re.sub(r'<h2>Ещё по теме</h2><ul>.*?</ul>', '<p><a href="/stati">Все статьи</a></p>', st)
    st = re.sub(r'<h2>Другие специалисты центра</h2><ul>.*?</ul>', '<p><a href="/#specialisty">Другие специалисты центра</a></p>', st)
    ld = [x for x in re.findall(r'<script type="application/ld\+json">.*?</script>', s, re.S) if '"@type": "ProfessionalService", "name"' in x[:140]] if p['file'] == 'home.txt' else []
    o = ('<style>.rk-js #rk-static{display:none}body{background:#FBF1E1}</style><script>document.documentElement.classList.add("rk-js")</script>'
         + ''.join(ld) + st + f'<script src="{BASE}rk.js" data-p="{p["file"][:-4]}"></script>')
    open(f"{OUT}/{p['file']}", 'w', encoding='utf-8').write(o)
