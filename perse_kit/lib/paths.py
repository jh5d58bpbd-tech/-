"""パース一式（perse_handoff）と見積ツールの置き場所を探す。環境変数で上書きできる。"""
import os
import sys
from pathlib import Path

KIT = Path(__file__).resolve().parent.parent
ROOTS = [KIT.parent, KIT.parent.parent, KIT.parent.parent / 'jh5d58bpbd-tech']


def _find(env, rels, probe, label):
    if os.environ.get(env):
        return Path(os.environ[env]).resolve()
    for r in ROOTS:
        for rel in rels:
            if (r / rel / probe).exists():
                return (r / rel).resolve()
    sys.exit(f'{label} が見つかりません。環境変数 {env} で場所を指定してください。')


def perse_home():
    return _find('PERSE_HOME', ['perse_handoff', 'vastn/perse_handoff'], 'blender/kyuke_cycles.py', 'パース一式（perse_handoff）')


def quote_home():
    return _find('QUOTE_HOME', ['sturdy-octo-succotash'], 'tools/quote.py', '見積ツール（sturdy-octo-succotash）')
