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
    """承認済みの寸法変更を dshop に差し込む。シーンを import する前に呼ぶ。"""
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
