"""キャバクラ「ルミエの庭」：間口6.4m×奥行13m。左に、光るアーチを背にした丸い席が三つ。右は鏡の壁と長いす。奥に光る酒棚。黒い石の床に真鍮の線"""
import math, random
from kit import Room, TAU
from lounge import MATS as LM, orchid, palm
W, D, H = 6.4, 13.0, 3.3
MATS = {**{k: dict(v) for k, v in LM.items()},
    'floor': dict(t='marble', c='#17181a', s=2.6, g=.94, f=1), 'joint': dict(t='brush', c='#c9a052', g=.7, m=1, s=.5, f=1),
    'velvet': dict(t='leather', c='#0d4633', s=.45, g=.22), 'velvet2': dict(t='leather', c='#0a3527', s=.45, g=.16), 'plum': dict(t='leather', c='#c9b48a', s=.3, g=.3),
    'silk': dict(t='brush', c='#25574a', s=1.3, g=.34), 'ivory': dict(t='plaster', c='#d9cbb0', s=1.6, g=.2), 'ceil': dict(t='plaster', c='#191d1a', s=2, g=.2),
    'niche': dict(t='plaster', c='#e8c98c', s=1.9, g=.25), 'cove': dict(c='#ffffff', e=30, G=1), 'arch': dict(c='#ffffff', e=22, G=1), 'shelf': dict(t='plaster', c='#e2b069', s=1.6, g=.3, e=.62, G=2), 'line': dict(c='#ffffff', e=16, G=3)}
CY = (2.35, 5.35, 8.35); CX = 1.46
def build(cell):
    random.seed(23); r = Room('lumie', MATS, cell); r.k = 6.0; B, C, L = r.box, r.cyl, r.lathe; r.info = {}; seat = []
    def soft(x, y, z, w, d, h, m='velvet', bv=.05, rz=0): return B(x, y, z, w, d, h, m, bv, seg=3, rz=rz)
    def ring(cx, cy, R, w, z, h, mat, a0, a1, n, bev=0, seg=1): # 弧：短い箱をならべる
        for i in range(n): t = a0 + (i + .5) * (a1 - a0) / n; l = R * abs(a1 - a0) / n * (1.04 if not bev else .992); x, y = cx + math.cos(t) * R, cy + math.sin(t) * R; B(x - w / 2, y - l / 2, z, w, l, h, mat, bev, rz=t, seg=seg, grain=1)
    # ---- 箱と、黒い石の床。真鍮の線は、席の丸みをそのまま床にうつす
    B(0, 0, -.1, W, D, .1, 'floor', 0); B(0, 0, H + .24, W, D, .1, 'ceil', 0)
    for y in CY:
        for R in (1.62, 1.74): ring(CX, y, R, .022, .0005, .001, 'joint', -1.18, 1.18, 40)
    for x in (3.72, 3.86): B(x, .35, .0005, .022, 10.5, .001, 'joint', 0)
    B(.02, .33, .0005, W - .04, .02, .001, 'joint', 0); B(.02, 10.85, .0005, W - .04, .02, .001, 'joint', 0)
    r.wall('x', -.16, 0, W, 0, H + .24, .16, 'dark', [(3.95, 5.15, 0, 2.4), (.5, 3.35, .5, 2.55)]); r.wall('x', D, 0, W, 0, H + .24, .1, 'dark'); r.wall('y', -.1, 0, D, 0, H + .24, .1, 'silk'); r.wall('y', W, 0, D, 0, H + .24, .1, 'silk', [(3.55, 9.55, .98, 2.86)])
    # 通りに向いた面：緑の石、真鍮の縁。入口の上は丸いアーチの線
    for a, b in ((0, .5), (3.35, 3.95), (5.15, W)): B(a, -.2, 0, b - a, .04, 3.05, 'green', .004)
    B(0, -.22, 2.55, W, .06, .5, 'green', .004); B(.5, -.2, 0, 2.85, .04, .5, 'green', .004); B(0, -.25, 2.52, W, .05, .035, 'brass', .003); B(0, -.235, 2.512, W, .02, .008, 'strip', 0); r.area(W / 2, -.3, 2.49, W, .04, (W / 2, -.2, 0), 9, '#ffd7a0')
    for x in (.02, .47, 3.35, 3.90, 5.15, 6.34): B(x, -.24, 0, .03, .05, 3.05, 'brass', .003)
    for x in (3.95, 5.09): B(x, -.17, 0, .06, .19, 2.4, 'brass', .003)
    B(3.95, -.17, 2.4, 1.2, .19, .05, 'brass', .003); B(5.11, .03, .02, .05, 1.08, 2.33, 'wood', .006); r.rod((5.05, .92, .8), (5.05, .92, 1.5), .016, 'brass')
    for i in range(4): B(.5 + 2.85 * i / 3 - .012, -.1, .5, .024, .03, 2.05, 'brass', 0)
    # ---- 天井：通り道の上を折り上げ、縁に光を隠す
    a, b, c, d = 2.75, 4.95, .9, 10.7
    for q in ((0, 0, a, D), (b, 0, W - b, D), (a, 0, b - a, c), (a, d, b - a, D - d)): B(q[0], q[1], H, q[2], q[3], .06, 'ceil', 0)
    for q in ((a - .1, c, .03, d - c), (b + .07, c, .03, d - c), (a, c - .1, b - a, .03), (a, d + .07, b - a, .03)): B(q[0], q[1], H + .075, q[2], q[3], .025, 'cove', 0)
    for q in ((a, c, .03, d - c), (b - .03, c, .03, d - c), (a, c, b - a, .03), (a, d - .03, b - a, .03)): B(q[0], q[1], H - .015, q[2], q[3], .08, 'brass', 0)
    # ---- 左：光るアーチを背にした、丸い席が三つ
    for gi, y in enumerate(CY):
        R, top = 1.12, 1.62; m = 26 # アーチのくぼみ：まっすぐの部分＋半円
        B(.012, y - R, .0, .012, 2 * R, top, 'niche', 0)
        for i in range(m):
            u = -R + (i + .5) * 2 * R / m; h = math.sqrt(R * R - u * u); B(.012, y + u - R / m, top - .005, .012, 2 * R / m + .001, h, 'niche', 0)
        for s in (-1, 1): B(0, y + s * (R + .05) - .05, 0, .12, .10, top, 'green', .003); B(.10, y + s * (R + .005) - .012, 0, .035, .024, top, 'brass', 0); B(.035, y + s * (R - .012) - .008, .2, .03, .016, top - .2, 'arch', 0)
        for i in range(30):
            t0, t1 = math.pi * i / 30, math.pi * (i + 1.04) / 30; p = lambda t, q: (q[0], y + math.cos(t) * q[1], top + math.sin(t) * q[1])
            r.rod(p(t0, (.118, R + .005)), p(t1, (.118, R + .005)), .014, 'brass', 8); r.rod(p(t0, (.05, R - .012)), p(t1, (.05, R - .012)), .008, 'arch', 6); r.rod(p(t0, (.06, R + .05)), p(t1, (.06, R + .05)), .048, 'green', 8)
        for s in (-1, 1): r.area(.10, y + s * (R - .06), 1.1, .04, 1.7, (.02, y, 1.2), 5, '#ffffff', 1)
        r.area(.12, y, top + R - .1, 1.2, .05, (.02, y, 1.1), 7, '#ffffff', 1)
        # くぼみの中の線彫り：庭の草花
        for k in range(9):
            u = -.86 + k * .215 + random.uniform(-.04, .04); hh = (1.0 + .75 * math.cos(u * 1.25)) * random.uniform(.82, 1.0); p = (.034, y + u, .55); bend = random.uniform(-.22, .22)
            for j in range(6): t = (j + 1) / 6; q = (.034, y + u + bend * t * t, .55 + hh * t); r.rod(p, q, .0045, 'brass', 5); (j in (1, 2, 3) and [r.rod((.036, q[1], q[2] - .03), (.036, q[1] + e * .075, q[2] + .055 - .01 * j), .006, 'brass', 5) for e in ((-1, 1)[(j + k) % 2],)]); p = q
            for w in range(5): e = w * TAU / 5 + k; r.ball(.040, p[1] + math.cos(e) * .036, p[2] + math.sin(e) * .036, .030, 'white' if k % 2 else 'brass', .22, 1, 1, 7)
            r.ball(.046, p[1], p[2], .014, 'gold', .6, 1, 1, 6)
        # 丸いソファ：縦のうね。背は少し高く
        A0, A1 = math.radians(86), math.radians(274)
        ring(CX, y, .985, .56, 0, .09, 'brass', A0, A1, 22); ring(CX, y, .715, .012, .03, .016, 'line', A0, A1, 26); ring(CX, y, .985, .58, .09, .17, 'velvet2', A0, A1, 22); ring(CX, y, .96, .58, .25, .20, 'velvet', A0, A1, 9, .05, 3)
        n = 24
        for i in range(n): t = A0 + (i + .5) * (A1 - A0) / n; C(CX + math.cos(t) * 1.235, y + math.sin(t) * 1.235, .10, .088, .90, 'velvet', 14, r2=.080)
        for i in range(n): t = A0 + (i + .5) * (A1 - A0) / n; r.ball(CX + math.cos(t) * 1.235, y + math.sin(t) * 1.235, 1.0, .081, 'velvet', 1, 1, .45, 12)
        for i in range(40): t0, t1 = A0 + (A1 - A0) * i / 40, A0 + (A1 - A0) * (i + 1.05) / 40; r.rod((CX + math.cos(t0) * 1.325, y + math.sin(t0) * 1.325, .92), (CX + math.cos(t1) * 1.325, y + math.sin(t1) * 1.325, .92), .010, 'brass', 6)
        for k in range(9): t = A0 + (k + .5) * (A1 - A0) / 9; x_, y_ = CX + math.cos(t) * 1.03, y + math.sin(t) * 1.03; r.block.append([x_ - .3, y_ - .27, x_ + .3, y_ + .27])
        for th in (180, 120, 240): t = math.radians(th); seat.append([round(CX + math.cos(t) * .90, 3), round(y + math.sin(t) * .90, 3), round(math.degrees(math.atan2(-math.cos(t), -math.sin(t))), 1), .45])
        for t, m_ in ((math.radians(152), 'plum'), (math.radians(208), 'cush'), (math.radians(262), 'plum')): o = B(CX + math.cos(t) * 1.02 - .06, y + math.sin(t) * 1.02 - .18, .46, .12, .36, .36, m_, .05, rz=t, seg=3); o.rotation_euler = (0, .28, t)
        # 黒い石の丸い卓と、その上
        tx, ty, z = CX + .24, y, .46; L(tx, ty, 0, [(0, 0), (.24, 0), (.24, .014), (.04, .035), (.035, .42), (0, .42)], 'brass', 24); L(tx, ty, .42, [(0, 0), (.335, 0), (.35, .008), (.35, .032), (.335, .04), (0, .04)], 'black', 40); L(tx, ty, .434, [(.351, 0), (.357, .004), (.357, .012), (.351, .016)], 'brass', 40); r.block.append([tx - .3, ty - .3, tx + .3, ty + .3])
        L(tx + .02, ty + .18, z, [(0, 0), (.045, 0), (.045, .010), (.009, .02), (.008, .15)], 'brass', 16); L(tx + .02, ty + .18, z + .14, [(0, .012), (.058, 0), (.062, .012), (.048, .05), (.018, .066), (0, .068)], 'lamp', 18); r.point(tx + .02, ty + .18, z + .11, 1.6, '#ffcf96', .03)
        for u, v in ((-.20, -.05), (-.08, -.22), (.16, -.14)): L(tx + u, ty + v, z, [(0, 0), (.034, 0), (.037, .10), (.034, .10), (.031, .012), (0, .012)], 'clear', 14); L(tx + u, ty + v, z + .012, [(0, 0), (.030, 0), (.032, .05), (0, .05)], 'amber', 12)
        L(tx + .19, ty + .06, z, [(0, 0), (.04, 0), (.07, .016), (.068, .02), (.04, .008), (0, .008)], 'white', 20); [r.ball(tx + .19 + random.uniform(-.035, .035), ty + .06 + random.uniform(-.035, .035), z + .02, .011, 'nuts', 1.3, 1, .8, 6) for k in range(9)]
        # 天井からの灯り：真鍮の輪を三つ重ねる
        for q, (R_, z_) in enumerate(((.42, 2.36), (.30, 2.52), (.18, 2.66))):
            ox, oy = (.05, .03) if q == 1 else (-.03, .04) if q == 2 else (0, 0); ring(tx + ox, ty + oy, R_, .022, z_, .05, 'brass', 0, TAU, 40); ring(tx + ox, ty + oy, R_, .012, z_ - .006, .008, 'strip', 0, TAU, 40)
            for k in range(3): t = k * TAU / 3 + q * .7; r.rod((tx + ox + math.cos(t) * R_, ty + oy + math.sin(t) * R_, z_ + .04), (tx, ty, H - .02), .0022, 'brass', 4)
        C(tx, ty, H - .03, .09, .03, 'brass', 24); r.area(tx, ty, 2.33, .7, .7, (tx, ty, 0), 9, '#ffd3a0'); r.spot(tx + .5, ty, H - .03, (tx - .5, ty, .6), 26, '#ffd9ae', 80, .9, .05); C(tx + .5, ty, H - .012, .04, .012, 'ink', 14)
    # 席のあいだ：低い仕切りと、白い蘭
    for i, y in enumerate((3.85, 6.85, 9.85)):
        B(.14, y - .09, 0, 2.02, .18, 1.02, 'green', .006, hit=True); B(.12, y - .11, 1.02, 2.06, .22, .035, 'brass', .004); B(2.165, y - .10, 0, .02, .20, 1.03, 'brass', .002)
        for k in range(13): C(.32 + k * .145, y, 1.05, .012, .62, 'smoke', 8)
        r.rod((.24, y, 1.68), (2.14, y, 1.68), .009, 'brass', 6); B(2.19, y - .09, .02, .008, .18, .015, 'line', 0)
        orchid(r, 1.96, y, 1.055, .92, 7, pot='brass'); r.spot(2.3, y, H - .03, (1.9, y, 1.3), 18, '#ffe6c8', 46, .8, .04)
    # ---- 右：鏡の壁と、その前の長いす
    MY0, MY1, MZ0, MZ1 = 3.55, 9.55, .98, 2.86; B(W + .004, MY0, MZ0, .004, MY1 - MY0, MZ1 - MZ0, 'mirror', 0)
    for q in ((MZ0 - .035, .035), (MZ1, .035)): B(W - .03, MY0 - .03, q[0], .045, MY1 - MY0 + .06, q[1], 'brass', 0)
    for i in range(7): B(W - .03, MY0 - .03 + i * (MY1 - MY0 + .03) / 6, MZ0, .045, .03 if i in (0, 6) else .016, MZ1 - MZ0, 'brass', 0)
    B(W - .10, MY0, 2.96, .08, MY1 - MY0, .05, 'brass', 0); B(W - .085, MY0 + .04, 2.952, .03, MY1 - MY0 - .08, .008, 'strip', 0); r.area(W - .13, 6.55, 2.94, .05, 5.8, (W - .6, 6.55, 0), 16, '#ffd3a0')
    y0, y1 = 3.95, 9.15; n = 8; p = (y1 - y0) / n; B(W - .78, y0, 0, .76, y1 - y0, .09, 'brass', .004); B(W - .792, y0 + .02, .03, .012, y1 - y0 - .04, .016, 'line', 0); B(W - .76, y0, .09, .74, y1 - y0, .17, 'velvet2', .02)
    for k in range(n): soft(W - .80, y0 + k * p, .25, .62, p - .006, .20)
    for k in range(n * 4): C(W - .13, y0 + (k + .5) * p / 4, .26, p / 8 * 1.02, .60, 'velvet', 12); r.ball(W - .13, y0 + (k + .5) * p / 4, .86, p / 8 * 1.02, 'velvet', 1, 1, .45, 10)
    r.block.append([W - .80, y0, W, y1])
    for i, y in enumerate((5.0, 6.55, 8.1)):
        x = W - 1.12; L(x, y, 0, [(0, 0), (.17, 0), (.17, .012), (.028, .03), (.024, .53), (0, .53)], 'brass', 20); L(x, y, .53, [(0, 0), (.225, 0), (.235, .006), (.235, .03), (.225, .036), (0, .036)], 'black', 32); L(x, y, .543, [(.236, 0), (.242, .004), (.242, .01), (.236, .014)], 'brass', 32); r.block.append([x - .2, y - .2, x + .2, y + .2]); z = .566
        L(x + .02, y + .09, z, [(0, 0), (.034, 0), (.036, .055), (.030, .06), (0, .056)], 'lamp', 14); r.point(x + .02, y + .09, z + .10, 1.0, '#ffcf96', .03)
        for v in (-.10,): L(x - .06, y + v, z, [(0, 0), (.034, 0), (.037, .10), (.034, .10), (.031, .012), (0, .012)], 'clear', 14); L(x - .06, y + v, z + .012, [(0, 0), (.030, 0), (.032, .05), (0, .05)], 'amber', 12)
        for v in (-.42, .42): seat.append([W - .48, y + v, -90, .45])
        r.spot(W - 1.3, y, H - .03, (W - .7, y, .6), 17, '#ffd9ae', 60, .85, .04); C(W - 1.3, y, H - .012, .04, .012, 'ink', 14)
    # 入口の右：受付の台。蘭と、小さな灯り
    B(W - .62, .95, 0, .60, 1.55, .98, 'black', .006, hit=True); B(W - .65, .92, .98, .65, 1.61, .04, 'brass', .004); [B(W - .632, 1.02 + k * .148, .06, .012, .012, .88, 'brass', 0) for k in range(10)]; B(W - .637, .95, .02, .010, 1.55, .015, 'line', 0)
    orchid(r, W - .30, 2.16, 1.02, 1.12, 9, pot='ink'); x, y = W - .26, 1.18; L(x, y, 1.02, [(0, 0), (.07, 0), (.07, .012), (.012, .025), (.010, .30)], 'brass', 18); L(x, y, 1.30, [(.10, 0), (.06, .16), (.058, .16), (.098, 0)], 'lamp', 22); r.point(x, y, 1.36, 3.2, '#ffcf96', .05)
    r.spot(W - 1.0, 1.8, H - .03, (W - .2, 1.9, 1.3), 30, '#ffe6c8', 54, .85, .04); B(W - .02, 1.05, 1.35, .02, 1.35, 1.3, 'niche', 0); [B(W - .035, 1.02 + q, 1.33, .03, .025, 1.34, 'brass', 0) for q in (0, 1.36)]; [B(W - .035, 1.02, z_, .03, 1.385, .025, 'brass', 0) for z_ in (1.33, 2.65)]; r.area(W - .10, 1.72, 2.62, .05, 1.2, (W, 1.72, 1.6), 3, '#ffffff', 1)
    # ---- 奥：アーチの中の、光る酒棚と台
    sx, R, top = W / 2 - .25, 1.75, 1.25; y = D
    B(0, D - .03, 0, W, .03, H, 'green', 0)
    zs = (1.0, 1.42, 1.84, 2.26); 
    for i in range(40): u = -R + (i + .5) * 2 * R / 40; h = math.sqrt(R * R - u * u); B(sx + u - R / 40, D - .05, .92, 2 * R / 40 + .001, .02, top - .92 + h, 'shelf', 0)
    r.area(sx, D - .09, 1.8, 3.0, 1.8, (sx, D - 4, 1.0), 26, '#ffffff', 2); [r.spot(sx + q, 11.2, H - .03, (sx + q * .9, D - .2, 1.7), 24, '#ffdcae', 58, .9, .04) for q in (-1.1, 0, 1.1)]
    for i in range(36):
        t0, t1 = math.pi * i / 36, math.pi * (i + 1.04) / 36; f = lambda t, R_, y_: (sx + math.cos(t) * R_, y_, top + math.sin(t) * R_); r.rod(f(t0, R + .02, D - .30), f(t1, R + .02, D - .30), .022, 'brass', 8); r.rod(f(t0, R + .02, D - .17), f(t1, R + .02, D - .17), .06, 'black', 6); r.rod(f(t0, R + .10, D - .06), f(t1, R + .10, D - .06), .008, 'line', 6)
    for s in (-1, 1): B(sx + s * (R + .02) - .022, D - .32, .0, .044, .04, top, 'brass', 0); B(sx + s * (R + .02) - .04, D - .28, 0, .08, .28, top, 'black', 0)
    for z in zs:
        h = z - top; w = math.sqrt(max(0, R * R - max(0, h) ** 2)) - .03; B(sx - w, D - .30, z - .035, 2 * w, .27, .014, 'clear', 0); B(sx - w, D - .305, z - .040, 2 * w, .012, .022, 'brass', 0); x = sx - w + .09
        while x < sx + w - .07:
            room = top + math.sqrt(max(.0001, R * R - (x - sx) ** 2)) - z - .05; hh = random.uniform(.22, .32)
            if room > hh + .02 and abs((x - sx + 10 * .58) % .58 - .29) > .03:
                m = random.choice(['amber', 'amber', 'rum', 'leafb', 'clear', 'amber', 'leafb']); q = random.uniform(.033, .042); yy = D - random.uniform(.13, .19); L(x, yy, z - .021, [(0, 0), (q, 0), (q, hh * .58), (q * .36, hh * .76), (q * .34, hh), (0, hh)], m, 10); L(x, yy, z - .021 + hh, [(0, 0), (.014, 0), (.014, .024), (0, .024)], random.choice(['ink', 'brass']), 6)
                if random.random() < .7: L(x, yy, z - .021 + hh * .18, [(q + .0012, 0), (q + .0012, hh * .28)], random.choice(['white', 'gold', 'ink']), 10)
            x += random.uniform(.088, .12)
    B(sx - 1.95, 11.55, 0, 3.9, .58, 1.0, 'velvet2', .01, hit=True); B(sx - 2.02, 11.48, 1.0, 4.04, .70, .05, 'black', .008); B(sx - 2.02, 11.474, 1.012, 4.04, .012, .026, 'brass', 0); B(sx - 1.97, 11.50, .985, 3.94, .02, .010, 'strip', 0); B(sx - 1.95, 11.52, .02, 3.9, .010, .016, 'line', 0); r.area(sx, 11.44, .97, 3.8, .03, (sx, 11.5, .2), 5, '#ffd3a0')
    for k in range(34): C(sx - 1.89 + k * .1145, 11.545, .10, .052, .86, 'velvet' if k % 8 else 'brass', 10)
    for x, s_, n_ in ((sx - 1.55, 1.15, 9), (sx + 1.5, 1.2, 10)): orchid(r, x, 11.82, 1.05, s_, n_, pot='brass'); r.spot(x, 10.7, H - .03, (x, 11.9, 1.4), 26, '#ffe6c8', 40, .8, .04)
    for k in range(5): L(sx - .5 + k * .17, 11.8, 1.05, [(0, 0), (.034, 0), (.037, .10), (.034, .10), (.031, .012), (0, .012)], 'clear', 14)
    L(sx + .72, 11.78, 1.05, [(0, 0), (.05, 0), (.05, .012), (.01, .022), (.009, .17)], 'brass', 16); L(sx + .72, 11.78, 1.21, [(0, .012), (.066, 0), (.07, .012), (.055, .055), (.02, .074), (0, .076)], 'lamp', 18); r.point(sx + .72, 11.78, 1.19, 1.8, '#ffcf96', .03)
    r.block.append([0, 12.1, W, D])
    for x, y in ((.55, 11.0), (5.75, 11.0), (.42, .55)): palm(r, x, y)
    for y in (10.45, 12.2): B(0, y, 0, .02, .02, H, 'brass', 0); B(W - .02, y, 0, .02, .02, H, 'brass', 0)
    # 壁：細い真鍮の縦線で割り、上から洗うように照らす
    for y in (.62, 3.42, 3.90, 9.72): B(W - .02, y, .3, .02, .014, 2.7, 'brass', 0)
    for y in CY:
        for q in (-1.34, 1.34): B(0, y + q, 1.1, .018, .012, 1.95, 'brass', 0)
    for y in (3.85, 6.85): r.spot(.75, y, H - .03, (.0, y, 1.6), 20, '#ffd9ae', 80, .9, .05); C(.75, y, H - .012, .04, .012, 'ink', 14)
    for y in (.75, 10.3, 11.4): r.spot(W - .75, y, H - .03, (W, y, 1.5), 18, '#ffd9ae', 84, .9, .05); r.spot(.75, y, H - .03, (0, y, 1.5), 15, '#ffd9ae', 84, .9, .05)
    r.area(3.85, 5.8, H + .12, 1.9, 9.2, (3.85, 5.8, 0), 34, '#ffd9ae')
    # 通路の灯り
    for y, p in ((1.5, 17), (3.4, 11), (5.6, 11), (7.8, 11), (10.0, 13)): C(3.85, y, H + .22, .045, .02, 'ink', 14); r.spot(3.85, y, H + .20, (3.85, y, 0), p, '#ffd9ae', 52, .85, .04)
    r.info = dict(w=W, d=D, h=H, door=[3.95, 5.15, 2.4], win=[.5, 3.35, .5, 2.55], mirror=[W, MY0, MY1, MZ0, MZ1], view=[], col=['#ffcb84', '#ffb860', '#ffc27c'], seat=seat, booth=[3.8, 9.9], dj=[3.8, 9.4])
    r.shots = [('a', (4.55, .5, 1.55), (2.6, 8.0, 1.12), 78), ('b', (4.6, 7.2, 1.4), (.4, 4.9, 1.15), 74), ('c', (.95, 5.35, 1.18), (5.8, 7.4, 1.25), 80)]
    return r
