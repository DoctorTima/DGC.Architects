import sys, time, subprocess
from playwright.sync_api import sync_playwright
mode = sys.argv[1]; W, H = (1440, 900) if mode == 'd' else (390, 844)
p = subprocess.Popen(['python3', '-m', 'http.server', '8921', '-d', '/home/claude/f2/site'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(.8)
try:
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); c = b.new_context(viewport=dict(width=W, height=H), device_scale_factor=1, has_touch=mode != 'd', is_mobile=mode != 'd'); pg = c.new_page(); er = []; pg.on('pageerror', lambda e: er.append(str(e)[:300])); pg.goto('http://localhost:8921/'); pg.wait_for_timeout(2500); pg.screenshot(path=f'/tmp/pg_{mode}0.png')
        h = pg.evaluate('document.documentElement.scrollHeight'); print('height', h, 'overflow', pg.evaluate('document.documentElement.scrollWidth'), er)
        for y in range(0, h, 700): pg.evaluate(f'window.scrollTo(0,{y})'); pg.wait_for_timeout(120)
        pg.evaluate('window.scrollTo(0,0)'); pg.wait_for_timeout(300); pg.screenshot(path=f'/tmp/pg_{mode}.png', full_page=True, timeout=60000); b.close()
finally: p.kill()
