#!/usr/bin/env python3
"""提案セット：パース＋仕上げ表＋概算金額（単価表にある項目だけ）を、1つの HTML にまとめる.

    python3 proposal.py jobs/案件D_提案.json              採用済みの品番で作る
    python3 proposal.py jobs/案件D_提案.json --仮 床:カウンター席=PX-202   見本（品番は仮と表示）
    --draft 試し描き ／ --reuse 描いた画像を使って HTML だけ作り直す

パースは毎回いまのモデルから描くので、仕上げ表・金額と食い違わない。
お客様向けの HTML には仕入値・掛率・出典を出さない（それは 社内メモ.md に書く）。
"""
import base64
import csv
import html
import json
import os
import subprocess
import sys
from decimal import Decimal, ROUND_DOWN
from pathlib import Path

KIT = Path(__file__).resolve().parent
sys.path.insert(0, str(KIT / 'lib'))
from daynight import finish  # noqa: E402
from finishes import Library  # noqa: E402
from paths import perse_home, quote_home  # noqa: E402

CSS = """body{margin:0 auto;max-width:980px;padding:24px 16px 60px;background:#faf8f4;color:#2a2520;font:15px/1.8 "Hiragino Sans","Noto Sans JP",sans-serif}
h1{font:600 26px/1.4 "Hiragino Mincho ProN","Yu Mincho",serif}h2{font-size:17px;border-bottom:1px solid #c9bda9;padding-bottom:4px;margin-top:40px}
figure{margin:18px 0}img{width:100%;border-radius:6px;display:block}figcaption{font-size:13px;color:#7a6f62}
table{border-collapse:collapse;width:100%;font-size:13px;display:block;overflow-x:auto}td,th{border:1px solid #d8cfc0;padding:6px 8px;text-align:left;vertical-align:top}th{background:#efe9df}
.n{text-align:right;white-space:nowrap}.mihon{background:#8a2d1c;color:#fff;padding:8px 12px;border-radius:6px}small{color:#7a6f62}
@media print{body{background:#fff}figure,tr{break-inside:avoid}}"""


def table(head, rows, num=()):
    e = lambda x: html.escape(str(x))
    return '<table><tr>' + ''.join(f'<th>{e(h)}</th>' for h in head) + '</tr>' + ''.join(
        '<tr>' + ''.join(f'<td class="{"n" if i in num else ""}">{e(c)}</td>' for i, c in enumerate(r)) + '</tr>' for r in rows) + '</table>'


def schedule(job, chosen, lib):
    """[部屋, 部位, 仕上げ, 品番, 状態]。元の仕上げ表に、今のモデルに合わせた直しと採用品番を重ねる。"""
    import openpyxl
    src = list(openpyxl.load_workbook(perse_home() / job['仕上げ表']).active.iter_rows(values_only=True))[1:]
    rows = []
    for room, part, fin, code, note in src:
        check = any(k in (note or '') for k in ('仮定', '確認', '製作図', '保健所'))
        rows.append([room, part, fin, code or '未定', '確認中' if check else ''])

    def put(line):
        for i, r in enumerate(rows):
            if r[:2] == line[:2]:
                rows[i] = line
                return
        rows.append(line)
    for room, part, fin in job.get('仕上げ表の直し', []):
        put([room, part, fin, '未定', '確認中'])
    for part, code in chosen.items():
        f = lib.get(code); room, kind = job['部位'][part]['表の行']
        put([room, kind, f"ビニル床シート {f.get('シリーズ', '')}", f"{f['メーカー']} {f['品番']}", '色は現物サンプルで確認'])
    return rows


def estimate(job, chosen, lib):
    """単価が出せる項目だけ。出せないものは金額を書かない。"""
    import importlib.util
    spec = importlib.util.spec_from_file_location('quote', quote_home() / 'tools' / 'quote.py')
    q = importlib.util.module_from_spec(spec); spec.loader.exec_module(q)
    rows, memo, none = [], [], []
    for part, code in chosen.items():
        f = lib.get(code); info = q.material_price(f['品番']); qty = job.get('数量', {}).get(part)
        if not info or not qty:
            none.append(f'{part}（{f["品番"]}）'); continue
        amount = int((Decimal(info['単価']) * Decimal(str(qty['数量']))).quantize(Decimal('1'), rounding=ROUND_DOWN))
        rows.append([f"{part.split(':')[1]}の床 ビニル床シート張り {f['品番']}", qty['数量'], qty['単位'], info['単価'], amount])
        memo.append(f"- {part} {f['品番']}：定価 {info['定価']:,}円×{info['掛率']}%＋手間 {info['手間']:,}円 → 切り上げ {info['単価']:,}円/㎡。数量の根拠：{qty['根拠']}")
    return rows, memo, none


def main():
    a = sys.argv[1:]
    job = json.loads(Path(a[0]).read_text(encoding='utf-8'))
    parts = json.loads((KIT / 'jobs' / job['部位の定義']).read_text(encoding='utf-8'))
    job = {**parts, **job}
    lib = Library()
    base = KIT / 'out' / job['名前']
    trial = a[a.index('--仮') + 1].split('=') if '--仮' in a else None
    if trial:
        chosen = {trial[0]: trial[1]}
    else:
        p = base / '採用.json'
        chosen = {k: v['品番'] for k, v in json.loads(p.read_text(encoding='utf-8')).items()} if p.exists() else {}
    swaps = {job['部位'][k]['素材']: lib.get(v)['品番'] for k, v in chosen.items()}
    out = base / ('提案セット_見本' if trial else '提案セット'); work = out / '_work'; work.mkdir(parents=True, exist_ok=True)
    cfg = {'シーン': job['シーン'], '画角': list(job['画角']), '大きさ': [1440, 900], 'サンプル数': job.get('サンプル数', 48), '仕上げ': swaps, '追加の画角': job.get('追加の画角', {})}
    (work / 'cfg.json').write_text(json.dumps(cfg, ensure_ascii=False))
    if '--reuse' not in a:
        env = dict(os.environ)
        if '--draft' in a:
            env.update(W='480', H='300', SPP='24')
        with open(work / 'log.txt', 'w') as log:
            r = subprocess.run([sys.executable, str(KIT / 'lib' / 'scene_run.py'), str(work / 'cfg.json'), 'base', str(work)], env=env, stdout=log, stderr=subprocess.STDOUT)
        if r.returncode:
            sys.exit('描画に失敗：\n' + '\n'.join((work / 'log.txt').read_text().splitlines()[-8:]))
    sys.path.insert(0, str(perse_home() / 'render'))
    figs = ''
    for v, title in job['画角'].items():
        jpg = out / f'パース_{title}.jpg'
        finish(work / f'{v}_base.npy', jpg, job['明るさ'])
        figs += f'<figure><img alt="{title}" src="data:image/jpeg;base64,{base64.b64encode(jpg.read_bytes()).decode()}"><figcaption>{title}</figcaption></figure>'
    sched = schedule(job, chosen, lib)
    body = f'<h1>{job["題名"]}</h1>'
    if trial:
        body += '<p class="mihon">見本です。品番は仮に当てたもので、決定ではありません。</p>'
    body += f'<h2>完成イメージ</h2>{figs}<h2>仕上げ表</h2>' + table(['部屋', '部位', '仕上げ', '品番', '状態'], sched)
    rows, memo, none = estimate(job, chosen, lib) if chosen else ([], [], [])
    if rows:
        sub = sum(r[4] for r in rows); tax = int(Decimal(sub) * Decimal('0.1'))
        body += '<h2>概算金額（単価が決まっている項目だけ）</h2>' + table(
            ['項目', '数量', '単位', '単価（円）', '金額（円）'], [[r[0], r[1], r[2], f'{r[3]:,}', f'{r[4]:,}'] for r in rows], num=(1, 3, 4))
        body += f'<p class="n">小計 {sub:,}円　消費税 {tax:,}円　<b>税込 {sub + tax:,}円</b></p>'
        body += '<p><small>工事全体の金額ではありません。ほかの項目は別途お見積りします。数量は図面からの計算で、ロス分を含まず、実測で変わります。</small></p>'
    body += '<p><small>パースは完成イメージです。色・質感は実物と異なる場合があります。仕様は打合せと現地確認で決定します。</small></p>'
    name = 'ご提案_見本.html' if trial else 'ご提案.html'
    (out / name).write_text(f'<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{job["題名"]}</title><style>{CSS}</style><body>{body}</body></html>', encoding='utf-8')
    (out / '社内メモ.md').write_text('# 社内メモ（お客様に送らない）\n\n' + ('\n'.join(memo) or '- 単価が出せる項目なし。金額の欄は出していない。') +
                                 ''.join(f'\n- 単価か数量が無いので金額なし：{n}' for n in none) + '\n', encoding='utf-8')
    print('→', out / name, f'（金額の行 {len(rows)}）')


if __name__ == '__main__':
    main()
