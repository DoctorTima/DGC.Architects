import json, re, io, subprocess, os
import numpy as np
from PIL import Image
M = json.load(open('m/mats.json')); J = json.load(open('m/soup.json')); mats = J['mats']
z = np.load('m/soup.npz'); used = set(np.unique(z['MI'][z['cls'] > 0]).tolist())
def lin(c): c = np.asarray(c, float) / 255; return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
W = {}; canon = {}
CUST = {'frame_brown': (62, 48, 41), 'handle_silver': (176, 174, 170), 'window_glass': (214, 222, 222), 'blind_wood': (214, 180, 142), 'blind_cord': (92, 84, 78), 'grout': (186, 172, 154), 'a1_frame': (143, 73, 53),  'spot_on': (255, 244, 222), 'spot_ring': (235, 228, 216)}
def tint(im, sk):
    a = int(sk['avg']); avg = [a & 255, (a >> 8) & 255, (a >> 16) & 255]; b = io.BytesIO(); im.save(b, 'PNG')
    r = subprocess.run(['python3', '/home/claude/dgc.architects/tools/maltsevo3d/colorize.py', *map(str, sk['color']), str(sk['cz']), *map(str, avg)], input=b.getvalue(), capture_output=True)
    return Image.open(io.BytesIO(r.stdout))
BIG = r'_17$|Creative|Рогожка|Бокс 2|_16$|_11$|K:_$|mupfel|Ворс|Color_000\]$|D:_$'
for i, m in enumerate(mats):
    if i not in used: continue
    base = re.sub(r'\.\d{3}$', '', m)
    if base.startswith('W:'):
        if base == 'W:a1':
            im = Image.open('tex/a1.png').convert('RGB'); im.save('web/tex/a1.webp', quality=88); im.save('web/tex/a1.png'); W[m] = dict(tex='a1', key='a1', rgb=[150, 130, 110], alpha=False); continue
        n = base[2:]; rgb = CUST.get(n, (235, 219, 201)); W[m] = dict(rgb=list(rgb), tex=None, key=n); continue
    v = M.get(m) or M.get(base) or {}; sk = v.get('sk') or {}; e = dict(tex=None, key=base)
    if v.get('tex'):
        im = Image.open(v['tex']).convert('RGBA')
        if sk.get('type') == 2: im = tint(im, sk).convert('RGBA')
        al = np.asarray(im)[..., 3]; hasa = (al < 128).mean() > .02
        mx = 1024 if re.search(BIG, base) else 512
        if '_17' in base: mx = 1600
        s = min(1, mx / max(im.size)); im = im.resize((max(4, round(im.width * s)), max(4, round(im.height * s))), Image.LANCZOS) if s < 1 else im
        fn = re.sub(r'[^A-Za-z0-9]+', '_', base.encode('ascii', 'ignore').decode()).strip('_') + '_%d' % i
        im = im if hasa else im.convert('RGB'); im.save(f'web/tex/{fn}.webp', quality=82, method=6); im.save(f'web/tex/{fn}.png')
        px = np.asarray(im.convert('RGBA')).reshape(-1, 4); px = px[px[:, 3] > 128][:, :3]; e['tex'] = fn; e['alpha'] = bool(hasa); e['rgb'] = [int(c) for c in px.mean(0)]
    else:
        c = sk.get('color')
        if not c and v.get('col'): c = [int(round(255 * (12.92 * x if x < .0031308 else 1.055 * x ** (1 / 2.4) - .055))) for x in v['col']]
        e['rgb'] = c or [200, 190, 178]
    e['a'] = v.get('alpha', 1); W[m] = e
# kinds
for m, e in W.items():
    k = 'lit'
    if re.search(r'Glass Smoked', m): k = 'smoked'
    elif re.search(r'Translucent_Glass|window_glass|Стекло_лампы', m): k = 'glass'
    elif '咖色' in m: k = 'amber'
    elif re.search(r'Mirror 01|амальгама', m): k = 'mirror'
    elif re.search(r'spot_on|SKP Default|СВЕТ|Bulb_A60|Bulb_E14|опалов|emissive|led$', m): k = 'emit'
    elif re.search(r'[Аа]бажур|Shade_Linen|Shade_Lining|Mantis_Linen|Ткань_под_лён', m): k = 'shade'
    elif re.search(r'Brass|Латунь|латун|Золото|bronze|M:_7$|Aluminium|никель|Nickel|ALU|handle_silver|Metall1|Metal Corr', m): k = 'metal'
    elif re.search(r'Color_009\]$', m) and m[0] == 'M': k = 'tv'
    e['kind'] = k
json.dump(W, open('m/webmat.json', 'w'), ensure_ascii=False, indent=0)
from collections import Counter
print(len(W), Counter(e['kind'] for e in W.values())); print([m for m, e in W.items() if e['kind'] in ('metal', 'glass', 'amber', 'mirror', 'tv', 'emit', 'shade')]); print([(m, e['rgb']) for m, e in W.items() if not e['tex']])
print(sum(os.path.getsize('web/tex/' + f) for f in os.listdir('web/tex') if f.endswith('webp')) / 1e6, 'MB')
