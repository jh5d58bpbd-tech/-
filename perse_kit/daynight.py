#!/usr/bin/env python3
"""昼と夜の2パターンを、同じ角度で自動で出す.

    python3 daynight.py jobs/<設定>.json <出力フォルダ> [--draft]

--draft は試し描き（480×300・粗い）。昼夜のカメラが1つでも違えば止まる。
"""
import json
import os
import subprocess
import sys
from pathlib import Path

import cv2
import numpy as np

KIT = Path(__file__).resolve().parent
sys.path.insert(0, str(KIT / 'lib'))
from paths import perse_home  # noqa: E402


LUMA = np.array([0.2126, 0.7152, 0.0722], np.float32)
LIMITS = {'白飛び%': 2.0, '黒つぶれ%': 45.0, '中央の明るさ下限': 0.12}      # 夜の店舗の絵を前提にした目安


def measure(out):
    g = out @ LUMA
    return {'白飛び%': round(float((g > 0.95).mean() * 100), 2), '黒つぶれ%': round(float((g < 0.03).mean() * 100), 2),
            '中央の明るさ': round(float(np.median(g)), 3)}


def finish(npy, jpg, ev, con=0.16, sat=1.05, exposure=None):
    """exposure を指定しなければ、白飛び・暗すぎが目安に入るまで露出を自動で直す。-> (露出, 測定値)"""
    from post2 import tonemap
    img = np.load(npy).astype(np.float32)

    def grade(e):
        out = tonemap(img, e, wb=(0.97, 1.0, 1.05))
        out = np.clip(out + con * (out - 0.5) * (1 - np.abs(2 * out - 1)) * 2, 0, 1)
        out = np.clip(out - con * 0.04 * (1 - out) ** 3, 0, 1)
        g = (out @ LUMA)[..., None]
        return np.clip(g + (out - g) * sat, 0, 1).astype(np.float32)

    e = exposure or float(0.19 / np.exp(np.mean(np.log(img @ LUMA + 1e-4))) * ev)
    out = grade(e)
    for _ in range(0 if exposure else 14):
        m = measure(out)
        if m['白飛び%'] > LIMITS['白飛び%']:
            e *= 0.9
        elif m['中央の明るさ'] < LIMITS['中央の明るさ下限']:
            e *= 1.08
        else:
            break
        out = grade(e)
    m = measure(out)
    out = cv2.addWeighted(out, 1.15, cv2.GaussianBlur(out, (0, 0), 1.0), -0.15, 0)
    cv2.imwrite(str(jpg), (np.clip(out, 0, 1)[..., ::-1] * 255 + 0.5).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 92])
    return e, m


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    if len(args) < 2:
        sys.exit(__doc__)
    job, out = Path(args[0]), Path(args[1]); cfg = json.loads(job.read_text(encoding='utf-8'))
    out.mkdir(parents=True, exist_ok=True)
    sys.path.insert(0, str(perse_home() / 'render'))
    env = dict(os.environ)
    if '--draft' in sys.argv:
        env.update(W='480', H='300', SPP='24')
    work = out / '_work'; meta = {}
    for mode in ('night', 'day'):
        if '--post' not in sys.argv:
            work.mkdir(exist_ok=True)
            with open(work / f'{mode}.log', 'w') as log:
                r = subprocess.run([sys.executable, str(KIT / 'lib' / 'scene_run.py'), str(job), mode, str(work)], env=env, stdout=log, stderr=subprocess.STDOUT)
            if r.returncode:
                sys.exit(f'{mode} の描画に失敗しました：\n' + '\n'.join((work / f'{mode}.log').read_text().splitlines()[-8:]))
        meta[mode] = json.loads((work / f'_meta_{mode}.json').read_text())
    for v in cfg['画角']:
        if meta['day'][v]['camera'] != meta['night'][v]['camera']:
            sys.exit(f'昼と夜の角度が違います：{v}')
        for mode, jp in (('day', '昼'), ('night', '夜')):
            ev = cfg.get(mode, {}).get('明るさ', 0.62 if mode == 'day' else 0.42)
            _, m = finish(work / f'{v}_{mode}.npy', out / f'{v}_{jp}.jpg', ev)
            print(v, jp, m)
        print(f'{v}：昼・夜とも同じ角度で書き出し')


if __name__ == '__main__':
    main()
