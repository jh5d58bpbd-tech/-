#!/usr/bin/env python3
"""歩ける3Dと静止画を、ネット接続なしで開ける単体 HTML にまとめる.

    python3 walk.py bake jobs/案件D_昼夜.json          今のモデルから照明を焼き直す（4コアで数十分）
    python3 walk.py pack jobs/案件D_昼夜.json          静止画（out/…/昼夜/*.jpg）と合わせて1つの HTML にする
    python3 walk.py three                             three.js を取り込む（最初の1回だけ・要ネット）
"""
import base64
import json
import os
import re
import subprocess
import sys
import tarfile
import urllib.request
from pathlib import Path

import numpy as np

KIT = Path(__file__).resolve().parent
sys.path.insert(0, str(KIT / 'lib'))
from paths import perse_home  # noqa: E402

VENDOR = KIT / 'vendor'
SIZE, SPP = int(os.environ.get('SIZE', 2048)), int(os.environ.get('SPP', 32))


def three():
    VENDOR.mkdir(exist_ok=True)
    tgz = VENDOR / 'three.tgz'
    urllib.request.urlretrieve('https://registry.npmjs.org/three/-/three-0.149.0.tgz', tgz)
    with tarfile.open(tgz) as t:
        for member, name in (('package/build/three.min.js', 'three.min.js'), ('package/LICENSE', 'three.LICENSE.txt')):
            (VENDOR / name).write_bytes(t.extractfile(member).read())
    tgz.unlink(); print('→', VENDOR)


def bake(job_path, work):
    bk, srv = work / 'bake', work / 'srv'; bk.mkdir(parents=True, exist_ok=True)
    (bk / 'mesh.npz').unlink(missing_ok=True)                  # モデルが変わると古い展開は使えない
    env = dict(os.environ, SCENE='walk_scene', WALK_JOB=str(job_path.resolve()), PYTHONPATH=str(KIT / 'lib'))
    bl = perse_home() / 'blender'
    for mode in ('night', 'day'):
        with open(work / f'{mode}.log', 'w') as log:
            subprocess.run([sys.executable, str(bl / 'dshop_bake.py'), str(SIZE), str(SPP), str(bk.resolve())], cwd=bl,
                           env=dict(env, TOUR_MODE=mode), stdout=log, stderr=subprocess.STDOUT, check=True)
        print('焼き付け完了', mode, flush=True)

    def mid(mode):
        v = np.concatenate([np.load(f).astype(np.float32).reshape(-1, 3) for f in sorted(bk.glob(f'{mode}_[0-9].npy'))])
        v = v.sum(1); return float(np.median(v[v > 1e-5]))
    day = round(26.0 * mid('night') / mid('day') * 1.3, 2)          # 昼は夜より3割明るい見え方にそろえる
    src = (bl / 'rt_export.py').read_text(encoding='utf-8')
    src = re.sub(r"^EXPO = .*$", f"EXPO = {{'night': 26.0, 'day': {day}}}", src, count=1, flags=re.M)
    old = "o = aces(img * np.array((0.97, 1.0, 1.05), np.float32) * EXPO[mode])"
    assert old in src, '白飛びの抑えを差し込めません（rt_export の形が変わっています）'
    src = src.replace(old, "o = aces(_soft(img * np.array((0.97, 1.0, 1.05), np.float32) * EXPO[mode]))", 1)      # 明るい所だけなだらかに抑える
    soft = ('def _soft(x, t=0.55, k=0.55):\n    L = x.max(-1, keepdims=True)\n    over = np.maximum(L - t, 0)\n'
            '    return x * np.where(L > t, (t + over / (1 + over / k)) / np.maximum(L, 1e-6), 1.0)\n\n\n')
    src = src.replace('EXPO = ', soft + 'EXPO = ', 1)
    tmp = work / 'rt_export_tmp.py'; tmp.write_text(src, encoding='utf-8')
    code = (f"import sys,runpy; sys.path.insert(0,{str(perse_home() / 'render')!r}); sys.argv=['x',{str(bk)!r},{str(srv)!r}];"
            f"runpy.run_path({str(tmp)!r}, run_name='__main__')")
    # rt_export は自分の場所を基準に post2 を探すので、先に render/ を読み込み先に足しておく
    subprocess.run([sys.executable, '-c', code], check=True)


def b64(p):
    return base64.b64encode(Path(p).read_bytes()).decode()


def pack(job_path, work, name):
    job = json.loads(job_path.read_text(encoding='utf-8'))
    page = (perse_home() / 'tour' / 'dshop_rt' / 'index.html').read_text(encoding='utf-8')
    srv = work / 'srv'
    embed = {f.name: b64(f) for f in [srv / 'model.json', *sorted(srv.glob('*.jpg'))]}
    stills = []
    for v in job['画角'] + job.get('静止画の追加', []):
        for jp in ('昼', '夜'):
            f = work.parent / '昼夜' / f'{v}_{jp}.jpg'
            if not f.exists():
                sys.exit(f'静止画がありません：{f}（先に daynight.py を実行）')
            stills.append([f"{v.split('_', 1)[1]}（{jp}）", b64(f)])

    def cut(text, old, new):
        assert old in text, old[:40]
        return text.replace(old, new, 1)
    page = re.sub(r'<link[^>]*fonts\.g[^>]*>\n?', '', page)
    page = cut(page, '<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/0.149.0/three.min.js"></script>',
               '<script>' + (VENDOR / 'three.min.js').read_text(encoding='utf-8') + '</script>\n<script>const EMBED=' + json.dumps(embed) + ';</script>')
    page = cut(page, 'async function fetchBytes(url, guess) {',
               "async function fetchBytes(url, guess) {\n  return new Blob([Uint8Array.from(atob(EMBED[url]), c => c.charCodeAt(0))]);")
    page = cut(page, "  {name:'トイレ前',x:2.05,z:6.55,yaw:0},",
               "  {name:'トイレ前',x:2.05,z:6.55,yaw:0},\n  {name:'トイレ1',x:1.30,z:5.55,yaw:-90,pitch:-34},\n  {name:'トイレ2',x:1.30,z:6.85,yaw:-90,pitch:-34},")
    page = cut(page, "{name:'掘りごたつ席',x:9.85,z:4.73,yaw:90,pitch:-22}", "{name:'掘りごたつ席',x:9.55,z:5.75,yaw:90,pitch:-24}")
    page = cut(page, "{name:'半個室',x:10.05,z:7.30,yaw:115}", "{name:'半個室',x:9.75,z:7.15,yaw:128,pitch:-24}")
    gallery = ('<style>#pb{position:fixed;left:12px;top:100px;z-index:5;padding:10px 16px;border-radius:20px;border:1px solid rgba(241,235,225,.3);background:rgba(18,16,14,.8);color:#f1ebe1;font:600 14px sans-serif}'
               '#gal{position:fixed;inset:0;z-index:10;background:#12100e;overflow:auto;padding:56px 12px 24px;-webkit-user-select:auto;user-select:auto}#gal figure{max-width:1000px;margin:0 auto 18px}#gal img{width:100%;border-radius:8px}'
               '#gal figcaption{color:#b9ae9e;font-size:13px}#gx{position:fixed;right:12px;top:10px}</style><button id="pb">静止画を見る</button><div id="gal" hidden><button id="gx" class="x" style="padding:10px 16px">3Dに戻る</button>'
               + ''.join(f'<figure><img loading="lazy" alt="{t}" src="data:image/jpeg;base64,{d}"><figcaption>{t}</figcaption></figure>' for t, d in stills)
               + '<p style="color:#b9ae9e;text-align:center;font-size:12px">完成イメージです。色・質感は実物と異なる場合があります。</p></div>'
               "<script>document.getElementById('pb').onclick=()=>{document.getElementById('gal').hidden=false};document.getElementById('gx').onclick=()=>{document.getElementById('gal').hidden=true}</script>")
    lic = '<!-- three.js r149 / MIT License / Copyright 2010-2023 three.js authors -->\n'
    html = ('<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n'
            + lic + page + gallery + '</html>')
    out = work / name; out.write_text(html, encoding='utf-8')
    print('→', out, f'{out.stat().st_size / 1048576:.1f}MB')


def main():
    if sys.argv[1:] == ['three']:
        return three()
    cmd, job_path = sys.argv[1], Path(sys.argv[2])
    work = KIT / 'out' / '案件D' / '3D'; work.mkdir(parents=True, exist_ok=True)
    bake(job_path, work) if cmd == 'bake' else pack(job_path, work, '3Dと静止画.html')


if __name__ == '__main__':
    main()
