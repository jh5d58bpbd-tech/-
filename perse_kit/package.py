#!/usr/bin/env python3
"""持ち出し用の zip を作る。汎用の道具と、架空案件の成果物だけを入れる。実案件のデータは入れない。

    python3 package.py 架空F        → out/納品一式.zip
"""
import re
import sys
import zipfile
from pathlib import Path

KIT = Path(__file__).resolve().parent
sys.path.insert(0, str(KIT / 'lib'))
OUT = KIT / 'out' / '納品一式.zip'
CODE = ['anken.py', 'auto', 'daynight.py', 'finish.py', 'intake.py', 'package.py', 'photo.py', 'presets.py', 'proposal.py', 'teian.py',
        'lib/finishes.py', 'lib/kinshi.py', 'lib/paths.py', 'lib/register_catalog.py', 'lib/texture.py', 'lib/web.js',
        'finishes', 'vendor', 'README.md', 'HANDOFF.md', '作業時間と料金.md']
CASE_OUT = ['昼夜', '図面', '提案', '提案_公開用', '3D/3Dと静止画.html', '3D/歩行.json', '点検結果.md', '作業時間.json', '描画時間.json']
SECRET = re.compile(rb'((?<![A-Za-z0-9+/])sk-[A-Za-z0-9]{20,}|(?<![A-Za-z0-9+/])AIza[0-9A-Za-z_-]{30,}|(?<![A-Za-z0-9+/])ghp_[A-Za-z0-9]{30,}|BEGIN [A-Z ]*PRIVATE KEY|@(privaterelay|gmail|icloud)\.)')
REAL = re.compile(r'案件D|洗面')


def files_of(p):
    return [p] if p.is_file() else sorted(q for q in p.rglob('*') if q.is_file())


def main():
    case = sys.argv[1] if len(sys.argv) > 1 else '架空F'
    if REAL.search(case) or not case.startswith('架空'):
        sys.exit('zip に入れられるのは架空の案件だけです')
    picked = []
    for name in CODE:
        picked += files_of(KIT / name) if (KIT / name).exists() else []
    for name in CASE_OUT:
        p = KIT / 'out' / case / name
        picked += files_of(p) if p.exists() else []
    picked.append(KIT / 'cases' / case / '表.xlsx')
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
