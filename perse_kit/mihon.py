#!/usr/bin/env python3
"""見本帳（雰囲気ごと・部位ごと）と品番一覧を出す。色は自作の見本と、登録済み品番の採取色。

    python3 mihon.py        → out/見本帳/見本帳.html と 品番一覧.csv
"""
import base64
import csv
import html
import json
import sys
from pathlib import Path

import cv2

KIT = Path(__file__).resolve().parent
sys.path.insert(0, str(KIT / 'lib'))
from finishes import Library  # noqa: E402
from texture import make_tile, to8  # noqa: E402


def usable(f):
    return '可（自作の見本色。製品ではない）' if f['メーカー'] == '自作' else '未確認（カタログ写真から色を採取。社内の検討用。お客様への配布はメーカーの条件を確認してから）'


def swatch(f):
    """自作の見本は柄を描く。メーカー品は画像を入れず、採取した色の面だけにする。"""
    if f['メーカー'] != '自作':
        r, g, b = f['色RGB']
        return f'<div class="s" style="background:rgb({r},{g},{b})"></div>'
    tile = to8(make_tile(f)[0])[:600, :900]
    data = cv2.imencode('.jpg', cv2.resize(tile, (240, 160)), [cv2.IMWRITE_JPEG_QUALITY, 80])[1]
    return f'<img class="s" alt="" src="data:image/jpeg;base64,{base64.b64encode(data).decode()}">'


def card(f):
    return (f'<figure>{swatch(f)}<figcaption><b>{html.escape(f["品番"])}</b><br>{html.escape(f.get("シリーズ", ""))}<br>'
            f'<small>{html.escape(f["分類"])}・{html.escape(f["光沢"])}{"・色は目安" if f["メーカー"] != "自作" else ""}</small></figcaption></figure>')


def main():
    lib = Library()
    out = KIT / 'out' / '見本帳'; out.mkdir(parents=True, exist_ok=True)
    every = lib.generic + lib.items
    presets = json.loads((KIT / 'finishes' / 'presets.json').read_text(encoding='utf-8'))
    body = ''
    for mood, p in presets.items():
        body += f'<h2>{html.escape(mood)}の組み合わせ</h2><div class="g">' + ''.join(card(lib.find(p[k])) for k in ('床', '壁', '天井', 'カウンター', '建具')) + '</div>'
    for kind in dict.fromkeys(f['分類'] for f in every):
        body += f'<h2>{html.escape(kind)}</h2><div class="g">' + ''.join(card(f) for f in every if f['分類'] == kind) + '</div>'
    (out / '見本帳.html').write_text(
        '<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>仕上げの見本帳</title>'
        '<style>body{margin:auto;max-width:900px;padding:14px;background:#faf8f4;color:#2a2520;font:14px/1.5 sans-serif}.g{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}'
        'figure{margin:0;background:#fff;border:1px solid #e6ded0;border-radius:10px;overflow:hidden}.s{display:block;width:100%;aspect-ratio:3/2;object-fit:cover}figcaption{padding:6px 8px}</style>'
        '<h1>仕上げの見本帳</h1><p>画面の色は目安です。決定は現物のサンプルで行ってください。「自-」は色味の見本で、製品ではありません。</p>' + body + '</html>', encoding='utf-8')
    with open(out / '品番一覧.csv', 'w', newline='', encoding='utf-8-sig') as fp:
        w = csv.writer(fp); w.writerow(['メーカー', '品番', '分類', 'シリーズ', '色RGB', '柄', '光沢', '出典', '利用可否', '確認状態'])
        for f in every:
            w.writerow([f['メーカー'], f['品番'], f['分類'], f.get('シリーズ', ''), ' '.join(map(str, f['色RGB'])), f['柄'], f['光沢'], f.get('出典', '不明'), usable(f), f.get('確認状態', '')])
    print(f'→ {out}（自作の見本 {len(lib.generic)}、登録した品番 {len(lib.items)}）。表に未登録の品番があると「要サンプル」で止まります')


if __name__ == '__main__':
    main()
