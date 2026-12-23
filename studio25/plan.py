"""平面図（A3・1/50・300dpi）。寸法は studio.py の部屋に合わせる。"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

F = lambda s: ImageFont.truetype('/usr/share/fonts/opentype/ipafont-gothic/ipag.ttf', s)
W, H, K = 3508, 2480, 236.22                     # 1m = 20mm（1/50）
OX, OZ = 620, 480
P = lambda x, z: (round(OX + (x - 2.0) * K), round(OZ + (z - 1.0) * K))
im = Image.new('RGB', (W, H), 'white'); d = ImageDraw.Draw(im)
INK, THIN, WALL, RED = (25, 25, 25), (95, 95, 95), (70, 70, 70), (175, 40, 35)


def rect(x1, z1, x2, z2, fill=None, line=THIN, w=3, r=0):
    d.rounded_rectangle((*P(x1, z1), *P(x2, z2)), radius=r, fill=fill, outline=line, width=w)


def line(a, b, col=THIN, w=3):
    d.line((P(*a), P(*b)), fill=col, width=w)


def dash(a, b, col=THIN, w=2, step=0.09):
    n = max(1, int(max(abs(b[0]-a[0]), abs(b[1]-a[1])) / step))
    for i in range(0, n, 2):
        line((a[0]+(b[0]-a[0])*i/n, a[1]+(b[1]-a[1])*i/n), (a[0]+(b[0]-a[0])*(i+1)/n, a[1]+(b[1]-a[1])*(i+1)/n), col, w)


def circle(x, z, r, fill=None, line_=THIN, w=3):
    X, Y = P(x, z); R = r * K; d.ellipse((X-R, Y-R, X+R, Y+R), fill=fill, outline=line_, width=w)


def text(x, z, t, s=38, col=INK, bg=(255, 255, 255)):
    X, Y = P(x, z); f = F(s); tw = d.textlength(t, font=f)
    if bg:
        d.rectangle((X-tw/2-6, Y-s/2-4, X+tw/2+6, Y+s/2+6), fill=bg)
    d.text((X-tw/2, Y-s/2), t, font=f, fill=col)


# 床
rect(2.0, 1.0, 5.8, 7.6, fill=(244, 232, 214), line=None)
rect(3.72, 1.0, 5.8, 1.98, fill=(218, 214, 206), line=None)
for i in range(1, 25):                                       # 床板の向き
    x = 2.0 + i*0.152
    if x < 5.8:
        line((x, 3.0 if x < 3.72 else 2.0), (x, 7.6), (228, 213, 192), 2)
rect(2.2, 7.75, 5.6, 8.78, fill=(232, 218, 196), line=THIN)
for i in range(1, 23):
    line((2.2+i*0.152, 7.77), (2.2+i*0.152, 8.72), (205, 186, 160), 2)

# 壁
T = 0.12
for r in ((2-T, 1-T, 5.8+T, 1), (2-T, 1, 2, 7.6), (5.8, 1, 5.8+T, 7.6), (2-T, 7.6, 2.55, 7.75), (5.25, 7.6, 5.8+T, 7.75),
          (3.64, 1.0, 3.72, 3.0), (2.0, 2.92, 3.64, 3.0)):
    rect(*r, fill=WALL, line=WALL, w=1)
line((2.008, 4.55), (2.008, 7.6), (96, 112, 70), 12)        # アクセント壁

# 玄関ドア（外開き 900）
rect(4.05, 1-T, 4.95, 1.0, fill=(255, 255, 255), line=None)
line((4.05, 1-T), (4.05, 1-T-0.9), INK, 5)
X, Y = P(4.05, 1-T); R = 0.9*K; d.arc((X-R, Y-R, X+R, Y+R), 270, 360, fill=THIN, width=2)
line((3.72, 1.98), (5.8, 1.98), (150, 100, 60), 10)          # 上がり框
# 浴室ドア（内開き 750）
rect(3.64, 1.45, 3.72, 2.2, fill=(255, 255, 255), line=None)
line((3.64, 2.2), (2.89, 2.2), INK, 5)
X, Y = P(3.64, 2.2); R = 0.75*K; d.arc((X-R, Y-R, X+R, Y+R), 180, 270, fill=THIN, width=2)
# 掃き出し窓（引き違い）
rect(2.55, 7.6, 5.25, 7.75, fill=(255, 255, 255), line=INK, w=3)
line((2.55, 7.65), (3.95, 7.65), INK, 6); line((3.85, 7.70), (5.25, 7.70), INK, 6)
line((2.25, 7.52), (5.55, 7.52), THIN, 2)                    # カーテンレール
for x0 in (2.30, 5.10):
    for i in range(7):
        circle(x0+0.03+i*0.058, 7.53, 0.03, line_=(150, 130, 100), w=2)
# 手すり
line((2.2, 7.75), (2.2, 8.78), INK, 6); line((5.6, 7.75), (5.6, 8.78), INK, 6); line((2.2, 8.75), (5.6, 8.75), INK, 8)

# キッチン
rect(5.20, 2.15, 5.8, 3.95, fill=(255, 255, 255))
rect(5.30, 2.35, 5.70, 2.85, r=20); circle(5.66, 2.95, 0.025, fill=INK)
for z in (3.30, 3.66):
    circle(5.46, z, 0.13); circle(5.46, z, 0.06)
dash((5.52, 2.15), (5.52, 3.95))                             # 上の棚
rect(5.21, 4.05, 5.8, 4.65, fill=(255, 255, 255)); line((5.21, 4.05), (5.8, 4.65), (170, 170, 170), 2)
# 玄関の鏡
rect(5.765, 1.15, 5.8, 1.65, fill=(190, 205, 215), w=2)
# デスクと丸椅子
rect(2.05, 3.0, 3.60, 3.45, fill=(226, 196, 160)); circle(2.85, 3.72, 0.17, fill=(226, 196, 160))
# ベッド
rect(2.04, 4.85, 3.34, 6.95, fill=(226, 196, 160))
rect(2.08, 4.90, 3.30, 6.90, fill=(255, 255, 255), r=30)
for x in (2.40, 2.98):
    rect(x-0.24, 4.95, x+0.24, 5.27, r=30)
line((2.08, 5.50), (3.30, 5.50)); rect(2.09, 5.52, 3.30, 6.88, fill=(214, 218, 196), r=20)
# ラグ・座卓・座布団・一人掛け
rect(3.55, 5.0, 5.20, 6.85, fill=(232, 208, 194), r=10)
rect(4.06, 5.47, 4.70, 6.43, fill=(226, 196, 160), r=8)
rect(4.15, 4.91, 4.69, 5.45, fill=(236, 220, 170), r=40); rect(3.55, 6.18, 4.09, 6.72, fill=(246, 242, 232), r=40)
rect(4.49, 6.70, 5.11, 7.30, fill=(246, 242, 232), r=24); rect(4.97, 6.72, 5.09, 7.28, r=20)
for x in (4.52, 5.08):
    rect(x-0.035, 6.70, x+0.035, 7.28, fill=(226, 196, 160), w=2)
# 棚
rect(5.46, 4.95, 5.79, 6.60, fill=(226, 196, 160))
for z in (5.0, 6.55):
    for x in (5.49, 5.76):
        circle(x, z, 0.022, fill=INK)
# 植物・ランプ
for x, z, r in ((5.45, 7.30, 0.24), (2.30, 7.30, 0.21), (3.45, 4.75, 0.16), (2.55, 8.35, 0.18), (2.95, 8.48, 0.13), (5.15, 8.35, 0.20)):
    circle(x, z, r, line_=(70, 120, 60), w=3)
    for dx, dz in ((1, 0), (0.5, 0.87), (-0.5, 0.87), (-1, 0), (-0.5, -0.87), (0.5, -0.87)):
        line((x, z), (x+dx*r*0.85, z+dz*r*0.85), (70, 120, 60), 2)
circle(2.35, 4.62, 0.13); circle(2.35, 4.62, 0.04, fill=(240, 190, 90))
# 天井の照明
for x, z in ((4.6, 1.5), (4.5, 3.1), (2.9, 3.6)):
    circle(x, z, 0.07, line_=RED); line((x-0.05, z-0.05), (x+0.05, z+0.05), RED); line((x-0.05, z+0.05), (x+0.05, z-0.05), RED)
circle(4.38, 5.95, 0.17, line_=RED, w=4); circle(4.38, 5.95, 0.04, fill=RED, line_=RED)

# 部屋名
text(2.82, 1.55, '浴室（UB）', 46, bg=None); text(2.82, 1.80, '内部は未設計', 30, RED, bg=None)
text(5.20, 1.65, '玄関', 46, bg=None)
text(4.35, 2.55, 'キッチン', 46); text(5.50, 2.60, '流し', 28); text(5.50, 4.35, '冷蔵庫', 30)
text(2.82, 3.24, 'デスク 1,550×450', 30, bg=(226, 196, 160))
text(2.69, 6.10, 'ベッド台', 38, bg=(214, 218, 196)); text(2.69, 6.33, '1,300×2,100', 30, bg=(214, 218, 196))
text(4.38, 5.62, '座卓', 32, bg=(226, 196, 160)); text(5.63, 5.75, '棚', 34, bg=(226, 196, 160))
text(4.80, 7.02, '一人掛け', 28, bg=(246, 242, 232)); text(3.55, 7.30, '掃き出し窓 W2,700×H2,100', 30, bg=(244, 232, 214))
text(3.9, 8.20, 'バルコニー', 42, bg=(232, 218, 196))


def dim(a, b, t, vert=False, s=38):
    A, B = P(*a), P(*b)
    d.line((A, B), fill=INK, width=2)
    for x, y in (A, B):
        d.line((x-11, y+11, x+11, y-11), fill=INK, width=4)
    mx, my = (A[0]+B[0])/2, (A[1]+B[1])/2; f = F(s); tw = int(d.textlength(t, font=f))
    if vert:
        tx = Image.new('RGBA', (tw+8, s+8)); ImageDraw.Draw(tx).text((4, 0), t, font=f, fill=INK); tx = tx.rotate(90, expand=True)
        im.paste(tx, (int(mx-s-10), int(my-tw/2)), tx)
    else:
        d.text((mx-tw/2, my-s-10), t, font=f, fill=INK)


# 寸法：上（内法）
for a, b, t in ((2.0, 3.64, '1,640'), (3.64, 3.72, '80'), (3.72, 5.8, '2,080')):
    dim((a, -0.15), (b, -0.15), t, s=34 if t != '80' else 24)
dim((2.0, -0.45), (5.8, -0.45), '3,800', s=44)
# 左
for a, b, t in ((1.0, 2.92, '1,920'), (2.92, 3.0, '80'), (3.0, 7.6, '4,600')):
    dim((1.55, a), (1.55, b), t, True, 34 if t != '80' else 24)
dim((1.20, 1.0), (1.20, 7.6), '6,600', True, 44)
dim((1.55, 7.75), (1.55, 8.78), '1,030', True, 34)
# 右（キッチンまわり）
for a, b, t in ((1.0, 2.15, '1,150'), (2.15, 3.95, '1,800'), (3.95, 4.95, '1,000'), (4.95, 6.60, '1,650'), (6.60, 7.6, '1,000')):
    dim((6.30, a), (6.30, b), t, True, 34)
# 下（窓）
for a, b, t in ((2.0, 2.55, '550'), (2.55, 5.25, '2,700'), (5.25, 5.8, '550')):
    dim((a, 9.15), (b, 9.15), t, s=34)

# 右側の凡例
x, y = 2150, 150
def head(t):
    global y
    d.text((x, y), t, font=F(46), fill=INK); d.line((x, y+60, W-110, y+60), fill=INK, width=3); y += 86
def rows(items, step=54, s=34):
    global y
    for k, v in items:
        d.text((x, y), k, font=F(s), fill=INK); d.text((x+330, y), v, font=F(s), fill=INK); y += step

head('面積・高さ')
rows([('専有の内法', '25.1㎡（3,800×6,600）'), ('天井高', '2,400（仮）'), ('掃き出し窓', 'H2,100（仮）'), ('カウンター', 'キッチン H860／デスク H740'), ('座卓・ベッド台', 'H450／H220')])
y += 30; head('仕上げ（品番は未定）')
for col, k, v in (((176, 132, 96), '床', '古材風の床材（置き敷き）'), ((232, 227, 216), '壁', '既存の白いクロス'), ((128, 134, 104), 'アクセント壁', 'くすんだ緑のクロス 1面（左下）'),
                  ((148, 98, 60), '造作・扉', '古材／木目シート'), ((112, 106, 98), '玄関土間', '既存またはタイル調シート'), ((158, 112, 92), 'ラグ・布', 'テラコッタ、生成り、オリーブ')):
    d.rectangle((x, y, x+56, y+38), fill=col, outline=INK, width=2); d.text((x+76, y), k, font=F(34), fill=INK); d.text((x+400, y), v, font=F(34), fill=INK); y += 56
y += 30; head('照明（位置は仮）')
rows([('ペンダント', '座卓の上 1台'), ('ダウンライト', '玄関・キッチン・デスク 3台'), ('フロアランプ', 'ベッドの枕元 1台'), ('棚下灯', 'キッチンの棚の下')])
y += 30; head('確認すること')
for t in ('・実在の物件ではない仮プラン。現調の寸法で描き直す', '・柱型、梁、配管スペース、コンセント位置は未記入', '・玄関と浴室の建具の開き方は仮定',
          '・バルコニーは避難はしご、隔て板、排水口をふさがない', '・賃貸は原状回復できる材料にする（貸主に確認）'):
    d.text((x, y), t, font=F(34), fill=RED); y += 52

d.rectangle((60, 60, W-60, H-60), outline=INK, width=4)
d.rectangle((2150, H-260, W-60, H-60), outline=INK, width=4)
d.text((2190, H-230), '25㎡ワンルーム　平面図（仮プラン）', font=F(56), fill=INK)
d.text((2190, H-140), '縮尺 1/50（A3）　単位 mm　南＝図の下（窓側）', font=F(36), fill=INK)

out = Path(__file__).resolve().parent / 'out'; out.mkdir(exist_ok=True)
im.save(out / '平面図.png', dpi=(300, 300)); im.save(out / '平面図_A3.pdf', resolution=300)
print('ok')
