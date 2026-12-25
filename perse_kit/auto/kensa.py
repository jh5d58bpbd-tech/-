"""表と成果物を突き合わせる点検。何も直さず、一覧にする。"""
import json
import re
import subprocess
import sys
import unicodedata
from pathlib import Path

import cv2
import numpy as np

HERE = Path(__file__).resolve().parent
KIT = HERE.parent
sys.path[:0] = [str(HERE), str(KIT / 'lib')]
import kinshi  # noqa: E402
import table  # noqa: E402
import tsuro  # noqa: E402
import zosaku  # noqa: E402
from daynight import LIMITS, measure  # noqa: E402

PATTERNS = {'公開しない案件（洗面）': '洗面所', '会社名らしい語': '株式会社', '有限会社などの語': '有限会社'}


def _seats_wanted(case_dir):
    f = Path(case_dir) / '04_要望メモ.md'
    if f.exists():
        m = re.search(r'席数の希望：\s*(\d+)', unicodedata.normalize('NFKC', f.read_text(encoding='utf-8')))
        if m:
            return int(m.group(1))


def run(S, case, case_dir, out, partial=False):
    ng, L = [], []
    add = L.append
    # 席数：表とモデル
    add('## 席数（表と3Dの椅子・座布団）\n\n| 場所 | 表 | 3D | 判定 |\n|---|---|---|---|')
    want = {}
    for t in case['席']:
        q = S.zone_at(t['x'], t['z'])
        n = q['名前'] if q else '?'
        want[n] = want.get(n, 0) + int(t['席数'])
    for c in case['カウンター']:
        n = c['名前'] or 'カウンター'
        want[n] = want.get(n, 0) + int(c['席数'])
    got = {}
    for n, *_ in S.SEATS:
        got[n] = got.get(n, 0) + 1
    for n in want:
        ok = want[n] == got.get(n, 0)
        add(f"| {n} | {want[n]} | {got.get(n, 0)} | {'一致' if ok else '違う'} |")
        if not ok:
            ng.append(f'席数 {n}：表 {want[n]}／3D {got.get(n, 0)}')
    # 席が壁や他の席と重なっていないか
    seats = S.SEATS
    for i, (n, x, z) in enumerate(seats):
        if not (0.15 < x < S.W - 0.15 and 0.15 < z < S.D - 0.15):
            ng.append(f'席が外壁に食い込みます：{n}（x {x * 1000:.0f}, z {z * 1000:.0f}）')
        if any(np.hypot(x - a, z - b) < 0.34 for _, a, b in seats[i + 1:]):
            ng.append(f'席が重なっています：{n}（x {x * 1000:.0f}, z {z * 1000:.0f}）')
    # 寸法：3Dの部品から測り直す
    add('\n## 寸法（3Dの部品を測って、表と比べる mm）\n\n| 項目 | 表 | 3D | 判定 |\n|---|---|---|---|')
    boxes = [(np.array(p[2]), np.array(p[3]), p) for p in S.PRIMS if p[1] == 'box' and p[0] == 'shell']
    def walls(axis):                                            # 外壁の本体（厚みが外壁厚の部品）だけ
        return [(c, h) for c, h, p in boxes if h[1] > 0.2 and abs(h[axis] - S.T_OUT / 2) < 1e-3]

    def span(axis, size):
        w = walls(axis)
        return min(c[axis] - h[axis] for c, h in w if c[axis] > size) - max(c[axis] + h[axis] for c, h in w if c[axis] < 0)
    rows = [('室内の幅', case['幅'], span(0, S.W)),
            ('室内の奥行', case['奥行'], span(2, S.D)),
            ('天井高', case['天井高'], min(c[1] - h[1] for c, h, p in boxes if h[0] > S.W / 2 and c[1] > 1.5))]
    for name, a, b in rows:
        ok = abs(a - b) < 0.02
        add(f"| {name} | {a * 1000:,.0f} | {b * 1000:,.0f} | {'一致' if ok else '違う'} |")
        if not ok:
            ng.append(f'寸法 {name}：表 {a * 1000:.0f}／3D {b * 1000:.0f}')
    for o in case['開口'] + [o for r in case.get('造作', []) for o in r.get('開口', [])]:
        if o['種類'] != '窓' and o['幅'] < 0.6:
            ng.append(f"{o['壁']}の{o['種類']}の幅 {o['幅'] * 1000:.0f}mm は通りにくい")
    ops = case['開口'] + [o for r in case.get('造作', []) for o in r.get('開口', [])]
    add(f"\n開口 {len(ops)}か所（入口 {sum(o['種類'] == '入口' for o in ops)}、窓 {sum(o['種類'] == '窓' for o in ops)}）は表から作成。位置の確認は平面図で行う。")
    # 通れる幅と高さ
    add('\n## 通れる幅（入口からその場所まで、いちばん狭い所。椅子は置いた位置のまま。mm）\n\n| 場所 | 幅 | 目安 |\n|---|---|---|')
    for name, w in tsuro.widths(S).items():
        kind = next(z['種類'] for z in case['区画'] if z['名前'] == name)
        if kind in ('厨房', '倉庫', '水まわり'):
            continue
        bad = w < 0.6
        add(f"| {name} | {f'{w * 1000:,.0f}' if w else '200未満'} | {'狭い（600未満）' if bad else '600以上'} |")
        if bad:
            ng.append(f"通れる幅が狭い：{name}まで {f'{w * 1000:,.0f}mm' if w else '200mm未満'}（椅子を引くとさらに狭くなる。表と現場を確認）")
    add('\n## 高さと造作\n')
    for c in case['カウンター']:
        ok = 0.7 <= c['高さ'] <= 1.15
        add(f"- {c['名前'] or 'カウンター'}の高さ {c['高さ'] * 1000:,.0f}：{'700〜1,150の範囲' if ok else '範囲の外'}")
        if not ok:
            ng.append(f"カウンターの高さ {c['高さ'] * 1000:,.0f}mm は一般的な範囲（700〜1,150）の外")
    for r in case['造作']:
        add(f"- {zosaku.note(r)}")
        if r['種類'] in ('梁', '下がり天井') and case['天井高'] - r['下がり'] < 2.1:
            ng.append(f"{r['種類']}の下が {(case['天井高'] - r['下がり']) * 1000:,.0f}mm（2,100未満）")
    for n, x, z in S.SEATS:
        for r in case['造作']:
            if r['種類'] in ('斜め壁', '曲面壁', '柱型', '欠き'):
                poly = np.array(zosaku.outline(r), np.float32)
                if cv2.pointPolygonTest(poly, (float(x), float(z)), True) > -0.18:
                    ng.append(f"席が{r['種類']}に食い込みます：{n}（x {x * 1000:.0f}, z {z * 1000:.0f}）")
    add('\n## 入口の位置（図面と目で照合する）\n')
    for o in case['開口']:
        if o['種類'] == '入口':
            x1, z1, x2, z2 = case['壁の線'][o['壁']]
            add(f"- {o['壁']}の壁、{'西' if z1 == z2 else '北'}の端から {o['始点'] * 1000:,.0f}、幅 {o['幅'] * 1000:,.0f}")
    want_seats = _seats_wanted(case_dir)
    total = len(S.SEATS)
    add(f"\n## 席数の希望との照合\n\n- 要望メモ：{want_seats if want_seats is not None else '数字の記入なし'}　図の席数：{total}")
    if want_seats is not None and want_seats != total:
        ng.append(f'席数が要望と違います：要望 {want_seats}／図 {total}')
    # 3Dで行けるか
    walk = out / '3D' / '歩行.json'
    add('\n## 移動3D\n')
    if walk.exists():
        u = json.loads(walk.read_text(encoding='utf-8'))['行けない区画']
        staff = {z['名前'] for z in case['区画'] if z['種類'] in ('厨房', '倉庫')}
        add(f"- 入口から歩いて行けない区画：{'、'.join(u) or 'なし'}")
        ng += [f'3Dで行けない：{n}' + ('（従業員の通り道が狭くないか、表を確認）' if n in staff else '') for n in u]
    else:
        add('- 作らない依頼（面の指定あり）' if partial else '- 未作成')
        if not partial:
            ng.append('移動3Dがありません')
    # 禁止語
    ws = kinshi.words(case_dir)
    files = [p for p in out.rglob('*') if p.is_file() and not {'_work', 'bake', 'srv', '試し'} & set(p.relative_to(out).parts) and p.name != '点検結果.md' and p.suffix != '.py']
    drawn = json.dumps({k: case[k] for k in ('基本', '区画', 'カウンター', '席', '仕上げ', '壁')}, ensure_ascii=False, default=str)
    public = [p for p in files if '提案_公開用' in p.parts]
    n, hits = kinshi.scan(files, ws, [('表の文字（図面に描かれる元）', drawn)])
    _, hits_pub = kinshi.scan(public, ws)
    add(f"\n## 禁止語（お客様名・店名・会社名・住所）\n\n- 一覧 {len(ws)} 語。{n} 件（文字・ファイル名・PDFの文字・画像の付属情報）を検査")
    add(f"- お客様用を含む全体で見つかった所：{len(hits)}件")
    L.extend(f'  - {h}' for h in hits)
    add(f"- 公開用（提案_公開用）で見つかった所：{len(hits_pub)}件")
    add('- 画像に写り込んだ文字（看板、写真の中の表札など）は自動では読めないので、目で確認する')
    ng += [f'公開用に禁止語：{h}' for h in hits_pub]
    if not ws:
        ng.append('禁止語の一覧が空なので、名前の漏れは確認できていない')
    ng += [f'{kinshi.mask(h, ws)}' for h in hits]
    for label, w in PATTERNS.items():
        _, h = kinshi.scan(public, [w])
        ng += [f'公開用に{label}：{x.split("：")[0]}' for x in h]
    # 画像
    add('\n## 静止画\n\n| 画像 | 大きさ | 白飛び% | 黒つぶれ% | 中央の明るさ | 判定 |\n|---|---|---|---|---|---|')
    shots = sorted((out / '昼夜').glob('*.jpg'))
    if not shots:
        ng.append('静止画がありません')
    for p in shots:
        a = cv2.imread(str(p))
        m = measure(a[..., ::-1].astype(np.float32) / 255)
        bad = [k for k, c in (('小さい', a.shape[1] < 1440), ('明るすぎ', m['白飛び%'] > LIMITS['白飛び%'] * 2.5), ('暗すぎ', m['黒つぶれ%'] > LIMITS['黒つぶれ%'] or m['中央の明るさ'] < 0.08)) if c]
        ng += [f"{p.name}：{'・'.join(bad)}"] if bad else []
        add(f"| {p.name} | {a.shape[1]}×{a.shape[0]} | {m['白飛び%']} | {m['黒つぶれ%']} | {m['中央の明るさ']} | {'・'.join(bad) or '目安内'} |")
    # HTML
    add('\n## HTML（ネットを切ったスマホ幅で開く）\n')
    pages = [str(p) for p in sorted(out.rglob('*.html'))]
    if pages:
        r = subprocess.run(['node', str(KIT / 'lib' / 'web.js'), 'check', *pages], capture_output=True, text=True, check=True)
        for x in json.loads(r.stdout):
            name = Path(x['file']).relative_to(out)
            bad = [t for t, c in (('エラー', x['errors']), ('ネット接続', x['net']), ('横はみ出し', x['wide']), ('画像切れ', x['broken']), ('リンク切れ', x['anchor']), ('文字切れ', x['clipped'])) if c]
            wait = f"（3Dの表示まで {x['ready']:.1f}秒・作業機）" if x['ready'] else ''
            add(f"- {name}：{'・'.join(bad) or '問題なし'}{wait}　{Path(x['file']).stat().st_size / 1048576:.1f}MB")
            ng += [f'{name}：{t}' for t in bad]
    add('\n## 未確認\n\n- 実機のスマホでの動き\n- 本物の現場写真・現地の実測との照合\n- 法令（内装制限・保健所・消防）')
    head = ['# 点検結果', '', '## 要確認のまとめ', ''] + ([f'- {x}' for x in ng] or ['- なし']) + ['', '自動では何も直していません。', '']
    (out / '点検結果.md').write_text('\n'.join(head + L) + '\n', encoding='utf-8')
    print('\n'.join(head))
    return ng
