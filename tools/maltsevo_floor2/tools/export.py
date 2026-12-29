# tri.npz + baked light -> raw.glb (own writer): nodes "part|chunk", materials "kind|key|light|side"
import numpy as np, json, struct, sys, re, os, bpy, shutil
from PIL import Image
TAG = sys.argv[1]; VMAX = 4.0
z = np.load('m/tri.npz'); J = json.load(open('m/soup.json')); W = json.load(open('m/webmat.json')); mats, roots, doors = J['mats'], J['roots'], J['doors']
V, F, UV, MI, RT, DR, dbl, CN, iscl, chunk, L, VX, EXT, special = [z[k] for k in ('V', 'F', 'UV', 'MI', 'RT', 'DR', 'dbl', 'CN', 'iscl', 'chunk', 'L', 'VX', 'EXT', 'special')]
P = V[F]; C = P.mean(1); g = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]); NR = g / np.maximum(1e-12, np.linalg.norm(g, axis=1))[:, None]
LMUV = np.zeros((len(F), 3, 2)); COL = np.ones((len(F), 3, 3))
bpy.ops.wm.open_mainfile(filepath='/home/claude/f2/m/bake.blend')
def tri(o): a = np.zeros(len(o.data.polygons), int); o.data.attributes['tri'].data.foreach_get('value', a); return a
for c in (1, 2, 3):
    o = bpy.data.objects['L%d' % c]; u = np.zeros(len(o.data.loops) * 2); o.data.uv_layers['LM'].data.foreach_get('uv', u); LMUV[tri(o)] = u.reshape(-1, 3, 2)
t = tri(bpy.data.objects['V']); v = np.load(f'm/{TAG}_V.npy').reshape(-1, 3, 3)
# smooth vertex light: average over corners with the same place and a close normal
q = np.concatenate([np.round(P[t].reshape(-1, 3) * 2000), np.round(CN[t].reshape(-1, 3) * 2.2)], 1).astype(np.int32); _, inv = np.unique(q, axis=0, return_inverse=True); inv = inv.ravel(); s = np.stack([np.bincount(inv, v.reshape(-1, 3)[:, i]) for i in range(3)], 1) / np.bincount(inv)[:, None]; # then a few passes along the edges of the mesh (keeps the shading, takes away the grain)
_p = np.round(P[t].reshape(-1, 3) * 2000).astype(np.int64); _, pid = np.unique(_p[:, 0] * 10**10 + _p[:, 1] * 10**5 + _p[:, 2], return_inverse=True); nid = inv.reshape(-1, 3); m_ = len(s); cn_ = np.zeros((m_, 3)); np.add.at(cn_, inv, CN[t].reshape(-1, 3)); cn_ /= np.maximum(1e-9, np.linalg.norm(cn_, axis=1))[:, None]
E_ = np.concatenate([nid[:, [0, 1]], nid[:, [1, 2]], nid[:, [2, 0]]]); E_ = np.concatenate([E_, E_[:, ::-1]])
# the same place with another normal is a neighbour too, if the normals are close
o_ = np.argsort(pid); a_, b_ = inv[o_][:-1], inv[o_][1:]; k_ = (pid[o_][:-1] == pid[o_][1:]) & (a_ != b_); E_ = np.concatenate([E_, np.stack([a_[k_], b_[k_]], 1), np.stack([b_[k_], a_[k_]], 1)]); E_ = np.unique(E_, axis=0); w_ = np.clip((cn_[E_[:, 0]] * cn_[E_[:, 1]]).sum(1), 0, 1) ** 4; W_ = np.bincount(E_[:, 0], w_, m_) + 1e-9
for _i in range(10): avg = np.stack([np.bincount(E_[:, 0], w_ * s[E_[:, 1], j], m_) for j in range(3)], 1) / W_[:, None]; s = np.where(W_[:, None] > .2, s * .35 + avg * .65, s)
COL[t] = np.clip(s[inv].reshape(-1, 3, 3) / VMAX, 0, 1)
import sys as _s; _s.path.insert(0, '/home/claude/f2/tools'); from roomgain import TG
COL[t] = np.clip(COL[t] * TG[t][:, None], 0, 1)
_r = np.array(['разное1' in m for m in mats])[MI]; _u = P[..., 2].mean(1) > 1.8
for _q in (_r & _u & VX, _r & ~_u & VX):
    if _q.any(): COL[_q] = COL[_q].reshape(-1, 3).mean(0); print('cane', _q.sum(), COL[_q][0, 0].round(3))
arch = np.array([bool(re.search(r':_5$|Creative|grout', m)) for m in mats])
_o = (~special) & (DR == 0) & (((C[:, 0] > 13.42) & (C[:, 1] < 3.95)) | ((C[:, 0] > 13.42) & (C[:, 1] > 12.95)) | ((np.abs(C[:, 0] - 13.88) < .02) & (NR[:, 0] > .9) & (C[:, 1] > 12.5))); EXT = EXT | _o; L = L & ~_o; VX = VX & ~_o; print('outer', _o.sum())
n = NR[EXT]; k = .86 + .14 * np.clip(n[:, 2], 0, 1) - .30 * np.clip(-n[:, 2], 0, 1) + .05 * n[:, 0] - .05 * n[:, 1]
COL[EXT] = np.repeat(np.repeat(k[:, None], 3, 1)[:, None], 3, 1); COL[EXT & (DR > 0)] *= np.array([.30, .25, .19])
shaft_r = np.array([r in ('D:Группа#6', 'D:Группа#12', 'D:Группа#13', 'D:Группа#286', 'W:stairend', 'D:Группа#139') for r in roots])[RT]
part = np.where(DR > 0, 'door_', 'main').astype(object)
zone = np.where(chunk == 1, 'a', np.where(chunk == 2, np.where(C[:, 1] < 8.45, 'b', 'w'), 'c')); _lo, _hi = P.min(1), P.max(1); _z = lambda x, y: np.where(x < 13.43, 0, np.where(y < 8.45, 1, np.where(y < 10.2, 2, 3))); _s = .12; cross = (_z(_lo[:, 0] + _s, _lo[:, 1] + _s) != _z(_hi[:, 0] - _s, _hi[:, 1] - _s)) & ((_hi - _lo)[:, :2].max(1) > .5); zone = np.where(cross, 'x', zone)
part = np.array(['door_' if p == 'door_' else 'main_' + q for p, q in zip(part, zone)], dtype=object); part[EXT & (DR == 0)] = 'ext'
for i, d in enumerate(doors):
    if d: part[DR == i] = 'door_' + d
part[iscl] = 'ceil'; part[shaft_r & (C[:, 2] < -.5)] = 'shaft'
part[(np.array([m for m in mats], dtype=object)[MI] == 'W:outside')] = 'outside'
kind = np.array([W.get(m, {}).get('kind', 'lit') for m in mats], dtype=object)[MI]
light = np.where(EXT, 'e', np.where(L, 'l', 'v')).astype(object); light[special] = 'n'; light[L] = np.array(['l%d' % c for c in chunk], dtype=object)[L]
def canon(i):
    m = mats[i]; b = m[2:]
    if b in ('_5',) : return 'plaster'
    if b.startswith('Creative'): return 'parquet'
    if b.startswith('Wood Veneer'): return 'oak'
    if b == 'curtainnn': return 'linen'
    return m
ck = np.array([canon(i) for i in range(len(mats))], dtype=object)[MI]
rep = {}
for i, m in enumerate(mats): rep.setdefault(canon(i), m)
bath_r = np.array([bool(re.search(r'^M:Группа#(38|181|79)$', r)) for r in roots])[RT]; ck[bath_r & (ck == 'M:_')] = 'ribs_cream'
ck[EXT & arch[MI]] = 'ext'; ck[EXT & (np.array([bool(re.search(r'Группа#(47|58|64|79|35|180|171|78)', r)) for r in roots])[RT])] = 'ext'
hastex = np.array([bool((W.get(m) or {}).get('tex')) for m in mats])[MI]; rgbm = np.array([[(x / 255 / 12.92 if x <= 10 else ((x / 255 + .055) / 1.055) ** 2.4) for x in (W.get(m) or {}).get('rgb', [200, 190, 180])] for m in mats])[MI]
fl = (kind == 'lit') & ~hastex & (light != 'n') & np.isin(light, ['v', 'e']) & (ck != 'ext'); COL[fl] *= rgbm[fl][:, None]; ck[fl] = 'flat'; W['flat'] = dict(tex=None, rgb=[255, 255, 255])
rm = np.where(chunk == 1, np.where(C[:, 1] < 6.95, 'a', 'h'), np.where(chunk == 2, np.where(C[:, 1] < 8.45, 'b', 'w'), 'c'))
gkey = np.array([f'{p}#{k}|{c}|{l}|{"d" if d else "s"}|{r}' for p, k, c, l, d, r in zip(part, kind, ck, light, dbl & ~L & ~EXT, np.where(np.isin(kind, ['metal', 'tv', 'mirror', 'smoked', 'glass', 'amber']) | np.isin(ck, ['parquet', 'M:_4', 'M:_3', 'M:_18', 'M:_2', 'M:Alda 01-001', 'M:[Color M00]', 'oak']), rm, 'x'))], dtype=object)
bin_ = bytearray(); acc = []; views = []; meshes = []; nodes = []; materials = []; images = []; textures = []; midx = {}; timg = {}
def view(b, target=None):
    while len(bin_) % 4: bin_.append(0)
    views.append(dict(buffer=0, byteOffset=len(bin_), byteLength=len(b), **({'target': target} if target else {}))); bin_.extend(b); return len(views) - 1
def accessor(a, typ, ct, norm=False, mm=False):
    d = dict(bufferView=view(a.tobytes(), 34963 if typ == 'SCALAR' else 34962), componentType=ct, count=len(a), type=typ)
    if norm: d['normalized'] = True
    if mm: d['min'] = a.min(0).tolist(); d['max'] = a.max(0).tolist()
    acc.append(d); return len(acc) - 1
def tex(fn):
    if fn in timg: return timg[fn]
    b = open(f'web/tex/{fn}.png', 'rb').read(); images.append(dict(bufferView=view(b), mimeType='image/png', name=fn)); textures.append(dict(source=len(images) - 1, sampler=0)); timg[fn] = len(textures) - 1; return timg[fn]
def lin(c): c = c / 255; return c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4
# ribbed fronts of the bathroom in the colour of the walls
if any('ribs_cream' == c for c in np.unique(ck)):
    e = W[next(m for m in mats if m == 'M:_')]; im = np.asarray(Image.open(f'web/tex/{e["tex"]}.png').convert('L')).astype(float); im = im / im.mean(); im = np.clip(1 + (im - 1) * .16, .8, 1.06)[..., None] * np.array([232, 222, 206]); Image.fromarray(np.clip(im, 0, 255).astype('uint8')).save('web/tex/ribs_cream.png'); W['ribs_cream'] = dict(tex='ribs_cream', rgb=[232, 222, 206])
W['ext'] = dict(tex=None, rgb=[240, 233, 222])
parts = {}
for gk in np.unique(gkey):
    pn, mk = gk.split('#', 1); sel = gkey == gk; q_ = mk.split('|'); ki, key, li, sd, r_ = q_[0], '|'.join(q_[1:-3]), *q_[-3:]
    e = W.get(key) or W.get(rep.get(key, ''), {}) ; p = P[sel].reshape(-1, 3); nn = CN[sel].reshape(-1, 3); nn = nn / np.maximum(1e-9, np.linalg.norm(nn, axis=1))[:, None]
    pos = np.stack([p[:, 0], p[:, 2], -p[:, 1]], 1).astype(np.float32); nor = np.stack([nn[:, 0], nn[:, 2], -nn[:, 1]], 1).astype(np.float32); at = dict(POSITION=accessor(pos, 'VEC3', 5126, mm=True), NORMAL=accessor(nor, 'VEC3', 5126))
    if e.get('tex') and ki in ('lit', 'shade', 'metal', 'emit'):
        u = UV[sel].reshape(-1, 2).copy(); ui = np.floor(u.reshape(-1, 3, 2).min(1)); u -= np.repeat(ui, 3, 0); at['TEXCOORD_0'] = accessor((np.round(np.stack([u[:, 0], 1 - u[:, 1]], 1) * 4096) / 4096).astype(np.float32), 'VEC2', 5126)
    if li[0] == 'l': u = LMUV[sel].reshape(-1, 2); at['TEXCOORD_1'] = accessor(np.stack([u[:, 0], 1 - u[:, 1]], 1).astype(np.float32), 'VEC2', 5126)
    if li in ('v', 'e'): c = COL[sel].reshape(-1, 3); at['COLOR_0'] = accessor((np.concatenate([c, np.ones((len(c), 1))], 1) * 65535 + .5).astype(np.uint16), 'VEC4', 5123, norm=True)
    if mk not in midx:
        m = dict(name=mk, doubleSided=sd == 'd', pbrMetallicRoughness=dict(baseColorFactor=[*[lin(x) for x in e.get('rgb', [200, 190, 180])], 1.0] if not ('TEXCOORD_0' in at) else [1, 1, 1, 1], metallicFactor=0, roughnessFactor=1))
        if 'TEXCOORD_0' in at: m['pbrMetallicRoughness']['baseColorTexture'] = dict(index=tex(e['tex']))
        if e.get('alpha'): m['alphaMode'] = 'MASK'; m['alphaCutoff'] = .5
        materials.append(m); midx[mk] = len(materials) - 1
    idx = np.arange(len(p), dtype=np.uint32); parts.setdefault(pn, []).append(dict(attributes=at, indices=accessor(idx, 'SCALAR', 5125), material=midx[mk]))
for pn, pr in parts.items(): meshes.append(dict(name=pn, primitives=pr)); nodes.append(dict(name=pn, mesh=len(meshes) - 1)); print(pn, len(pr), 'prims')
js = dict(asset=dict(version='2.0', generator='dgc'), scene=0, scenes=[dict(nodes=list(range(len(nodes))))], nodes=nodes, meshes=meshes, materials=materials, textures=textures, images=images, samplers=[dict(magFilter=9729, minFilter=9987, wrapS=10497, wrapT=10497)], accessors=acc, bufferViews=views, buffers=[dict(byteLength=len(bin_))])
j = json.dumps(js, ensure_ascii=False).encode(); j += b' ' * (-len(j) % 4); bin_ += b'\0' * (-len(bin_) % 4)
open('web/raw.glb', 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(j) + len(bin_)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(bin_), 0x004E4942) + bytes(bin_))
print('raw', os.path.getsize('web/raw.glb') / 1e6, 'MB', 'materials', len(materials), 'tris', len(F))
