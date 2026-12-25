#!/usr/bin/env python3
"""お客様へ渡す提案セット（スマホで開ける HTML と PDF）を自動で組む。料金表も出す。

    python3 teian.py jobs/案件D_提案セット.json        → out/<名前>/提案/ご提案.html ・ ご提案.pdf ・ 料金表.pdf
    --公開用   題名を匿名の言い方にし、連絡先を出さない

静止画は out/<名前>/昼夜/ の描いたものを使う（先に daynight.py・exterior.py）。
差し替え比較は photo.py／finish.py compare の出力があれば載せる。仕入値・掛率・出典は出さない。
"""
import base64
import html
import json
import subprocess
import sys
from datetime import date
from pathlib import Path

KIT = Path(__file__).resolve().parent
sys.path.insert(0, str(KIT / 'lib'))
from finishes import Library  # noqa: E402
from proposal import schedule  # noqa: E402

E = html.escape
CSS = """:root{--ink:#26221e;--sub:#857a6c;--line:#d9cfbf;--paper:#f7f4ee;--accent:#8b6a43}
*{box-sizing:border-box}body{margin:0;background:var(--paper);color:var(--ink);font:15px/1.9 "Hiragino Sans","Noto Sans JP","IPAGothic",sans-serif}
main{max-width:920px;margin:0 auto;padding:0 18px}section{padding:44px 0;border-bottom:1px solid var(--line)}
h1,h2,h3{font-family:"Hiragino Mincho ProN","Yu Mincho","IPAMincho",serif;font-weight:600;line-height:1.5}
h1{font-size:30px;margin:0 0 8px}h2{font-size:21px;margin:0 0 22px;letter-spacing:.06em}h2 small{display:block;font:12px/1.6 sans-serif;color:var(--accent);letter-spacing:.24em}
h3{font-size:16px;margin:28px 0 8px;break-after:avoid}figure{margin:0 0 22px}img{display:block;width:100%;border-radius:4px}figcaption{font-size:12px;color:var(--sub);margin-top:6px}
.pair{display:grid;grid-template-columns:1fr 1fr;gap:10px}.cover{padding-top:56px}.cover .brand{letter-spacing:.4em;color:var(--accent);font-size:13px}
.cover p{color:var(--sub)}table{width:100%;border-collapse:collapse;font-size:13px}th,td{border-bottom:1px solid var(--line);padding:8px 6px;text-align:left;vertical-align:top}
th{color:var(--sub);font-weight:400}.r{text-align:right;white-space:nowrap}.u{color:#9a3b2a}ol li,ul li{margin-bottom:6px}.note{font-size:12px;color:var(--sub)}
.tw{overflow-x:auto}
@media(max-width:560px){.pair{grid-template-columns:1fr}h1{font-size:24px}}
@page{size:A4;margin:12mm}@media print{body{background:#fff;font-size:12px}main{max-width:none;padding:0}section{break-before:page;border:0;padding:0}section.cover{break-before:auto}figure,tr{break-inside:avoid}.pair{grid-template-columns:1fr 1fr}
.wide img{max-height:118mm;object-fit:contain}table{font-size:11px}th,td{padding:4px}}"""


def src(p, w=1440, q=84):
    import cv2
    a = cv2.imread(str(p))
    if a.shape[1] > w:
        a = cv2.resize(a, (w, int(a.shape[0] * w / a.shape[1])), interpolation=cv2.INTER_AREA)
    return 'data:image/jpeg;base64,' + base64.b64encode(cv2.imencode('.jpg', a, [cv2.IMWRITE_JPEG_QUALITY, q])[1]).decode()


def fig(p, t, **k):
    return f'<figure><img alt="{E(t)}" src="{src(p, **k)}"><figcaption>{E(t)}</figcaption></figure>'


def table(head, rows, right=()):
    return ('<div class="tw"><table><tr>' + ''.join(f'<th>{E(h)}</th>' for h in head) + '</tr>' + ''.join(
        '<tr>' + ''.join(f'<td class="{"r" if i in right else "u" if str(c) in ("未定", "確認中") else ""}">{E(str(c))}</td>' for i, c in enumerate(r)) + '</tr>' for r in rows) + '</table></div>')


def sec(en, ja, body, cls=''):
    return f'<section class="{cls}"><h2><small>{en}</small>{E(ja)}</h2>{body}</section>'


def price_page(brand):
    rows = [['パース 1面', '修正2回込み', '9,800円', '2〜3日'], ['パース 4面', '修正2回込み（ご依頼ごと。1回はまとめて1通）', '32,000円', '5日程度'],
            ['差し替え 1案', '床・壁紙', '3,980円', '未定'], ['差し替え 4案', '比較表つき', '12,000円', '未定'],
            ['昼と夜の追加', '1面につき', '+3,000円', '未定'], ['修正 3回目以降', '1回につき', '2,000円', '-']]
    return sec('PRICE', '料金と納期', table(['内容', '条件', '料金', '納期の目安'], rows, right=(2,)) +
               '<p class="note">税込・税別は確認中です。移動3D・図面一式の料金は、内容を伺ってお見積りします。</p>'
               '<h3>お願いするもの</h3><ul><li>平面図（寸法の分かるもの）</li><li>現場の写真</li><li>好みの雰囲気が分かる写真</li><li>残すもの・変えたいもの</li></ul>', 'price')


def main():
    a = sys.argv[1:]
    job = json.loads(Path(a[0]).read_text(encoding='utf-8'))
    public = '--公開用' in a
    brand = json.loads((KIT / 'jobs' / 'brand.json').read_text(encoding='utf-8'))
    base = KIT / 'out' / job['名前']; shots = base / '昼夜'
    out = base / ('提案_公開用' if public else '提案'); out.mkdir(parents=True, exist_ok=True)
    title = job['公開用の題名'] if public else job['題名']
    missing = [f'{v}_{t}.jpg' for v, _ in job['面'] for t in '昼夜' if not (shots / f'{v}_{t}.jpg').exists()]
    if missing:
        sys.exit('静止画がありません：' + '、'.join(missing))

    cover = (f'<section class="cover"><p class="brand">{E(brand["名称"])}　{E(brand["英字"])}</p><h1>{E(title)}</h1><p>{date.today().isoformat()}　ご提案資料</p>'
             + fig(shots / f"{job['表紙']}.jpg", '完成イメージ') + f'<p>{E(job["ひとこと"])}</p></section>')
    hero = ''.join(f'<div class="wide">{fig(shots / f"{v}_{job["主な時間帯"].get(v, "夜")}.jpg", t)}</div>' for v, t in job['面'])
    night = ''.join(f'<h3>{E(t)}</h3><div class="pair">{fig(shots / f"{v}_昼.jpg", "昼", w=760)}{fig(shots / f"{v}_夜.jpg", "夜", w=760)}</div>' for v, t in job['面'])

    swaps = ''
    for d, label, note in job.get('差し替え比較', []):
        p = KIT / 'out' / d / '比較表.jpg'
        if p.exists():
            swaps += f'<h3>{E(label)}</h3>' + fig(p, note, w=1340)
    cmp_dir = base / job.get('品番比較', '')
    if job.get('品番比較') and cmp_dir.is_dir():
        pics = sorted(cmp_dir.glob('*.jpg'), key=lambda p: (p.stem != '今の仕上げ', p.stem))
        swaps += '<h3>品番を当てた床の比較（カウンター席）</h3><div class="pair">' + ''.join(fig(p, p.stem, w=760) for p in pics) + '</div><p class="note">色はカタログ写真から採ったものです。決定は現物サンプルで確認します。</p>'

    parts = json.loads((KIT / 'jobs' / job['部位の定義']).read_text(encoding='utf-8'))
    full = {**parts, **json.loads((KIT / 'jobs' / job['仕上げ表の定義']).read_text(encoding='utf-8'))}
    adopted = base / '採用.json'
    chosen = {k: v['品番'] for k, v in json.loads(adopted.read_text(encoding='utf-8')).items()} if adopted.exists() else {}
    sched = table(['部屋', '部位', '仕上げ', '品番', '状態'], schedule(full, chosen, Library()))

    cost = ('<p>工事費は、次の考え方で出します。この資料には金額を入れていません。</p><ol>'
            '<li>数量：図面から拾い、現地で実測して直します</li><li>単価：品番が決まった項目から入れます。未定の項目は「別途」と書きます</li>'
            '<li>分けて書くもの：解体・廃材、電気、給排水・ガス・換気、厨房機器、家具、看板、申請まわり</li>'
            '<li>変わる条件：下地の傷み、法令上の指摘（内装制限・保健所・消防）、品番の変更</li></ol>')
    roles = ('<h3>パースと3Dの役割</h3><p>色や質感、光の雰囲気は<b>静止画パース</b>でご確認ください。<b>移動3D</b>は、広さ、通路、席の位置などの空間を確かめるためのもので、質感は静止画より簡略です。</p>')
    nxt = '<ol>' + ''.join(f'<li>{E(x)}</li>' for x in job['次に決めること']) + '</ol>' + roles
    contact = '' if public else f'<p>{E(brand["名称"])}<br>{E(brand["連絡先"])}</p>'
    body = (cover + sec('IMAGE', '完成イメージ', hero) + sec('DAY &amp; NIGHT', '昼と夜', night) +
            (sec('OPTIONS', '差し替えの比較', swaps) if swaps else '') + sec('FINISH', '仕上げ表', sched + '<p class="note">「未定」「確認中」は、打合せで決めます。</p>') +
            sec('ESTIMATE', '概算の考え方', cost) + sec('NEXT', '次に決めること', nxt) +
            sec('CONTACT', 'ご連絡先', contact + '<p class="note">パースは完成イメージです。色・質感・寸法は実物と異なる場合があります。仕様は打合せと現地確認で決定します。</p>'))
    head = f'<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{E(title)}</title><style>{CSS}</style><body><main>'
    (out / 'ご提案.html').write_text(head + body + '</main></body></html>', encoding='utf-8')
    (out / '料金表.html').write_text(head.replace(E(title), '料金表') + f'<section class="cover"><p class="brand">{E(brand["名称"])}　{E(brand["英字"])}</p><h1>パース制作 料金表</h1></section>' + price_page(brand).replace('class="price"', 'class="price" style="break-before:auto"') + '</main></body></html>', encoding='utf-8')
    for name in ('ご提案', '料金表'):
        subprocess.run(['node', str(KIT / 'lib' / 'web.js'), 'pdf', str(out / f'{name}.html'), str(out / f'{name}.pdf')], check=True)
    (out / '料金表.html').unlink()
    for f in sorted(out.iterdir()):
        print(f'{f}  {f.stat().st_size / 1048576:.1f}MB')


if __name__ == '__main__':
    main()
