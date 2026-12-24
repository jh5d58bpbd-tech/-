"""店内3Dの道具箱（Blender の bpy で動く）。部品を置く → 光を計算して焼く → ブラウザ用の小さなファイルに書き出す
座標：x＝間口の右へ、y＝奥へ、z＝上へ。単位はm。入口の壁が y=0。
使い方： python build.py bar|okonomi 作業フォルダ 出力フォルダ [細かさ サンプル数]"""
import bpy, bmesh, math, random, os, struct, json
import numpy as np
from mathutils import Matrix, Vector
TAU = math.tau
TEX = ['plain', 'walnut', 'leather', 'plaster', 'speck', 'herring', 'oak', 'marble', 'brush']
lin = lambda h: [((c / 12.92) if c <= .04045 else ((c + .055) / 1.055) ** 2.4) for c in (int(h[i:i + 2], 16) / 255 for i in (1, 3, 5))]

class Room:
    """mats: 名前 → dict(t=模様, c=色, s=模様1枚の大きさm, g=つや0-1, m=金属0/1, e=光る強さ, G=反応する灯りの組0-3, f=床の映り込み)"""
    def __init__(s, name, mats, cell):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        s.name, s.mats, s.keys, s.objs, s.block, s.lights = name, mats, list(mats), [], [], []
        s.M = {}; s.k = 1 # k：反応しない灯りの強さをまとめて上げ下げ
        for k, m in mats.items():
            M = bpy.data.materials.new(k); M.use_nodes = True; s.M[k] = M
            nt = M.node_tree; b = nt.nodes['Principled BSDF']; m = {'t': 'plain', 's': 1, 'g': .2, 'm': 0, 'e': 0, 'G': 0, **m}; mats[k] = m; c = lin(m['c'])
            uv = nt.nodes.new('ShaderNodeUVMap'); uv.uv_map = 'tile'; im = nt.nodes.new('ShaderNodeTexImage'); im.image = bpy.data.images.load(os.path.join(cell, 'n_' + m['t'] + '.png'), check_existing=True); nt.links.new(uv.outputs[0], im.inputs[0])
            mul = nt.nodes.new('ShaderNodeVectorMath'); mul.operation = 'MULTIPLY'; mul.inputs[1].default_value = [v * 4 for v in c]; nt.links.new(im.outputs[0], mul.inputs[0]); nt.links.new(mul.outputs[0], b.inputs['Base Color'])
            b.inputs['Roughness'].default_value = 1 - m['g'] * .93; b.inputs['Metallic'].default_value = m['m']
            if m['e']: b.inputs['Emission Color'].default_value = (*c, 1); (m['t'] != 'plain' and nt.links.new(mul.outputs[0], b.inputs['Emission Color'])); b.inputs['Emission Strength'].default_value = m['e']
            if m.get('glass'): b.inputs['Transmission Weight'].default_value = 1; b.inputs['IOR'].default_value = 1.2
    # ---- 部品
    def add(s, bm, mat, at=(0, 0, 0), rot=(0, 0, 0), bevel=0, smooth=False, grain=None, seg=2):
        me = bpy.data.meshes.new('m'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('o', me); bpy.context.collection.objects.link(o); me.materials.append(s.M[mat]); o.location = at; o.rotation_euler = rot
        if bevel:
            b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = seg; b.limit_method = 'ANGLE'; b.harden_normals = True
        for p in me.polygons: p.use_smooth = bool(smooth or bevel)
        if smooth and not bevel:
            w = o.modifiers.new('e', 'EDGE_SPLIT'); w.split_angle = math.radians(40)
        o['grain'] = -1 if grain is None else grain; s.objs.append(o); return o
    def box(s, x, y, z, w, d, h, mat, bevel=.004, rz=0, grain=None, seg=1, hit=False):
        """x,y,z は左・手前・下の角"""
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=(w, d, h), verts=bm.verts)
        if hit: s.block.append([x, y, x + w, y + d])
        return s.add(bm, mat, (x + w / 2, y + d / 2, z + h / 2), (0, 0, rz), min(bevel, w / 3, d / 3, h / 3) if bevel else 0, grain=grain, seg=seg)
    def cyl(s, x, y, z, r, h, mat, n=20, r2=None, rot=(0, 0, 0), bevel=0, hit=False):
        """z は下の面"""
        bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=n, radius1=r, radius2=r if r2 is None else r2, depth=h)
        if hit: s.block.append([x - r, y - r, x + r, y + r])
        return s.add(bm, mat, (x, y, z + h / 2), rot, bevel, smooth=True)
    def lathe(s, x, y, z, prof, mat, n=24, rot=(0, 0, 0)):
        """prof: [(半径, 高さ)…] を回してつくる"""
        bm = bmesh.new(); R = []
        for r, h in prof: R.append([bm.verts.new((r * math.cos(i / n * TAU), r * math.sin(i / n * TAU), h)) for i in range(n)] if r > 1e-5 else [bm.verts.new((0, 0, h))])
        for a, b in zip(R, R[1:]):
            for i in range(n):
                j = (i + 1) % n; q = [a[i % len(a)], a[j % len(a)], b[j % len(b)], b[i % len(b)]]; q = [v for k, v in enumerate(q) if v not in q[:k]]
                if len(q) > 2: bm.faces.new(q)
        return s.add(bm, mat, (x, y, z), rot, smooth=True)
    def rod(s, a, b, r, mat, n=8):
        a, b = Vector(a), Vector(b); d = b - a; bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=n, radius1=r, radius2=r, depth=d.length); o = s.add(bm, mat, (a + b) / 2, d.to_track_quat('Z', 'Y').to_euler(), smooth=True); return o
    def ball(s, x, y, z, r, mat, sx=1, sy=1, sz=1, n=16):
        bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=n, v_segments=n // 2, radius=r); bmesh.ops.scale(bm, vec=(sx, sy, sz), verts=bm.verts); return s.add(bm, mat, (x, y, z), smooth=True)
    def wall(s, axis, at, a0, a1, z0, z1, t, mat, holes=(), inward=1):
        """軸に沿った壁を、穴（a0,a1,z0,z1）をよけて箱で組む。axis 'x'＝y一定の壁、'y'＝x一定の壁"""
        xs = sorted({a0, a1, *[v for h in holes for v in h[:2]]}); zs = sorted({z0, z1, *[v for h in holes for v in h[2:]]})
        for p, q in zip(xs, xs[1:]):
            run = None
            for u, v in [*zip(zs, zs[1:]), (None, None)]:
                solid = u is not None and not any(h[0] < (p + q) / 2 < h[1] and h[2] < (u + v) / 2 < h[3] for h in holes)
                if solid: run = [run[0] if run else u, v]
                elif run:
                    if axis == 'x': s.box(p, at, run[0], q - p, t, run[1] - run[0], mat, 0)
                    else: s.box(at, p, run[0], t, q - p, run[1] - run[0], mat, 0)
                    run = None
    def spot(s, x, y, z, to, power, col, size=70, blend=.6, r=.03, G=0):
        L = bpy.data.lights.new('s', 'SPOT'); power *= 1 if G else s.k; L.energy = power; L.color = lin(col); L.spot_size = math.radians(size); L.spot_blend = blend; L.shadow_soft_size = r; o = bpy.data.objects.new('s', L); bpy.context.collection.objects.link(o); o.location = (x, y, z); o.rotation_euler = (Vector(to) - Vector((x, y, z))).to_track_quat('-Z', 'Y').to_euler(); s.lights.append((o, G, power))
    def area(s, x, y, z, w, d, to, power, col, G=0):
        L = bpy.data.lights.new('a', 'AREA'); L.shape = 'RECTANGLE'; L.size = w; L.size_y = d; power *= 1 if G else s.k; L.energy = power; L.color = lin(col); o = bpy.data.objects.new('a', L); bpy.context.collection.objects.link(o); o.location = (x, y, z); o.rotation_euler = (Vector(to) - Vector((x, y, z))).to_track_quat('-Z', 'Y').to_euler(); s.lights.append((o, G, power)); return o
    def point(s, x, y, z, power, col, r=.04, G=0):
        L = bpy.data.lights.new('p', 'POINT'); power *= 1 if G else s.k; L.energy = power; L.color = lin(col); L.shadow_soft_size = r; o = bpy.data.objects.new('p', L); bpy.context.collection.objects.link(o); o.location = (x, y, z); s.lights.append((o, G, power))
    # ---- 1つにまとめて、模様の向きと、光の地図の置き場をつくる
    def join(s):
        dg = bpy.context.evaluated_depsgraph_get(); V, F, N, UV, MI = [], [], [], [], []; nv = 0
        for o in s.objs:
            e = o.evaluated_get(dg); me = e.to_mesh(); W = o.matrix_world; R = W.to_3x3(); dim = o.dimensions; gr = o['grain']; gr = max(range(3), key=lambda i: dim[i]) if gr < 0 else gr; mi = s.keys.index(o.data.materials[0].name); sc = s.mats[s.keys[mi]]['s']; off = random.random() * 7 if s.mats[s.keys[mi]]['t'] in ('walnut', 'oak', 'leather') else 0
            co = [W @ v.co for v in me.vertices]; lc = [v.co.copy() for v in me.vertices]; V += [tuple(c) for c in co]; cn = me.corner_normals
            for p in me.polygons:
                n = p.normal; ax = max(range(3), key=lambda i: abs(n[i])); u_, v_ = [i for i in range(3) if i != ax]
                if v_ == gr: u_, v_ = v_, u_
                F.append([nv + i for i in p.vertices]); MI.append(mi)
                for li, vi in zip(p.loop_indices, p.vertices):
                    q = lc[vi] if off else co[vi]; UV.append((q[u_] / sc + off, q[v_] / sc + off * .37)); nn = (R @ cn[li].vector).normalized(); N.append(tuple(nn))
            nv += len(co); e.to_mesh_clear()
        for o in s.objs: bpy.data.objects.remove(o)
        me = bpy.data.meshes.new('room'); me.from_pydata(V, [], F); me.update(); ob = bpy.data.objects.new('room', me); bpy.context.collection.objects.link(ob)
        for k in s.keys: me.materials.append(s.M[k])
        me.polygons.foreach_set('material_index', MI); me.polygons.foreach_set('use_smooth', [True] * len(F)); t = me.uv_layers.new(name='tile'); t.data.foreach_set('uv', np.array(UV, 'f').ravel()); me.normals_split_custom_set(N)
        lm = me.uv_layers.new(name='light'); me.uv_layers.active = lm; bpy.context.view_layer.objects.active = ob; ob.select_set(True); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=.0012, area_weight=0, correct_aspect=False, scale_to_bounds=False); bpy.ops.object.mode_set(mode='OBJECT'); s.ob = ob; print(s.name, 'verts', len(V), 'faces', len(F), flush=True)
    def engine(s, spp):
        c = bpy.context.scene; c.render.engine = 'CYCLES'; c.cycles.device = 'CPU'; c.cycles.samples = spp; c.cycles.max_bounces = 7; c.cycles.diffuse_bounces = 5; c.cycles.caustics_reflective = c.cycles.caustics_refractive = False; c.cycles.sample_clamp_indirect = 6; w = bpy.data.worlds.new('w'); c.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[1].default_value = 0; c.view_settings.view_transform = 'AgX'; c.view_settings.look = 'AgX - Medium High Contrast'
    def group(s, on):
        """on の組の灯りだけをつける（None＝ぜんぶ）"""
        for o, G, p in s.lights: o.data.energy = p if on is None or G == on else 0
        for k, m in s.mats.items():
            if m['e']: s.M[k].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = m['e'] if on is None or m['G'] == on else 0
    def bake(s, on, size, spp, path):
        s.group(on); bpy.context.scene.cycles.samples = spp
        for k in s.keys: s.M[k].node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value = 0 if not s.mats[k].get('skip') else 1 # 金属も、受ける光は地図に残す
        im = bpy.data.images.new('b', size, size, float_buffer=True); T = []
        for k in s.keys: nt = s.M[k].node_tree; n = nt.nodes.new('ShaderNodeTexImage'); n.image = im; nt.nodes.active = n; T.append((nt, n))
        r = bpy.context.scene.render.bake; r.use_pass_direct = r.use_pass_indirect = True; r.use_pass_color = False; r.margin = 6; bpy.ops.object.select_all(action='DESELECT'); s.ob.select_set(True); bpy.context.view_layer.objects.active = s.ob; bpy.ops.object.bake(type='DIFFUSE')
        a = np.empty(size * size * 4, 'f'); im.pixels.foreach_get(a); np.save(path, a.reshape(size, size, 4)[..., :3].astype('f2'))
        for nt, n in T: nt.nodes.remove(n)
        bpy.data.images.remove(im)
    def shot(s, path, eye, to, fov, w, h, spp, exp=0):
        c = bpy.context.scene; cam = bpy.data.cameras.new('c'); cam.lens_unit = 'FOV'; cam.angle = math.radians(fov); cam.clip_start = .02; o = bpy.data.objects.new('c', cam); c.collection.objects.link(o); o.location = eye; o.rotation_euler = (Vector(to) - Vector(eye)).to_track_quat('-Z', 'Y').to_euler(); c.camera = o; c.render.resolution_x = w; c.render.resolution_y = h; c.render.resolution_percentage = 100; c.cycles.samples = spp; c.cycles.use_denoising = True; c.view_settings.exposure = exp; c.render.filepath = path; c.render.image_settings.file_format = 'PNG'; bpy.ops.render.render(write_still=True); bpy.data.objects.remove(o)
    def mesh(s, path, extra):
        """位置(mm int16×3)・材料番号・向き(int8×3)・模様(int16×2, 1/256枚)・光の地図(uint16×2) をまとめる"""
        me = s.ob.data; me.calc_loop_triangles(); t, l = me.uv_layers['tile'].data, me.uv_layers['light'].data; nl = len(me.loops); vi = np.empty(nl, 'i4'); me.loops.foreach_get('vertex_index', vi); co = np.empty(len(me.vertices) * 3, 'f'); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)[vi]
        N = np.empty(nl * 3, 'f'); me.corner_normals.foreach_get('vector', N); N = N.reshape(-1, 3); a = np.empty(nl * 2, 'f'); t.foreach_get('uv', a); a = a.reshape(-1, 2); b = np.empty(nl * 2, 'f'); l.foreach_get('uv', b); b = b.reshape(-1, 2); mi = np.empty(nl, 'i4')
        for p in me.polygons: mi[p.loop_start:p.loop_start + p.loop_total] = p.material_index; a[p.loop_start:p.loop_start + p.loop_total] -= np.floor(a[p.loop_start:p.loop_start + p.loop_total].min(0))
        rec = np.zeros(nl, np.dtype([('p', '<i2', 3), ('m', '<i2'), ('t', '<i2', 2), ('l', '<u2', 2), ('n', 'i1', 4)])); rec['p'] = np.stack([co[:, 0], co[:, 2], -co[:, 1]], 1) * 1000 + .5 // 1; rec['m'] = mi; rec['t'] = np.clip(np.round(a * 256), -32767, 32767); rec['l'] = np.clip(b * 65535, 0, 65535); rec['n'][:, :3] = np.round(np.stack([N[:, 0], N[:, 2], -N[:, 1]], 1) * 127)
        u, inv = np.unique(rec, return_inverse=True); tri = np.empty(len(me.loop_triangles) * 3, 'i4'); me.loop_triangles.foreach_get('loops', tri); idx = inv.ravel()[tri]; fl = [i for i, k in enumerate(s.keys) if s.mats[k].get('f')]; tm = u['m'][idx.reshape(-1, 3)[:, 0]]; isf = np.isin(tm, fl); T3 = idx.reshape(-1, 3); skip = np.isin(tm, [i for i, k in enumerate(s.keys) if s.mats[k].get('skip')]); T3, isf = T3[~skip], isf[~skip]; order = np.concatenate([T3[~isf], T3[isf]]).astype('<u4')
        head = json.dumps({'v': len(u), 'i': int(order.size), 'floor': int((~isf).sum() * 3), 'mats': [[TEX.index(m['t']), *[round(v, 4) for v in lin(m['c'])], m['g'], m['m'], m['e'], m['G']] for m in s.mats.values()], 'block': [[round(v, 3) for v in b] for b in s.block], **extra}, ensure_ascii=False, separators=(',', ':')).encode(); head += b' ' * (-len(head) % 4)
        open(path, 'wb').write(struct.pack('<I', len(head)) + head + u.tobytes() + order.tobytes()); print(path, len(u), order.size // 3, os.path.getsize(path) // 1000, 'KB', flush=True)
