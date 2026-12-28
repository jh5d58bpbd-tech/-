# 人物の GLB を Blender に読み込み、光とカメラを置いて撮る
# 使い方: python studio.py 人物.glb 出力先 [--shots front,back,side,face] [--action idle] [--frame 1]
#         [--movie 秒 --part 0/4] [--size 720x1080] [--samples 48] [--save 場面.blend]
import argparse, math, os, bpy
from mathutils import Vector
a = argparse.ArgumentParser(); a.add_argument('glb'); a.add_argument('out')
a.add_argument('--shots', default='front,side,back,face'); a.add_argument('--action', default='idle'); a.add_argument('--frame', type=int, default=1)
a.add_argument('--movie', type=float, default=0); a.add_argument('--part', default='0/1'); a.add_argument('--size', default='720x1080')
a.add_argument('--samples', type=int, default=48); a.add_argument('--save', default=''); o = a.parse_args(); os.makedirs(o.out, exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=os.path.abspath(o.glb)); s = bpy.context.scene
arm = next(x for x in bpy.data.objects if x.type == 'ARMATURE'); body = [x for x in bpy.data.objects if x.type == 'MESH' and x.find_armature()]
act = bpy.data.actions.get(o.action)
if act is None: raise SystemExit(f'動きがない: {o.action} / ある動き: {[x.name for x in bpy.data.actions]}')
ad = arm.animation_data
for t in ad.nla_tracks: t.mute = True
ad.action = act; ad.action_slot = act.slots[0]
s.render.fps = 24; f0, f1 = act.frame_range; s.frame_set(o.frame)

def box():
    d = bpy.context.evaluated_depsgraph_get(); P = []
    for m in body:
        e = m.evaluated_get(d); me = e.to_mesh(); P += [e.matrix_world @ v.co for v in me.vertices]; e.to_mesh_clear()
    return Vector([min(p[i] for p in P) for i in range(3)]), Vector([max(p[i] for p in P) for i in range(3)])
lo, hi = box(); H = hi.z - lo.z; mid = (lo + hi) / 2; mid.x = mid.y = 0

def light(name, at, power, col, size, look=.6):
    l = bpy.data.lights.new(name, 'AREA'); l.energy = power * H * H; l.color = col; l.size = size * H
    b = bpy.data.objects.new(name, l); b.location = Vector(at) * H + Vector((0, 0, lo.z)); s.collection.objects.link(b)
    b.rotation_euler = (Vector((0, 0, lo.z + H * look)) - b.location).to_track_quat('-Z', 'Y').to_euler()
light('主', (-1.1, -1.7, 1.5), 42, (1, .9, .8), 1.1); light('補', (1.6, -1.3, .8), 14, (.72, .8, 1), 1.6)
light('輪郭・桃', (1.3, 1.3, 1.3), 60, (1, .5, .72), .5, .7); light('輪郭・青', (-1.4, 1.2, 1.1), 60, (.4, .72, 1), .5, .7)
w = bpy.data.worlds.new('夜'); s.world = w; w.use_nodes = True; bg = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND'); bg.inputs[0].default_value = (.028, .024, .075, 1); bg.inputs[1].default_value = 1

bpy.ops.mesh.primitive_plane_add(size=H * 40, location=(0, 0, lo.z)); fl = bpy.context.object; m = bpy.data.materials.new('濡れた床'); m.use_nodes = True; fl.data.materials.append(m)
b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); b.inputs['Base Color'].default_value = (.022, .02, .05, 1); b.inputs['Roughness'].default_value = .22

c = bpy.data.cameras.new('カメラ'); cam = bpy.data.objects.new('カメラ', c); s.collection.objects.link(cam); s.camera = cam
def aim(deg, dist, h, look, lens):
    r = math.radians(deg); c.lens = lens; cam.location = (math.sin(r) * dist * H, -math.cos(r) * dist * H, lo.z + h * H)
    cam.rotation_euler = (Vector((0, 0, lo.z + look * H)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
V = {'front': (0, 2.5, .62, .5, 70), 'quarter': (35, 2.5, .62, .5, 70), 'side': (90, 2.5, .62, .5, 70), 'back': (180, 2.5, .62, .5, 70), 'face': (12, 1.5, .9, .87, 135)}

r = s.render; r.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.samples = o.samples; s.cycles.use_denoising = True; s.cycles.max_bounces = 5
r.resolution_x, r.resolution_y = map(int, o.size.split('x')); r.use_persistent_data = True; s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'
if o.save: aim(*V['quarter']); bpy.ops.file.pack_all(); bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(o.save), compress=True)
if o.movie:
    n = round(o.movie * 24); i, k = map(int, o.part.split('/'))
    for f in range(i, n, k):
        s.frame_set(round(f0 + f % max(1, round(f1 - f0)))); aim(-40 + 80 * f / n, 2.5, .62, .5, 70)
        r.filepath = os.path.join(os.path.abspath(o.out), f'{f:04d}.png'); bpy.ops.render.render(write_still=True)
else:
    for v in o.shots.split(','):
        aim(*V[v]); r.filepath = os.path.join(os.path.abspath(o.out), v + '.png'); bpy.ops.render.render(write_still=True)
print('できた', o.action, (f0, f1), '高さ %.2f' % H)
