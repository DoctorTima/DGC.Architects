# compare each viewpoint with its render and move the light of every room towards the renders
import numpy as np, json; from PIL import Image
G = json.load(open('m/gain.json')); lin = lambda a: np.where(a <= .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4); acc = {}
def m(p): a = np.asarray(Image.open(p).convert('RGB').resize((200, 150))).reshape(-1, 3) / 255; l = a.mean(1); q = np.percentile(l, [25, 88]); return lin(a[(l > q[0]) & (l < q[1])]).mean(0)
RM = {'hall': 'h', 'study': 'a', 'bed': 'b', 'ward': 'w', 'bath': 'c'}
for s in json.load(open('web/out/stops.json')):
    k = s['id']; r = RM[k.split('_')[0]]; r = 's' if k == 'hall_2' else r
    if k in ('bed_5',): continue
    a, b = m(f'/tmp/s_{k}.png'), m(f'fin/{k}.png'); acc.setdefault(r, []).append(np.log(b / a)); print(k, a.round(3), b.round(3), (b / a).round(2))
for r, v in acc.items(): g = np.exp(np.mean(v, 0)); G['room'][r] = [round(float(x * y), 3) for x, y in zip(G['room'][r], g)]; print(r, g.round(2), G['room'][r])
json.dump(G, open('m/gain.json', 'w'))
