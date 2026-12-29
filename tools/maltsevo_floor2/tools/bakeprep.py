# soup.npz -> bake.blend : objects L1 L2 L3 (lightmap uv 'LM'), V (vertex light), EXT, and a table that says what each triangle is
import bpy, bmesh, json, re, math, time
import numpy as np
from mathutils import Vector
t0 = time.time()
z = np.load('/home/claude/f2/m/soup.npz'); J = json.load(open('/home/claude/f2/m/soup.json')); W = json.load(open('/home/claude/f2/m/webmat.json'))
mats, roots, doors = J['mats'], J['roots'], J['doors']
V, F, UV, MI, RT, DR, cls, flip, dbl, CN, iscl = [z[k] for k in ('V', 'F', 'UV', 'MI', 'RT', 'DR', 'cls', 'flip', 'dbl', 'CN', 'iscl')]
k = cls > 0; F, UV, MI, RT, DR, cls, flip, dbl, CN, iscl = [x[k] for x in (F, UV, MI, RT, DR, cls, flip, dbl, CN, iscl)]
F[flip] = F[flip][:, ::-1]; UV[flip] = UV[flip][:, ::-1]; CN[flip] = -CN[flip][:, ::-1]
P = V[F]; g = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]); A = np.linalg.norm(g, axis=1) / 2; NR = g / np.maximum(1e-12, np.linalg.norm(g, axis=1))[:, None]; C = P.mean(1)
bad = (CN * NR[:, None]).sum(2) < .05; CN[bad] = np.repeat(NR[:, None], 3, 1)[bad]
kind = np.array([W.get(m, {}).get('kind', 'lit') for m in mats])[MI]
special = np.isin(kind, ['glass', 'smoked', 'amber', 'mirror', 'emit', 'shade', 'tv'])
key = RT.astype(np.int64) * 1000 + MI; rn = np.array(roots, dtype=object)
rid = {r: i for i, r in enumerate(dict.fromkeys(roots))}; rkey = np.array([rid[r] for r in roots])[RT] * 1000 + MI
u, inv = np.unique(rkey, return_inverse=True); dens = np.bincount(inv, weights=np.ones(len(F))) / np.maximum(1e-6, np.bincount(inv, weights=A)); dens = dens[inv]; ar = np.bincount(inv, weights=A)[inv]
blind = np.array([bool(re.search('Blinds', r)) for r in roots])[RT]; curt = np.array([bool(re.search('curtain|roman', r)) for r in roots])[RT]
L = (cls == 1) & ~special & ~blind & ~curt & (((dens < 75) & (ar > .12)) | (A > .06))
VX = (cls == 1) & ~special & ~L
EXT = (cls == 2) & ~special
chunk = np.where((C[:, 0] + NR[:, 0] * .05) < 13.43, 1, np.where(C[:, 1] + NR[:, 1] * .05 < 10.22, 2, 3))
stairz = C[:, 1] > 9.9; chunk[(C[:, 0] < 13.45) | ((C[:, 2] < -.35))] = 1
for it in range(7):
    P = V[F]; el = np.stack([np.linalg.norm(P[:, (j + 1) % 3] - P[:, j], axis=1) for j in range(3)], 1); j = el.argmax(1); todo = np.where(VX & ~blind & (el.max(1) > .22) & (A > 4e-4))[0]
    if not len(todo) or len(F) > 420000: break
    jj = j[todo]; r = np.arange(len(todo)); a_, b_, c_ = jj, (jj + 1) % 3, (jj + 2) % 3
    f = F[todo]; pm = (V[f[r, a_]] + V[f[r, b_]]) / 2; vi = np.arange(len(V), len(V) + len(pm)); V = np.concatenate([V, pm])
    def halves(X, mid):
        x = X[todo]; h1 = np.stack([x[r, a_], mid, x[r, c_]], 1); h2 = np.stack([mid, x[r, b_], x[r, c_]], 1); return h1, h2
    f1, f2 = halves(F, vi); u1, u2 = halves(UV, (UV[todo][r, a_] + UV[todo][r, b_]) / 2); cm = CN[todo][r, a_] + CN[todo][r, b_]; cm /= np.maximum(1e-9, np.linalg.norm(cm, axis=1))[:, None]; c1, c2 = halves(CN, cm)
    F[todo] = f1; UV[todo] = u1; CN[todo] = c1; F = np.concatenate([F, f2]); UV = np.concatenate([UV, u2]); CN = np.concatenate([CN, c2]); A[todo] /= 2
    MI, RT, DR, cls, flip, dbl, iscl, kind, special, blind, L, VX, EXT, chunk, A, NR = [np.concatenate([x, x[todo]]) for x in (MI, RT, DR, cls, flip, dbl, iscl, kind, special, blind, L, VX, EXT, chunk, A, NR)]
    print('subdiv', it, len(todo), len(F), flush=True)
C = V[F].mean(1)
print('L', L.sum(), [round(A[L & (chunk == c)].sum(), 1) for c in (1, 2, 3)], 'V', VX.sum(), round(A[VX].sum(), 1), 'EXT', EXT.sum(), 'special', special.sum())
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene
BM = {}
def bmat(i):
    if i in BM: return BM[i]
    e = W.get(mats[i], {}); c = [((x / 255 + .055) / 1.055) ** 2.4 if x > 10 else x / 255 / 12.92 for x in e.get('rgb', (200, 190, 180))]
    m = bpy.data.materials.new('b%d' % i); m.use_nodes = True; p = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); p.inputs['Base Color'].default_value = (*[min(.82, x) for x in c], 1); p.inputs['Roughness'].default_value = .8
    n = m.node_tree.nodes.new('ShaderNodeTexImage'); n.name = 'BAKE'; m.node_tree.nodes.active = n; BM[i] = m; return m
def make(name, sel, shaft=False):
    f = F[sel]; uq, iv = np.unique(np.round(V[f.ravel()], 4), axis=0, return_inverse=True); fi = iv.reshape(-1, 3)
    if name == 'V' or name == 'EXT' or name[0] == 'L':
        # vertices are shared only inside one part, so that parts keep their own islands
        w = np.concatenate([np.round(V[f.ravel()], 4), np.repeat(RT[sel], 3)[:, None]], 1); uq, iv = np.unique(w, axis=0, return_inverse=True); fi = iv.reshape(-1, 3); uq = uq[:, :3]
    me = bpy.data.meshes.new(name); me.vertices.add(len(uq)); me.vertices.foreach_set('co', uq.ravel()); me.loops.add(len(fi) * 3); me.loops.foreach_set('vertex_index', fi.ravel().astype(np.int32)); me.polygons.add(len(fi)); me.polygons.foreach_set('loop_start', np.arange(0, len(fi) * 3, 3, dtype=np.int32)); me.polygons.foreach_set('loop_total', np.full(len(fi), 3, np.int32))
    ms = np.unique(MI[sel]); lut = {m: i for i, m in enumerate(ms)}
    for m in ms: me.materials.append(bmat(int(m)))
    me.polygons.foreach_set('material_index', np.array([lut[m] for m in MI[sel]], np.int32)); me.update()
    a = me.attributes.new('tri', 'INT', 'FACE'); a.data.foreach_set('value', np.where(sel)[0].astype(np.int32))
    o = bpy.data.objects.new(name, me); S.collection.objects.link(o); return o
out = {}
for c in (1, 2, 3):
    o = make('L%d' % c, L & (chunk == c)); me = o.data; n = len(me.vertices); co = np.zeros(n * 3); me.vertices.foreach_get('co', co); keep = co.copy(); co = co.reshape(-1, 3)
    if c == 1:                                        # the shaft below the floor is lit coarsely: shrink it for the unwrap
        lo = np.ones(n, bool); vi = np.zeros(len(me.loops), int); me.loops.foreach_get('vertex_index', vi); tri = np.zeros(len(me.polygons), int); me.attributes['tri'].data.foreach_get('value', tri)
        low = C[tri][:, 2] < -.35; idx = np.unique(vi.reshape(-1, 3)[low]); hi = np.unique(vi.reshape(-1, 3)[~low]); idx = np.setdiff1d(idx, hi); co[idx] = co[idx] * .4 + np.array([40, 0, 0]); me.vertices.foreach_set('co', co.ravel()); me.update()
    me.uv_layers.new(name='LM'); bpy.context.view_layer.objects.active = o; o.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(50), island_margin=0, area_weight=0, correct_aspect=True, scale_to_bounds=False)
    bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(rotate=True, rotate_method='AXIS_ALIGNED', margin_method='FRACTION', margin=.0024, shape_method='CONCAVE')
    bpy.ops.object.mode_set(mode='OBJECT'); o.select_set(False); me.vertices.foreach_set('co', keep); me.update()
    uv = np.zeros(len(me.loops) * 2); me.uv_layers['LM'].data.foreach_get('uv', uv); uv = uv.reshape(-1, 3, 2); e1 = uv[:, 1] - uv[:, 0]; e2 = uv[:, 2] - uv[:, 0]; ua = np.abs(e1[:, 0] * e2[:, 1] - e1[:, 1] * e2[:, 0]).sum() / 2
    print('L%d' % c, len(me.polygons), 'uv fill %.2f' % ua, uv.min().round(3), uv.max().round(3), round(time.time() - t0), flush=True)
o = make('V', VX); print('V verts', len(o.data.vertices), round(time.time() - t0), flush=True)
o.data.attributes.new('light', 'FLOAT_COLOR', 'CORNER'); o.data.attributes.active_color = o.data.attributes['light']
make('EXT', EXT)
np.savez_compressed('/home/claude/f2/m/tri.npz', F=F, UV=UV, MI=MI, RT=RT, DR=DR, cls=cls, dbl=dbl, CN=CN, iscl=iscl, V=V, chunk=chunk, L=L, VX=VX, EXT=EXT, special=special)
bpy.ops.wm.save_as_mainfile(filepath='/home/claude/f2/m/bake.blend', compress=False); print('done', round(time.time() - t0))
