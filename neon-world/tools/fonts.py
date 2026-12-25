"""画面で使う字だけを抜き出した書体を作る。文言を変えたら実行する： python3 tools/fonts.py"""
from pathlib import Path
from fontTools import subset
root = Path(__file__).resolve().parent.parent
text = (root / 'index.html').read_text() + ''.join(p.read_text() for p in (root / 'src').rglob('*.ts'))
text += ''.join(map(chr, [*range(32, 127), *range(0x3041, 0x3097), *range(0x30a1, 0x30fb)])) + '0123456789０１２３ー・、。　「」'
for name, src in {'kagura': 'reggae-one/files/reggae-one-japanese-400-normal', 'kagura-latin': 'reggae-one/files/reggae-one-latin-400-normal', 'zen': 'zen-kaku-gothic-new/files/zen-kaku-gothic-new-japanese-500-normal', 'zen-latin': 'zen-kaku-gothic-new/files/zen-kaku-gothic-new-latin-500-normal'}.items():
    o = subset.Options(); o.flavor = 'woff2'; o.layout_features = ['*']
    f = subset.load_font(root / f'node_modules/@fontsource/{src}.woff2', o); s = subset.Subsetter(o); s.populate(text=text); s.subset(f)
    out = root / f'src/assets/{name}.woff2'; subset.save_font(f, out, o)
    print(out.name, out.stat().st_size, 'なし:', '' if 'latin' in name else ''.join(sorted({c for c in text if ord(c) > 126 and ord(c) not in f.getBestCmap()})))
