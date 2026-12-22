#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Достаёт из готовых страниц чистый текст для поисковиков: seo_extract.py <публичная копия> <выход.json>
Открывает страницу как посетитель, собирает заголовки, абзацы, вопросы-ответы; специалистов берёт из данных целиком."""
import asyncio, json, mimetypes, os, re, subprocess, sys, tempfile
from playwright.async_api import async_playwright
SITE, OUT = os.path.abspath(sys.argv[1]) + '/', sys.argv[2]

page = open(SITE + 'index.html', encoding='utf-8').read()
js = re.search(r'<script type="text/x-dc" data-dc-script[^>]*>(.*?)</script>', page, re.S).group(1)
js = js[:re.search(r'^class Component', js, re.M).start()] + '\nprocess.stdout.write(JSON.stringify(SPECIALISTS));'
with tempfile.NamedTemporaryFile('w', suffix='.js', delete=False, encoding='utf-8') as f:
    f.write(js)
specs = json.loads(subprocess.run(['node', f.name], capture_output=True, text=True, check=True).stdout)

GRAB = r'''() => {
  const out = [], seen = new Set();
  const skip = 'header,nav,footer,form,aside,button,[role=dialog],[aria-hidden=true],svg,script,style';
  const t = e => (e.tagName === 'DD' ? e.innerText : e.textContent).replace(/\s+/g, ' ').trim();
  document.querySelectorAll('h1,h2,h3,p,li,dt,dd,figcaption,summary,blockquote').forEach(e => {
    const sec = e.closest('section'), id = sec ? sec.id : '';
    if (e.closest(skip) || e.querySelector('h1,h2,h3,p,li,dt,dd')) return;
    if (id === 'zapis' && e.tagName !== 'H2') return;
    if (id === 'specialisty' && !/^H2$/.test(e.tagName)) return;
    let x = t(e); if (e.tagName === 'SUMMARY') x = x.replace(/\s*[+×]$/, '');
    if (!x || x.length < 2) return;
    const k = e.tagName + x; if (seen.has(k)) return; seen.add(k);
    out.push([e.tagName.toLowerCase(), x, id]);
  });
  return out;
}'''

async def main():
    async def h(r):
        u = r.request.url.split('?')[0].split('#')[0]
        if u.startswith('https://k.test/'):
            f = SITE + (u[15:] or 'index.html')
            if os.path.isfile(f):
                return await r.fulfill(body=open(f, 'rb').read(), content_type=mimetypes.guess_type(f)[0] or 'application/octet-stream')
        await r.abort()
    async with async_playwright() as pw:
        b = await pw.chromium.launch(); c = await b.new_context(viewport={'width': 1440, 'height': 900}); await c.route('**/*', h)
        pg = await c.new_page(); await pg.goto('https://k.test/index.html'); await pg.wait_for_timeout(5500)
        home = await pg.evaluate(GRAB); await b.close()
    json.dump({'home': home, 'specs': specs}, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
asyncio.run(main())
