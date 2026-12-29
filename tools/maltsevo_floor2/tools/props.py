# things on the shelves and light lines, as on the renders; light geometry for the web
import bpy, bmesh, math, json, random
from mathutils import Matrix, Vector
R = random.Random(5); W = {}
def col(n, rgb, kind='lit'):
    k = 'W:prop_' + n; W[k] = dict(rgb=list(rgb), tex=None, key=k, kind=kind); return bpy.data.materials.get(k) or bpy.data.materials.new(k)
WHITE = col('linen', (226, 217, 203)); CREAM = col('cream', (214, 202, 184)); SAND = col('sand', (186, 160, 134)); TERRA = col('terra', (158, 98, 70)); BURG = col('burg', (84, 36, 34)); OLIVE = col('olive', (112, 100, 58)); DARK = col('dark', (44, 47, 46)); GREEN = col('green', (34, 48, 46)); BROWN = col('brown', (92, 74, 60)); AMB = col('amber', (128, 60, 24)); BLACK = col('black', (18, 18, 18)); LABEL = col('label', (236, 230, 218)); BASK = col('basket', (62, 44, 34)); GREY = col('grey', (98, 100, 96)); CER = col('ceramic', (222, 214, 202)); REED = col('reed', (170, 132, 92)); OPAL = col('opal', (240, 234, 222)); CORD = col('cord', (214, 206, 194))
LED = col('led', (255, 244, 226), 'emit'); LEDM = col('ledm', (255, 247, 234), 'emit')
def obj(name, bm, m, smooth=True):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    for f in bm.faces: f.smooth = smooth
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); me.materials.append(m)
    if smooth: me.set_sharp_from_angle(angle=math.radians(38))
    o = bpy.data.objects.new(name, me); o['root'] = 'W:prop_' + name; bpy.context.scene.collection.objects.link(o); return o
def box(n, m, x, y, z, w, d, h, r=.012, seg=3, rot=0, soft=0):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=(w, d, h), verts=bm.verts)
    if r: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(r, h * .48), segments=seg, affect='EDGES')
    if soft:
        for v in bm.verts: v.co.z += soft * math.sin(v.co.x * 37 + z * 9) * math.cos(v.co.y * 31)
    bm.transform(Matrix.Translation((x, y, z + h / 2)) @ Matrix.Rotation(rot, 4, 'Z')); return obj(n, bm, m)
def lathe(n, m, x, y, z, prof, seg=24, sx=1, sy=1, rot=None):
    bm = bmesh.new(); rings = [[bm.verts.new((r * sx * math.cos(2 * math.pi * i / seg), r * sy * math.sin(2 * math.pi * i / seg), h)) for i in range(seg)] if r > 1e-6 else [bm.verts.new((0, 0, h))] for r, h in prof]
    for a, b in zip(rings, rings[1:]):
        for i in range(seg):
            j = (i + 1) % seg
            if len(a) == 1 and len(b) == 1: continue
            bm.faces.new([a[0], b[i], b[j]] if len(a) == 1 else [a[i], a[j], b[0]] if len(b) == 1 else [a[i], a[j], b[j], b[i]])
    M = Matrix.Translation((x, y, z)); bm.transform(M @ rot if rot else M); return obj(n, bm, m)
def tube(n, m, pts, r, seg=8):
    bm = bmesh.new(); rs = []
    for k, p in enumerate(pts):
        t = (Vector(pts[min(k + 1, len(pts) - 1)]) - Vector(pts[max(k - 1, 0)])).normalized(); a = t.orthogonal().normalized(); b = t.cross(a)
        if k: # keep the frame steady
            a = (pa - t * pa.dot(t)).normalized(); b = t.cross(a)
        pa = a; rs.append([bm.verts.new(Vector(p) + (a * math.cos(2 * math.pi * i / seg) + b * math.sin(2 * math.pi * i / seg)) * r) for i in range(seg)])
    for a, b in zip(rs, rs[1:]):
        for i in range(seg): bm.faces.new((a[i], a[(i + 1) % seg], b[(i + 1) % seg], b[i]))
    bm.faces.new(rs[0]); bm.faces.new(rs[-1]); return obj(n, bm, m)
def stack(n, x, y, z, w, d, cols, h=.034):
    for i, m in enumerate(cols): box(f'{n}{i}', m, x + R.uniform(-.006, .006), y + R.uniform(-.006, .006), z, w * R.uniform(.94, 1.03), d * R.uniform(.95, 1.02), h, r=.015, rot=R.uniform(-.03, .03), soft=.0015); z += h + .0006
    return z
def roll(n, m, x, y, z, r, L, axis):
    p = [(0, 0)]; k = 5                                                # end of a rolled towel: rings
    for i in range(k): a = r * (i + .5) / k * .96; p += [(a, .004), (a + r * .07, -.004)]
    p += [(r * .97, .003), (r, .012), (r, L - .012), (r * .97, L - .003)]; q = [(a, L - b) for a, b in p[::-1][4:]]
    rot = Matrix.Rotation(math.radians(90), 4, 'Y') if axis == 'x' else Matrix.Rotation(math.radians(-90), 4, 'X'); lathe(n, m, x - (L / 2 if axis == 'x' else 0), y - (L / 2 if axis == 'y' else 0), z + r, p + q, 22, rot=rot)
def bottle(n, m, x, y, z, r=.03, h=.13, label=True):
    lathe(n, m, x, y, z, [(0, 0), (r * .94, 0), (r, .006), (r, h * .84), (r * .8, h * .95), (r * .42, h), (r * .42, h + .012), (0, h + .012)]); lathe(n + 'c', BLACK, x, y, z + h + .008, [(0, 0), (r * .48, 0), (r * .48, .022), (r * .16, .024), (r * .16, .044), (r * .42, .046), (r * .42, .058), (0, .06)], 16)
    if label: lathe(n + 'l', LABEL, x, y, z + h * .2, [(r * 1.012, 0), (r * 1.012, h * .46)])
def make():
    y = 9.80                                                          # ---- wardrobe rack, x 15.31 … 15.99
    lathe('bas', TERRA, 15.415, y, 2.745, [(0, 0), (.066, 0), (.076, .012), (.08, .11), (.084, .112), (.084, .13), (.05, .136), (0, .137)]); lathe('bas2', TERRA, 15.54, y + .03, 2.745, [(0, 0), (.062, 0), (.062, .02), (0, .024)], rot=Matrix.Translation((0, 0, .062)) @ Matrix.Rotation(math.radians(64), 4, 'Y'))
    lathe('oval', CREAM, 15.77, y, 2.745, [(0, 0), (.145, 0), (.155, .01), (.16, .13), (.168, .132), (.168, .16), (.16, .168), (0, .172)], 32, 1, .72)
    t = stack('st1', 15.46, y, 2.33, .25, .27, [DARK, BROWN, SAND, WHITE]); lathe('hat', CREAM, 15.46, y, t, [(0, 0), (.115, .004), (.118, .01), (.07, .02), (.066, .06), (.05, .078), (0, .076)]); lathe('buck', BURG, 15.80, y, 2.33, [(0, 0), (.088, 0), (.094, .008), (.094, .16), (.1, .163), (.1, .172), (.092, .176), (.095, .205), (.06, .198), (0, .195)], 28)
    bm = bmesh.new(); v = [bm.verts.new(c) for c in ((-.155, -.05, 0), (.155, -.05, 0), (.155, .05, 0), (-.155, .05, 0), (-.135, -.028, .195), (.135, -.028, .195), (.135, .028, .195), (-.135, .028, .195))]
    for f in ((0, 1, 2, 3), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)): bm.faces.new([v[i] for i in f])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bmesh.ops.bevel(bm, geom=bm.edges[:], offset=.01, segments=3, affect='EDGES'); bm.transform(Matrix.Translation((15.50, y - .04, 1.91))); obj('bag', bm, TERRA); tube('bagh', TERRA, [(15.50 + .075 * math.cos(a), y - .04, 2.105 + .098 * math.sin(a)) for a in [math.pi * i / 14 for i in range(15)]], .0075)
    box('bx1', BROWN, 15.84, y, 1.91, .2, .22, .105, r=.004); t = stack('st2', 15.45, y, 1.49, .22, .26, [DARK, GREY, TERRA, SAND, WHITE], .031)
    bm = bmesh.new(); n = 20; pts = [(.13 * math.cos(math.pi + math.pi * i / n), .13 * math.sin(math.pi + math.pi * i / n)) for i in range(n + 1)]; fr = [bm.verts.new((a, -.032, b * 1.1)) for a, b in pts]; ba = [bm.verts.new((a, .032, b * 1.1)) for a, b in pts]; bm.faces.new(fr); bm.faces.new(ba[::-1])
    for i in range(n + 1): j = (i + 1) % (n + 1); bm.faces.new((fr[i], ba[i], ba[j], fr[j]))
    bmesh.ops.bevel(bm, geom=[e for e in bm.edges if abs(e.verts[0].co.y - e.verts[1].co.y) < 1e-6], offset=.008, segments=2, affect='EDGES'); bm.transform(Matrix.Translation((15.79, y - .05, 1.49 + .143))); obj('moon', bm, OLIVE)
    box('bx2', WHITE, 15.46, y, 1.072, .28, .24, .095, r=.004); box('bx3', GREEN, 15.46, y, 1.168, .235, .21, .074, r=.004); lathe('cap', SAND, 15.45, y, 1.243, [(0, 0), (.086, 0), (.086, .03), (.07, .068), (.035, .086), (0, .09)]); box('capv', SAND, 15.45, y - .11, 1.243, .13, .09, .008, r=.003); stack('st3', 15.84, y, 1.072, .19, .25, [DARK, GREY, TERRA, SAND, WHITE], .032)
    x = 13.63                                                         # ---- bath rack, y 11.81 … 12.38
    stack('t0', x, 12.19, 2.845, .19, .34, [CREAM, WHITE], .05)
    for i, (yy, zz) in enumerate(((11.93, 0), (12.05, 0), (11.99, .1))): roll('r0%d' % i, WHITE, x, yy, 2.53 + zz, .056, .19, 'x')
    lathe('jar0', CER, x, 12.25, 2.53, [(0, 0), (.045, 0), (.052, .012), (.052, .1), (.04, .11), (.044, .114), (.044, .13), (0, .134)]); stack('t1', x, 12.04, 2.31, .19, .40, [CREAM, WHITE], .05)
    lathe('ewer', CER, x, 11.90, 1.795, [(0, 0), (.034, 0), (.05, .03), (.053, .07), (.036, .125), (.016, .16), (.016, .19), (.022, .2), (0, .198)]); lathe('cand', BROWN, x, 12.06, 1.795, [(0, 0), (.04, 0), (.043, .004), (.043, .075), (.038, .075), (.038, .06), (0, .06)]); bottle('b1', AMB, x, 12.245, 1.795, .031, .15); lathe('jar1', CER, x, 12.33, 1.795, [(0, 0), (.03, 0), (.032, .003), (.032, .055), (.034, .056), (.034, .075), (0, .077)])
    stack('t2', x, 12.0, 1.595, .19, .34, [CREAM, WHITE], .046); lathe('jar2', CER, x, 12.28, 1.595, [(0, 0), (.036, 0), (.04, .008), (.04, .09), (.034, .098), (.04, .1), (.04, .118), (0, .12)])
    lathe('vase', CER, x, 11.90, 1.28, [(0, 0), (.026, 0), (.03, .01), (.042, .2), (.036, .2), (.026, .03), (0, .03)], 6)
    for i, (yy, zz) in enumerate(((12.11, 0), (12.24, 0), (12.175, .108))): roll('r1%d' % i, WHITE, x, yy, 1.28 + zz, .06, .19, 'x')
    lathe('dif', AMB, 13.70, 11.87, .952, [(0, 0), (.03, 0), (.033, .005), (.033, .07), (.02, .08), (.016, .1), (0, .1)]); lathe('difl', LABEL, 13.70, 11.87, .966, [(.0338, 0), (.0338, .04)])
    for i in range(7): a = 2 * math.pi * i / 7; tube('reed%d' % i, REED, [(13.70, 11.87, 1.04), (13.70 + .028 * math.cos(a), 11.87 + .028 * math.sin(a), 1.21)], .0016, 5)
    box('tray', BROWN, 13.66, 12.17, .952, .12, .25, .014, r=.005); bottle('b2', CER, 13.66, 12.11, .966); bottle('b3', AMB, 13.66, 12.23, .966)
    for i, (xx, zz) in enumerate(((13.97, 0), (14.12, 0), (14.045, .118))): roll('r2%d' % i, WHITE, xx, 12.0, .371 + zz * .92, .058 if i < 2 else .05, .30, 'y')
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); [v.co.__setitem__(slice(None), (v.co.x * (.36 if v.co.z > 0 else .30), v.co.y * (.24 if v.co.z > 0 else .2), v.co.z * .13)) for v in bm.verts]; top = [f for f in bm.faces if f.normal.z > .9]; q = bmesh.ops.inset_region(bm, faces=top, thickness=.014); bmesh.ops.translate(bm, verts=list({v for f in top for v in f.verts}), vec=(0, 0, -.09)); bm.transform(Matrix.Translation((14.65, 11.98, .371 + .065))); obj('bask', bm, BASK, False); stack('t3', 15.23, 12.0, .371, .33, .28, [CREAM, WHITE], .06)
    for i, z in enumerate((1.48, 1.89, 2.31, 2.73, 3.15)): box('lw%d' % i, LED, 15.65, 9.60, z - .007, .64, .012, .006, r=0)
    for i, z in enumerate((1.26, 1.58, 1.78, 2.29, 2.51, 2.83, 3.18)): box('lb%d' % i, LED, 13.72, 12.095, z - .007, .012, .53, .006, r=0)
    for i, a in enumerate(((13.84, 15.445, 1.352, 1.40), (13.84, 15.445, 2.262, 2.31), (13.84, 13.888, 1.40, 2.262), (15.397, 15.445, 1.40, 2.262))): box('lm%d' % i, LEDM, (a[0] + a[1]) / 2, 12.293, a[2], a[1] - a[0], .008, a[3] - a[2], r=0)
    # the two lamps over the stair: domes stay, cords are made anew
    for k, (cx, cy) in {'D:Группа#310': (12.745, 11.795), 'D:Группа#311': (12.10, 12.095)}.items():
        for o in [q for q in bpy.context.scene.objects if q.get('root') == k]:
            me = o.data; bm = bmesh.new(); bm.from_mesh(me); di = [i for i, m in enumerate(me.materials) if m and m.name == 'D:_13']; bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.material_index not in di], context='FACES'); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.0004); bm.normal_update()
            print(k, 'dome', len(bm.faces), [round(min(v.co[a] for v in bm.verts), 3) for a in range(3)], [round(max(v.co[a] for v in bm.verts), 3) for a in range(3)])
            for f in bm.faces: f.smooth = True
            bm.to_mesh(me); bm.free()
            for i in di: me.materials[i] = OPAL
            top = max(v.co.z for v in me.vertices); xs = [v.co for v in me.vertices if v.co.z > top - .04]; cx = sum(v.x for v in xs) / len(xs); cy = sum(v.y for v in xs) / len(xs); o['root'] = 'W:prop_dome' + k[-1]
            tube('cord' + k[-1], CORD, [(cx, cy, top - .01), (cx, cy, 3.40)], .003, 6); lathe('can' + k[-1], OPAL, cx, cy, 3.37, [(0, 0), (.045, 0), (.05, .006), (.05, .04)])
    p = '/home/claude/f2/m/webmat.json'; J = json.load(open(p)); J.update(W); json.dump(J, open(p, 'w'), ensure_ascii=False)
