import numpy as np, json
G = json.load(open('/home/claude/f2/m/gain.json')); z = np.load('/home/claude/f2/m/tri.npz')
def room(x, y): return np.where(x < 13.43, np.where(y < 6.95, 'a', np.where(y < 9.9, 'h', 's')), np.where(y < 8.5, 'b', np.where(y < 10.22, 'w', 'c')))
P = z['V'][z['F']]; C = P.mean(1); g = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]); N = g / np.maximum(1e-12, np.linalg.norm(g, axis=1))[:, None]; Q = C + N * .06
R = room(Q[:, 0], Q[:, 1]); TG = np.array([G['room'][r] for r in 'ahsbwc'])[np.searchsorted(np.array(sorted('ahsbwc')), R)] if 0 else np.stack([np.array([G['room'][r][i] for r in R]) for i in range(3)], 1)
def atlas_gain(c, n):
    import bpy, cv2
    if not hasattr(atlas_gain, 'b'): bpy.ops.wm.open_mainfile(filepath='/home/claude/f2/m/bake.blend'); atlas_gain.b = 1
    o = bpy.data.objects['L%d' % c]; t = np.zeros(len(o.data.polygons), int); o.data.attributes['tri'].data.foreach_get('value', t); u = np.zeros(len(o.data.loops) * 2); o.data.uv_layers['LM'].data.foreach_get('uv', u); u = u.reshape(-1, 3, 2); k = 512; im = np.zeros((k, k, 3), np.float32); w = np.zeros((k, k), np.uint8)
    p = np.stack([u[..., 0] * k, (1 - u[..., 1]) * k], 2)
    for q, i in zip(p, t): cv2.fillConvexPoly(im, np.round(q * 16).astype(np.int32), [float(x) for x in TG[i]], shift=4); cv2.fillConvexPoly(w, np.round(q * 16).astype(np.int32), 1, shift=4)
    d, lab = cv2.distanceTransformWithLabels((w == 0).astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL); ys, xs = np.where(w > 0); im = im[ys, xs][lab - 1] if lab.max() == len(ys) else im
    return cv2.resize(im, (n, n), interpolation=cv2.INTER_NEAREST)
