import bpy, sys, json, math, time, re
import numpy as np
from mathutils import Vector
a = sys.argv[sys.argv.index('--') + 1:]; SIZE, SPP, TAG = int(a[0]), int(a[1]), a[2]; WHAT = a[3].split(',') if len(a) > 3 else ['L1', 'L2', 'L3', 'V']
CFG = json.load(open('/home/claude/f2/m/light.json'))
bpy.ops.wm.open_mainfile(filepath='/home/claude/f2/m/bake.blend'); S = bpy.context.scene
def add(kind, name, loc, W, col, **k):
    d = bpy.data.lights.new(name, kind); d.energy = W; d.color = col
    for q, v in k.items():
        if q not in ('to',): setattr(d, q, v)
    o = bpy.data.objects.new(name, d); o.location = loc
    if 'to' in k: o.rotation_euler = (Vector(k['to']) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    S.collection.objects.link(o); return o
G = CFG['gain']; warm = CFG['warm']; soft = CFG['soft']
def room(x, y):
    if x < 13.43: return 'study' if y < 6.95 else 'hall' if y < 9.9 else 'stair'
    return 'bed' if y < 8.45 else 'ward' if y < 10.22 else 'bath'
for i, (x, y, zz) in enumerate(json.load(open('/home/claude/f2/m/spots.json'))):
    r = room(x, y); zc = 3.41 if r in ('hall', 'stair') else 3.2
    add('SPOT', f's{i}', (x, y, zc - .02), CFG['spot'] * G.get('spot_' + r, 1), warm, spot_size=math.radians(74), spot_blend=.75, shadow_soft_size=.035)
def pt(n, p, W, r, col=soft): add('POINT', n, p, W * G['lamp'], col, shadow_soft_size=r)
pt('bjorn', (11.35, 5.38, 2.38), 14, .12); pt('guava', (9.66, 5.12, 1.40), 9, .10); pt('lou', (13.05, 5.77, 1.72), 7, .10)
for i, p in enumerate([(11.72, 8.19, 2.93), (11.33, 8.24, 2.50), (11.02, 8.37, 2.72), (11.59, 8.61, 2.60), (11.22, 8.75, 2.80)]): pt('mantis%d' % i, p, 5, .05)
pt('wave', (14.80, 6.18, 1.98), 13, .26); pt('wave2', (14.80, 6.18, 2.62), 5, .2); pt('drop', (16.36, 7.49, 1.25), 7, .12); pt('minna', (16.34, 4.86, .98), 6, .11); pt('dembi', (13.76, 4.64, .86), 6, .12)
for i, x in enumerate((10.97, 11.37, 11.77)): add('SPOT', 'ut%d' % i, (x, 3.75, 3.0), CFG['spot'] * .7, warm, spot_size=math.radians(50), spot_blend=.7, shadow_soft_size=.03, to=(x, 3.42, 2.3))
ar = lambda n, p, to, sx, sy, W, col=soft: add('AREA', n, p, W, col, shape='RECTANGLE', size=sx, size_y=sy, to=to)
B = G['bath']
x0, x1, y0, y1, zl = 13.92, 15.37, 10.49, 12.21, 3.17
ar('l1', ((x0 + x1) / 2, y0, zl), ((x0 + x1) / 2, y0, 0), x1 - x0, .04, 13 * B); ar('l2', ((x0 + x1) / 2, y1, zl), ((x0 + x1) / 2, y1, 0), x1 - x0, .04, 13 * B)
add('AREA', 'l3', (x0, (y0 + y1) / 2, zl), 13 * B, soft, shape='RECTANGLE', size=.04, size_y=y1 - y0); add('AREA', 'l4', (x1, (y0 + y1) / 2, zl), 13 * B, soft, shape='RECTANGLE', size=.04, size_y=y1 - y0)
for n, z in (('m1', 1.33), ('m2', 2.34)): ar(n, (14.64, 12.372, z), (14.64, 12.41, z + (.02 if z > 2 else -.02)), 1.5, .02, 7 * B)
for i, z in enumerate((1.255, 1.575, 1.775, 2.285, 2.505, 2.825, 3.175)): ar('sh%d' % i, (13.70, 12.10, z), (13.62, 12.10, z - .3), .02, .5, 1.5 * B)
for i, z in enumerate((1.475, 1.885, 2.305, 2.725, 3.145)): ar('ws%d' % i, (15.65, 9.62, z), (15.65, 9.9, z - .4), .64, .02, 3.2 * G['ward'])
ar('van', (14.65, 11.86, .84 - .24), (14.65, 12.3, .4), 1.6, .02, 4 * B)
add('SUN', 'sun', (0, 0, 10), CFG['sun'], (1, .86, .68), angle=math.radians(1.6)).rotation_euler = (math.radians(90 - CFG['el']), 0, math.radians(CFG['az']))
S.world = bpy.data.worlds.new('w'); S.world.use_nodes = True; bg = S.world.node_tree.nodes['Background']; bg.inputs[0].default_value = (*CFG['skycol'], 1); bg.inputs[1].default_value = CFG['sky']
S.render.engine = 'CYCLES'; c = S.cycles; c.samples = SPP; c.use_adaptive_sampling = False; c.max_bounces = 7; c.diffuse_bounces = 7; c.sample_clamp_indirect = 6; c.caustics_reflective = False; c.caustics_refractive = False; c.device = 'CPU'; c.use_light_tree = True
b = S.render.bake; b.use_pass_direct = True; b.use_pass_indirect = True; b.use_pass_color = False; b.margin = max(4, SIZE // 200); b.margin_type = 'EXTEND'; b.use_clear = True
for n in WHAT:
    t = time.time(); o = bpy.data.objects[n]
    for q in S.objects: q.select_set(False)
    o.select_set(True); bpy.context.view_layer.objects.active = o
    if n[0] == 'L':
        im = bpy.data.images.new('im' + n, SIZE, SIZE, alpha=False, float_buffer=True)
        for m in o.data.materials: nd = m.node_tree.nodes['BAKE']; nd.image = im; m.node_tree.nodes.active = nd
        o.data.uv_layers.active = o.data.uv_layers['LM']; b.target = 'IMAGE_TEXTURES'
        bpy.ops.object.bake(type='DIFFUSE'); px = np.empty(SIZE * SIZE * 4, np.float32); im.pixels.foreach_get(px); np.save(f'/home/claude/f2/m/{TAG}_{n}.npy', np.flipud(px.reshape(SIZE, SIZE, 4))[..., :3].astype(np.float32))
        nz = px.reshape(-1, 4)[:, :3]; nz = nz[nz.sum(1) > 0]; print(n, 'median', np.median(nz, 0).round(3), 'p95', np.percentile(nz, 95, 0).round(2), round(time.time() - t), 's', flush=True)
    else:
        b.target = 'VERTEX_COLORS'; c.samples = int(a[4]) if len(a) > 4 else SPP; bpy.ops.object.bake(type='DIFFUSE'); a_ = o.data.attributes['light']; v = np.zeros(len(a_.data) * 4, np.float32); a_.data.foreach_get('color', v); v = v.reshape(-1, 4)[:, :3]; np.save(f'/home/claude/f2/m/{TAG}_V.npy', v); c.samples = SPP
        print('V', np.median(v, 0).round(3), np.percentile(v, 95, 0).round(2), round(time.time() - t), 's', flush=True)
