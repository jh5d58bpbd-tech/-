# GLB を Blender の作業ファイルにする。python blend.py 入力.glb 出力.blend [確かめの絵.png]
import sys, math, bpy
src, out = sys.argv[1:3]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE'); sc = bpy.context.scene; sc.render.fps = 30
for a in bpy.data.actions: a.use_fake_user = True
arm.animation_data_create()
for t in arm.animation_data.nla_tracks: t.mute = True
idle = next(a for a in bpy.data.actions if a.name.startswith('Idle')); arm.animation_data.action = idle
if getattr(idle, 'slots', None): arm.animation_data.action_slot = idle.slots[0]
sc.frame_start, sc.frame_end = (int(v) for v in idle.frame_range); sc.frame_set(1)
w = bpy.data.worlds.new('World'); sc.world = w; w.use_nodes = True
bg = w.node_tree.nodes.get('Background') or w.node_tree.nodes.new('ShaderNodeBackground'); bg.inputs[0].default_value = (0.16, 0.16, 0.24, 1); bg.inputs[1].default_value = 0.9
def light(n, loc, e, c, s):
    d = bpy.data.lights.new(n, 'AREA'); d.energy = e; d.color = c; d.size = s; o = bpy.data.objects.new(n, d); sc.collection.objects.link(o); o.location = loc
    v = o.location.copy(); v.z -= 1.1; o.rotation_euler = v.to_track_quat('Z', 'Y').to_euler()
light('Key', (1.6, -2.6, 2.6), 150, (1, .86, .74), 1.4); light('RimL', (-2, 1.8, 2.4), 120, (.3, .8, 1), 1); light('RimR', (2, 1.8, 1.8), 90, (.9, .35, .9), 1)
c = bpy.data.objects.new('Camera', bpy.data.cameras.new('Camera')); sc.collection.objects.link(c); c.location = (0, -5.2, 1); c.rotation_euler = (math.pi / 2, 0, 0); c.data.lens = 62; c.data.sensor_fit = 'VERTICAL'; sc.camera = c
for i in bpy.data.images:
    if i.size[0] and not i.packed_file: i.pack()
bpy.ops.wm.save_as_mainfile(filepath=out, compress=True)
print('骨', len(arm.data.bones), '動き', sorted(a.name for a in bpy.data.actions), '三角形', sum(len(p.vertices) - 2 for o in bpy.data.objects if o.type == 'MESH' for p in o.data.polygons))
if len(sys.argv) > 3:
    sc.render.engine = 'CYCLES'; sc.cycles.samples = 24; sc.render.resolution_x, sc.render.resolution_y = 380, 760; sc.view_settings.view_transform = 'Standard'
    acts = {a.name.split('_')[0]: a for a in bpy.data.actions}
    for k, (nm, f, rz) in enumerate([('Idle', 1, 0), ('Idle', 1, math.pi), ('Run', 6, .9), ('Attack3', 11, .5)]):
        a = acts[nm]; arm.animation_data.action = a
        if getattr(a, 'slots', None): arm.animation_data.action_slot = a.slots[0]
        sc.frame_set(f); arm.rotation_mode = 'XYZ'; arm.rotation_euler = (0, 0, rz); sc.render.filepath = sys.argv[3].replace('.png', f'{k}.png'); bpy.ops.render.render(write_still=True)
