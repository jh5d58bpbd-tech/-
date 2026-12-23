"""Cycles に写真素材と昼の光を足す。perse_handoff の描画エンジン（kyuke_cycles）はそのまま使う。"""
import math
import os
import sys
from pathlib import Path

KIT = Path(__file__).resolve().parent
sys.path.insert(0, str(KIT.parent / 'perse_kit' / 'lib'))
sys.path.insert(1, str(KIT.parent / 'perse_kit'))
sys.path.insert(0, str(KIT))
from paths import perse_home  # noqa: E402
sys.path.insert(0, str(perse_home() / 'blender'))
os.environ['SCENE'] = 'studio'
import kyuke_cycles as K  # noqa: E402
import bpy  # noqa: E402
import studio as S  # noqa: E402

MODE = os.environ.get('TOUR_MODE', 'day')
_mm, _build = K.make_material, K.build


def make_material(idx):
    m = _mm(idx)
    name = [k for k, v in S.NAMES.items() if v == idx][0]
    nt = m.node_tree; P = nt.nodes['Principled BSDF']; I = P.inputs
    if name == 'view':
        uv = nt.nodes.new('ShaderNodeUVMap'); uv.uv_map = 'UVN'
        im = nt.nodes.new('ShaderNodeTexImage'); im.image = bpy.data.images.load(str(KIT / 'assets' / 'view.jpg'))
        nt.links.new(uv.outputs['UV'], im.inputs['Vector']); nt.links.new(im.outputs['Color'], I['Emission Color'])
        I['Emission Strength'].default_value = 1.05 if MODE == 'day' else 0.035
        I['Base Color'].default_value = (0, 0, 0, 1); I['Specular IOR Level'].default_value = 0.0
    elif name == 'lamp' and MODE == 'day':
        I['Emission Strength'].default_value = 0.45
    elif name in S.TEX:
        img, w, h = S.TEX[name]
        uv = nt.nodes.new('ShaderNodeUVMap'); uv.uv_map = 'UVMap'
        mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1 / w, 1 / h, 1)
        im = nt.nodes.new('ShaderNodeTexImage'); im.image = bpy.data.images.load(str(KIT / 'assets' / f'{img}.jpg'))
        nt.links.new(uv.outputs['UV'], mp.inputs['Vector']); nt.links.new(mp.outputs['Vector'], im.inputs['Vector'])
        for l in list(I['Base Color'].links):
            nt.links.remove(l)
        nt.links.new(im.outputs['Color'], I['Base Color'])
    return m


def build(vname, W, H, spp):
    sc = _build(vname, W, H, spp)
    for o in sc.objects:
        if o.type == 'MESH' and o.name.startswith('view'):
            o.visible_shadow = False
    if MODE == 'day':
        for o in sc.objects:                       # 昼は照明をほぼ消す（必要な所だけ）
            if o.type == 'LIGHT':
                o.data.energy *= 0.18
        def add(kind, energy, color, loc, rot):
            ld = bpy.data.lights.new(kind, kind); ld.energy = energy; ld.color = color
            o = bpy.data.objects.new(kind, ld); o.location = loc; o.rotation_euler = rot
            o.visible_camera = False; sc.collection.objects.link(o); return o
        # 窓の開口から入る空の光（図面座標 (x, y, z) は Blender の (x, -z, y)）
        a = add('AREA', 150.0, (0.86, 0.93, 1.0), (3.9, -7.82, 1.15), (math.radians(90), 0, math.pi))
        a.data.shape = 'RECTANGLE'; a.data.size = 2.5; a.data.size_y = 2.0
        s = add('SUN', 4.5, (1.0, 0.91, 0.76), (4, -9, 3), (math.radians(32), 0, math.radians(32)))
        s.data.angle = math.radians(2.0)
    return sc


K.make_material, K.build = make_material, build
