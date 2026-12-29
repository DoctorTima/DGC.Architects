import sys, time, subprocess
from playwright.sync_api import sync_playwright
mode, steps, out = sys.argv[1], sys.argv[2].replace(';;', '\x01').split(';'), sys.argv[3]; W, H = (1440, 900) if mode == 'd' else (393, 852)
p = subprocess.Popen(['python3', '-m', 'http.server', '8921', '-d', '/home/claude/f2/site'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(.8)
try:
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); c = b.new_context(viewport=dict(width=W, height=H), device_scale_factor=1 if mode == 'd' else 2, has_touch=mode != 'd', is_mobile=mode != 'd', user_agent=None if mode == 'd' else 'Mozilla/5.0 (iPhone; CPU iPhone OS 16_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.2 Mobile/15E148 Safari/604.1'); pg = c.new_page(); er = []; pg.on('pageerror', lambda e: er.append(str(e)[:400])); pg.on('console', lambda m: er.append(m.text[:300]) if m.type == 'error' else None); pg.goto('http://localhost:8921/'); pg.evaluate("document.querySelector('#stage').scrollIntoView({block:'center'})")
        pg.wait_for_function('window.__f2', timeout=120000); pg.wait_for_timeout(1500); i = 0
        for s in [q.replace('\x01', ';') for q in steps]:
            if s.startswith('click '): (pg.tap if mode != 'd' else pg.click)(s[6:])
            elif s.startswith('js '): print(s, '->', pg.evaluate(s[3:]))
            elif s.startswith('wait '): pg.wait_for_timeout(int(s[5:]))
            elif s.startswith('drag '): x0, y0, x1, y1 = map(int, s[5:].split()); pg.mouse.move(x0, y0); pg.mouse.down(); pg.mouse.move((x0 + x1) // 2, (y0 + y1) // 2, steps=4); pg.mouse.move(x1, y1, steps=4); pg.mouse.up()
            elif s.startswith('at '): x, y = map(int, s[3:].split()); pg.mouse.click(x, y)
            elif s == 'shot': pg.screenshot(path=f'{out}{i}.png', timeout=60000); i += 1
        print('errors', er); b.close()
finally: p.kill()
