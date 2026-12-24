#!/usr/bin/env python3
"""4系統のプリセット（和風・落ち着いた店舗・明るい住宅・高級感）を見本帳にする。

    python3 presets.py            → out/仕上げ見本帳.html
"""
import base64
import html
import json
import sys
from pathlib import Path

import cv2

KIT = Path(__file__).resolve().parent
sys.path.insert(0, str(KIT / 'lib'))
from finishes import ROOT, Library  # noqa: E402
from texture import make_tile, to8  # noqa: E402

FIELDS = ['分類', '質感', '光沢', '粗さ', '目地', '貼り方向', 'メーカー', '品番', '出典', '確認状態']


def swatch(f):
    tile, w, h = make_tile(f)
    n = 700                                                   # 見本は実寸 700mm 角を切り出す
    t = tile
    while t.shape[0] < n:
        t = cv2.vconcat([t, t])
    while t.shape[1] < n:
        t = cv2.hconcat([t, t])
    img = cv2.resize(to8(t[:n, :n]), (240, 240), interpolation=cv2.INTER_AREA)
    return 'data:image/jpeg;base64,' + base64.b64encode(cv2.imencode('.jpg', img, [cv2.IMWRITE_JPEG_QUALITY, 85])[1]).decode()


def main():
    lib = Library(); e = html.escape
    presets = json.loads((ROOT / 'presets.json').read_text(encoding='utf-8'))
    body = ('<h1>仕上げ見本帳</h1><p>自作の見本色です。製品ではありません。お客様に出す品番は、サンプルを確認して登録してから使います。</p>')
    for name, parts in presets.items():
        body += f'<h2>{e(name)}</h2><div class="g">'
        for part, code in parts.items():
            f = lib.get(code)
            info = ''.join(f'<tr><th>{k}</th><td>{e(str(f.get(k, "")))}</td></tr>' for k in FIELDS)
            body += (f'<figure><img alt="{e(f["シリーズ"])}" src="{swatch(f)}"><figcaption><b>{e(part)}</b><br>{e(f["シリーズ"])}'
                     f'<details><summary>{e(code)}</summary><table>{info}</table></details></figcaption></figure>')
        body += '</div>'
    css = ('body{margin:0 auto;max-width:980px;padding:20px 14px 60px;background:#faf8f4;color:#2a2520;font:14px/1.7 "Hiragino Sans","Noto Sans JP",sans-serif}'
           'h1,h2{font-family:"Hiragino Mincho ProN","Yu Mincho",serif}h2{border-bottom:1px solid #c9bda9;margin-top:36px}'
           '.g{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px}figure{margin:0}img{width:100%;border-radius:6px;display:block}'
           'table{font-size:11px;border-collapse:collapse}th{text-align:left;color:#7a6f62;padding-right:6px;white-space:nowrap;vertical-align:top}')
    out = KIT / 'out' / '仕上げ見本帳.html'; out.parent.mkdir(exist_ok=True)
    out.write_text(f'<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>仕上げ見本帳</title><style>{css}</style><body>{body}</body></html>', encoding='utf-8')
    print('→', out, f'{len(presets)}系統 / 見本 {len(lib.generic)}点 / 製品登録 {len(lib.items)}点')


if __name__ == '__main__':
    main()
