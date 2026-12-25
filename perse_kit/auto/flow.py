"""平日の夜だけで回すための流れ。受付 → 下書き表と寸法確認 → 粗い画でOK → 本番 → 修正 → 納品。

進み具合は cases/案件名/進行.json に残る。表を変えると、前に取ったOKは使えなくなる。
"""
import hashlib
import json
import os
import shutil
import subprocess
import sys
import time
from pathlib import Path

HERE = Path(__file__).resolve().parent
KIT = HERE.parent
sys.path[:0] = [str(HERE), str(KIT / 'lib'), str(KIT)]
import table  # noqa: E402

FREE, FEE = 2, 2000                    # 修正は2回まで込み。3回目以降は1回2,000円
RULE = f'修正は{FREE}回まで料金に含みます。{FREE + 1}回目からは1回 {FEE:,}円です（税込・税別：未定）。1回は、まとめて伝えていただいた1通分です。'
PARTS = ['床', '腰', '天井', '壁', 'カウンター', '建具']
NEEDS = [('図面か現調図', lambda d: any(f.is_file() for f in (d / '01_図面').glob('*'))),
         ('現場写真', lambda d: any(f.is_file() for f in (d / '02_現調写真').glob('*'))),
         ('希望の雰囲気の写真', lambda d: any(f.is_file() for f in (d / '03_希望デザイン写真').glob('*'))),
         ('仕上げの品番かサンプル（おまかせ可）', lambda d: _lines(d / '05_仕上げ指定.csv') > 1),
         ('席数と使い方', lambda d: _field(d / '04_要望メモ.md', '席数の希望') and _field(d / '04_要望メモ.md', '用途')),
         ('納期', lambda d: _field(d / '06_納期と公開可否.md', '納期（年-月-日）'))]


def _lines(p):
    return len(p.read_text(encoding='utf-8').strip().splitlines()) if p.exists() else 0


def _field(p, key):
    if not p.exists():
        return ''
    for line in p.read_text(encoding='utf-8').splitlines():
        if line.startswith(f'- {key}：'):
            return line.split('：', 1)[1].strip()
    return ''


def state(case_dir):
    f = Path(case_dir) / '進行.json'
    return json.loads(f.read_text(encoding='utf-8')) if f.exists() else {}


def save(case_dir, st):
    (Path(case_dir) / '進行.json').write_text(json.dumps(st, ensure_ascii=False, indent=1), encoding='utf-8')


def digest(case_dir):
    """表の中身（値）の指紋。"""
    from openpyxl import load_workbook
    wb = load_workbook(Path(case_dir) / '表.xlsx', data_only=True)
    text = json.dumps([[ws.title, [[str(v) for v in r] for r in ws.iter_rows(values_only=True) if any(v not in (None, '') for v in r)]]
                       for ws in wb if ws.title != '書き方'], ensure_ascii=False)
    return hashlib.sha256(text.encode()).hexdigest()[:16]


def anken(*args):
    r = subprocess.run([sys.executable, str(KIT / 'anken.py'), *args])
    if r.returncode and args[0] != 'kensa':
        sys.exit(f'{args[0]} で止まりました')


# ---------------------------------------------------------------- 下書きと OK
def draft(case_dir):
    case_dir = Path(case_dir).resolve()
    st = state(case_dir)
    if st.get('寸法確認待ち'):
        sys.exit('寸法の確認がまだです。寸法確認.html の回答を `anken.py kotae` で入れてください。')
    missing = [n for n, ok in NEEDS if not ok(case_dir)]
    if missing and '--不足を了承' not in sys.argv:
        sys.exit('資料が足りないので描き始めません：\n  ' + '\n  '.join(missing) + '\n（自分の工事などで先に描く時だけ --不足を了承 を付ける）')
    import render
    from anken import load, scene, names_of, log_time
    case_dir, case, out = load(case_dir)
    faces = [o for a in sys.argv if a.startswith('--面=') for o in a[4:].split(',') if o]     # 例：--面=客席（1面の依頼）
    if faces:
        have = [k for k, _ in names_of(scene(case_dir))]
        unknown = [o for o in faces if not any(o in k for k in have)]
        if unknown:
            sys.exit('その名前の面はありません：' + '、'.join(unknown) + '\nある面：' + '、'.join(k.split('_', 1)[1] for k in have))
    t = time.time()
    d = out / '下書き'
    shutil.rmtree(d, ignore_errors=True)
    render.render(case_dir, d, True, tuple(faces), modes=('day',))
    anken('zumen', str(case_dir))
    sheet, text = confirm_sheet(case_dir, case, out, missing)
    log_time(out, '下書き', time.time() - t)
    st.update({'下書き': digest(case_dir), 'OK': None, '不足を了承': missing, '面': faces})
    save(case_dir, st)
    print(f'→ {sheet}\n→ {text}\nお客様の返事がOKなら：python3 anken.py ok cases/{case_dir.name}')


def confirm_sheet(case_dir, case, out, missing):
    from PIL import Image, ImageDraw, ImageFont
    font = lambda n: ImageFont.truetype('/usr/share/fonts/opentype/ipafont-gothic/ipag.ttf', n)
    shots = sorted((out / '下書き').glob('*_昼.jpg'))
    plan = next(iter(sorted((out / '図面').glob('01_*.png'))), None)
    W, cw, ch = 1000, 480, 300
    rows = (len(shots) + 1) // 2
    ph = 0
    if plan:
        p = Image.open(plan).convert('RGB'); ph = int(p.height * (W - 40) / p.width)
    im = Image.new('RGB', (W, 110 + rows * (ch + 46) + ph + 40), (250, 248, 244)); d = ImageDraw.Draw(im)
    d.text((20, 16), '下書き（方向の確認用・粗い画）', font=font(34), fill=(42, 37, 32))
    d.text((20, 66), '色や質感は本番で整えます。部屋の形・席の位置・雰囲気をご確認ください。', font=font(22), fill=(110, 90, 70))
    for i, s in enumerate(shots):
        x, y = 20 + (i % 2) * (cw + 0), 110 + (i // 2) * (ch + 46)
        im.paste(Image.open(s).convert('RGB').resize((cw - 10, ch - 6)), (x, y))
        d.text((x, y + ch), f"{i + 1}．{s.stem.split('_', 1)[1].rsplit('_', 1)[0]}", font=font(24), fill=(42, 37, 32))
    if plan:
        im.paste(p.resize((W - 40, ph)), (20, 110 + rows * (ch + 46) + 10))
    sheet = out / '下書き' / '確認シート.jpg'
    im.save(sheet, quality=88)
    weak = [a for a in table.assumptions(case) if '小物' not in a and '照明' not in a]
    seats = sum(int(r['席数']) for r in case['席']) + sum(int(r['席数']) for r in case['カウンター'])
    from finishes import Library
    lib = Library()
    colors = []
    for part in ('床', '壁', 'カウンター'):
        row = next((r for r in case['仕上げ'] if r['部位'] == part and r.get('品番')), None)
        code = row['品番'] if row else json.loads((KIT / 'finishes' / 'presets.json').read_text(encoding='utf-8'))[case['雰囲気']][part]
        if part != 'カウンター' or case['カウンター']:
            colors.append(f"{part}：{lib.get(str(code))['シリーズ']}")
    due = _field(case_dir / '06_納期と公開可否.md', '納期（年-月-日）')
    text = ('下書きができました。次の4つを教えてください。\n'
            '1. 方向：部屋の形と席の並び、全体の雰囲気はこの方向でよいですか\n'
            f'2. 席数：{seats}席でよいですか\n'
            f"3. 仕上げの色：{'、'.join(colors)}。変えたい所はありますか\n"
            f"4. 納期：{due or '（未記入です。いつまでに必要ですか）'}{' でよいですか' if due else ''}\n\n"
            + ('仮に決めている所（分かれば教えてください）\n' + '\n'.join(f'・{a}' for a in weak) + '\n\n' if weak else '')
            + ('まだ頂いていない資料：' + '、'.join(missing) + '\n\n' if missing else '')
            + '「OK」のお返事をもらってから本番の画を描きます。下書きの段階の直しは、修正の回数に数えません。\n本番をお渡ししたあとの' + RULE + '\n')
    t = out / '下書き' / '確認文.txt'
    t.write_text(text, encoding='utf-8')
    return sheet, t


def ok(case_dir):
    case_dir = Path(case_dir).resolve()
    st = state(case_dir)
    if st.get('下書き') != digest(case_dir):
        sys.exit('下書きがまだ、または下書きのあとで表が変わっています。`anken.py draft` をやり直してください。')
    st['OK'] = st['下書き']
    save(case_dir, st)
    print(f'OKを記録しました。本番：python3 anken.py honban cases/{case_dir.name}')


def honban(case_dir):
    case_dir = Path(case_dir).resolve()
    st = state(case_dir)
    if not st.get('OK') or st['OK'] != digest(case_dir):
        sys.exit('下書きのOKがありません（または、OKのあとで表が変わりました）。`draft` → `ok` の順で進めてください。')
    anken('all', str(case_dir))
    (case_dir / '版').mkdir(exist_ok=True)
    shutil.copy2(case_dir / '表.xlsx', case_dir / '版' / '表_直前の納品.xlsx')
    st.update({'本番': digest(case_dir), '修正': [], '3Dが古い': False})
    save(case_dir, st)


# ---------------------------------------------------------------- 一言で直す
def parse(text, zones):
    """「掘りごたつの床をもっと暗く、壁を明るく」→ [(区画, 部位, 向き or 品番)]。分からなければ止まる。"""
    import re
    out, bad, before = [], [], '全体'
    for piece in [p for p in re.split(r'[、。，,]|そして|あと', text) if p.strip()]:
        part = next((p for p in PARTS if p in piece), None) or ('腰' if '腰壁' in piece else None) or ('建具' if '格子' in piece or '扉' in piece else None)
        named = next((z for z in sorted(zones, key=len, reverse=True) if z in piece and z != part), None)
        zone = named or ('全体' if '全' in piece else before)        # 同じ文の続きは、直前の部屋のこと
        before = zone
        code = re.search(r'(自-[^\s　にへ]+-\d+(?:[濃淡][1-3])?|[A-Z]{1,4}-?\d{2,5})', piece)
        op = code.group(1) if code else ('暗' if re.search('暗|濃|黒', piece) else '明' if re.search('明|薄|白', piece) else None)
        if not part or not op:
            bad.append(piece)
        else:
            out.append((zone, part, op, 'code' if code else 'tone'))
    if bad or not out:
        sys.exit('この言い方は自動では直せません：' + '／'.join(bad or [text]) +
                 '\n自動で分かるのは「（部屋名の）床・壁・腰・天井・カウンター・建具」を「暗く／明るく／品番に」。\nそれ以外は表を直してから `anken.py shusei cases/案件名 --記録="直した内容"`。')
    return out


def step(lib, code, maker, op):
    """今の見本色を同じ柄のまま1段だけ濃く（淡く）する。行き過ぎ（4段超）は None。"""
    import re
    m = re.match(r'^(自-.+?)(?:(濃|淡)([1-3]))?$', code)
    base, level = m.group(1), int(m.group(3) or 0) * (1 if m.group(2) == '濃' else -1)
    level += 1 if op == '暗' else -1
    if abs(level) > 3:
        return None
    return lib.get(base + (f"{'濃' if level > 0 else '淡'}{abs(level)}" if level else ''), maker)


def change_table(case_dir, orders):
    """表の「仕上げ」を書き換える。-> 変えた内容の文章。"""
    from openpyxl import load_workbook
    from finishes import Library
    os.environ['ANKEN_TABLE'], os.environ['ANKEN_MODE'] = str(case_dir / '表.xlsx'), 'night'
    case, errs = table.read(case_dir / '表.xlsx')
    lib = Library()
    from gen_scene import PRESET                                   # 表に指定が無い部位は、今の雰囲気の見本が基準
    wb = load_workbook(case_dir / '表.xlsx'); ws = wb['仕上げ']
    head = [c.value for c in ws[1]]
    col = {h: i for i, h in enumerate(head)}
    notes = []
    for zone, part, op, kind in orders:
        rows = [r for r in ws.iter_rows(min_row=2) if r[col['区画']].value == zone and r[col['部位']].value == part]
        if not rows and zone != '全体':
            rows_all = [r for r in ws.iter_rows(min_row=2) if r[col['区画']].value == '全体' and r[col['部位']].value == part]
        else:
            rows_all = rows
        row = rows_all[0] if rows_all else None
        code = str(row[col['品番']].value) if row and row[col['品番']].value else PRESET['木目' if part == '腰' else part]
        maker = (row[col['メーカー']].value or None) if row and row[col['品番']].value else None
        if kind == 'code':
            new = lib.get(op)                                       # 未登録は「要サンプル」で止まる
        else:
            if not code.startswith('自-'):
                sys.exit(f'{zone}の{part}は品番が指定されています（{code}）。指定品を見本色に勝手に替えません。替える品番を言ってください。')
            new = step(lib, code, maker, op)
            if not new:
                sys.exit(f'{zone}の{part}は、これ以上は{op}くできません（3段まで）。品番かサンプルをください。')
        if rows:
            r = rows[0]
            r[col['品番']].value, r[col['メーカー']].value, r[col['根拠']].value = new['品番'], new['メーカー'], '要望'
        else:
            v = {'区画': zone, '部位': part, '品番': new['品番'], 'メーカー': new['メーカー'], '根拠': '要望'}
            ws.append([v.get(h, '') for h in head])
        note = f"{zone}の{part}：{lib.get(code, maker)['シリーズ']} → {new['シリーズ']}"
        others = [r[col['区画']].value for r in ws.iter_rows(min_row=2) if zone == '全体' and r[col['部位']].value == part and r[col['区画']].value != '全体']
        if others:
            note += f"（個別に指定のある {'、'.join(others)} はそのまま）"
        notes.append(note)
    wb.save(case_dir / '表.xlsx')
    return notes


def seen(case_dir):
    """各画角から見えている素材の並び（直した面だけを選ぶため）。"""
    env = dict(os.environ, ANKEN_TABLE=str(case_dir / '表.xlsx'), ANKEN_MODE='night')
    r = subprocess.run([sys.executable, str(HERE / 'mieru.py')], env=env, capture_output=True, text=True, check=True)
    return json.loads(r.stdout.splitlines()[-1])


def shusei(case_dir, text):
    case_dir = Path(case_dir).resolve()
    st = state(case_dir)
    if not st.get('本番'):
        sys.exit('本番がまだです。下書きの段階の直しは、表を直して draft をやり直します（回数に数えません）。')
    record = next((a[len('--記録='):] for a in sys.argv if a.startswith('--記録=')), None)
    n = len(st.get('修正', [])) + 1
    if n > FREE and '--有料OK' not in sys.argv:
        sys.exit(f'これは{n}回目の修正です。{RULE}\nお客様に料金の了承をもらってから --有料OK を付けて実行してください。')
    from anken import load, log_time
    t = time.time()
    backup = case_dir / '版' / f'表_修正{n}の前.xlsx'
    backup.parent.mkdir(exist_ok=True)
    if record:
        base = case_dir / '版' / '表_直前の納品.xlsx'
        if not base.exists():
            sys.exit('直す前の表がありません')
        shutil.copy2(base, backup)
        new_table = (case_dir / '表.xlsx').read_bytes()
        shutil.copy2(base, case_dir / '表.xlsx'); before = seen(case_dir)
        (case_dir / '表.xlsx').write_bytes(new_table)
        notes = [record]
    else:
        shutil.copy2(case_dir / '表.xlsx', backup)
        before = seen(case_dir)
        case, _ = table.read(case_dir / '表.xlsx')
        notes = change_table(case_dir, parse(text, [z['名前'] for z in case['区画']]))
    after = seen(case_dir)
    case_dir, case, out = load(case_dir)
    faces = st.get('面') or []
    views = [v for v in after if after[v] != before.get(v) and (not faces or any(o in v for o in faces))]
    if not views:
        shutil.copy2(backup, case_dir / '表.xlsx')
        sys.exit('直しても、どの画にも見える変化がありません。表は元に戻し、回数にも数えません。')
    old = out / '版' / f'修正{n}の前'
    shutil.copytree(out / '昼夜', old, ignore=shutil.ignore_patterns('_work'), dirs_exist_ok=True)
    for v in set(before) - set(after):                              # 無くなった画角の古い画は残さない
        for f in (out / '昼夜').glob(f'{v}_*.jpg'):
            f.unlink()
    print('直す内容：' + '／'.join(notes) + f"\n描き直す面（{len(views)}／{len(after)}）：" + '、'.join(views), flush=True)
    anken('stills', str(case_dir), '--only=' + ','.join(views), *(['--draft'] if '--draft' in sys.argv else []))
    anken('zumen', str(case_dir))
    anken('teian', str(case_dir))
    shutil.copy2(case_dir / '表.xlsx', case_dir / '版' / '表_直前の納品.xlsx')
    st.setdefault('修正', []).append({'回': n, '内容': notes, '面': views, '料金': 0 if n <= FREE else FEE, '秒': round(time.time() - t)})
    st.update({'本番': digest(case_dir), 'OK': digest(case_dir), '3Dが古い': True})
    save(case_dir, st)
    log_time(out, f'修正{n}', time.time() - t)
    print(f"修正{n}回目が終わりました（{'料金内' if n <= FREE else f'有料 {FEE:,}円'}・込みの残り {max(FREE - n, 0)}回）。3Dは nouhin の時にまとめて直します。")


# ---------------------------------------------------------------- 納品
def nouhin(case_dir):
    case_dir = Path(case_dir).resolve()
    st = state(case_dir)
    if not st.get('本番') or st['本番'] != digest(case_dir):
        sys.exit('本番のあとで表が変わっています。`shusei` か `draft`→`ok`→`honban` を通してください。')
    from anken import load, scene, names_of, log_time
    case_dir, case, out = load(case_dir)
    t = time.time()
    if st.get('3Dが古い') and not st.get('面'):
        anken('walk', str(case_dir), *(['--draft'] if '--draft' in sys.argv else []))
        st['3Dが古い'] = False; save(case_dir, st)
    anken('teian', str(case_dir))
    r = subprocess.run([sys.executable, str(KIT / 'anken.py'), 'kensa', str(case_dir)])
    dst = out / '納品'
    shutil.rmtree(dst, ignore_errors=True)
    mine, pub = dst / 'お客様用', dst / '公開用'
    mine.mkdir(parents=True); pub.mkdir()
    for src, to in ((out / '提案', mine), (out / '図面' / '図面セット.pdf', mine), *([] if st.get('面') else [(out / '3D' / '3Dと静止画.html', mine)]), (out / '提案_公開用', pub)):
        for f in ([src] if src.is_file() else sorted(src.glob('*'))):
            shutil.copy2(f, to / f.name)
    for f in sorted((out / '昼夜').glob('*.jpg')):
        if st.get('面') and not any(o in f.stem for o in st['面']):
            continue
        shutil.copy2(f, mine / f.name); shutil.copy2(f, pub / f.name)
    import kinshi
    _, hits = kinshi.scan(sorted(pub.glob('*')), kinshi.words(case_dir))
    if hits:
        shutil.rmtree(pub)
        sys.exit('公開用に禁止語が残っているので、公開用を作りません：\n  ' + '\n  '.join(hits))
    log_time(out, '納品', time.time() - t)
    print(f'→ {mine}\n→ {pub}（禁止語 {len(kinshi.words(case_dir))}語で照合・該当0。画に写る文字は目で確認）' + ('\n点検に要確認があります：out の 点検結果.md' if r.returncode else ''))
