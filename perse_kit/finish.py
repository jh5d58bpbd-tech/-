#!/usr/bin/env python3
"""仕上げ材ライブラリ.

一覧   : python3 finish.py list [検索語]
確認   : python3 finish.py show サンゲツ PX-202
登録   : python3 finish.py add メーカー 品番 --分類 クロス --画像 sample.jpg --柄 '無地（濃淡）' --質感 塗り壁調 --光沢 マット --サイズ '{"巾": "92cm"}'
比較   : python3 finish.py compare jobs/案件D_仕上げ.json サンゲツ 床:カウンター席 PX-202 PX-218 PX-570 [--draft]
採用   : python3 finish.py adopt jobs/案件D_仕上げ.json サンゲツ 床:カウンター席 PX-202
"""
import argparse
import base64
import json
import os
import subprocess
import sys
from pathlib import Path

import cv2
import numpy as np

KIT = Path(__file__).resolve().parent
sys.path.insert(0, str(KIT / 'lib'))
from finishes import Library, norm  # noqa: E402
from paths import perse_home  # noqa: E402


def show(f):
    s = '、'.join(f'{k} {v}' for k, v in f['サイズ'].items())
    return f"{f['メーカー']} {f['品番']}｜{f['分類']}｜{f.get('シリーズ', '')}｜色 RGB{tuple(f['色RGB'])}｜{f['柄']}｜{f['質感']}｜{f['光沢']}｜{s}"


def load_job(path, part):
    job = json.loads(Path(path).read_text(encoding='utf-8'))
    if part not in job['部位']:
        sys.exit(f'部位「{part}」はありません。使える部位：' + '、'.join(job['部位']))
    return job


def chosen_path(job):
    return KIT / 'out' / job['名前'] / '採用.json'


def write_schedule(job, lib):
    """仕上げ表：元の表は書き換えず、品番を入れた写しを作る."""
    p = chosen_path(job)
    chosen = json.loads(p.read_text(encoding='utf-8')) if p.exists() else {}
    rows = [['部屋', '部位', '仕上げ', '品番', '備考']]
    src = perse_home() / job['仕上げ表']
    if src.exists():
        import openpyxl
        rows = [[c or '' for c in r] for r in openpyxl.load_workbook(src).active.iter_rows(values_only=True)]
    for part, c in chosen.items():
        f = lib.get(c['品番'], c['メーカー']); room, kind = job['部位'][part]['表の行']
        line = [room, kind, f"{f['分類']} {f.get('シリーズ', '')}".strip(), f"{f['メーカー']} {f['品番']}", '色はカタログ写真から。現物サンプルで要確認']
        hit = [i for i, r in enumerate(rows) if r[0] == room and r[1] == kind]
        if hit:
            rows[hit[0]] = line
        else:
            rows.append(line)
    d = KIT / 'out' / job['名前']; d.mkdir(parents=True, exist_ok=True)
    import openpyxl
    from openpyxl.styles import Alignment, Font
    wb = openpyxl.Workbook(); ws = wb.active; ws.title = '仕上げ表'
    for r in rows:
        ws.append(r)
    for c, w in zip('ABCDE', (22, 12, 52, 20, 40)):
        ws.column_dimensions[c].width = w
    for r in ws.iter_rows():
        for c in r:
            c.alignment = Alignment(wrap_text=True, vertical='top')
    for c in ws[1]:
        c.font = Font(bold=True)
    wb.save(d / '仕上げ表.xlsx')
    md = ['| ' + ' | '.join(rows[0]) + ' |', '|---' * 5 + '|'] + ['| ' + ' | '.join(str(x) for x in r) + ' |' for r in rows[1:]]
    (d / '仕上げ表.md').write_text('# 仕上げ表\n\n' + '\n'.join(md) + '\n', encoding='utf-8')
    return d


def render(job, part, f, out, draft):
    """1品番を描く。f=None は今の仕上げ。"""
    name = f['品番'] if f else '今の仕上げ'
    d = out / '_work' / name; d.mkdir(parents=True, exist_ok=True)
    cfg = {'シーン': job['シーン'], '画角': [job['部位'][part]['画角']], '追加の画角': job.get('追加の画角', {}), '大きさ': [1440, 900], 'サンプル数': job.get('サンプル数', 96),
           '仕上げ': {job['部位'][part]['素材']: f['品番']} if f else {}}
    (d / 'cfg.json').write_text(json.dumps(cfg, ensure_ascii=False))
    env = dict(os.environ)
    if draft:
        env.update(W='720', H='450', SPP='32')
    with open(d / 'log.txt', 'w') as log:
        r = subprocess.run([sys.executable, str(KIT / 'lib' / 'scene_run.py'), str(d / 'cfg.json'), 'base', str(d)], env=env, stdout=log, stderr=subprocess.STDOUT)
    if r.returncode:
        sys.exit(f'{name} の描画に失敗：\n' + '\n'.join((d / 'log.txt').read_text().splitlines()[-8:]))
    return d / f"{job['部位'][part]['画角']}_base.npy"


PAGE = """<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>仕上げ比較</title><style>body{margin:0;background:#141210;color:#f1ebe1;font:15px/1.6 sans-serif;padding:16px;max-width:1100px;margin:auto}
img{width:100%%;border-radius:10px;display:block}nav{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}
button{font:inherit;padding:10px 16px;border-radius:22px;border:1px solid #6b5f50;background:none;color:inherit}
button[aria-pressed=true]{background:#c8955a;color:#1b130b}h1{font-size:19px}small{color:#b9ae9e}</style>
<h1>%s の比較</h1><img id="v" alt=""><nav id="n"></nav><p id="t"></p><small>色はカタログ写真から採ったものです。決定は現物サンプルで確認してください。</small>
<script>const D=%s;const n=document.getElementById('n');function show(i){v.src=D[i].img;t.textContent=D[i].text;[...n.children].forEach((b,j)=>b.setAttribute('aria-pressed',i==j))}
D.forEach((d,i)=>{const b=document.createElement('button');b.textContent=d.name;b.onclick=()=>show(i);n.append(b)});show(0)</script></html>
"""


def compare(job, part, finishes_, draft):
    from daynight import finish
    sys.path.insert(0, str(perse_home() / 'render'))
    out = KIT / 'out' / job['名前'] / ('比較_' + part.replace(':', '_'))
    out.mkdir(parents=True, exist_ok=True)
    data, ev = [], None
    for f in [None] + finishes_:
        name = f['品番'] if f else '今の仕上げ'
        npy = render(job, part, f, out, draft)
        jpg = out / f'{name}.jpg'
        e, _ = finish(npy, jpg, job.get('明るさ', 0.42), exposure=ev)
        ev = ev or e                                     # 明るさは最初の1枚に固定（材料の明暗がそのまま出る）
        data.append({'name': name, 'img': 'data:image/jpeg;base64,' + base64.b64encode(jpg.read_bytes()).decode(),
                     'text': show(f) if f else '今のパースの仕上げ（品番未確定）'})
        print('描きました：', jpg, flush=True)
    (out / '比較.html').write_text(PAGE % (part, json.dumps(data, ensure_ascii=False)), encoding='utf-8')
    print('→', out / '比較.html')


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('cmd', choices=['list', 'show', 'add', 'compare', 'adopt'])
    ap.add_argument('args', nargs='*')
    ap.add_argument('--draft', action='store_true')
    for k in ('分類', '画像', '柄', '質感', '光沢', 'サイズ'):
        ap.add_argument('--' + k)
    a = ap.parse_args(); lib = Library(); x = a.args
    if a.cmd == 'list':
        for f in lib.items:
            if not x or norm(x[0]) in norm(show(f)):
                print(show(f))
    elif a.cmd == 'show':
        print(show(lib.get(x[1], x[0])))
    elif a.cmd == 'add':
        o = vars(a)
        if not o['画像'] or not Path(o['画像']).is_file():
            sys.exit('サンプル画像（カタログ写真）が必要です。画像なしでは登録しません。')
        im = cv2.imread(o['画像'])
        lib.add({'メーカー': x[0], '品番': x[1], '分類': o['分類'], '色RGB': [int(v) for v in np.median(im.reshape(-1, 3), axis=0)[::-1]],
                 '柄': o['柄'], '質感': o['質感'], '光沢': o['光沢'], 'サイズ': json.loads(o['サイズ'] or 'null'), '出典': '依頼者の画像'}, im)
        lib.save(); print('登録しました：', show(lib.get(x[1], x[0])))
    else:
        job_path, maker, part, *codes = x
        job = load_job(job_path, part)
        finishes_ = [lib.get(c, maker) for c in codes]          # 1つでも未登録なら、描く前に止まる
        if a.cmd == 'compare':
            compare(job, part, finishes_, a.draft)
        else:
            p = chosen_path(job); p.parent.mkdir(parents=True, exist_ok=True)
            chosen = json.loads(p.read_text(encoding='utf-8')) if p.exists() else {}
            chosen[part] = {'メーカー': finishes_[0]['メーカー'], '品番': finishes_[0]['品番']}
            p.write_text(json.dumps(chosen, ensure_ascii=False, indent=1), encoding='utf-8')
            print('仕上げ表に入れました →', write_schedule(job, lib) / '仕上げ表.xlsx')


if __name__ == '__main__':
    main()
