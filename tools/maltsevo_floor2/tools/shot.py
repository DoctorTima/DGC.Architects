import sys, time, subprocess, os
from playwright.sync_api import sync_playwright
ids = sys.argv[1].split(','); out = sys.argv[2]; W, H = (int(x) for x in (sys.argv[3] if len(sys.argv) > 3 else '900x640').split('x')); extra = sys.argv[4] if len(sys.argv) > 4 else ''
p = subprocess.Popen(['python3', '-m', 'http.server', '8917', '-d', '/home/claude/f2/web/out'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(.8)
try:
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); pg = b.new_page(viewport=dict(width=W, height=H)); er = []
        pg.on('console', lambda m: er.append(m.text[:600]) if m.type in ('error', 'warning') else None); pg.on('pageerror', lambda e: er.append(str(e)[:600])); t = time.time(); pg.set_default_timeout(150000); pg.goto('http://localhost:8917/t.html?' + extra)
        try: pg.wait_for_function('window.ready', timeout=150000)
        except Exception as e: print('NOT READY', er[:6]); raise SystemExit
        print('ready', round(time.time() - t, 1), [e for e in er if 'GPU stall' not in e][:4])
        for i in ids:
            if i == 'iso': pg.evaluate('api.orbit(true)')
            elif i == 'top': pg.evaluate('api.top(true)')
            elif i[0] == '@': v = [float(x) for x in i[1:].split(':')]; pg.evaluate("v=>{api.goStop('hall_1',true);const p=api.st;setTimeout(()=>{p.pos.set(v[0],v[2],-v[1]);p.yaw=v[3];p.pitch=v[4]||0;api.request()},50)}", v)
            else: pg.evaluate(f"api.goStop('{i}',true)")
            pg.wait_for_timeout(900); pg.screenshot(path=f'{out}_{i}.png', timeout=60000)
        print('info', pg.evaluate('JSON.stringify([api.renderer.info.render,api.renderer.info.memory])'), [e for e in er if 'GPU stall' not in e][:4]); b.close()
finally: p.kill()
