"""モデルから平面図を描く（1/50 相当の見やすさ）。"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import numpy as np
import studio as S

F = lambda s: ImageFont.truetype('/usr/share/fonts/opentype/ipafont-gothic/ipag.ttf', s)
K, OX, OZ = 210, 330, 200
P = lambda x, z: (OX + (x - 2.0) * K, OZ + (z - 1.0) * K)
im = Image.new('RGB', (1500, 2060), 'white'); d = ImageDraw.Draw(im)
name = {v: k for k, v in S.NAMES.items()}
items = [p for p in S.PRIMS if p[0] not in ('outside', 'lamps') and p[1] in ('box', 'rbx') and p[2][1] - p[3][1] < 1.0 and name[p[5]] not in ('floor', 'ceil', 'tile')]
for p in sorted(items, key=lambda p: p[2][1] + p[3][1]):
    c, h = np.array(p[2]), np.array(p[3])
    wall = name[p[5]] in ('wall', 'accent') and c[1] + h[1] > 1.9
    d.rectangle((*P(c[0]-h[0], c[2]-h[2]), *P(c[0]+h[0], c[2]+h[2])), fill=(90, 90, 90) if wall else (244, 240, 232), outline=(70, 70, 70), width=2)
for t, x, z in (('浴室（UB）', 2.45, 1.9), ('玄関', 4.35, 1.35), ('キッチン 1,800', 3.95, 2.9), ('冷蔵庫', 4.55, 4.25), ('デスク', 2.55, 3.55), ('ベッド台 1,300×2,100', 2.15, 5.95),
                ('座卓', 4.2, 5.85), ('一人掛け', 4.5, 7.25), ('棚', 5.45, 4.65), ('掃き出し窓 2,700', 3.35, 7.45), ('バルコニー', 3.45, 8.1)):
    X, Y = P(x, z); d.rectangle((X - 4, Y - 2, X + d.textlength(t, font=F(34)) + 4, Y + 38), fill='white'); d.text((X, Y), t, font=F(34), fill=(20, 20, 20))


def dim(a, b, t, vert=False):
    d.line((a, b), fill=(40, 40, 40), width=3)
    for x, y in (a, b):
        d.line((x - 10, y + 10, x + 10, y - 10), fill=(40, 40, 40), width=4)
    mx, my = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
    if vert:
        tw = int(d.textlength(t, font=F(40))) + 8
        tx = Image.new('RGBA', (tw, 48)); ImageDraw.Draw(tx).text((4, 0), t, font=F(40), fill=(20, 20, 20)); tx = tx.rotate(90, expand=True)
        im.paste(tx, (int(mx - 60), int(my - tw / 2)), tx)
    else:
        d.text((mx - d.textlength(t, font=F(40)) / 2, my - 48), t, font=F(40), fill=(20, 20, 20))


top, left, right = P(2, 1)[1] - 70, P(2, 1)[0] - 90, P(5.8, 1)[0] + 120
dim((P(2, 1)[0], top), (P(5.8, 1)[0], top), '3,800')
dim((left, P(2, 1)[1]), (left, P(2, 7.6)[1]), '6,600', True)
dim((left, P(2, 7.75)[1]), (left, P(2, 8.78)[1]), '約1,000', True)
for z0, z1, t in ((1.0, 2.95, '1,950'), (2.95, 7.6, '4,650')):
    dim((right, P(2, z0)[1]), (right, P(2, z1)[1]), t, True)
d.text((60, 1930), '25㎡ワンルーム 平面図（仮プラン）　内法 3,800×6,600＝25.1㎡　天井高 2,400（仮）　単位mm', font=F(36), fill=(20, 20, 20))
d.text((60, 1985), '※ 実在の物件ではありません。実際の部屋は現調の寸法で描き直します', font=F(32), fill=(180, 40, 40))
out = Path(__file__).resolve().parent / 'out'; out.mkdir(exist_ok=True)
im.save(out / '平面図.png'); print(out / '平面図.png')
