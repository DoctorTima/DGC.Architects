# quick look: look.py out.png x y z tx ty tz fov [hide-regex] [w h spp]
import bpy, sys, re, math
from mathutils import Vector
a = sys.argv[sys.argv.index('--') + 1:]
bpy.ops.wm.open_mainfile(filepath=a[0]); a = a[1:]
S = bpy.context.scene
for v in ' '.join(a).split(';;'):
    q = v.split(); out = q[0]; p = Vector(map(float, q[1:4])); t = Vector(map(float, q[4:7])); fov = float(q[7]); hide = q[8] if len(q) > 8 and q[8] != '-' else None
    ortho = q[9] == 'o' if len(q) > 9 else False
    for o in S.objects:
        if o.type == 'MESH': o.hide_render = bool(hide and re.search(hide, o.get('root', '') or o.name))
    c = bpy.data.objects.get('LCAM') or bpy.data.objects.new('LCAM', bpy.data.cameras.new('LCAM'))
    if c.name not in S.collection.objects: S.collection.objects.link(c)
    c.location = p; c.rotation_euler = (t - p).to_track_quat('-Z', 'Y').to_euler()
    if ortho: c.data.type = 'ORTHO'; c.data.ortho_scale = fov; c.rotation_euler = (0, 0, 0)
    else: c.data.type = 'PERSP'; c.data.angle = math.radians(fov)
    c.data.clip_start = 0.02
    S.camera = c
    if not S.world: S.world = bpy.data.worlds.new('w')
    S.world.use_nodes = True; S.world.node_tree.nodes['Background'].inputs[0].default_value = (1, .97, .93, 1); S.world.node_tree.nodes['Background'].inputs[1].default_value = 1.2
    S.render.engine = 'CYCLES'; S.cycles.samples = 24; S.cycles.use_denoising = True; S.cycles.max_bounces = 4
    S.view_settings.view_transform = 'Standard'
    S.render.resolution_x = 1300; S.render.resolution_y = 950; S.render.image_settings.file_format = 'JPEG'
    S.render.filepath = out; bpy.ops.render.render(write_still=True)
