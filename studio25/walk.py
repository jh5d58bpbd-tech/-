#!/usr/bin/env python3
"""歩ける3D：照明を焼き込み、静止画・平面図・提案メモと一緒に1つの HTML にする。
    python3 walk.py bake   ／   python3 walk.py pack
"""
import base64, json, os, re, runpy, subprocess, sys
from pathlib import Path
import numpy as np

KIT = Path(__file__).resolve().parent
PK = KIT.parent / 'perse_kit'
sys.path[:0] = [str(KIT), str(PK / 'lib')]
from paths import perse_home  # noqa: E402
W = KIT / 'out' / '3d'; BK, SRV = W / 'bake', W / 'srv'


def bake_one():
    import engine as E
    E.S.VIEWS['p02_通路'] = E.S.VIEWS['1_玄関から窓へ']          # 焼き込み側が使う画角名
    bl = perse_home() / 'blender'
    os.chdir(bl); sys.argv = ['x', os.environ.get('SIZE', '2048'), os.environ.get('SPP', '32'), str(BK)]
    runpy.run_path(str(bl / 'dshop_bake.py'), run_name='__main__')


def dim_view_at_night(src_dir, dst_dir):
    """夜は窓の外の幕だけ暗くする（焼き直さずにテクスチャ上で）。"""
    import shutil, cv2
    dst_dir.mkdir(exist_ok=True)
    d = np.load(src_dir / 'mesh.npz'); pos, uv, lpage, tri = d['pos'], d['loop_uv'], d['loop_page'], d['tri']
    shutil.copy(src_dir / 'mesh.npz', dst_dir / 'mesh.npz')
    for f in src_dir.glob('*_[0-9].npy'):
        a = np.load(f); mode, page = f.stem.split('_')
        if mode == 'night':
            sel = tri[(lpage[tri[:, 0]] == int(page)) & np.all(np.abs(pos[tri][..., 2] - 9.17) < 0.006, axis=1)]
            m = np.zeros(a.shape[:2], np.uint8)
            for t in sel:
                cv2.fillPoly(m, [(uv[t] * a.shape[0]).astype(np.int32)], 1)      # UV の上下は焼き込みの配列と同じ向き
            if len(sel):
                m2 = m[::-1] if a[m[::-1] > 0].mean() > a[m > 0].mean() else m   # 明るい方＝幕
                a[cv2.dilate(m2.copy(), np.ones((5, 5), np.uint8)) > 0] *= 0.3
        np.save(dst_dir / f.name, a)
    return dst_dir


def export():
    med = {}
    for mode in ('day', 'night'):
        v = np.concatenate([np.load(f).reshape(-1, 3) for f in sorted(BK.glob(f'{mode}_[0-9].npy'))]).sum(1)
        med[mode] = float(np.median(v[v > 1e-5]))
    expo = {'day': round(float(os.environ.get('DAY', 1.05)) / med['day'], 3), 'night': round(float(os.environ.get('NIGHT', 0.62)) / med['night'], 3)}
    bl = perse_home() / 'blender'
    src = (bl / 'rt_export.py').read_text(encoding='utf-8')
    src = re.sub(r'^EXPO = .*$', f'EXPO = {expo}', src, count=1, flags=re.M)
    src = src.replace('con, sat = 0.16, 1.05', 'con, sat = 0.16, 0.90').replace('(0.97, 1.0, 1.05)', '(0.95, 1.0, 1.10)')
    tmp = W / 'rt_export_tmp.py'; tmp.write_text(src, encoding='utf-8')
    code = f"import sys,runpy; sys.path.insert(0,{str(perse_home() / 'render')!r}); sys.argv=['x',{str(BK)!r},{str(SRV)!r}]; runpy.run_path({str(tmp)!r}, run_name='__main__')"
    dim_view_at_night(BK, W / 'adj')
    code = code.replace(repr(str(BK)), repr(str(W / 'adj')))
    subprocess.run([sys.executable, '-c', code], check=True)
    print('露出', expo)


def b64(p):
    return base64.b64encode(Path(p).read_bytes()).decode()


def pack():
    page = (perse_home() / 'tour' / 'dshop_rt' / 'index.html').read_text(encoding='utf-8')

    def cut(a, b):
        nonlocal page
        assert a in page, a[:50]
        page = page.replace(a, b, 1)

    def block(name, body):
        nonlocal page
        page, n = re.subn(rf'const {name} = \[.*?\];\n', lambda m: body, page, count=1, flags=re.S)
        assert n == 1, name
    page = re.sub(r'<link[^>]*fonts\.g[^>]*>\n?', '', page)
    page = re.sub(r'<meta name="claude:search"[^>]*>\n?', '', page)
    page = page.replace('和食店 3Dウォーク', '25㎡ワンルーム 3D').replace('dshop-rt-mode', 'studio25-mode')
    block('ROOMS', "const ROOMS = [{name:'玄関',x:4.45,z:1.75,yaw:180},{name:'キッチン',x:4.25,z:3.3,yaw:135},{name:'くつろぎ',x:3.75,z:4.75,yaw:165},{name:'窓辺',x:4.0,z:7.15,yaw:-20},{name:'バルコニー',x:3.9,z:8.2,yaw:-10}];\n")
    block('ZONES', "const ZONES = [[2,7.65,5.8,8.8,'バルコニー'],[3.7,1,5.8,2,'玄関'],[3.7,2,5.8,4.5,'キッチン'],[2,3,3.7,4.6,'デスク'],[2,4.6,5.8,6.9,'くつろぎ'],[0,0,13,10,'窓辺']];\n")
    block('R', "const R = [[2,1,3.66,2.95,'浴室'],[5.22,2.15,5.8,3.95,''],[2.05,4.85,3.34,6.95,'ベッド'],[4.06,5.47,4.7,6.43,''],[5.46,4.95,5.8,6.6,''],[2.2,7.75,5.6,8.78,'']];\n")
    cut('viewBox="-0.4 -0.4 13.3 10.0"', 'viewBox="1.7 0.7 4.4 8.4"')
    cut('`<path class="rm" d="M1.5 0.75H7.03V0H12.52V9.2H0V4.78H1.5Z"/>`', '`<rect class="rm" x="2" y="1" width="3.8" height="6.6"/>`')
    cut('const P = {x:9.05, z:8.25, yaw:-35,', 'const P = {x:4.45, z:2.3, yaw:180,')
    cut('let tYaw = P.yaw', 'let tYaw = P.yaw')
    cut('<div id="room">入口</div>', '<div id="room">玄関</div>')
    page = page.replace('#map{right', '#map{max-width:120px;right').replace("let mode = 'night';", "let mode = 'day';")
    page = page.replace('id="m-day" aria-pressed="false"', 'id="m-day" aria-pressed="true"').replace('id="m-night" aria-pressed="true"', 'id="m-night" aria-pressed="false"')
    embed = {f.name: b64(f) for f in [SRV / 'model.json', *sorted(SRV.glob('*.jpg'))]}
    three = (PK / 'vendor' / 'three.min.js').read_text(encoding='utf-8')
    cut('<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/0.149.0/three.min.js"></script>',
        '<script>' + three + '</script>\n<script>const EMBED=' + json.dumps(embed) + ';</script>')
    cut('async function fetchBytes(url, guess) {', "async function fetchBytes(url, guess) {\n  return new Blob([Uint8Array.from(atob(EMBED[url]), c => c.charCodeAt(0))]);")
    fig = lambda f, t: f'<figure><img loading="lazy" alt="{t}" src="data:image/jpeg;base64,{b64(f)}"><figcaption>{t}</figcaption></figure>'
    stills = ''.join(fig(KIT / 'out' / 'stills' / f'{v}_{m}.jpg', f"{v.split('_', 1)[1]}（{m}）")
                     for v in ('1_玄関から窓へ', '2_窓辺とベッド', '3_棚と緑', '4_窓辺から室内') for m in '昼夜')
    memo = (KIT / 'memo.html').read_text(encoding='utf-8')
    gal = ('<style>#pb{position:fixed;left:12px;top:92px;z-index:5;padding:10px 16px;border-radius:20px;border:1px solid rgba(241,235,225,.3);background:rgba(18,16,14,.8);color:#f1ebe1;font:600 14px sans-serif}'
           '#gal{position:fixed;inset:0;z-index:10;background:#1a1714;overflow:auto;padding:60px 12px 24px;-webkit-user-select:auto;user-select:auto}#gal>*{max-width:1000px;margin:0 auto 18px}#gal img{width:100%;border-radius:8px}'
           '#gal figcaption,#gal small{color:#b9ae9e;font-size:13px}#gal h2{font:600 18px/1.4 "Hiragino Mincho ProN",serif;border-bottom:1px solid #4a4138;margin-top:28px}#gx{position:fixed;right:12px;top:10px;padding:10px 16px}</style>'
           '<button id="pb">写真と提案を見る</button><div id="gal" hidden><button id="gx">3Dに戻る</button>' + stills + memo + fig(KIT / 'out' / '平面図.png', '平面図（仮プラン）') + '</div>'
           "<script>pb.onclick=()=>{gal.hidden=false};gx.onclick=()=>{gal.hidden=true}</script>")
    lic = '<!-- three.js r149 / MIT License / Copyright 2010-2023 three.js authors. 写真素材: Poly Haven (CC0) -->\n'
    out = KIT / 'out' / '25㎡ワンルーム_3D.html'
    out.write_text('<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n' + lic + page + gal + '</html>', encoding='utf-8')
    print('→', out, f'{out.stat().st_size / 1048576:.1f}MB')


if __name__ == '__main__':
    cmd = sys.argv[1]
    if cmd == 'bake':
        BK.mkdir(parents=True, exist_ok=True)
        for mode in ('day', 'night'):
            subprocess.run([sys.executable, __file__, 'bake_one'], env=dict(os.environ, TOUR_MODE=mode), check=True,
                           stdout=open(W / f'{mode}.log', 'w'), stderr=subprocess.STDOUT)
            print('焼き込み完了', mode, flush=True)
    elif cmd == 'bake_one':
        bake_one()
    elif cmd == 'export':
        export()
    else:
        pack()
