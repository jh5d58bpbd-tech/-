"""3Dウォーク用のシーン：承認済みの夜の照明（dshop_tour）＋昼は指定の明かりだけを足す（元のファイルは変えない）."""
import json
import os

from model import apply
apply()
_mode = os.environ.get('TOUR_MODE', 'night')
os.environ['TOUR_MODE'] = 'night'
from dshop_tour import *          # noqa: E402,F401,F403
from dshop_tour import VIEWS      # noqa: E402,F401
from dshop import srgb            # noqa: E402,F401
import dressing, dshop            # noqa: E402
dressing.add(dshop)
os.environ['TOUR_MODE'] = _mode

if _mode == 'day':
    with open(os.environ['WALK_JOB'], encoding='utf-8') as f:
        for x, y, z, i in json.load(f)['day']['追加の照明']:
            LIGHTS.append(('add', (x, y, z), (0, -1, 0), (i, i * 0.95, i * 0.88), 70, 89, 0.12, 0.0))

# 歩けるように：3Dの中だけ、トイレの扉板を外し、個室の引戸は壁の中へ引き切る（静止画の画角と扉は変えない）
import dshop as _d  # noqa: E402

_out = []
for _p in PRIMS:
    if _p[1] == 'box' and _p[0] == 'wc' and _p[2][0] > _d.XS + 0.2 and _p[3][2] < 0.03:
        continue
    if _p[1] == 'box' and _p[0] == 'kosh' and abs(_p[2][0] - (_d.XT + 0.28)) < 0.01 and _p[3][2] < 0.03:
        _p = (_p[0], _p[1], (_d.XT - 0.29, _p[2][1], _p[2][2]), *_p[3:])
    _out.append(_p)
PRIMS[:] = _out
