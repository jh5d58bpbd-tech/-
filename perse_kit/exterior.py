#!/usr/bin/env python3
"""外観パース（昼・夜・同じ画角）。素材はすべて手続き生成（自作）で、写真は取り込まない。

    python3 exterior.py <出力フォルダ> [--draft]

正面の開口の位置と幅は平面図（S=1/50）の寸法線から。高さは図面に無いので仮定。看板は文字なし。
"""
import math
import random
import subprocess
import sys
from pathlib import Path

import numpy as np

KIT = Path(__file__).resolve().parent
ZF, XL, XR = 9.205, 1.545, 12.52            # 正面の位置、階段下の右端、右外壁
# 左から 2,175 / 1,835 / 2,275 / 1,770（入口）/ 2,920。窓の見付は図面の建具線の位置
WINDOWS = [(1.92, 3.58), (3.82, 5.41), (5.63, 7.25), (9.85, 11.73)]
DOOR = (7.83, 9.60)
SILL, HEAD, TOP = 1.05, 2.25, 3.20          # 仮定：腰高・内法高・外壁の天端


def main(out, draft):
    import bpy
    from mathutils import Vector
    sys.path[:0] = [str(KIT), str(KIT / 'lib')]
    from paths import perse_home
    sys.path.insert(0, str(perse_home() / 'render'))
    from daynight import finish
    mode = sys.argv[sys.argv.index('--mode') + 1]
    night = mode == 'night'
    rnd = random.Random(7)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene

    def mat(name, rgb, rough=0.7, noise=0.0, scale=20.0, bump=0.0, emit=0.0, metal=0.0, stretch=None, trans=0.0):
        m = bpy.data.materials.new(name); m.use_nodes = True
        nt = m.node_tree; b = nt.nodes['Principled BSDF']; I = b.inputs
        lin = [(c / 255) ** 2.2 for c in rgb]
        I['Base Color'].default_value = (*lin, 1); I['Roughness'].default_value = rough; I['Metallic'].default_value = metal
        if emit:
            I['Emission Color'].default_value = (*lin, 1); I['Emission Strength'].default_value = emit
        if trans:
            I['Transmission Weight'].default_value = trans; I['IOR'].default_value = 1.45
        if noise or bump:
            tc = nt.nodes.new('ShaderNodeNewGeometry')
            mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = stretch or (1, 1, 1)
            nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = scale; nz.inputs['Detail'].default_value = 8
            nt.links.new(tc.outputs['Position'], mp.inputs['Vector']); nt.links.new(mp.outputs['Vector'], nz.inputs['Vector'])
            if noise:
                rmp = nt.nodes.new('ShaderNodeValToRGB')
                rmp.color_ramp.elements[0].position = 0.3; rmp.color_ramp.elements[1].position = 0.7
                rmp.color_ramp.elements[0].color = (*[c * (1 - noise) for c in lin], 1)
                rmp.color_ramp.elements[1].color = (*[min(c * (1 + noise), 1) for c in lin], 1)
                nt.links.new(nz.outputs['Fac'], rmp.inputs['Fac']); nt.links.new(rmp.outputs['Color'], I['Base Color'])
            if bump:
                bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Distance'].default_value = bump
                nt.links.new(nz.outputs['Fac'], bp.inputs['Height']); nt.links.new(bp.outputs['Normal'], I['Normal'])
        return m

    stone = mat('stone', (74, 72, 70), 0.82, noise=0.22, scale=28, bump=0.02)
    wall = mat('wall', (112, 106, 98), 0.9, noise=0.14, scale=14, bump=0.012)
    wood = mat('wood', (176, 122, 70), 0.55, noise=0.3, scale=6, bump=0.002, stretch=(9, 9, 0.6))
    soffit = mat('soffit', (158, 104, 58), 0.5, noise=0.3, scale=6, stretch=(0.6, 9, 9))
    iron = mat('iron', (34, 33, 32), 0.45, metal=0.6)
    road = mat('road', (70, 70, 72), 0.95, noise=0.35, scale=90, bump=0.008)
    curb = mat('curb', (150, 148, 142), 0.8, noise=0.08, scale=40)
    peb = [mat(f'peb{i}', c, 0.8) for i, c in enumerate(((168, 162, 152), (132, 126, 118), (190, 184, 172)))]
    rock = mat('rock', (92, 84, 76), 0.85, noise=0.4, scale=9, bump=0.05)
    bark = mat('bark', (150, 132, 108), 0.8, noise=0.3, scale=30)
    leafs = [mat(f'leaf{i}', c, 0.55) for i, c in enumerate(((112, 140, 58), (84, 116, 52), (138, 158, 70)))]
    red = mat('red', (132, 62, 40), 0.6)
    glass = mat('glass', (240, 244, 244), 0.04, trans=1.0)
    inside = mat('inside', (255, 190, 120), 0.9, noise=0.85, scale=1.3, emit=1.0 if night else 0.12)
    glow = mat('glow', (255, 196, 128), 0.5, emit=7.0 if night else 0.0)
    sign = mat('sign', (236, 224, 200), 0.6, emit=1.3 if night else 0.0)

    def obj(name, verts, faces, m, bevel=0.0):
        me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces); me.materials.append(m)
        o = bpy.data.objects.new(name, me); sc.collection.objects.link(o)
        if bevel:
            md = o.modifiers.new('b', 'BEVEL'); md.width = bevel; md.segments = 2
        return o

    def box(x1, x2, y1, y2, z1, z2, m, bevel=0.006):
        """x1..x2（左右）, y1..y2（高さ）, z1..z2（平面図の奥行き。大きいほど手前）。"""
        v = [(x, -z, y) for x in (x1, x2) for z in (z1, z2) for y in (y1, y2)]
        f = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
        return obj('box', v, f, m, bevel)

    def cyl(p0, p1, r0, r1, m, n=8):
        a, b = Vector((p0[0], -p0[2], p0[1])), Vector((p1[0], -p1[2], p1[1]))
        d = (b - a).normalized(); u = d.orthogonal().normalized(); w = d.cross(u)
        v = [a + (u * math.cos(t) + w * math.sin(t)) * r0 for t in (2 * math.pi * i / n for i in range(n))]
        v += [b + (u * math.cos(t) + w * math.sin(t)) * r1 for t in (2 * math.pi * i / n for i in range(n))]
        obj('cyl', v, [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)], m)

    # 地面
    box(-6, 20, -0.2, 0.0, 0, 22, road, 0)
    # 正面の壁（開口を抜いて組む）
    opens = sorted([(a, b, SILL, HEAD) for a, b in WINDOWS] + [(DOOR[0], DOOR[1], 0.0, HEAD)])
    x = XL
    for a, b, lo, hi in opens:
        box(x, a, 0, HEAD, ZF, ZF + 0.15, wall)
        if lo:
            box(a, b, 0, lo, ZF, ZF + 0.15, wall)
        x = b
    box(x, XR, 0, HEAD, ZF, ZF + 0.15, wall)
    box(XL, XR, HEAD, TOP, ZF, ZF + 0.15, wall)
    # 腰の石張りと足元の光の線
    for a, b in ((XL, DOOR[0] - 0.05), (DOOR[1] + 0.05, XR)):
        box(a, b, 0, 0.62, ZF + 0.15, ZF + 0.21, stone)
        box(a, b, 0.62, 0.635, ZF + 0.16, ZF + 0.19, glow, 0)
    # 窓：枠、ガラス、奥の明かり
    for a, b in WINDOWS:
        for q in (a, (a + b) / 2, b):
            box(q - 0.022, q + 0.022, SILL, HEAD, ZF + 0.10, ZF + 0.14, iron)
        for y in (SILL, HEAD):
            box(a, b, y - 0.025, y + 0.025, ZF + 0.10, ZF + 0.14, iron)
        box(a, b, SILL, HEAD, ZF + 0.11, ZF + 0.116, glass, 0)
        box(a, b, SILL, HEAD, ZF - 0.30, ZF - 0.29, inside, 0)
        for x in np.arange(a + 0.05, b - 0.03, 0.13):          # 窓の前の縦格子
            box(x, x + 0.045, SILL - 0.08, HEAD + 0.08, ZF + 0.19, ZF + 0.25, wood)
        for y in (SILL - 0.11, HEAD + 0.08):
            box(a - 0.02, b + 0.02, y, y + 0.03, ZF + 0.18, ZF + 0.26, iron)
    # 入口：両開きの木格子戸（閉）
    a, b = DOOR; mid = (a + b) / 2
    box(a, b, 0, HEAD, ZF - 0.30, ZF - 0.29, inside, 0)
    box(a, b, 0.02, HEAD, ZF + 0.04, ZF + 0.046, glass, 0)
    for p, q in ((a, mid - 0.006), (mid + 0.006, b)):
        for s, t in ((p, p + 0.09), (q - 0.09, q)):
            box(s, t, 0.0, HEAD, ZF + 0.05, ZF + 0.10, wood)
        for y1, y2 in ((0.0, 0.34), (HEAD - 0.10, HEAD)):
            box(p, q, y1, y2, ZF + 0.05, ZF + 0.10, wood)
        for x in np.arange(p + 0.14, q - 0.11, 0.085):
            box(x, x + 0.032, 0.34, HEAD - 0.10, ZF + 0.055, ZF + 0.085, wood)
    for x in (mid - 0.075, mid + 0.055):
        box(x, x + 0.022, 0.85, 1.45, ZF + 0.12, ZF + 0.15, iron)
    for x in (a - 0.09, b + 0.01):
        box(x, x + 0.08, 0, HEAD, ZF + 0.02, ZF + 0.22, iron)
    # 庇（軒裏は木）とパラペット
    box(XL - 0.05, XR + 0.15, HEAD + 0.18, HEAD + 0.30, ZF, ZF + 0.75, iron)
    for k in range(7):
        z = ZF + 0.16 + k * 0.085
        box(XL, XR + 0.1, HEAD + 0.165, HEAD + 0.182, z, z + 0.078, soffit, 0.002)
    box(XL, XR + 0.15, TOP, TOP + 0.08, ZF - 0.05, ZF + 0.2, iron)
    # 左の張り出し（階段下・図面どおり 1,545×1,620）と右の袖壁
    box(0.0, XL, 0, TOP + 0.35, ZF, ZF + 1.62, stone, 0.012)
    box(XR, XR + 0.15, 0, TOP, ZF - 0.2, ZF + 0.35, stone, 0.012)
    # 看板（文字なし）：入口の上の行灯
    box(mid - 0.68, mid + 0.68, 2.66, 3.10, ZF + 0.15, ZF + 0.19, iron)
    box(mid - 0.63, mid + 0.63, 2.70, 3.06, ZF + 0.19, ZF + 0.198, sign, 0)

    # 植栽帯（扉の前は空ける）
    beds = ((XL + 0.1, DOOR[0] - 0.35), (DOOR[1] + 0.35, XR - 0.05))
    front = ZF + 0.95
    for a, b in beds:
        box(a - 0.06, b + 0.06, 0, 0.09, front, front + 0.09, curb, 0.012)
        for q in (a - 0.06, b - 0.03):
            box(q, q + 0.09, 0, 0.09, ZF + 0.2, front, curb, 0.012)
        box(a, b, 0, 0.03, ZF + 0.2, front, peb[1], 0)
    ico = []
    for i in range(3):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=1)
        o = bpy.context.object; o.data.materials.append(peb[i]); ico.append(o.data); bpy.data.objects.remove(o)
    for a, b in beds:
        for _ in range(int((b - a) * 260)):
            o = bpy.data.objects.new('p', ico[rnd.randrange(3)]); sc.collection.objects.link(o)
            r = rnd.uniform(0.022, 0.045)
            o.location = (rnd.uniform(a, b), -rnd.uniform(ZF + 0.24, front - 0.03), 0.035 + r * 0.3)
            o.scale = (r * rnd.uniform(0.8, 1.4), r, r * 0.6); o.rotation_euler = (0, 0, rnd.random() * 3)

    def boulder(x, z, rx, ry, rz):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=4, radius=1)
        o = bpy.context.object
        dirs = [Vector((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-0.3, 1))).normalized() for _ in range(9)]
        cut = [rnd.uniform(0.68, 0.92) for _ in dirs]
        for v in o.data.vertices:
            for d, c in zip(dirs, cut):                       # 平面で削って角を出す
                k = v.co.dot(d)
                if k > c:
                    v.co -= d * (k - c)
        o.scale = (rx, rz, ry); o.location = (x, -z, ry * 0.45); o.data.materials.append(rock)

    for x, s in ((3.0, 1.0), (4.0, 0.55), (10.4, 0.7)):
        boulder(x, ZF + 0.66, 0.34 * s + 0.08, 0.30 * s + 0.04, 0.24)

    def leaf_mesh(m):
        v = [(0, 0, 0), (0.45, 0.28, 0.04), (1, 0, 0), (0.45, -0.28, 0.04)]
        me = bpy.data.meshes.new('leaf'); me.from_pydata(v, [], [(0, 1, 2, 3)]); me.materials.append(m)
        return me
    lm = [leaf_mesh(m) for m in leafs]
    rm = leaf_mesh(red)

    def leaf(x, y, z, size, me):
        o = bpy.data.objects.new('l', me); sc.collection.objects.link(o)
        o.location = (x, -z, y); o.scale = (size,) * 3
        o.rotation_euler = (rnd.uniform(-0.7, 0.7), rnd.uniform(-0.7, 0.7), rnd.random() * 6.3)

    def tree(x, z, h):
        for k in range(3):                                    # 株立ち
            bx, bz = x + rnd.uniform(-0.07, 0.07), z + rnd.uniform(-0.06, 0.06)
            tx, tz = x + (k - 1) * 0.36 + rnd.uniform(-0.1, 0.1), z + rnd.uniform(-0.15, 0.1)
            th = h * rnd.uniform(0.82, 1.0)
            pts = [(bx + (tx - bx) * t ** 1.4 + rnd.uniform(-0.025, 0.025), th * t, bz + (tz - bz) * t) for t in np.linspace(0, 1, 7)]
            for i in range(6):
                cyl(pts[i], pts[i + 1], 0.026 * (1 - i / 7.5), 0.026 * (1 - (i + 1) / 7.5), bark)
            for i in range(2, 7):
                for _ in range(3):
                    p = pts[i]; ang = rnd.uniform(0, 6.3); ln = rnd.uniform(0.2, 0.55) * (1.15 - i / 12)
                    q = (p[0] + math.cos(ang) * ln, p[1] + rnd.uniform(0.02, 0.22), max(p[2] + math.sin(ang) * ln * 0.45, ZF + 0.34))
                    cyl(p, q, 0.006, 0.002, bark, 5)
                    for _ in range(48):
                        t = rnd.uniform(0.25, 1.1)
                        leaf(p[0] + (q[0] - p[0]) * t + rnd.uniform(-0.09, 0.09), p[1] + (q[1] - p[1]) * t + rnd.uniform(-0.05, 0.06),
                             max(p[2] + (q[2] - p[2]) * t + rnd.uniform(-0.08, 0.08), ZF + 0.33), rnd.uniform(0.06, 0.10), lm[rnd.randrange(3)])

    tree(3.55, ZF + 0.55, 2.55)
    tree(6.65, ZF + 0.55, 2.2)
    tree(11.2, ZF + 0.55, 2.1)

    def shrub(x, z, r, me=None):
        for _ in range(int(1500 * r)):
            a, b = rnd.uniform(0, 6.3), rnd.random() ** 0.5
            leaf(x + math.cos(a) * b * r, 0.06 + rnd.random() ** 1.6 * r * 1.1 * (1.2 - b), z + math.sin(a) * b * r * 0.6,
                 rnd.uniform(0.045, 0.07), me or lm[1])

    def grass(x, z, r):
        for _ in range(70):
            a, l = rnd.uniform(0, 6.3), rnd.uniform(0.6, 1.0) * r
            mid_ = (x + math.cos(a) * l * 0.45, 0.04 + l * 0.9, z + math.sin(a) * l * 0.25)
            cyl((x, 0.03, z), mid_, 0.0045, 0.003, leafs[2], 4)
            cyl(mid_, (x + math.cos(a) * l * 0.95, 0.04 + l * 0.7, z + math.sin(a) * l * 0.45), 0.003, 0.0008, leafs[2], 4)

    for x in (2.1, 3.5, 4.75, 6.3, 7.1, 10.15, 11.35, 12.1):
        shrub(x, ZF + rnd.uniform(0.45, 0.7), rnd.uniform(0.18, 0.3))
    for x in (2.45, 7.15, 12.0):
        shrub(x, ZF + 0.45, 0.2, rm)
    for x in (5.4, 6.0, 10.9):
        grass(x, ZF + 0.68, 0.34)

    # ---- 光
    def light(kind, loc, energy, color, size=0.05, rot=(0, 0, 0), spot=None, size_y=None):
        L = bpy.data.lights.new('L', kind); L.energy = energy; L.color = color
        if kind == 'AREA':
            L.size = size
            if size_y:
                L.shape = 'RECTANGLE'; L.size_y = size_y
        elif kind != 'SUN':
            L.shadow_soft_size = size
        if spot:
            L.spot_size = math.radians(spot); L.spot_blend = 0.6
        o = bpy.data.objects.new('L', L); o.location = (loc[0], -loc[2], loc[1]); o.rotation_euler = [math.radians(v) for v in rot]
        o.visible_camera = False; sc.collection.objects.link(o)

    warm = (1.0, 0.66, 0.36)
    up = (168, 0, 0)                                          # 真上から少し壁側へ
    for x in (3.55, 6.65, 11.2):
        cyl((x - 0.2, 0.03, front - 0.14), (x - 0.2, 0.15, front - 0.14), 0.038, 0.038, iron)
        if night:
            light('SPOT', (x - 0.2, 0.19, front - 0.16), 110, warm, 0.03, up, 80)
    if night:
        for x in (0.3, 1.3):
            light('SPOT', (x, 0.05, ZF + 1.72), 60, warm, 0.02, (174, 0, 0), 55)
        for x in np.arange(2.2, XR, 1.45):
            light('SPOT', (x, HEAD + 0.14, ZF + 0.55), 75, warm, 0.04, (-12, 0, 0), 95)
        for a, b in beds:
            light('AREA', ((a + b) / 2, 0.66, ZF + 0.25), 16, warm, b - a, (0, 0, 0), size_y=0.04)
        light('AREA', (mid, 2.1, ZF + 0.5), 22, warm, 1.2, (0, 0, 0))
    else:
        light('SUN', (0, 10, 16), 4.2, (1.0, 0.91, 0.78), rot=(50, 0, 38))
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
    bg = w.node_tree.nodes['Background']
    bg.inputs['Color'].default_value = (0.022, 0.034, 0.075, 1) if night else (0.42, 0.62, 0.95, 1)
    bg.inputs['Strength'].default_value = 1.5 if night else 0.75

    # ---- カメラ（昼夜で同じ）
    cam = bpy.data.cameras.new('c'); cam.lens_unit = 'FOV'; cam.angle = math.radians(64)
    co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co); sc.camera = co
    pos, tgt = Vector((3.6, -(ZF + 9.2), 1.55)), Vector((6.15, -ZF, 1.55))
    co.location = pos; co.rotation_euler = (tgt - pos).to_track_quat('-Z', 'Y').to_euler()
    cam.shift_y = 0.035
    W, H, spp = (640, 400, 24) if draft else (1440, 900, 64)
    sc.render.engine = 'CYCLES'; sc.cycles.samples = spp; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 6
    sc.render.resolution_x, sc.render.resolution_y = W, H
    sc.render.image_settings.file_format = 'OPEN_EXR'; sc.render.image_settings.color_depth = '32'
    exr = str(out / f'_外観_{mode}.exr'); sc.render.filepath = exr
    bpy.ops.render.render(write_still=True)
    a = np.array(bpy.data.images.load(exr).pixels[:], np.float32).reshape(H, W, 4)[::-1, :, :3]
    Path(exr).unlink(); npy = out / f'_外観_{mode}.npy'; np.save(npy, a)
    jp = '夜' if night else '昼'
    _, m = finish(npy, out / f'11_外観_{jp}.jpg', 0.75 if night else 0.9, sat=1.0)
    npy.unlink()
    print('done 外観', jp, m, flush=True)


if __name__ == '__main__':
    out = Path(sys.argv[1]).resolve(); out.mkdir(parents=True, exist_ok=True)
    if '--mode' in sys.argv:
        main(out, '--draft' in sys.argv)
    else:
        for mode in ('night', 'day'):
            subprocess.run([sys.executable, __file__, str(out), '--mode', mode, *sys.argv[2:]], check=True)
