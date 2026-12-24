#!/usr/bin/env python3
"""納品・持ち出し用の zip を作る。お客様の名前、洗面の案件、途中ファイルは入れない。

    python3 package.py            → out/納品一式.zip
"""
import json
import re
import zipfile
from pathlib import Path

KIT = Path(__file__).resolve().parent
OUT = KIT / 'out' / '納品一式.zip'
SKIP_PARTS = {'_work', 'bake', 'srv', '__pycache__', 'cases', 'tests'}
SKIP_NAME = re.compile(r'洗面|社内メモ|\.log$|\.npy$|\.zip$|\.plugin$|\.skill$|rt_export_tmp|禁止語\.txt|変更前')
WANT_OUT = ('案件D/昼夜', '案件D/図面', '案件D/提案/', '案件D/3D/3Dと静止画.html', '案件D/点検結果.md', '差し替え見本_通路', '仕上げ見本帳.html')


def main():
    files = []
    for p in sorted(KIT.rglob('*')):
        rel = p.relative_to(KIT).as_posix()
        if not p.is_file() or SKIP_PARTS & set(p.relative_to(KIT).parts) or SKIP_NAME.search(rel):
            continue
        if rel.startswith('out/') and not any(rel[4:].startswith(w) for w in WANT_OUT):
            continue
        files.append((p, rel))
    with zipfile.ZipFile(OUT, 'w', zipfile.ZIP_DEFLATED) as z:
        for p, rel in files:
            z.write(p, 'perse_kit/' + rel)
    bad = [r for _, r in files if SKIP_NAME.search(r)]
    secret = re.compile(rb'(sk-[A-Za-z0-9]{20,}|AIza[0-9A-Za-z_-]{30,}|ghp_[A-Za-z0-9]{30,}|BEGIN [A-Z ]*PRIVATE KEY|@(privaterelay|gmail|icloud)\.)')
    hits = [r for p, r in files if p.suffix in ('.py', '.json', '.md', '.html', '.js', '.txt') and secret.search(p.read_bytes())]
    print(f'→ {OUT}  {len(files)}ファイル {OUT.stat().st_size / 1048576:.1f}MB　秘密らしい文字列：{hits or "なし"}　除外漏れ：{bad or "なし"}')


if __name__ == '__main__':
    main()
