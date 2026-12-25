"""歩ける3D（単体HTML）。perse_handoff の焼き込みと画面を使い、部屋に固有の値は実行時に表から差し替える。

    python3 walk.py <案件フォルダ> <出力フォルダ> [--draft] [--pack]
"""
import base64
import html as H_
import json
import math
import os
import re
import subprocess
import sys
from collections import deque
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
KIT = HERE.parent
sys.path[:0] = [str(HERE), str(KIT / 'lib')]
import table  # noqa: E402
from paths import perse_home  # noqa: E402


def cut(text, old, new, count=1):
    """元のプログラムの決まった場所を差し替える。見つからなければ止める（元が変わったと分かるように）。"""
    if old not in text:
        raise SystemExit(f'perse_handoff 側が変わっていて差し替えられません：{old[:60]}')
    return text.replace(old, new, count)


def cut_re(text, pattern, new):
    out, n = re.subn(pattern, lambda m: new, text, count=1, flags=re.S | re.M)
    if not n:
        raise SystemExit(f'perse_handoff 側が変わっていて差し替えられません：{pattern[:60]}')
    return out


# 明るすぎる所だけをなだらかに抑える（照明器具や天板の白飛び対策）
KNEE = """
def _soft(x, t=0.55, k=0.55):
    L = x.max(-1, keepdims=True)
    over = np.maximum(L - t, 0)
    return x * np.where(L > t, (t + over / (1 + over / k)) / np.maximum(L, 1e-6), 1.0)
"""


def bake(case, case_dir, work, draft):
    bk, srv = work / 'bake', work / 'srv'; bk.mkdir(parents=True, exist_ok=True)
    (bk / 'mesh.npz').unlink(missing_ok=True)
    bl = perse_home() / 'blender'
    W, D, CH = case['幅'], case['奥行'], case['天井高']
    size, spp = (1024, 4) if draft else (2048, 24)
    src = (bl / 'dshop_bake.py').read_text(encoding='utf-8')
    src = cut(src, 'w[(kx < -0.01) | (kx > 12.53) | (kz < -0.01) | (kz > 9.22) | (ky > 2.62) | (ky < -0.01)] = 0.04',
              f'w[(kx < -0.01) | (kx > {W + 0.01}) | (kz < -0.01) | (kz > {D + 0.015}) | (ky > {CH + 0.02}) | (ky < -0.01)] = 0.04')
    src = cut(src, '& (ky > 2.55)', f'& (ky > {CH - 0.05})')
    src = cut(src, 't0 = time.time()\n', 'import zosaku; zosaku.install(K)\nt0 = time.time()\n')
    src = cut(src, '    def pack(dens):', '    lead = zosaku.group(cen, loc2, dims, ls, lt, lv, co)\n\n    def pack(dens):')
    src = cut(src, '''        inner = wh[i] - 2 * pad
''', '''        a, i = i, lead[i]
        inner = wh[i] - 2 * pad
''')
    src = cut(src, "sc = K.build('p02_通路', 64, 32, SPP)", 'sc = K.build(next(v for v in K.kyuke.VIEWS if not v.startswith("00_")), 64, 32, SPP)')
    tmp = work / 'bake_tmp.py'; tmp.write_text(src, encoding='utf-8')
    for mode in ('night', 'day'):
        env = dict(os.environ, SCENE='gen_scene', ANKEN_TABLE=str(case_dir / '表.xlsx'), ANKEN_MODE=mode, TOUR_MODE=mode, ANKEN_WALK='1',
                   PYTHONPATH=os.pathsep.join([str(HERE), str(KIT / 'lib'), str(bl)]))
        with open(work / f'{mode}.log', 'w') as log:
            r = subprocess.run([sys.executable, str(tmp), str(size), str(spp), str(bk)], cwd=bl, env=env, stdout=log, stderr=subprocess.STDOUT)
        if r.returncode:
            raise SystemExit(f'3Dの焼き込み（{mode}）に失敗：\n' + '\n'.join((work / f'{mode}.log').read_text().splitlines()[-10:]))
        pages = int(np.load(bk / 'mesh.npz')['loop_page'].max()) + 1
        if pages > 2:
            raise SystemExit(f'3Dの面が多すぎて画像{pages}枚分になりました（上限2枚）。部屋を分けるか、家具を減らしてください。')
        print('焼き付け完了', mode, flush=True)

    def expo(mode, target):
        v = np.concatenate([np.load(f).astype(np.float32).reshape(-1, 3) for f in sorted(bk.glob(f'{mode}_[0-9].npy'))])
        g = v @ np.array([0.2126, 0.7152, 0.0722], np.float32)
        return round(float(target / np.median(g[g > 1e-6])), 2)
    ex = {'night': expo('night', 0.07), 'day': expo('day', 0.115)}

    src = (bl / 'rt_export.py').read_text(encoding='utf-8')
    src = cut_re(src, r'^EXPO = .*?$', f'EXPO = {ex!r}\n{KNEE}')
    src = cut(src, 'o = aces(img * np.array((0.97, 1.0, 1.05), np.float32) * EXPO[mode])',
              'o = aces(_soft(img * np.array((0.97, 1.0, 1.05), np.float32) * EXPO[mode]))')
    src = cut(src, 'NX, NZ = int(np.ceil(12.6 / G)), int(np.ceil(9.3 / G))', f'NX, NZ = int(np.ceil({W + 0.08} / G)), int(np.ceil({D + 0.08} / G))')
    src = cut_re(src, r'^blk \|= \(\(xx < 1\.5\).*?$', f'blk |= (xx > {W}) | (zz > {D})')
    src = cut(src, 'r = int(round(0.20 / G))', 'r = int(round(0.17 / G))')
    tmp = work / 'rt_tmp.py'; tmp.write_text(src, encoding='utf-8')
    code = (f"import sys,runpy; sys.path.insert(0,{str(perse_home() / 'render')!r}); sys.argv=['x',{str(bk)!r},{str(srv)!r}];"
            f"runpy.run_path({str(tmp)!r}, run_name='__main__')")
    subprocess.run([sys.executable, '-c', code], check=True)


def reach(case, work):
    """入口から歩いて行ける範囲を格子で調べ、区画ごとの立ち位置を返す。-> (出発点, {区画: (x,z) or None})"""
    m = json.loads((work / 'srv' / 'model.json').read_text())['grid']
    g = np.frombuffer(base64.b64decode(m['data']), np.uint8).reshape(m['nz'], m['nx']); s = m['g']
    free, hgt = g < 128, (g & 127) / 100
    ent = next(o for o in case['開口'] if o['種類'] == '入口')
    x1, z1, x2, z2 = case['壁の線'][ent['壁']]
    a = (x1 if z1 == z2 else z1) + ent['始点'] + ent['幅'] / 2
    ex, ez = (a, z1) if z1 == z2 else (x1, a)
    ks, is_ = np.nonzero(free)
    if not len(ks):
        raise SystemExit('歩ける場所がありません')
    n = np.argmin(((is_ + 0.5) * s - ex) ** 2 + ((ks + 0.5) * s - ez) ** 2)
    start = (int(ks[n]), int(is_[n]))
    seen = np.zeros_like(free); seen[start] = True; q = deque([start])
    while q:
        k, i = q.popleft()
        for dk, di in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            a_, b = k + dk, i + di
            if 0 <= a_ < m['nz'] and 0 <= b < m['nx'] and free[a_, b] and not seen[a_, b] and abs(hgt[a_, b] - hgt[k, i]) <= 0.46:
                seen[a_, b] = True; q.append((a_, b))
    spots = {}
    ks, is_ = np.nonzero(seen)
    xs, zs = (is_ + 0.5) * s, (ks + 0.5) * s
    for z in case['区画']:
        inside = (xs > z['x'] + 0.05) & (xs < z['x'] + z['幅'] - 0.05) & (zs > z['z'] + 0.05) & (zs < z['z'] + z['奥行'] - 0.05)
        if not inside.any():
            spots[z['名前']] = None; continue
        px, pz = xs[inside], zs[inside]
        cx, cz = z['x'] + z['幅'] / 2, z['z'] + z['奥行'] / 2
        # 中心を見渡せるように、中心から少し離れた（1m前後）歩ける点を選ぶ
        d = np.hypot(px - cx, pz - cz)
        j = int(np.argmin(np.abs(d - min(1.1, min(z['幅'], z['奥行']) * 0.4))))
        spots[z['名前']] = (round(float(px[j]), 2), round(float(pz[j]), 2))
    return (round(float((start[1] + 0.5) * s), 2), round(float((start[0] + 0.5) * s), 2)), spots


def yaw_to(a, b):
    return round(math.degrees(math.atan2(b[0] - a[0], -(b[1] - a[1]))))


def pack(case, work, stills, title):
    page = (perse_home() / 'tour' / 'dshop_rt' / 'index.html').read_text(encoding='utf-8')
    srv = work / 'srv'
    b64 = lambda p: base64.b64encode(Path(p).read_bytes()).decode()
    embed = {f.name: b64(f) for f in [srv / 'model.json', *sorted(srv.glob('*.jpg'))]}
    n_pages = len(json.loads((srv / 'model.json').read_text())['pages'])
    missing = [f'{m}_{p}.jpg' for m in ('day', 'night') for p in range(n_pages) if f'{m}_{p}.jpg' not in embed]
    if missing:
        raise SystemExit('3Dの画像が足りません：' + '、'.join(missing))
    start, spots = reach(case, work)
    zs, W, D = case['区画'], case['幅'], case['奥行']
    rooms = [{'name': '入口', 'x': start[0], 'z': start[1], 'yaw': yaw_to(start, (W / 2, D / 2))}]
    staff = ('厨房', '倉庫')
    for z in sorted(zs, key=lambda z: z['種類'] in staff):            # 客が入る所を先に並べる
        p = spots[z['名前']]
        if p and z['種類'] != '通路':
            look = (z['x'] + z['幅'] / 2, z['z'] + z['奥行'] / 2)
            if z['種類'] == 'トイレ':                                  # 便器があればそちらを向く
                look = next(((f['x'], f['z']) for f in case['設備'] if f['種類'] == '便器' and z['x'] <= f['x'] <= z['x'] + z['幅'] and z['z'] <= f['z'] <= z['z'] + z['奥行']), look)
            rooms.append({'name': z['名前'], 'x': p[0], 'z': p[1], 'yaw': yaw_to(p, look),
                          'pitch': -30 if z['種類'] == 'トイレ' else -16})
    zones = [[z['x'], z['z'], z['x'] + z['幅'], z['z'] + z['奥行'], z['名前']] for z in zs] + [[-1, -1, W + 1, D + 1, '通路']]
    plan_r = [[z['x'], z['z'], z['x'] + z['幅'], z['z'] + z['奥行'], '' if z['種類'] == '通路' else z['名前'][:5]] for z in zs]
    j = lambda o: json.dumps(o, ensure_ascii=False)
    page = re.sub(r'<link[^>]*fonts\.g[^>]*>\n?', '', page)
    page = re.sub(r'<meta name="claude:search"[^>]*>\n?', '', page)
    page = page.replace('和食店 3Dウォーク', H_.escape(title))
    page = cut_re(page, r'const ROOMS = \[.*?\n\];', f'const ROOMS = {j(rooms)};')
    page = cut_re(page, r'const ZONES = \[.*?\];\n(?=const R = )', f'const ZONES = {j(zones)};\n')
    page = cut_re(page, r'const R = \[.*?\]\];', f'const R = {j(plan_r)};')
    page = cut(page, 'M1.5 0.75H7.03V0H12.52V9.2H0V4.78H1.5Z', f'M0 0H{W}V{D}H0Z')
    page = cut(page, 'viewBox="-0.4 -0.4 13.3 10.0"', f'viewBox="-0.4 -0.4 {W + 0.8:.2f} {D + 0.8:.2f}"')
    page = cut(page, 'const P = {x:9.05, z:8.25, yaw:-35,', f"const P = {{x:{start[0]}, z:{start[1]}, yaw:{rooms[0]['yaw']},")
    page = cut(page, 'let tYaw = P.yaw', 'let tYaw = P.yaw')
    page = cut(page, "'dshop-rt-mode'", "'anken-mode'", 2)
    page = cut(page, '<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/0.149.0/three.min.js"></script>',
               '<script>' + (KIT / 'vendor' / 'three.min.js').read_text(encoding='utf-8') + '</script>\n<script>const EMBED=' + json.dumps(embed) + ';</script>')
    page = cut(page, 'async function fetchBytes(url, guess) {',
               "async function fetchBytes(url, guess) {\n  return new Blob([Uint8Array.from(atob(EMBED[url]), c => c.charCodeAt(0))]);")
    figs = ''.join(f'<figure><img loading="lazy" alt="{H_.escape(t)}" src="data:image/jpeg;base64,{b64(p)}"><figcaption>{H_.escape(t)}</figcaption></figure>' for t, p in stills)
    gallery = ('<style>#pb{position:fixed;left:12px;top:100px;z-index:5;padding:10px 16px;border-radius:20px;border:1px solid rgba(241,235,225,.3);background:rgba(18,16,14,.8);color:#f1ebe1;font:600 14px sans-serif}'
               '#gal{position:fixed;inset:0;z-index:10;background:#12100e;color:#f1ebe1;overflow:auto;padding:56px 12px 24px}#gal figure{max-width:1000px;margin:0 auto 18px}#gal img{width:100%;border-radius:8px}'
               '#gal figcaption{color:#b9ae9e;font-size:13px}#gx{position:fixed;right:12px;top:10px;padding:10px 16px}</style><button id="pb">静止画を見る</button><div id="gal" hidden><button id="gx">3Dに戻る</button>'
               + figs + '<p style="color:#b9ae9e;text-align:center;font-size:12px">完成イメージです。3Dは広さと配置の確認用で、質感は静止画より簡略です。</p><p style="text-align:center"><button id="mt">この端末で動きを測る（10秒）</button></p><p id="mr" style="text-align:center;user-select:text;-webkit-user-select:text"></p></div>'
               "<script>document.getElementById('pb').onclick=()=>{document.getElementById('gal').hidden=false};document.getElementById('gx').onclick=()=>{document.getElementById('gal').hidden=true}</script>"
               # 実機で開いた時の読み込み秒と、10秒間歩いた時の1秒あたりのコマ数。どこにも送らない
               "<script>(()=>{const L=document.getElementById('load'),t0=performance.now();let ls=0;const w=setInterval(()=>{if(L.hidden){ls=performance.now()/1000;clearInterval(w)}},50);"
               "document.getElementById('mt').onclick=()=>{const g=document.getElementById('gal'),r=document.getElementById('mr');g.hidden=true;const ts=[];let a=performance.now();"
               "const f=n=>{ts.push(n);window.ankenTurn&&window.ankenTurn();if(n-a<10000)requestAnimationFrame(f);else{const d=ts.slice(1).map((v,i)=>v-ts[i]).sort((x,y)=>x-y),avg=1000*d.length/d.reduce((x,y)=>x+y,0),low=1000/d[Math.floor(d.length*.95)];"
               "r.textContent='読み込み '+ls.toFixed(1)+'秒／動き 平均 '+avg.toFixed(0)+'コマ・遅い時 '+low.toFixed(0)+'コマ（1秒あたり）／画面 '+innerWidth+'×'+innerHeight+'／細かさ '+(window.ankenLight||'標準')+'／'+(avg>=24?'問題なく歩けます':avg>=12?'少しカクつきます':'重いです');g.hidden=false;r.scrollIntoView()}};requestAnimationFrame(f)}})()</script>")
    # 重い端末では自動で粗くする：描く間隔が長い状態が続いたら、画面の細かさを一段ずつ下げる（下限 0.75）
    page = cut(page, 'renderer.render(scene, cam);', 'renderer.render(scene, cam);\n  lighten(now);')
    page = cut(page, 'function size() {', """window.ankenTurn = () => { P.yaw += 0.6; tYaw = P.yaw; };
let ltT = 0, ltN = 0, ltSum = 0;
function lighten(now) {
  if (ltT) { const d = now - ltT; if (d < 500) { ltSum += d; ltN++; } }
  ltT = now;
  if (ltN < 40) return;
  const r = renderer.getPixelRatio();
  if (ltSum / ltN > 45 && r > 0.75) { renderer.setPixelRatio(Math.max(0.75, r - 0.25)); renderer.setSize(innerWidth, innerHeight); window.ankenLight = renderer.getPixelRatio(); }
  ltN = 0; ltSum = 0;
}
function size() {""")
    doc = ('<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n'
           '<!-- three.js r149 / MIT License / Copyright 2010-2023 three.js authors -->\n' + page + gallery + '</html>')
    out = work / '3Dと静止画.html'; out.write_text(doc, encoding='utf-8')
    unreachable = [n for n, p in spots.items() if p is None]
    (work / '歩行.json').write_text(json.dumps({'行けない区画': unreachable, '部屋': rooms}, ensure_ascii=False, indent=1), encoding='utf-8')
    print(f'→ {out} {out.stat().st_size / 1048576:.1f}MB　行けない区画：{unreachable or "なし"}')
    return unreachable


def run(case_dir, outdir, draft=False, pack_only=False, stills=()):
    case_dir = Path(case_dir).resolve()
    case, errs = table.read(case_dir / '表.xlsx')
    if errs:
        raise SystemExit('\n'.join(errs))
    work = Path(outdir).resolve(); work.mkdir(parents=True, exist_ok=True)
    if not pack_only:
        bake(case, case_dir, work, draft)
    return pack(case, work, stills, str(case['基本']['題名']).split(' ')[0] + ' 3Dウォーク')


if __name__ == '__main__':
    run(sys.argv[1], sys.argv[2], '--draft' in sys.argv, '--pack' in sys.argv)
