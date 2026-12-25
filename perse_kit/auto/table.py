"""案件の「表.xlsx」を作る・読む・確かめる。単位は mm。原点は平面図の北西（左上）角、x は東（右）、z は南（下）。"""
import json
from pathlib import Path

from openpyxl import Workbook, load_workbook
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.worksheet.datavalidation import DataValidation

try:
    import zosaku
except ImportError:
    import sys
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    import zosaku

ZONE_KINDS = ['客席', '個室', '半個室', '掘りごたつ', '座敷', 'トイレ', '厨房', '水まわり', '倉庫', '通路']
OPEN_KINDS = ['入口', '扉', '引戸', '窓', '開口']
BASIS = ['図面', '現調', '要望', '仮定']
DIRS = ['北', '南', '東', '西']
AXES = ['東西', '南北']
TABLE_KINDS = ['テーブル', '掘りごたつ', '座卓']
FIX_KINDS = ['便器', '手洗い', 'シンク', 'コンロ', '冷蔵庫', '棚', 'レジ']
DECOR_KINDS = ['掛け軸', '器棚', '植栽', '額']
MOODS = ['和風', '落ち着いた店舗', '明るい住宅', '高級感']
PARTS = ['床', '壁', '天井', '建具', 'カウンター', '腰']

SHEETS = {
    '基本': ['項目', '値', '根拠', 'メモ'],
    '区画': ['名前', '種類', 'x', 'z', '幅', '奥行', '床の高さ', '根拠'],
    '壁': ['名前', 'x1', 'z1', 'x2', 'z2', '高さ', '根拠'],
    '開口': ['壁', '種類', '始点', '幅', '下端', '上端', '根拠'],
    'カウンター': ['名前', 'x', 'z', '長さ', '奥行', '向き', '客側', '席数', '高さ', '根拠'],
    '席': ['名前', '種類', 'x', 'z', '幅', '奥行', '席数', '長手', '根拠'],
    '設備': ['種類', 'x', 'z', '背にする壁', '根拠'],
    '仕上げ': ['区画', '部位', '品番', 'メーカー', '根拠'],
    '画角': ['名前', '区画', 'カメラx', 'カメラz', '見るx', '見るz', '画角'],
    '小物': ['種類', 'x', 'z', '背にする壁', '根拠'],
    '造作': ['種類', 'x1', 'z1', 'x2', 'z2', '厚み', '下がり', '膨らみ', '根拠', '名前'],
}
OPTIONAL = {'造作'}                       # 前の版の表には無い
CHOICES = {('区画', '種類'): ZONE_KINDS, ('開口', '種類'): OPEN_KINDS, ('カウンター', '向き'): AXES, ('カウンター', '客側'): DIRS,
           ('席', '種類'): TABLE_KINDS, ('席', '長手'): AXES, ('設備', '種類'): FIX_KINDS, ('設備', '背にする壁'): DIRS,
           ('小物', '種類'): DECOR_KINDS, ('小物', '背にする壁'): DIRS, ('仕上げ', '部位'): PARTS, ('造作', '種類'): zosaku.KINDS}
NEW_LOOK = ['画づくり', 2, '']        # 新しい案件は版2の画づくり（飾りの追加、トイレの画角）。無い表は版1のまま
BASIC_KEYS = ['題名', '公開用の題名', '幅', '奥行', '天井高', '雰囲気', 'ひとこと', '外観', '看板']


def write(path, data):
    """data = {シート名: [行(list), …]} から表を作る。"""
    wb = Workbook(); wb.remove(wb.active)
    for name, head in SHEETS.items():
        ws = wb.create_sheet(name); ws.append(head)
        for c in ws[1]:
            c.font = Font(bold=True); c.fill = PatternFill('solid', fgColor='EDE6DA')
        for row in data.get(name, []):
            ws.append(list(row))
        for i, h in enumerate(head):
            col = chr(ord('A') + i)
            ws.column_dimensions[col].width = 14 if h not in ('値', 'メモ') else 34
            ch = CHOICES.get((name, h)) or (BASIS if h == '根拠' else None)
            if ch:
                dv = DataValidation(type='list', formula1='"' + ','.join(ch) + '"', allow_blank=True)
                ws.add_data_validation(dv); dv.add(f'{col}2:{col}200')
        ws.freeze_panes = 'A2'
    ws = wb.create_sheet('書き方')
    for line in HELP.split('\n'):
        ws.append([line])
    ws.column_dimensions['A'].width = 110
    for c in ws['A']:
        c.alignment = Alignment(wrap_text=True)
    Path(path).parent.mkdir(parents=True, exist_ok=True)
    wb.save(path)


HELP = """単位はすべて mm。平面図の左上（北西）の角が原点。x は右へ、z は下へ。
根拠は 図面／現調／要望／仮定 から選ぶ。仮定にした行は、提案書と図面に「仮」として残る。
基本：幅・奥行は外壁の内側の寸法。雰囲気は 和風／落ち着いた店舗／明るい住宅／高級感。外観は 要／不要。
区画：部屋や場所の四角。x,z は左上の角。床の高さは段上げ・座敷の高さ（無ければ0）。
壁：部屋の中の壁（外周の4面は自動。名前は 北・南・西・東）。高さが空欄なら天井まで。
開口：どの壁の、始点から何mmに、幅いくつ。始点は北壁・南壁なら西の端から、西壁・東壁なら北の端から。内壁は x1,z1 側から。
カウンター：x,z はカウンター本体の左上の角。向きは長い方向。客側は椅子を置く側。
席：x,z はテーブルの中心。長手はテーブルの長い方向。掘りごたつは床の高さ350前後の区画に置く。
設備・小物：x,z は中心。背にする壁は、背中を付ける方角。小物が空欄なら自動で控えめに置く。
仕上げ：区画に「全体」と書くと全部に当たる。品番が空欄なら雰囲気の見本（自-…）を当てる。未登録の品番は「要サンプル」で止まる。
画角：空欄なら自動で決める。
造作：斜め壁・曲面壁・梁は x1,z1→x2,z2 の線と厚み（梁は幅）。梁と下がり天井は「下がり」。曲面壁の膨らみは進む向きの右がプラス。
柱型・下がり天井・欠き（L字の角を落とす）は x1,z1 と x2,z2 が対角の角。斜め壁と曲面壁に名前を付けると、開口シートの「壁」に書ける（始点は壁の始点から。入口は外周だけ、曲面壁に引戸は不可）。"""


def num(v, sheet, row, key, errs, default=None):
    if v in (None, ''):
        if default is None:
            errs.append(f'{sheet} {row}行目：「{key}」が空欄')
            return 0.0
        return default
    try:
        return float(str(v).replace(',', ''))
    except ValueError:
        errs.append(f'{sheet} {row}行目：「{key}」が数値でない（{v}）')
        return 0.0


def read(path):
    """-> (案件の内容, エラー一覧)。エラーがあれば組み立てない。"""
    wb = load_workbook(path, data_only=True)
    raw, errs = {}, []
    for name, head in SHEETS.items():
        if name not in wb.sheetnames:
            if name in OPTIONAL:
                raw[name] = []; continue
            errs.append(f'シート「{name}」がありません'); raw[name] = []; continue
        it = wb[name].iter_rows(values_only=True)
        got = [str(h) if h is not None else '' for h in next(it, [])]
        rows = []
        for n, r in enumerate(it, 2):
            d = {h: (v.strip() if isinstance(v, str) else v) for h, v in zip(got, r)}
            if any(v not in (None, '') for v in d.values()):
                d['_行'] = n; rows.append(d)
        raw[name] = rows
        for h in head:
            if h not in got and (name, h) != ('造作', '名前'):          # 名前の列は後から足したもの
                errs.append(f'{name}：列「{h}」がありません')
    if errs:
        return None, errs

    unread = [f"要確認：{name} {r['_行']}行目の「{k}」" for name, rs in raw.items() for r in rs for k, v in r.items() if k != '_行' and '要確認' in str(v)]
    if unread:                                                     # 読めない寸法は推測せず、ここで止める
        return None, unread

    basic = {r['項目']: r.get('値') for r in raw['基本']}
    for k in ('題名', '幅', '奥行', '天井高'):
        if basic.get(k) in (None, ''):
            errs.append(f'基本：「{k}」が空欄')
    c = {'基本': basic, '根拠': {r['項目']: r.get('根拠') or '' for r in raw['基本']}}
    for k in ('幅', '奥行', '天井高'):
        c[k] = num(basic.get(k), '基本', k, '値', errs, default=None if basic.get(k) not in (None, '') else 0.0) / 1000
    c['雰囲気'] = basic.get('雰囲気') or '落ち着いた店舗'
    if c['雰囲気'] not in MOODS:
        errs.append(f"基本：雰囲気は {'／'.join(MOODS)} から（今：{c['雰囲気']}）")
    W, D, H = c['幅'], c['奥行'], c['天井高']
    if errs:
        return None, errs
    if not (2 <= W <= 40 and 2 <= D <= 40 and 2 <= H <= 5):
        return None, ['基本：幅・奥行は 2,000〜40,000、天井高は 2,000〜5,000（mm）']

    def rows(sheet, numbers, defaults=None, choices=None):
        out = []
        for r in raw[sheet]:
            d = dict(r); d['根拠'] = r.get('根拠') or ''
            for k in numbers:
                d[k] = num(r.get(k), sheet, r['_行'], k, errs, default=(defaults or {}).get(k))
                if k != '席数':
                    d[k] = d[k] / 1000 if k != '画角' else d[k]
            for k in choices or []:
                if d.get(k) not in CHOICES[(sheet, k)]:
                    errs.append(f"{sheet} {r['_行']}行目：「{k}」は {'／'.join(CHOICES[(sheet, k)])} から（今：{d.get(k)}）")
            out.append(d)
        return out

    c['区画'] = rows('区画', ['x', 'z', '幅', '奥行', '床の高さ'], {'床の高さ': 0}, ['種類'])
    c['壁'] = rows('壁', ['x1', 'z1', 'x2', 'z2', '高さ'], {'高さ': H * 1000})
    c['開口'] = rows('開口', ['始点', '幅', '下端', '上端'], {'下端': 0, '上端': 2000}, ['種類'])
    c['カウンター'] = rows('カウンター', ['x', 'z', '長さ', '奥行', '席数', '高さ'], {'高さ': 1000, '席数': 0}, ['向き', '客側'])
    c['席'] = rows('席', ['x', 'z', '幅', '奥行', '席数'], None, ['種類', '長手'])
    c['設備'] = rows('設備', ['x', 'z'], None, ['種類', '背にする壁'])
    c['仕上げ'] = rows('仕上げ', [], None, ['部位'])
    c['画角'] = rows('画角', ['カメラx', 'カメラz', '見るx', '見るz', '画角'], {'画角': 88})
    c['小物'] = rows('小物', ['x', 'z'], None, ['種類', '背にする壁'])
    c['造作'] = rows('造作', ['x1', 'z1', 'x2', 'z2', '厚み', '下がり', '膨らみ'], {'厚み': 100, '下がり': 0, '膨らみ': 0}, ['種類'])
    if errs:
        return None, errs
    errs += [f"造作 {r['_行']}行目（{r['種類']}）：{m}" for r in c['造作'] for m in [zosaku.check(r, W, D, H)] if m]

    names = [z['名前'] for z in c['区画']]
    if not names:
        errs.append('区画が1つもありません')
    errs += [f'区画：名前「{n}」が重複' for n in set(names) if names.count(n) > 1]
    for z in c['区画']:
        if z['x'] < -0.001 or z['z'] < -0.001 or z['x'] + z['幅'] > W + 0.001 or z['z'] + z['奥行'] > D + 0.001:
            errs.append(f"区画「{z['名前']}」が外壁からはみ出しています")
        if z['床の高さ'] > 0.45:
            errs.append(f"区画「{z['名前']}」：床の高さは 450 まで（3Dで上がれる高さ）")
    walls = {'北': (0, 0, W, 0), '南': (0, D, W, D), '西': (0, 0, 0, D), '東': (W, 0, W, D)}
    for w in c['壁']:
        if abs(w['x1'] - w['x2']) > 0.001 and abs(w['z1'] - w['z2']) > 0.001:
            errs.append(f"壁「{w['名前']}」：斜めの壁は「造作」シートの 斜め壁 に書く")
        if w['名前'] in walls:
            errs.append(f"壁「{w['名前']}」：名前が重複（北南西東は外周用）")
        walls[w['名前']] = (min(w['x1'], w['x2']), min(w['z1'], w['z2']), max(w['x1'], w['x2']), max(w['z1'], w['z2']))
    c['壁の線'] = walls
    named = {}
    for r in c['造作']:
        r['開口'] = []; n = r.get('名前')
        if n and (n in walls or n in named):
            errs.append(f"造作 {r['_行']}行目：名前「{n}」が重複")
        elif n:
            named[n] = r
    for o in [o for o in c['開口'] if o['壁'] in named]:                  # 斜め壁・曲面壁の開口は、その壁に持たせる
        r = named[o['壁']]
        m = zosaku.check_opening(r, o, H)
        if not m and any(o['始点'] < p['始点'] + p['幅'] - 0.001 and p['始点'] < o['始点'] + o['幅'] - 0.001 for p in r['開口']):
            m = '別の開口と重なっています'
        errs += [f"開口 {o['_行']}行目（{o['壁']}）：{m}"] if m else []
        r['開口'].append(o)
    c['開口'] = [o for o in c['開口'] if o['壁'] not in named]
    used = {}
    for o in c['開口']:
        if o['壁'] not in walls:
            errs.append(f"開口 {o['_行']}行目：壁「{o['壁']}」がありません"); continue
        x1, z1, x2, z2 = walls[o['壁']]; length = max(x2 - x1, z2 - z1)
        a, b = o['始点'], o['始点'] + o['幅']
        if a < -0.001 or b > length + 0.001:
            errs.append(f"開口 {o['_行']}行目：壁「{o['壁']}」（長さ {length * 1000:.0f}）からはみ出し")
        if not 0 <= o['下端'] < o['上端'] <= H + 0.001:
            errs.append(f"開口 {o['_行']}行目：下端・上端が天井高と合いません")
        for s, t in used.get(o['壁'], []):
            if a < t - 0.001 and b > s + 0.001:
                errs.append(f"開口 {o['_行']}行目：壁「{o['壁']}」の別の開口と重なっています")
        used.setdefault(o['壁'], []).append((a, b))
    if not any(o['種類'] == '入口' for o in c['開口']):
        errs.append('開口：種類「入口」がありません（3Dの出発点と入口の画角が決まりません）')
    for t in c['カウンター']:
        n = t['席数']
        if n and t['長さ'] / n < 0.5:
            errs.append(f"カウンター「{t['名前']}」：{n:.0f}席だと1席 {t['長さ'] / n * 1000:.0f}mm（500未満）")
    for r in c['仕上げ']:
        if r['区画'] != '全体' and r['区画'] not in names:
            errs.append(f"仕上げ {r['_行']}行目：区画「{r['区画']}」がありません")
    for r in c['画角']:
        if r['区画'] and r['区画'] not in names:
            errs.append(f"画角 {r['_行']}行目：区画「{r['区画']}」がありません")
    return (None if errs else c), errs


def assumptions(c):
    """根拠が「仮定」または空欄の項目を言葉にする（提案書・図面・受付に残す）。"""
    out = []
    for k in ('幅', '奥行', '天井高'):
        if c['根拠'].get(k) in ('仮定', ''):
            out.append(f"{k} {c[k] * 1000:,.0f}mm は仮定")
    if str(c['基本'].get('看板') or '') == '':
        out.append('看板の内容は未定（無地の看板を仮に表示）')

    def weak(r):
        return r['根拠'] in ('仮定', '')
    for z in c['区画']:
        if weak(z):
            out.append(f"区画「{z['名前']}」の大きさ・床の高さは仮定")
    for w in c['壁']:
        if weak(w):
            out.append(f"壁「{w['名前']}」の位置は仮定")
    for o in c['開口'] + [o for r in c.get('造作', []) for o in r['開口']]:
        if weak(o):
            out.append(f"{o['壁']}の壁の{o['種類']}（幅 {o['幅'] * 1000:,.0f}、下端 {o['下端'] * 1000:,.0f}、上端 {o['上端'] * 1000:,.0f}）は仮定")
    for key, label in (('カウンター', 'カウンター'), ('席', '席'), ('設備', '設備')):
        for r in c[key]:
            if weak(r):
                out.append(f"{label}「{r.get('名前') or r.get('種類')}」の位置と大きさは仮定")
    out += [f"{r['種類']}の位置と大きさは仮定（{zosaku.note(r)}）" for r in c.get('造作', []) if weak(r)]
    out += ['照明とコンセントの位置は仮定（提案用の自動配置）', '小物（掛け軸・器・植栽）は見せ方の提案で、工事には含まない']
    return out


if __name__ == '__main__':
    import sys
    case, errors = read(sys.argv[1])
    print('\n'.join(errors) if errors else json.dumps(case, ensure_ascii=False, default=str)[:2000])
