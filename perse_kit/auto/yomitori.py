"""図面を読んだ下書きから表を作り、本人が寸法だけ確かめる画面を出す。

読み取りは自動の文字認識ではなく、Claude が図面の写真を見て下書き.json に書く（手順は 依頼の流れ.md）。
読めない寸法は数を入れず "要確認" と書く。同じ寸法を何か所にも使う時は "要確認：トイレの奥行" のように
同じ名前を付けると、画面での入力は1回で済む。要確認が残る間は、何も描かない。
"""
import base64
import html
import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE), str(HERE.parent / 'lib')]
import flow  # noqa: E402
import table  # noqa: E402

# 画面に出す項目。主な寸法（main）は開いて見せ、残りは畳む
FIELDS = {'区画': (['幅', '奥行'], ['x', 'z', '床の高さ']),        # 通路は細かい値へ
          '壁': ([], ['x1', 'z1', 'x2', 'z2', '高さ']), '開口': (['幅'], ['始点', '下端', '上端']),
          'カウンター': (['長さ', '席数'], ['x', 'z', '奥行', '高さ']), '席': ([], ['席数', 'x', 'z', '幅', '奥行']), '設備': ([], ['x', 'z']),
          '造作': (['下がり', '膨らみ'], ['x1', 'z1', 'x2', 'z2', '厚み'])}


def label(sheet, head, row):
    if sheet == '開口':
        return f"{row[head.index('壁')]}の{row[head.index('種類')]}"
    return str(row[head.index('名前')] if '名前' in head else row[head.index('種類')])


def shitagaki(case_dir, draft_json):
    case_dir = Path(case_dir).resolve()
    data = json.loads(Path(draft_json).read_text(encoding='utf-8'))
    if (case_dir / '表.xlsx').exists():
        (case_dir / '版').mkdir(exist_ok=True)
        (case_dir / '版' / '表_下書き前.xlsx').write_bytes((case_dir / '表.xlsx').read_bytes())
    if not any(r and r[0] == '画づくり' for r in data.get('基本', [])):
        data.setdefault('基本', []).append(table.NEW_LOOK)
    table.write(case_dir / '表.xlsx', data)
    st = flow.state(case_dir); st.update({'寸法確認待ち': True, '下書き': None, 'OK': None}); flow.save(case_dir, st)
    n = form(case_dir)
    print(f'→ {case_dir / "寸法確認.html"}（読めなかった寸法 {n} か所）\n確認が済んだら：python3 anken.py kotae cases/{case_dir.name} 回答.txt')


def rows_of(case_dir):
    from openpyxl import load_workbook
    wb = load_workbook(case_dir / '表.xlsx')
    for sheet in ['基本'] + list(FIELDS):
        if sheet not in wb.sheetnames:
            continue
        ws = wb[sheet]
        head = [c.value for c in ws[1]]
        for n, r in enumerate(ws.iter_rows(min_row=2, values_only=True), 2):
            if any(v not in (None, '') for v in r):
                yield sheet, head, n, list(r)


def form(case_dir):
    unread, main, rest = [], [], []
    for sheet, head, n, row in rows_of(case_dir):
        if sheet == '基本':
            if row[0] in ('幅', '奥行', '天井高'):
                item = (sheet, n, '値', f'部屋の{row[0]}', row[1], row[2])
                (unread if '要確認' in str(row[1]) else main).append(item)
            continue
        basis = row[head.index('根拠')] if '根拠' in head else ''
        major, minor = FIELDS[sheet]
        if sheet == '開口' and row[head.index('種類')] != '入口':          # 主な値は入口の幅だけ
            major, minor = [], major + minor
        if sheet == '区画' and row[head.index('種類')] in ('通路', '倉庫'):
            major, minor = [], major + minor
        if sheet == 'カウンター':
            major = ['長さ']; minor = ['席数', *[k for k in minor if k != '席数']]
        if sheet == '造作':                                             # 形ごとに要る値だけ出す
            k = row[head.index('種類')]
            major = ['下がり'] if k in ('梁', '下がり天井') else ['膨らみ'] if k == '曲面壁' else []
            minor = ['x1', 'z1', 'x2', 'z2'] + (['厚み'] if k in ('斜め壁', '曲面壁', '梁') else [])
        for group, keys in zip((main, rest), (major, minor)):
            for k in keys:
                v = row[head.index(k)]
                item = (sheet, n, k, f'{label(sheet, head, row)}の{k}', v, basis)
                (unread if '要確認' in str(v) else group).append(item)

    seats = sum(int(float(row[head.index('席数')] or 0)) for sheet, head, n, row in rows_of(case_dir) if sheet in ('席', 'カウンター') and '要確認' not in str(row[head.index('席数')]))

    share = {}                                                         # 同じ名前の要確認は、1つの入力欄にまとめる
    for it in list(unread):
        name = str(it[4]).partition('：')[2].strip()
        if name in share:
            share[name][1].append([it[0], it[1], it[2]]); unread.remove(it)
        elif name:
            share[name] = (it, []); unread[unread.index(it)] = (*it[:3], name, *it[4:])
    more = {(it[0], it[1], it[2]): rest_ for it, rest_ in share.values()}

    def block(items):
        out = []
        for sheet, n, k, name, v, basis in items:
            bad = '要確認' in str(v)
            note = '<b>読めませんでした。実測か図面で確認して入力</b>' if bad else ('<i>仮の値</i>' if basis in ('仮定', '', None) else '')
            out.append(f'<label class="{"bad" if bad else ""}"><span>{html.escape(name)} {note}</span>'
                       f'<input inputmode="decimal" data-s="{sheet}" data-r="{n}" data-k="{k}" data-m="{html.escape(json.dumps(more.get((sheet, n, k), []), ensure_ascii=False))}" data-o="{"" if bad or v is None else v}" value="{"" if bad or v is None else v}" placeholder="{"要確認" if bad else ""}"></label>')
        return ''.join(out)
    pics = ''
    for f in sorted((case_dir / '01_図面').glob('*')):
        if f.suffix.lower() in ('.jpg', '.jpeg', '.png'):
            pics += f'<a><img src="data:image/{"png" if f.suffix.lower() == ".png" else "jpeg"};base64,{base64.b64encode(f.read_bytes()).decode()}" onclick="this.classList.toggle(\'z\')" alt="図面"></a>'
    page = f"""<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>寸法の確認</title><style>body{{margin:0;padding:12px;background:#faf8f4;color:#2a2520;font:16px/1.6 sans-serif;max-width:640px;margin:auto}}
label{{display:flex;justify-content:space-between;gap:8px;align-items:center;border-bottom:1px solid #e6ded0;padding:8px 0}}input{{width:7em;font-size:18px;padding:8px;text-align:right;border:1px solid #bbb;border-radius:8px}}
.bad{{background:#fff0e8}}b{{color:#b23a1d;font-size:12px;display:block}}i{{color:#8a6a3a;font-size:12px}}img{{width:100%;border:1px solid #ddd}}img.z{{width:250%}}div.p{{overflow:auto;max-height:60vh}}
button{{width:100%;padding:14px;font-size:17px;border:0;border-radius:24px;background:#2a2520;color:#fff;margin:14px 0}}textarea{{width:100%;height:90px}}summary{{padding:10px 0;font-weight:bold}}</style>
<h1>寸法の確認</h1><p>単位は mm。図面と違う所だけ直して、下のボタンを押してください。図はタップで拡大。</p><div class="p">{pics}</div>
<h2>① 読めなかった寸法（{len(unread)}）</h2>{block(unread) or '<p>ありません</p>'}
<h2>② 主な寸法</h2><p>席数は全部で <b style="display:inline">{seats}席</b>（違う時は③で直す）</p>{block(main)}
<details><summary>③ 位置などの細かい値（{len(rest)}）</summary>{block(rest)}</details>
<label><span>①②を図面と照らして確認した</span><input type="checkbox" id="c" style="width:26px;height:26px"></label>
<button id="go">回答をコピー</button><div id="m"></div><textarea id="o" readonly></textarea>
<script>
/* 触っている間だけ数える（60秒さわらない時間と、画面を閉じている時間は入れない） */
let sec=0,last=0,hit=Date.now();for(const e of ['pointerdown','keydown','scroll','input'])addEventListener(e,()=>hit=Date.now(),{{passive:true,capture:true}});
setInterval(()=>{{const n=performance.now();if(last&&!document.hidden&&Date.now()-hit<60000)sec+=Math.min((n-last)/1000,2);last=n}},1000);
go.onclick=()=>{{const all=[...document.querySelectorAll('input[data-s]')];
const empty=all.filter(e=>e.placeholder==='要確認'&&!e.value.trim());
const bad=all.filter(e=>e.value.trim()&&!/^-?[0-9]+(\\.[0-9]+)?$/.test(e.value.trim().replace(/,/g,'')));
if(empty.length){{m.textContent='読めなかった寸法が '+empty.length+' か所、未入力です';empty[0].scrollIntoView({{block:'center'}});return}}
if(bad.length){{m.textContent='数字以外が入っています';bad[0].closest('details')&&(bad[0].closest('details').open=true);bad[0].scrollIntoView({{block:'center'}});return}}
if(!c.checked){{m.textContent='確認のチェックを入れてください';return}}
o.value=JSON.stringify({{確認:true,秒:Math.round(sec),直し:all.filter(e=>e.value.trim().replace(/,/g,'')!==e.dataset.o).flatMap(e=>[[e.dataset.s,+e.dataset.r,e.dataset.k],...JSON.parse(e.dataset.m)].map(t=>[...t,+e.value.trim().replace(/,/g,'')]))}});
o.select();(navigator.clipboard?navigator.clipboard.writeText(o.value):Promise.reject()).then(()=>m.textContent='コピーしました。Claude に貼り付けてください').catch(()=>{{document.execCommand('copy');m.textContent='下の文字を全部コピーして貼り付けてください'}})}};
</script>"""
    (case_dir / '寸法確認.html').write_text(page, encoding='utf-8')
    return len(unread)


def kotae(case_dir, answer):
    from openpyxl import load_workbook
    case_dir = Path(case_dir).resolve()
    text = Path(answer).read_text(encoding='utf-8') if len(answer) < 300 and Path(answer).exists() else answer
    a = json.loads(text[text.index('{'):text.rindex('}') + 1])
    if not a.get('確認'):
        sys.exit('確認のチェックがありません')
    wb = load_workbook(case_dir / '表.xlsx')
    for sheet, n, key, value in a['直し']:
        ws = wb[sheet]
        head = [c.value for c in ws[1]]
        ws.cell(n, head.index(key) + 1).value = value
        if '根拠' in head:
            ws.cell(n, head.index('根拠') + 1).value = '現調' if sheet == '基本' else ws.cell(n, head.index('根拠') + 1).value
    wb.save(case_dir / '表.xlsx')
    left = [f'{s} {n}行目' for s, _, n, row in rows_of(case_dir) if any('要確認' in str(v) for v in row)]
    if left:
        form(case_dir)
        sys.exit('まだ要確認が残っています：' + '、'.join(left))
    if a.get('秒'):
        import jikan
        jikan.add(case_dir, '寸法確認', a['秒'], '確認画面が自動で計測')
    st = flow.state(case_dir); st['寸法確認待ち'] = False; flow.save(case_dir, st)
    print(f"寸法の確認を記録しました（直し {len(a['直し'])} か所）。次：python3 anken.py check cases/{case_dir.name} → draft")
