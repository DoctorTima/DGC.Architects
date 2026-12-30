#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Тестовая версия для показа: те же страницы, что пойдут на Тильду, но обычными файлами на GitHub Pages.
build_preview.py <папка с кодом для Тильды> <выход> <путь на сайте, например /DGC.Architects/ryzhiy-kot/preview>"""
import html, json, os, re, shutil, sys
SRC, OUT, PFX = sys.argv[1], sys.argv[2], sys.argv[3].rstrip('/')
shutil.rmtree(OUT, ignore_errors=True)
for p in json.load(open(os.path.join(SRC, 'pages.json'), encoding='utf-8')):
    s = open(os.path.join(SRC, p['file']), encoding='utf-8').read()
    s = re.sub(r'<script type="application/ld\+json">.*?</script>\n?', '', s, flags=re.S)
    s = re.sub(r'href="/stati(\?[^"]*)?"', lambda m: f'href="{PFX}/stati/{m.group(1) or ""}"', s)
    s = re.sub(r'href="/((?:stati|specialisty)/[a-z-]+|politika|soglasie)"', rf'href="{PFX}/\1/"', s)
    s = re.sub(r'href="/(?=["#?])', f'href="{PFX}/', s)
    s = s.replace("const ARTICLE_URL = '/stati/'", f"const ARTICLE_URL = '{PFX}/stati/'")
    assert not re.search(r'href="/(?!DGC)', s), (p['file'], re.findall(r'href="/(?!DGC)[^"]*"', s)[:3])
    d = os.path.join(OUT, p['alias']); os.makedirs(d, exist_ok=True)
    open(os.path.join(d, 'index.html'), 'w', encoding='utf-8').write(f'''<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>{html.escape(p['title'])}</title>
<meta name="description" content="{html.escape(p['descr'])}">
<link rel="icon" href="https://doctortima.github.io/DGC.Architects/ryzhiy-kot/assets/cat_clean.svg" type="image/svg+xml">
</head>
<body>
{s}
</body>
</html>
''')
print(sum(len(f) for _, _, f in os.walk(OUT)), 'страниц')
