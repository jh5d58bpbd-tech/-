"""静止画（昼・夜）を描く。

    python3 render.py <案件フォルダ> <出力フォルダ> [--draft] [--only 名前,名前]
"""
import json
import os
import subprocess
import sys
import time
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE), str(HERE.parent / 'lib'), str(HERE.parent)]


def soften(bpy):
    """CGらしさを減らす：角にわずかな丸みの反射を付け、ツヤにむらを入れる。"""
    for m in bpy.data.materials:
        nt = m.node_tree
        if not nt:
            continue
        b = nt.nodes.get('Principled BSDF')
        if not b or b.inputs['Emission Strength'].default_value > 0.01 and b.inputs['Emission Strength'].is_linked is False and max(b.inputs['Emission Color'].default_value[:3]) > 0 and max(b.inputs['Base Color'].default_value[:3]) == 0:
            continue
        if b.inputs['Transmission Weight'].default_value > 0.5:
            continue
        bv = nt.nodes.new('ShaderNodeBevel'); bv.samples = 2; bv.inputs['Radius'].default_value = 0.004
        nl = list(b.inputs['Normal'].links)
        if nl and nl[0].from_node.type == 'BUMP':
            nt.links.new(bv.outputs['Normal'], nl[0].from_node.inputs['Normal'])
        elif not nl:
            nt.links.new(bv.outputs['Normal'], b.inputs['Normal'])
        if not b.inputs['Roughness'].is_linked:
            r = b.inputs['Roughness'].default_value
            geo = nt.nodes.new('ShaderNodeNewGeometry')
            nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 2.3; nz.inputs['Detail'].default_value = 5
            nt.links.new(geo.outputs['Position'], nz.inputs['Vector'])
            mr = nt.nodes.new('ShaderNodeMapRange')
            mr.inputs['From Min'].default_value = 0.3; mr.inputs['From Max'].default_value = 0.7
            mr.inputs['To Min'].default_value = max(r - 0.09, 0.02); mr.inputs['To Max'].default_value = min(r + 0.09, 1)
            nt.links.new(nz.outputs['Fac'], mr.inputs['Value']); nt.links.new(mr.outputs['Result'], b.inputs['Roughness'])


def swap_textures(bpy, scene, K, out):
    """カタログ画像のある品番は、実寸の繰り返し画像を貼る。"""
    if not scene.SWAPS:
        return
    import cv2
    from texture import make_tile, to8
    orig = K.make_material
    made = {}
    for idx, f in scene.SWAPS.items():
        tile, w, h = make_tile(f)
        if f['柄'] == '木目':
            tile = cv2.rotate(tile, cv2.ROTATE_90_CLOCKWISE); w, h = h, w
        p = out / f"_tex_{f['品番']}.png"
        cv2.imwrite(str(p), to8(tile)); made[idx] = (p, w / 1000, h / 1000)

    def make_material(idx):
        m = orig(idx)
        if idx not in made:
            return m
        p, w, h = made[idx]
        nt = m.node_tree; I = nt.nodes['Principled BSDF'].inputs
        for sock in ('Base Color', 'Normal'):
            for l in list(I[sock].links):
                nt.links.remove(l)
        geo = nt.nodes.new('ShaderNodeNewGeometry')
        uv = nt.nodes.new('ShaderNodeUVMap'); uv.uv_map = 'UVMap'
        mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1 / w, 1 / h, 1)
        im = nt.nodes.new('ShaderNodeTexImage'); im.image = bpy.data.images.load(str(p))
        nt.links.new(uv.outputs['UV'], mp.inputs['Vector']); nt.links.new(mp.outputs['Vector'], im.inputs['Vector'])
        nt.links.new(im.outputs['Color'], I['Base Color'])
        return m
    K.make_material = make_material


def worker(mode, out, W, H, spp, only):
    import gen_scene as scene
    sys.modules['gen_scene'] = scene
    os.environ['SCENE'] = 'gen_scene'
    from paths import perse_home
    sys.path[:0] = [str(perse_home() / 'blender'), str(perse_home() / 'render')]
    import kyuke_cycles as K
    import bpy
    import zosaku
    zosaku.install(K)
    swap_textures(bpy, scene, K, out)
    meta = {}
    env_in = scene.ENV
    draft_mode = W < 1000
    for v in scene.VIEWS:
        if only and not any(o in v for o in only):          # 名前の一部で選べる
            continue
        t0 = time.time()
        scene.ENV = scene.SKY_OUT if v.startswith('00_') else env_in
        sc = K.build(v, W, H, spp)
        soften(bpy)
        if not draft_mode:
            sc.cycles.adaptive_threshold = 0.025
        exr = str(out / f'{v}_{mode}.exr')
        sc.render.image_settings.file_format = 'OPEN_EXR'; sc.render.image_settings.color_depth = '32'
        sc.render.filepath = exr
        bpy.ops.render.render(write_still=True)
        a = np.array(bpy.data.images.load(exr).pixels[:], np.float32).reshape(H, W, 4)[::-1, :, :3]
        np.save(out / f'{v}_{mode}.npy', a); os.remove(exr)
        cam = sc.camera
        meta[v] = {'camera': [round(float(x), 5) for r in cam.matrix_world for x in r], '秒': round(time.time() - t0, 1)}
        (out / f'_meta_{mode}.json').write_text(json.dumps(meta, ensure_ascii=False), encoding='utf-8')
        print('描画', v, mode, meta[v]['秒'], '秒', flush=True)


def render(case_dir, out, draft=False, only=(), modes=('night', 'day')):
    """-> {画角: {昼: 秒, 夜: 秒}}。昼夜でカメラが違えば止める。"""
    from daynight import finish
    from paths import perse_home
    sys.path.insert(0, str(perse_home() / 'render'))
    out = Path(out).resolve(); work = out / '_work'; work.mkdir(parents=True, exist_ok=True)
    W, H, spp = (480, 300, 16) if draft else (1440, 900, 40)
    meta, times = {}, {}
    for mode in modes:
        env = dict(os.environ, ANKEN_TABLE=str(Path(case_dir).resolve() / '表.xlsx'), ANKEN_MODE=mode)
        with open(work / f'{mode}.log', 'w') as log:
            r = subprocess.run([sys.executable, str(HERE / 'render.py'), '--worker', mode, str(work), str(W), str(H), str(spp), ','.join(only)],
                               env=env, stdout=log, stderr=subprocess.STDOUT)
        if r.returncode:
            raise SystemExit(f'{mode} の描画に失敗：\n' + '\n'.join((work / f'{mode}.log').read_text().splitlines()[-12:]))
        meta[mode] = json.loads((work / f'_meta_{mode}.json').read_text(encoding='utf-8'))
    first = meta[modes[0]]
    if not first:
        raise SystemExit('指定した面がありません：' + ','.join(only))
    for v in first:
        if any(meta[m][v]['camera'] != first[v]['camera'] for m in modes):
            raise SystemExit(f'昼と夜の角度が違います：{v}')
        outside = v.startswith('00_')
        for mode in modes:
            jp = {'day': '昼', 'night': '夜'}[mode]
            ev = {'day': 0.62, 'night': 0.55 if outside else 0.45}[mode]
            _, m = finish(work / f'{v}_{mode}.npy', out / f'{v}_{jp}.jpg', ev)
            times.setdefault(v, {})[jp] = meta[mode][v]['秒']
            print(v, jp, m)
    return times


if __name__ == '__main__':
    a = sys.argv[1:]
    if a[0] == '--worker':
        worker(a[1], Path(a[2]), int(a[3]), int(a[4]), int(a[5]), [x for x in a[6].split(',') if x])
    else:
        only = a[a.index('--only') + 1].split(',') if '--only' in a else ()
        render(a[0], a[1], '--draft' in a, only)
