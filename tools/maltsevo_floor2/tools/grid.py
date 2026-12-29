# walk grid (R walk, G wall at eye height), plan picture, grid.json
import numpy as np, json, cv2; from PIL import Image
z = np.load('m/tri.npz'); J = json.load(open('m/soup.json')); W = json.load(open('m/webmat.json')); mats, roots, doors = J['mats'], J['roots'], J['doors']
P = z['V'][z['F']]; MI, DR = z['MI'], z['DR']; kind = np.array([(W.get(m) or {}).get('kind', 'lit') for m in mats], dtype=object)[MI]
X0, Y1, C = 9.2, 13.6, .025; w, h = int((16.8 - X0) / C), int((Y1 - 2.6) / C); rng = np.random.default_rng(0)
def pts(sel):
    q = P[sel]; A = np.linalg.norm(np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]), axis=1) / 2; n = np.maximum(4, np.minimum(60000, (A / 1e-4)).astype(int)); i = np.repeat(np.arange(len(q)), n); r = rng.random((len(i), 2)); f = r.sum(1) > 1; r[f] = 1 - r[f]; return np.concatenate([q.reshape(-1, 3), q[i, 0] + (q[i, 1] - q[i, 0]) * r[:, :1] + (q[i, 2] - q[i, 0]) * r[:, 1:]])
def ras(p): im = np.zeros((h, w), np.uint8); x = ((p[:, 0] - X0) / C).astype(int); y = ((Y1 - p[:, 1]) / C).astype(int); k = (x >= 0) & (x < w) & (y >= 0) & (y < h); im[y[k], x[k]] = 1; return im
mz, Mz = P[..., 2].min(1), P[..., 2].max(1); a = pts((Mz > .13) & (mz < 1.85) & (DR == 0)); occ = ras(a[(a[:, 2] > .13) & (a[:, 2] < 1.85)]); g = pts((Mz > 1.45) & (mz < 1.6) & ~np.isin(kind, ['glass', 'smoked'])); wall = ras(g[(g[:, 2] > 1.4) & (g[:, 2] < 1.65)])
rooms = np.zeros((h, w), np.uint8); R = lambda x0, x1, y0, y1, m, v=1: m.__setitem__((slice(int((Y1 - y1) / C), int((Y1 - y0) / C)), slice(int((x0 - X0) / C), int((x1 - X0) / C))), v)
for q in ((9.40, 13.34, 3.45, 6.93), (9.40, 13.34, 7.02, 9.88), (13.52, 16.59, 4.45, 8.42), (14.14, 15.99, 8.58, 10.14), (13.77, 16.59, 10.30, 12.38)): R(*q, rooms)
e = cv2.dilate(occ, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (13, 13))); walk = (rooms > 0) & (e == 0); walk = walk.astype(np.uint8)
for q in ((10.60, 12.14, 6.70, 7.25), (13.30, 13.65, 7.42, 7.98), (14.56, 15.14, 8.25, 8.75), (14.56, 15.04, 9.95, 10.50)): R(*q, walk)          # doorways
R(11.58, 12.14, 9.60, 12.60, walk); R(11.58, 13.10, 12.55, 13.20, walk); R(12.36, 13.4, 9.86, 12.46, walk, 0)                                       # upper flight and landing
n, lab = cv2.connectedComponents(walk); keep = lab[int((Y1 - 8.2) / C), int((11.8 - X0) / C)]; walk = (lab == keep).astype(np.uint8); print('walk m2', round(walk.sum() * C * C, 1), 'parts', n)
im = np.zeros((h // 2, w // 2, 3), np.uint8); im[..., 0] = 255 * (cv2.resize(walk, (w // 2, h // 2), interpolation=cv2.INTER_AREA) > 0); im[..., 1] = 255 * (cv2.resize(wall * 255, (w // 2, h // 2), interpolation=cv2.INTER_AREA) > 60); Image.fromarray(im).save('web/out/walk.png', optimize=True); json.dump(dict(x0=X0, y1=Y1, c=C * 2), open('m/grid.json', 'w'))
S = json.load(open('web/out/stops.json'))
for s in S: x, y = s['at']; gx, gy = int((x - X0) / .05), int((Y1 - y) / .05); print(s['id'], 'walk' if im[gy, gx, 0] else '----', end='; ')
v = cv2.resize(im, None, fx=5, fy=5, interpolation=cv2.INTER_NEAREST)
for s in S: x, y = s['at']; cv2.circle(v, (int((x - X0) / .01), int((Y1 - y) / .01)), 7, (60, 120, 255), -1)
Image.fromarray(v).save('/tmp/walk.png')
