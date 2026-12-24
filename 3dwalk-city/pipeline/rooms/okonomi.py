"""お好み焼「お好み 角地」：間口6.9m×奥行7.6m。奥に長い鉄板のカウンター、手前に鉄板つきの席。湯気の上がる、明るい木の店"""
import math, random
from kit import Room, TAU
W, D, H = 6.9, 7.6, 2.85
MATS = dict(
    floor=dict(t='speck', c='#6d5a4b', s=1.7, g=.62, f=1), wall=dict(t='plaster', c='#c9b18c', s=2.2, g=.06), kwall=dict(c='#d9d8d0', g=.72), grout=dict(c='#8d8c86', g=.1), ceil=dict(t='oak', c='#6b4a2c', s=1.2, g=.15), beam=dict(t='walnut', c='#4a2f1c', s=1.2, g=.25),
    wood=dict(t='oak', c='#a87442', s=1.1, g=.42), woodd=dict(t='walnut', c='#5e3b22', s=1.1, g=.4), counter=dict(t='walnut', c='#8d5a34', s=1.5, g=.62), plank=dict(t='oak', c='#8a5d36', s=1.3, g=.25),
    iron=dict(t='brush', c='#1f1d1c', s=.6, g=.6), steel=dict(t='brush', c='#c4c6c8', s=.5, g=.68, m=1), hood=dict(c='#a4abb0', g=.6, m=1), black=dict(c='#141416', g=.45), red=dict(t='leather', c='#a8241c', s=.6, g=.4), redc=dict(c='#b8231f', g=.35), white=dict(c='#efe9dc', g=.5), paper=dict(c='#e8dcc0', g=.05), cloth=dict(t='plaster', c='#24405e', s=1.4, g=.04),
    cab=dict(c='#a9c46a', g=.25), egg=dict(c='#e8c6a0', g=.3), noodle=dict(c='#d9a94e', g=.35), sauce=dict(c='#3a1a10', g=.8), onion=dict(c='#5f8f3a', g=.2), crepe=dict(c='#d8a765', g=.3), pork=dict(c='#c9776a', g=.4), glass=dict(c='#9fb8b4', g=.93), rope=dict(c='#b79a63', g=.05),
    lant=dict(c='#ff4a22', e=1.15), lantw=dict(c='#ffcf90', e=1.7), ribr=dict(c='#a32412', e=.45), ribw=dict(c='#d39a5c', e=.6), bulb=dict(c='#ffe6c4', e=30), tubew=dict(c='#fff0dc', e=16), case=dict(c='#dfeaf2', e=1.1),
    cove=dict(c='#ffffff', e=12, G=1), fire=dict(c='#ffffff', e=6, G=2), shelf=dict(c='#ffffff', e=9, G=3))
def build(cell):
    random.seed(5); r = Room('okonomi', MATS, cell); r.k = 4; B, C, L = r.box, r.cyl, r.lathe
    B(0, 0, -.1, W, D, .1, 'floor', 0); B(0, 0, H, W, D, .1, 'ceil', 0, grain=0)
    r.wall('x', -.16, 0, W, 0, H + .1, .16, 'wall', [(4.35, 5.65, 0, 2.1), (.6, 3.7, .95, 2.1)]); r.wall('x', D, 0, W, 0, H + .1, .1, 'kwall'); r.wall('y', -.1, 0, D, 0, H + .1, .1, 'wall'); r.wall('y', W, 0, D, 0, H + .1, .1, 'wall')
    for i in range(5): B(0, .75 + i * 1.5, H - .2, W, .14, .2, 'beam', .008, grain=0)
    for x in (0, W - .03): # 腰板
        n = int(5.0 / .125)
        for i in range(n): B(x, .02 + i * .125, 0, .03, .121, .95, 'plank', .003, grain=2)
        B(x - (.02 if x else 0), 0, .95, .05, 5.0, .05, 'woodd', .005)
    for i in range(int(3.0 / .125)): B(.62 + i * .125, 0, 0, .121, .025, .92, 'plank', .003, grain=2)
    # 入口：引き戸・のれん・窓の格子
    for x in (4.3, 5.65): B(x, -.17, 0, .05, .2, 2.15, 'woodd')
    B(4.3, -.17, 2.1, 1.4, .2, .05, 'woodd'); B(4.35, -.12, 0, 1.3, .09, .008, 'steel', 0); B(5.7, .02, .01, 1.1, .035, 2.08, 'wood', .004); B(5.78, .015, .75, .94, .045, 1.2, 'glass', 0)
    for i in range(1, 4): B(5.78 + i * .235, .012, .75, .018, .05, 1.2, 'wood', 0)
    for x in (.55, 3.7): B(x, -.17, .9, .05, .2, 1.25, 'woodd')
    B(.55, -.17, 2.1, 3.2, .2, .05, 'woodd'); B(.55, -.17, .9, 3.2, .24, .05, 'woodd')
    for i in range(1, 7): B(.6 + i * .443 - .012, -.1, .95, .024, .035, 1.15, 'wood', 0)
    B(4.3, .1, 0, 1.4, .9, .012, 'black', .004)
    # 通りに向いた面：板張りと、入口の両わきの灯り
    for i in range(55):
        x = .02 + i * .125
        for a_, b_ in ([(0, .89), (2.16, 2.9)] if .47 < x < 3.74 else [(2.16, 2.9)] if 4.2 < x < 5.7 else [(0, 2.9)]): B(x, -.19, a_, .121, .03, b_ - a_, 'plank', .003, grain=2)
    B(.4, -.62, 2.2, 3.5, .46, .03, 'woodd', .004); B(4.1, -.62, 2.2, 1.8, .46, .03, 'woodd', .004)
    for x in (4.02, 5.98): B(x - .07, -.3, 1.55, .14, .12, .3, 'lantw', .01); B(x - .08, -.31, 1.85, .16, .14, .02, 'black', .003); B(x - .08, -.31, 1.53, .16, .14, .02, 'black', .003); r.point(x, -.42, 1.7, 1.6, '#ffd9a8', .08)
    r.spot(5.0, -.4, 2.18, (5.0, -.3, 0), 12, '#ffe0b8', 100, .8, .05); r.spot(1.4, -.4, 2.18, (1.4, -.2, 0), 7, '#ffe0b8', 110, .8, .05); r.spot(3.0, -.4, 2.18, (3.0, -.2, 0), 7, '#ffe0b8', 110, .8, .05); r.area(2.15, -.55, 2.9, 2.6, .05, (2.15, -.2, 2.45), 5, '#ffe0b8')
    B(.7, -.55, .4, 2.6, .3, .05, 'wood', .01)
    for x in (.8, 3.1): B(x, -.52, 0, .06, .24, .4, 'wood', .004)
    # ---- 鉄板のカウンター（奥、横いっぱい）
    x0, x1, y = .55, 6.15, 4.3; r.block.append([0, 4.22, W, D]); B(x0, y + .1, .1, x1 - x0, .7, .72, 'woodd', 0)
    n = int((x1 - x0) / .1)
    for i in range(n): B(x0 + i * .1 + .002, y + .075, .1, .096, .03, .7, 'plank', .004, grain=2)
    B(x0, y + .1, 0, x1 - x0, .6, .1, 'black', 0); B(x0 - .1, y - .08, .8, x1 - x0 + .2, .34, .055, 'counter', .012, seg=3); B(x0 + .1, y + .27, .795, x1 - x0 - .2, .72, .05, 'iron', .006); B(x0 + .06, y + .25, .79, x1 - x0 - .12, .02, .07, 'steel', .002); B(x0 + .06, y + .99, .79, x1 - x0 - .12, .02, .16, 'steel', .002)
    for x in (x0 + .06, x1 - .08): B(x, y + .25, .79, .02, .76, .16, 'steel', .002)
    for x in (1.9, 3.35, 4.8): B(x - .45, y + .5, .72, .9, .3, .02, 'fire', 0)
    B(0, 4.22, 0, .45, .9, .86, 'wood', .006); B(6.27, 4.22, 0, .63, .9, .86, 'wood', .006)
    # 鉄板の上：焼き上がり・途中・そば・もやし
    def yaki(x, y, z, k=1, st=3):
        if st > 0: C(x, y, z, .125 * k, .008, 'crepe', 26)
        if st > 1:
            for i in range(46): a, q = random.random() * TAU, random.random() ** .5 * .11 * k; r.ball(x + math.cos(a) * q, y + math.sin(a) * q, z + .012 + random.random() * .03, .02, 'cab', 1.3, .7, .5, 6)
        if st > 2: C(x, y, z + .035, .12 * k, .012, 'noodle', 22); C(x, y, z + .047, .126 * k, .007, 'crepe', 26); C(x, y, z + .054, .112 * k, .005, 'sauce', 26)
        if st > 3:
            for i in range(40): a, q = random.random() * TAU, random.random() ** .5 * .09 * k; r.ball(x + math.cos(a) * q, y + math.sin(a) * q, z + .062, .008, 'onion', 1, 1, .5, 5)
    zt = .845; yaki(1.45, y + .52, zt, 1, 4); yaki(1.85, y + .68, zt, 1, 4); yaki(2.6, y + .6, zt, 1, 2); yaki(4.55, y + .55, zt, 1, 3); yaki(5.05, y + .7, zt, 1, 1); yaki(5.55, y + .5, zt, 1, 4)
    for i in range(34): a = random.random() * TAU; q = random.random() * .11; r.rod((3.9 + math.cos(a) * q, y + .66 + math.sin(a) * q, zt + .01 + random.random() * .025), (3.9 + math.cos(a + 1.8) * q, y + .66 + math.sin(a + 1.8) * q, zt + .012 + random.random() * .025), .0045, 'noodle', 5)
    for x, yy, a in ((1.12, y + .62, .3), (3.3, y + .5, -.4), (5.3, y + .85, .2)): B(x, yy, zt + .004, .11, .13, .003, 'steel', 0, a); r.rod((x + .055, yy + .12, zt + .01), (x + .075, yy + .26, zt + .06), .009, 'black', 8)
    # 足かけの棒
    r.rod((x0 + .05, y - .02, .2), (x1 - .05, y - .02, .2), .019, 'steel', 12)
    for i in range(6): r.rod((x0 + .2 + i * 1.03, y + .08, .2), (x0 + .2 + i * 1.03, y - .02, .2), .011, 'steel')
    # カウンターの椅子と小物
    for i in range(7):
        x = .98 + i * .8; L(x, 3.86, 0, [(0, 0), (.19, 0), (.19, .012), (.035, .03), (.026, .05), (.026, .56)], 'steel', 20); L(x, 3.86, .56, [(0, 0), (.165, 0), (.18, .02), (.18, .06), (.165, .085), (0, .095)], 'red', 24); r.block.append([x - .15, 3.72, x + .15, 4.05])
    for x in (1.38, 3.0, 4.6):
        C(x, y + .06, .855, .036, .17, 'sauce', 16, .03); C(x, y + .06, 1.025, .014, .035, 'redc', 10); C(x + .09, y + .06, .855, .024, .08, 'onion', 12); C(x - .1, y + .05, .855, .04, .11, 'woodd', 14)
        for i in range(7): r.rod((x - .1 + random.uniform(-.02, .02), y + .05, .9), (x - .1 + random.uniform(-.035, .035), y + .05 + random.uniform(-.02, .02), 1.08), .0035, 'wood', 5)
    for i in (0, 2, 3, 5): x = .98 + i * .8; C(x + .12, y + .06, .855, .032, .11, 'glass', 14, .036); B(x - .12, y - .01, .856, .1, .15, .008, 'white', .003)
    # 換気の大きな傘
    hz = 1.95; B(x0 - .05, y + .22, hz, x1 - x0 + .1, .85, .16, 'hood', .008); B(x0 + .1, y + .34, hz + .16, x1 - x0 - .2, .62, .3, 'hood', .01); B(x0 + .1, y + .3, hz - .008, x1 - x0 - .2, .035, .012, 'tubew', 0); B(x0 + .1, y + .95, hz - .008, x1 - x0 - .2, .035, .012, 'cove', 0)
    for x in (1.7, 4.9): B(x, y + .42, hz + .46, .42, .42, .5, 'hood', .008)
    r.area((x0 + x1) / 2, y + .62, hz - .02, x1 - x0 - .4, .5, ((x0 + x1) / 2, y + .62, 0), 34, '#ffe9cf')
    for i in range(9): x = x0 + .35 + i * .62; r.rod((x, y + .22, hz + .06), (x, y + .17, hz + .06), .006, 'steel', 6); B(x - .1, y + .165, hz - .26, .2, .006, .32, 'paper', 0) # 札
    # ---- 調理場のうしろ
    B(0, D - .02, 0, W, .02, H, 'grout', 0); tw, th = .2, .1
    for j in range(12, 24):
        for i in range(-1, int(W / tw) + 1):
            x = i * tw + (j % 2) * tw / 2; a, b = max(0, x + .002), min(W, x + tw - .002)
            if b - a > .02: B(a, D - .032, j * th + .002, b - a, .014, th - .004, 'kwall', .002)
    B(0, D - .65, .82, W, .62, .04, 'steel', .004); B(.02, D - .62, 0, W - .04, .55, .82, 'steel', .004)
    for i in range(1, 8): B(i * .86, D - .626, .06, .012, .01, .72, 'black', 0); B(i * .86 - .3, D - .645, .68, .2, .02, .02, 'black', .003)
    for z in (1.5, 1.86): B(.3, D - .34, z, W - .6, .3, .03, 'wood', .004); B(.35, D - .335, z - .008, W - .7, .02, .01, 'shelf', 0)
    for z in (1.53, 1.89):
        x = .42
        while x < W - .5:
            k = random.random()
            if k < .3: L(x + .05, D - .2, z, [(0, 0), (.03, 0), (.062, .05), (.066, .06), (.06, .06), (.028, .012), (0, .01)], random.choice(['white', 'cloth', 'redc']), 16); L(x + .05, D - .2, z + .02, [(0, 0), (.03, 0), (.062, .05), (.066, .06), (.06, .06), (0, .02)], 'white', 16); x += .17
            elif k < .6: C(x + .04, D - .2, z, .038, .2, random.choice(['sauce', 'glass', 'redc']), 14, .034); C(x + .04, D - .2, z + .2, .018, .04, 'white', 10); x += .12
            elif k < .8: B(x, D - .28, z, .13, .13, .17, random.choice(['redc', 'paper', 'cloth']), .004); x += .17
            else:
                for q in range(5): C(x + .08, D - .19, z + q * .016, .085, .012, 'white', 22)
                x += .21
    for q, (x, m) in enumerate(((1.2, 'cab'), (2.0, 'egg'), (2.8, 'noodle'), (4.4, 'cab'), (5.2, 'pork'))): # 下ごしらえのざる
        L(x, D - .4, .86, [(0, .01), (.13, .01), (.17, .09), (.178, .09), (.14, 0), (0, 0)], 'steel', 22)
        for i in range(26): a, b = random.random() * TAU, random.random() ** .5 * .12; r.ball(x + math.cos(a) * b, D - .4 + math.sin(a) * b, .93 + random.random() * .035, .026, m, 1.2, .85, .8, 8)
    for i in range(3): r.ball(3.5 + (i % 2) * .17, D - .42 + i * .04, .94, .1, 'cab', 1, 1, .85, 14)
    # 冷やすケース：奥だけがほの明るい、ガラス戸の箱
    fx, fy = 5.86, D - .64
    for q in ((0, 0, .86, .03, .5, .62), (.81, 0, .86, .03, .5, .62), (0, 0, .86, .84, .5, .05), (0, 0, 1.44, .84, .5, .04), (0, .48, .86, .84, .02, .62)): B(fx + q[0], fy + q[1], q[2], q[3], q[4], q[5], 'steel', .004)
    B(fx + .03, fy + .46, .91, .78, .015, .53, 'case', 0); B(fx + .03, fy + .06, 1.165, .78, .4, .012, 'steel', 0); B(fx + .41, fy, .9, .02, .02, .55, 'steel', 0)
    for x in (.37, .455): B(fx + x, fy - .02, 1.08, .012, .02, .2, 'black', .003)
    for z in (.91, 1.177):
        for i in range(8):
            for j in range(2): m = ['glass', 'sauce', 'redc', 'onion'][(i + (z > 1)) % 4]; C(fx + .085 + i * .095, fy + .12 + j * .13, z, .03, .15, m, 14, .028); C(fx + .085 + i * .095, fy + .12 + j * .13, z + .15, .013, .04, m, 10)
    C(.5, D - .4, .86, .15, .26, 'steel', 24); C(.5, D - .4, 1.12, .155, .02, 'steel', 24)
    # ---- 手前の席：小さな鉄板つきの机と長椅子
    for i, (x, y) in enumerate(((1.15, 1.5), (3.05, 1.5))):
        B(x - .6, y - .38, .66, 1.2, .76, .05, 'counter', .01, seg=2); B(x - .3, y - .2, .706, .6, .4, .012, 'iron', .004); B(x - .33, y - .23, .7, .66, .46, .012, 'steel', .003); C(x, y, 0, .05, .66, 'black', 16); C(x, y, 0, .26, .02, 'black', 24); r.block.append([x - .6, y - .38, x + .6, y + .38]); yaki(x - .1, y, .718, .9, 4)
        C(x + .48, y - .25, .71, .033, .16, 'sauce', 14, .028); C(x + .48, y + .25, .71, .033, .11, 'glass', 14, .036); C(x - .48, y - .2, .71, .033, .11, 'glass', 14, .036); B(x - .5, y + .1, .711, .13, .18, .008, 'white', .003)
        for s in (-1, 1):
            q = y + s * .66; B(x - .55, q - .17, .36, 1.1, .34, .05, 'wood', .008); B(x - .53, q - .155, .41, 1.06, .31, .05, 'red', .02, seg=3); r.block.append([x - .53, q - .13, x + .53, q + .13])
            for u in (-.48, .44): B(x + u, q - .14, 0, .045, .28, .36, 'wood', .004)
    # 右の壁：品書きの札・棚・提灯
    for i in range(11): B(W - .05, 1.35 + i * .25, 1.35, .012, .17, .78, 'paper', .002); B(W - .056, 1.35 + i * .25, 2.09, .02, .17, .04, 'redc', .002)
    for i in range(5): B(.032, 1.3 + i * .55, 1.35, .02, .42, .56, 'woodd', .004); B(.045, 1.33 + i * .55, 1.38, .012, .36, .5, ['cloth', 'paper', 'redc', 'paper', 'cloth'][i], 0); C(.058, 1.51 + i * .55, 1.6, .11, .008, ['paper', 'redc', 'paper', 'cloth', 'redc'][i], 32, rot=(0, math.pi / 2, 0))
    B(W - .42, 1.0, 0, .4, 1.5, .78, 'wood', .006, hit=True); B(W - .43, .98, .78, .42, 1.54, .03, 'counter', .005)
    for i in range(5): L(W - .22, 1.25 + i * .24, .81, [(0, 0), (.035, 0), (.05, .06), (.045, .16), (.02, .22), (.022, .25), (0, .25)], ['cloth', 'white', 'redc'][i % 3], 16)
    def lantern(x, y, z, k=1, m='lant'):
        n = 12; rad = lambda u: .055 + .098 * math.sin(math.pi * u) ** .55; us = [(1 - math.cos(math.pi * i / n)) / 2 for i in range(n + 1)]; L(x, y, z, [(rad(u) * k, .32 * u * k) for u in us], m, 28)
        for i in range(1, 12): u = i / 12; q = rad(u) * k; L(x, y, z + .32 * u * k, [(q - .002, -.003), (q + .0026, 0), (q - .002, .003)], 'ribr' if m == 'lant' else 'ribw', 24) # 竹ひご
        C(x, y, z - .02 * k, .06 * k, .03 * k, 'black', 18); C(x, y, z + .31 * k, .06 * k, .03 * k, 'black', 18); r.rod((x, y, z + .33 * k), (x, y, H), .004, 'black', 5); r.point(x, y, z - .08, 1.2 * k, '#ff9a6a' if m == 'lant' else '#ffd9a8', .08)
    for i in range(6): lantern(.7 + i * 1.1, 3.2, 2.02)
    for x in (1.15, 3.05): lantern(x, 1.5, 1.72, 1.25, 'lantw'); r.spot(x, 1.5, 1.95, (x, 1.5, 0), 22, '#ffe0b8', 100, .8, .1)
    r.spot(5.0, .9, H - .22, (5.0, 1.0, 0), 22, '#ffe0b8', 84, .8, .05); r.spot(5.0, 2.7, H - .22, (5.0, 2.7, 0), 20, '#ffe0b8', 84, .8, .05); r.spot(W - .8, 2.6, H - .22, (W, 2.6, 1.6), 16, '#ffe0b8', 90, .8, .05); r.spot(.9, 2.6, H - .22, (0, 2.6, 1.5), 16, '#ffe0b8', 90, .8, .05)
    r.area(3.4, D - .33, 2.3, 5.5, .1, (3.4, D - .5, 0), 6, '#fff0dc')
    # 猫の置物のかわりに、紙の鯉（広島の5月）を1匹。文字と球団の印は入れない
    L(6.2, 3.1, 2.3, [(.05, 0), (.085, .06), (.095, .2), (.08, .4), (.05, .56), (.09, .68), (.0, .6)], 'redc', 16, (0, math.pi / 2, 0)); r.ball(6.29, 3.02, 2.33, .022, 'white'); r.ball(6.29, 3.18, 2.33, .022, 'white')
    r.info = dict(w=W, d=D, h=H, door=[4.35, 5.65, 2.1], win=[.6, 3.7, .95, 2.1], mirror=None, col=['#ffe3bd', '#ff7a3a', '#ffdcb0'], seat=[[.98 + i * .8, 3.86, 0, .655] for i in range(7)] + [[.85 + j * 1.9, 1.5 + s * .66, 180 if s > 0 else 0, .46] for j in range(2) for s in (-1, 1)], booth=[3.35, 5.9], dj=[3.35, 3.3], steam=[[1.45, 4.8], [1.85, 4.98], [2.6, 4.9], [3.9, 4.96], [4.55, 4.85], [5.05, 5.0], [5.55, 4.8]])
    N = ['肉玉そば', '肉玉うどん', 'いか天入り', 'ねぎかけ', 'もちチーズ', '大葉と生えび', 'かき', 'そばめし', 'せんじがら', 'とんぺい焼', 'こんにゃく'] # 絵にだけ書く字（歩く画面では rooms.js の menu が書く）
    r.text = [(N[i], x0 + .35 + i * .62, 4.463, 1.85, 0, .27) for i in range(9)] + [(N[i], W - .053, 1.435 + i * .25, 1.72, -90, .62) for i in range(11)]
    r.shots = [('a', (5.3, .5, 1.5), (2.2, 5.6, 1.1), 76), ('b', (.62, 3.05, 1.52), (5.6, 5.0, 1.12), 74)]
    return r
