"""素材を、ゲームで使う大きさの webp にそろえる： python tools/pack.py 作業フォルダ"""
import sys, json, shutil
from pathlib import Path
from PIL import Image
S = Path(sys.argv[1]); out = Path(__file__).resolve().parent.parent / 'src/art'; out.mkdir(parents=True, exist_ok=True)
def put(src, name, q=88, k=1.0, rgb=False):
    im = Image.open(src); im = im.convert('RGB' if rgb else 'RGBA')
    if k != 1: im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    im.save(out / f'{name}.webp', quality=q, method=5, alpha_quality=92, exact=True)
A = S / 'v2/art'
if (A / 'front.webp').exists(): shutil.copy(A / 'front.webp', out / 'front.webp')
for n in ('eki', 'syo', 'oku', 'd1', 'd2', 'd3'):
    for s in ('', '_n'): shutil.copy(A / f'{n}{s}.webp', out / f'{n}{s}.webp')
for f in A.glob('*.png'): put(f, f.stem, 84 if f.stem.startswith('sky') else 86, rgb=f.stem.startswith('sky'))
C = S / 'v2/ch'
rig = json.loads((C / 'rig.json').read_text())
for n, r in rig.items():
    r['w'] = r['size'][0] if n == 'x' else r.get('w'); put(C / f'{n}.png', 'c_' + n, 92); put(C / f'{n}_f.png', f'c_{n}_f', 95); put(C / f'{n}_p.png', 'p_' + n, 86)
# 八番目の人は、会うまで影だけ。横顔の切り抜きから作る
f = Image.open(S / 'cut2/f08.png').convert('RGBA'); a = f.getchannel('A'); b = a.getbbox(); w = 300; cx = (b[0] + b[2]) // 2; a = a.crop((cx - w // 2, b[1] - 34, cx + w // 2, b[1] - 34 + w)).resize((320, 320), Image.LANCZOS)
g = Image.linear_gradient('L').resize((320, 320)); im = Image.merge('RGB', [g.point(lambda v, k=k: int(k[0] + (k[1] - k[0]) * v / 255)) for k in ((70, 150), (58, 92), (150, 160))]); im.paste((13, 11, 44), (0, 0), a); im.save(out / 'p_shade.webp', quality=86)
(out / 'rig.json').write_text(json.dumps(rig, separators=(',', ':')))
for n in ('npc1', 'npc2', 'npc3'): put(S / f'npc/{n}.png', n, 90)
print(sum(f.stat().st_size for f in out.iterdir()) / 1e6, 'MB')
