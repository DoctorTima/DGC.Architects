# the lower edge of the TV is straight in reality: two renders showed it wavy
import numpy as np, cv2; from PIL import Image
load = lambda k: np.asarray(Image.open(f'fin0/{k}.png').convert('RGB')).astype(np.float32)
save = lambda k, o: Image.fromarray(np.clip(o + .5, 0, 255).astype(np.uint8)).save(f'fin/{k}.png')
line = lambda p, q: (lambda x: p[1] + (q[1] - p[1]) * (x - p[0]) / (q[0] - p[0]))
def samp(a, x, y): i = int(np.floor(y)); t = y - i; return a[i, x] * (1 - t) + a[i + 1, x] * t
# ---- bed_3
a = load('bed_3'); o = a.copy(); f = line((2575, 1380.5), (2999, 1494.5)); D = 96; x0, x1 = 2655, 2912
def prof(cs): return np.mean([[samp(a, x, f(x) + d + .5) for d in range(D + 1)] for x in cs], 0)
PL, PR = prof(range(x0 - 26, x0)), prof(range(x1, x1 + 26)); low = cv2.GaussianBlur(a, (0, 0), 14); hi = a - cv2.GaussianBlur(a, (0, 0), 5)
for x in range(x0, x1):
    t = (x - x0) / (x1 - x0); P = PL * (1 - t) + PR * t; g = low[int(f(x)) + D, x] / np.maximum(1, P[-1]); y0 = int(np.floor(f(x)))
    for y in range(y0, y0 + D):
        d = y - f(x); c = np.clip(d + .5, 0, 1); dd = np.clip(d, 0, D - .01); i = int(dd); v = (P[i] * (1 - dd + i) + P[i + 1] * (dd - i)) * (1 + (g - 1) * dd / D) + hi[y + 105, x]; w = np.clip((D - d) / 24, 0, 1); glass = a[y0 - 8, x]; o[y, x] = (v * w + a[y, x] * (1 - w)) * c + glass * (1 - c)
lx0, lx1 = 2738, 2800
for x in range(lx0, lx1):
    t = (x - lx0) / (lx1 - lx0)
    for y in range(1418, int(f(x)) + 1): e = f(x) - y; o[y, x] = a[int(f(lx0 - 8) - e - 3), lx0 - 8] * (1 - t) + a[int(f(lx1 + 8) - e - 3), lx1 + 8] * t
save('bed_3', o); o3 = o
# ---- bed_2
a = load('bed_2'); o = a.copy(); g = lambda X, Y: (60 + (X - 660) / 1.05, 1250 + Y / 1.05); f = line(g(1062, 820), g(995, 860)); lamp = line(g(880, 768), g(1001, 960)); xa, xb = int(g(955, 0)[0]), int(g(1000, 0)[0]); sh = xb - xa + 6
for x in range(xa, xb):
    y0 = int(np.floor(f(x)))
    for y in range(y0, y0 + 60):
        if y > lamp(x) - 2.5: break
        d = y - f(x); c = np.clip(d + .5, 0, 1); w = np.clip((60 - d) / 14, 0, 1); v = samp(a, x + sh, f(x + sh) + max(d, 1.5)); o[y, x] = (v * w + a[y, x] * (1 - w)) * c + a[y0 - 6, x] * (1 - c)
save('bed_2', o)
p = Image.open('fin/bed_3.png').crop((2350, 1100, 3000, 1650)); b = Image.open('fin/bed_2.png').crop((260, 1900, 560, 2250)); W = Image.new('RGB', (1130, 550), 'white'); W.paste(p, (0, 0)); W.paste(b.resize((471, 550)), (660, 0)); W.save('/tmp/tv.jpg', quality=93)
