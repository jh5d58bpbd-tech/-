"""3Dシーンを「昼／夜」「仕上げ材の差し替え」つきで描く内部プログラム（daynight.py から呼ばれる）.

    python3 scene_run.py <設定.json> <day|night> <出力フォルダ>

元のシーン（perse_handoff/render/*.py）は書き換えない。読み込んだあとメモリ上でだけ差し替える。
"""
import importlib
import json
import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from paths import perse_home  # noqa: E402

cfg = json.loads(Path(sys.argv[1]).read_text(encoding='utf-8'))
MODE, OUT = sys.argv[2], Path(sys.argv[3])
OUT.mkdir(parents=True, exist_ok=True)
HOME = perse_home()
sys.path[:0] = [str(HOME / 'blender'), str(HOME / 'render')]

look = cfg.get(MODE, {})
os.environ.update({k: str(v) for k, v in look.get('環境変数', {}).items()})
from model import apply as _apply_changes
_apply_changes()
import dressing, dshop
dressing.add(dshop)
base = importlib.import_module(cfg['シーン'])
name = look.get('シーン', cfg['シーン'])
scene = importlib.import_module(name)
views = dict(base.VIEWS)                               # 画角はいつも元のシーンのもの＝昼夜で同じ角度になる
scene.VIEWS = views

if MODE == 'night' and not look.get('シーン') and not look.get('そのまま'):          # 夜の照明が用意されていないシーン：外光だけ消す
    if 'sky' in scene.NAMES:
        i = scene.NAMES['sky']
        m = list(scene.MATS[i]); m[5] = (0.004, 0.006, 0.014); scene.MATS[i] = tuple(m)
    scene.LIGHTS[:] = [l for l in scene.LIGHTS if l[3][2] < l[3][0]]
    scene.ENV = (0.01, 0.012, 0.02)
off = set(look.get('消す照明', []))                     # 例：["dayfill"]。要らない照明グループを名前で消す
scene.LIGHTS[:] = [l for l in scene.LIGHTS if l[0] not in off]

for x, y, z, i in look.get('追加の照明', []):              # [x, 高さ, z, 強さ]：下向きの柔らかい光
    scene.LIGHTS.append(('add', (x, y, z), (0, -1, 0), (i, i * 0.95, i * 0.88), 70, 89, 0.12, 0.0))
for vn, args in cfg.get('追加の画角', {}).items():         # [カメラx, z, 注視点x, z, 画角, 目線高さ, 下向き量]
    import dshop
    cx, cz, tx, tz, fov, cy, sy = args
    views[vn] = dshop.view(cx, cz, tx, tz, fov, cy=cy, sy=sy)
os.environ['SCENE'] = name
sys.modules[name] = scene
import kyuke_cycles as K  # noqa: E402
import bpy  # noqa: E402
import numpy as np  # noqa: E402

# ---- 仕上げ材の差し替え（素材名 → 品番）
swaps = {}
if cfg.get('仕上げ'):
    from finishes import Library
    from texture import make_tile, to8
    import cv2
    lib = Library()
    for matname, code in cfg['仕上げ'].items():
        if matname not in scene.NAMES:
            sys.exit(f'シーンに「{matname}」という素材がありません。使える名前：{", ".join(scene.NAMES)}')
        f = lib.get(code)
        tile, w, h = make_tile(f)
        if f['柄'] == '木目':                           # シーン側は横（u）が木目方向
            tile = cv2.rotate(tile, cv2.ROTATE_90_CLOCKWISE); w, h = h, w
        p = OUT / f"_tex_{f['品番']}.png"
        cv2.imwrite(str(p), to8(tile))
        swaps[scene.NAMES[matname]] = (p, w / 1000, h / 1000, f)
    orig = K.make_material

    def make_material(idx):
        m = orig(idx)
        if idx not in swaps:
            return m
        p, w, h, f = swaps[idx]
        nt = m.node_tree; I = nt.nodes['Principled BSDF'].inputs
        for sock in ('Base Color', 'Roughness', 'Normal'):          # 元の柄・目地の凹凸は外す
            for l in list(I[sock].links):
                nt.links.remove(l)
        uv = nt.nodes.new('ShaderNodeUVMap'); uv.uv_map = 'UVMap'
        mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1 / w, 1 / h, 1)
        im = nt.nodes.new('ShaderNodeTexImage'); im.image = bpy.data.images.load(str(p))
        nt.links.new(uv.outputs['UV'], mp.inputs['Vector']); nt.links.new(mp.outputs['Vector'], im.inputs['Vector'])
        nt.links.new(im.outputs['Color'], I['Base Color'])
        I['Roughness'].default_value = {'マット': 0.85, '半ツヤ': 0.45, 'ツヤ': 0.15}.get(f['光沢'], 0.7)
        return m
    K.make_material = make_material

W, H = cfg.get('大きさ', [1440, 900]); spp = cfg.get('サンプル数', 96)
W, H, spp = int(os.environ.get('W', W)), int(os.environ.get('H', H)), int(os.environ.get('SPP', spp))
meta = {}
for v in cfg['画角']:
    if v not in views:
        sys.exit(f'画角「{v}」がありません。使える画角：{", ".join(views)}')
    sc = K.build(v, W, H, spp)
    exr = str(OUT / f'{v}_{MODE}.exr')
    sc.render.image_settings.file_format = 'OPEN_EXR'; sc.render.image_settings.color_depth = '32'
    sc.render.filepath = exr
    bpy.ops.render.render(write_still=True)
    a = np.array(bpy.data.images.load(exr).pixels[:], np.float32).reshape(H, W, 4)[::-1, :, :3]
    np.save(OUT / f'{v}_{MODE}.npy', a); os.remove(exr)
    cam = sc.camera
    meta[v] = {'camera': [round(float(x), 6) for r in cam.matrix_world for x in r] + [round(float(cam.data.angle), 6),
               round(float(cam.data.shift_x), 6), round(float(cam.data.shift_y), 6)], 'size': [W, H], 'lights': len(scene.LIGHTS)}
    (OUT / f'_meta_{MODE}.json').write_text(json.dumps(meta, ensure_ascii=False))
    print('rendered', v, MODE, flush=True)
