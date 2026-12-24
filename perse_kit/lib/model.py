"""パースと図面が共通で使うモデル。承認した変更（jobs/変更.json）だけを反映して読み込む。元のファイルは書き換えない。"""
import importlib
import json
import os
import re
import sys
import types
from pathlib import Path

from paths import perse_home

CHANGES = Path(os.environ.get('PERSE_CHANGES') or Path(__file__).resolve().parent.parent / 'jobs' / '変更.json')


def changes():
    return json.loads(CHANGES.read_text(encoding='utf-8')) if CHANGES.exists() else []


def apply():
    """承認済みの寸法変更と、図面にあってモデルに無い部品を dshop に差し込む。シーンを import する前に呼ぶ。"""
    todo = _apply_dims()
    import dshop
    _additions(dshop)
    return todo


def _additions(d):
    """図面の手洗いカウンター（トイレ1・2）。鏡と水栓は図面に無い仮定。"""
    if getattr(d, '_added', False):
        return
    d._added = True
    g = d.GROUP[0]; d.setg('wc')
    _open_toilets(d)
    for z1, z2 in ((d.ZT + 0.06, d.ZT + 0.36), (d.ZT + 2.875 - 0.42, d.ZT + 2.875 - 0.06)):
        zc = (z1 + z2) / 2
        d.box(0.02, 0.76, z1, 1.43, 0.80, z2, 'wood')
        d.rr((0.75, 0.85, zc), (0.19, 0.05, 0.13), 'ceramic', r=0.05)
        wall, out = (z1, 1) if z1 < d.ZT + 1 else (z2, -1)
        d.cyl((0.75, 0.80, wall + out * 0.05), (0.75, 1.02, wall + out * 0.05), 0.014, 'steel')
        d.cyl((0.75, 1.01, wall + out * 0.05), (0.75, 1.01, wall + out * 0.16), 0.012, 'steel')
        d.box(0.47, 1.10, wall - 0.01, 1.03, 1.85, wall + out * 0.012, 'steel')
    d.setg(g)


def _open_toilets(d):
    """トイレに歩いて入れるように、閉じた扉の位置を開口にして扉を通路側へ開く（開口の位置はモデルの扉のまま）。"""
    doors = ((d.ZT + 0.35, d.ZT + 1.10), (d.ZW1 + 0.35, d.ZW1 + 1.10))

    def is_old(p):
        if p[0] != 'wc' or p[1] != 'box' or abs(p[2][0] - d.XS) > 0.01 or p[3][0] > 0.08:
            return False
        return p[3][2] > 0.3                                  # 通路側の壁と2枚の扉
    d.PRIMS[:] = [p for p in d.PRIMS if not is_old(p)]
    z = d.ZT
    for a, b in doors:
        d.box(d.XS - 0.06, 0, z, d.XS + 0.06, d.CH, a, 'wall')
        d.box(d.XS - 0.06, 2.0, a, d.XS + 0.06, d.CH, b, 'wall')
        d.box(d.XS + 0.06, 0.01, a - 0.04, d.XS + 0.80, 2.0, a, 'wood')
        z = b
    d.box(d.XS - 0.06, 0, z, d.XS + 0.06, d.CH, d.ZW2, 'wall')


def _apply_dims():
    render = perse_home() / 'render'
    if str(render) not in sys.path:
        sys.path.insert(0, str(render))
    todo = [c for c in changes() if c.get('承認')]
    if not todo:
        return []
    assert 'dshop' not in sys.modules, 'apply() はシーンより先に呼ぶ'
    lines = (render / 'dshop.py').read_text(encoding='utf-8').split('\n')
    for c in todo:
        name = c['定数']
        for i, line in enumerate(lines):
            m = re.match(r'^([A-Z][A-Z0-9_]*(?:\s*,\s*[A-Z][A-Z0-9_]*)*)\s*=', line)
            if m and name in [x.strip() for x in m.group(1).split(',')]:
                lines.insert(i + 1, f"{name} = {c['mm'] / 1000}")
                break
        else:
            raise SystemExit(f'変えられる寸法に {name} がありません')
    mod = types.ModuleType('dshop'); mod.__file__ = str(render / 'dshop.py')
    sys.modules['dshop'] = mod
    exec(compile('\n'.join(lines), mod.__file__, 'exec'), mod.__dict__)
    return todo


def load(name='dshop_color'):
    apply()
    return importlib.import_module(name), importlib.import_module('dshop')
