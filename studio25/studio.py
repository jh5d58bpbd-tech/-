"""25㎡ワンルーム（0LDK）。オリジナルの仮プラン。単位 m、x=東、y=上、z=南（窓側）。"""
import math
import random

import numpy as np


def srgb(r, g, b):
    f = lambda c: (c / 255) / 12.92 if c / 255 <= 0.04045 else ((c / 255 + 0.055) / 1.055) ** 2.4
    return (f(r), f(g), f(b))


MATS, NAMES, PRIMS, LIGHTS = [], {}, [], []
TEX = {}                                            # 材料名 → (画像, 幅m, 高さm)


def mat(name, rgb, typ=0, tex=0, ks=0.0, ex=50, emit=(0, 0, 0), img=None, size=(1, 1)):
    NAMES[name] = len(MATS); MATS.append((srgb(*rgb), typ, tex, ks, ex, emit, 0.0, -1))
    if img:
        TEX[name] = (img, *size)


mat('wall', (232, 227, 216), img='wall', size=(2.2, 2.2))
mat('accent', (128, 134, 104), img='accent', size=(2.0, 2.0))
mat('ceil', (240, 238, 232))
mat('floor', (150, 112, 78), ks=0.05, ex=90, img='floor', size=(1.9, 1.9))
mat('oldwood', (148, 98, 60), ks=0.04, ex=70, img='oldwood', size=(1.6, 1.6))
for n in ('linen', 'terra', 'olive', 'mustard'):
    mat(n, (200, 180, 160), img=n, size=(0.6, 0.6))
mat('tile', (112, 106, 98), tex=12, ks=0.05, ex=60)
mat('iron', (36, 34, 32), ks=0.05, ex=90)
mat('brass', (168, 130, 74), ks=0.18, ex=200)
mat('white', (236, 234, 228), ks=0.05, ex=120)
mat('steel', (176, 176, 174), ks=0.1, ex=200)
mat('pot', (166, 98, 66), ks=0.02, ex=30)
mat('soil', (58, 44, 34))
mat('leaf1', (58, 96, 44), ks=0.06, ex=90)
mat('leaf2', (104, 132, 70), ks=0.05, ex=80)
mat('bark', (100, 80, 60))
mat('book1', (158, 70, 48)); mat('book2', (64, 84, 96)); mat('book3', (206, 190, 158))
mat('mirror', (190, 198, 200), ks=0.3, ex=900)
mat('lamp', (255, 236, 206), emit=(2.6, 1.9, 1.15))
mat('view', (255, 255, 255), emit=(1.0, 1.0, 1.0), img='view')

GROUP = ['room']
def setg(g): GROUP[0] = g
def box(x1, y1, z1, x2, y2, z2, m, ns=False, shell=False):
    x1, x2 = sorted((x1, x2)); y1, y2 = sorted((y1, y2)); z1, z2 = sorted((z1, z2))
    PRIMS.append((GROUP[0], 'box', ((x1+x2)/2, (y1+y2)/2, (z1+z2)/2), ((x2-x1)/2, (y2-y1)/2, (z2-z1)/2), np.eye(3), NAMES[m], (1 if ns else 0) | (2 if shell else 0)))
def rr(c, h, m, r=0.02, R=None):
    PRIMS.append((GROUP[0], 'rbx', tuple(c), tuple(h), np.eye(3) if R is None else R, NAMES[m], 0, r))
def cyl(p0, p1, r, m, ns=False):
    PRIMS.append((GROUP[0], 'cyl', tuple(p0), tuple(p1), r, NAMES[m], 1 if ns else 0))
def ell(c, radii, m, R=None, ns=False):
    R = np.eye(3) if R is None else R
    PRIMS.append((GROUP[0], 'ell', tuple(c), np.diag([1/r for r in radii]) @ R.T, max(radii), NAMES[m], 1 if ns else 0))
def light(p, I, d=(0, -1, 0), inner=30, outer=70, rad=0.05, col=(1.0, 0.89, 0.76)):
    LIGHTS.append((GROUP[0], tuple(p), tuple(d), (I*col[0], I*col[1], I*col[2]), inner, outer, rad, 0.0))


def rot(a, b):                                      # a: 水平の向き、b: 傾き
    ca, sa, cb, sb = math.cos(a), math.sin(a), math.cos(b), math.sin(b)
    return np.array([[ca, 0, -sa], [0, 1, 0], [sa, 0, ca]]) @ np.array([[1, 0, 0], [0, cb, -sb], [0, sb, cb]])


rng = random.Random(8)


def leaves(cx, cy, cz, n, spread, size, m, up=1.0):
    for i in range(n):
        a = rng.uniform(0, 6.28); r = spread * rng.random() ** 0.5
        p = (cx + r * math.cos(a), cy + rng.uniform(-spread, spread) * up, cz + r * math.sin(a))
        s = size * rng.uniform(0.7, 1.25)
        ell(p, (s, s * 0.14, s * 0.62), m if i % 3 else 'leaf2', rot(rng.uniform(0, 6.28), rng.uniform(-0.8, 0.8)))


def plant(x, z, h=0.9, n=46, size=0.09, base=0.0, r=0.15):
    cyl((x, base, z), (x, base + r * 1.7, z), r, 'pot')
    cyl((x, base + r * 1.7, z), (x, base + r * 1.72, z), r * 0.92, 'soil')
    for k in range(5):
        a = k * 1.26
        cyl((x, base + r * 1.6, z), (x + 0.12 * math.cos(a), base + h * (0.7 + 0.06 * k), z + 0.12 * math.sin(a)), 0.008, 'bark')
    leaves(x, base + h * 0.82, z, n, h * 0.24, size, 'leaf1')


X1, X2, Z1, Z2, CH = 2.0, 5.8, 1.0, 7.6, 2.4       # 内法 3,800 × 6,600 ＝ 25.1㎡
WX1, WX2 = 2.55, 5.25                               # 掃き出し窓

# ---------------- 床・天井・壁
box(X1-0.12, -0.12, Z1-0.12, X2+0.12, 0, Z2+0.15, 'floor', shell=True)
box(X1-0.12, CH, Z1-0.12, X2+0.12, CH+0.12, Z2+0.15, 'ceil', shell=True)
box(X1-0.12, 0, Z1-0.12, X1, CH, Z2+0.15, 'wall', shell=True)
box(X2, 0, Z1-0.12, X2+0.12, CH, Z2+0.15, 'wall', shell=True)
box(X1, 0, Z1-0.12, X2, CH, Z1, 'wall', shell=True)
box(X1, 0, Z2, WX1, CH, Z2+0.15, 'wall', shell=True); box(WX2, 0, Z2, X2, CH, Z2+0.15, 'wall', shell=True)
box(WX1, 2.10, Z2, WX2, CH, Z2+0.15, 'wall', shell=True)
box(X1, 0, 4.55, X1+0.008, CH, Z2, 'accent')                              # アクセント壁（ベッド側・くすみ緑）
# ---------------- 浴室（ユニットバス）とドア
box(3.64, 0, Z1, 3.72, CH, 3.0, 'wall', shell=True); box(X1, 0, 2.92, 3.64, CH, 3.0, 'wall', shell=True)
box(3.72, 0, 1.45, 3.745, 2.0, 2.2, 'oldwood'); cyl((3.76, 1.0, 2.08), (3.80, 1.0, 2.08), 0.02, 'brass')
# ---------------- 玄関
box(3.72, 0, Z1, X2, 0.004, 1.95, 'tile')
box(3.72, 0, 1.95, X2, 0.02, 2.01, 'oldwood')
box(4.05, 0, Z1, 4.95, 2.05, Z1+0.03, 'iron'); cyl((4.83, 1.0, 1.04), (4.83, 1.0, 1.10), 0.025, 'brass')
box(5.775, 0.35, 1.15, X2, 1.95, 1.65, 'oldwood'); box(5.77, 0.39, 1.19, 5.775, 1.91, 1.61, 'mirror')
# ---------------- キッチン（既存を木目シートで化粧直し）
setg('kitchen')
box(5.22, 0, 2.15, X2, 0.82, 3.95, 'oldwood'); box(5.19, 0.82, 2.13, X2, 0.86, 3.97, 'steel')
box(5.32, 0.855, 2.35, 5.68, 0.862, 2.85, 'iron')
cyl((5.66, 0.86, 2.95), (5.66, 1.12, 2.95), 0.014, 'brass'); cyl((5.66, 1.12, 2.95), (5.48, 1.12, 2.90), 0.012, 'brass')
for k in (0, 1):
    cyl((5.42, 0.862, 3.30 + k*0.36), (5.42, 0.875, 3.30 + k*0.36), 0.11, 'iron')
for x_ in (2.45, 2.90, 3.45):
    cyl((5.19, 0.62, x_), (5.19, 0.68, x_), 0.012, 'brass')
box(5.775, 0.86, 2.13, X2, 1.42, 3.97, 'white')                            # 白タイル風の立ち上がり
for y in (1.52, 1.92):
    box(5.52, y, 2.15, X2, y+0.035, 3.95, 'oldwood')
    for z in (2.25, 3.85):
        cyl((5.56, y, z), (5.79, y-0.18, z), 0.008, 'iron')
for i, z in enumerate((2.40, 2.62, 2.88, 3.20, 3.60)):
    cyl((5.66, 1.555, z), (5.66, 1.66 + 0.04*(i % 2), z), 0.05, ('pot', 'white', 'brass', 'white', 'pot')[i])
plant(5.66, 3.45, 0.34, 14, 0.045, 1.955, 0.06)
box(5.55, 1.50, 2.25, 5.57, 1.515, 3.85, 'lamp', ns=True); light((5.50, 1.48, 3.05), 0.7, inner=50, outer=85, rad=0.2)
rr((5.50, 0.85, 4.35), (0.29, 0.85, 0.30), 'white', r=0.05); cyl((5.19, 0.85, 4.15), (5.19, 1.35, 4.15), 0.012, 'brass')   # 冷蔵庫
# ---------------- 窓辺のカウンターデスク（浴室の壁）
setg('desk')
box(2.05, 0.70, 3.0, 3.60, 0.74, 3.45, 'oldwood')
for x in (2.12, 3.53):
    cyl((x, 0, 3.40), (x, 0.70, 3.40), 0.018, 'iron')
cyl((2.85, 0.43, 3.72), (2.85, 0.47, 3.72), 0.17, 'oldwood'); cyl((2.85, 0, 3.72), (2.85, 0.43, 3.72), 0.022, 'iron'); cyl((2.85, 0, 3.72), (2.85, 0.02, 3.72), 0.15, 'iron')
box(2.35, 1.25, 3.0, 3.35, 1.285, 3.20, 'oldwood'); plant(2.55, 3.10, 0.3, 12, 0.04, 1.285, 0.055)
for k in range(5):
    box(2.95 + k*0.045, 1.285, 3.02, 2.985 + k*0.045, 1.50 - 0.02*(k % 2), 3.17, ('book1', 'book3', 'book2', 'book3', 'book1')[k])
box(2.50, 0.74, 3.10, 2.84, 0.755, 3.36, 'steel')
# ---------------- ベッド
setg('bed')
box(2.04, 0, 4.85, 3.34, 0.22, 6.95, 'oldwood')                           # すのこ＋足場板の台
rr((2.69, 0.34, 5.90), (0.61, 0.12, 1.00), 'linen', r=0.08)
rr((2.70, 0.475, 6.20), (0.64, 0.035, 0.70), 'olive', r=0.03)
for x in (2.40, 2.98):
    rr((x, 0.53, 5.10), (0.25, 0.08, 0.17), 'linen', r=0.08)
rr((2.66, 0.54, 5.34), (0.22, 0.07, 0.10), 'mustard', r=0.06)
rr((2.75, 0.515, 6.55), (0.66, 0.02, 0.24), 'terra', r=0.018)
box(2.008, 0.22, 4.82, 2.09, 0.95, 6.0, 'oldwood')
box(2.09, 0.93, 5.05, 2.14, 0.95, 5.75, 'oldwood'); plant(2.14, 5.12, 0.22, 8, 0.035, 0.95, 0.035)
# 額
for z, y, w, h, m in ((5.55, 1.55, 0.40, 0.52, 'book3'), (6.12, 1.45, 0.30, 0.40, 'terra')):
    box(2.008, y-h/2, z-w/2, 2.028, y+h/2, z+w/2, 'oldwood'); box(2.028, y-h/2+0.03, z-w/2+0.03, 2.032, y+h/2-0.03, z+w/2-0.03, m)
# ---------------- ラグ・座卓・クッション・椅子
setg('living')
box(3.55, 0.001, 5.0, 5.20, 0.012, 6.85, 'terra')
rr((4.38, 0.43, 5.95), (0.32, 0.022, 0.48), 'oldwood', r=0.012)
for dx in (-0.26, 0.26):
    for dz in (-0.42, 0.42):
        cyl((4.38+dx, 0.012, 5.95+dz), (4.38+dx, 0.41, 5.95+dz), 0.016, 'iron')
cyl((4.30, 0.452, 5.75), (4.30, 0.52, 5.75), 0.04, 'white'); box(4.28, 0.452, 6.00, 4.52, 0.485, 6.22, 'book2'); cyl((4.48, 0.452, 5.70), (4.48, 0.60, 5.70), 0.03, 'brass')
rr((4.42, 0.075, 5.18), (0.27, 0.065, 0.27), 'mustard', r=0.06, R=rot(0.25, 0))
rr((3.82, 0.075, 6.45), (0.27, 0.065, 0.27), 'linen', r=0.06, R=rot(-0.3, 0))
# 一人掛け（木＋生成りの張地）
setg('chair')
cx, cz = 4.80, 7.00
for dx in (-0.28, 0.28):
    for dz in (-0.28, 0.28):
        cyl((cx+dx, 0, cz+dz), (cx+dx*0.92, 0.36, cz+dz*0.92), 0.022, 'oldwood')
    box(cx+dx-0.035, 0.52, cz-0.30, cx+dx+0.035, 0.55, cz+0.28, 'oldwood')
rr((cx, 0.40, cz), (0.30, 0.07, 0.29), 'linen', r=0.06)
rr((cx+0.22, 0.68, cz), (0.07, 0.25, 0.27), 'linen', r=0.06)
rr((cx+0.12, 0.60, cz), (0.06, 0.13, 0.15), 'olive', r=0.05)
# ---------------- 足場板の棚（東の壁）
setg('shelf')
for y in (0.30, 0.78, 1.28, 1.78):
    box(5.46, y, 4.95, 5.79, y+0.04, 6.60, 'oldwood')
for z in (5.0, 6.55):
    cyl((5.49, 0, z), (5.49, 2.0, z), 0.017, 'iron'); cyl((5.77, 0, z), (5.77, 2.0, z), 0.017, 'iron')
for y, z0 in ((0.34, 5.1), (0.82, 5.9), (1.32, 5.2)):
    z = z0
    for k in range(9):
        t = rng.uniform(0.025, 0.05); hh = rng.uniform(0.18, 0.28)
        box(5.55, y, z, 5.76, y+hh, z+t, ('book1', 'book2', 'book3', 'book3', 'olive')[k % 5]); z += t + 0.004
for y, z in ((0.82, 5.25), (1.32, 6.05)):
    cyl((5.62, y, z), (5.62, y+0.22, z), 0.07, 'pot'); cyl((5.62, y, z+0.22), (5.62, y+0.13, z+0.22), 0.055, 'white')
box(5.52, 0.34, 6.05, 5.76, 0.62, 6.45, 'linen')                            # かご
plant(5.62, 5.30, 0.30, 16, 0.05, 1.82, 0.07)
for i in range(46):                                                         # 垂れる緑
    s = i % 3
    ell((5.47 + rng.uniform(-0.03, 0.04), 1.86 - rng.random()*0.75*(1-0.2*s), 6.30 + s*0.09 + rng.uniform(-0.04, 0.04)), (0.035, 0.012, 0.028), 'leaf2' if i % 2 else 'leaf1', rot(rng.uniform(0, 6), rng.uniform(-1, 1)))
cyl((5.62, 1.82, 6.35), (5.62, 1.96, 6.35), 0.07, 'pot')
# ---------------- 緑
setg('green')
plant(5.45, 7.28, 1.55, 90, 0.11, 0.0, 0.18)
plant(2.30, 7.30, 1.05, 60, 0.085, 0.0, 0.16)
plant(3.45, 4.75, 0.55, 26, 0.07, 0.0, 0.11)
# ---------------- 窓まわり・カーテン
setg('window')
for x1, x2 in ((WX1, WX1+0.06), (WX2-0.06, WX2), (WX1+0.62, WX1+0.66), (WX2-0.66, WX2-0.62)):
    box(x1, 0, Z2+0.04, x2, 2.10, Z2+0.09, 'iron')
box(WX1, 2.04, Z2+0.04, WX2, 2.10, Z2+0.09, 'iron'); box(WX1, 0, Z2+0.04, WX2, 0.025, Z2+0.09, 'iron')
cyl((2.25, 2.22, 7.52), (5.55, 2.22, 7.52), 0.014, 'iron')
for x0, x1 in ((2.30, 2.72), (5.10, 5.50)):
    n = 7
    for k in range(n):
        x = x0 + (k + 0.5) * (x1 - x0) / n
        cyl((x, 0.04, 7.53 + 0.025*(k % 2)), (x, 2.21, 7.53 + 0.012*(k % 2)), 0.034, 'linen')
# ---------------- バルコニー（ウッドパネルを敷く）
setg('balcony')
box(2.2, -0.12, Z2+0.15, 5.6, 0.0, 8.78, 'tile', shell=True)
for i in range(22):
    x = 2.24 + i*0.152
    box(x, 0.0, Z2+0.17, x+0.142, 0.018, 8.70, 'oldwood')
box(2.2, 1.02, 8.72, 5.6, 1.06, 8.78, 'oldwood')
for i in range(30):
    x = 2.22 + i*0.116
    cyl((x, 0, 8.75), (x, 1.02, 8.75), 0.008, 'iron')
for x in (2.2, 5.56):
    box(x, 0, Z2+0.15, x+0.04, 1.06, 8.78, 'iron')
plant(2.55, 8.35, 0.75, 44, 0.07, 0.018, 0.15); plant(2.95, 8.48, 0.45, 26, 0.055, 0.018, 0.10); plant(5.15, 8.35, 0.95, 52, 0.075, 0.018, 0.16)
# ---------------- 景色（窓の外の写真の幕）
setg('outside')
box(0.4, -0.05, 9.17, 7.6, 2.62, 9.19, 'view', ns=True, shell=True)
box(0.4, -0.12, 8.78, 7.6, -0.05, 9.19, 'leaf1', shell=True)
# ---------------- 照明（必要な所だけ・電球色）
setg('lamps')
cyl((4.38, 1.90, 5.95), (4.38, CH, 5.95), 0.004, 'iron', ns=True)          # ペンダント（和紙風の球）
ell((4.38, 1.84, 5.95), (0.17, 0.13, 0.17), 'lamp', ns=True)
light((4.38, 1.68, 5.95), 3.2, inner=55, outer=88, rad=0.12); light((4.38, 2.00, 5.95), 0.6, d=(0, 1, 0), inner=60, outer=89, rad=0.15)
cyl((2.35, 0, 4.62), (2.35, 0.02, 4.62), 0.13, 'iron'); cyl((2.35, 0, 4.62), (2.35, 1.30, 4.62), 0.012, 'brass')   # フロアランプ
cyl((2.35, 1.30, 4.62), (2.35, 1.50, 4.62), 0.11, 'lamp', ns=True)
light((2.35, 1.28, 4.62), 1.0, inner=40, outer=75, rad=0.06); light((2.35, 1.52, 4.62), 0.7, d=(0, 1, 0), inner=40, outer=75, rad=0.06)
for x, z, I in ((4.6, 1.5, 2.0), (4.5, 3.1, 2.2), (2.9, 3.6, 1.6)):
    cyl((x, CH-0.006, z), (x, CH, z), 0.045, 'lamp', ns=True); light((x, CH-0.03, z), I, inner=25, outer=60)


def yaw_to(cx, cz, tx, tz): return math.atan2(tx - cx, -(tz - cz))
def view(cx, cz, tx, tz, fov, cy=1.25, sy=-0.06):
    return dict(cam=(cx, cy, cz, yaw_to(cx, cz, tx, tz), fov, 0.0, sy), drop=set())


VIEWS = {
    '1_玄関から窓へ': view(4.10, 4.10, 3.95, 7.6, 74),
    '2_窓辺とベッド': view(5.05, 3.75, 3.0, 7.2, 76),
    '3_棚と緑': view(2.55, 4.05, 4.9, 6.9, 76),
    '4_窓辺から室内': view(3.55, 5.75, 4.10, 2.0, 74),
}
ENV = (0.02, 0.02, 0.02)
