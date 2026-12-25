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


FACTS = ('.facts{display:grid;grid-template-columns:repeat(4,1fr);gap:0;margin:8px 0 20px;border-top:1px solid var(--line);border-bottom:1px solid var(--line)}.facts div{padding:12px 8px}'
         '.facts dt{font-size:11px;color:var(--sub)}.facts dd{margin:0;font-size:19px}@media(max-width:560px){.facts{grid-template-columns:1fr 1fr}}')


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

    import tsuro
    import zu
    drawings = Path(plan_png).parent if plan_png else None
    sheet = lambda t_: [f for f in sorted(drawings.glob('*.png')) if t_ in f.stem] if drawings else []
    wide = lambda fs, t_: ''.join(f'<div class="wide">{fig(f, t_, w=1600, q=88)}</div>' for f in fs)
    ways = tsuro.narrow(S)
    tight = min((r['幅'] for r in ways), default=0)
    facts = [('席', f'{len(S.SEATS)}席'), ('広さ', f'約{S.W * S.D:.1f}㎡'), ('いちばん狭い通路', f'約{tight * 1000:,.0f}mm' if tight else '通れない所あり'), ('仮の寸法・品番', f'{len(table.assumptions(case))}か所')]
    cover = (f'<section class="cover"><p class="brand">{E(brand["名称"])}　{E(brand["英字"])}</p><h1>{E(title)}</h1><p>{date.today().isoformat()}　ご提案資料</p>'
             + (f'<div class="wide">{fig(plan_png, "席の並び（平面図）", w=1600, q=88)}</div>' if plan_png and Path(plan_png).exists() else '')
             + '<dl class="facts">' + ''.join(f'<div><dt>{E(a)}</dt><dd>{E(b)}</dd></div>' for a, b in facts) + f'</dl><p>{E(str(basic.get("ひとこと") or ""))}</p></section>')
    night = ''.join(f'<h3>{E(t)}</h3><div class="pair">{fig(shots / f"{k}_昼.jpg", "昼", w=760)}{fig(shots / f"{k}_夜.jpg", "夜", w=760)}</div>' for k, t in names)
    plan = ''
    seats = {}
    for n, *_ in S.SEATS:
        seats[n] = seats.get(n, 0) + 1
    plan += html_table(['場所', '席数'], [[n, f'{v}席'] for n, v in seats.items()] + [['合計', f'{len(S.SEATS)}席']], right=(1,))
    sched = html_table(['部屋', '部位', '仕上げ', '品番', '状態'], [list(r) for r in S.SCHEDULE])
    plan += wide(sheet('席と通路の幅'), '入口から各席・各部屋までの道と、いちばん狭い所')
    plan += html_table(['行き先', 'いちばん狭い所の幅'], [[r['名前'], f"約{r['幅'] * 1000:,.0f}mm" if r['幅'] else '入口から通れません'] for r in ways], right=(1,))
    plan += '<p class="note">図面の寸法から計算した目安（±50mm）です。椅子は置いたままの位置で測っています。法令で決まる幅に合うかは、ここでは判断していません。</p>'
    order = html_table(['順', '職種', 'すること', '始める前に決まっていること'], [[i, *r] for i, r in enumerate(zu.work_steps(S), 1)]) + '<p class="note">現場の条件で入れ替えます。日数は、実測と品番が決まってから出します。</p>'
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
    contact = '' if public else f'<p>{E(brand["名称"])}<br>{E(brand["連絡先"])}</p>'
    craft = '' if public else sec('DRAWINGS', '職人への説明図面', wide(sheet('仕上げ色分け図'), '仕上げの張り分け') + wide(sheet('斜め壁・曲面壁'), '斜め壁・曲面壁の展開図') + wide(sheet('詳細図'), '詳細図')
                                  + wide(sheet('照明コンセント'), '照明とコンセント（仮）') + '<p class="note">各部屋の展開図は、図面セットにあります。「仮」の寸法は、実測してから施工します。</p>')
    body = (cover + sec('SEATS &amp; AISLES', '席の並びと通路の幅', plan) + craft + sec('SCHEDULE', '工事の順序', order)
            + sec('FINISH', '仕上げ表', sched + '<p class="note">品番が「未定」の項目は、サンプルを見て決めます。</p>')
            + sec('IMAGE', '雰囲気のイメージ', '<p>色と光の雰囲気を見るための CG です。寸法と納まりは、前のページの図面が正です。</p>' + night)
            + extra + sec('ASSUMPTIONS', '仮定していること', assume) + sec('ESTIMATE', '概算の考え方', cost) + sec('NEXT', '次に決めること', nxt)
            + sec('CONTACT', 'ご連絡先', contact + '<p class="note">パースは完成イメージです。色・質感・寸法は実物と異なる場合があります。小物は見せ方の例で、工事には含みません。</p>'))
    head = f'<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{E(title)}</title><style>{CSS}{FACTS}</style><body><main>'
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
