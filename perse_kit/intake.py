#!/usr/bin/env python3
"""案件の受け取り。

    python3 intake.py new 案件名        cases/案件名/ に標準の入れ物を作る（名前にお客様名は使わない）
    python3 intake.py check cases/案件名  足りないものと決められないことを出し、受付まとめ.md を作る
"""
import csv
import sys
from datetime import date
from pathlib import Path

KIT = Path(__file__).resolve().parent
# フォルダ, 表示名, 無いと決められないこと, 無いと作れないか
FOLDERS = [
    ('01_図面', '図面（平面図。できれば展開図）', '寸法・席数・開口部・カメラ位置。これが無いと着手できない', True),
    ('02_現調写真', '現調写真', '残すもの、梁・柱型、天井高、窓の見え方、今の仕上げ', False),
    ('03_希望デザイン写真', '希望デザイン写真', '雰囲気、色、素材の方向、照明の好み', False),
]
FILES = [
    ('04_要望メモ.md', '要望メモ', '何を優先するか、残すもの・変えるもの、席数の希望',
     '# 要望メモ（お客様名・店名は書かない）\n\n- 用途：\n- 席数の希望：\n- 残すもの：\n- 変えたいもの：\n- 雰囲気（和風／落ち着いた店舗／明るい住宅／高級感）：\n- 作ってほしい面：\n'),
    ('05_仕上げ指定.csv', '仕上げ指定', '品番と色。空欄は「未定」で描き、仕上げ表に赤字で出す', '部屋,部位,仕上げ,メーカー,品番,備考\n'),
    ('06_納期と公開可否.md', '納期と公開可否', '納期の確約、見本として公開してよいか。空欄は「公開不可」扱い', '- 納期（年-月-日）：\n- 公開可否（可／不可）：\n- 面数：\n- 昼夜2パターン（要／不要）：\n'),
]


def new(name):
    d = KIT / 'cases' / name
    for f, *_ in FOLDERS:
        (d / f).mkdir(parents=True, exist_ok=True)
    for f, _, _, body in FILES:
        if not (d / f).exists():
            (d / f).write_text(body, encoding='utf-8')
    print('→', d)


def filled(path, template):
    """ひな形のままなら未記入。"""
    if not path.exists():
        return False
    t = path.read_text(encoding='utf-8').strip()
    if path.suffix == '.csv':
        return len(t.splitlines()) > 1
    base = set(template.strip().splitlines())
    return any(l not in base for l in t.splitlines() if l.strip())


def fields(path):
    out = {}
    if path.exists():
        for l in path.read_text(encoding='utf-8').splitlines():
            if l.startswith('- ') and '：' in l:
                k, v = l[2:].split('：', 1); out[k.strip()] = v.strip()
    return out


def check(d):
    d = Path(d)
    if not d.is_dir():
        sys.exit(f'案件フォルダがありません：{d}')
    missing, have, stop = [], [], False
    for f, label, effect, must in FOLDERS:
        files = [p.name for p in sorted((d / f).glob('*')) if p.is_file()]
        if files:
            have.append(f'{label}：{len(files)}点')
        else:
            missing.append((label, effect)); stop |= must
    for f, label, effect, body in FILES:
        if filled(d / f, body):
            have.append(f'{label}：記入あり')
        else:
            missing.append((label, effect))
    memo, due = fields(d / '04_要望メモ.md'), fields(d / '06_納期と公開可否.md')
    make = memo.get('作ってほしい面') or '未指定 → 仮：入口全体、主な席、個室、水まわり（図面を見て確定）'
    rows = []
    csvp = d / '05_仕上げ指定.csv'
    if csvp.exists():
        rows = list(csv.DictReader(csvp.open(encoding='utf-8')))
    sys.path.insert(0, str(KIT / 'lib'))
    from finishes import Library
    lib = Library()
    unknown = [f"{r.get('メーカー', '')} {r['品番']}" for r in rows if r.get('品番') and r['品番'] != 'おまかせ' and not lib.find(r['品番'], r.get('メーカー') or None)]
    public = due.get('公開可否（可／不可）') or '不可（未回答）'
    md = [f'# 受付まとめ（{d.name}・{date.today().isoformat()}）', '',
          f"**{'着手できません：図面がありません' if stop else '着手できます'}**", '',
          f"- 納期：{due.get('納期（年-月-日）') or '未定'}　面数：{due.get('面数') or '未定'}　昼夜：{due.get('昼夜2パターン（要／不要）') or '未定'}　公開：{public}", '',
          '## 受け取ったもの', ''] + [f'- {x}' for x in have or ['なし']] + [
          '', '## 作る面', '', f'- {make}', '', '## 作らない面', '', '- 上に書いていない面。外観は、希望があるときだけ', '',
          '## 仮定（確認が取れるまで）', '',
          '- 天井高・建具や窓の高さ：図面や現調に無ければ仮の値を置き、図に「仮」と書く', '- 照明とコンセントの位置：仮', '- 品番の無い仕上げ：色だけ仮に当て「未定」と表示',
          '', '## 足りないもの → 無いと決められないこと', '', '| 足りないもの | 決められないこと |', '|---|---|'] + [f'| {a} | {b} |' for a, b in missing or [('なし', '-')]]
    md += ['', '## 要サンプル（未登録の品番）', ''] + ([f'- {u}：カタログの品番ページ、正面の見本写真、定規を当てた写真' for u in unknown] or ['- なし'])
    md += ['', '## 確認事項', '', '- 図面の寸法と現場が違う所は無いか', '- 変えてはいけない家具・設備は何か', '- パースの枚数と面の優先順位', '- 見本としての公開の可否（不可なら成果物を外に出さない）']
    (d / '受付まとめ.md').write_text('\n'.join(md) + '\n', encoding='utf-8')
    print('\n'.join(md))
    return 1 if stop else 0


if __name__ == '__main__':
    if len(sys.argv) != 3 or sys.argv[1] not in ('new', 'check'):
        sys.exit(__doc__)
    sys.exit(new(sys.argv[2]) if sys.argv[1] == 'new' else check(sys.argv[2]))
