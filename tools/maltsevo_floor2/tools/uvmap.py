# per atlas: world position, normal and room gain of every texel (cached)
import numpy as np, bpy, cv2, sys
sys.path.insert(0, '/home/claude/f2/tools'); from roomgain import R as ROOM
z = np.load('/home/claude/f2/m/tri.npz'); V, F, CN = z['V'], z['F'], z['CN']; n = 2048
bpy.ops.wm.open_mainfile(filepath='/home/claude/f2/m/bake.blend')
for c in (1, 2, 3):
    o = bpy.data.objects['L%d' % c]; t = np.zeros(len(o.data.polygons), int); o.data.attributes['tri'].data.foreach_get('value', t); u = np.zeros(len(o.data.loops) * 2); o.data.uv_layers['LM'].data.foreach_get('uv', u); u = u.reshape(-1, 3, 2)
    pos = np.zeros((n, n, 3), np.float32); nor = np.zeros((n, n, 3), np.float32); rm = np.zeros((n, n), np.uint8); idx = np.full((n, n), -1, np.int32)
    for q, i in zip(u, t):
        p = np.stack([q[:, 0] * n - .5, (1 - q[:, 1]) * n - .5], 1); x0, y0 = np.maximum(0, np.floor(p.min(0)).astype(int) - 1); x1, y1 = np.minimum(n - 1, np.ceil(p.max(0)).astype(int) + 1); X, Y = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1)); d = (p[1, 0] - p[0, 0]) * (p[2, 1] - p[0, 1]) - (p[2, 0] - p[0, 0]) * (p[1, 1] - p[0, 1])
        if abs(d) < 1e-9: continue
        b = ((X - p[0, 0]) * (p[2, 1] - p[0, 1]) - (p[2, 0] - p[0, 0]) * (Y - p[0, 1])) / d; cc = ((p[1, 0] - p[0, 0]) * (Y - p[0, 1]) - (X - p[0, 0]) * (p[1, 1] - p[0, 1])) / d; a = 1 - b - cc; m = np.minimum(np.minimum(a, b), cc) > -.03
        w = np.clip(np.stack([a, b, cc], 2)[m], 0, 1); w /= w.sum(1, keepdims=True); ys, xs = Y[m], X[m]; P = V[F[i]]; pos[ys, xs] = w @ P; g = np.cross(P[1] - P[0], P[2] - P[0]); nor[ys, xs] = g / max(1e-9, np.linalg.norm(g)); rm[ys, xs] = 'ahsbwc'.index(ROOM[i]) + 1; idx[ys, xs] = i
    lab = cv2.connectedComponents((rm > 0).astype(np.uint8), connectivity=4)[1]; dt = cv2.distanceTransform((rm > 0).astype(np.uint8), cv2.DIST_L2, 5); mx = np.zeros(lab.max() + 1); np.maximum.at(mx, lab.ravel(), dt.ravel()); thin = (mx[lab] < 14) & (rm > 0); np.savez_compressed(f'/home/claude/f2/m/uv{c}.npz', pos=pos, nor=nor, rm=rm, thin=thin); print(c, 'covered', round((rm > 0).mean(), 2), 'thin', round((thin.sum() / (rm > 0).sum()), 3), 'islands', lab.max())
