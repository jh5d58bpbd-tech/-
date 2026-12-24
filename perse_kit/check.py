#!/usr/bin/env python3
"""品質チェック：席数・寸法・店名漏れ・暗すぎ／明るすぎ・スマホでの重さ。何も直さず、一覧にするだけ.

    python3 check.py jobs/案件D_点検.json          → out/案件D/点検結果.md（要確認があれば終了コード 1）
禁止語.txt（1行1語）にお客様名・店名・会社名を書くと、成果物の中を探す。このファイルは配らない。
"""
import base64
import json
import re
import subprocess
import sys
import zipfile
from pathlib import Path

import cv2
import numpy as np

KIT = Path(__file__).resolve().parent
sys.path.insert(0, str(KIT / 'lib'))
from daynight import LIMITS, measure  # noqa: E402
from paths import perse_home  # noqa: E402

PATTERNS = {'公開しない案件': r'洗面所', '会社名らしい語': r'株式会社|有限会社|合同会社|㈱|㈲', '電話番号': r'0\d{1,4}-\d{1,4}-\d{3,4}', 'メール': r'[\w.+-]+@[\w-]+\.[\w.]+',
            '住所らしい語': r'〒\d{3}-?\d{4}|広島市[^\s、。]{1,8}区[^\s、。]*\d'}
BUDGET = {'HTML_MB': 25, 'テクスチャ辺px': 2048, '三角形': 300000}


def texts(path):
    """画面に出る文字だけを取り出す（埋め込み画像と取り込んだ部品は除く）。"""
    if path.suffix == '.xlsx':
        with zipfile.ZipFile(path) as z:
            return ' '.join(z.read(n).decode('utf-8', 'ignore') for n in z.namelist() if n.endswith('.xml'))
    t = path.read_text(encoding='utf-8', errors='ignore')
    t = re.sub(r'data:[^"\')]+', '', t)
    t = re.sub(r'<script>!function.*?</script>', '', t, flags=re.S)
    t = re.sub(r'<!-- three\.js.*?-->|/\*\*.*?\*/', '', t, flags=re.S)
    return re.sub(r'const EMBED=\{.*?\};', '', t, flags=re.S)


def main():
    job = json.loads(Path(sys.argv[1]).read_text(encoding='utf-8'))
    out = KIT / 'out' / job['名前']
    sys.path.insert(0, str(perse_home() / 'render'))
    from model import load
    scene, dshop = load(job['シーン'])
    lines, ng = ['# 点検結果', '', f"正とした図面：{job['図面']}", ''], []

    lines += ['## 席数', '', '| 場所 | 図面 | モデル | 判定 |', '|---|---|---|---|']
    for s in job['席']:
        g, kind, half = s['数え方']
        n = sum(1 for p in scene.PRIMS if p[0] == g and p[1] == kind and np.allclose(p[3], half, atol=1e-3))
        verdict = '図面に席の描き込みなし' if s['図面'] is None else ('一致' if n == s['図面'] else '違う')
        if verdict != '一致':
            ng.append(f"席数 {s['場所']}：図面 {s['図面']}／モデル {n}（{verdict}）")
        lines.append(f"| {s['場所']} | {'-' if s['図面'] is None else s['図面']} | {n} | {verdict} |")

    ev = lambda e: eval(e, {'__builtins__': {}}, {k: v for k, v in vars(dshop).items() if isinstance(v, (int, float))}) * 1000
    lines += ['', '## 寸法（mm）', '', '| 項目 | 図面 | モデル | 差 | 判定 |', '|---|---|---|---|---|']
    for name, mm, expr in job['寸法mm']:
        v = ev(expr); d = v - mm; ok = abs(d) <= job['許容mm']
        if not ok:
            ng.append(f'寸法 {name}：図面 {mm}／モデル {v:.0f}（差 {d:+.0f}）')
        lines.append(f"| {name} | {mm} | {v:.0f} | {d:+.0f} | {'一致' if ok else '違う'} |")
    lines += ['', '## 指示で図面から変えた所（指示どおりの値かを確認）', '']
    for name, expr, mm in job['指示で図面から変えた所']:
        v = ev(expr); ok = abs(v - mm) <= job['許容mm']
        lines.append(f"- {name}：{v:.0f}mm（指示 {mm}mm）{'' if ok else ' ← 違う'}")
        if not ok:
            ng.append(f'{name}：指示 {mm}／モデル {v:.0f}')
    lines += ['', '## 図面との違い（目で確認した項目）', ''] + [f'- {x}' for x in job['図面との違い（目で確認）']]

    lines += ['', '## 店名・個人情報の漏れ', '']
    f = KIT / '禁止語.txt'
    words = [w.strip() for w in f.read_text(encoding='utf-8').splitlines() if w.strip()] if f.exists() else []
    hits, n = [], 0
    for p in sorted(out.rglob('*')):
        if '_work' in p.parts or p.name == '点検結果.md' or not p.is_file() or '3D/bake' in p.as_posix() or '3D/srv' in p.as_posix():
            continue
        body = p.name + (' ' + texts(p) if p.suffix in ('.html', '.md', '.json', '.xlsx', '.txt') else '')
        n += 1
        hits += [f'{p.relative_to(out)}：禁止語' for w in words if w in body]
        hits += [f'{p.relative_to(out)}：{k}' for k, rx in PATTERNS.items() if re.search(rx, body)]
    lines.append(f"- {n}ファイルの文字とファイル名を検査。禁止語 {len(words)} 語。{'見つかった：' if hits else '見つからない'}")
    lines += [f'  - {h}' for h in hits]
    lines.append('- 画像の中に描かれた文字（看板など）は自動では読めません。目で確認してください。')
    ng += hits + ([] if words else ['禁止語.txt が無いので、実際のお客様名・店名では検査していない'])

    lines += ['', '## 暗すぎ／明るすぎ', '', f"目安：白飛び {LIMITS['白飛び%']}%以下、黒つぶれ {LIMITS['黒つぶれ%']}%以下、中央の明るさ {LIMITS['中央の明るさ下限']}以上", '',
              '| 画像 | 白飛び% | 黒つぶれ% | 中央の明るさ | 判定 |', '|---|---|---|---|---|']
    for p in sorted(list(out.glob('昼夜/*.jpg')) + list(out.glob('提案セット*/*.jpg')) + list(out.glob('比較_*/*.jpg'))):
        m = measure(cv2.imread(str(p))[..., ::-1].astype(np.float32) / 255)
        bad = [k for k, c in (('明るすぎ', m['白飛び%'] > LIMITS['白飛び%'] * 1.5), ('暗すぎ', m['黒つぶれ%'] > LIMITS['黒つぶれ%'] or m['中央の明るさ'] < LIMITS['中央の明るさ下限'] * 0.9)) if c]
        if bad:
            ng.append(f"{p.relative_to(out)}：{'・'.join(bad)}")
        lines.append(f"| {p.relative_to(out)} | {m['白飛び%']} | {m['黒つぶれ%']} | {m['中央の明るさ']} | {'・'.join(bad) or '目安内'} |")

    # ---- 画像の粗さと色のばらつき
    lines += ['', '## 画像の大きさと色のそろい', '']
    shots = sorted((out / '昼夜').glob('*.jpg'))
    small = [p.name for p in shots if (lambda a: a.shape[1] < 1440 or a.shape[0] < 900)(cv2.imread(str(p)))]
    lines.append(f"- 静止画 {len(shots)}枚。1440×900未満：{'、'.join(small) or 'なし'}")
    ng += [f'{n}：画像が小さい' for n in small]
    for jp in ('昼', '夜'):
        tone = {p.name: (lambda c: float(c[..., 2].mean() / max(c[..., 0].mean(), 1)))(cv2.imread(str(p))) for p in shots if p.stem.endswith(jp) and '外観' not in p.name}
        if not tone:
            continue
        mid = float(np.median(list(tone.values())))
        odd = [f'{n}（{v / mid:.2f}倍）' for n, v in tone.items() if not 0.7 <= v / mid <= 1.4]
        lines.append(f"- {jp}の色味（赤／青の比）：中央値 {mid:.2f}。外れる面：{'、'.join(odd) or 'なし'}（素材の色の違いも含むので目でも確認）")

    lines += ['', '## HTML を開いて確認（ネットを切ったスマホ幅）', '']
    pages = [str(p) for p in sorted(out.rglob('*.html'))]
    if pages:
        r = subprocess.run(['node', str(KIT / 'lib' / 'web.js'), 'check', *pages], capture_output=True, text=True, check=True)
        for x in json.loads(r.stdout):
            name = Path(x['file']).relative_to(out)
            bad = [t for t, c in (('エラー', x['errors']), ('ネット接続', x['net']), ('横はみ出し', x['wide']), ('画像切れ', x['broken']), ('リンク切れ', x['anchor']), ('文字切れ', x['clipped'])) if c]
            wait = f"（3Dの表示まで {x['ready']:.1f}秒・この作業機で測定）" if x['ready'] else ''
            lines.append(f"- {name}：{'・'.join(bad) or '問題なし'}{wait}")
            ng += [f'{name}：{t}' for t in bad]

    lines += ['', '## スマホでの重さ', '']
    for p in sorted(out.rglob('*.html')):
        mb = p.stat().st_size / 1048576
        lines.append(f"- {p.relative_to(out)}：{mb:.1f}MB（目安 {BUDGET['HTML_MB']}MB以下）{'' if mb <= BUDGET['HTML_MB'] else ' ← 重い'}")
        if mb > BUDGET['HTML_MB']:
            ng.append(f'{p.name}：{mb:.1f}MB で重い')
        t = p.read_text(encoding='utf-8', errors='ignore')
        if re.search(r'(src|href)="https?://', t):
            ng.append(f'{p.name}：ネット接続が要る読み込みがある')
    srv = out / '3D' / 'srv'
    if (srv / 'model.json').exists():
        model = json.loads((srv / 'model.json').read_text())
        tris = sum(len(base64.b64decode(pg['idx'])) // 12 for pg in model['pages'])
        side = max(max(cv2.imread(str(j)).shape[:2]) for j in srv.glob('*.jpg'))
        lines.append(f"- 3Dの三角形 {tris:,}（目安 {BUDGET['三角形']:,}以下）、テクスチャ {side}px（目安 {BUDGET['テクスチャ辺px']}px以下）")
        if tris > BUDGET['三角形'] or side > BUDGET['テクスチャ辺px']:
            ng.append('3Dがスマホには重い')
    lines.append('- 実機のスマホでの動きは未確認です。')

    lines[4:4] = ['## 要確認のまとめ', ''] + ([f'- {x}' for x in ng] or ['- なし']) + ['', '自動では何も直していません。直す前に確認してください。', '']
    (out / '点検結果.md').write_text('\n'.join(lines) + '\n', encoding='utf-8')
    print('\n'.join(lines)); sys.exit(1 if ng else 0)


if __name__ == '__main__':
    main()
