# reflections of every room: captured once here, so that a phone does not render 30 views at the start
import subprocess, time, io, base64, os; from PIL import Image; from playwright.sync_api import sync_playwright
p = subprocess.Popen(['python3', '-m', 'http.server', '8933', '-d', '/home/claude/f2/web/out'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(.8)
try:
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); pg = b.new_page(viewport=dict(width=1024, height=512)); pg.goto('http://localhost:8933/t.html?capture=1&pr=1'); pg.wait_for_function('window.ready', timeout=150000)
        for k in 'ahbwc':
            s = pg.evaluate("""k=>{const T=api.T,m=new T.ShaderMaterial({toneMapped:false,uniforms:{e:{value:window.__opt.q.cubes[k]}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'uniform samplerCube e;varying vec2 v;void main(){float a=(v.x-.5)*6.2831853,b=(v.y-.5)*3.14159265;vec3 d=vec3(cos(b)*cos(a),sin(b),cos(b)*sin(a));vec3 c=clamp(textureCube(e,d).rgb/4.,0.,1.);c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));gl_FragColor=vec4(c,1.);}'}),q=new T.Mesh(new T.PlaneGeometry(2,2),m),s=new T.Scene();q.frustumCulled=false;s.add(q);api.renderer.render(s,new T.OrthographicCamera(-1,1,1,-1,0,1));return api.renderer.domElement.toDataURL('image/png').split(',')[1]}""", k)
            im = Image.open(io.BytesIO(base64.b64decode(s))).convert('RGB').resize((512, 256), Image.LANCZOS); im.save(f'web/out/env_{k}.webp', quality=92, method=6); im.save(f'/tmp/env_{k}.png'); print(k, os.path.getsize(f'web/out/env_{k}.webp'))
        b.close()
finally: p.kill()
