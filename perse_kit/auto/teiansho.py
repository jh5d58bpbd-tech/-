"""提案書（HTML と PDF）と料金表。根拠が仮の項目は「仮定していること」として必ず載せる。"""
import json
import subprocess
import sys
from datetime import date
from pathlib import Path

HERE = Path(__file__).resolve().parent
KIT = HERE.parent
sys.path[:0] = [str(HERE), str(KIT / 'lib'), str(KIT)]
import flow  # noqa: E402
import kinshi  # noqa: E402
import table  # noqa: E402
from teian import CSS, E, fig, price_page, sec, table as html_table  # noqa: E402  (perse_kit/teian.py)


def brand_info():
    """送り主の名前と連絡先は jobs/brand.json で差し替える。無ければ空欄の枠。"""
    f = KIT / 'jobs' / 'brand.json'
    b = json.loads(f.read_text(encoding='utf-8')) if f.exists() else {}
    return {'名称': b.get('名称') or '（屋号を入れる）', '英字': b.get('英字') or '', '連絡先': b.get('連絡先') or '（ここに連絡先を入れる）',
            '税表示': b.get('税表示') or '（税込・税別：未定）'}


def swaps(case_dir):
    """差し替え/ に置いた画像（範囲指定の画面で保存したもの）と、採用.txt に書いた採用案。"""
    d = Path(case_dir) / '差し替え' if case_dir else None
    if not d or not d.is_dir():
        return []
    pick = (d / '採用.txt').read_text(encoding='utf-8').strip() if (d / '採用.txt').exists() else ''
    files = sorted(f for f in d.iterdir() if f.suffix.lower() in ('.jpg', '.jpeg', '.png'))
    return [(f, f.stem, bool(pick) and pick == f.stem) for f in files]


def build(S, case, shots, names, plan_png, out, public, ws, case_dir=None):
    """names = [(画角の鍵, 表示名)]。public = 公開用（題名を匿名にし、連絡先を出さず、禁止語を伏せる）。"""
    out = Path(out); out.mkdir(parents=True, exist_ok=True)
    brand = brand_info()
    basic = case['基本']
    title = str((basic.get('公開用の題名') or '内装の提案例') if public else basic['題名'])
    cover_key = next((k for k, t in names if '外観' not in t and '入口' not in t and 'トイレ' not in t), names[0][0])   # 表紙は客席の面

    cover = (f'<section class="cover"><p class="brand">{E(brand["名称"])}　{E(brand["英字"])}</p><h1>{E(title)}</h1><p>{date.today().isoformat()}　ご提案資料</p>'
             + fig(shots / f'{cover_key}_夜.jpg', '完成イメージ') + f'<p>{E(str(basic.get("ひとこと") or ""))}</p></section>')
    hero = ''.join(f'<div class="wide">{fig(shots / f"{k}_夜.jpg", t)}</div>' for k, t in names)
    night = ''.join(f'<h3>{E(t)}</h3><div class="pair">{fig(shots / f"{k}_昼.jpg", "昼", w=760)}{fig(shots / f"{k}_夜.jpg", "夜", w=760)}</div>' for k, t in names)
    plan = f'<div class="wide">{fig(plan_png, "平面図", w=1600, q=88)}</div>' if plan_png and Path(plan_png).exists() else ''
    seats = {}
    for n, *_ in S.SEATS:
        seats[n] = seats.get(n, 0) + 1
    plan += html_table(['場所', '席数'], [[n, f'{v}席'] for n, v in seats.items()] + [['合計', f'{len(S.SEATS)}席']], right=(1,))
    sched = html_table(['部屋', '部位', '仕上げ', '品番', '状態'], [list(r) for r in S.SCHEDULE])
    assume = '<p>次の項目は図面や現地で確認できていないため、仮に決めて描いています。打合せと実測で差し替えます。</p><ul>' + ''.join(f'<li>{E(x)}</li>' for x in table.assumptions(case)) + '</ul>'
    cost = ('<p>工事費は、次の考え方で出します。この資料には金額を入れていません。</p><ol><li>数量：図面から拾い、現地で実測して直します</li><li>単価：品番が決まった項目から入れます。未定の項目は「別途」と書きます</li>'
            '<li>分けて書くもの：解体・廃材、電気、給排水・ガス・換気、厨房機器、家具、看板、申請まわり</li><li>変わる条件：下地の傷み、法令上の指摘（内装制限・保健所・消防）、品番の変更</li></ol>')
    nxt = ('<ol><li>寸法と天井高（現地で実測）</li><li>床・壁・天井の品番（サンプルで確認）</li><li>照明とコンセントの位置</li><li>看板の内容、窓の高さ</li><li>ご予算と工期の希望</li></ol>'
           f'<h3>修正について</h3><p>{E(flow.RULE)}</p>'
           '<h3>法令について</h3><p>内装制限・保健所・消防などの法令に合うかは、この資料では判断していません。着工の前に確認が必要です。</p>'
           '<h3>パースと3Dの役割</h3><p>色や質感、光の雰囲気は<b>静止画パース</b>でご確認ください。<b>移動3D</b>は、広さ、通路、席の位置などの空間を確かめるためのもので、質感は静止画より簡略です。</p>')
    extra = ''
    if not public:                                        # 現況の写真と施工の資料は、公開用には載せない
        sw = swaps(case_dir)
        if sw:
            extra += sec('COMPARE', '差し替えの比較', '<div class="pair">' + ''.join(fig(f, ('◎ 採用：' if a else '') + n, w=760) for f, n, a in sw) + '</div>'
                         + html_table(['案', '採用'], [[n, '◎' if a else ''] for f, n, a in sw]) + '<p class="note">写真の上で色と柄を置き換えた参考の画です。実物はサンプルで確認してください。</p>')
        drawings = Path(plan_png).parent if plan_png else None
        sheets = [(f, t_) for t_ in ('詳細図', '工事順序') for f in sorted(drawings.glob(f'*_{t_}.png'))] if drawings else []
        if sheets:
            extra += sec('SITE', '施工の段取り（職人への説明に使う資料）', ''.join(f'<div class="wide">{fig(f, t_, w=1600, q=88)}</div>' for f, t_ in sheets)
                         + '<p class="note">展開図・仕上げ表・照明コンセント図は、図面セットにあります。現場の条件で入れ替えます。</p>')
    contact = '' if public else f'<p>{E(brand["名称"])}<br>{E(brand["連絡先"])}</p>'
    body = (cover + sec('IMAGE', '完成イメージ', hero) + sec('PLAN', '間取りと席数', plan) + sec('DAY &amp; NIGHT', '昼と夜', night)
            + sec('FINISH', '仕上げ表', sched + '<p class="note">品番が「未定」の項目は、サンプルを見て決めます。</p>') + sec('ASSUMPTIONS', '仮定していること', assume)
            + extra + sec('ESTIMATE', '概算の考え方', cost) + sec('NEXT', '次に決めること', nxt)
            + sec('CONTACT', 'ご連絡先', contact + '<p class="note">パースは完成イメージです。色・質感・寸法は実物と異なる場合があります。小物は見せ方の例で、工事には含みません。</p>'))
    head = f'<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{E(title)}</title><style>{CSS}</style><body><main>'
    page = head + body + '</main></body></html>'
    price = (head.replace(f'<title>{E(title)}</title>', '<title>料金表</title>') + f'<section class="cover"><p class="brand">{E(brand["名称"])}　{E(brand["英字"])}</p><h1>パース制作 料金表</h1></section>'
             + price_page(brand).replace('class="price"', 'class="price" style="break-before:auto"').replace('税込・税別は確認中です。', E(brand['税表示']) + '。') + '</main></body></html>')
    if public:
        page, price = kinshi.mask(page, ws), kinshi.mask(price, ws)
    for name, text in (('ご提案', page), ('料金表', price)):
        (out / f'{name}.html').write_text(text, encoding='utf-8')
        subprocess.run(['node', str(KIT / 'lib' / 'web.js'), 'pdf', str(out / f'{name}.html'), str(out / f'{name}.pdf')], check=True)
    (out / '料金表.html').unlink()
    print('→', out)
