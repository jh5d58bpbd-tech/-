#!/usr/bin/env python3
"""新しい案件を、表の数値だけから出す（コードは直さない）。

    python3 anken.py new 案件名            cases/案件名/ に表.xlsx と受け取り用の入れ物を作る（名前にお客様名は使わない）
    python3 anken.py check cases/案件名     表の間違い、足りない資料、仮定を 受付まとめ.md に出す
    python3 anken.py all cases/案件名       静止画 → 図面 → 3D → 提案書 → 点検（--draft で粗く早く）
    python3 anken.py stills|zumen|walk|teian|kensa cases/案件名      1段階だけ

平日の夜の流れ（依頼の流れ.md）
    python3 anken.py shitagaki cases/案件名 下書き.json   図面を読んだ下書きから 表.xlsx と 寸法確認.html を作る
    python3 anken.py kotae cases/案件名 回答.txt          寸法確認の回答を表に入れる
    python3 anken.py draft|ok|honban cases/案件名         粗い画で確認 → OK → 本番
    python3 anken.py shusei cases/案件名 "床をもっと暗く"   直した面だけ描き直す（3回目からは --有料OK）
    python3 anken.py nouhin cases/案件名                 お客様用と公開用に分けて納品
    python3 anken.py jikan cases/案件名 [記録.txt]        人の作業時間を集計し、料金と合うかを出す（記録.txt＝作業タイマーのコピー）
1面だけの依頼は draft に --面=客席 を付ける（本番もその面だけ。3Dは作らない）。
差し替えの画を cases/案件名/差し替え/ に置くと、お客様用の提案書に比較が入る（採用.txt に採用案の名前）。
出力は out/案件名/。作業時間は out/案件名/作業時間.json。
"""
import json
import os
import sys
import time
from pathlib import Path

KIT = Path(__file__).resolve().parent
sys.path[:0] = [str(KIT / 'auto'), str(KIT / 'lib'), str(KIT)]
import table  # noqa: E402

SAMPLE = {   # ひな形の中身（記入例。すべて架空の値で、根拠は「仮定」）
    '基本': [['題名', '（例）飲食店 内装のご提案', '仮定'], ['公開用の題名', '飲食店 内装の提案例', '仮定'], ['幅', 6000, '仮定'], ['奥行', 5000, '仮定'], ['天井高', 2500, '仮定'],
           ['雰囲気', '落ち着いた店舗', '仮定'], ['ひとこと', '', '仮定'], ['外観', '要', '仮定'], ['看板', '', '仮定'], table.NEW_LOOK],
    '区画': [['客席', '客席', 0, 0, 6000, 5000, 0, '仮定']],
    '開口': [['南', '入口', 4400, 1000, 0, 2100, '仮定'], ['南', '窓', 800, 2400, 900, 2100, '仮定']],
    '席': [['卓1', 'テーブル', 2000, 2500, 700, 700, 2, '東西', '仮定']],
}


def load(case_dir):
    case_dir = Path(case_dir).resolve()
    if not (case_dir / '表.xlsx').exists():
        sys.exit(f'表がありません：{case_dir / "表.xlsx"}')
    case, errs = table.read(case_dir / '表.xlsx')
    if errs:
        sys.exit('表に直す所があります：\n  ' + '\n  '.join(errs))
    return case_dir, case, KIT / 'out' / case_dir.name


def scene(case_dir):
    os.environ.update(ANKEN_TABLE=str(case_dir / '表.xlsx'), ANKEN_MODE='night')
    import gen_scene
    return gen_scene


def wanted(case_dir):
    """依頼された面（進行.json の「面」）。空なら全部。"""
    f = case_dir / '進行.json'
    return json.loads(f.read_text(encoding='utf-8')).get('面') or [] if f.exists() else []


def names_of(S, case_dir=None):
    only = wanted(case_dir) if case_dir else []
    keys = [k for k in sorted(S.VIEWS) if not only or any(o in k for o in only)]
    return [(k, k.split('_', 1)[1]) for k in keys]


def log_time(out, step, sec):
    out.mkdir(parents=True, exist_ok=True)
    f = out / '作業時間.json'
    d = json.loads(f.read_text(encoding='utf-8')) if f.exists() else {}
    d[step] = round(sec, 1)
    f.write_text(json.dumps(d, ensure_ascii=False, indent=1), encoding='utf-8')


def new(name):
    import intake
    intake.new(name)
    d = KIT / 'cases' / name
    if not (d / '表.xlsx').exists():
        table.write(d / '表.xlsx', SAMPLE)
    if not (d / '禁止語.txt').exists():
        (d / '禁止語.txt').write_text('# お客様名、店名、会社名、住所を1行に1つ。このファイルは成果物にも公開の場所にも入れない\n', encoding='utf-8')
    print('→', d / '表.xlsx', '（記入例が入っています。全部書き換えてください）')


def check(case_dir):
    import intake
    import kinshi
    d = Path(case_dir).resolve()
    stop = intake.check(d)
    md = (d / '受付まとめ.md').read_text(encoding='utf-8')
    case, errs = table.read(d / '表.xlsx') if (d / '表.xlsx').exists() else (None, ['表.xlsx がありません'])
    md += '\n## 表（表.xlsx）\n\n' + ('\n'.join(f'- 直す所：{e}' for e in errs) if errs else '- 組み立てられます') + '\n'
    if case:
        md += '\n## 表の中で仮定にしている項目\n\n' + '\n'.join(f'- {x}' for x in table.assumptions(case)) + '\n'
    from finishes import Library
    lib, unknown = Library(), []
    for r in (case or {}).get('仕上げ', []):
        if r.get('品番'):
            try:
                lib.get(str(r['品番']))
            except (Exception, SystemExit):
                unknown.append(f"{r.get('メーカー') or ''} {r['品番']}".strip())
    if unknown:
        md += '\n## 要サンプル（表にある未登録の品番。これがあると描けません）\n\n' + '\n'.join(f'- {u}' for u in unknown) + '\n'
        errs = errs + ['未登録の品番があります']
    md += f"\n## 禁止語\n\n- {len(kinshi.words(d))} 語" + ('' if kinshi.words(d) else '　← お客様名・店名・住所を 禁止語.txt に書いてください') + '\n'
    (d / '受付まとめ.md').write_text(md, encoding='utf-8')
    print(md.split('## 表（表.xlsx）')[1])
    return 1 if errs or stop else 0


def stills(case_dir, draft):
    case_dir, case, out = load(case_dir)
    import render
    t = time.time()
    only = tuple(o for x in sys.argv if x.startswith('--only=') for o in x[7:].split(',') if o)     # 例：--only=カウンター席,半個室
    only = only or tuple(wanted(case_dir))
    times = render.render(case_dir, out / '昼夜', draft, only)
    if only and (out / '描画時間.json').exists():
        times = {**json.loads((out / '描画時間.json').read_text(encoding='utf-8')), **times}
    log_time(out, '静止画', time.time() - t)
    (out / '描画時間.json').write_text(json.dumps(times, ensure_ascii=False, indent=1), encoding='utf-8')


def zumen(case_dir, draft):
    case_dir, case, out = load(case_dir)
    import zu as Z
    t = time.time()
    Z.run(scene(case_dir), case_dir.name, out / '図面')
    log_time(out, '図面', time.time() - t)


def walk(case_dir, draft):
    case_dir, case, out = load(case_dir)
    import walk3d as Wk
    S = scene(case_dir)
    stills_ = [(f'{t}（{m}）', out / '昼夜' / f'{k}_{m}.jpg') for k, t in names_of(S, case_dir) for m in '昼夜']
    stills_ = [(t, p) for t, p in stills_ if p.exists()]
    t = time.time()
    Wk.run(case_dir, out / '3D', draft, '--pack' in sys.argv, stills_)
    log_time(out, '3D', time.time() - t)


def teian(case_dir, draft):
    case_dir, case, out = load(case_dir)
    import importlib.util
    spec = importlib.util.spec_from_file_location('teiansho', KIT / 'auto' / 'teiansho.py')
    T = importlib.util.module_from_spec(spec); spec.loader.exec_module(T)
    import kinshi
    S = scene(case_dir)
    names = names_of(S, case_dir)
    missing = [f'{k}_{m}.jpg' for k, _ in names for m in '昼夜' if not (out / '昼夜' / f'{k}_{m}.jpg').exists()]
    if missing:
        sys.exit('静止画がありません（先に stills）：' + '、'.join(missing[:4]))
    ws = kinshi.words(case_dir)
    t = time.time()
    plan = next(iter(sorted((out / '図面').glob('01_*.png'))), None)
    T.build(S, case, out / '昼夜', names, plan, out / '提案', False, ws, case_dir)
    T.build(S, case, out / '昼夜', names, plan, out / '提案_公開用', True, ws)
    log_time(out, '提案書', time.time() - t)


def kensa(case_dir, draft):
    case_dir, case, out = load(case_dir)
    import kensa as K
    t = time.time()
    ng = K.run(scene(case_dir), case, case_dir, out, bool(wanted(case_dir)))
    log_time(out, '点検', time.time() - t)
    return ng


def main():
    a = [x for x in sys.argv[1:] if not x.startswith('--')]
    if a[:1] == ['jikan'] and len(a) in (2, 3):
        import jikan
        d = Path(a[1]).resolve()
        if not d.is_dir():
            sys.exit(f'案件がありません：{d}')
        if len(a) == 3:
            t = Path(a[2]).read_text(encoding='utf-8') if len(a[2]) < 300 and Path(a[2]).is_file() else a[2]
            print('読み込んだ記録', jikan.paste(d, t), '件')
        return jikan.report(d, KIT / 'out' / d.name)
    if a[:1] and a[0] in ('shitagaki', 'kotae', 'draft', 'ok', 'honban', 'shusei', 'nouhin'):
        import flow
        need = {'shitagaki': 3, 'kotae': 3}.get(a[0], 2)
        if a[0] == 'shusei' and len(a) == 2 and any(x.startswith('--記録=') for x in sys.argv):
            a.append('')
        elif a[0] == 'shusei':
            need = 3
        if len(a) != need:
            sys.exit(__doc__)
        if a[0] in ('shitagaki', 'kotae'):
            import yomitori
            return getattr(yomitori, a[0])(a[1], a[2])
        return getattr(flow, a[0])(*a[1:])
    if len(a) != 2 or a[0] not in ('new', 'check', 'all', 'stills', 'zumen', 'walk', 'teian', 'kensa'):
        sys.exit(__doc__)
    cmd, target = a
    draft = '--draft' in sys.argv
    if cmd == 'new':
        return new(target)
    if cmd == 'check':
        sys.exit(check(target))
    if cmd == 'all':
        import subprocess
        t = time.time()
        steps = [s for s in ('stills', 'zumen', 'walk', 'teian', 'kensa') if not (s == 'walk' and wanted(Path(target).resolve()))]
        for step in steps:                                                  # 段階ごとに別のプロセスで動かす
            r = subprocess.run([sys.executable, __file__, step, target] + (['--draft'] if draft else []))
            if r.returncode and step != 'kensa':
                sys.exit(f'{step} で止まりました')
        _, _, out = load(target)
        log_time(out, '合計', time.time() - t)
        return
    ng = {'stills': stills, 'zumen': zumen, 'walk': walk, 'teian': teian, 'kensa': kensa}[cmd](target, draft)
    if ng:
        sys.exit(1)


if __name__ == '__main__':
    main()
