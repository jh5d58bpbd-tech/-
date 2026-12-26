"""画面で使う字だけを抜き出した書体を作る。文言を変えたら実行する： python3 tools/fonts.py"""
from pathlib import Path
from fontTools import subset, ttLib
from fontTools.merge import Merger
import tempfile, re
root = Path(__file__).resolve().parent.parent
text = (root / 'index.html').read_text() + ''.join(p.read_text() for p in (root / 'src').rglob('*.ts'))
text += ''.join(map(chr, [*range(32, 127), *range(0x3041, 0x3097), *range(0x30a1, 0x30fb)])) + 'ー・、。　「」…／（）！？'
want = {ord(c) for c in text if ord(c) >= 32}
for name, fam, wt in (('kaisei', 'kaisei-decol', 400), ('zen', 'zen-kaku-gothic-new', 500)):
    d = root.parent / f'vasuto-2d/node_modules/@fontsource/{fam}/files'; parts = []; left = set(want); tmp = Path(tempfile.mkdtemp())
    for f in sorted(d.glob(f'{fam}-*-{wt}-normal*.woff2'), key=lambda f: ('latin' not in f.name, f.name)):
        o = subset.Options(); o.layout_features = []; o.drop_tables += ['vhea', 'vmtx', 'VORG', 'GSUB', 'GPOS', 'GDEF', 'BASE']; o.hinting = False; t = subset.load_font(f, o); have = left & set(t.getBestCmap())
        if not have: continue
        s = subset.Subsetter(o); s.populate(unicodes=have); s.subset(t); t.flavor = None; p = tmp / f'{len(parts)}.ttf'; t.save(p); parts.append(str(p)); left -= have
    m = Merger().merge(parts); m.flavor = 'woff2'; out = root / f'src/font/{name}.woff2'; m.save(out); print(name, len(parts), out.stat().st_size, 'なし:', ''.join(map(chr, sorted(c for c in left if c > 126))))
