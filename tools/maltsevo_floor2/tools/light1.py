import numpy as np, json, sys, os, cv2; from PIL import Image
TAG, i = sys.argv[1], int(sys.argv[2]); S = '/home/claude/f2/'; out = S + 'web/out/'; cf = S + f'm/{TAG}_L{i}_clean.npy'; U = np.load(S + f'm/uv{i}.npz'); rm = U['rm']
def vox(P0, N, pl, L, H):
    """mean light in cells of size H on the same plane, trilinear between cells; and its standard error"""
    P = P0 / H; key = lambda c: ((((c[:, 0] + 600).astype(np.int64) * 1700 + c[:, 1] + 600) * 1700 + c[:, 2] + 600) * 125 + (N[:, 0] + 2) * 25 + (N[:, 1] + 2) * 5 + N[:, 2] + 2) * 1200 + pl + 600
    uq, inv = np.unique(key(np.floor(P).astype(int)), return_inverse=True); cnt = np.bincount(inv).astype(float); M = np.stack([np.bincount(inv, L[:, j]) for j in range(3)], 1); l = L.mean(1); mu = np.bincount(inv, l) / cnt; va = np.maximum(0, np.bincount(inv, l * l) / cnt - mu * mu); Pq = P - .5; b = np.floor(Pq).astype(int); f = (Pq - b).astype(np.float32); acc = np.zeros((len(Pq), 3)); ww = np.zeros(len(Pq)); vv = np.zeros(len(Pq)); tw = np.zeros(len(Pq))
    for d in range(8):
        dx, dy, dz = d & 1, d >> 1 & 1, d >> 2 & 1; w = (f[:, 0] if dx else 1 - f[:, 0]) * (f[:, 1] if dy else 1 - f[:, 1]) * (f[:, 2] if dz else 1 - f[:, 2]); kk = key(b + [dx, dy, dz]); j = np.clip(np.searchsorted(uq, kk), 0, len(uq) - 1); w = w * (uq[j] == kk); acc += M[j] * w[:, None]; ww += cnt[j] * w; vv += va[j] * cnt[j] * w; tw += w
    o = ww > 0; m = np.where(o[:, None], acc / np.maximum(1e-6, ww)[:, None], L); n = ww / np.maximum(1e-6, tw); return m.astype(np.float32), np.sqrt(vv / np.maximum(1e-6, ww) / np.maximum(1, n)).astype(np.float32)
if not os.path.exists(cf):
    a = np.load(S + f'm/{TAG}_L{i}.npy').astype(np.float32); have = (rm > 0) & (a.sum(2) > 0); n = a.shape[0]; P0 = U['pos'][have]; Nx = U['nor'][have]; N = np.round(Nx * 2).astype(int); pl = np.round((P0 * Nx).sum(1) / .03 + .13).astype(int); L = np.minimum(a[have], 8.0); H = {1: .055, 2: .04, 3: .035}[i]
    sc = [vox(P0, N, pl, L, H * 2 ** k) for k in range(4)]; v = sc[3][0]                       # from coarse to fine: a finer mean is taken only where it really differs
    for k in (2, 1, 0):
        d = sc[k][0] - sc[k + 1][0]; t = np.abs(d.mean(1)) / np.maximum(1e-5, sc[k][1]); w = np.clip((t - 2.6) / 1.6, 0, 1); w, _ = vox(P0, N, pl, np.repeat(w[:, None], 3, 1), H * 2 ** k); r = sc[k][0] - v; v = v + np.clip(w[:, :1] * 1.6 - .25, 0, 1) * r
    for _ in range(2): v, _s = vox(P0, N, pl, v, H * .7)
    a[have] = v; d, lab = cv2.distanceTransformWithLabels((~have).astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL); ys, xs = np.where(have); lut = np.zeros(lab.max() + 1, int); lut[lab[ys, xs]] = np.arange(len(ys)); near = lut[lab]; np.save(cf, a[ys, xs][near]); np.save(S + f'm/uv{i}_rm.npy', rm[ys, xs][near])
a = np.load(cf); rn = np.load(S + f'm/uv{i}_rm.npy'); G = json.load(open(S + 'm/gain.json'))['room']; g = np.array([[1, 1, 1]] + [G[r] for r in 'ahsbwc'], np.float32); a = a * g[rn]
m = float(min(3.2, np.percentile(a[rm > 0], 99.6))); v = np.clip(a / m, 0, 1); s = np.where(v < .0031308, v * 12.92, 1.055 * v ** (1 / 2.4) - .055) * 255; s = np.clip(s + np.random.default_rng(1).triangular(-.7, 0, .7, s.shape[:2])[..., None], 0, 255)
im = Image.fromarray((s + .5).astype(np.uint8)); im.save(out + f'l{i}.webp', quality=96, method=6); im.resize((im.width // 2, im.height // 2), Image.LANCZOS).save(out + f'l{i}_s.webp', quality=95, method=6); J = S + 'm/max.json'; q = json.load(open(J)) if os.path.exists(J) else {}; q[f'l{i}'] = m; json.dump(q, open(J, 'w')); print(i, 'max', round(m, 2), os.path.getsize(out + f'l{i}.webp') // 1024, 'KB')
