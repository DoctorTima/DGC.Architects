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
    ld = [x for x in re.findall(r'<script type="application/ld\+json">.*?</script>', s, re.S) if '"@type": "ProfessionalService", "name"' in x[:140]] if p['file'] == 'home.txt' else []
    o = ('<style>.rk-js #rk-static{display:none}body{background:#FBF1E1}</style><script>document.documentElement.classList.add("rk-js")</script>'
         + ''.join(ld) + st + f'<script src="{BASE}rk.js" data-p="{p["file"][:-4]}"></script>')
    open(f"{OUT}/{p['file']}", 'w', encoding='utf-8').write(o)
