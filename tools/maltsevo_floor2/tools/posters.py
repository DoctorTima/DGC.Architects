# poster pictures of the stage, plan for the small map, share picture
import subprocess, time, io; from PIL import Image; from playwright.sync_api import sync_playwright
p = subprocess.Popen(['python3', '-m', 'http.server', '8931', '-d', '/home/claude/f2/web/out'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(.8); D = 'site/img/'
try:
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        def page(w, h, s=2):
            pg = b.new_page(viewport=dict(width=w, height=h), device_scale_factor=1); pg.set_default_timeout(200000); pg.goto(f'http://localhost:8931/t.html?pr={s}'); pg.wait_for_function('window.ready'); pg.wait_for_timeout(500); return pg
        def cap(pg, w, h): return Image.open(io.BytesIO(__import__('base64').b64decode(pg.evaluate("(()=>{api.renderer.render(api.scene,api.camera);return api.renderer.domElement.toDataURL('image/png').split(',')[1]})()")))).convert('RGB').resize((w, h), Image.LANCZOS)
        pg = page(1440, 714); cap(pg, 2000, 992).save(D + 'plot.webp', quality=84, method=6); im = cap(pg, 2880, 1428); im.save('/tmp/model_wide.png'); pg.close()
        pg = page(1150, 900); cap(pg, 2300, 1800).save('pdf/i/model.jpg', quality=90, subsampling=0); pg.close()
        pg = page(390, 702); cap(pg, 900, 1620).save(D + 'plot_m.webp', quality=82, method=6); pg.close()
        pg = page(760, 1100, 1); s = pg.evaluate("""(()=>{const T=api.T,c=new T.OrthographicCamera(-3.8,3.8,5.5,-5.5,.1,60);c.position.set(13,30,-8.1);c.up.set(0,0,-1);c.lookAt(13,0,-8.1);c.updateMatrixWorld();for(const k of ['outside','ceil','shaft'])api.parts[k].forEach(o=>o.visible=false);api.scene.background=new T.Color(0xEFEEEA);api.renderer.render(api.scene,c);return api.renderer.domElement.toDataURL('image/png').split(',')[1]})()"""); Image.open(io.BytesIO(__import__('base64').b64decode(s))).convert('RGB').resize((456, 660), Image.LANCZOS).save(D + 'plan.webp', quality=84, method=6); b.close()
finally: p.kill()
h = Image.open('fin/bed_1.png').convert('RGB'); w0, h0 = h.size; H = round(w0 * 630 / 1200); y = round(h0 * .36); h.crop((0, y, w0, y + H)).resize((1200, 630), Image.LANCZOS).save(D + 'share.jpg', quality=86)
