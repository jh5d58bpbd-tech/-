#!/usr/bin/env python3
"""持ち出し用の zip を作る。道具と説明とスクリーンショットだけを入れる。メーカーのカタログ画像は入れない。案件のデータ（cases/、out/案件名/）は入れない。

    python3 package.py        → out/納品一式.zip
"""
import re
import sys
import zipfile
from pathlib import Path

KIT = Path(__file__).resolve().parent
sys.path.insert(0, str(KIT / 'lib'))
OUT = KIT / 'out' / '納品一式.zip'
CODE = ['anken.py', 'auto', 'daynight.py', 'finish.py', 'intake.py', 'tests', 'package.py', 'photo.py', 'presets.py', 'proposal.py', 'teian.py',
        'lib/finishes.py', 'lib/kinshi.py', 'lib/paths.py', 'lib/register_catalog.py', 'lib/texture.py', 'lib/web.js',
        'mihon.py', 'finishes/generic.json', 'finishes/library.json', 'finishes/presets.json', 'vendor', '設計メモ_家具を動かす.md', 'out/見本帳', 'README.md', 'HANDOFF.md', '作業時間と料金.md', '依頼の流れ.md', '通しテスト結果.md', '人の作業時間の記録.md', 'out/スクリーンショット']
SECRET = re.compile(rb'((?<![A-Za-z0-9+/])sk-[A-Za-z0-9]{20,}|(?<![A-Za-z0-9+/])AIza[0-9A-Za-z_-]{30,}|(?<![A-Za-z0-9+/])ghp_[A-Za-z0-9]{30,}|BEGIN [A-Z ]*PRIVATE KEY|@(privaterelay|gmail|icloud)\.)')
REAL = re.compile(r'案件D|洗面')


def files_of(p):
    return [p] if p.is_file() else sorted(q for q in p.rglob('*') if q.is_file())


def main():
    picked = []
    for name in CODE:
        picked += files_of(KIT / name) if (KIT / name).exists() else []
    picked = [p for p in picked if '__pycache__' not in p.parts and '_work' not in p.parts and not p.name.startswith('_tex_')]
    with zipfile.ZipFile(OUT, 'w', zipfile.ZIP_DEFLATED) as z:
        for p in picked:
            z.write(p, 'perse_kit/' + p.relative_to(KIT).as_posix())
    names = [p.relative_to(KIT).as_posix() for p in picked]
    real = [n for n in names if REAL.search(n)]
    hits = [n for p, n in zip(picked, names) if p.suffix in ('.py', '.json', '.md', '.html', '.js', '.txt') and SECRET.search(p.read_bytes()) and n != 'package.py']
    print(f'→ {OUT}  {len(names)}ファイル {OUT.stat().st_size / 1048576:.1f}MB　秘密らしい文字列：{hits or "なし"}　実案件の名前のファイル：{real or "なし"}')


if __name__ == '__main__':
    main()
