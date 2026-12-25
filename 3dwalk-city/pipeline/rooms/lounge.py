"""ラウンジ「緑青」：間口8.6m×奥行12m。左に深緑のソファ席が三つ、右に弧を描くカウンターと光る酒棚。黒い石の床に真鍮の線"""
import math, random
from kit import Room, TAU
W, D, H = 8.6, 12.0, 3.25
MATS = dict(
    floor=dict(t='marble', c='#1b1c1f', s=2.3, g=.93, f=1), joint=dict(t='brush', c='#c79a4c', g=.7, m=1, s=.5, f=1),
    green=dict(t='marble', c='#123527', s=1.7, g=.9), black=dict(t='marble', c='#141518', s=1.2, g=.9), dark=dict(t='plaster', c='#1c211e', s=2, g=.12), ceil=dict(t='walnut', c='#2c1d14', s=1.4, g=.35),
    velvet=dict(t='leather', c='#0c4a34', s=.45, g=.20), velvet2=dict(t='leather', c='#093a29', s=.45, g=.16), cush=dict(t='leather', c='#1a3a2c', s=.3, g=.2), gold=dict(t='leather', c='#8a6a34', s=.3, g=.3), drape=dict(t='leather', c='#0a3324', s=.6, g=.12),
    brass=dict(t='brush', c='#d3a553', s=.4, g=.80, m=1), wood=dict(t='walnut', c='#4a2c1a', s=1.1, g=.55), steel=dict(t='brush', c='#b9bbbe', s=.4, g=.8, m=1), ink=dict(c='#0c0c0e', g=.6),
    mirror=dict(c='#b9a98c', g=1.07, m=1, skip=1), smoke=dict(c='#2a3230', g=1.0, m=1), glass=dict(c='#8fa79c', g=.95), amber=dict(c='#8a430f', g=.95), rum=dict(c='#4f2008', g=.95), leafb=dict(c='#1f4a34', g=.95), clear=dict(c='#b9b6a2', g=.95),
    white=dict(c='#f1ebdf', g=.25), petal=dict(c='#fbf5ec', g=.2, e=.42), lip=dict(c='#d9a63a', g=.2, e=.3), leaf=dict(c='#2f5a30', g=.45, e=.10), leaf2=dict(c='#1f4426', g=.4, e=.10), stem=dict(c='#4a5a2c', g=.2), nuts=dict(c='#a8672c', g=.4),
    relief=dict(c='#d3a553', g=.8, m=1, e=.34),
    lamp=dict(c='#ffd9a4', e=9), bulb=dict(c='#ffe2bd', e=38), strip=dict(c='#ffc27a', e=15), scene=dict(c='#24406a', e=.7),
    cove=dict(c='#ffffff', e=46, G=1), shelf=dict(t='plaster', c='#ffffff', s=1.6, g=.3, e=1.7, G=2), line=dict(c='#ffffff', e=20, G=3))
GY = (1.95, 5.15, 8.35); CX, CY, RO = 9.1, 6.55, 2.55
def build(cell):
    random.seed(11); r = Room('lounge', MATS, cell); r.k = 6.0; B, C, L = r.box, r.cyl, r.lathe
    # ---- 箱
    B(0, 0, -.1, W, D, .1, 'floor', 0); B(0, 0, H + .22, W, D, .1, 'ceil', 0)
    for x in (3.82, 5.62): B(x, .5, .0005, .028, D - 1.0, .001, 'joint', 0)
    for y in (.5, 1.72, 4.92, 8.12, 11.47): B(.02, y, .0005, W - .04, .02, .001, 'joint', 0)
    r.wall('x', -.16, 0, W, 0, H + .22, .16, 'dark', [(4.1, 5.3, 0, 2.35), (.6, 3.5, .5, 2.5), (6.2, 8.0, .5, 2.5)]); r.wall('x', D, 0, W, 0, H + .22, .1, 'dark'); r.wall('y', -.1, 0, D, 0, H + .22, .1, 'dark'); r.wall('y', W, 0, D, 0, H + .22, .1, 'green', [(9.75, 11.55, .55, 2.75)])
    # 通りに向いた面：緑の石と、真鍮の縦の線
    for a, b in ((0, .6), (3.5, 4.1), (5.3, 6.2), (8.0, 8.6)): B(a, -.2, 0, b - a, .04, 3.0, 'green', .004)
    B(0, -.22, 2.5, W, .06, .5, 'green', .004); B(.6, -.2, 0, 2.9, .04, .5, 'green', .004); B(6.2, -.2, 0, 1.8, .04, .5, 'green', .004)
    for x in (.02, .57, 3.5, 4.06, 5.3, 6.17, 8.0, 8.55): B(x, -.24, 0, .03, .05, 3.0, 'brass', .003)
    B(0, -.25, 2.47, W, .05, .035, 'brass', .003); B(0, -.235, 2.462, W, .02, .008, 'strip', 0); r.area(W / 2, -.3, 2.44, W, .04, (W / 2, -.2, 0), 10, '#ffd7a0')
    for x in (4.1, 5.24): B(x, -.17, 0, .06, .19, 2.4, 'brass', .003)
    B(4.1, -.17, 2.35, 1.2, .19, .05, 'brass', .003); B(5.26, .03, .02, .05, 1.08, 2.28, 'wood', .006); r.rod((5.2, .92, .8), (5.2, .92, 1.5), .016, 'brass')
    for a, b in ((.6, 3.5), (6.2, 8.0)):
        for i in range(4): B(a + (b - a) * i / 3 - .012, -.1, .5, .024, .03, 2.0, 'brass', 0)
    # ---- 天井：まわりを下げ、中央の折り上げの縁に光を隠す
    a, b, c, d = 3.55, 5.75, 1.0, 11.2
    for q in ((0, 0, a, D), (b, 0, W - b, D), (a, 0, b - a, c), (a, d, b - a, D - d)): B(q[0], q[1], H, q[2], q[3], .06, 'ceil', 0)
    for q in ((a - .1, c, .03, d - c), (b + .07, c, .03, d - c), (a, c - .1, b - a, .03), (a, d + .07, b - a, .03)): B(q[0], q[1], H + .075, q[2], q[3], .025, 'cove', 0)
    for q in ((a, c, .03, d - c), (b - .03, c, .03, d - c), (a, c, b - a, .03), (a, d - .03, b - a, .03)): B(q[0], q[1], H - .015, q[2], q[3], .08, 'brass', 0)
    for y in (2.9, 6.1, 9.3): B(a + .03, y, H + .19, b - a - .06, .05, .03, 'brass', 0)
    # ---- 左の壁：光る夜景の絵（額は真鍮）、垂れ布、石と鏡の柱
    r.info = {}; view = []
    for i, y in enumerate(GY):
        y0, y1 = y + .02, y + 2.58; view.append([y0, y1, .98, 2.95]); B(.0, y0, .98, .012, y1 - y0, 1.97, 'scene', 0); r.area(.06, (y0 + y1) / 2, 2.0, 1.8, 1.6, (3, (y0 + y1) / 2, 1.2), 1.6, '#7f9fd0')
        for q in ((.95, .035), (2.945, .035)): B(0, y0 - .03, q[0], .05, y1 - y0 + .06, q[1], 'brass', 0)
        for k in range(4): B(0, y0 - .02 + k * (y1 - y0 + .01) / 3, .95, .045, .03 if k in (0, 3) else .02, 2.02, 'ink' if k in (1, 2) else 'brass', 0)
        for e in (y0 + .02, y1 - .30):
            for k in range(7): C(.10 + .025 * (k % 2), e + .02 + k * .042, .62, .034, 2.5, 'drape', 8)
    for y in (1.35, 4.55, 7.75, 10.95):
        w = .58; B(0, y, 0, .40, w, H, 'green', .004); B(.402, y + .13, .55, .012, w - .26, 2.1, 'smoke', 0, hit=False); r.block.append([0, y, .42, y + w])
        for k in (y + .1, y + w - .12): B(.40, k, .5, .022, .02, 2.2, 'brass', 0)
        for z in (.5, 2.68): B(.40, y + .1, z, .022, w - .2, .02, 'brass', 0)
        for k in (y - .012, y + w - .008): B(.385, k, 0, .02, .02, H, 'line', 0)
        L(.47, y + w / 2, 1.62, [(0, 0), (.02, 0), (.05, .02), (.05, .035), (0, .035)], 'brass', 16); C(.47, y + w / 2, 1.66, .042, .22, 'lamp', 16); C(.47, y + w / 2, 1.88, .048, .015, 'brass', 16); B(.41, y + w / 2 - .02, 1.6, .06, .04, .03, 'brass', 0); r.point(.60, y + w / 2, 1.78, 3.2, '#ffcf96', .05)
    # ---- ソファ：深緑の布、真鍮の縁と台
    def soft(x, y, z, w, d, h, m='velvet', bv=.05): return B(x, y, z, w, d, h, m, bv, seg=3)
    def cushion(x, y, z, a, m, rx=0): 
        o = B(x - .2, y - .06, z, .40, .12, .40, m, .055, rz=a, seg=3); o.rotation_euler = (rx, 0, a)
    seat = []
    for gi, y in enumerate(GY):
        n = 4; p = 2.56 / n
        B(.10, y, 0, .95, 2.6, .10, 'brass', .004); B(1.045, y + .02, .03, .012, 2.56, .015, 'line', 0); B(.10, y, .10, .93, 2.6, .16, 'velvet2', .02)
        for k in range(n): soft(.36, y + .02 + k * p, .25, .70, p - .006, .20)
        for k in range(n): soft(.12, y + .02 + k * p, .26, .27, p - .006, .62, bv=.07)
        for q in ((.10, 1.0),): r.rod((.25, y + .02, .885), (.25, y + 2.58, .885), .010, 'brass', 8)
        r.block.append([0, y, 1.06, y + 2.6])
        # 奥の一辺（入口のほうを向く）
        x0, x1 = 1.06, 3.30; yb = y + 1.72; m = 3; q = (x1 - x0 - .18) / m
        B(x0, yb + .02, 0, x1 - x0, .86, .10, 'brass', .004); B(x0, yb + .02, .10, x1 - x0, .86, .16, 'velvet2', .02); B(x0, yb + .008, .03, x1 - x0, .012, .015, 'line', 0)
        for k in range(m): soft(x0 + k * q, yb, .25, q - .006, .68, .20)
        for k in range(m): soft(x0 + k * q, yb + .62, .26, q - .006, .27, .62, bv=.07)
        soft(x1 - .19, yb, .10, .19, .89, .56, bv=.06); r.rod((x0, yb + .76, .885), (x1 - .03, yb + .76, .885), .010, 'brass', 8); r.rod((x1 - .02, yb + .04, .60), (x1 - .02, yb + .84, .60), .010, 'brass', 8); r.block.append([x0, yb, x1, yb + .88])
        seat += [[.68, y + .62, 90, .45], [1.75, yb + .28, 180, .45], [2.55, yb + .28, 180, .45]]
        cushion(.50, y + .22, .45, math.radians(-62), 'gold' if gi == 1 else 'cush', -.25); cushion(.46, y + 1.45, .45, math.radians(-88), 'cush', -.3); cushion(2.92, yb + .50, .45, math.radians(-14), 'gold' if gi != 1 else 'cush', -.28)
        # 黒い石の卓
        tx, ty, tw, td = 1.45, y + .28, 1.45, .92; B(tx, ty, .37, tw, td, .05, 'black', .010, seg=2); B(tx - .006, ty - .006, .378, tw + .012, td + .012, .012, 'brass', 0); r.block.append([tx, ty, tx + tw, ty + td])
        for u in (.10, tw - .14):
            for v in (.10, td - .14): B(tx + u, ty + v, 0, .04, .04, .37, 'brass', .003)
        B(tx + .12, ty + .12, .05, tw - .24, td - .24, .012, 'smoke', 0); z = .42
        # 卓の上：灯り、グラス、木の実、花
        L(tx + 1.10, ty + .66, z, [(0, 0), (.05, 0), (.05, .012), (.010, .022), (.009, .15)], 'brass', 16); L(tx + 1.10, ty + .66, z + .14, [(0, .012), (.062, 0), (.066, .012), (.052, .05), (.02, .068), (0, .07)], 'lamp', 18); r.point(tx + 1.10, ty + .66, z + .11, 1.7, '#ffcf96', .03)
        for u, v, k in ((.28, .30, 1), (.52, .72, 1), (.95, .26, 0)): L(tx + u, ty + v, z, [(0, 0), (.036, 0), (.039, .09), (.036, .09), (.033, .012), (0, .012)], 'clear', 14); (k and L(tx + u, ty + v, z + .012, [(0, 0), (.032, 0), (.034, .035), (0, .035)], 'amber', 12))
        L(tx + .70, ty + .42, z, [(0, 0), (.05, 0), (.085, .018), (.083, .022), (.05, .008), (0, .008)], 'white', 22)
        for k in range(12): r.ball(tx + .70 + random.uniform(-.045, .045), ty + .42 + random.uniform(-.045, .045), z + .02 + random.uniform(0, .012), .012, 'nuts', 1.3, 1, .8, 6)
        B(tx + .10, ty + .56, z, .21, .28, .018, 'ink', .003, rz=.2); B(tx + .15, ty + .66, z + .0185, .10, .07, .001, 'brass', 0, rz=.2)
        orchid(r, tx + (.34 if gi != 1 else .80), ty + (.10 if gi != 1 else .74), z, .84, 5, pot='brass')
        # 天井からの、泡の灯り
        cx, cy = tx + tw / 2, ty + td / 2
        C(cx, cy, H - .03, .13, .03, 'brass', 24)
        for k in range(8):
            an = k * 2.4; rr = .07 + .035 * k; bx, by, bz = cx + math.cos(an) * rr, cy + math.sin(an) * rr, 2.05 + .10 * ((k * 5) % 8) / 1.0 * .9; q = .055 + .012 * (k % 3)
            r.rod((cx + math.cos(an) * .06, cy + math.sin(an) * .06, H - .02), (bx, by, bz + q), .003, 'brass', 5); r.ball(bx, by, bz, q, 'lamp', n=14); C(bx, by, bz + q - .006, .016, .03, 'brass', 10)
        r.spot(cx, cy, 2.0, (cx, cy, 0), 30, '#ffd3a0', 110, .8, .10)
        r.spot(1.9, y + 1.3, H - .03, (1.9, y + 2.0, .5), 20, '#ffd9ae', 72, .9, .04); C(1.9, y + 1.3, H - .012, .045, .012, 'ink', 14)
    # ひとり掛け：二つ目の卓のむかい
    for y in (GY[0] + .72, GY[1] + .72):
        x = 3.38; L(x, y, 0, [(0, 0), (.24, 0), (.24, .015), (.03, .03), (.03, .2), (0, .2)], 'brass', 20); L(x, y, .2, [(0, 0), (.29, 0), (.33, .05), (.33, .19), (.29, .24), (0, .25)], 'velvet', 26); r.block.append([x - .34, y - .34, x + .36, y + .34])
        for i in range(13):
            an = math.radians(-82 + i * 164 / 12); L(x + math.cos(an) * .31, y + math.sin(an) * .31, .22, [(0, 0), (.045, .01), (.05, .25), (.046, .44), (.028, .49), (0, .5)], 'velvet', 10)
        seat.append([x - .02, y, -90, .45])
    # ---- 弧を描くカウンター
    A0 = math.acos((CX - W) / RO); n = 34; P = lambda R, t: (CX - R * math.cos(t), CY + R * math.sin(t))
    def arc(R, w, z, h, mat, k=0, bev=0, lim=None, nn=n):
        T = lim or A0; st = 2 * T / nn
        for i in range(nn):
            t = -T + (i + .5) * st; x, y = P(R, t); l = R * st * 1.02 + .002; o = B(x - w / 2, y - l / 2, z, w, l, h, mat, bev, rz=-t, grain=1)
    arc(RO - .28, .56, 1.02, .055, 'black', bev=.008); arc(RO + .004, .02, 1.03, .03, 'brass'); arc(RO - .16, .05, .10, .92, 'wood'); arc(RO - .20, .10, 0, .10, 'ink'); arc(RO - .06, .03, .985, .010, 'strip'); arc(RO - .125, .02, .14, .02, 'line'); arc(RO + .02, .035, .20, .035, 'brass')
    for i in range(78): t = -A0 + .02 + i * (2 * A0 - .04) / 77; x, y = P(RO - .13, t); C(x, y, .16, .032, .80, 'velvet' if i % 6 else 'brass', 8)
    for i in range(12): t = -A0 + .1 + i * (2 * A0 - .2) / 11; p, q = P(RO - .12, t), P(RO + .02, t); r.rod((*p, .217), (*q, .217), .010, 'brass', 6)
    y = CY - 2.5
    while y < CY + 2.5: q = math.sqrt(max(0, (RO + .02) ** 2 - (y + .1 - CY) ** 2)); r.block.append([CX - q, y, W, y + .2]); y += .2
    for i in range(8):
        t = math.radians(-59 + i * 118 / 7); x, y = P(RO + .40, t); yaw = math.degrees(math.atan2(math.cos(t), -math.sin(t)))
        L(x, y, 0, [(0, 0), (.21, 0), (.21, .012), (.05, .03), (.026, .05), (.026, .64)], 'brass', 20); L(x, y, .62, [(0, 0), (.18, 0), (.215, .03), (.215, .09), (.18, .13), (0, .135)], 'velvet', 22); L(x, y, .24, [(.13, 0), (.145, .008), (.13, .016)], 'brass', 16); r.block.append([x - .17, y - .17, x + .17, y + .17]); seat.append([round(x, 3), round(y, 3), round(yaw, 1), .75])
        for k in range(7): # 低い背
            an = math.atan2(y - CY, x - CX) + math.radians(-66 + k * 22); L(x + math.cos(an) * .195, y + math.sin(an) * .195, .68, [(0, 0), (.040, .01), (.044, .16), (.036, .28), (0, .30)], 'velvet', 8)
    # 庇：カウンターの上の弧。縁に光
    arc(RO - .02, .10, 2.55, H - 2.55, 'ceil'); arc(RO + .036, .012, 2.55, .05, 'brass'); arc(RO + .036, .012, 2.95, .03, 'brass'); arc(RO + .032, .010, 2.62, .30, 'smoke'); arc(RO - .03, .05, 2.538, .010, 'strip')
    for i in range(6): t = -A0 + .22 + i * (2 * A0 - .44) / 5; x, y = P(RO - .35, t); C(x, y, H - .012, .04, .012, 'ink', 12); r.spot(x, y, H - .03, (*P(RO - .1, t), 1.0), 15, '#ffd3a0', 60, .8, .03)
    # 光る酒棚
    y0, y1 = CY - 2.05, CY + 2.05; B(W - .42, y0, 0, .42, y1 - y0, .92, 'wood', .004); B(W - .46, y0 - .02, .92, .46, y1 - y0 + .04, .035, 'black', .005); B(W - .03, y0, .96, .03, y1 - y0, 2.0, 'shelf', 0); B(W - .30, y0, 2.96, .30, y1 - y0, .06, 'brass', .003); r.area(W - .06, CY, 1.9, 1.9, y1 - y0, (CX - 4, CY, 1.1), 26, '#ffffff', 2)
    for i in range(6): B(W - .29, y0 + i * (y1 - y0 - .03) / 5, .95, .29, .03, 2.02, 'brass', 0)
    for z in (1.42, 1.93, 2.44): B(W - .29, y0, z, .27, y1 - y0, .014, 'clear', 0); B(W - .295, y0, z - .004, .012, y1 - y0, .022, 'brass', 0)
    for z in (.955, 1.434, 1.944, 2.454):
        y = y0 + .10
        while y < y1 - .07:
            if min(abs(y - (y0 + i * (y1 - y0 - .03) / 5 + .015)) for i in range(6)) < .055: y += .03; continue
            m = random.choice(['amber', 'amber', 'rum', 'leafb', 'clear', 'amber', 'rum']); hh = random.uniform(.24, .33); q = random.uniform(.034, .044); x = W - random.uniform(.13, .19); L(x, y, z, [(0, 0), (q, 0), (q, hh * .58), (q * .36, hh * .76), (q * .34, hh), (0, hh)], m, 10); L(x, y, z + hh, [(0, 0), (.014, 0), (.014, .024), (0, .024)], random.choice(['ink', 'brass', 'ink']), 6)
            if random.random() < .7: L(x, y, z + hh * .18, [(q + .0012, 0), (q + .0012, hh * .28)], random.choice(['white', 'gold', 'white', 'ink']), 10)
            y += random.uniform(.088, .125)
    # 手もとの台の道具と、花
    for i in range(9): y = CY - 1.3 + i * .32; L(W - .36, y, .955, [(0, 0), (.03, 0), (.006, .008), (.005, .08), (.036, .12), (.038, .17), (.035, .17), (.032, .122), (0, .09)], 'clear', 12)
    for t in (-.72, .05, .78): x, y = P(RO - .26, t); L(x, y, 1.075, [(0, 0), (.036, 0), (.039, .09), (.036, .09), (.033, .012), (0, .012)], 'clear', 14); L(x, y, 1.087, [(0, 0), (.032, 0), (.034, .04), (0, .04)], 'amber', 12)
    for t in (-.40, .42): x, y = P(RO - .34, t); L(x, y, 1.075, [(0, 0), (.05, 0), (.05, .012), (.01, .022), (.009, .17)], 'brass', 16); L(x, y, 1.23, [(0, .012), (.066, 0), (.07, .012), (.055, .055), (.02, .074), (0, .076)], 'lamp', 18); r.point(x, y, 1.21, 1.8, '#ffcf96', .03)
    x, y = P(RO - .30, -.98); orchid(r, x, y, 1.075, 1.0, 8, pot='ink')
    # ---- 真鍮の輪の仕切り
    x, y = 6.95, 2.62; R = 1.12; z0 = 1.18; B(x - 1.0, y - .13, 0, 2.0, .26, .10, 'black', .006); B(x - .98, y - .135, .102, 1.96, .27, .012, 'brass', 0); B(x - .95, y - .145, .02, 1.9, .008, .015, 'line', 0); r.block.append([x - 1.0, y - .14, x + 1.0, y + .14]); m = 56
    for i in range(m): a, b = (i / m) * TAU, ((i + 1.05) / m) * TAU; r.rod((x + math.cos(a) * R, y, z0 + math.sin(a) * R), (x + math.cos(b) * R, y, z0 + math.sin(b) * R), .020, 'brass', 8)
    for i in range(m): a, b = (i / m) * TAU, ((i + 1.05) / m) * TAU; (z0 + math.sin(a) * .93 + .02 > .1) and r.rod((x + .10 + math.cos(a) * .90, y + .03, z0 + .02 + math.sin(a) * .90), (x + .10 + math.cos(b) * .90, y + .03, z0 + .02 + math.sin(b) * .90), .010, 'brass', 6)
    for i in range(17):
        u = -.93 + i * .1163; t = math.sqrt(max(0, R * R - u * u)); lo = max(.11, z0 - t); r.rod((x + u, y, lo), (x + u, y, z0 + t if i % 2 else z0 - .15 + .5 * math.sin(i * .5)), .0075, 'brass', 6)
    r.spot(x - .4, y - 1.0, H - .03, (x, y, 1.1), 34, '#ffd9ae', 60, .8, .04)
    # 入口の右：花台と、石の壁の線彫りの木
    x, y = 8.05, 1.25; B(x - .32, y - .32, 0, .64, .64, .86, 'black', .006, hit=True); B(x - .34, y - .34, .86, .68, .68, .035, 'brass', .004); orchid(r, x, y, .895, 1.15, 10, pot='ink'); r.spot(x - .5, y, H - .03, (x, y, 1.3), 40, '#ffe6c8', 44, .8, .04)
    for q in ((.45, 1.0), (2.35, 1.0)): B(W - .012, q[0], .4, .014, q[1] + .7, 2.45, 'black', 0)
    for y, s in ((1.35, 1), (3.25, -1)): tree(r, (W - .02, y, .55), (0, s, 0), 2.1)
    for y in (.42, 2.12, 2.32, 4.06): B(W - .02, y, .38, .022, .02, 2.5, 'line' if y in (.42, 4.06) else 'brass', 0)
    # ---- 奥の壁：緑の石、真鍮の木、左右の灯り
    B(1.1, D - .03, .0, 6.4, .03, H, 'green', 0); B(3.35, D - .05, .35, 2.3, .03, 2.6, 'black', 0)
    for q in ((3.32, .32, 2.36, .03), (3.32, 2.95, 2.36, .03)): B(q[0], D - .07, q[1], q[2], .04, q[3], 'brass', 0)
    for x in (3.32, 5.65): B(x, D - .07, .32, .03, .04, 2.66, 'brass', 0); B(x + .005, D - .035, .35, .02, .01, 2.6, 'line', 0)
    for s in (1, -1): tree(r, (4.5 - .25 * s, D - .06, .5), (s, 0, 0), 2.35)
    r.spot(4.5, D - 1.3, H - .03, (4.5, D, 1.5), 46, '#ffd9ae', 62, .8, .04)
    for x in (1.7, 2.55, 6.35, 7.2): B(x, D - .05, .3, .025, .02, 2.7, 'brass', 0)
    for x in (2.12, 6.78): L(x, D - .10, 1.6, [(0, 0), (.02, 0), (.05, .02), (.05, .035), (0, .035)], 'brass', 16); C(x, D - .10, 1.64, .042, .26, 'lamp', 16); C(x, D - .10, 1.90, .048, .015, 'brass', 16); r.point(x, D - .22, 1.8, 4, '#ffcf96', .05)
    for x, y in ((3.0, 11.5), (6.0, 11.5)): palm(r, x, y)
    # 右奥：鏡の前の長いす
    MY0, MY1, MZ0, MZ1 = 9.75, 11.55, .55, 2.75; B(W + .004, MY0, MZ0, .004, MY1 - MY0, MZ1 - MZ0, 'mirror', 0)
    for q in ((MZ0 - .03, .03), (MZ1, .03)): B(W - .02, MY0 - .03, q[0], .035, MY1 - MY0 + .06, q[1], 'brass', 0)
    for i in range(4): B(W - .02, MY0 - .03 + i * (MY1 - MY0 + .03) / 3, MZ0, .035, .03 if i in (0, 3) else .014, MZ1 - MZ0, 'brass', 0)
    B(W - .72, 9.85, 0, .62, 1.6, .10, 'brass', .004); soft(W - .74, 9.83, .10, .66, 1.64, .34, bv=.07); r.block.append([W - .74, 9.83, W, 11.47]); seat.append([W - .42, 10.65, -90, .44]); B(W - .09, MY0 + .02, 2.84, .07, MY1 - MY0 - .04, .05, 'brass', 0); B(W - .08, MY0 + .04, 2.832, .03, MY1 - MY0 - .08, .008, 'strip', 0); r.area(W - .12, (MY0 + MY1) / 2, 2.82, .05, 1.7, (W - .5, 10.6, 0), 8, '#ffd3a0')
    # 通路の灯り
    for y, p in ((1.6, 16), (4.2, 11), (6.8, 11), (9.4, 14)): C(4.7, y, H + .2, .045, .02, 'ink', 14); r.spot(4.7, y, H + .18, (4.7, y, 0), p, '#ffd9ae', 50, .85, .04)
    for x, y, to, p in ((1.1, .9, (1.4, .2, .5), 9), (7.1, .9, (7.1, .1, .5), 9), (7.4, 10.4, (8.2, 10.6, .4), 14)): r.spot(x, y, H - .04, to, p, '#ffd9ae', 74, .9, .03); C(x, y, H - .012, .04, .012, 'ink', 14)
    r.info = dict(w=W, d=D, h=H, door=[4.1, 5.3, 2.35], win=[.6, 3.5, .5, 2.5], mirror=[W, MY0, MY1, MZ0, MZ1], view=view, col=['#ffc27c', '#ffb25c', '#ffc27c'], seat=seat, booth=[4.7, 9.0], dj=[4.7, 8.2])
    r.shots = [('a', (4.45, .55, 1.55), (4.3, 7.5, 1.12), 78), ('b', (3.3, 1.2, 1.35), (6.9, 6.3, 1.25), 70), ('c', (3.62, 7.9, 1.45), (.9, 5.6, .95), 74)]
    return r
def orchid(r, x, y, z, s, n, pot='ink'):
    """白い蘭：弓なりの茎に、花を並べる"""
    r.lathe(x, y, z, [(0, 0), (.055 * s, 0), (.085 * s, .05 * s), (.08 * s, .14 * s), (.06 * s, .17 * s), (0, .16 * s)], pot, 20); z += .15 * s
    for i in range(7):
        a = i * 2.4; p = (x, y, z); q = (x + math.cos(a) * .10 * s, y + math.sin(a) * .10 * s, z + .10 * s); o = r.ball(q[0], q[1], q[2], .10 * s, 'leaf' if i % 2 else 'leaf2', 1.0, .30, .10, 8); o.rotation_euler = (0, -.6, a)
    for k in range(n):
        a = k * 2.4 + .4; p = (x, y, z); L_ = random.uniform(.30, .42) * s; m = 7; 
        for j in range(m):
            t = (j + 1) / m; q = (x + math.cos(a) * L_ * .85 * t ** 1.5, y + math.sin(a) * L_ * .85 * t ** 1.5, z + L_ * 1.25 * math.sin(t * 2.0) / .95); r.rod(p, q, .0035 * s, 'stem', 5); p = q
            if j > 1:
                e = a + (1.2 if j % 2 else -1.2); f = (q[0] + math.cos(e) * .028 * s, q[1] + math.sin(e) * .028 * s, q[2] - .012 * s); R = .034 * s
                for u in range(5):
                    w = u * TAU / 5 + .3; ux, uy = math.cos(w), math.sin(w); ca, sa = math.cos(a), math.sin(a) # 花びらは、茎の伸びる向きを向いて開く
                    o = r.ball(f[0] - sa * ux * R * .72 + ca * .006, f[1] + ca * ux * R * .72 + sa * .006, f[2] + uy * R * .72, R * (.72 if u % 2 else .62), 'petal', .28, 1, 1, 6); o.rotation_euler = (0, 0, a)
                r.ball(f[0] + ca * .012 * s, f[1] + sa * .012 * s, f[2] - .004, .010 * s, 'lip', n=6)
def tree(r, o, u, h):
    """石の壁に、真鍮の線でかいた木"""
    def go(p, a, l, w, d):
        q = (p[0] + u[0] * math.cos(a) * l, p[1] + u[1] * math.cos(a) * l, p[2] + math.sin(a) * l); r.rod(p, q, w, 'relief', 5)
        if d == 0:
            for k in range(3): b = a + (k - 1) * .8; r.ball(q[0] + u[0] * math.cos(b) * .03, q[1] + u[1] * math.cos(b) * .03, q[2] + math.sin(b) * .03, .018, 'relief', .35 if u[1] else 1.2, .35 if u[0] else 1.2, .8, 6)
            return
        for k in (-1, 1): go(q, a + k * random.uniform(.22, .52), l * random.uniform(.68, .86), w * .72, d - 1)
    go(o, math.pi / 2 - .12, h * .25, .0075, 4)
def palm(r, x, y):
    r.lathe(x, y, 0, [(0, 0), (.16, 0), (.2, .38), (.18, .4), (0, .38)], 'ink', 24); r.block.append([x - .2, y - .2, x + .2, y + .2])
    for i in range(16):
        a = i * 2.4; l = .7 + .5 * random.random(); p = (x, y, .38)
        for j in range(5): t = (j + 1) / 5; q = (min(8.4, x + math.cos(a) * l * .42 * t ** 1.6), min(11.85, y + math.sin(a) * l * .42 * t ** 1.6), .38 + l * 1.25 * math.sin(t * 1.9)); r.rod(p, q, .006, 'stem', 4); o = r.ball((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2, .11, 'leaf' if i % 3 else 'leaf2', .32, .12, 1, 6); d = (q[0] - p[0], q[1] - p[1], q[2] - p[2]); o.rotation_euler = (0, math.atan2(math.hypot(d[0], d[1]), d[2]), math.atan2(d[1], d[0])); p = q
