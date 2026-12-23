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
os.environ['TOUR_MODE'] = _mode

if _mode == 'day':
    with open(os.environ['WALK_JOB'], encoding='utf-8') as f:
        for x, y, z, i in json.load(f)['day']['追加の照明']:
            LIGHTS.append(('add', (x, y, z), (0, -1, 0), (i, i * 0.95, i * 0.88), 70, 89, 0.12, 0.0))
