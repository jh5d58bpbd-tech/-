#!/usr/bin/env python3
"""静止画。 python3 render.py [--draft] [昼|夜 …]"""
import os, subprocess, sys
from pathlib import Path

KIT = Path(__file__).resolve().parent
if os.environ.get('TOUR_MODE') is None:
    for jp, mode in (('昼', 'day'), ('夜', 'night')):
        if not [a for a in sys.argv[1:] if a in '昼夜'] or jp in sys.argv[1:]:
            subprocess.run([sys.executable, __file__, *sys.argv[1:]], env=dict(os.environ, TOUR_MODE=mode), check=True)
    sys.exit()
import numpy as np
sys.path.insert(0, str(KIT))
import engine as E
from daynight import finish
draft = '--draft' in sys.argv
W, H, spp = (600, 375, 24) if draft else (1440, 900, 64)
mode = os.environ['TOUR_MODE']; jp = '昼' if mode == 'day' else '夜'
out = KIT / 'out' / ('draft' if draft else 'stills'); out.mkdir(parents=True, exist_ok=True)
for v in E.S.VIEWS:
    if os.environ.get('ONLY') and v[0] not in os.environ['ONLY']:
        continue
    sc = E.K.build(v, W, H, spp)
    exr = str(out / f'{v}_{mode}.exr')
    sc.render.image_settings.file_format = 'OPEN_EXR'; sc.render.image_settings.color_depth = '32'; sc.render.filepath = exr
    E.bpy.ops.render.render(write_still=True)
    a = np.array(E.bpy.data.images.load(exr).pixels[:], np.float32).reshape(H, W, 4)[::-1, :, :3]
    os.remove(exr); np.save(out / f'{v}_{mode}.npy', a)
    _, m = finish(out / f'{v}_{mode}.npy', out / f'{v}_{jp}.jpg', 1.35 if mode == 'day' else 0.45, sat=0.9)
    os.remove(out / f'{v}_{mode}.npy')
    print('done', v, jp, m, flush=True)
