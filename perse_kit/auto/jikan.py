"""人の作業時間を案件ごとに集めて、料金と釣り合うかを出す。測っていない時間は「未計測」と書き、推測で埋めない。

記録は2つから入る：寸法確認.html の回答に付く秒数（自動）と、作業タイマー.html の「記録をコピー」。
"""
import json
import re
from datetime import datetime
from pathlib import Path

GROUPS = {'表入力': ('受付・資料確認', '表入力', '表・寸法確認'), '確認': ('寸法確認', '画の確認'), 'やり取り': ('お客様とのやり取り', '修正の指示', '納品')}
PRICES = [('1面（修正2回込み）', 9800), ('4面', 32000), ('差し替え1案', 3980), ('差し替え4案', 12000)]


def load(case_dir):
    f = Path(case_dir) / '人の時間.json'
    return json.loads(f.read_text(encoding='utf-8')) if f.exists() else {'料金': None, '希望時給': None, '記録': []}


def save(case_dir, d):
    (Path(case_dir) / '人の時間.json').write_text(json.dumps(d, ensure_ascii=False, indent=1), encoding='utf-8')


def add(case_dir, kind, sec, how, at=None):
    d = load(case_dir); at = at or datetime.now().isoformat(timespec='seconds')
    row = {'種類': kind, '秒': int(sec), '測り方': how, '時刻': at}
    if row not in d['記録']:                                      # 同じ記録を二度貼っても増えない
        d['記録'].append(row)
    save(case_dir, d)


def paste(case_dir, text):
    """作業タイマーのコピーを読む。-> 読めた行数"""
    n = 0; known = {k for g in GROUPS.values() for k in g}
    m = re.search(r'料金:(\d+)', text); w = re.search(r'希望時給:(\d+)', text)
    d = load(case_dir)
    d['料金'] = int(m[1]) if m else d['料金']; d['希望時給'] = int(w[1]) if w else d['希望時給']; save(case_dir, d)
    for line in text.splitlines():
        r = re.match(r'\s*(.+?),([^,]+),(\d+)秒\s*$', line)
        if r and r[2] in known:
            add(case_dir, r[2], int(r[3]), 'タイマー', r[1]); n += 1
    return n


def hm(s):
    return f'{int(s) // 60}分{int(s) % 60:02d}秒'


def report(case_dir, out):
    d = load(case_dir); sums = {}
    for r in d['記録']:
        g = next((g for g, ks in GROUPS.items() if r['種類'] in ks), '確認'); sums[g] = sums.get(g, 0) + r['秒']
    total = sum(sums.values()); want, price = d['希望時給'], d['料金']
    missing = [g for g in GROUPS if g not in sums]
    L = [f'# 人の作業時間の記録（{Path(case_dir).resolve().name}）', '', '| 作業 | 時間 |', '|---|---|'] + [f'| {g} | {hm(sums[g]) if g in sums else "未計測"} |' for g in GROUPS]
    L += [f'| 合計 | {hm(total) if total else "未計測"}{"（未計測の作業があり、実際はもっと長い）" if missing and total else ""} |', '', '## 料金と合うか', '']
    if missing or not price:
        L.append('**まだ言えない。** ' + ('未計測：' + '、'.join(missing) + '。' if missing else '') + ('' if price else '商品（料金）が未記入。'))
    else:
        rate = price / (total / 3600)
        L.append(f'料金 {price:,}円 ÷ 人の時間 {hm(total)} ＝ **1時間あたり {rate:,.0f}円**（経費・税を引く前）')
        L.append(f'希望の時給 {want:,}円 に対して：**{"合う" if rate >= want else "合わない"}**' if want else '希望の時給は不明（作業タイマーに入れると、合うかどうかが出る）')
    L += ['', '## 1件にかけてよい人の時間の上限', '', '| 商品 | 料金 | 時給2,000円なら | 3,000円なら | 5,000円なら |' + (f' {want:,}円なら |' if want else ''), '|---|---|---|---|---|' + ('---|' if want else '')]
    L += [f'| {n} | {p:,}円 |' + ''.join(f' {p / w * 60:,.0f}分 |' for w in (2000, 3000, 5000, *([want] if want else []))) for n, p in PRICES]
    L += ['', '## 記録', ''] + ([f"- {r['時刻']}　{r['種類']}　{hm(r['秒'])}（{r['測り方']}）" for r in d['記録']] or ['- まだありません'])
    p = Path(out) / '人の作業時間.md'; p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text('\n'.join(L) + '\n', encoding='utf-8')
    print('\n'.join(L[:16])); print('→', p)
